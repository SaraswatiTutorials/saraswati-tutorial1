// The moving parts of the Science page: a cloud of particles that turns from a planet into a flask
// into a leaf (physics, chemistry, biology), a circuit to build, one pan of chai seen through
// three sciences, and a balance that only sits level when the equation is balanced.
import { useState } from "react";
import { useCanvas } from "./stemLab";

// ─── One cloud, three sciences ───────────────────────────────────────────────

const COUNT = 1900, GOLD = Math.PI * (3 - Math.sqrt(5));
const some = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; // the same "random" every time

// A planet with a ring
const planet = (i) => {
  if (i < 1050) {
    const y = 1 - (2 * (i + 0.5)) / 1050, r = Math.sqrt(1 - y * y), a = i * GOLD;
    return [Math.cos(a) * r * 0.92, y * 0.92, Math.sin(a) * r * 0.92];
  }
  const a = i * GOLD, r = 1.28 + Math.sqrt(some(i, 1)) * 0.55;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  return [x * 0.95, x * 0.31 + z * 0.05, z];
};
// A conical flask, half full
const flaskWidth = (y) => (y > 0.45 ? 0.27 : 0.27 + ((0.45 - y) / 1.6) * 0.98);
const flask = (i) => {
  const a = i * GOLD;
  if (i < 110) return [Math.cos(a) * 0.36, 1.35, Math.sin(a) * 0.36]; // the lip
  if (i < 860) { const y = 1.35 - 2.5 * Math.pow((i - 110) / 750, 0.72), r = flaskWidth(y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }
  const y = -1.15 + some(i, 2) * 0.82, r = flaskWidth(y) * 0.93 * Math.sqrt(some(i, 3));
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
// A leaf: its edge, its veins and its skin, bent a little
const leafWidth = (u) => 0.98 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.85);
const bend = (x, y) => [x, y, 0.32 * Math.cos(y * 1.1) - Math.abs(x) * 0.38];
const leaf = (i) => {
  const side = i % 2 ? 1 : -1;
  if (i < 440) { const u = i / 440; return bend(side * leafWidth(u), -1.15 + u * 2.6); }
  if (i < 600) { const u = (i - 440) / 160; return bend(0, -1.65 + u * 3.05); }
  if (i < 1090) { const v = i - 600, rib = Math.floor(v / 82), along = (v % 82) / 82, u = 0.1 + rib * 0.115, up = u + along * 0.13; return bend(side * leafWidth(up) * along * 0.97, -1.15 + up * 2.6); }
  const u = 0.03 + some(i, 4) * 0.94;
  return bend((some(i, 5) * 2 - 1) * leafWidth(u) * 0.95, -1.15 + u * 2.6);
};
const SHAPES = [
  { name: "Physics", ink: [96, 165, 250], tip: [251, 191, 36] },
  { name: "Chemistry", ink: [45, 212, 191], tip: [251, 146, 60] },
  { name: "Biology", ink: [132, 204, 22], tip: [244, 114, 182] },
].map((shape, n) => ({ ...shape, points: Array.from({ length: COUNT }, (_, i) => [planet, flask, leaf][n](i)) }));
const accentOf = [(i) => i >= 1050, (i) => i >= 860, (i) => i >= 440 && i < 1090];
// Fine lines that hold each shape together once the particles have settled
const steps = (n, at) => Array.from({ length: n + 1 }, (_, k) => at(k / n));
const hoop = (r, y) => steps(48, (u) => [Math.cos(u * 6.2832) * r, y, Math.sin(u * 6.2832) * r]);
const LINES = [
  [...[1.28, 1.56, 1.83].map((r) => hoop(r, 0).map(([x, , z]) => [x * 0.95, x * 0.31 + z * 0.05, z])), ...[-0.62, -0.32, 0, 0.32, 0.62].map((y) => hoop(Math.sqrt(0.8464 - y * y), y))],
  [hoop(0.36, 1.35), hoop(0.27, 1.24), hoop(0.27, 0.45), hoop(flaskWidth(-0.33), -0.33), hoop(flaskWidth(-1.15), -1.15),
    ...[0, 1, 2, 3, 4, 5].map((k) => steps(14, (u) => { const y = 1.35 - u * 2.5, r = flaskWidth(y), a = k * 1.0472; return [Math.cos(a) * r, y, Math.sin(a) * r]; }))],
  [...[1, -1].map((side) => steps(40, (u) => bend(side * leafWidth(u), -1.15 + u * 2.6))), steps(20, (u) => bend(0, -1.65 + u * 3.05)),
    ...[0, 1, 2, 3, 4, 5].flatMap((rib) => [1, -1].map((side) => steps(10, (v) => { const up = 0.1 + rib * 0.115 + v * 0.13; return bend(side * leafWidth(up) * v * 0.97, -1.15 + up * 2.6); })))],
];
const HOLD = 4.3, TURN = 1.7;
const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

function drawCloud(ctx, w, h, t, pointer) {
  const size = Math.min(w / 4, h / 3.9), cx = w / 2, cy = h * 0.47;
  const n = Math.floor(t / (HOLD + TURN)), s = t - n * (HOLD + TURN);
  const now = n % 3, next = (n + 1) % 3, A = SHAPES[now], B = SHAPES[next];
  const yaw = t * 0.42 + pointer.x * 0.7, tilt = 0.16 + pointer.y * 0.3;
  // A leaf seen from its edge is a line, so it sways instead of turning
  const angleOf = (k) => (k === 2 ? Math.sin(t * 0.7) * 0.75 + pointer.x * 0.5 : yaw);
  const ca = Math.cos(angleOf(now)), sa = Math.sin(angleOf(now)), cb = Math.cos(angleOf(next)), sb = Math.sin(angleOf(next));
  const cp = Math.cos(tilt), sp = Math.sin(tilt);
  const all = smooth((s - HOLD) / TURN);

  const tone = A.ink.map((v, k) => Math.round(v + (B.ink[k] - v) * all));
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w / 2, size * 2.3));
  glow.addColorStop(0, `rgba(${tone}, 0.24)`); glow.addColorStop(1, `rgba(${tone}, 0)`);
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < COUNT; i++) {
    const m = smooth((s - HOLD - some(i, 6) * 0.6) / (TURN - 0.6));
    const p = A.points[i], q = B.points[i];
    const boil = now === 1 && i >= 860 ? Math.sin(t * 2 + i) * 0.03 : 0;
    const ax = p[0] * ca + p[2] * sa, az = -p[0] * sa + p[2] * ca, bx = q[0] * cb + q[2] * sb, bz = -q[0] * sb + q[2] * cb;
    const burst = Math.sin(m * Math.PI) * 0.55, a = i * GOLD + t;
    const x = ax + (bx - ax) * m + Math.cos(a) * burst, y0 = p[1] + boil + (q[1] - p[1]) * m + Math.sin(a * 1.3) * burst, z0 = az + (bz - az) * m;
    const y = y0 * cp - z0 * sp, z = y0 * sp + z0 * cp, k = 6 / (6 - z);
    const from = accentOf[now](i) ? A.tip : A.ink, to = accentOf[next](i) ? B.tip : B.ink;
    const near = Math.min(1, Math.max(0.16, 0.56 + z * 0.36));
    ctx.fillStyle = `rgba(${from.map((v, c) => Math.round(v + (to[c] - v) * m))}, ${near})`;
    ctx.beginPath(); ctx.arc(cx + x * size * k, cy - y * size * k, (0.6 + near * 1.35) * k, 0, 7); ctx.fill();
  }
  const settled = 1 - smooth((s - HOLD) / 0.5), form = smooth((s - HOLD - TURN + 0.55) / 0.55);
  for (const [shape, cos, sin, strength] of [[now, ca, sa, settled], [next, cb, sb, form]]) {
    if (!strength) continue;
    ctx.strokeStyle = `rgba(${SHAPES[shape].ink}, ${0.42 * strength})`; ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const line of LINES[shape]) line.forEach(([px, py, pz], i) => {
      const x = px * cos + pz * sin, z1 = -px * sin + pz * cos, y = py * cp - z1 * sp, k = 6 / (6 - (py * sp + z1 * cp));
      ctx[i ? "lineTo" : "moveTo"](cx + x * size * k, cy - y * size * k);
    });
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";

  ctx.textAlign = "center"; ctx.font = '800 17px "Plus Jakarta Sans Variable", sans-serif';
  const label = (shape, alpha) => { ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`; ctx.fillText(shape.name, cx, Math.min(h - 10, cy + size * 2.02)); };
  if (all < 0.5) label(A, 1 - all * 2); else label(B, all * 2 - 1);
}
export function CloudCanvas({ className }) {
  return <canvas ref={useCanvas(drawCloud)} className={className} aria-hidden="true" />;
}

// ─── Build a circuit ─────────────────────────────────────────────────────────

const VOLT = 1.5, OHM = 10;
const tidy = (v, digits = 2) => String(Number(v.toFixed(digits)));

function Bulb({ x, y, glow, out, onClick }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`sx-bulb${out ? " is-out" : ""}`} onClick={onClick}>
      <circle r="46" className="sx-bulb-halo" style={{ opacity: glow, transform: `scale(${0.6 + glow * 0.7})` }} />
      <circle r="22" className="sx-bulb-glass" style={{ fill: `rgba(253, 224, 71, ${0.06 + glow * 0.9})` }} />
      {!out && <path d="M-11 11L-5 -5L0 5L5 -5L11 11" className="sx-bulb-wire" style={{ stroke: glow > 0.05 ? "#fff7d6" : "#94a3b8" }} />}
      {out && <path d="M-9 -9L9 9M9 -9L-9 9" className="sx-bulb-gone" />}
    </g>
  );
}

export function CircuitLab() {
  const [way, setWay] = useState("series");
  const [cells, setCells] = useState(2);
  const [bulbs, setBulbs] = useState(2);
  const [out, setOut] = useState([]);
  const series = way === "series";
  const list = Array.from({ length: bulbs }, (_, n) => n);
  const isOut = (n) => out.includes(n);
  const lit = list.filter((n) => !isOut(n)).length;
  const volts = cells * VOLT;
  const open = series ? lit < bulbs : lit === 0;
  const total = open ? 0 : series ? OHM * bulbs : OHM / lit;
  const amps = open ? 0 : volts / total;
  const powerOf = (n) => (open || isOut(n) ? 0 : series ? amps * amps * OHM : (volts * volts) / OHM);
  const glowOf = (n) => (powerOf(n) ? Math.min(1, 0.12 + 0.88 * Math.pow(powerOf(n) / 3.6, 0.5)) : 0);
  const flip = (n) => () => setOut(isOut(n) ? out.filter((x) => x !== n) : [...out, n]);
  const count = (set) => (v) => { set(v); setOut([]); };
  const xs = list.map((n) => (series ? 60 + (300 * (n + 1)) / (bulbs + 1) : 170 + n * (bulbs === 3 ? 85 : 130)));
  const speed = (i) => (i ? `${Math.max(0.35, 0.42 / Math.sqrt(i)).toFixed(2)}s` : "0s");
  const last = Math.max(...xs);
  const flow = (d, i, key) => <path key={key} d={d} className="sx-flow" style={{ animationDuration: speed(i), opacity: i ? 1 : 0 }} />;
  const lost = out.filter((n) => n < bulbs).length;
  let says;
  if (series && lost) says = "One gap and the whole loop stops. In series there is only one path, so every bulb goes out.";
  else if (!series && lost && lit) says = "The others do not even blink. In parallel each bulb has its own path. That is how the rooms in your home are wired.";
  else if (!lit) says = "Every bulb is out, so there is no path left for the current.";
  else if (bulbs === 1) says = "With one bulb, series and parallel are the same thing. Add another bulb.";
  else if (series) says = `The ${bulbs} bulbs share the ${tidy(volts)} V, so each gets only ${tidy(volts / bulbs)} V and glows less. Now take one bulb out.`;
  else says = `Each bulb gets the full ${tidy(volts)} V and glows as brightly as if it were alone. Now take one bulb out.`;

  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 340" className="sx-circuit" aria-hidden="true">
          {series ? (
            <>
              <path d="M60 80H360V270H60Z" className="sx-wire" />
              {flow("M60 270V80H360V270H60", amps, "loop")}
            </>
          ) : (
            <>
              <path d={`M60 270V60H${last}M60 270H${last}${xs.map((x) => `M${x} 60V270`).join("")}`} className="sx-wire" />
              {xs.map((x, n) => flow(`M60 270V60H${x}V270H60`, isOut(n) || open ? 0 : volts / OHM, n))}
            </>
          )}
          <g transform="translate(60 170)">
            <rect x="-26" y={-cells * 17 - 6} width="52" height={cells * 34 + 12} rx="10" className="sx-cell-case" />
            {Array.from({ length: cells }, (_, n) => (
              <g key={n} transform={`translate(0 ${(n - (cells - 1) / 2) * 34})`}>
                <rect x="-19" y="-14" width="38" height="28" rx="5" className="sx-cell-body" /><rect x="-19" y="-14" width="38" height="9" rx="4" className="sx-cell-top" />
                <text y="9" className="sx-cell-text">1.5 V</text>
              </g>
            ))}
            <text x="-36" y={-cells * 17 + 6} className="sx-cell-sign">+</text><text x="-36" y={cells * 17 + 4} className="sx-cell-sign">−</text>
          </g>
          {xs.map((x, n) => <Bulb key={`${way}-${n}`} x={x} y={series ? 80 : 165} glow={glowOf(n)} out={isOut(n)} onClick={flip(n)} />)}
          <text x="225" y="320" className="sx-pun-cap">Tap a bulb to take it out</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-places is-cells" role="group" aria-label="How the bulbs are joined">
          {[["series", "Series", "one path"], ["parallel", "Parallel", "a path each"]].map(([id, name, small]) => (
            <button key={id} type="button" aria-pressed={id === way} className={id === way ? "is-on" : ""} onClick={() => setWay(id)}>{name}<small>{small}</small></button>
          ))}
        </div>
        {[["Cells", cells, count(setCells), [1, 2, 3, 4]], ["Bulbs", bulbs, count(setBulbs), [1, 2, 3]]].map(([label, value, set, options]) => (
          <div className="sx-row" key={label}><span>{label}</span>
            <div className="sx-chips-pick" role="group" aria-label={label}>{options.map((v) => <button key={v} type="button" aria-pressed={v === value} className={v === value ? "is-on" : ""} onClick={() => set(v)}>{v}</button>)}</div>
          </div>
        ))}
        <div className="sx-row"><span>Take out</span>
          <div className="sx-chips-pick" role="group" aria-label="Take a bulb out">{list.map((n) => <button key={n} type="button" aria-pressed={isOut(n)} className={isOut(n) ? "is-on" : ""} onClick={flip(n)}>Bulb {n + 1}</button>)}</div>
        </div>
        <dl className="sx-readout" aria-live="polite">
          <div><dt>Voltage</dt><dd>{tidy(volts)} V</dd></div>
          <div><dt>Total resistance</dt><dd>{open ? "No path" : `${tidy(total)} Ω`}</dd></div>
          <div><dt>Current, I = V / R</dt><dd>{tidy(amps)} A</dd></div>
        </dl>
        <p className="sx-note is-big" aria-live="polite">{says}</p>
        <p className="sx-note">Each cell here is 1.5 V and each bulb is 10 Ω. A real bulb’s resistance rises as it heats up.</p>
      </div>
    </div>
  );
}

// ─── One pan of chai ─────────────────────────────────────────────────────────

const KINDS = { physics: "Physics", chemistry: "Chemistry", biology: "Biology" };
const CHAI = {
  flame: { name: "The flame", kind: "chemistry", idea: "Combustion", text: "Cooking gas burns with oxygen and turns into carbon dioxide and water, giving out heat. A steady blue flame means the gas is burning completely." },
  pan: { name: "The pan", kind: "physics", idea: "Conduction", text: "Heat runs quickly through the metal. The handle is made of plastic or wood, because they are poor conductors, so your hand stays safe." },
  bubbles: { name: "The boil", kind: "physics", idea: "Boiling point", text: "Water boils at 100 °C at sea level. Bengaluru is about 900 metres higher, the air presses down less, and water here boils at about 97 °C." },
  steam: { name: "The steam", kind: "physics", idea: "Condensation", text: "Real steam is invisible. The white cloud above the pan is made of tiny drops of water, formed when the steam meets cooler air." },
  leaves: { name: "The tea leaves", kind: "biology", idea: "Photosynthesis", text: "They were picked from Camellia sinensis, an evergreen plant. Each leaf spent its life making food out of sunlight, water and carbon dioxide." },
  colour: { name: "The colour", kind: "chemistry", idea: "Diffusion", text: "Colour and flavour spread out from the leaves by themselves. In hot water the particles move faster, which is why nobody makes chai with cold water." },
  sugar: { name: "The sugar", kind: "chemistry", idea: "Solution", text: "It vanishes, but it is still there. The sugar has dissolved, a physical change. Boil all the water away from sugar water and the sugar comes back." },
  sip: { name: "The first sip", kind: "biology", idea: "Digestion and respiration", text: "Enzymes in your small intestine split the sugar into glucose and fructose. Your cells then use the glucose, with oxygen, to release energy." },
};

export function ChaiLab() {
  const [on, setOn] = useState("bubbles");
  const [seen, setSeen] = useState(["bubbles"]);
  const info = CHAI[on];
  const pick = (id) => () => { setOn(id); if (!seen.includes(id)) setSeen([...seen, id]); };
  const spot = (id, x, y) => (
    <g key={id} transform={`translate(${x} ${y})`} className={`sx-spot-dot is-${CHAI[id].kind}${id === on ? " is-on" : ""}`} onClick={pick(id)}>
      <circle r="20" className="sx-spot-hit" /><circle r="13" className="sx-spot-ring" /><circle r="6" />
    </g>
  );
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 380" className="sx-chai" aria-hidden="true">
          <defs>
            <linearGradient id="chai-tea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9925a" /><stop offset="1" stopColor="#8f4a22" /></linearGradient>
            <linearGradient id="chai-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#64748b" /><stop offset="0.3" stopColor="#e2e8f0" /><stop offset="0.7" stopColor="#94a3b8" /><stop offset="1" stopColor="#475569" /></linearGradient>
            <clipPath id="chai-in"><path d="M66 150H254L244 262Q242 274 230 274H90Q78 274 76 262Z" /></clipPath>
          </defs>
          {[[112, 0], [160, 1.1], [208, 2.2]].map(([x, d]) => <path key={x} d={`M${x} 128q-16 -22 0 -44t0 -44`} className="sx-steam" style={{ animationDelay: `-${d}s` }} />)}
          {/* the pan */}
          <path d="M256 166H338q14 0 14 11t-14 11H254" className="sx-pan-handle" />
          <path d="M66 150H254L244 262Q242 274 230 274H90Q78 274 76 262Z" fill="url(#chai-steel)" opacity="0.35" />
          <g clipPath="url(#chai-in)">
            <rect x="60" y="172" width="200" height="110" fill="url(#chai-tea)" />
            <path d="M20 176q14 -10 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0V196H20Z" className="sx-chai-top" />
            {[[96, 0], [120, 0.8], [146, 0.3], [170, 1.3], [196, 0.6], [220, 1.7], [132, 2]].map(([x, d]) => <circle key={x} cx={x} cy="262" r="5" className="sx-chai-bubble" style={{ animationDelay: `-${d}s` }} />)}
            {[[104, 214, 20], [186, 226, -30], [148, 244, 70], [214, 204, 50], [118, 240, -50]].map(([x, y, a]) => <ellipse key={x} cx={x} cy={y} rx="10" ry="3.6" transform={`rotate(${a} ${x} ${y})`} className="sx-chai-leaf" />)}
          </g>
          <path d="M60 150H260M66 150L76 262Q78 274 90 274H230Q242 274 244 262L254 150" className="sx-pan-line" />
          {/* the flame and the stove */}
          {[96, 122, 148, 174, 200, 226].map((x, n) => <path key={x} d={`M${x} 322q-13 -16 0 -38q13 22 0 38`} className="sx-flame" style={{ animationDelay: `-${n * 0.23}s` }} />)}
          <rect x="72" y="322" width="178" height="12" rx="6" className="sx-stove" /><path d="M50 352H272M84 334L74 352M238 334L248 352" className="sx-stove-line" />
          {/* the glass, and the sugar */}
          <path d="M306 268L314 344Q315 352 323 352H361Q369 352 370 344L378 268" className="sx-glass" /><path d="M309.500 290L315 342Q316 348 322 348H362Q368 348 369 342L374.500 290Z" fill="url(#chai-tea)" />
          <g className="sx-sugar"><rect x="300" y="222" width="17" height="17" rx="3" /><rect x="320" y="216" width="17" height="17" rx="3" transform="rotate(14 328 224)" /></g>
          {spot("steam", 160, 66)}{spot("colour", 92, 200)}{spot("bubbles", 170, 184)}{spot("leaves", 204, 238)}{spot("pan", 312, 177)}{spot("flame", 161, 304)}{spot("sugar", 324, 226)}{spot("sip", 342, 318)}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick is-kinds" role="group" aria-label="Parts of the picture">
          {Object.entries(CHAI).map(([id, x]) => <button key={id} type="button" aria-pressed={id === on} className={`is-${x.kind}${id === on ? " is-on" : ""}`} onClick={pick(id)}><i aria-hidden="true" />{x.name}</button>)}
        </div>
        <div className={`sx-idea is-${info.kind}`} aria-live="polite" key={on}>
          <p><b>{KINDS[info.kind]}</b><span>{info.idea}</span></p>
          <p>{info.text}</p>
        </div>
        <p className="sx-note">{seen.length === 8 ? "All eight found. Three sciences, one cup of chai." : `${seen.length} of 8 found. Tap the glowing dots.`}</p>
      </div>
    </div>
  );
}

// ─── Balance the equation ────────────────────────────────────────────────────

const ATOMS = { H: ["#f8fafc", 1, "hydrogen"], O: ["#f87171", 16, "oxygen"], C: ["#94a3b8", 12, "carbon"], N: ["#60a5fa", 14, "nitrogen"], Mg: ["#a3e635", 24, "magnesium"] };
const REACTIONS = [
  { id: "water", name: "Making water", left: [["H₂", { H: 2 }], ["O₂", { O: 2 }]], right: [["H₂O", { H: 2, O: 1 }]], fact: "Hydrogen burns and leaves only water behind. That is why it is used as rocket fuel." },
  { id: "mg", name: "Burning magnesium", left: [["Mg", { Mg: 1 }], ["O₂", { O: 2 }]], right: [["MgO", { Mg: 1, O: 1 }]], fact: "A ribbon of magnesium burns with a dazzling white flame and leaves a white powder, magnesium oxide." },
  { id: "ammonia", name: "Making ammonia", left: [["N₂", { N: 2 }], ["H₂", { H: 2 }]], right: [["NH₃", { N: 1, H: 3 }]], fact: "This is the Haber process. The fertilisers made from ammonia help grow food for billions of people." },
  { id: "gas", name: "Burning methane", left: [["CH₄", { C: 1, H: 4 }], ["O₂", { O: 2 }]], right: [["CO₂", { C: 1, O: 2 }], ["H₂O", { H: 2, O: 1 }]], fact: "This is what happens in a kitchen with piped gas, which is mostly methane." },
  { id: "leaf", name: "Photosynthesis", left: [["CO₂", { C: 1, O: 2 }], ["H₂O", { H: 2, O: 1 }]], right: [["C₆H₁₂O₆", { C: 6, H: 12, O: 6 }], ["O₂", { O: 2 }]], fact: "The most important equation in biology. Leaves run it in sunlight, and the oxygen we breathe comes out." },
];
const MOST = 6;
const tally = (side, numbers) => side.reduce((sum, [, atoms], n) => {
  for (const [a, c] of Object.entries(atoms)) sum[a] = (sum[a] || 0) + c * numbers[n];
  return sum;
}, {});
const massOf = (atoms) => Object.entries(atoms).reduce((sum, [a, c]) => sum + ATOMS[a][1] * c, 0);
const divisor = (a, b) => (b ? divisor(b, a % b) : a);

// The atoms, heaped on a pan
function Heap({ atoms, x, y }) {
  const balls = Object.entries(atoms).flatMap(([a, c]) => Array(c).fill(a)), shown = balls.slice(0, 54);
  const wide = shown.length > 24 ? 11 : shown.length > 10 ? 8 : 5, r = shown.length > 24 ? 5.6 : 7.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      {shown.map((a, n) => {
        const row = Math.floor(n / wide), inRow = Math.min(wide, shown.length - row * wide), col = n % wide;
        return <circle key={`${n}-${a}`} cx={(col - (inRow - 1) / 2) * r * 2.05} cy={-r - 2 - row * r * 1.9} r={r} fill={ATOMS[a][0]} className="sx-atom" />;
      })}
      {balls.length > shown.length && <text y={-r * 10.6 - 8} className="sx-pun-cap">+{balls.length - shown.length} more</text>}
    </g>
  );
}

export function BalanceLab() {
  const [r, setR] = useState(REACTIONS[0]);
  const [nums, setNums] = useState([1, 1, 1]);
  const pick = (next) => { setR(next); setNums(Array(next.left.length + next.right.length).fill(1)); };
  const cut = r.left.length;
  const left = tally(r.left, nums.slice(0, cut)), right = tally(r.right, nums.slice(cut));
  const kinds = Object.keys(left), level = kinds.every((a) => left[a] === right[a]);
  const extra = level ? nums.reduce(divisor) : 1;
  const done = level && extra === 1;
  const gap = massOf(right) - massOf(left);
  const tilt = level ? 0 : Math.max(-11, Math.min(11, (gap / Math.max(massOf(left), massOf(right))) * 26 || 3));
  const drop = Math.sin((tilt * Math.PI) / 180) * 130;
  const change = (n, by) => setNums(nums.map((v, k) => (k === n ? Math.min(MOST, Math.max(1, v + by)) : v)));
  const off = kinds.find((a) => left[a] !== right[a]);
  const molecule = ([name], n) => (
    <span className="sx-mol" key={name}>
      <span className="sx-mol-step">
        <button type="button" aria-label={`One more ${name}`} disabled={nums[n] === MOST} onClick={() => change(n, 1)}>+</button>
        <b>{nums[n]}</b>
        <button type="button" aria-label={`One less ${name}`} disabled={nums[n] === 1} onClick={() => change(n, -1)}>−</button>
      </span>
      {name}
    </span>
  );
  const joined = (side, from) => side.flatMap((m, n) => [n > 0 && <i key={`p${n}`}>+</i>, molecule(m, from + n)]);
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox="0 0 420 330" className={`sx-balance${done ? " is-done" : ""}`}>
          <path d="M210 96V292M150 296H270" className="sx-bal-post" />
          <g className="sx-bal-beam" style={{ transform: `rotate(${tilt}deg)` }}><path d="M80 96H340" /></g>
          <circle cx="210" cy="96" r="9" className="sx-bal-pin" />
          {[[80, -drop, left, "Before"], [340, drop, right, "After"]].map(([x, dy, atoms, name]) => (
            <g key={name} className="sx-bal-pan" style={{ transform: `translateY(${dy}px)` }}>
              <path d={`M${x} 96L${x - 62} 214M${x} 96L${x + 62} 214`} className="sx-bal-rope" />
              <Heap atoms={atoms} x={x} y={212} />
              <path d={`M${x - 70} 212H${x + 70}Q${x + 58} 236 ${x} 236T${x - 70} 212Z`} className="sx-bal-dish" />
              <text x={x} y="258" className="sx-pun-cap">{name}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="Pick a reaction">
          {REACTIONS.map((x) => <button key={x.id} type="button" aria-pressed={x === r} className={x === r ? "is-on" : ""} onClick={() => pick(x)}>{x.name}</button>)}
        </div>
        <div className="sx-react">{joined(r.left, 0)}<i>→</i>{joined(r.right, cut)}</div>
        <table className="sx-count">
          <thead><tr><th scope="col">Atoms</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
          <tbody>
            {kinds.map((a) => (
              <tr key={a} className={left[a] === right[a] ? "is-same" : ""}>
                <th scope="row"><i style={{ background: ATOMS[a][0] }} aria-hidden="true" />{ATOMS[a][2]}</th><td>{left[a]}</td><td>{right[a]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sx-note is-big" aria-live="polite">
          {done ? <><b>Balanced!</b> {r.fact}</>
            : level ? `The atoms match, but every number can be divided by ${extra}. Use the smallest whole numbers.`
              : `Not yet: ${left[off]} ${ATOMS[off][2]} before, ${right[off]} after. Atoms are never made or lost, only rearranged.`}
        </p>
      </div>
    </div>
  );
}
