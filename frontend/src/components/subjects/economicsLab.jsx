// The moving parts of the Economics page: a small city at night with money running between homes, firms,
// the bank and the government; a mango market that finds its price; averages in a chai shop; a coffee
// curve that moves or shifts; prices and takings; a bank that turns one deposit into many; and a budget.
// One colour rule on the whole page: demand is mango, supply is sky blue, balance is lime.
import { useEffect, useState } from "react";
import { ArrowRight, Star, UserRound } from "lucide-react";
import { Tower } from "./accountsLab";
import { useCanvas } from "./stemLab";

const num = (n) => Math.round(n).toLocaleString("en-IN");
const rs = (n) => `₹${num(n)}`;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
const chance = (n) => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };

// ─── The city where money goes round ─────────────────────────────────────────

const LIME = [212, 242, 90], MANGO = [255, 162, 77], SKY = [111, 195, 255], ROSE = [255, 155, 190];
const rgba = ([r, g, b], a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;
const HOMES = [-3.2, 3.2], FIRMS = [3.2, -3.2], BANK = [-3.4, -3.4], STATE = [3.4, 3.4];
// Blocks of the city: x, y, width, depth, height, colour, then what stands on top
const CITY = [
  ...[[-4.4, 2], [-3.1, 1.9], [-4.6, 3.4], [-3.2, 3.3], [-1.9, 3], [-4.2, 4.7], [-2.8, 4.7], [-1.6, 4.3]].map(([x, y], n) => [x, y, 0.85, 0.85, 0.55 + chance(n) * 0.25, [[196, 120, 84], [214, 168, 98], [150, 120, 170]][n % 3], "roof"]),
  ...[[2, -4.4, 2.1], [3.2, -4.6, 3.3], [4.4, -4.3, 1.7], [1.9, -3.1, 1.5], [3.1, -3.2, 2.5], [4.5, -3, 2.9], [2.7, -1.9, 1.1], [4.1, -1.8, 1.7]].map(([x, y, h], n) => [x, y, 0.92, 0.92, h, [[54, 96, 134], [64, 116, 140], [70, 86, 140]][n % 3], "glass"]),
  [-3.4, -3.4, 2.3, 2.3, 0.22, [168, 176, 190]], [-3.4, -3.4, 1.8, 1.8, 1.15, [206, 212, 222], "columns"], [-3.4, -3.4, 2.1, 2.1, 0.2, [226, 230, 238], "", 1.15],
  [3.4, 3.4, 2.7, 2.7, 0.2, [150, 136, 118]], [3.4, 3.4, 2.2, 1.5, 0.95, [208, 190, 160], "columns"], [3.4, 3.4, 0.95, 0.95, 0.5, [222, 206, 178], "dome", 0.95],
];
const TREES = Array.from({ length: 26 }, (_, n) => { const a = chance(n + 40) * 6.283, r = 4.6 + chance(n + 80) * 1.1; return [Math.cos(a) * r, Math.sin(a) * r, 0.2 + chance(n + 120) * 0.16]; }).filter(([x, y]) => CITY.every((b) => Math.hypot(b[0] - x, b[1] - y) > 1.15));
// from, bend, to
const ROADS = [
  { path: [HOMES, [-1.5, -1.5], FIRMS], ink: MANGO }, { path: [FIRMS, [1.5, 1.5], HOMES], ink: LIME },
  { path: [HOMES, [-5.4, 0], BANK], ink: SKY }, { path: [BANK, [0, -5.4], FIRMS], ink: SKY },
  { path: [HOMES, [0, 5.4], STATE], ink: ROSE }, { path: [STATE, [5.4, 0], FIRMS], ink: ROSE },
];
const SHOWS = [[[0], "Homes buy what firms make"], [[1], "Firms pay wages, rent, interest and profit"], [[2, 3], "Homes save, and the bank lends to firms"], [[4, 5], "Taxes go in, public spending comes out"]];
const SHOW = 4.6;
const bend = ([a, b, c], t) => [0, 1].map((k) => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]);

function drawCity(ctx, w, h, t, pointer) {
  if (!w || !h) return;
  const u = Math.min(w / 17.6, h / 12.6), cx = w / 2, cy = h * 0.47, spin = Math.sin(t * 0.22) * 0.2 + pointer.x * 0.22, sin = Math.sin(spin), cos = Math.cos(spin);
  const turn = (x, y) => [x * cos - y * sin, x * sin + y * cos];
  const at = (x, y, z = 0) => { const [a, b] = turn(x, y); return [cx + (a - b) * u * 0.866, cy + (a + b) * u * 0.5 - z * u]; };
  const shape = (points, fill) => { ctx.fillStyle = fill; ctx.beginPath(); points.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const mix = (ink, by) => rgba(ink.map((v) => Math.round(v * by)));

  // The island: a round of land with a thick edge, floating in its own light
  const glow = ctx.createRadialGradient(cx, cy + u, u, cx, cy + u, u * 9);
  glow.addColorStop(0, "rgba(170, 220, 70, 0.26)"); glow.addColorStop(1, "rgba(170, 220, 70, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  const R = 6.15 * u * 1.2247, oval = (dy, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(cx, cy + dy, R, R * 0.577, 0, 0, 7); ctx.fill(); };
  for (let k = 10; k > 0; k -= 1) oval(k * u * 0.09, k > 7 ? "#1b1a0d" : "#2d2b14");
  oval(0, "#2f4a1d"); ctx.strokeStyle = "rgba(212, 242, 90, 0.4)"; ctx.lineWidth = 1.5; ctx.stroke();

  // The roads, and the one that is busy now
  const n = Math.floor(t / SHOW) % SHOWS.length, s = t % SHOW, [busy, says] = SHOWS[n], shown = smooth(s / 0.5) * (1 - smooth((s - SHOW + 0.45) / 0.45));
  const trace = (path) => { ctx.beginPath(); for (let k = 0; k <= 26; k += 1) { const [x, y] = at(...bend(path, k / 26)); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } };
  ctx.lineCap = "round";
  for (const { path } of ROADS) { trace(path); ctx.strokeStyle = "#1a2612"; ctx.lineWidth = u * 0.5; ctx.stroke(); }
  for (const k of busy) { trace(ROADS[k].path); ctx.strokeStyle = rgba(ROADS[k].ink, 0.55 * shown); ctx.lineWidth = u * 0.34; ctx.stroke(); }

  // Everything that stands up, from the back to the front
  const things = [];
  CITY.forEach(([x, y, wide, deep, tall, ink, top, from = 0], id) => {
    const [a, b] = turn(x, y), grow = smooth((t - 0.1 - chance(id) * 0.5) / 0.8);
    things.push([a + b + from * 0.01, () => {
      const z = from, zt = from + tall * grow, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + (p * wide) / 2, y + (q * deep) / 2]);
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach((normal, k) => {
        const [nx, ny] = turn(...normal); if (nx + ny <= 0.01) return;
        const p = corners[k], q = corners[(k + 1) % 4], light = 0.42 + 0.3 * Math.max(0, ny);
        shape([at(...p, z), at(...q, z), at(...q, zt), at(...p, zt)], mix(ink, light));
        const spot = (f, g) => at(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, z + (zt - z) * g);
        if (top === "glass" || top === "roof") {
          const rows = top === "roof" ? 1 : Math.round(tall * 3.2), cols = top === "roof" ? 2 : 3;
          for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
            const on = chance(id * 50 + k * 17 + r * 5 + c + Math.floor(t * 0.35 + chance(r * 9 + c + id)) * 3) > 0.42;
            const f = (c + 0.22) / cols, g = (r + 0.28) / rows, fw = 0.56 / cols, gh = 0.46 / rows;
            shape([spot(f, g), spot(f + fw, g), spot(f + fw, g + gh), spot(f, g + gh)], on ? "rgba(255, 224, 140, 0.95)" : "rgba(10, 18, 24, 0.5)");
          }
        }
        if (top === "columns") for (let c = 0; c < 5; c += 1) shape([spot((c + 0.3) / 5, 0), spot((c + 0.7) / 5, 0), spot((c + 0.7) / 5, 0.86), spot((c + 0.3) / 5, 0.86)], c % 2 ? "rgba(30, 24, 20, 0.45)" : "rgba(255, 226, 150, 0.5)");
      });
      if (top === "roof") {
        const tip = at(x, y, zt + 0.42 * grow);
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach((normal, k) => { const [nx, ny] = turn(...normal); if (nx + ny > -0.6) shape([at(...corners[k], zt), at(...corners[(k + 1) % 4], zt), tip], mix([226, 92, 62], 0.6 + 0.4 * Math.max(0, ny))); });
      } else shape(corners.map((c) => at(...c, zt)), mix(ink, 1));
      if (top === "dome") { const [dx, dy] = at(x, y, zt), r = u * 0.44; ctx.fillStyle = "#f0e2c0"; ctx.beginPath(); ctx.ellipse(dx, dy, r, r * 1.05, 0, Math.PI, 0); ctx.ellipse(dx, dy, r, r * 0.5, 0, 0, Math.PI); ctx.fill(); ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx, dy - r); ctx.lineTo(dx, dy - r * 1.7); ctx.stroke(); }
    }]);
  });
  for (const [x, y, r] of TREES) { const [a, b] = turn(x, y); things.push([a + b, () => { const [px, py] = at(x, y, r * 1.5); ctx.fillStyle = "#3b2a14"; ctx.fillRect(px - 1, py, 2, r * u * 1.4); ctx.fillStyle = "#5f9a2c"; ctx.beginPath(); ctx.arc(px, py, r * u, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(200, 240, 110, 0.45)"; ctx.beginPath(); ctx.arc(px - r * u * 0.25, py - r * u * 0.3, r * u * 0.5, 0, 7); ctx.fill(); }]); }
  // The rupees on the road
  ROADS.forEach(({ path, ink }, k) => {
    const on = busy.includes(k), many = on ? 9 : 3;
    for (let c = 0; c < many; c += 1) {
      const go = (t * (on ? 0.3 : 0.12) + c / many) % 1, [x, y] = bend(path, go), [a, b] = turn(x, y), edge = Math.min(1, go * 7, (1 - go) * 7), r = u * (on ? 0.29 : 0.13);
      things.push([a + b + 0.35, () => {
        const [px, py] = at(x, y, 0.36 + (on ? Math.abs(Math.sin(t * 4 + c * 1.7)) * 0.24 : 0));
        ctx.globalAlpha = edge * (on ? Math.max(0.35, shown) : 0.55);
        if (on) { ctx.fillStyle = rgba(ink, 0.28); ctx.beginPath(); ctx.arc(px, py, r * 1.75, 0, 7); ctx.fill(); }
        ctx.fillStyle = rgba(ink); ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
        if (on) { ctx.fillStyle = "#1a2208"; ctx.font = `800 ${r * 1.35}px "Plus Jakarta Sans Variable", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("₹", px, py + r * 0.06); }
        ctx.globalAlpha = 1;
      }]);
    }
  });
  things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());

  // Names, and what is happening
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const small = Math.max(12, u * 0.42);
  ctx.font = `800 ${small}px "Plus Jakarta Sans Variable", sans-serif`;
  [["Homes", HOMES, 3.1], ["Firms", FIRMS, 5.3], ["Bank", BANK, 2.9], ["Government", STATE, -1.7]].forEach(([name, [x, y], z]) => {
    const [px, py] = at(x, y, z), wide = ctx.measureText(name).width + small * 1.3;
    ctx.fillStyle = "rgba(10, 16, 6, 0.82)"; ctx.beginPath(); ctx.roundRect(px - wide / 2, py - small * 0.95, wide, small * 1.9, small); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(name, px, py + 1);
  });
  ctx.globalAlpha = shown; ctx.fillStyle = rgba(ROADS[busy[0]].ink); ctx.font = `800 ${Math.min(19, Math.max(14, w * 0.03))}px "Plus Jakarta Sans Variable", sans-serif`;
  ctx.fillText(says, cx, h * 0.95); ctx.globalAlpha = 1;
}
export function CityCanvas({ className }) {
  return <canvas ref={useCanvas(drawCity)} className={className} aria-hidden="true" />;
}

// ─── A graph: quantity across, price up ──────────────────────────────────────

const X = (q) => 48 + q * 2.95, Y = (p) => 300 - p * 2.75; // quantity 0 to 120, price 0 to 100
const Axes = ({ across = "Quantity", up = "Price" }) => (
  <>
    {[20, 40, 60, 80, 100].map((p) => <path key={p} d={`M48 ${Y(p)}H402`} className="sx-grid-line" />)}
    {[20, 40, 60, 80, 100].map((q) => <path key={q} d={`M${X(q)} 20V300`} className="sx-grid-line" />)}
    <path d="M48 16V300H406" fill="none" className="sx-axis" />
    <text x="404" y="337" className="sx-ec-axis is-end">{across}</text><text x="54" y="14" className="sx-ec-axis">{up}</text>
  </>
);

// ─── The mango market ────────────────────────────────────────────────────────

// Buyers want 110 − price, sellers bring price − 10. d and s move the two lines.
const WEEKS = [
  { name: "A normal week", d: 0, s: 0, why: "Nothing has changed. The price rests where the two lines cross." },
  { name: "Rain spoils the crop", d: 0, s: -20, why: "Fewer mangoes at every price, so supply moves left." },
  { name: "A great harvest", d: 0, s: 20, why: "More mangoes at every price, so supply moves right." },
  { name: "Everyone gets a bonus", d: 20, s: 0, why: "People can buy more at every price, so demand moves right." },
  { name: "Grapes become cheap", d: -20, s: 0, why: "Some people buy grapes instead, so demand moves left." },
];

export function MarketLab() {
  const [week, setWeek] = useState(0);
  const [price, setPrice] = useState(40);
  const [going, setGoing] = useState(false);
  const { d, s, why } = WEEKS[week], rest = 60 + (d - s) / 2, want = 110 - price + d, bring = price - 10 + s, gap = want - bring;
  useEffect(() => {
    if (!going) return undefined;
    if (price === rest) { setGoing(false); return undefined; }
    const timer = setTimeout(() => setPrice(price + 2 * Math.sign(rest - price)), 110);
    return () => clearTimeout(timer);
  }, [going, price, rest]);
  const kind = gap > 0 ? "short" : gap < 0 ? "extra" : "level";
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`At ${rs(price)} a kilo, buyers want ${want} crates and sellers bring ${bring}`}>
          <clipPath id="sx-ec-clip"><path d="M48 18H404V300H48z" /></clipPath>
          <Axes across="Crates of mangoes" up="Price, ₹ a kilo" />
          {[20, 40, 60, 80].map((p) => <text key={p} x="42" y={Y(p) + 4} className="sx-ec-tick is-end">{p}</text>)}
          {[20, 40, 60, 80, 100].map((q) => <text key={q} x={X(q)} y="315" className="sx-ec-tick">{q}</text>)}
          <g clipPath="url(#sx-ec-clip)">
            {d !== 0 && <path d={`M${X(0)} ${Y(110)}L${X(130)} ${Y(-20)}`} className="sx-ec-line is-demand is-ghost" />}
            {s !== 0 && <path d={`M${X(-20)} ${Y(-10)}L${X(120)} ${Y(130)}`} className="sx-ec-line is-supply is-ghost" />}
            <g className="sx-ec-slide" style={{ transform: `translateX(${d * 2.95}px)` }}><path d={`M${X(-40)} ${Y(150)}L${X(150)} ${Y(-40)}`} className="sx-ec-line is-demand" /></g>
            <g className="sx-ec-slide" style={{ transform: `translateX(${s * 2.95}px)` }}><path d={`M${X(-40)} ${Y(-30)}L${X(130)} ${Y(140)}`} className="sx-ec-line is-supply" /></g>
          </g>
          <path d={`M48 ${Y(price)}H402`} className="sx-ec-price" />
          <path d={`M${X(bring)} ${Y(price)}H${X(want)}`} className={`sx-ec-gap is-${kind}`} />
          <path d={`M${X(want)} ${Y(price)}V300M${X(bring)} ${Y(price)}V300`} className="sx-ec-drop" />
          <circle cx={X(bring)} cy={Y(price)} r="7" className="sx-ec-dot is-supply" /><circle cx={X(want)} cy={Y(price)} r="7" className="sx-ec-dot is-demand" />
          {gap === 0 && <circle cx={X(want)} cy={Y(price)} r="12" className="sx-ec-meet" />}
          <text x={X(96 + d) - 26} y={Y(12)} className="sx-ec-name is-demand is-end">Demand</text><text x={X(78 + s) - 16} y={Y(88)} className="sx-ec-name is-supply is-end">Supply</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="What happened this week">{WEEKS.map((x, n) => <button key={x.name} type="button" aria-pressed={n === week} className={n === week ? "is-on" : ""} onClick={() => { setWeek(n); setGoing(false); }}>{x.name}</button>)}</div>
        <p className="sx-note">{why}</p>
        <div className="sx-slider">
          <label htmlFor="sx-ec-price">Price of a kilo<b>{rs(price)}</b></label>
          <input id="sx-ec-price" type="range" min="30" max="90" step="2" value={price} style={{ "--at": `${((price - 30) / 60) * 100}%` }} onChange={(e) => { setGoing(false); setPrice(Number(e.target.value)); }} />
        </div>
        <dl className="sx-readout">
          <div><dt>Buyers want</dt><dd className="is-demand">{want}</dd></div><div><dt>Sellers bring</dt><dd className="is-supply">{bring}</dd></div>
          <div><dt>{gap > 0 ? "Shortage" : gap < 0 ? "Surplus" : "Left over"}</dt><dd>{Math.abs(gap)}</dd></div>
        </dl>
        <p className="sx-note is-big" aria-live="polite">{gap > 0 ? "Too few mangoes. Buyers compete for them, and that pushes the price up." : gap < 0 ? "Too many mangoes. They will spoil, so sellers cut the price." : <><b>Equilibrium. </b>Every crate that is brought is sold, and nobody has a reason to change the price.</>}</p>
        <button type="button" className="sx-shuffle" disabled={going || gap === 0} onClick={() => setGoing(true)}>{gap === 0 ? "The market is at rest" : "Let the market settle"}<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}

// ─── A film star walks into a chai shop ──────────────────────────────────────

const PEOPLE = [12000, 14000, 15000, 15000, 18000, 20000, 25000];
export function AverageLab() {
  const [star, setStar] = useState(true);
  const [pay, setPay] = useState(500000);
  const all = star ? [...PEOPLE, pay] : PEOPLE, mean = sum(all) / all.length, half = all.length / 2;
  const median = star ? (all[half - 1] + all[half]) / 2 : all[Math.floor(half)], top = Math.max(32000, mean * 1.45), below = all.filter((v) => v < mean).length;
  const line = (v, cls, name) => <p className={`sx-ec-mark is-${cls}`} style={{ bottom: `${(v / top) * 100}%` }}><span>{name} {rs(v)}</span></p>;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-ec-shop">
          <div className="sx-ec-bars" aria-hidden="true">
            {all.map((v, n) => <div key={n} className={n === 7 ? "is-star" : ""} style={{ height: `${Math.min(100, (v / top) * 100)}%` }} />)}
          </div>
          {line(mean, "mean", "Mean")}{line(median, "median", "Median")}
        </div>
        <ul className="sx-ec-people" aria-label="Monthly incomes">{all.map((v, n) => <li key={n} className={n === 7 ? "is-star" : ""}>{n === 7 ? <Star aria-hidden="true" /> : <UserRound aria-hidden="true" />}{v >= 100000 ? `${v / 100000}L` : `${v / 1000}k`}</li>)}</ul>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">Seven people are having chai. What does “average” mean here?</p>
        <div className="sx-places is-cells" role="group" aria-label="Who is in the shop">
          {[[false, "Just the seven"], [true, "A film star walks in"]].map(([v, name]) => <button key={name} type="button" aria-pressed={star === v} className={star === v ? "is-on" : ""} onClick={() => setStar(v)}>{name}</button>)}
        </div>
        {star && <div className="sx-slider">
          <label htmlFor="sx-ec-star">The star earns, a month<b>{rs(pay)}</b></label>
          <input id="sx-ec-star" type="range" min="100000" max="1000000" step="100000" value={pay} style={{ "--at": `${((pay - 100000) / 900000) * 100}%` }} onChange={(e) => setPay(Number(e.target.value))} />
        </div>}
        <dl className="sx-readout"><div><dt>Mean</dt><dd className="is-demand">{rs(mean)}</dd></div><div><dt>Median</dt><dd className="is-level">{rs(median)}</dd></div><div><dt>Mode</dt><dd>₹15,000</dd></div></dl>
        <p className="sx-note is-big" aria-live="polite">{star ? <><b>{below} of the {all.length} earn less than the “average”. </b>One very large number pulls the mean up. The median hardly notices, and the mode does not move at all.</> : "The three averages are close together, so any of them describes this group well."}</p>
      </div>
    </div>
  );
}

// ─── Along the curve, or a new curve? ────────────────────────────────────────

const NEWS = [
  { text: "The price of a filter coffee goes up from ₹15 to ₹20.", right: "along", p: 20, why: "Coffee’s own price changed. People buy less, on the same curve: a contraction of demand." },
  { text: "Tea next door becomes much cheaper.", right: "left", why: "Tea is a substitute. At the same ₹15, fewer people now want coffee." },
  { text: "Everyone in the offices nearby gets a pay rise.", right: "right", why: "Income went up. For a normal good, people buy more at the same price." },
  { text: "Half price today: coffee for ₹7.50!", right: "along", p: 7.5, why: "Only coffee’s own price changed. People buy more, on the same curve: an expansion of demand." },
  { text: "Sugar becomes very expensive.", right: "left", why: "Sugar goes with coffee: a complement. When it costs more, a cup of sweet coffee is less tempting." },
  { text: "A cold, rainy week begins.", right: "right", why: "Tastes and seasons count too. At the same ₹15, more people want something hot." },
  { text: "A doctor on TV says we all drink too much coffee.", right: "left", why: "Tastes changed, not the price. The whole curve moves left." },
  { text: "A new college opens across the road.", right: "right", why: "There are more buyers now, so the market wants more coffee at every price." },
];
const MOVES = [["left", "The curve shifts left"], ["along", "A move along the curve"], ["right", "The curve shifts right"]];

export function ShiftLab() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState("");
  const [won, setWon] = useState([]);
  const { text, right, p: newPrice = 15, why } = NEWS[n], ok = pick === right;
  const shift = ok && right !== "along" ? (right === "right" ? 25 : -25) : 0, price = ok ? newPrice : 15, cups = 120 - 4 * price + shift;
  const x = (q) => 48 + q * 2.95, y = (p) => 300 - p * 9.6; // cups 0 to 120, ₹0 to ₹28
  const choose = (id) => { setPick(id); if (id === right && !won.includes(n)) setWon([...won, n]); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`${cups} cups at ₹${price}`}>
          <clipPath id="sx-ec-clip2"><path d="M48 18H404V300H48z" /></clipPath>
          <Axes across="Cups a day" up="Price of a coffee" />
          <g clipPath="url(#sx-ec-clip2)">
            <path d={`M${x(0)} ${y(30)}L${x(120)} ${y(0)}`} className={`sx-ec-line is-demand${shift ? " is-ghost" : ""}`} />
            {/* The new curve starts on the old one and slides away */}
            <g className="sx-ec-slide" style={{ transform: `translateX(${shift * 2.95}px)`, opacity: shift ? 1 : 0 }}><path d={`M${x(-40)} ${y(40)}L${x(160)} ${y(-10)}`} className="sx-ec-line is-demand" /></g>
          </g>
          <g className="sx-ec-old"><path d={`M48 ${y(15)}H${x(60)}V300`} className="sx-ec-drop" /><circle cx={x(60)} cy={y(15)} r="6" /></g>
          <g className="sx-ec-ball" style={{ transform: `translate(${x(cups)}px, ${y(price)}px)` }}><circle r="10" /></g>
          <text x="42" y={y(price) + 4} className="sx-ec-tick is-end">₹{price}</text><text x={x(cups)} y="316" className="sx-ec-tick is-strong">{cups}</text>
          <text x="396" y="42" className="sx-ec-name is-demand is-end">{shift ? "New demand" : "Demand"}</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{NEWS.map((q, k) => <i key={q.text} className={won.includes(k) ? "is-on" : ""} />)}</div>
        <p className="sx-equation is-rule sx-ec-news">{text}</p>
        <div className="sx-ec-moves" role="group" aria-label="What happens to demand">
          {MOVES.map(([id, name]) => <button key={id} type="button" aria-pressed={id === pick} className={id !== pick ? "" : ok ? "is-on" : "is-no"} onClick={() => choose(id)}>{name}</button>)}
        </div>
        <p className="sx-note is-big" aria-live="polite">{!pick ? "Ask one thing: did coffee’s own price change?" : ok ? <><b>{right === "along" ? "Change in quantity demanded. " : "Change in demand. "}</b>{why}</>
          : right === "along" ? "Not this one. Look again at what changed: it is the price of the coffee itself." : pick === "along" ? "Not this one. Coffee still costs ₹15, so we cannot be moving along the curve." : "It is a shift, but the other way. Will people want more coffee, or less?"}</p>
        <button type="button" className="sx-shuffle" onClick={() => { setN((n + 1) % NEWS.length); setPick(""); }}>Next one<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}

// ─── Raise the price, and count the money ────────────────────────────────────

// bends: how many per cent fewer are bought for each one per cent on the price
const GOODS = [
  { name: "Salt", price: 20, bends: 0.1, why: "Nobody eats without salt, and it is a tiny part of the budget. So people hardly react." },
  { name: "Auto ride", price: 50, bends: 0.5, why: "Some people walk or take the bus, but many still need the auto." },
  { name: "Cinema ticket", price: 200, bends: 1.6, why: "A film is a treat, and it can wait for another week." },
  { name: "One brand of soap", price: 40, bends: 3, why: "Ten other brands are on the same shelf. People switch at once." },
];

export function ElasticLab() {
  const [g, setG] = useState(2);
  const [by, setBy] = useState(20);
  const { name, price, bends, why } = GOODS[g], now = (price * (100 + by)) / 100, sold = Math.round(100 - bends * by), before = price * 100, takings = now * sold;
  const x = (q) => 48 + q * 1.8, y = (pc) => 300 - pc * 2; // sold 0 to 195, price as a share of the old one
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 345" role="img" aria-label={`${sold} sold at ${rs(now)}`}>
          <Axes across="Number sold" />
          <path d={`M48 ${y(100)}H${x(100)}V300H48z`} className="sx-ec-was" />
          <path className="sx-ec-now" d={`M48 ${y(100 + by)}H${x(sold)}V300H48z`} />
          <path d={`M${x(100 - bends * 33)} ${y(133)}L${x(100 + bends * 32)} ${y(68)}`} className="sx-ec-line is-demand" />
          <circle cx={x(sold)} cy={y(100 + by)} r="8" className="sx-ec-dot is-demand" />
          <text x="42" y={y(100 + by) + 4} className="sx-ec-tick is-end is-strong">₹{now}</text><text x={x(sold)} y="316" className="sx-ec-tick is-strong">{sold}</text>
          <text x="60" y="284" className="sx-ec-name is-level">{rs(takings)}</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="Pick what you sell">{GOODS.map((x2, k) => <button key={x2.name} type="button" aria-pressed={k === g} className={k === g ? "is-on" : ""} onClick={() => setG(k)}>{x2.name}</button>)}</div>
        <div className="sx-slider">
          <label htmlFor="sx-ec-by">Change the price<b>{by > 0 ? "+" : by < 0 ? "−" : ""}{Math.abs(by)}%</b></label>
          <input id="sx-ec-by" type="range" min="-30" max="30" step="10" value={by} style={{ "--at": `${((by + 30) / 60) * 100}%` }} onChange={(e) => setBy(Number(e.target.value))} />
        </div>
        <dl className="sx-readout"><div><dt>Takings before</dt><dd>{rs(before)}</dd></div><div><dt>Takings now</dt><dd className="is-level">{rs(takings)}</dd></div><div><dt>Elasticity</dt><dd className="is-demand">{bends}</dd></div></dl>
        <p className="sx-note is-big" aria-live="polite"><b>{by === 0 ? "Move the price first. " : `The seller ${takings > before ? "gains" : "loses"} ${rs(Math.abs(takings - before))}. `}</b>{why} {name === "Salt" || bends < 1 ? "Less than 1: inelastic." : "More than 1: elastic."}</p>
        <p className="sx-note">The green box is price × number sold. The figures here are made up, to show the idea.</p>
      </div>
    </div>
  );
}

// ─── One deposit, many loans ─────────────────────────────────────────────────

const ROUNDS = 12;
export function BankLab() {
  const [keep, setKeep] = useState(20);
  const [round, setRound] = useState(4);
  const lend = 1 - keep / 100, limit = 1000 / (keep / 100), adds = Array.from({ length: ROUNDS }, (_, n) => 1000 * lend ** n);
  const upTo = (n) => sum(adds.slice(0, n)), total = upTo(round), tall = (v) => (v / limit) * 230;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 420 330" role="img" aria-label={`After ${round} deposits, ${rs(total)} in all`}>
          <path d="M20 290H404" className="sx-axis" />
          <path d="M20 60H404" className="sx-ec-limit" /><text x="22" y="48" className="sx-ec-name is-level">The most it can reach: {rs(limit)}</text>
          {adds.map((v, n) => (
            <g key={n} className={`sx-ec-step${n < round ? " is-on" : ""}`}>
              <rect x={24 + n * 31.6} y={290 - tall(upTo(n))} width="27" height={tall(upTo(n))} className="is-under" />
              <rect x={24 + n * 31.6} y={290 - tall(upTo(n + 1))} width="27" height={Math.max(1.5, tall(v))} rx="3" className="is-fresh" />
              <text x={37.5 + n * 31.6} y="308">{n + 1}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation">{rs(total)}<span className="sx-eq-soft">in deposits, from ₹1,000 of cash</span></p>
        <div className="sx-row"><span>Bank keeps</span><div className="sx-chips-pick" role="group" aria-label="Share the bank must keep">{[10, 20, 25, 50].map((v) => <button key={v} type="button" aria-pressed={v === keep} className={v === keep ? "is-on" : ""} onClick={() => setKeep(v)}>{v}%</button>)}</div></div>
        <div className="sx-slider">
          <label htmlFor="sx-ec-round">Deposits so far<b>{round}</b></label>
          <input id="sx-ec-round" type="range" min="1" max={ROUNDS} step="1" value={round} style={{ "--at": `${((round - 1) / (ROUNDS - 1)) * 100}%` }} onChange={(e) => setRound(Number(e.target.value))} />
        </div>
        <p className="sx-note is-big" aria-live="polite">{round === 1 ? <>You put ₹1,000 in the bank. It keeps {rs(10 * keep)} and lends {rs(1000 * lend)}. That money is spent, and the shopkeeper puts it back in a bank.</>
          : <>The last deposit was {rs(adds[round - 1])}. The bank keeps {rs((adds[round - 1] * keep) / 100)} and lends {rs(adds[round - 1] * lend)} again.</>}</p>
        <p className="sx-note is-big"><b>Money multiplier: 1 ÷ {keep / 100} = {100 / keep}. </b>So ₹1,000 can support {rs(limit)}, if all of it comes back to the banks each time.</p>
      </div>
    </div>
  );
}

// ─── You are the finance minister ────────────────────────────────────────────

const PLANS = [
  { id: "metro", name: "Build a metro line", does: { build: 50 }, by: 50, why: "Capital expenditure. The deficit grows, but the state now owns something that will last." },
  { id: "bus", name: "Free bus travel for students", does: { run: 35 }, by: 35, why: "Revenue expenditure. It helps people this year, and has to be paid again next year." },
  { id: "tax", name: "Collect more tax", does: { tax: 30 }, by: 30, why: "Revenue receipts go up, so all three deficits get smaller." },
  { id: "sell", name: "Sell shares in a state company", does: { sale: 25 }, by: 25, why: "A capital receipt that is not a loan. The fiscal deficit falls, but the revenue deficit does not." },
  { id: "save", name: "Cut office costs", does: { run: -20 }, by: 20, why: "Less revenue expenditure, so all three deficits get smaller." },
];

export function BudgetLab() {
  const [on, setOn] = useState([]);
  const [last, setLast] = useState("");
  const of = (key) => sum(PLANS.filter((p) => on.includes(p.id)).map((p) => p.does[key] || 0));
  const tax = 280 + of("tax"), sale = 40 + of("sale"), run = 280 + of("run"), interest = 60, build = 100 + of("build");
  const out = run + interest + build, fiscal = out - tax - sale, revenue = run + interest - tax, primary = fiscal - interest;
  const plan = PLANS.find((p) => p.id === last && on.includes(p.id));
  const box = (name, v) => <div key={name}><dt>{name} {v < 0 ? "surplus" : "deficit"}</dt><dd className={v < 0 ? "is-level" : "is-demand"}>{rs(Math.abs(v))} cr</dd></div>;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-towers">
          <Tower name="Money in" total={`${rs(out)} cr`} most={540} parts={[["Tax and revenue", tax, "#d4f25a"], ["Asset sales", sale, "#9dbb3c"], ["Borrowing", fiscal, "repeating-linear-gradient(135deg, #ffa24d 0 9px, #ffbd80 9px 18px)"]]} />
          <i aria-hidden="true">=</i>
          <Tower name="Money out" total={`${rs(out)} cr`} most={540} parts={[["Interest", interest, "#ff9bbe"], ["Salaries, subsidies", run, "#6fc3ff"], ["Roads, hospitals", build, "#b9e1ff"]]} />
        </div>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">What will you do this year?</p>
        <div className="sx-events" role="group" aria-label="Pick your plans">
          {PLANS.map((p) => <button key={p.id} type="button" aria-pressed={on.includes(p.id)} className={on.includes(p.id) ? "is-on" : ""} onClick={() => { setOn(on.includes(p.id) ? on.filter((x) => x !== p.id) : [...on, p.id]); setLast(p.id); }}><span>{p.name}</span><b>{p.by}</b></button>)}
        </div>
        <dl className="sx-readout">{box("Fiscal", fiscal)}{box("Revenue", revenue)}{box("Primary", primary)}</dl>
        <p className="sx-note is-big" aria-live="polite">{plan ? plan.why : "The striped part is the fiscal deficit: what the government must borrow. Take away the interest on old loans, and you have the primary deficit."}</p>
        <p className="sx-note">A made-up state. All figures are in ₹ crore.</p>
      </div>
    </div>
  );
}
