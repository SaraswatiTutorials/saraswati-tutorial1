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
// One-hue ramps for the heatmap, few (light) → many (dark). The heatmap shows one group
// at a time: two overlapping heatmaps blend into a colour nobody can read.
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
const DOT_HIT = 9; // px
const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru
// Base maps in the style of Google Maps, with no key needed: Esri's World Street Map, and
// its dark grey map in dark mode. (Real Google Maps needs a paid Google Maps API key;
// CARTO's maps now need an account.)
const BASE_MAPS = {
  light: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  dark: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
};
const BASE_MAP_CREDIT = "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors";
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

// ---- Heatmap: every person adds a soft (Gaussian) spot and overlapping spots add up,
// so busy places merge into areas. Spots are sized in km, so the picture keeps its
// meaning at every zoom. A place that is only approximate (a pincode or area centre)
// is spread twice as wide with the same total weight, instead of piling up on one point.
// Colours run along the group's ramp, scaled to the busiest place in view.

const HEAT_KM = 1.4; // how far one person's spot reaches
const HEAT_MIN_PX = 24;
const HEAT_MAX_PX = 90;
const APPROX_SPREAD = 2;
const HEAT_STEP = 2; // the surface is worked out every 2 px and smoothed when drawn

function heatRadiusPx(map) {
  const metresPerPx = (40075016.686 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / 2 ** (map.getZoom() + 8);
  return Math.max(HEAT_MIN_PX, Math.min(HEAT_MAX_PX, (HEAT_KM * 1000) / metresPerPx));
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

/** The density surface for one group, as an image the size of the map / HEAT_STEP. */
function heatImage(map, size, points, ramp, maxAlpha = 0.8) {
  if (!points.length) return null;
  const S = HEAT_STEP;
  const gw = Math.ceil(size.x / S);
  const gh = Math.ceil(size.y / S);
  const grid = new Float32Array(gw * gh);
  const R = heatRadiusPx(map);
  for (const p of points) {
    const pt = map.latLngToContainerPoint([p.lat, p.lng]);
    const r = p.approx ? R * APPROX_SPREAD : R;
    if (pt.x < -r || pt.y < -r || pt.x > size.x + r || pt.y > size.y + r) continue;
    const weight = p.approx ? 1 / (APPROX_SPREAD * APPROX_SPREAD) : 1;
    const inv = 1 / (2 * (r / 2.6) ** 2);
    const x0 = Math.max(0, Math.floor((pt.x - r) / S));
    const x1 = Math.min(gw - 1, Math.ceil((pt.x + r) / S));
    const y0 = Math.max(0, Math.floor((pt.y - r) / S));
    const y1 = Math.min(gh - 1, Math.ceil((pt.y + r) / S));
    for (let gy = y0; gy <= y1; gy++) {
      const dy = gy * S - pt.y;
      const row = gy * gw;
      for (let gx = x0; gx <= x1; gx++) {
        const dx = gx * S - pt.x;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r * r) grid[row + gx] += weight * Math.exp(-d2 * inv);
      }
    }
  }
  // Scaled to the busy places in view (the 97th percentile, so one very busy spot does
  // not wash out the rest); one lone person is never the darkest colour
  const lit = [];
  for (let i = 0; i < grid.length; i += 3) if (grid[i] > 0.05) lit.push(grid[i]);
  lit.sort((a, b) => a - b);
  const max = Math.max(2.5, lit.length ? lit[Math.floor(lit.length * 0.99)] : 0);
  const out = document.createElement("canvas");
  out.width = gw;
  out.height = gh;
  const o = out.getContext("2d");
  const img = o.createImageData(gw, gh);
  const d = img.data;
  const pal = palette(ramp);
  for (let i = 0; i < grid.length; i++) {
    const v = grid[i];
    if (v < 0.015) continue;
    const t = Math.min(1, Math.sqrt(v / max)); // more contrast at the low end, so single people still show
    const j = Math.min(255, Math.round(t * 255)) * 4;
    const k = i * 4;
    d[k] = pal[j];
    d[k + 1] = pal[j + 1];
    d[k + 2] = pal[j + 2];
    d[k + 3] = Math.round(255 * Math.min(maxAlpha, 0.12 + t * 0.8) * Math.min(1, v / 0.5)); // soft edges
  }
  o.putImageData(img, 0, 0);
  return out;
}

/** One or both groups' heat, in order (the last on top), each with its own opacity cap. */
function drawHeat(ctx, map, size, groups) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const { points, ramp, maxAlpha } of groups) {
    const img = heatImage(map, size, points, ramp, maxAlpha);
    if (img) ctx.drawImage(img, 0, 0, img.width * HEAT_STEP, img.height * HEAT_STEP);
  }
  ctx.restore();
}

// Dots: parents as circles, tutors as squares (shape as well as colour);
// an approximate place is drawn hollow. 2px surface ring so overlapping marks stay apart.
function drawDots(ctx, map, points, color, surface, shape, scale = 1) {
  const sorted = [...points].sort((a, b) => Number(b.approx) - Number(a.approx)); // exact on top
  const half = 5 * scale;
  for (const p of sorted) {
    const { x, y } = map.latLngToContainerPoint([p.lat, p.lng]);
    ctx.beginPath();
    if (shape === "square") ctx.rect(x - half, y - half, half * 2, half * 2);
    else ctx.arc(x, y, 5.5 * scale, 0, Math.PI * 2);
    ctx.lineWidth = scale < 1 ? 1.5 : 2;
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

// ---- Clusters: everyone inside the same 76 px square of the screen is counted together.
// Parents get a blue circle, tutors a green rounded square, each sized by its count (area
// grows with the number) and side by side where both are there. Regrouped at every zoom.

const CLUSTER_PX = 76;
const bubbleRadius = (count) => Math.min(19, 9 + 2.6 * Math.sqrt(count));

function clusterBubbles(map, size, parents, tutors) {
  const cells = new Map();
  const add = (p, who) => {
    const pt = map.latLngToContainerPoint([p.lat, p.lng]);
    if (pt.x < -CLUSTER_PX || pt.y < -CLUSTER_PX || pt.x > size.x + CLUSTER_PX || pt.y > size.y + CLUSTER_PX) return;
    const key = `${Math.floor(pt.x / CLUSTER_PX)}:${Math.floor(pt.y / CLUSTER_PX)}`;
    let c = cells.get(key);
    if (!c) {
      c = { sx: 0, sy: 0, count: 0, parents: [], tutors: [] };
      cells.set(key, c);
    }
    c.sx += pt.x;
    c.sy += pt.y;
    c.count += 1;
    (who === "parent" ? c.parents : c.tutors).push(p);
  };
  for (const p of parents) add(p, "parent");
  for (const t of tutors) add(t, "tutor");
  const bubbles = [];
  for (const c of cells.values()) {
    const x = c.sx / c.count;
    const y = c.sy / c.count;
    const rp = c.parents.length ? bubbleRadius(c.parents.length) : 0;
    const rt = c.tutors.length ? bubbleRadius(c.tutors.length) : 0;
    const both = rp > 0 && rt > 0;
    // Side by side with a small gap, never on top of each other
    if (rp) bubbles.push({ who: "parent", x: both ? x - rp - 1.5 : x, y, r: rp, cell: c });
    if (rt) bubbles.push({ who: "tutor", x: both ? x + rt + 1.5 : x, y, r: rt, cell: c });
  }
  return bubbles;
}

function drawClusters(ctx, bubbles, colors) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Shapes first, then every number, so a neighbouring bubble never covers a count
  for (const b of bubbles) {
    ctx.beginPath();
    if (b.who === "tutor" && ctx.roundRect) ctx.roundRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, b.r * 0.38);
    else if (b.who === "tutor") ctx.rect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    else ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.who === "parent" ? colors.parent : colors.tutor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.surface;
    ctx.stroke();
  }
  for (const b of bubbles) {
    const count = b.who === "parent" ? b.cell.parents.length : b.cell.tutors.length;
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${b.r >= 14 ? 12 : 11}px "Inter Variable", Inter, system-ui, sans-serif`;
    ctx.fillText(String(count), b.x, b.y + 0.5);
  }
  ctx.restore();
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
  const [heatOf, setHeatOf] = useState("both");
  const [exactOnly, setExactOnly] = useState(false);
  const [allAreas, setAllAreas] = useState(false);
  const [hover, setHover] = useState(null);

  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const tilesRef = useRef(null);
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
    tilesRef.current = L.tileLayer(BASE_MAPS[document.documentElement.classList.contains("dark") ? "dark" : "light"], {
      attribution: BASE_MAP_CREDIT,
      maxZoom: 19,
    }).addTo(map);
    const layer = new CanvasLayer(null).addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    // Hover: the nearest mark (dots) or everyone around the pointer (heatmap)
    const onMove = (e) => {
      const { parents: ps, tutors: ts, view: v, bubbles } = liveRef.current;
      const at = e.containerPoint;
      if (v === "clusters") {
        const b = (bubbles || []).find((x) => Math.hypot(x.x - at.x, x.y - at.y) <= x.r + 2);
        setHover(b ? { x: at.x, y: at.y, view: v, cell: b.cell } : null);
        return;
      }
      const reach = v === "dots" ? DOT_HIT : heatRadiusPx(map);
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
    liveRef.current = { parents: visibleParents, tutors: visibleTutors, view, bubbles: [] };
    const layer = layerRef.current;
    if (!layer) return;
    layer.setDraw((ctx, map, size) => {
      if (view === "clusters") {
        const bubbles = clusterBubbles(map, size, visibleParents, visibleTutors);
        liveRef.current.bubbles = bubbles;
        drawClusters(ctx, bubbles, colors);
      } else if (view === "heat" && heatOf === "both") {
        // Tutors underneath and a little lighter, parents on top
        drawHeat(ctx, map, size, [
          { points: visibleTutors, ramp: RAMPS.tutor, maxAlpha: 0.62 },
          { points: visibleParents, ramp: RAMPS.parent, maxAlpha: 0.75 },
        ]);
      } else if (view === "heat") {
        // The heat of one group, the other group as small marks on top
        const ofParents = heatOf === "parent";
        drawHeat(ctx, map, size, [{ points: ofParents ? visibleParents : visibleTutors, ramp: ofParents ? RAMPS.parent : RAMPS.tutor, maxAlpha: 0.8 }]);
        if (ofParents) drawDots(ctx, map, visibleTutors, colors.tutor, colors.surface, "square", 0.7);
        else drawDots(ctx, map, visibleParents, colors.parent, colors.surface, "circle", 0.7);
      } else {
        drawDots(ctx, map, visibleTutors, colors.tutor, colors.surface, "square");
        drawDots(ctx, map, visibleParents, colors.parent, colors.surface, "circle");
      }
    });
    setHover(null);
  }, [visibleParents, visibleTutors, view, heatOf, colors, mode]);

  useEffect(() => {
    tilesRef.current?.setUrl(BASE_MAPS[mode]);
  }, [mode]);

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
          {[["heat", "Heatmap"], ["clusters", "Clusters"], ["dots", "Dots"]].map(([key, label]) => (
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
        {view === "heat" ? (
          <div className="inline-flex h-9 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="group" aria-label="Heatmap of">
            <span className="px-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">Heat of</span>
            {[["both", "Both"], ["parent", "Parents"], ["tutor", "Tutors"]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={heatOf === key}
                onClick={() => setHeatOf(key)}
                className={`h-7 rounded-lg px-2.5 text-xs font-semibold transition ${heatOf === key
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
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
        <Legend view={view} heatOf={heatOf} colors={colors} showParents={showParents} showTutors={showTutors} />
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

function Legend({ view, heatOf, colors, showParents, showTutors }) {
  const ramp = (stops) => `linear-gradient(90deg, ${stops.join(", ")})`;
  const parentMark = <span className="h-3 w-3 rounded-full" style={{ background: colors.parent }} aria-hidden="true" />;
  const tutorMark = <span className="h-3 w-3 rounded-[3px]" style={{ background: colors.tutor }} aria-hidden="true" />;
  const box = "pointer-events-none absolute bottom-3 left-3 z-[500] rounded-xl bg-white/95 px-3 py-2 text-xs text-slate-700 shadow-md ring-1 ring-slate-200 dark:bg-slate-900/95 dark:text-slate-200 dark:ring-slate-700";
  if (view === "clusters") {
    return (
      <div className={box}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {showParents ? <span className="flex items-center gap-1.5">{parentMark}Parents</span> : null}
          {showTutors ? <span className="flex items-center gap-1.5">{tutorMark}Tutors</span> : null}
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">The number is how many are there. Zoom in to split a group.</p>
      </div>
    );
  }
  if (view === "heat" && heatOf === "both") {
    return (
      <div className={box}>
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
      </div>
    );
  }
  if (view === "heat") {
    const ofParents = heatOf === "parent";
    return (
      <div className={box}>
        <div className="flex items-center gap-2">
          <span className="w-14 font-semibold">{ofParents ? "Parents" : "Tutors"}</span>
          <span className="h-2.5 w-24 rounded-full" style={{ background: ramp(ofParents ? RAMPS.parent : RAMPS.tutor) }} aria-hidden="true" />
        </div>
        <div className="flex justify-between pl-16 text-[11px] text-slate-500 dark:text-slate-400"><span>fewer</span><span>more</span></div>
        {(ofParents ? showTutors : showParents) ? (
          <div className="mt-1 flex items-center gap-1.5">{ofParents ? tutorMark : parentMark}{ofParents ? "Each tutor" : "Each parent"}</div>
        ) : null}
      </div>
    );
  }
  return (
    <div className={box}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5">{parentMark}Parent</span>
        <span className="flex items-center gap-1.5">{tutorMark}Tutor</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-slate-500" />Approximate place</span>
      </div>
    </div>
  );
}

function HoverCard({ hover, colors, phaseOf }) {
  const { x, y, view, km } = hover;
  const hits = hover.hits || [];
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

  if (view === "clusters") {
    const { parents: ps, tutors: ts } = hover.cell;
    const areas = [...new Set([...ps, ...ts].map((r) => r.area).filter(Boolean))].slice(0, 3);
    return (
      <div className={box} style={style} role="status">
        <p className="font-semibold text-slate-900 dark:text-white">{areas.length ? areas.join(", ") : "Here"}</p>
        {ps.length ? (
          <p className="mt-1 flex gap-1.5">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: colors.parent }} />
            <span><b>{ps.length} {ps.length === 1 ? "parent" : "parents"}</b>: {tally(ps, (p) => (phaseOf(p.stage)?.label || p.stage).toLowerCase())}</span>
          </p>
        ) : null}
        {ts.length ? (
          <p className="mt-1 flex gap-1.5">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-[2px]" style={{ background: colors.tutor }} />
            <span><b>{ts.length} {ts.length === 1 ? "tutor" : "tutors"}</b>: {tally(ts, (t) => kindLabel(t.kind).toLowerCase())}</span>
          </p>
        ) : null}
        {[...ps, ...ts].some((r) => r.approx) ? (
          <p className="mt-1 text-slate-500 dark:text-slate-400">Some places are approximate (pincode or area).</p>
        ) : null}
      </div>
    );
  }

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
