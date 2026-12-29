// The moving parts of the Business Studies page: an office whose floors slide open, one for each function of
// management; a company that grows tall or flat; a debt that reaches the family home, or not; a wedding to
// manage; case studies with a hidden clue; loans against shares; and a cookie looking for its customer.
// One colour rule on the whole page: each function of management keeps the colour of its floor.
import { useEffect, useState } from "react";
import { ArrowRight, Send } from "lucide-react";
import { useCanvas } from "./stemLab";

const num = (n) => Math.round(n).toLocaleString("en-IN");
const rs = (n) => `${n < 0 ? "−" : ""}₹${num(Math.abs(n))}`;
const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

// The five functions, in the order they happen. The first one is the top floor.
const FUNCTIONS = [
  { id: "planning", name: "Planning", ink: "#ffd166", says: "Decide where to go, and how to get there", ask: "Is something being decided before the work starts?" },
  { id: "organising", name: "Organising", ink: "#7cc8ff", says: "Divide the work, and say who does what", ask: "Is work being divided, and are duties being given out?" },
  { id: "staffing", name: "Staffing", ink: "#cbaeff", says: "Find the right people, and train them", ask: "Is someone being chosen or trained?" },
  { id: "directing", name: "Directing", ink: "#ff9270", says: "Guide people, talk to them, cheer them on", ask: "Is someone guiding or encouraging people while they work?" },
  { id: "controlling", name: "Controlling", ink: "#7fe3b0", says: "Compare the result with the plan, and correct it", ask: "Is the result being compared with the plan?" },
];

// ─── The office that slides open ─────────────────────────────────────────────

const W = 5.2, D = 4.2, H = 1.78, SHOW = 4.2;
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const shade = (ink, by, a = 1) => `rgba(${ink.map((v) => Math.round(Math.min(255, v * by))).join(", ")}, ${a})`;
const INKS = FUNCTIONS.map((f) => rgb(f.ink));
const WOOD = [214, 158, 104], WHITE = [236, 242, 246], DARK = [44, 66, 80], SKIN = ["#8d5a3a", "#b97a50", "#6f452c", "#c98d62"];
const SHIRTS = ["#ff7d55", "#a9e4f5", "#ffd166", "#ffffff", "#cbaeff", "#7fe3b0"];
const TREES = [[-4.6, 1.4], [-4.5, 3.1], [-3, 4.4], [4.6, -2.6], [4.7, 0.2], [-0.9, 4.8], [4.5, 2.4], [2.4, 4.6], [-4.7, -1], [1, -4.5]];

function drawOffice(ctx, w, h, t, pointer) {
  if (!w || !h) return;
  const big = Math.min(26, Math.max(19, w * 0.042)), room = h - big * 2.2; // the words stand below the building
  const u = Math.min(w / 14.4, room / 16.2), cx = w / 2, cy = room * 0.755, spin = Math.sin(t * 0.2) * 0.1 + pointer.x * 0.16, sin = Math.sin(spin), cos = Math.cos(spin);
  const turn = (x, y) => [x * cos - y * sin, x * sin + y * cos];
  const at = (x, y, z = 0) => { const [a, b] = turn(x, y); return [cx + (a - b) * u * 0.866, cy + (a + b) * u * 0.5 - z * u]; };
  const deep = (x, y) => { const [a, b] = turn(x, y); return a + b; };
  const shape = (points, fill, line) => { ctx.beginPath(); points.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.stroke(); } };
  // A box stands on z, with its middle at x, y
  const box = (x, y, z, wide, long, tall, ink, lit = 1) => {
    const a = x - wide / 2, b = x + wide / 2, c = y - long / 2, d = y + long / 2, top = z + tall;
    shape([at(b, c, z), at(b, d, z), at(b, d, top), at(b, c, top)], shade(ink, 0.56 * lit));
    shape([at(a, d, z), at(b, d, z), at(b, d, top), at(a, d, top)], shade(ink, 0.76 * lit));
    shape([at(a, c, top), at(b, c, top), at(b, d, top), at(a, d, top)], shade(ink, lit));
  };
  const person = (x, y, z, n, hop = 0) => {
    const [px, py] = at(x, y, z), s = u * 0.92, up = py - hop * u;
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)"; ctx.beginPath(); ctx.ellipse(px, py, s * 0.2, s * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c2c38"; ctx.fillRect(px - s * 0.11, up - s * 0.3, s * 0.22, s * 0.3);
    ctx.fillStyle = SHIRTS[n % SHIRTS.length]; ctx.beginPath(); ctx.roundRect(px - s * 0.17, up - s * 0.68, s * 0.34, s * 0.42, s * 0.12); ctx.fill();
    ctx.fillStyle = SKIN[n % SKIN.length]; ctx.beginPath(); ctx.arc(px, up - s * 0.83, s * 0.145, 0, 7); ctx.fill();
    ctx.fillStyle = "#16100c"; ctx.beginPath(); ctx.arc(px, up - s * 0.87, s * 0.15, Math.PI, 0); ctx.fill();
  };

  // The ground: light, a round plaza, a road
  const glow = ctx.createRadialGradient(cx, cy - u * 3, u, cx, cy - u * 3, u * 9);
  glow.addColorStop(0, "rgba(255, 125, 85, 0.24)"); glow.addColorStop(1, "rgba(255, 125, 85, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  const oval = (r, dy, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(cx, cy + dy * u, r * u * 1.2247, r * u * 0.707, 0, 0, 7); ctx.fill(); };
  oval(5.75, 0.42, "#0a1c24"); oval(5.75, 0, "#1d4a55"); oval(5.45, 0, "#132f39"); oval(4.55, 0, "#23606a");
  const tree = ([x, y]) => { const [px, py] = at(x, y), r = u * 0.36; ctx.fillStyle = "#4a2f1c"; ctx.fillRect(px - u * 0.05, py - u * 0.5, u * 0.1, u * 0.5); ctx.fillStyle = "#2f9a78"; ctx.beginPath(); ctx.arc(px, py - u * 0.75, r, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(170, 245, 205, 0.45)"; ctx.beginPath(); ctx.arc(px - r * 0.3, py - u * 0.75 - r * 0.3, r * 0.5, 0, 7); ctx.fill(); };
  const round = t * 0.32, van = [Math.cos(round) * 5, Math.sin(round) * 5], along = Math.abs(Math.sin(round)) > 0.7;
  const drive = () => { box(van[0], van[1], 0.12, along ? 0.95 : 0.55, along ? 0.55 : 0.95, 0.55, [255, 125, 85]); };
  const outside = [...TREES.map((p) => [deep(...p), () => tree(p)]), [deep(...van), drive]].sort((a, b) => a[0] - b[0]);
  outside.filter(([d]) => d < 0).forEach(([, draw]) => draw());

  // The floors, from the ground up. The open one slides out, by turns to the right and to the left
  const n = Math.floor(t / SHOW) % 5, s = t % SHOW, open = smooth(s / 0.75) * (1 - smooth((s - SHOW + 0.6) / 0.6));
  const tick = t * 2;
  for (let level = 0; level < 5; level += 1) {
    const f = 4 - level, on = f === n ? open : 0, ink = INKS[f], lit = 0.5 + on * 0.5, z = 0.12 + level * H, rise = smooth((t - level * 0.13) / 0.7);
    if (rise <= 0) continue;
    const ox = f % 2 ? on * 2.75 : 0, oy = f % 2 ? 0 : on * 2.75, zz = z + (1 - rise) * 2.2;
    ctx.globalAlpha = rise;
    const p = (x, y, up = 0) => at(x + ox, y + oy, zz + 0.16 + up), tall = H - 0.18;
    box(ox, oy, zz, W, D, 0.16, [226, 236, 240], 0.55 + on * 0.45);
    shape([p(-W / 2 + 0.1, -D / 2 + 0.1), p(W / 2 - 0.1, -D / 2 + 0.1), p(W / 2 - 0.1, D / 2 - 0.1), p(-W / 2 + 0.1, D / 2 - 0.1)], shade(ink, lit * 0.74));
    shape([p(-W / 2, -D / 2), p(-W / 2, D / 2), p(-W / 2, D / 2, tall), p(-W / 2, -D / 2, tall)], shade(ink, lit * 0.5));
    shape([p(-W / 2, -D / 2), p(W / 2, -D / 2), p(W / 2, -D / 2, tall), p(-W / 2, -D / 2, tall)], shade(ink, lit * 0.62));
    // Windows in the wall at the back
    for (let k = 0; k < 4; k += 1) { const a = -W / 2 + 0.35 + k * 1.2; shape([p(a, -D / 2, 0.55), p(a + 0.8, -D / 2, 0.55), p(a + 0.8, -D / 2, 1.3), p(a, -D / 2, 1.3)], `rgba(255, 244, 214, ${0.2 + on * 0.5})`); }

    const things = [];
    const put = (x, y, draw) => things.push([deep(x, y), draw]);
    const furniture = (x, y, a, b, c, tint, up = 0) => put(x, y, () => box(x + ox, y + oy, zz + 0.16 + up, a, b, c, tint, lit));
    const stand = (x, y, k, hop = 0) => put(x, y, () => person(x + ox, y + oy, zz + 0.16, k, hop));
    const nod = (k) => Math.max(0, Math.sin(tick * 1.6 + k * 1.9)) * 0.07 * on;
    if (f === 0) {
      // A route on the wall, with a flag at the end, and a table to plan at
      ctx.lineWidth = Math.max(1.5, u * 0.07);
      shape([p(-W / 2, 1.8, 0.25), p(-W / 2, -1.6, 0.25), p(-W / 2, -1.6, 1.45), p(-W / 2, 1.8, 1.45)], shade(WHITE, lit));
      const route = [[1.6, 0.4], [0.9, 0.62], [0.3, 0.52], [-0.5, 0.85], [-1.1, 1.05]], go = Math.max(0.02, on) * 4;
      ctx.strokeStyle = "#e4572e"; ctx.beginPath(); route.forEach(([x, up], k) => { if (k > Math.ceil(go)) return; const q = Math.min(1, go - k + 1), a = route[k - 1] || [x, up], [X, Y] = p(-W / 2, a[0] + (x - a[0]) * q, a[1] + (up - a[1]) * q); if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke();
      shape([p(-W / 2, -1.1, 1.05), p(-W / 2, -1.1, 1.38), p(-W / 2, -1.45, 1.22)], "#e4572e");
      furniture(0.5, 0.5, 2.5, 1.2, 0.42, WOOD); put(0.5, 0.56, () => shape([p(-0.4, 0.2, 0.43), p(0.9, 0.2, 0.43), p(0.9, 0.85, 0.43), p(-0.4, 0.85, 0.43)], shade(WHITE, lit)));
      stand(-0.5, -0.5, 0, nod(0)); stand(0.7, -0.5, 1, nod(1)); stand(2.15, 0.4, 2, nod(2)); stand(0.1, 1.6, 3, nod(3));
    } else if (f === 1) {
      // One desk leads to three, and the lines on the floor join them
      const desks = [[-0.4, -1.1], [-1.4, 1], [0.35, 1], [2, 1]];
      ctx.strokeStyle = shade(WHITE, lit); ctx.lineWidth = Math.max(1.5, u * 0.08);
      desks.slice(1).forEach(([x]) => { ctx.beginPath(); [[-0.4, -0.8], [-0.4, 0.05], [x, 0.05], [x, 0.7]].forEach(([a, b], k) => { const [X, Y] = p(a, b); if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); });
      desks.forEach(([x, y], k) => { furniture(x, y, 1, 0.55, 0.4, k ? WOOD : [255, 255, 255]); furniture(x, y + 0.05, 0.36, 0.08, 0.26, DARK, 0.4); stand(x + 0.05, y - 0.5, k + 1, nod(k)); });
    } else if (f === 2) {
      // Two chairs, one desk, and people waiting for their turn
      furniture(-1.3, 0, 0.6, 1.5, 0.42, WOOD); stand(-2, -0.05, 3, nod(0));
      const step = on * ((t * 0.35) % 1);
      furniture(-0.4, 0, 0.42, 0.42, 0.3, [255, 255, 255]); stand(-0.35, 0.05, 2, 0.12);
      for (let k = 0; k < 4; k += 1) stand(0.95 + k * 0.55 - step * 0.1, 0.55 + (k % 2) * 0.2, k + 3, nod(k + 2));
      furniture(1.4, -1.6, 2, 0.4, 0.3, [255, 255, 255]);
    } else if (f === 3) {
      // One person speaks, the others listen
      furniture(-1.7, -0.1, 0.8, 1.2, 0.22, [255, 255, 255]);
      put(-1.7, -0.05, () => person(-1.7 + ox, -0.1 + oy, zz + 0.38, 5, nod(1)));
      put(-1.6, 0, () => { if (on < 0.2) return; for (let k = 0; k < 3; k += 1) { const [X, Y] = p(-1.4, -0.1, 1.1), r = u * (0.35 + ((t * 0.7 + k / 3) % 1) * 1.1); ctx.strokeStyle = `rgba(255, 255, 255, ${on * (1 - ((t * 0.7 + k / 3) % 1)) * 0.8})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, r, -0.35, 0.75); ctx.stroke(); } });
      [[0.1, -1], [0.1, 0.1], [0.1, 1.2], [1.1, -0.6], [1.1, 0.6], [2, -1], [2, 0.1], [2, 1.3]].forEach(([x, y], k) => stand(x, y, k, nod(k) * 1.6));
    } else {
      // Boxes on a belt pass a checking frame, and one is taken off
      furniture(0, 0.75, 4.6, 0.75, 0.3, DARK);
      for (let k = 0; k < 5; k += 1) { const x = -2 + ((k + (on ? t * 0.55 : 0.4)) % 5) * 0.85, bad = k === 2 && x > 0.35; furniture(x, bad ? 0.75 + Math.min(1, (x - 0.35) * 2.4) * 0.72 : 0.75, 0.42, 0.42, 0.36, bad ? [240, 80, 70] : WOOD, 0.3); }
      put(0.25, 0.76, () => { [[0.25, 0.32], [0.25, 1.18]].forEach(([x, y]) => box(x + ox, y + oy, zz + 0.16, 0.1, 0.1, 1.15, WHITE, lit)); box(0.25 + ox, 0.75 + oy, zz + 1.31, 0.12, 0.96, 0.12, INKS[4], lit); });
      const [gx, gy] = p(-W / 2, 0, 0.9), r = u * 0.42; ctx.fillStyle = shade(WHITE, lit); ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill(); ctx.strokeStyle = "#e4572e"; ctx.lineWidth = Math.max(2, u * 0.07); ctx.beginPath(); ctx.moveTo(gx, gy); const q = -1.57 + Math.sin(t * 1.4) * 0.8; ctx.lineTo(gx + Math.cos(q) * r * 0.8, gy + Math.sin(q) * r * 0.8); ctx.stroke();
      stand(-1.1, -0.5, 1, nod(0)); stand(1.2, -0.5, 4, nod(1));
    }
    things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());

    // Glass at the front, clear when the floor is open
    const glass = `rgba(150, 215, 235, ${0.2 - on * 0.16})`, bar = `rgba(225, 245, 252, ${0.5 - on * 0.3})`;
    ctx.lineWidth = 1;
    for (let k = 0; k < 5; k += 1) { const a = -W / 2 + (k * W) / 5, b = a + W / 5; shape([p(a, D / 2), p(b, D / 2), p(b, D / 2, tall), p(a, D / 2, tall)], glass, bar); }
    for (let k = 0; k < 4; k += 1) { const a = -D / 2 + (k * D) / 4, b = a + D / 4; shape([p(W / 2, a), p(W / 2, b), p(W / 2, b, tall), p(W / 2, a, tall)], glass, bar); }
    ctx.globalAlpha = 1;
  }

  // The roof: a garden, a tank and a flag
  const up = smooth((t - 0.7) / 0.7), z = 0.12 + 5 * H + (1 - up) * 2;
  ctx.globalAlpha = up;
  box(0, 0, z, W + 0.16, D + 0.16, 0.2, WHITE); box(0, 0, z + 0.2, W - 0.4, D - 0.4, 0.05, [70, 150, 120]);
  box(-1.4, -1, z + 0.25, 1.3, 1.1, 0.8, [255, 125, 85]);
  const [fx, fy] = at(1.7, -1.1, z + 0.25); ctx.fillStyle = "#e9f3f7"; ctx.fillRect(fx - 1, fy - u * 1.7, 2.5, u * 1.7);
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.moveTo(fx + 1, fy - u * 1.7); for (let k = 0; k <= 8; k += 1) ctx.lineTo(fx + (k / 8) * u * 1.15, fy - u * 1.7 + Math.sin(t * 4 - k * 0.8) * u * 0.07 * (k / 8)); for (let k = 8; k >= 0; k -= 1) ctx.lineTo(fx + (k / 8) * u * 1.15, fy - u * 1.05 + Math.sin(t * 4 - k * 0.8) * u * 0.07 * (k / 8)); ctx.fill();
  [[0.4, 1.2], [1.3, 1.2], [2, 0.6]].forEach(([x, y]) => { const [px, py] = at(x, y, z + 0.4); ctx.fillStyle = "#8fe0b4"; ctx.beginPath(); ctx.arc(px, py, u * 0.24, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  outside.filter(([d]) => d >= 0).forEach(([, draw]) => draw());

  // What this floor does
  const { name, says } = FUNCTIONS[n], line = h - big * 1.95, small = Math.min(17, Math.max(13.5, w * 0.027));
  ctx.globalAlpha = Math.max(open, 0); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `600 ${small}px "Plus Jakarta Sans Variable", sans-serif`;
  const plate = Math.min(w - 4, ctx.measureText(says).width + big * 1.9);
  ctx.fillStyle = "rgba(4, 20, 27, 0.86)"; ctx.beginPath(); ctx.roundRect(cx - plate / 2, line - big * 0.85, plate, big * 2.65, big * 0.75); ctx.fill();
  ctx.font = `700 ${big}px "Jost Variable", sans-serif`; ctx.fillStyle = FUNCTIONS[n].ink; ctx.fillText(`${n + 1}. ${name}`, cx, line);
  ctx.font = `600 ${small}px "Plus Jakarta Sans Variable", sans-serif`; ctx.fillStyle = "#ffffff"; ctx.fillText(says, cx, line + big * 1.05);
  ctx.globalAlpha = 1;
}
export function OfficeCanvas({ className }) {
  return <canvas ref={useCanvas(drawOffice)} className={className} aria-hidden="true" />;
}

// ─── Tall or flat: the span of management ────────────────────────────────────

const SPANS = [2, 4, 8]; // 64 workers: 2⁶, 4³, 8²
export function SpanLab() {
  const [span, setSpan] = useState(2);
  const [step, setStep] = useState(-1); // how far the message has gone; −1: not sent
  const levels = Math.round(Math.log(64) / Math.log(span)), rows = Array.from({ length: levels + 1 }, (_, k) => span ** k);
  const bosses = rows.slice(0, -1).reduce((a, b) => a + b, 0), going = step >= 0 && step < levels;
  useEffect(() => {
    if (!going) return undefined;
    const timer = setTimeout(() => setStep(step + 1), 520);
    return () => clearTimeout(timer);
  }, [going, step]);
  const x = (k, count) => 14 + ((k + 0.5) * 392) / count, y = (row) => 26 + (row * 288) / levels;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`64 workers, ${bosses} managers, ${levels} levels of managers`}>
          {rows.map((count, row) => row > 0 && Array.from({ length: count }, (_, k) => <path key={`${span}-${row}-${k}`} d={`M${x(Math.floor(k / span), rows[row - 1])} ${y(row - 1)}L${x(k, count)} ${y(row)}`} className={`sx-bz-wire${step >= row ? " is-on" : ""}`} />))}
          {rows.map((count, row) => Array.from({ length: count }, (_, k) => <circle key={`${span}-${row}-${k}`} cx={x(k, count)} cy={y(row)} r={row === levels ? 2.7 : Math.max(3.4, 14 - row * (levels > 3 ? 2.2 : 3.4))} className={`sx-bz-node${row === levels ? " is-worker" : ""}${step >= row ? " is-on" : ""}`} />))}
          <text x="210" y="340" className="sx-bz-text is-mid">64 workers</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">Each manager looks after…</p>
        <div className="sx-places is-tricks" role="group" aria-label="People under each manager">
          {SPANS.map((s) => <button key={s} type="button" aria-pressed={s === span} className={s === span ? "is-on" : ""} onClick={() => { setSpan(s); setStep(-1); }}>{s} people</button>)}
        </div>
        <dl className="sx-readout">
          <div><dt>Managers to pay</dt><dd>{bosses}</dd></div><div><dt>Levels of managers</dt><dd>{levels}</dd></div><div><dt>Shape</dt><dd>{["Tall", "Medium", "Flat"][SPANS.indexOf(span)]}</dd></div>
        </dl>
        <p className="sx-note is-big">{span === 2 ? <><b>A narrow span. </b>Each manager has time for everyone, but there are {bosses} managers to pay for 64 workers.</> : span === 4 ? <><b>A middle way. </b>{bosses} managers, and each still knows the team well.</> : <><b>A wide span. </b>Only {bosses} managers, and news travels fast. But each one has {span} people to guide, so the team must work well alone.</>}</p>
        <button type="button" className="sx-shuffle" disabled={going} onClick={() => setStep(0)}><Send aria-hidden="true" />Send a message from the top</button>
        <p className="sx-note" aria-live="polite">{step < 0 ? "How many times must it be passed on before a worker hears it?" : going ? "Passing it on…" : `Passed on ${levels} times. ${levels > 3 ? "Every step is a chance to get it wrong." : "Few steps, few mistakes."}`}</p>
      </div>
    </div>
  );
}

// ─── The business fails. Does the family lose its home? ──────────────────────

const OWNS = 6; // lakh: what the business can sell
const FORMS = [
  { name: "Sole proprietor", homes: 1, open: true, people: "One owner", why: "In law, the owner and the business are one. The lender can ask for the owner’s own savings and house." },
  { name: "Partnership", homes: 2, open: true, people: "2 to 50 partners", why: "The partners are liable together, and each one alone. A lender can ask any one of them for the whole amount." },
  { name: "Company", homes: 3, open: false, people: "Private: 2 to 200 members. Public: 7 or more", why: "The company is a separate person in law. A shareholder can lose the money put into shares, and no more." },
  { name: "Cooperative", homes: 4, open: false, people: "10 adults or more", why: "Members join to help each other. Each can lose only the capital they put in, and each has one vote." },
];
export function FormsLab() {
  const [n, setN] = useState(0);
  const [debt, setDebt] = useState(14);
  const { homes, open, people, why } = FORMS[n], short = Math.max(0, debt - OWNS), flood = open ? short : 0;
  const level = (lakh) => 292 - lakh * 11.5, wide = 178 / homes;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`A debt of ₹${debt} lakh. ${flood ? `₹${flood} lakh is taken from the owners’ homes` : "The owners’ homes are safe"}`}>
          <text x="98" y="22" className="sx-bz-text is-mid">The business</text><text x="306" y="22" className="sx-bz-text is-mid">{homes > 1 ? "The owners’ homes" : "The owner’s home"}</text>
          <g><path d="M40 292V190H156V292z" className="sx-bz-shop" /><path d="M32 190L42 160H154L164 190z" className="sx-bz-awning" /><path d="M56 212H94V252H56zM108 212H138V292H108z" className="sx-bz-pane" /></g>
          {Array.from({ length: homes }, (_, k) => { const m = 217 + wide * (k + 0.5), a = Math.min(46, wide * 0.4); return <g key={`${homes}-${k}`}><path d={`M${m - a} 292V${292 - a * 1.2}H${m + a}V292z`} className="sx-bz-home" /><path d={`M${m - a * 1.22} ${292 - a * 1.2}L${m} ${292 - a * 2.1}L${m + a * 1.22} ${292 - a * 1.2}z`} className="sx-bz-roof" /><path d={`M${m - a * 0.24} 292V${292 - a * 0.62}H${m + a * 0.24}V292z`} className="sx-bz-pane" /></g>; })}
          <rect x="10" width="184" y={level(debt)} height={292 - level(debt)} className="sx-bz-water" />
          <rect x="210" width="198" y={level(flood)} height={292 - level(flood)} className="sx-bz-water" />
          <path d={open ? "M202 292V292" : "M202 292V44"} className="sx-bz-wall" />
          <path d="M10 292H408" className="sx-bz-ground" />
          <path d={`M10 ${level(OWNS)}H194`} className="sx-bz-owns" /><text x="14" y={level(OWNS) - 7} className="sx-bz-text is-strong is-edged">It can pay ₹{OWNS} lakh</text>
          <text x="98" y="318" className="sx-bz-text is-mid is-strong">Debt ₹{debt} lakh</text><text x="306" y="318" className="sx-bz-text is-mid is-strong">{flood ? `₹${flood} lakh taken` : "Safe"}</text>
          {!open && <text x="306" y="60" className="sx-bz-text is-mid is-safe">Limited liability: a wall</text>}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-places is-cells" role="group" aria-label="Form of business">{FORMS.map((f, k) => <button key={f.name} type="button" aria-pressed={k === n} className={k === n ? "is-on" : ""} onClick={() => setN(k)}>{f.name}</button>)}</div>
        <div className="sx-slider">
          <label htmlFor="sx-bz-debt">The business owes<b>₹{debt} lakh</b></label>
          <input id="sx-bz-debt" type="range" min="2" max="20" step="1" value={debt} style={{ "--at": `${((debt - 2) / 18) * 100}%` }} onChange={(e) => setDebt(Number(e.target.value))} />
        </div>
        <p className="sx-note is-big" aria-live="polite">{short === 0 ? <><b>The business can pay. </b>It owns things worth ₹{OWNS} lakh, so nobody’s home is touched. Now raise the debt.</> : <><b>{open ? "Unlimited liability. " : "Limited liability. "}</b>{why}</>}</p>
        <p className="sx-note"><b>Who can start one? </b>{people}.</p>
      </div>
    </div>
  );
}

// ─── A wedding needs all five floors ─────────────────────────────────────────

const WEDDING = [
  { text: "In January the family decides: a December wedding, 300 guests, and a budget of ₹8 lakh.", right: "planning", why: "A target, a date and a limit, all fixed before the work begins." },
  { text: "One uncle takes charge of the food, a cousin of the hall, and an aunt of the guests.", right: "organising", why: "The work is divided into parts, and each part has one name on it." },
  { text: "They meet three cooks, taste their food, and choose one.", right: "staffing", why: "This is selection: finding the right person for the job." },
  { text: "On the day, Grandmother goes from helper to helper, shows them what to do next, and praises good work.", right: "directing", why: "She leads, she communicates and she motivates. All three are parts of directing." },
  { text: "In October they check the bills against the budget. Flowers cost ₹20,000 too much, so they pick simpler ones.", right: "controlling", why: "Compare with the plan, find the gap, correct it. That is controlling, step by step." },
  { text: "The day before, the new helpers practise serving a meal on a banana leaf.", right: "staffing", why: "Training is part of staffing: people are made ready for the work." },
  { text: "They book a tent as well, months before, in case it rains.", right: "planning", why: "Planning looks ahead, and keeps another way ready." },
  { text: "Halfway through lunch they count the plates served, see it is more than planned, and ask for more rice.", right: "controlling", why: "The count is the actual result. More rice is the corrective action." },
];
export function WeddingLab() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState("");
  const [won, setWon] = useState([]);
  const { text, right, why } = WEDDING[n], ok = pick === right, picked = FUNCTIONS.find((f) => f.id === pick);
  const choose = (id) => { setPick(id); if (id === right && !won.includes(n)) setWon([...won, n]); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-bz-tower" role="group" aria-label="Which function of management is it?">
          {FUNCTIONS.map((f) => <button key={f.id} type="button" aria-pressed={f.id === pick} className={f.id !== pick ? "" : ok ? "is-on" : "is-no"} style={{ "--ink": f.ink }} onClick={() => choose(f.id)}><b>{f.name}</b><i aria-hidden="true"><s /><s /><s /><s /></i></button>)}
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{WEDDING.map((q, k) => <i key={q.text} className={won.includes(k) ? "is-on" : ""} />)}</div>
        <p className="sx-equation is-rule sx-bz-story">{text}</p>
        <p className="sx-note is-big" aria-live="polite">{!pick ? "Which floor of the office does this belong to? Tap it." : ok ? <><b>{picked.name}. </b>{why}</> : <>Not this floor. For {picked.name.toLowerCase()}, ask: {picked.ask.charAt(0).toLowerCase() + picked.ask.slice(1)} Not here.</>}</p>
        <button type="button" className="sx-shuffle" onClick={() => { setN((n + 1) % WEDDING.length); setPick(""); }}>Next one<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}

// ─── The clue in the case ────────────────────────────────────────────────────

const STORIES = [
  { name: "The toy factory", ask: "Which principle of management is broken here?", lines: ["Meena packs toys in a factory in Peenya.", "She is good at her work and never late.", "Every day two managers give her orders, and the orders do not match.", "This week she missed her target."], clue: 2, ideas: ["Unity of direction", "Unity of command", "Scalar chain"], idea: "Unity of command", means: "Each employee should get orders from only one superior. With two, the employee is confused and work suffers.", not: { "Unity of direction": "That one is about one head and one plan for a group of activities. This case is about one worker.", "Scalar chain": "That one is about the line of authority from top to bottom. Here the trouble is two bosses at once." }, start: "The principle broken here is unity of command." },
  { name: "Bags and chairs", ask: "Which principle of management is followed here?", lines: ["A company makes school bags and office chairs.", "Its sales grew last year.", "The office moved to Jayanagar in June.", "Each product has one head and one plan, and its whole team works towards the same goal."], clue: 3, ideas: ["Unity of direction", "Unity of command", "Division of work"], idea: "Unity of direction", means: "A group of activities with the same objective should have one head and one plan. Efforts then pull the same way.", not: { "Unity of command": "That one is about a single employee and a single boss. This line is about whole teams and their plans.", "Division of work": "That one is about splitting work into small tasks, so that people become expert at them." }, start: "The principle followed here is unity of direction." },
  { name: "The bakery bills", ask: "Which idea of controlling does the owner use?", lines: ["Farah owns a bakery in Frazer Town.", "If a cost goes up by 2%, she lets it pass; if it goes up by 10%, she steps in at once.", "She opens the shop at six every morning.", "Her plum cake sells out at Christmas."], clue: 1, ideas: ["Critical point control", "Corrective action", "Management by exception"], idea: "Management by exception", means: "A manager should give time only to the big differences from the plan. One who tries to control everything may control nothing.", not: { "Critical point control": "That one is about choosing the key areas to watch. This line is about how big the difference is.", "Corrective action": "That is the step after a difference is found. This line is about which differences deserve her time." }, start: "The idea used here is management by exception." },
  { name: "The new mixer", ask: "Which right of the consumer is denied?", lines: ["Ravi buys a mixer from a shop in Chickpet.", "He pays ₹2,500 in cash and gets a bill.", "The box has no date, no maker’s address and no directions for use.", "It is blue, his mother’s favourite colour."], clue: 2, ideas: ["Right to be informed", "Right to be heard", "Right to choose"], idea: "Right to be informed", means: "A buyer has the right to full information about a product: its quality, quantity, price, dates and use.", not: { "Right to be heard": "That one is about having your complaint listened to. Ravi has not complained yet.", "Right to choose": "That one is about being free to pick from many products. Nobody forced this mixer on him." }, start: "The right denied here is the right to be informed." },
];
export function CaseLab() {
  const [n, setN] = useState(0);
  const [line, setLine] = useState(-1);
  const [idea, setIdea] = useState("");
  const story = STORIES[n], found = line === story.clue, named = found && idea === story.idea;
  const go = (k) => { setN(k); setLine(-1); setIdea(""); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-page">
          <p className="sx-page-title">{story.name}</p>
          <p className="sx-bz-ask">{story.ask}</p>
          <div className="sx-bz-lines" role="group" aria-label="Tap the line with the clue">
            {story.lines.map((x, k) => <button key={x} type="button" aria-pressed={k === line} className={k !== line ? "" : found ? "is-clue" : "is-wrong"} onClick={() => { if (!found) setLine(k); }}>{x}</button>)}
          </div>
          {named && <div className="sx-bz-answer" key={n}><p>{story.start}</p><p>The case says: “{story.lines[story.clue].replace(/\.$/, "")}.”</p><p>{story.means}</p></div>}
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="Pick a case">{STORIES.map((x, k) => <button key={x.name} type="button" aria-pressed={k === n} className={k === n ? "is-on" : ""} onClick={() => go(k)}>{x.name}</button>)}</div>
        <p className="sx-equation is-rule">{!found ? "1. Tap the line with the clue" : !named ? "2. Name the idea" : "3. Your answer is ready"}</p>
        {found && <div className="sx-ec-moves" role="group" aria-label="Name the idea">{story.ideas.map((x) => <button key={x} type="button" aria-pressed={x === idea} className={x !== idea ? "" : named ? "is-on" : "is-no"} onClick={() => setIdea(x)}>{x}</button>)}</div>}
        <p className="sx-note is-big" aria-live="polite">{line < 0 ? "Read the question first. Then read the four lines. Three of them are only there to fill the story." : !found ? "That line is true, but it does not answer the question. Which line would you quote?" : !idea ? "That is the line. Now, what is this idea called in your textbook?" : !named ? <>Not this one. {story.not[idea]}</> : <><b>Name, quote, explain. </b>Read the page on the left: that is the whole answer, and each part of it can earn marks.</>}</p>
        <button type="button" className="sx-shuffle" onClick={() => go((n + 1) % STORIES.length)}>Next case<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}

// ─── Loan or shares: trading on equity ───────────────────────────────────────

// ₹50 lakh is needed. Loans cost 10%, tax is 30% of any profit, one share is ₹100.
const NEED = 5000000;
const LOANS = [[0, "No loan", "#7fe3b0"], [2500000, "Half as a loan", "#7cc8ff"], [4000000, "₹40 lakh as a loan", "#ff9270"]];
const perShare = (loan, earn) => { const left = (NEED * earn) / 100 - loan * 0.1; return (left > 0 ? left * 0.7 : left) / ((NEED - loan) / 100); };
export function LoanLab() {
  const [k, setK] = useState(2);
  const [earn, setEarn] = useState(16);
  const [loan] = LOANS[k], value = perShare(loan, earn), interest = loan * 0.1, before = (NEED * earn) / 100;
  const x = (e) => 52 + e * 17.4, y = (v) => 164 - v * 3.3; // earns 0 to 20%, ₹−40 to ₹45 a share
  const path = (l) => Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${x(i / 2)} ${y(perShare(l, i / 2))}`).join("");
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`The business earns ${earn}%. Earnings per share: ${rs(value)}`}>
          {[-40, -20, 0, 20, 40].map((v) => <g key={v}><path d={`M52 ${y(v)}H402`} className={v ? "sx-grid-line" : "sx-axis"} /><text x="45" y={y(v) + 4} className="sx-bz-text is-end">{rs(v)}</text></g>)}
          {[5, 10, 15, 20].map((e) => <text key={e} x={x(e)} y="314" className="sx-bz-text is-mid">{e}%</text>)}
          <path d={`M${x(10)} 20V298`} className="sx-bz-pivot" />
          {LOANS.map(([l, name, ink], j) => <path key={name} d={path(l)} fill="none" className={`sx-bz-curve${j === k ? " is-on" : ""}`} style={{ "--ink": ink }} />)}
          <circle cx={x(earn)} cy={y(value)} r="9" className="sx-bz-ball" style={{ "--ink": LOANS[k][2] }} />
          <text x="54" y="15" className="sx-bz-text">Earned per share</text><text x="402" y="338" className="sx-bz-text is-end">What the business earns on its ₹50 lakh</text>
          <text x={x(10) - 6} y="288" className="sx-bz-text is-end">Loan costs 10%</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="How much is borrowed">{LOANS.map(([l, name, ink], j) => <button key={name} type="button" aria-pressed={j === k} className={j === k ? "is-on" : ""} style={{ "--b": ink }} onClick={() => setK(j)}>{name}</button>)}</div>
        <div className="sx-slider">
          <label htmlFor="sx-bz-earn">The business earns<b>{earn}%</b></label>
          <input id="sx-bz-earn" type="range" min="2" max="20" step="1" value={earn} style={{ "--at": `${((earn - 2) / 18) * 100}%` }} onChange={(e) => setEarn(Number(e.target.value))} />
        </div>
        <dl className="sx-readout">
          <div><dt>Before interest</dt><dd>{rs(before)}</dd></div><div><dt>Interest</dt><dd>{rs(interest)}</dd></div><div><dt>Per share</dt><dd>{rs(value)}</dd></div>
        </dl>
        <p className="sx-note is-big" aria-live="polite">{!loan ? <><b>No loan, no interest. </b>The line is the calmest of the three: no great win, and no loss.</> : earn > 10 ? <><b>The loan helps. </b>It costs 10% and earns {earn}%. The extra goes to the shareholders. This is trading on equity.</> : earn === 10 ? <><b>It makes no difference. </b>The loan earns exactly what it costs. All three lines meet here.</> : <><b>The loan hurts. </b>It costs 10% and earns only {earn}%. The shareholders pay the gap{value < 0 ? ", and the company makes a loss" : ""}.</>}</p>
        <p className="sx-note">A made-up company. Shares are ₹100 each, and tax is 30% of any profit.</p>
      </div>
    </div>
  );
}

// ─── A cookie looks for its customer: the four Ps ────────────────────────────

const BUYERS = [["kids", "Children and parents"], ["office", "Office workers"], ["gym", "Gym-goers"]];
const MIX = [
  { p: "Product", picks: { kids: "Animal shapes", office: "Two to a pack", gym: "Extra protein" } },
  { p: "Price", picks: { kids: "₹10", office: "₹25", gym: "₹90" } },
  { p: "Place", picks: { kids: "Shop near a school", office: "Office canteen", gym: "Gym counter" } },
  { p: "Promotion", picks: { kids: "A puzzle inside", office: "Free with 4 pm chai", gym: "Trainer’s tasting" } },
];
const LOOKS = { kids: ["#ffd166", "#e4572e"], office: ["#a9e4f5", "#1d5f78"], gym: ["#7fe3b0", "#14503a"] };
const START = ["kids", "gym", "office", "kids"];
export function LaunchLab() {
  const [buyer, setBuyer] = useState("kids");
  const [mix, setMix] = useState(START);
  const fits = mix.filter((id) => id === buyer).length, off = mix.findIndex((id) => id !== buyer), who = (id) => BUYERS.find((b) => b[0] === id)[1].toLowerCase();
  const [light, dark] = LOOKS[mix[0]];
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`Ragi cookies: ${MIX.map((m, k) => m.picks[mix[k]]).join(", ")}`}>
          <path d="M28 58H392V322H28z" className="sx-bz-shelf" /><path d="M20 24H400V64H20z" style={{ fill: LOOKS[mix[2]][1] }} /><path d="M20 64H400V70H20z" style={{ fill: LOOKS[mix[2]][0] }} />
          <text x="210" y="51" className="sx-bz-sign">{MIX[2].picks[mix[2]]}</text>
          {[52, 322].map((x) => <g key={x} opacity="0.35"><rect x={x} y="150" width="46" height="112" rx="6" style={{ fill: light }} /></g>)}
          <path d="M20 262H400V274H20z" className="sx-bz-board" />
          <g key={mix[0]} className="sx-bz-pack">
            <path d="M134 98L142 90L150 98L158 90L166 98L174 90L182 98L190 90L198 98L206 90L214 98L222 90L230 98L238 90L246 98V262H134z" style={{ fill: light }} />
            <path d="M134 196H246V262H134z" style={{ fill: dark }} />
            <text x="190" y="124" className="sx-bz-brand" style={{ fill: dark }}>Ragi</text><text x="190" y="143" className="sx-bz-brand is-small" style={{ fill: dark }}>cookies</text>
            {mix[0] === "kids" && <g><circle cx="190" cy="172" r="17" fill="#a4683a" /><circle cx="176" cy="158" r="7" fill="#a4683a" /><circle cx="204" cy="158" r="7" fill="#a4683a" /><circle cx="184" cy="169" r="2.4" fill="#2a1508" /><circle cx="196" cy="169" r="2.4" fill="#2a1508" /><path d="M184 178Q190 183 196 178" stroke="#2a1508" strokeWidth="2.2" fill="none" strokeLinecap="round" /></g>}
            {mix[0] === "office" && [174, 206].map((c) => <g key={c}><circle cx={c} cy="171" r="15" fill="#a4683a" />{[[-5, -4], [5, -2], [-1, 6]].map(([a, b]) => <circle key={a} cx={c + a} cy={171 + b} r="2.2" fill="#4a2810" />)}</g>)}
            {mix[0] === "gym" && <g fill="#14503a"><rect x="170" y="168" width="40" height="7" rx="3" /><rect x="162" y="157" width="9" height="29" rx="3" /><rect x="209" y="157" width="9" height="29" rx="3" /></g>}
            <text x="190" y="235" className="sx-bz-label">{MIX[0].picks[mix[0]]}</text>
          </g>
          <g key={`price-${mix[1]}`} className="sx-bz-pack"><path d="M262 118L280 100H336V136H280z" fill="#ffffff" /><circle cx="277" cy="118" r="4" fill="#0f2b37" /><text x="310" y="126" className="sx-bz-price">{MIX[1].picks[mix[1]]}</text></g>
          <g key={`promo-${mix[3]}`} className="sx-bz-pack"><rect x="70" y="284" width="280" height="30" rx="15" style={{ fill: LOOKS[mix[3]][0] }} /><text x="210" y="305" className="sx-bz-promo">{MIX[3].picks[mix[3]]}</text></g>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">Who is it for?</p>
        <div className="sx-places is-tricks" role="group" aria-label="Customer">{BUYERS.map(([id, name]) => <button key={id} type="button" aria-pressed={id === buyer} className={id === buyer ? "is-on" : ""} onClick={() => setBuyer(id)}>{name}</button>)}</div>
        {MIX.map(({ p, picks }, k) => (
          <div className="sx-row" key={p}><span>{p}</span><div className="sx-chips-pick" role="group" aria-label={p}>{Object.entries(picks).map(([id, name]) => <button key={id} type="button" aria-pressed={mix[k] === id} className={mix[k] === id ? "is-on" : ""} onClick={() => setMix((now) => now.map((v, j) => (j === k ? id : v)))}>{name}</button>)}</div></div>
        ))}
        <div className="sx-pips" aria-hidden="true">{[0, 1, 2, 3].map((k) => <i key={k} className={k < fits ? "is-on" : ""} />)}</div>
        <p className="sx-note is-big" aria-live="polite">{fits === 4 ? <><b>All four agree. </b>The cookie, its price, its shop and its message speak to the same person. That is a marketing mix.</> : <><b>{fits} of 4 fit. </b>Look at the {MIX[off].p.toLowerCase()}: “{MIX[off].picks[mix[off]]}” suits {who(mix[off])} better.</>}</p>
      </div>
    </div>
  );
}
