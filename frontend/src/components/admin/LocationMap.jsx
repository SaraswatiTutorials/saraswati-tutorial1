import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AlertTriangle, Crosshair, GraduationCap, MapPin, RefreshCw, Users } from "lucide-react";
import { API_BASE } from "../../config";
import { useTheme } from "../../context/ThemeContext";

// Panel 1 → Insights → Location map. Where parents and tutors are, and what stage or
// status each is at. Data: GET /api/location-map (backend/utils/locationMap.js).

// Parents blue, tutors green: categorical slots checked with the dataviz palette
// validator for both modes, all pairs (CVD ΔE 27 light / 28 dark, normal-vision 29 / 31).
const SERIES = {
  light: { parent: "#257de0", tutor: "#008a17", surface: "#ffffff" },
  dark: { parent: "#338ced", tutor: "#0aac23", surface: "#191919" },
};
// One-hue ramps for the heatmap, few (light) → many (dark)
const RAMPS = {
  parent: ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac"],
  tutor: ["#d3f3d8", "#a3e4ad", "#62cc72", "#22a93a", "#008a17", "#006c10"],
};
const TUTOR_KINDS = [
  { key: "approved", label: "Approved" },
  { key: "pending", label: "Pending" },
  { key: "rejected", label: "Rejected" },
  { key: "partial", label: "Partial form" },
];
const NEAR_KM = 3; // "no approved tutor within 3 km"
const HEAT_RADIUS = 26; // px
const DOT_HIT = 9; // px
const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru
const AREA_ROWS = 12;

const kindLabel = (k) => TUTOR_KINDS.find((t) => t.key === k)?.label || k;

function kmBetween(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// "jayanagar 4th block, bangalore" and "Jayanagar 4th Block" are one area
function areaOf(row) {
  const first = String(row.area || "").split(",")[0]
    .replace(/\b(bangalore|bengaluru|karnataka|india)\b/gi, "").replace(/\s+/g, " ").trim();
  if (first) return first.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  return row.pincode ? `Pincode ${row.pincode}` : "Area not given";
}

// The middle 94% of the points, so a tutor in another city does not zoom the map out
function coreBounds(points) {
  if (!points.length) return null;
  const pick = (values, p) => {
    const s = [...values].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
  };
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  return L.latLngBounds([pick(lats, 0.03), pick(lngs, 0.03)], [pick(lats, 0.97), pick(lngs, 0.97)]);
}

// ---- Heatmap drawing: each point adds a soft disc; the sum is coloured on the group's ramp

const stampCache = new Map();
function stamp(r) {
  if (stampCache.has(r)) return stampCache.get(r);
  const c = document.createElement("canvas");
  c.width = c.height = r * 2;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, r * 2, r * 2);
  stampCache.set(r, c);
  return c;
}

const paletteCache = new Map();
function palette(stops) {
  const key = stops.join();
  if (paletteCache.has(key)) return paletteCache.get(key);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 256, 0);
  stops.forEach((s, i) => grad.addColorStop(i / (stops.length - 1), s));
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 1);
  const data = g.getImageData(0, 0, 256, 1).data;
  paletteCache.set(key, data);
  return data;
}

function drawHeat(ctx, map, size, dpr, points, ramp) {
  if (!points.length) return;
  const w = Math.round(size.x * dpr);
  const h = Math.round(size.y * dpr);
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const o = off.getContext("2d", { willReadFrequently: true });
  const r = Math.round(HEAT_RADIUS * dpr);
  const disc = stamp(r);
  o.globalAlpha = 0.22;
  for (const p of points) {
    const pt = map.latLngToContainerPoint([p.lat, p.lng]);
    const x = pt.x * dpr;
    const y = pt.y * dpr;
    if (x < -r || y < -r || x > w + r || y > h + r) continue;
    o.drawImage(disc, x - r, y - r);
  }
  const img = o.getImageData(0, 0, w, h);
  const d = img.data;
  const pal = palette(ramp);
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (!a) continue;
    const j = a * 4;
    d[i] = pal[j];
    d[i + 1] = pal[j + 1];
    d[i + 2] = pal[j + 2];
    d[i + 3] = Math.min(225, a * 2.4);
  }
  o.putImageData(img, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}

// Dots: parents as circles, tutors as squares (shape as well as colour);
// an approximate place is drawn hollow. 2px surface ring so overlapping marks stay apart.
function drawDots(ctx, map, points, color, surface, shape) {
  const sorted = [...points].sort((a, b) => Number(b.approx) - Number(a.approx)); // exact on top
  for (const p of sorted) {
    const { x, y } = map.latLngToContainerPoint([p.lat, p.lng]);
    ctx.beginPath();
    if (shape === "square") ctx.rect(x - 5, y - 5, 10, 10);
    else ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    if (p.approx) {
      ctx.fillStyle = surface;
      ctx.strokeStyle = color;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.strokeStyle = surface;
      ctx.fill();
      ctx.stroke();
    }
  }
}

// A Leaflet layer that is one canvas, redrawn after every pan and zoom
const CanvasLayer = L.Layer.extend({
  initialize(draw) {
    this._drawFn = draw;
  },
  onAdd(map) {
    this._map = map;
    this._canvas = L.DomUtil.create("canvas", "leaflet-zoom-hide");
    this._canvas.style.pointerEvents = "none";
    map.getPanes().overlayPane.appendChild(this._canvas);
    map.on("moveend zoomend resize viewreset", this.redraw, this);
    this.redraw();
  },
  onRemove(map) {
    L.DomUtil.remove(this._canvas);
    map.off("moveend zoomend resize viewreset", this.redraw, this);
  },
  setDraw(draw) {
    this._drawFn = draw;
    this.redraw();
    return this;
  },
  redraw() {
    if (!this._map) return;
    const map = this._map;
    const size = map.getSize();
    const dpr = window.devicePixelRatio || 1;
    const c = this._canvas;
    L.DomUtil.setPosition(c, map.containerPointToLayerPoint([0, 0]));
    c.width = Math.round(size.x * dpr);
    c.height = Math.round(size.y * dpr);
    c.style.width = `${size.x}px`;
    c.style.height = `${size.y}px`;
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);
    this._drawFn?.(ctx, map, size, dpr);
  },
});

function Tile({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none ring-1 ring-slate-200/70 dark:ring-slate-800">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p> : null}
    </div>
  );
}

function Toggle({ on, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
        on
          ? "border-slate-300 bg-white text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          : "border-slate-200 bg-slate-50 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
      }`}
    >
      {children}
    </button>
  );
}

const selectClass =
  "h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

/** @param {{ phases: Array<{ key: string, label: string, stages: string[] }> }} props  the lead stage groups */
export default function LocationMap({ phases = [] }) {
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dark" ? "dark" : "light";
  const colors = SERIES[mode];

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showParents, setShowParents] = useState(true);
  const [showTutors, setShowTutors] = useState(true);
  const [parentPhase, setParentPhase] = useState("all");
  const [tutorKind, setTutorKind] = useState("all");
  const [view, setView] = useState("heat");
  const [exactOnly, setExactOnly] = useState(false);
  const [allAreas, setAllAreas] = useState(false);
  const [hover, setHover] = useState(null);

  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const fittedRef = useRef(false);
  const liveRef = useRef({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/location-map`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || `Request failed (${res.status})`);
      setData(body);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const phaseOf = useCallback(
    (stage) => phases.find((p) => p.stages.includes(stage)) || null,
    [phases],
  );

  // What the filters let through, before the Parents / Tutors switches
  const parents = useMemo(() => (data?.parents || []).filter((p) =>
    (!exactOnly || !p.approx) && (parentPhase === "all" || phaseOf(p.stage)?.key === parentPhase)), [data, exactOnly, parentPhase, phaseOf]);
  const tutors = useMemo(() => (data?.tutors || []).filter((t) =>
    (!exactOnly || !t.approx) && (tutorKind === "all" || t.kind === tutorKind)), [data, exactOnly, tutorKind]);
  const visibleParents = useMemo(() => (showParents ? parents : []), [showParents, parents]);
  const visibleTutors = useMemo(() => (showTutors ? tutors : []), [showTutors, tutors]);

  // Parents with no approved tutor within NEAR_KM (approved tutors as the exact-only switch allows)
  const farFromTutor = useMemo(() => {
    const approved = (data?.tutors || []).filter((t) => t.kind === "approved" && (!exactOnly || !t.approx));
    const far = new Set();
    for (const p of parents) {
      let nearest = Infinity;
      for (const t of approved) {
        const km = kmBetween(p, t);
        if (km < nearest) nearest = km;
        if (nearest <= NEAR_KM) break;
      }
      if (nearest > NEAR_KM) far.add(p);
    }
    return far;
  }, [data, parents, exactOnly]);

  const areaRows = useMemo(() => {
    const rows = new Map();
    const row = (name) => {
      if (!rows.has(name)) rows.set(name, { name, parents: 0, tutors: 0, approved: 0, far: 0 });
      return rows.get(name);
    };
    for (const p of visibleParents) {
      const r = row(areaOf(p));
      r.parents += 1;
      if (farFromTutor.has(p)) r.far += 1;
    }
    for (const t of visibleTutors) {
      const r = row(areaOf(t));
      r.tutors += 1;
      if (t.kind === "approved") r.approved += 1;
    }
    return [...rows.values()].sort((a, b) => b.parents - a.parents || b.tutors - a.tutors || a.name.localeCompare(b.name));
  }, [visibleParents, visibleTutors, farFromTutor]);

  // Map: made once
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return undefined;
    const map = L.map(mapEl.current, { zoomSnap: 0.5, scrollWheelZoom: true }).setView(DEFAULT_CENTER, 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);
    const layer = new CanvasLayer(null).addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    // Hover: the nearest mark (dots) or everyone around the pointer (heatmap)
    const onMove = (e) => {
      const { parents: ps, tutors: ts, view: v } = liveRef.current;
      const at = e.containerPoint;
      const reach = v === "dots" ? DOT_HIT : HEAT_RADIUS;
      const near = (rows, who) => rows
        .map((p) => ({ p, who, d: map.latLngToContainerPoint([p.lat, p.lng]).distanceTo(at) }))
        .filter((x) => x.d <= reach);
      const hits = [...near(ps || [], "parent"), ...near(ts || [], "tutor")].sort((a, b) => a.d - b.d);
      if (!hits.length) { setHover(null); return; }
      const metresPerPx = 40075016.686 * Math.cos((e.latlng.lat * Math.PI) / 180) / 2 ** (map.getZoom() + 8);
      setHover({ x: at.x, y: at.y, hits, view: v, km: (reach * metresPerPx) / 1000 });
    };
    map.on("mousemove", onMove);
    map.on("mouseout movestart zoomstart", () => setHover(null));

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Redraw whenever what is shown changes
  useEffect(() => {
    liveRef.current = { parents: visibleParents, tutors: visibleTutors, view };
    const layer = layerRef.current;
    if (!layer) return;
    layer.setDraw((ctx, map, size, dpr) => {
      if (view === "heat") {
        // Parents on top: there are fewer of them, and they are what tutors are matched to
        drawHeat(ctx, map, size, dpr, visibleTutors, RAMPS.tutor);
        drawHeat(ctx, map, size, dpr, visibleParents, RAMPS.parent);
      } else {
        drawDots(ctx, map, visibleTutors, colors.tutor, colors.surface, "square");
        drawDots(ctx, map, visibleParents, colors.parent, colors.surface, "circle");
      }
    });
    setHover(null);
  }, [visibleParents, visibleTutors, view, colors]);

  const fitAll = useCallback(() => {
    const bounds = coreBounds([...(data?.parents || []), ...(data?.tutors || [])]);
    if (bounds && mapRef.current) mapRef.current.fitBounds(bounds, { padding: [24, 24] });
  }, [data]);
  useEffect(() => {
    if (data && !fittedRef.current) {
      fittedRef.current = true;
      fitAll();
    }
  }, [data, fitAll]);

  const t = data?.totals;
  const parentsExact = parents.filter((p) => !p.approx).length;
  const tutorsOnly = tutors.filter((x) => x.kind !== "partial");
  const partialCount = tutors.length - tutorsOnly.length;

  return (
    <div className="animate-slideFade space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Where parents and tutors are</h2>
          <p className="mt-0.5 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
            Parents in blue, tutors in green. Hover the map to see who is there. Places marked approximate
            come from a pincode or an area name, not the person&apos;s own pin.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          Could not load the map data: {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Tile
          icon={Users}
          tone="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
          label="Parents on the map"
          value={t ? `${parents.length} of ${t.parents}` : "—"}
          sub={t ? `${parentsExact} exact pins · ${parents.length - parentsExact} by pincode · ${t.parentsNoLocation} with no location` : ""}
        />
        <Tile
          icon={GraduationCap}
          tone="bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
          label="Tutors on the map"
          value={t ? tutorsOnly.length + partialCount : "—"}
          sub={t ? `${tutorsOnly.length} registered (${tutorsOnly.filter((x) => !x.approx).length} exact) · ${partialCount} partial form` : ""}
        />
        <Tile
          icon={AlertTriangle}
          tone="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"
          label={`No approved tutor within ${NEAR_KM} km`}
          value={t ? `${farFromTutor.size} parents` : "—"}
          sub={t ? `of the ${parents.length} parents on the map with these filters` : ""}
        />
      </div>

      {/* Filters: one row above the map */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <Toggle on={showParents} onClick={() => setShowParents((v) => !v)}>
          <span className="h-3 w-3 rounded-full" style={{ background: colors.parent }} aria-hidden="true" />
          Parents <span className="tabular-nums text-slate-500 dark:text-slate-400">{parents.length}</span>
        </Toggle>
        <Toggle on={showTutors} onClick={() => setShowTutors((v) => !v)}>
          <span className="h-3 w-3 rounded-[3px]" style={{ background: colors.tutor }} aria-hidden="true" />
          Tutors <span className="tabular-nums text-slate-500 dark:text-slate-400">{tutors.length}</span>
        </Toggle>
        <label className="sr-only" htmlFor="map-parent-stage">Parent stage</label>
        <select id="map-parent-stage" value={parentPhase} onChange={(e) => setParentPhase(e.target.value)} className={selectClass}>
          <option value="all">All parent stages</option>
          {phases.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
        <label className="sr-only" htmlFor="map-tutor-kind">Tutor status</label>
        <select id="map-tutor-kind" value={tutorKind} onChange={(e) => setTutorKind(e.target.value)} className={selectClass}>
          <option value="all">All tutors</option>
          {TUTOR_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
        </select>
        <div className="inline-flex h-9 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700" role="group" aria-label="Map view">
          {[["heat", "Heatmap"], ["dots", "Dots"]].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={`px-3 text-sm font-semibold transition ${view === key
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-700 dark:text-slate-200">
          <input type="checkbox" checked={exactOnly} onChange={(e) => setExactOnly(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
          Exact locations only
        </label>
        <button
          type="button"
          onClick={fitAll}
          className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
          Fit to all
        </button>
      </div>

      <div className="location-heatmap relative overflow-hidden rounded-2xl ring-1 ring-slate-200/70 dark:ring-slate-800">
        <div ref={mapEl} className="h-[560px] w-full" />
        {loading && !data ? (
          <div className="absolute inset-0 z-[500] flex items-center justify-center bg-white/60 text-sm font-medium text-slate-600 dark:bg-slate-950/60 dark:text-slate-300">
            Loading the map…
          </div>
        ) : null}
        {hover ? <HoverCard hover={hover} colors={colors} phaseOf={phaseOf} /> : null}
        <Legend view={view} colors={colors} showParents={showParents} showTutors={showTutors} />
      </div>

      {/* The same data as a table */}
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 px-5 py-3 dark:border-slate-800">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
            By area
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            What the map shows, with the filters above. Parents with no area name are grouped by pincode.
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th scope="col" className="px-5 py-2.5 text-left">Area</th>
              <th scope="col" className="px-3 py-2.5 text-right">Parents</th>
              <th scope="col" className="px-3 py-2.5 text-right">Tutors</th>
              <th scope="col" className="px-3 py-2.5 text-right">Approved tutors</th>
              <th scope="col" className="px-5 py-2.5 text-right">Parents with no approved tutor within {NEAR_KM} km</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {(allAreas ? areaRows : areaRows.slice(0, AREA_ROWS)).map((r) => (
              <tr key={r.name} className="text-slate-700 dark:text-slate-200">
                <th scope="row" className="px-5 py-2 text-left font-medium">{r.name}</th>
                <td className="px-3 py-2 text-right tabular-nums">{r.parents}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.tutors}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.approved}</td>
                <td className="px-5 py-2 text-right tabular-nums">
                  {r.far ? <span className="font-semibold text-slate-900 dark:text-white">{r.far}</span> : <span className="text-slate-400">0</span>}
                </td>
              </tr>
            ))}
            {!areaRows.length ? (
              <tr><td colSpan={5} className="px-5 py-6 text-center text-slate-500">Nothing to show with these filters.</td></tr>
            ) : null}
          </tbody>
        </table>
        {areaRows.length > AREA_ROWS ? (
          <div className="border-t border-slate-100 p-3 text-center dark:border-slate-800">
            <button type="button" onClick={() => setAllAreas((v) => !v)} className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              {allAreas ? "Show fewer areas" : `Show all ${areaRows.length} areas`}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Legend({ view, colors, showParents, showTutors }) {
  const ramp = (stops) => `linear-gradient(90deg, ${stops.join(", ")})`;
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-xl bg-white/95 px-3 py-2 text-xs text-slate-700 shadow-md ring-1 ring-slate-200 dark:bg-slate-900/95 dark:text-slate-200 dark:ring-slate-700">
      {view === "heat" ? (
        <div className="space-y-1.5">
          {showParents ? (
            <div className="flex items-center gap-2">
              <span className="w-14 font-semibold">Parents</span>
              <span className="h-2.5 w-24 rounded-full" style={{ background: ramp(RAMPS.parent) }} aria-hidden="true" />
            </div>
          ) : null}
          {showTutors ? (
            <div className="flex items-center gap-2">
              <span className="w-14 font-semibold">Tutors</span>
              <span className="h-2.5 w-24 rounded-full" style={{ background: ramp(RAMPS.tutor) }} aria-hidden="true" />
            </div>
          ) : null}
          <div className="flex justify-between pl-16 text-[11px] text-slate-500 dark:text-slate-400"><span>fewer</span><span>more</span></div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: colors.parent }} />Parent</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[2px]" style={{ background: colors.tutor }} />Tutor</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-slate-500" />Approximate place</span>
        </div>
      )}
    </div>
  );
}

function HoverCard({ hover, colors, phaseOf }) {
  const { x, y, hits, view, km } = hover;
  const left = x > 260 ? x - 250 : x + 14;
  const style = { left, top: Math.max(8, y - 12) };
  const parentsHere = hits.filter((h) => h.who === "parent").map((h) => h.p);
  const tutorsHere = hits.filter((h) => h.who === "tutor").map((h) => h.p);
  const tally = (rows, label) => {
    const counts = {};
    for (const r of rows) counts[label(r)] = (counts[label(r)] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join(", ");
  };
  const box = "pointer-events-none absolute z-[650] w-60 rounded-xl bg-white px-3 py-2 text-xs text-slate-700 shadow-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700";

  if (view === "heat") {
    return (
      <div className={box} style={style} role="status">
        <p className="font-semibold text-slate-900 dark:text-white">Within about {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}</p>
        {parentsHere.length ? (
          <p className="mt-1 flex gap-1.5">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: colors.parent }} />
            <span><b>{parentsHere.length} parents</b>: {tally(parentsHere, (p) => (phaseOf(p.stage)?.label || p.stage).toLowerCase())}</span>
          </p>
        ) : null}
        {tutorsHere.length ? (
          <p className="mt-1 flex gap-1.5">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-[2px]" style={{ background: colors.tutor }} />
            <span><b>{tutorsHere.length} tutors</b>: {tally(tutorsHere, (t) => kindLabel(t.kind).toLowerCase())}</span>
          </p>
        ) : null}
      </div>
    );
  }

  const first = hits[0];
  const more = hits.length - 1;
  const p = first.p;
  return (
    <div className={box} style={style} role="status">
      <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
        <span className={`h-2.5 w-2.5 ${first.who === "parent" ? "rounded-full" : "rounded-[2px]"}`} style={{ background: first.who === "parent" ? colors.parent : colors.tutor }} />
        {first.who === "parent" ? "Parent" : "Tutor"} {p.ref ? `· ${p.ref}` : ""}
      </p>
      <p className="mt-1">
        {first.who === "parent"
          ? <>Stage: <b>{p.stage}</b>{phaseOf(p.stage) ? ` (${phaseOf(p.stage).label})` : ""}</>
          : <>Status: <b>{kindLabel(p.kind)}</b></>}
      </p>
      <p>Area: {p.area || "—"}{p.pincode ? ` · ${p.pincode}` : ""}</p>
      <p className="text-slate-500 dark:text-slate-400">{p.how}{p.approx ? " (approximate)" : ""}</p>
      {more > 0 ? (
        <p className="mt-1 border-t border-slate-100 pt-1 text-slate-500 dark:border-slate-800 dark:text-slate-400">
          + {more} more here{parentsHere.length && tutorsHere.length ? ` (${parentsHere.length} parents, ${tutorsHere.length} tutors in all)` : ""}
        </p>
      ) : null}
    </div>
  );
}
