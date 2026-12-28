// The moving parts of the Maths, Physics and Chemistry pages: a 3D wave surface, an atom and a
// salt crystal drawn on a canvas for the top of each page, and small labs to play with (a parabola
// with sliders, mental maths tricks, a pendulum that swings at its real speed, a pH indicator,
// the first 20 elements). The canvases stop when off screen, and stay still
// for people who ask for less motion.
import { useEffect, useId, useMemo, useRef, useState } from "react";

const lessMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Runs draw(ctx, width, height, seconds, pointer) on every frame while the canvas is on screen
export function useCanvas(draw) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let width = 0, height = 0, frame = 0, seen = true;
    const start = performance.now();

    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const paint = (now) => {
      pointer.x += (pointer.tx - pointer.x) * 0.06; pointer.y += (pointer.ty - pointer.y) * 0.06;
      ctx.clearRect(0, 0, width, height);
      draw(ctx, width, height, Math.max(0, now - start) / 1000, pointer);
    };
    const loop = (now) => { paint(now); frame = seen ? requestAnimationFrame(loop) : 0; };
    const move = (event) => { pointer.tx = (event.clientX / window.innerWidth) * 2 - 1; pointer.ty = (event.clientY / window.innerHeight) * 2 - 1; };

    fit();
    const still = lessMotion();
    const sizes = new ResizeObserver(() => { fit(); if (still) paint(start + 4000); });
    sizes.observe(canvas);
    if (still) { paint(start + 4000); return () => sizes.disconnect(); }

    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !frame) frame = requestAnimationFrame(loop);
    });
    watch.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); sizes.disconnect(); window.removeEventListener("pointermove", move); };
  }, [draw]);
  return ref;
}

// Maths: a ripple on a 3D surface, z = sin(1.7r − t)·e^(−r²/12), turning slowly with the mouse
const N = 30;
function drawSurface(ctx, w, h, t, pointer) {
  const size = Math.min(w, h * 1.25) / 7.6;
  const cx = w / 2, cy = h / 2 + size * 0.35;
  const yaw = t * 0.12 + pointer.x * 0.5, pitch = 1.0 + pointer.y * 0.18;
  const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const points = [];
  for (let i = 0; i < N; i++) {
    const row = [];
    for (let j = 0; j < N; j++) {
      const x = (i / (N - 1)) * 6 - 3, y = (j / (N - 1)) * 6 - 3, r = Math.hypot(x, y);
      const z = Math.sin(r * 1.7 - t * 1.6) * Math.exp(-(r * r) / 12) * 1.05;
      const x1 = x * cy1 - y * sy1, y1 = x * sy1 + y * cy1;
      const depth = y1 * cp - z * sp, up = y1 * sp + z * cp;
      const k = 9 / (9 + depth);
      row.push([cx + x1 * size * k, cy - up * size * k, z, depth]);
    }
    points.push(row);
  }
  ctx.lineWidth = 1.15;
  const line = (a, b) => {
    const u = Math.min(1, Math.max(0, ((a[2] + b[2]) / 2 + 1) / 2));
    const fade = 0.35 + 0.65 * Math.min(1, Math.max(0, 1 - (a[3] + 3) / 7));
    ctx.strokeStyle = `hsla(${228 - u * 190}, 95%, ${58 + u * 8}%, ${fade})`;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (i + 1 < N) line(points[i][j], points[i + 1][j]);
    if (j + 1 < N) line(points[i][j], points[i][j + 1]);
  }
  // The highest points glow
  for (const row of points) for (const p of row) if (p[2] > 0.82) {
    ctx.fillStyle = "rgba(255, 214, 102, 0.9)"; ctx.beginPath(); ctx.arc(p[0], p[1], 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

// Physics: an atom, three electrons on tilted orbits round a glowing nucleus, among stars
const STARS = Array.from({ length: 90 }, (_, n) => [((n * 73) % 100) / 100, ((n * 37 + 11) % 100) / 100, 0.4 + ((n * 17) % 10) / 10, n]);
const NUCLEUS = [[0, 0, 0], [0.32, 0.1, 0.1], [-0.3, 0.12, -0.08], [0.06, -0.32, 0.12], [-0.1, 0.3, 0.2], [0.18, 0.2, -0.28], [-0.2, -0.2, -0.2], [0.26, -0.18, -0.12], [-0.05, 0.02, 0.34]];
const ORBITS = [0, Math.PI / 3, (Math.PI * 2) / 3];
function drawAtom(ctx, w, h, t, pointer) {
  for (const [x, y, s, n] of STARS) {
    ctx.fillStyle = `rgba(220, 230, 255, ${0.25 + 0.5 * Math.abs(Math.sin(t * 0.8 + n))})`;
    ctx.fillRect(x * w, y * h, s, s);
  }
  const size = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2;
  const spin = t * 0.25 + pointer.x * 0.6, tilt = pointer.y * 0.35;
  const view = ([x, y, z]) => {
    const x1 = x * Math.cos(spin) - z * Math.sin(spin), z1 = x * Math.sin(spin) + z * Math.cos(spin);
    const y2 = y * Math.cos(tilt) - z1 * Math.sin(tilt), z2 = y * Math.sin(tilt) + z1 * Math.cos(tilt);
    const k = 4 / (4 + z2);
    return [cx + x1 * size * k, cy + y2 * size * k, z2, k];
  };
  const onOrbit = (alpha, angle) => {
    const x = Math.cos(angle), y = Math.sin(angle) * 0.32, z = Math.sin(angle) * 0.95;
    return [x * Math.cos(alpha) - y * Math.sin(alpha), x * Math.sin(alpha) + y * Math.cos(alpha), z];
  };
  const things = [];
  ORBITS.forEach((alpha, n) => {
    for (let s = 0; s < 72; s++) {
      const a = view(onOrbit(alpha, (s / 72) * Math.PI * 2)), b = view(onOrbit(alpha, ((s + 1) / 72) * Math.PI * 2));
      things.push({ z: (a[2] + b[2]) / 2, paint: () => { ctx.strokeStyle = `rgba(150, 190, 255, ${0.16 + 0.3 * (1 - (a[2] + 1) / 2)})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
    }
    const at = t * (1.3 + n * 0.25) + n * 2.1;
    for (let tail = 14; tail >= 0; tail--) {
      const p = view(onOrbit(alpha, at - tail * 0.035));
      things.push({ z: p[2] - 0.001 * tail, paint: () => {
        const r = (tail ? 4.2 - tail * 0.25 : 6.5) * p[3];
        ctx.fillStyle = tail ? `rgba(34, 211, 238, ${0.5 - tail * 0.033})` : "#e0fbff";
        ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = tail ? 0 : 18;
        ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(r, 0.6), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      } });
    }
  });
  NUCLEUS.forEach((ball, n) => {
    const p = view(ball.map((v) => v * 0.42));
    things.push({ z: p[2], paint: () => {
      const r = size * 0.11 * p[3];
      const g = ctx.createRadialGradient(p[0] - r / 3, p[1] - r / 3, r / 5, p[0], p[1], r);
      g.addColorStop(0, n % 2 ? "#c4b5fd" : "#fda4af"); g.addColorStop(1, n % 2 ? "#5b21b6" : "#be123c");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
    } });
  });
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
  glow.addColorStop(0, "rgba(244, 114, 182, 0.35)"); glow.addColorStop(1, "rgba(139, 92, 246, 0)");
  ctx.fillStyle = glow; ctx.fillRect(cx - size, cy - size, size * 2, size * 2);
  things.sort((a, b) => b.z - a.z).forEach((thing) => thing.paint());
}

// Chemistry: a crystal of common salt, Na⁺ and Cl⁻ ions in turn on a cube, turning with the
// mouse. Now and then an electron jumps from a sodium to a chlorine, and bubbles rise behind it.
const LATTICE = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) LATTICE.push([i, j, k, (i + j + k + 3) % 2 ? "na" : "cl"]);
const BONDS = [];
LATTICE.forEach((a, n) => LATTICE.forEach((b, m) => {
  if (m > n && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) === 1) BONDS.push(a[3] === "na" ? [n, m] : [m, n]);
}));
const FIZZ = Array.from({ length: 34 }, (_, n) => [((n * 61) % 100) / 100, 0.05 + ((n * 29) % 10) / 70, 2 + ((n * 13) % 7), ((n * 47) % 100) / 100]);
function drawLattice(ctx, w, h, t, pointer) {
  for (const [x, speed, r, phase] of FIZZ) {
    const rise = (t * speed + phase) % 1;
    ctx.strokeStyle = `rgba(94, 234, 212, ${0.35 * Math.sin(rise * Math.PI)})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x * w + Math.sin(t * 1.4 + phase * 9) * 8, h + 20 - rise * (h + 40), r, 0, Math.PI * 2); ctx.stroke();
  }
  const size = Math.min(w, h) * 0.21, cx = w / 2, cy = h / 2;
  const yaw = t * 0.28 + pointer.x * 0.8, pitch = 0.55 + pointer.y * 0.4;
  const view = ([x, y, z]) => {
    const x1 = x * Math.cos(yaw) - z * Math.sin(yaw), z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
    const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
    const k = 5 / (5 + z2);
    return [cx + x1 * size * k, cy + y2 * size * k, z2, k];
  };
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 2.1);
  glow.addColorStop(0, "rgba(45, 212, 191, 0.28)"); glow.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  const spots = LATTICE.map(view);
  const things = [];
  BONDS.forEach(([a, b]) => {
    const p = spots[a], q = spots[b];
    things.push({ z: (p[2] + q[2]) / 2 + 0.01, paint: () => {
      ctx.strokeStyle = `rgba(190, 255, 240, ${0.1 + 0.28 * (1 - (p[2] + q[2] + 2) / 4)})`; ctx.lineWidth = 2.2 * p[3];
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    } });
  });
  // The electron that jumps: a new pair every 1.4 s
  const hop = BONDS[(Math.floor(t / 1.4) * 7) % BONDS.length], go = (t % 1.4) / 1.4;
  if (hop && go < 0.8) {
    const p = spots[hop[0]], q = spots[hop[1]], s = go / 0.8;
    things.push({ z: p[2] + (q[2] - p[2]) * s - 0.5, paint: () => {
      const x = p[0] + (q[0] - p[0]) * s, y = p[1] + (q[1] - p[1]) * s;
      ctx.fillStyle = "#fefce8"; ctx.shadowColor = "#facc15"; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    } });
  }
  LATTICE.forEach(([, , , kind], n) => {
    const p = spots[n];
    things.push({ z: p[2], paint: () => {
      const na = kind === "na", r = size * (na ? 0.14 : 0.21) * p[3];
      const g = ctx.createRadialGradient(p[0] - r / 3, p[1] - r / 3, r / 6, p[0], p[1], r);
      g.addColorStop(0, na ? "#ede9fe" : "#ecfccb"); g.addColorStop(0.45, na ? "#a78bfa" : "#4ade80"); g.addColorStop(1, na ? "#4c1d95" : "#065f46");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
      if (r > 9) {
        ctx.fillStyle = na ? "rgba(46, 16, 101, 0.85)" : "rgba(2, 44, 34, 0.85)";
        ctx.font = `800 ${Math.round(r * 0.8)}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(na ? "+" : "−", p[0] + r * 0.08, p[1] + r * 0.1);
      }
    } });
  });
  things.sort((a, b) => b.z - a.z).forEach((thing) => thing.paint());
}

export function LatticeCanvas({ className }) {
  return <canvas ref={useCanvas(drawLattice)} className={className} aria-hidden="true" />;
}

export function SurfaceCanvas({ className }) {
  return <canvas ref={useCanvas(drawSurface)} className={className} aria-hidden="true" />;
}
export function AtomCanvas({ className }) {
  return <canvas ref={useCanvas(drawAtom)} className={className} aria-hidden="true" />;
}

// ---- Maths lab: y = ax² + bx + c --------------------------------------------------------

const round = (v) => (Math.abs(v) < 0.005 ? "0" : String(Math.round(v * 100) / 100).replace("-", "−"));
function equation(a, b, c) {
  const terms = [[a, "x²"], [b, "x"], [c, ""]].filter(([k]) => k !== 0);
  if (!terms.length) return "y = 0";
  return "y = " + terms.map(([k, x], n) => {
    const sign = k < 0 ? (n ? " − " : "−") : n ? " + " : "";
    const size = Math.abs(k) === 1 && x ? "" : round(Math.abs(k));
    return sign + size + x;
  }).join("");
}

function Slider({ label, value, min, max, step, onChange, show = round }) {
  const id = useId();
  return (
    <div className="sx-slider">
      <label htmlFor={id}><span>{label}</span><b>{show(value)}</b></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ "--at": `${((value - min) / (max - min)) * 100}%` }} />
    </div>
  );
}

const X0 = -6, X1 = 6, Y0 = -6, Y1 = 8, GW = 420, GH = 340;
const gx = (x) => ((x - X0) / (X1 - X0)) * GW, gy = (y) => GH - ((y - Y0) / (Y1 - Y0)) * GH;

export function ParabolaLab() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(-4);
  const [c, setC] = useState(3);
  const facts = useMemo(() => {
    const d = b * b - 4 * a * c;
    if (a === 0) {
      if (b === 0) return { d: null, roots: [], kind: c === 0 ? "The line is y = 0" : "A flat line: no roots" };
      return { d: null, roots: [-c / b], kind: "A straight line: one root" };
    }
    const vx = -b / (2 * a), vertex = [vx, a * vx * vx + b * vx + c];
    if (d > 0) return { d, vertex, roots: [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].sort((p, q) => p - q), kind: "D > 0: two real roots" };
    if (d === 0) return { d, vertex, roots: [vx], kind: "D = 0: one repeated root" };
    return { d, vertex, roots: [], kind: "D < 0: no real roots" };
  }, [a, b, c]);
  const path = useMemo(() => {
    let out = "";
    for (let s = 0; s <= 240; s++) {
      const x = X0 + ((X1 - X0) * s) / 240, y = a * x * x + b * x + c;
      const py = Math.max(-40, Math.min(GH + 40, gy(y)));
      out += `${s ? "L" : "M"}${gx(x).toFixed(1)} ${py.toFixed(1)}`;
    }
    return out;
  }, [a, b, c]);

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox={`0 0 ${GW} ${GH}`}>
          {Array.from({ length: X1 - X0 + 1 }, (_, n) => <line key={"v" + n} x1={gx(X0 + n)} x2={gx(X0 + n)} y1="0" y2={GH} className="sx-grid-line" />)}
          {Array.from({ length: Y1 - Y0 + 1 }, (_, n) => <line key={"h" + n} y1={gy(Y0 + n)} y2={gy(Y0 + n)} x1="0" x2={GW} className="sx-grid-line" />)}
          <line x1="0" x2={GW} y1={gy(0)} y2={gy(0)} className="sx-axis" />
          <line y1="0" y2={GH} x1={gx(0)} x2={gx(0)} className="sx-axis" />
          <path d={path} className="sx-curve-glow" />
          <path d={path} className="sx-curve" />
          {facts.vertex && <circle cx={gx(facts.vertex[0])} cy={gy(facts.vertex[1])} r="6" className="sx-vertex" />}
          {facts.roots.map((r) => <circle key={r} cx={gx(r)} cy={gy(0)} r="7" className="sx-root" />)}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation" aria-live="polite">{equation(a, b, c)}</p>
        <Slider label="a" value={a} min={-2} max={2} step={0.5} onChange={setA} />
        <Slider label="b" value={b} min={-6} max={6} step={1} onChange={setB} />
        <Slider label="c" value={c} min={-6} max={6} step={1} onChange={setC} />
        <dl className="sx-readout" aria-live="polite">
          <div><dt>Discriminant</dt><dd>{facts.d === null ? "—" : `D = ${round(facts.d)}`}</dd></div>
          <div><dt>Roots</dt><dd>{facts.roots.length ? facts.roots.map((r) => `x = ${round(r)}`).join(", ") : "none"}</dd></div>
          <div><dt>Vertex</dt><dd>{facts.vertex ? `(${round(facts.vertex[0])}, ${round(facts.vertex[1])})` : "—"}</dd></div>
        </dl>
        <p className="sx-verdict">{facts.kind}</p>
      </div>
    </div>
  );
}

// ---- Physics lab: a pendulum, T = 2π√(L/g) ------------------------------------------------

const PLACES = [
  { name: "Earth", g: 9.81 },
  { name: "Moon", g: 1.62 },
  { name: "Mars", g: 3.71 },
  { name: "Jupiter", g: 24.79 },
];

export function PendulumLab() {
  const [length, setLength] = useState(1);
  const [place, setPlace] = useState(PLACES[0]);
  const arm = useRef(null);
  const period = 2 * Math.PI * Math.sqrt(length / place.g);
  const reach = 60 + (length / 2) * 190;

  useEffect(() => {
    const node = arm.current;
    if (!node) return undefined;
    if (lessMotion()) { node.setAttribute("transform", "rotate(18 210 30)"); return undefined; }
    const start = performance.now();
    let frame = 0;
    const swing = (now) => {
      const angle = 24 * Math.cos(((now - start) / 1000) * ((2 * Math.PI) / period));
      node.setAttribute("transform", `rotate(${angle.toFixed(2)} 210 30)`);
      frame = requestAnimationFrame(swing);
    };
    frame = requestAnimationFrame(swing);
    return () => cancelAnimationFrame(frame);
  }, [period]);

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph is-pendulum" aria-hidden="true">
        <svg viewBox="0 0 420 300">
          <path d="M150 30 H270" className="sx-ceiling" />
          {Array.from({ length: 9 }, (_, n) => <path key={n} d={`M${154 + n * 14} 30 l-10 -12`} className="sx-hatch" />)}
          <path d={`M${210 - reach * Math.sin(0.42)} ${30 + reach * Math.cos(0.42)} A${reach} ${reach} 0 0 0 ${210 + reach * Math.sin(0.42)} ${30 + reach * Math.cos(0.42)}`} className="sx-arc" />
          <g ref={arm}>
            <line x1="210" y1="30" x2="210" y2={30 + reach} className="sx-string" />
            <circle cx="210" cy={30 + reach} r="22" className="sx-bob-glow" />
            <circle cx="210" cy={30 + reach} r="15" className="sx-bob" />
          </g>
          <circle cx="210" cy="30" r="4.5" className="sx-pivot" />
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation">T = 2π√(L / g)</p>
        <Slider label="Length L" value={length} min={0.25} max={2} step={0.05} onChange={setLength} show={(v) => `${v.toFixed(2)} m`} />
        <div className="sx-places" role="group" aria-label="Where the pendulum swings">
          {PLACES.map((p) => (
            <button key={p.name} type="button" aria-pressed={p === place} className={p === place ? "is-on" : ""} onClick={() => setPlace(p)}>
              {p.name}<small>g = {p.g}</small>
            </button>
          ))}
        </div>
        <dl className="sx-readout" aria-live="polite">
          <div><dt>One swing (T)</dt><dd>{period.toFixed(2)} s</dd></div>
          <div><dt>Swings a minute</dt><dd>{(60 / period).toFixed(1)}</dd></div>
          <div><dt>Gravity (g)</dt><dd>{place.g} m/s²</dd></div>
        </dl>
        <p className="sx-verdict">Longer string or weaker gravity: a slower swing</p>
      </div>
    </div>
  );
}

// ---- Chemistry lab: pH and universal indicator ----------------------------------------------

// Universal indicator, pH 0 to 14
const INDICATOR = ["#d7191c", "#e8362a", "#f0592b", "#f6862a", "#fbb02d", "#f6d32b", "#cddc39", "#5cbf3f", "#1f9e6e", "#178f9e", "#1f6fbf", "#2f4fb0", "#4b3aa3", "#5e2c94", "#6a2285"];
const mix = (a, b, s) => {
  const p = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * s)).join(", ")})`;
};
const indicator = (ph) => { const i = Math.min(13, Math.floor(ph)); return mix(INDICATOR[i], INDICATOR[i + 1], ph - i); };

// Typical values at room temperature
const LIQUIDS = [
  { name: "Stomach acid", ph: 1.5 },
  { name: "Lemon juice", ph: 2.2 },
  { name: "Vinegar", ph: 2.9 },
  { name: "Black coffee", ph: 5 },
  { name: "Pure water", ph: 7 },
  { name: "Baking soda", ph: 8.3 },
  { name: "Milk of magnesia", ph: 10.5 },
  { name: "Bleach", ph: 12.5 },
];
const SUPER = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
function scientific(ph) {
  let e = Math.floor(-ph + 1e-9), m = 10 ** (-ph - e);
  if (m >= 9.95) { m = 1; e += 1; }
  return `${m.toFixed(1)} × 10${String(e).replace(/./g, (c) => SUPER[c])}`;
}
const times = (n) => Number(n.toPrecision(2)).toLocaleString("en-IN");
function describe(ph) {
  if (Math.abs(ph - 7) < 0.05) return { kind: "Neutral", litmus: "No change", note: "Exactly as much H⁺ as OH⁻: neither acid nor base" };
  const acid = ph < 7, far = Math.abs(ph - 7);
  return {
    kind: `${far > 4 ? "Strongly" : far > 2 ? "Moderately" : "Mildly"} ${acid ? "acidic" : "basic"}`,
    litmus: acid ? "Blue → red" : "Red → blue",
    note: acid ? `${times(10 ** (7 - ph))} times more H⁺ than pure water` : `${times(10 ** (ph - 7))} times less H⁺ than pure water`,
  };
}
const SCALE_TOP = 26, SCALE_H = 262;
const scaleY = (ph) => SCALE_TOP + SCALE_H - (ph / 14) * SCALE_H;
const FIZZING = [[96, 0], [128, 0.7], [162, 1.5], [196, 0.3], [140, 2.1], [182, 1.1], [112, 1.8]];

export function PhLab() {
  const [ph, setPh] = useState(2.2);
  const id = useId();
  const colour = indicator(ph);
  const facts = describe(ph);
  const named = LIQUIDS.find((l) => Math.abs(l.ph - ph) < 0.001);

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox="0 0 420 310" className="sx-ph" style={{ "--ink": colour }}>
          <defs>
            <clipPath id={`${id}-in`}><path d="M84 52 V262 Q84 290 112 290 H208 Q236 290 236 262 V52 Z" /></clipPath>
            <linearGradient id={`${id}-scale`} x1="0" y1="1" x2="0" y2="0">
              {INDICATOR.map((c, n) => <stop key={n} offset={n / 14} stopColor={c} />)}
            </linearGradient>
          </defs>
          <text x="160" y="28" className="sx-ph-name">{named ? named.name : `pH ${ph.toFixed(1)}`}</text>
          <ellipse cx="160" cy="294" rx="100" ry="10" className="sx-ph-pool" />
          <g clipPath={`url(#${id}-in)`}>
            <path className="sx-ph-liquid" d="M20 118 Q50 108 80 118 T140 118 T200 118 T260 118 T320 118 V300 H20 Z" />
            <rect x="80" y="122" width="160" height="170" className="sx-ph-depth" />
            {FIZZING.map(([x, wait]) => <circle key={x} cx={x} cy="280" r={3 + (x % 4)} className="sx-ph-bubble" style={{ animationDelay: `${wait}s` }} />)}
          </g>
          <path d="M74 50 H86 V262 Q86 288 112 288 H208 Q234 288 234 262 V50 H246" className="sx-ph-glass" />
          <path d="M100 66 V262" className="sx-ph-shine" />
          {[150, 190, 230, 270].map((y) => <path key={y} d={`M214 ${y} H234`} className="sx-ph-mark" />)}
          <rect x="318" y={SCALE_TOP} width="26" height={SCALE_H} rx="13" fill={`url(#${id}-scale)`} className="sx-ph-scale" />
          {[0, 2, 4, 6, 8, 10, 12, 14].map((n) => <text key={n} x="304" y={scaleY(n) + 5} className="sx-ph-tick">{n}</text>)}
          <text x="356" y={scaleY(1.2)} className="sx-ph-side">ACID</text>
          <text x="356" y={scaleY(7) + 4} className="sx-ph-side">NEUTRAL</text>
          <text x="356" y={scaleY(13.2)} className="sx-ph-side">BASE</text>
          <g className="sx-ph-pointer" style={{ transform: `translateY(${scaleY(ph) - scaleY(0)}px)` }}>
            <path d={`M262 ${scaleY(0)} H316`} />
            <circle cx="331" cy={scaleY(0)} r="11" />
          </g>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation">pH = −log[H⁺]</p>
        <div className="sx-places is-liquids" role="group" aria-label="Pick a liquid">
          {LIQUIDS.map((l) => (
            <button key={l.name} type="button" aria-pressed={l === named} className={l === named ? "is-on" : ""} onClick={() => setPh(l.ph)}>
              <i style={{ background: indicator(l.ph) }} aria-hidden="true" />{l.name}<small>pH ≈ {l.ph}</small>
            </button>
          ))}
        </div>
        <Slider label="Or set the pH" value={ph} min={0} max={14} step={0.1} onChange={setPh} show={(v) => v.toFixed(1)} />
        <dl className="sx-readout" aria-live="polite">
          <div><dt>pH</dt><dd>{ph.toFixed(1)}</dd></div>
          <div><dt>[H⁺] in mol/L</dt><dd>{scientific(ph)}</dd></div>
          <div><dt>Litmus paper</dt><dd>{facts.litmus}</dd></div>
        </dl>
        <p className="sx-verdict" style={{ background: colour, color: ph > 9.5 || ph < 1.2 ? "#ffffff" : "#04102a" }}>{facts.kind}</p>
        <p className="sx-note">{facts.note}. Each step on the pH scale is ten times the last.</p>
      </div>
    </div>
  );
}

// ---- Chemistry: the first 20 elements and their electrons ------------------------------------

// [symbol, name, atomic mass, neutrons in the most common isotope, valency, family, a fact]
const ELEMENTS = [
  ["H", "Hydrogen", 1.008, 0, 1, "nonmetal", "The lightest element of all, and about three-quarters of all the ordinary matter in the universe."],
  ["He", "Helium", 4.003, 2, 0, "noble", "Found in the Sun before it was found on Earth: its yellow line was first seen in sunlight during an 1868 eclipse, watched from India."],
  ["Li", "Lithium", 6.94, 4, 1, "alkali", "The lightest metal, light enough to float on water. It powers the battery in your phone."],
  ["Be", "Beryllium", 9.012, 5, 2, "earth", "Light and stiff, so the mirrors of the James Webb Space Telescope are made of it, coated in gold."],
  ["B", "Boron", 10.81, 6, 3, "metalloid", "Added to glass so it can take sudden heat without cracking: the borosilicate glass of lab beakers."],
  ["C", "Carbon", 12.011, 6, 4, "nonmetal", "Diamond and the ‘lead’ in your pencil are both pure carbon. Only the way the atoms are arranged is different."],
  ["N", "Nitrogen", 14.007, 7, 3, "nonmetal", "About 78% of every breath you take. Liquid nitrogen boils at −196 °C."],
  ["O", "Oxygen", 15.999, 8, 2, "nonmetal", "The most common element in the Earth's crust. Liquid oxygen is pale blue, and a magnet attracts it."],
  ["F", "Fluorine", 18.998, 10, 1, "halogen", "The most electronegative element: it pulls electrons harder than anything else. Its fluoride is in your toothpaste."],
  ["Ne", "Neon", 20.18, 10, 0, "noble", "Glows a bright red-orange when electricity passes through it: the classic neon sign."],
  ["Na", "Sodium", 22.99, 12, 1, "alkali", "Reacts so fast with water and air that it is kept under kerosene. With chlorine, it makes the salt on your table."],
  ["Mg", "Magnesium", 24.305, 12, 2, "earth", "Burns with a dazzling white light, which is why it is used in fireworks. It sits at the centre of every chlorophyll molecule."],
  ["Al", "Aluminium", 26.982, 14, 3, "metal", "The most common metal in the Earth's crust, yet it was once a luxury, until electrolysis made it cheap."],
  ["Si", "Silicon", 28.085, 14, 4, "metalloid", "Sand is mostly silicon dioxide, and pure silicon is the heart of every computer chip."],
  ["P", "Phosphorus", 30.974, 16, 3, "nonmetal", "White phosphorus glows in the dark and catches fire in air, so it is stored under water."],
  ["S", "Sulphur", 32.06, 16, 2, "nonmetal", "Burns with a blue flame. The smell of rotten eggs is its compound, hydrogen sulphide."],
  ["Cl", "Chlorine", 35.45, 18, 1, "halogen", "A poisonous yellow-green gas on its own, yet it keeps drinking water safe, and with sodium it makes common salt."],
  ["Ar", "Argon", 39.95, 22, 0, "noble", "Almost 1% of the air, the third most common gas in it. It fills light bulbs because it reacts with nothing."],
  ["K", "Potassium", 39.098, 20, 1, "alkali", "Reacts with water so fiercely that the hydrogen given off catches fire, with a lilac flame. Bananas are rich in it."],
  ["Ca", "Calcium", 40.078, 20, 2, "earth", "In your bones and teeth. Chalk, limestone and marble, the stone of the Taj Mahal, are all calcium carbonate."],
];
const FAMILIES = {
  alkali: ["Alkali metal", "#fb7185"],
  earth: ["Alkaline earth metal", "#fb923c"],
  metal: ["Metal", "#facc15"],
  metalloid: ["Metalloid", "#a3e635"],
  nonmetal: ["Non-metal", "#2dd4bf"],
  halogen: ["Halogen", "#38bdf8"],
  noble: ["Noble gas", "#c084fc"],
};
// Where each element sits in the short table: groups 1, 2 and 13 to 18 as eight columns
const PLACE = (z) => {
  if (z === 1) return [1, 1];
  if (z === 2) return [8, 1];
  if (z <= 10) return [z - 2, 2];
  if (z <= 18) return [z - 10, 3];
  return [z - 18, 4];
};
const shellsOf = (z) => {
  const out = [];
  for (const room of [2, 8, 8, 2]) { const n = Math.min(room, z - out.reduce((s, v) => s + v, 0)); if (n > 0) out.push(n); }
  return out;
};

export function ElementsLab() {
  const [z, setZ] = useState(11);
  const [symbol, name, mass, neutrons, valency, family, fact] = ELEMENTS[z - 1];
  const shells = shellsOf(z);
  const [familyName, tint] = FAMILIES[family];

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox="0 0 400 400" className="sx-bohr" style={{ "--tint": tint }}>
          <circle cx="200" cy="200" r="190" className="sx-bohr-halo" />
          {shells.map((count, s) => {
            const r = 70 + s * 36;
            return (
              <g key={`${z}-${s}`}>
                <circle cx="200" cy="200" r={r} className="sx-bohr-shell" />
                <g className="sx-bohr-spin" style={{ animationDuration: `${8 + s * 5}s`, animationDirection: s % 2 ? "reverse" : "normal" }}>
                  {Array.from({ length: count }, (_, e) => {
                    const a = (e / count) * Math.PI * 2 - Math.PI / 2;
                    return <circle key={e} cx={200 + r * Math.cos(a)} cy={200 + r * Math.sin(a)} r="7" className="sx-bohr-e" style={{ animationDelay: `${0.05 * (s * 8 + e)}s` }} />;
                  })}
                </g>
              </g>
            );
          })}
          <circle cx="200" cy="200" r="46" className="sx-bohr-core" />
          <text x="200" y="196" className="sx-bohr-sym">{symbol}</text>
          <text x="200" y="222" className="sx-bohr-pn">{z}p · {neutrons}n</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation">{name} <span className="sx-eq-soft">Z = {z}</span></p>
        <div className="sx-table" role="group" aria-label="The first 20 elements">
          {ELEMENTS.map(([s, n, , , , f], i) => {
            const [col, row] = PLACE(i + 1);
            return (
              <button key={s} type="button" aria-pressed={i + 1 === z} aria-label={`${n}, atomic number ${i + 1}`} className={i + 1 === z ? "is-on" : ""}
                style={{ gridColumn: col, gridRow: row, "--tint": FAMILIES[f][1] }} onClick={() => setZ(i + 1)}>
                <small>{i + 1}</small>{s}
              </button>
            );
          })}
        </div>
        <dl className="sx-readout" aria-live="polite">
          <div><dt>Electrons by shell</dt><dd>{shells.join(", ")}</dd></div>
          <div><dt>Atomic mass</dt><dd>{mass} u</dd></div>
          <div><dt>Valency</dt><dd>{valency}</dd></div>
        </dl>
        <p className="sx-verdict" style={{ background: tint }}>{familyName}</p>
        <p className="sx-note" aria-live="polite">{fact}</p>
      </div>
    </div>
  );
}

// ---- Maths: three mental maths tricks, worked step by step -----------------------------------

const comma = (n) => n.toLocaleString("en-IN");
const TRICKS = [
  {
    id: "five", tab: "Square a number ending in 5", rule: "(a5)² = a × (a + 1), then 25",
    min: 15, max: 195, step: 10, start: 75,
    work(n) {
      const a = (n - 5) / 10, front = a * (a + 1);
      return {
        question: `${n}²`,
        lines: [`Cover the 5. You are left with ${a}`, `Multiply it by the next number: ${a} × ${a + 1} = ${comma(front)}`, `Write 25 after it`],
        answer: comma(n * n),
        check: `${n} × ${n} = ${comma(n * n)}`,
        verdict: "Works for every number that ends in 5",
      };
    },
  },
  {
    id: "eleven", tab: "Multiply by 11", rule: "ab × 11 = a, (a + b), b",
    min: 12, max: 99, step: 1, start: 47,
    work(n) {
      const a = Math.floor(n / 10), b = n % 10, s = a + b;
      return {
        question: `${n} × 11`,
        lines: [`Pull the digits apart: ${a} _ ${b}`, `Add them: ${a} + ${b} = ${s}`, s < 10 ? `Put ${s} in the gap` : `Put ${s - 10} in the gap and carry 1 to the ${a}, making it ${a + 1}`],
        answer: comma(n * 11),
        check: `${n} × 11 = ${comma(n * 11)}`,
        verdict: s < 10 ? "No carry needed this time" : "With a carry, when the two digits add up to 10 or more",
      };
    },
  },
  {
    id: "nine", tab: "Divisible by 3 or 9?", rule: "Add the digits: if the sum divides, so does the number",
    min: 0, max: 0, step: 1, start: 48735,
    work(n) {
      const lines = [];
      let x = n;
      while (x >= 10) {
        const digits = String(x).split("").map(Number), sum = digits.reduce((p, q) => p + q, 0);
        lines.push(`${lines.length ? "Again" : "Add the digits"}: ${digits.join(" + ")} = ${sum}`);
        x = sum;
      }
      const by9 = n % 9 === 0, by3 = n % 3 === 0;
      lines.push(by9 ? `The digits end at 9, so ${comma(n)} divides by 9 (and by 3)` : by3 ? `The digits end at ${x}: it divides by 3 but not 9, so ${comma(n)} does the same` : `The digits end at ${x}, which does not divide by 3, so neither does ${comma(n)}`);
      return {
        question: `${comma(n)} ÷ ${by9 ? 9 : 3}?`,
        lines,
        answer: by9 ? comma(n / 9) : by3 ? comma(n / 3) : `remainder ${n % 3}`,
        check: by9 ? `${comma(n)} ÷ 9 = ${comma(n / 9)}` : by3 ? `${comma(n)} ÷ 3 = ${comma(n / 3)}` : `${comma(n)} = 3 × ${comma(Math.floor(n / 3))} + ${n % 3}`,
        verdict: by9 ? "Divisible by 9 and by 3" : by3 ? "Divisible by 3, not by 9" : "Not divisible by 3",
      };
    },
  },
];

export function TricksLab() {
  const [which, setWhich] = useState(0);
  const [values, setValues] = useState(() => TRICKS.map((t) => t.start));
  const trick = TRICKS[which], n = values[which];
  const work = trick.work(n);
  const set = (v) => setValues((old) => old.map((x, i) => (i === which ? v : x)));
  // A new five-digit number; often one made to divide by 9, so all three outcomes turn up
  const shuffle = () => {
    let v = 10000 + Math.floor(Math.random() * 89990);
    if (Math.random() < 0.4) v -= v % 9;
    set(v === n ? v + 9 : v);
  };

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph sx-trick" aria-hidden="true" key={`${trick.id}-${n}`}>
        <p className="sx-trick-q">{work.question}</p>
        <ol className="sx-trick-steps">
          {work.lines.map((line, i) => <li key={i} style={{ "--sd": `${0.15 + i * 0.35}s` }}><b>{i + 1}</b>{line}</li>)}
        </ol>
        <p className="sx-trick-a" style={{ "--sd": `${0.2 + work.lines.length * 0.35}s` }}><span>=</span> {work.answer}</p>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">{trick.rule}</p>
        <div className="sx-places is-tricks" role="group" aria-label="Pick a trick">
          {TRICKS.map((t, i) => (
            <button key={t.id} type="button" aria-pressed={i === which} className={i === which ? "is-on" : ""} onClick={() => setWhich(i)}>{t.tab}</button>
          ))}
        </div>
        {trick.max ? (
          <Slider label="Pick the number" value={n} min={trick.min} max={trick.max} step={trick.step} onChange={set} show={(v) => String(v)} />
        ) : (
          <button type="button" className="sx-shuffle" onClick={shuffle}>Try another number</button>
        )}
        <ol className="sx-sr-steps" aria-live="polite">
          {work.lines.map((line) => <li key={line}>{line}</li>)}
        </ol>
        <dl className="sx-readout" aria-live="polite">
          <div><dt>Question</dt><dd>{work.question}</dd></div>
          <div><dt>Answer</dt><dd>{work.answer}</dd></div>
          <div><dt>Checked</dt><dd>✓ {work.check}</dd></div>
        </dl>
        <p className="sx-verdict">{work.verdict}</p>
      </div>
    </div>
  );
}

// ---- Biology: a DNA double helix, turning with the mouse --------------------------------------

const STRAND = "ATGCGTACCTAGGCTAATCGGATCCATG";
const PAIR = { A: "T", T: "A", G: "C", C: "G" };
const BASE_INK = { A: "#f472b6", T: "#facc15", G: "#4ade80", C: "#38bdf8" };
const FLOATERS = Array.from({ length: 12 }, (_, n) => [((n * 37) % 100) / 100, ((n * 61 + 7) % 100) / 100, 18 + ((n * 13) % 5) * 9, n]);
function drawHelix(ctx, w, h, t, pointer) {
  // Soft cells drifting behind
  for (const [x, y, r, n] of FLOATERS) {
    const px = x * w + Math.sin(t * 0.3 + n) * 14, py = y * h + Math.cos(t * 0.25 + n * 2) * 12;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "rgba(134, 239, 172, 0.10)"); g.addColorStop(0.75, "rgba(134, 239, 172, 0.05)"); g.addColorStop(1, "rgba(134, 239, 172, 0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(134, 239, 172, 0.12)"; ctx.lineWidth = 1; ctx.stroke();
  }
  const size = Math.min(w, h), cx = w / 2, cy = h / 2;
  const n = STRAND.length, len = Math.min(Math.hypot(w, h) * 0.6, size * 1.6), r = size * 0.15, depth = size * 1.6;
  const lean = -0.5, cl = Math.cos(lean), sl = Math.sin(lean), tip = pointer.y * 0.35, ct = Math.cos(tip), st = Math.sin(tip);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.6);
  glow.addColorStop(0, "rgba(74, 222, 128, 0.22)"); glow.addColorStop(1, "rgba(74, 222, 128, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  const place = (x, y, z) => {
    const y1 = y * ct - z * st, z1 = y * st + z * ct;
    const k = 1 / (1 + z1 / depth);
    return [cx + (x * cl - y1 * sl) * k, cy + (x * sl + y1 * cl) * k, z1, k];
  };
  const one = [], two = [];
  for (let i = 0; i < n; i++) {
    const s = (i / (n - 1) - 0.5) * len, a = i * 0.56 + t * 0.7 + pointer.x * 1.2;
    one.push(place(r * Math.cos(a), s, r * Math.sin(a)));
    two.push(place(r * Math.cos(a + Math.PI), s, r * Math.sin(a + Math.PI)));
  }
  const things = [];
  const fade = (z) => 0.35 + 0.65 * Math.min(1, Math.max(0, 0.5 - z / (2 * r)));
  [[one, "134, 239, 172"], [two, "249, 168, 212"]].forEach(([strand, rgb]) => {
    for (let i = 0; i + 1 < n; i++) {
      const p = strand[i], q = strand[i + 1];
      things.push({ z: (p[2] + q[2]) / 2, paint: () => {
        ctx.strokeStyle = `rgba(${rgb}, ${fade((p[2] + q[2]) / 2)})`; ctx.lineWidth = 6 * p[3]; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      } });
    }
  });
  for (let i = 0; i < n; i++) {
    const p = one[i], q = two[i], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], base = STRAND[i];
    [[p, BASE_INK[base]], [q, BASE_INK[PAIR[base]]]].forEach(([end, ink]) => {
      const z = (end[2] + (p[2] + q[2]) / 2) / 2;
      things.push({ z: z + 0.5, paint: () => {
        ctx.globalAlpha = fade(z); ctx.strokeStyle = ink; ctx.lineWidth = 4 * end[3]; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(end[0], end[1]); ctx.lineTo(m[0], m[1]); ctx.stroke(); ctx.globalAlpha = 1;
      } });
      things.push({ z: end[2] - 0.5, paint: () => {
        ctx.globalAlpha = fade(end[2]); ctx.fillStyle = "#f0fdf4"; ctx.shadowColor = ink; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(end[0], end[1], 4.5 * end[3], 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      } });
    });
  }
  things.sort((a, b) => b.z - a.z).forEach((thing) => thing.paint());
}

export function HelixCanvas({ className }) {
  return <canvas ref={useCanvas(drawHelix)} className={className} aria-hidden="true" />;
}

// ---- Biology lab: Mendel's pea plants and a Punnett square ----------------------------------

const TRAITS = [
  { id: "height", tab: "Plant height", letter: "T", big: "Tall", small: "Dwarf" },
  { id: "colour", tab: "Seed colour", letter: "Y", big: "Yellow", small: "Green" },
  { id: "shape", tab: "Seed shape", letter: "R", big: "Round", small: "Wrinkled" },
];
const WRINKLE = Array.from({ length: 49 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2, r = 25 + 3.2 * Math.sin(a * 9);
  return `${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
}).join("") + "Z";

// One pea plant or seed, drawn round (0, 0)
function Pea({ trait, strong }) {
  if (trait === "height") {
    const top = strong ? -40 : -2;
    return (
      <g className="sx-pea-plant">
        <path d={`M0 38 V${top}`} className="sx-pea-stem" />
        {(strong ? [26, 8, -10, -26] : [26, 12]).map((y, i) => (
          <path key={y} d={i % 2 ? `M0 ${y} q-16 -4 -20 -14 q12 0 20 14` : `M0 ${y} q16 -4 20 -14 q-12 0 -20 14`} className="sx-pea-leaf" />
        ))}
        <circle cx="0" cy={top - 6} r="7.5" className="sx-pea-flower" />
      </g>
    );
  }
  if (trait === "colour") return <g><circle r="25" fill={strong ? "#facc15" : "#4ade80"} className="sx-pea-seed" /><circle cx="-8" cy="-9" r="6" className="sx-pea-shine" /></g>;
  return <g>{strong ? <circle r="25" className="sx-pea-seed is-plain" /> : <path d={WRINKLE} className="sx-pea-seed is-plain" />}<circle cx="-8" cy="-9" r="5" className="sx-pea-shine" /></g>;
}

function verdictOf(a, b) {
  const key = [a, b].sort().join(" ");
  if (key === "Aa Aa") return "Mendel's 3 : 1 ratio, as in his second generation";
  if (key === "AA aa") return "Every child is a hybrid: Mendel's first generation";
  if (key === "Aa aa") return "A 1 : 1 ratio: this is a test cross";
  if (key === "AA AA" || key === "aa aa") return "True-breeding: every child is like its parents";
  return "All show the dominant trait, but half carry the hidden one";
}

export function PunnettLab() {
  const [trait, setTrait] = useState(TRAITS[0]);
  const [mum, setMum] = useState("Aa");
  const [dad, setDad] = useState("Aa");
  const L = trait.letter, l = L.toLowerCase();
  const write = (g) => g.replace(/A/g, L).replace(/a/g, l);
  const rows = mum.split(""), cols = dad.split("");
  const kids = rows.map((x) => cols.map((y) => [x, y].sort().join("")));
  const flat = kids.flat();
  const count = { AA: 0, Aa: 0, aa: 0 };
  flat.forEach((k) => { count[k] += 1; });
  const strong = count.AA + count.Aa;
  const geno = ["AA", "Aa", "aa"].filter((g) => count[g]).map((g) => `${count[g]} ${write(g)}`).join(" : ");
  const pheno = [[strong, trait.big], [4 - strong, trait.small]].filter(([c]) => c).map(([c, name]) => `${c} ${name.toLowerCase()}`).join(" : ");
  const pick = (label, value, set) => (
    <div className="sx-parent" role="group" aria-label={label}>
      <span>{label}</span>
      {["AA", "Aa", "aa"].map((g) => (
        <button key={g} type="button" aria-pressed={g === value} className={g === value ? "is-on" : ""} onClick={() => set(g)}>
          {write(g)}<small>{g === "aa" ? trait.small : trait.big}</small>
        </button>
      ))}
    </div>
  );

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox="0 0 420 380" className="sx-punnett">
          <text x="250" y="26" className="sx-pun-cap">Parent 2 gives {write(cols[0])} or {write(cols[1])}</text>
          <text x="22" y="230" className="sx-pun-cap" transform="rotate(-90 22 230)">Parent 1 gives {write(rows[0])} or {write(rows[1])}</text>
          {cols.map((g, j) => <text key={`c${j}`} x={150 + j * 140} y="62" className="sx-pun-gamete">{write(g)}</text>)}
          {rows.map((g, i) => <text key={`r${i}`} x="62" y={146 + i * 140} className="sx-pun-gamete">{write(g)}</text>)}
          {kids.map((row, i) => row.map((k, j) => (
            <g key={`${trait.id}-${mum}-${dad}-${i}-${j}`} className="sx-pun-cell" style={{ "--pd": `${(i * 2 + j) * 0.09}s` }}>
              <rect x={84 + j * 140} y={78 + i * 140} width="132" height="132" rx="18" className={k === "aa" ? "is-weak" : ""} />
              <g transform={`translate(${150 + j * 140} ${136 + i * 140})`}><Pea trait={trait.id} strong={k !== "aa"} /></g>
              <text x={150 + j * 140} y={200 + i * 140} className="sx-pun-kid">{write(k)}</text>
            </g>
          )))}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">{trait.big} ({L}) is dominant over {trait.small.toLowerCase()} ({l})</p>
        <div className="sx-places is-tricks" role="group" aria-label="Pick a trait">
          {TRAITS.map((x) => <button key={x.id} type="button" aria-pressed={x === trait} className={x === trait ? "is-on" : ""} onClick={() => setTrait(x)}>{x.tab}</button>)}
        </div>
        {pick("Parent 1", mum, setMum)}
        {pick("Parent 2", dad, setDad)}
        <dl className="sx-readout" aria-live="polite">
          <div><dt>Genes</dt><dd>{geno}</dd></div>
          <div><dt>What they look like</dt><dd>{pheno}</dd></div>
          <div><dt>Chance of {trait.small.toLowerCase()}</dt><dd>{((4 - strong) / 4) * 100}%</dd></div>
        </dl>
        <p className="sx-verdict">{verdictOf(mum, dad)}</p>
        <p className="sx-note">Each box is one equally likely child. A {l} only shows when there is no {L} to hide it.</p>
      </div>
    </div>
  );
}

// ---- Biology: a plant cell and an animal cell, part by part --------------------------------

const PARTS = {
  wall: { name: "Cell wall", nick: "The cell's armour", where: "Plant cells only", job: "A rigid layer of cellulose outside the membrane. It gives a plant cell its fixed shape and its strength." },
  membrane: { name: "Cell membrane", nick: "The gatekeeper", where: "Plant and animal cells", job: "A thin, flexible boundary that lets some substances in and out and keeps others out: it is selectively permeable." },
  nucleus: { name: "Nucleus", nick: "The control centre", where: "Plant and animal cells", job: "Holds the DNA, the cell's instructions, and directs everything the cell does. The dark spot inside is the nucleolus." },
  vacuole: { name: "Vacuole", nick: "The storage sac", where: "Large in plants, small in animals", job: "A plant cell has one large vacuole full of cell sap, which keeps the cell firm. In animal cells, vacuoles are small, if there are any." },
  chloroplast: { name: "Chloroplast", nick: "The kitchen of the cell", where: "Plant cells only", job: "Contains green chlorophyll and makes food by photosynthesis, from carbon dioxide and water, using sunlight." },
  mito: { name: "Mitochondria", nick: "The powerhouse", where: "Plant and animal cells", job: "Release the energy stored in food by respiration, and store it as ATP, the energy currency of the cell." },
  er: { name: "Endoplasmic reticulum", nick: "The transport network", where: "Plant and animal cells", job: "A network of membranes that carries materials through the cell. Rough ER has ribosomes on it; smooth ER makes fats." },
  golgi: { name: "Golgi apparatus", nick: "The post office", where: "Plant and animal cells", job: "Packs the materials made in the cell and sends them where they are needed. It also makes lysosomes." },
  ribo: { name: "Ribosomes", nick: "The protein factories", where: "Plant and animal cells", job: "Tiny particles, some free and some on the rough ER, where the cell builds its proteins." },
  lyso: { name: "Lysosomes", nick: "The suicide bags", where: "Mostly animal cells", job: "Small sacs of digestive enzymes that break down waste and worn-out parts of the cell." },
};
const CELLS = {
  plant: ["wall", "membrane", "nucleus", "vacuole", "chloroplast", "mito", "er", "golgi", "ribo"],
  animal: ["membrane", "nucleus", "mito", "er", "golgi", "ribo", "lyso", "vacuole"],
};
const BLOB = Array.from({ length: 73 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, r = 146 + 7 * Math.sin(a * 3) + 4 * Math.cos(a * 5);
  return `${i ? "L" : "M"}${(200 + r * Math.cos(a)).toFixed(1)} ${(180 + r * 0.9 * Math.sin(a)).toFixed(1)}`;
}).join("") + "Z";
const Mito = ({ x, y, turn }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <ellipse rx="23" ry="11" className="sx-c-mito" />
    <path d="M-15 0 l4 -6 l4 12 l4 -12 l4 12 l4 -12 l4 12 l3 -6" className="sx-c-cristae" />
  </g>
);
const Chloro = ({ x, y, turn }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <ellipse rx="21" ry="11" className="sx-c-chloro" />
    {[-11, -3, 5, 13].map((dx) => <rect key={dx} x={dx - 3} y="-5" width="5" height="10" rx="1.5" className="sx-c-grana" />)}
  </g>
);
const Golgi = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} className="sx-c-golgi">
    {[0, 7, 14, 21].map((d) => <path key={d} d={`M${-22 + d / 3} ${d - 10} q${22 - d / 3} ${-12 + d / 4} ${44 - (2 * d) / 3} 0`} />)}
    <circle cx="27" cy="2" r="3" /><circle cx="-26" cy="8" r="2.5" />
  </g>
);
const Er = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 11, 22].map((d) => <path key={d} d={`M${d} 0 q9 9 0 18 t0 18 t0 18 t0 18`} className="sx-c-er" />)}
  </g>
);
const RIBO = { plant: [[162, 100], [154, 122], [175, 140], [150, 160], [130, 300], [270, 112], [345, 150], [120, 150]], animal: [[262, 150], [270, 176], [266, 205], [276, 226], [150, 92], [330, 190], [190, 250], [95, 170], [230, 300]] };

export function CellLab() {
  const [kind, setKind] = useState("animal");
  const [part, setPart] = useState("nucleus");
  const parts = CELLS[kind];
  const on = parts.includes(part) ? part : "nucleus";
  const info = PARTS[on];
  const look = (id) => `sx-c-part${id === on ? " is-on" : " is-dim"}`;
  const pick = (id) => () => setPart(id);
  const plant = kind === "plant";

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 400 360" className="sx-cell" aria-hidden="true">
          {plant ? (
            <>
              <g className={look("wall")} onClick={pick("wall")}><rect x="34" y="28" width="332" height="304" rx="30" className="sx-c-wall" /></g>
              <g className={look("membrane")} onClick={pick("membrane")}><rect x="46" y="40" width="308" height="280" rx="22" className="sx-c-mem" /></g>
              <g className={look("vacuole")} onClick={pick("vacuole")}><ellipse cx="232" cy="196" rx="94" ry="76" className="sx-c-vac" /></g>
              <g className={look("nucleus")} onClick={pick("nucleus")}><circle cx="104" cy="100" r="36" className="sx-c-nuc" /><circle cx="110" cy="95" r="12" className="sx-c-nucleolus" /></g>
              <g className={look("chloroplast")} onClick={pick("chloroplast")}>
                {[[202, 66, 0], [306, 68, -12], [84, 186, 80], [228, 300, 0], [92, 286, 30], [338, 232, 85]].map(([x, y, a]) => <Chloro key={`${x}-${y}`} x={x} y={y} turn={a} />)}
              </g>
              <g className={look("mito")} onClick={pick("mito")}><Mito x={250} y={78} turn={12} /><Mito x={306} y={300} turn={-14} /></g>
              <g className={look("er")} onClick={pick("er")}><Er x={142} y={66} /></g>
              <g className={look("golgi")} onClick={pick("golgi")}><Golgi x={90} y={238} /></g>
            </>
          ) : (
            <>
              <g className={look("membrane")} onClick={pick("membrane")}><path d={BLOB} className="sx-c-mem is-animal" /></g>
              <g className={look("nucleus")} onClick={pick("nucleus")}><circle cx="186" cy="170" r="44" className="sx-c-nuc" /><circle cx="194" cy="163" r="14" className="sx-c-nucleolus" /></g>
              <g className={look("mito")} onClick={pick("mito")}>
                {[[118, 110, 30], [302, 210, -30], [148, 266, 10], [262, 278, -8]].map(([x, y, a]) => <Mito key={`${x}-${y}`} x={x} y={y} turn={a} />)}
              </g>
              <g className={look("er")} onClick={pick("er")}><Er x={238} y={138} /></g>
              <g className={look("golgi")} onClick={pick("golgi")}><Golgi x={272} y={100} /></g>
              <g className={look("lyso")} onClick={pick("lyso")}>{[[104, 206, 9], [322, 140, 8], [212, 288, 8]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="sx-c-lyso" />)}</g>
              <g className={look("vacuole")} onClick={pick("vacuole")}>{[[124, 168, 11], [300, 252, 9]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="sx-c-vac" />)}</g>
            </>
          )}
          <g className={look("ribo")} onClick={pick("ribo")}>{RIBO[kind].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" className="sx-c-ribo" />)}</g>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-places is-cells" role="group" aria-label="Which cell">
          {["animal", "plant"].map((k) => <button key={k} type="button" aria-pressed={k === kind} className={k === kind ? "is-on" : ""} onClick={() => setKind(k)}>{k === "plant" ? "Plant cell" : "Animal cell"}</button>)}
        </div>
        <div className="sx-chips-pick" role="group" aria-label="Parts of the cell">
          {parts.map((id) => <button key={id} type="button" aria-pressed={id === on} className={id === on ? "is-on" : ""} onClick={pick(id)}>{PARTS[id].name}</button>)}
        </div>
        <p className="sx-equation is-rule" aria-live="polite">{info.name}</p>
        <dl className="sx-readout is-two">
          <div><dt>Nickname</dt><dd>{info.nick}</dd></div>
          <div><dt>Found in</dt><dd>{info.where}</dd></div>
        </dl>
        <p className="sx-note is-big" aria-live="polite">{info.job}</p>
      </div>
    </div>
  );
}
