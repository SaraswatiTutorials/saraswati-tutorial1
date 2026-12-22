// The moving parts of the Maths and Physics pages: a 3D wave surface and an atom drawn on a
// canvas for the top of each page, and two small labs to play with (a parabola with sliders, and
// a pendulum that swings at its real speed). The canvases stop when off screen, and stay still
// for people who ask for less motion.
import { useEffect, useId, useMemo, useRef, useState } from "react";

const lessMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Runs draw(ctx, width, height, seconds, pointer) on every frame while the canvas is on screen
function useCanvas(draw) {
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
      draw(ctx, width, height, (now - start) / 1000, pointer);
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
