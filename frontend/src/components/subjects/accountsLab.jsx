// The moving parts of the Accounts page: a gold coin with a debit side and a credit side, feeding two
// stacks that always end level; the accounting equation as two towers; one rent bill followed through
// the books; the golden rules as a game; trial balances with one mistake to find; adjustments and
// their two homes; and a new partner taking a slice from the old ones.
// One colour rule on the whole page: debit is green, credit is coral.
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useCanvas } from "./stemLab";

const rs = (n) => `₹${n.toLocaleString("en-IN")}`;
const num = (n) => n.toLocaleString("en-IN");
const sum = (list) => list.reduce((a, b) => a + b, 0);
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };

// ─── The coin with two sides ─────────────────────────────────────────────────

// thousands, the account to debit, the account to credit
const DEALS = [[3, "Cash", "Capital"], [2, "Furniture", "Cash"], [1, "Rent", "Cash"], [3, "Cash", "Sales"]];
const DEAL = 5.8, ROUND = DEAL * DEALS.length;
const BEFORE = DEALS.map((_, n) => sum(DEALS.slice(0, n).map(([k]) => k)));
const DR = "#5fe3b4", CR = "#ff8a75";

function gold(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#fff3c4"); g.addColorStop(0.28, "#f7cf5e"); g.addColorStop(0.55, "#d99a24"); g.addColorStop(0.78, "#f9da7b"); g.addColorStop(1, "#a8690f");
  return g;
}

// A big coin standing up, turned by "turn" about its own height. Its front says Debit, its back Credit.
function bigCoin(ctx, x, y, R, turn, t) {
  const cos = Math.cos(turn), sin = Math.sin(turn), thick = R * 0.17, front = cos >= 0, wide = Math.max(0.012, Math.abs(cos));
  const near = (front ? 1 : -1) * sin * thick * 0.5; // the middle of the face you see
  // The milled edge: slices from the far face to the near one, then the ridges
  for (let k = 0; k <= 12; k += 1) {
    ctx.fillStyle = k % 12 === 0 ? "#7a4a0a" : "#a26a12";
    ctx.beginPath(); ctx.ellipse(x - near + (2 * near * k) / 12, y, R * wide, R, 0, 0, 7); ctx.fill();
  }
  ctx.lineWidth = Math.max(1, R * 0.011);
  const side = near > 0 ? -1 : 1;
  for (let k = 0; k < 64; k += 1) {
    const a = -Math.PI / 2 + ((k + 0.5) / 64) * Math.PI, ex = side * Math.cos(a) * R * wide, ey = Math.sin(a) * R;
    ctx.strokeStyle = k % 2 ? "rgba(255, 226, 140, 0.75)" : "rgba(90, 50, 4, 0.7)";
    ctx.beginPath(); ctx.moveTo(x - near + ex, y + ey); ctx.lineTo(x + near + ex, y + ey); ctx.stroke();
  }
  // The face
  ctx.save(); ctx.translate(x + near, y); ctx.scale(wide, 1);
  const lean = Math.sin(turn * 2) * R * 0.8;
  ctx.fillStyle = gold(ctx, -R + lean, -R, R + lean, R); ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(120, 72, 8, 0.24)"; ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, 7); ctx.fill();
  ctx.lineWidth = R * 0.02; ctx.strokeStyle = "rgba(255, 246, 205, 0.85)"; ctx.beginPath(); ctx.arc(0, R * 0.008, R * 0.86, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(110, 64, 6, 0.6)"; ctx.beginPath(); ctx.arc(0, -R * 0.008, R * 0.86, 0, 7); ctx.stroke();
  for (let k = 0; k < 56; k += 1) { // beads round the rim
    const a = (k / 56) * Math.PI * 2;
    ctx.fillStyle = "rgba(255, 244, 200, 0.9)"; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, R * 0.017, 0, 7); ctx.fill();
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const stamp = (text, size, ty, weight) => {
    ctx.font = `${weight} ${size}px "Archivo Variable", "Plus Jakarta Sans Variable", sans-serif`;
    ctx.fillStyle = "rgba(255, 249, 220, 0.9)"; ctx.fillText(text, R * 0.012, ty + R * 0.016);
    ctx.fillStyle = "#5b3403"; ctx.fillText(text, 0, ty);
  };
  stamp("₹", R * 0.82, -R * 0.13, 800);
  stamp(front ? "DEBIT" : "CREDIT", R * 0.25, R * 0.47, 850);
  // A band of light that slides over the metal
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.clip();
  const at = ((t * 0.32) % 1.8) * 2.4 * R - 1.6 * R, shine = ctx.createLinearGradient(at - R * 0.4, -R * 0.2, at + R * 0.4, R * 0.2);
  shine.addColorStop(0, "rgba(255, 255, 255, 0)"); shine.addColorStop(0.5, "rgba(255, 255, 255, 0.5)"); shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine; ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.restore();
}

// A small coin lying down. flat: how open its face is, from 0 to 1
function smallCoin(ctx, x, y, r, flat, ink) {
  const ry = Math.max(r * 0.06, r * flat), h = r * 0.24;
  ctx.fillStyle = "#8f5a0e"; ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI); ctx.lineTo(x - r, y - h); ctx.ellipse(x, y - h, r, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255, 224, 140, 0.55)"; ctx.lineWidth = 1; ctx.beginPath();
  for (let k = 1; k < 12; k += 1) { const a = (k / 12) * Math.PI, px = x + Math.cos(a) * r, py = y + Math.sin(a) * ry; ctx.moveTo(px, py); ctx.lineTo(px, py - h); }
  ctx.stroke();
  ctx.fillStyle = gold(ctx, x - r, y - h - ry, x + r, y - h + ry); ctx.beginPath(); ctx.ellipse(x, y - h, r, ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.beginPath(); ctx.ellipse(x, y - h, r * 0.72, ry * 0.72, 0, 0, 7); ctx.stroke();
}

function drawCoins(ctx, w, h, t, pointer) {
  if (!w || !h) return;
  const R = Math.min(w * 0.25, h * 0.285), cx = w / 2, cy = h * 0.35, base = h * 0.9, apart = Math.min(w * 0.36, R * 1.42), r = R * 0.36, step = r * 0.27;
  const n = Math.floor(t / DEAL) % DEALS.length, s = t % DEAL, round = t % ROUND, [count, debit, credit] = DEALS[n];
  const deg = Math.PI / 180, flip = smooth((s - 2.5) / 0.9) + smooth((s - (DEAL - 0.8)) / 0.8);
  const turn = flip * Math.PI + (Math.sin(t * 0.9) * 13 - 9) * deg + pointer.x * 0.35, bob = Math.sin(t * 1.3) * R * 0.025;

  const halo = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 2.1);
  halo.addColorStop(0, "rgba(245, 196, 81, 0.34)"); halo.addColorStop(1, "rgba(245, 196, 81, 0)");
  ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);

  const gone = t > ROUND ? 1 - smooth(round / 0.7) : 0; // the last round's coins sink away
  const settled = [0, 0];
  [[-1, 0.5, DR], [1, 3.4, CR]].forEach(([way, from, ink], k) => {
    const x = cx + way * apart;
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)"; ctx.beginPath(); ctx.ellipse(x, base + r * 0.12, r * 1.35, r * 0.42, 0, 0, 7); ctx.fill();
    if (gone > 0) { ctx.globalAlpha = gone; for (let c = 0; c < 9; c += 1) smallCoin(ctx, x, base - c * step + (1 - gone) * r, r, 0.3, ink); ctx.globalAlpha = 1; }
    settled[k] = BEFORE[n];
    const flying = [];
    for (let c = 0; c < count; c += 1) {
      const p = clamp((s - from - c * 0.28) / 0.85);
      if (p >= 1) settled[k] += 1; else if (p > 0) flying.push([p, BEFORE[n] + c]);
    }
    for (let c = 0; c < settled[k]; c += 1) smallCoin(ctx, x, base - c * step, r, 0.3, ink);
    for (const [p, c] of flying) {
      const x0 = cx + way * R * 0.75, y0 = cy + R * 0.3, land = base - c * step;
      smallCoin(ctx, x0 + (x - x0) * p, y0 + (land - y0) * p * p - Math.sin(p * Math.PI) * R * 0.3, r * (0.55 + 0.45 * p), 0.3 + 0.6 * Math.abs(Math.sin(p * Math.PI * 2)), ink);
    }
  });
  bigCoin(ctx, cx, cy + bob, R, turn, t);

  // What this deal is, then the totals below each stack
  const back = s >= 2.95 && s < DEAL - 0.4, size = Math.max(13, R * 0.115), face = (px, weight) => `${weight} ${px}px "Plus Jakarta Sans Variable", sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.globalAlpha = back ? smooth((s - 2.95) / 0.4) * (1 - smooth((s - DEAL + 0.75) / 0.35)) : smooth(s / 0.4) * (1 - smooth((s - 2.5) / 0.4));
  if (s < DEAL - 0.4) {
    ctx.fillStyle = back ? CR : DR; ctx.font = face(size * 1.25, 800); ctx.fillText(back ? credit : debit, cx, h * 0.755);
    ctx.fillStyle = "#ffffff"; ctx.font = face(size, 700); ctx.fillText(rs(count * 1000), cx, h * 0.755 + size * 1.5);
  }
  ctx.globalAlpha = 1; ctx.font = face(Math.max(12, size * 0.86), 800);
  [[-1, DR], [1, CR]].forEach(([way, ink], k) => { ctx.fillStyle = ink; ctx.fillText(rs(settled[k] * 1000), cx + way * apart, base + r * 0.95); });
  ctx.fillStyle = settled[0] === settled[1] ? "#ffffff" : "rgba(255, 255, 255, 0.35)"; ctx.font = face(size * 1.5, 800); ctx.fillText(settled[0] === settled[1] ? "=" : "≠", cx, base + r * 0.95);
}
export function CoinCanvas({ className }) {
  return <canvas ref={useCanvas(drawCoins)} className={className} aria-hidden="true" />;
}

// ─── The equation that never breaks ──────────────────────────────────────────

const ASSETS = [["cash", "Cash", "#5fe3b4"], ["gear", "Equipment", "#38b48b"], ["debtors", "Owed to us", "#b6f5dc"]];
const CLAIMS = [["capital", "Capital", "#ff8a75"], ["creditors", "Creditors", "#d9604c"], ["loan", "Loan", "#ffc4b8"]];
const EVENTS = [
  { id: "loan", name: "Borrow from the bank", amount: 10000, does: { cash: 10000, loan: 10000 }, why: "Cash goes up, and so does what the studio owes. Borrowed money is never income." },
  { id: "camera", name: "Buy a camera, cash", amount: 12000, does: { cash: -12000, gear: 12000 }, why: "One asset turns into another. The right side does not move at all." },
  { id: "lights", name: "Buy lights on credit", amount: 5000, does: { gear: 5000, creditors: 5000 }, why: "No cash has moved yet, but the lights are here and the bill is waiting." },
  { id: "birthday", name: "Shoot a birthday, paid now", amount: 6000, does: { cash: 6000, capital: 6000 }, why: "Income belongs to the owner, so cash and capital both go up." },
  { id: "wedding", name: "Shoot a wedding, paid later", amount: 8000, does: { debtors: 8000, capital: 8000 }, why: "The work is done, so it counts as income today. The customer becomes a debtor." },
  { id: "rent", name: "Pay the rent", amount: 4000, does: { cash: -4000, capital: -4000 }, why: "An expense takes away cash, and it also eats into the owner’s capital." },
  { id: "home", name: "Take money home", amount: 2000, does: { cash: -2000, capital: -2000 }, why: "These are drawings. The owner has taken some capital back, so it is not an expense." },
];

// parts: [name, amount, colour], from the bottom up. most: the amount that fills the whole height
export function Tower({ name, total, parts, most }) {
  return (
    <div className="sx-tower">
      <b>{total}</b>
      <div className="sx-tower-stack">
        {parts.map(([label, v, ink]) => <div key={label} className={v ? "" : "is-none"} style={{ height: `${(v / most) * 100}%`, background: ink }}><span>{label}</span><span>{num(v)}</span></div>)}
      </div>
      <strong>{name}</strong>
    </div>
  );
}

export function EquationLab() {
  const [on, setOn] = useState([]);
  const [last, setLast] = useState(null);
  const at = (key) => (key === "cash" || key === "capital" ? 20000 : 0) + sum(EVENTS.filter((e) => on.includes(e.id)).map((e) => e.does[key] || 0));
  const left = sum(ASSETS.map(([k]) => at(k))), right = sum(CLAIMS.map(([k]) => at(k)));
  const event = EVENTS.find((e) => e.id === last), undone = event && !on.includes(last);
  const tap = (id) => { setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]); setLast(id); };
  const tower = (parts, name, total) => <Tower name={name} total={rs(total)} most={52000} parts={parts.map(([key, label, ink]) => [label, at(key), ink])} />;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-towers">{tower(ASSETS, "Assets", left)}<i aria-hidden="true">=</i>{tower(CLAIMS, "Liabilities + Capital", right)}</div>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">Asha opens a photo studio with ₹20,000 of her own. What happens next?</p>
        <div className="sx-events" role="group" aria-label="Pick what happens">
          {EVENTS.map((e) => <button key={e.id} type="button" aria-pressed={on.includes(e.id)} className={on.includes(e.id) ? "is-on" : ""} onClick={() => tap(e.id)}><span>{e.name}</span><b>{rs(e.amount)}</b></button>)}
        </div>
        <p className="sx-note is-big" aria-live="polite">
          {!event ? "Her ₹20,000 is in the cash box, and the studio owes it to her. That is why capital stands on the right."
            : undone ? `Taken back. Both sides: ${rs(left)}.` : <><b>{rs(left)} = {rs(right)}. </b>{event.why}</>}
        </p>
      </div>
    </div>
  );
}

// ─── Pages of an account book ────────────────────────────────────────────────

const Cell = ({ row, amountOnly }) => { const [name, amount, hot] = row || []; const c = hot ? "is-hot" : undefined; return <>{!amountOnly && <td className={c}>{name}</td>}<td className={c}>{typeof amount === "number" ? num(amount) : amount}</td></>; };

// A two-sided account. parts: [{ left, right, total }], one below the other; a row is [name, amount, lit]
function Sides({ heads, parts, caption }) {
  return (
    <table className="sx-sides">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">{heads[0]}</th><th scope="col">₹</th><th scope="col">{heads[1]}</th><th scope="col">₹</th></tr></thead>
      {parts.map(({ left, right, total }, n) => (
        <tbody key={n}>
          {Array.from({ length: Math.max(left.length, right.length) }, (_, k) => <tr key={k}><Cell row={left[k]} /><Cell row={right[k]} /></tr>)}
          {total && <tr className="is-total"><td /><td>{num(total[0])}</td><td /><td>{num(total[1])}</td></tr>}
        </tbody>
      ))}
    </table>
  );
}
function List({ caption, rows, total }) {
  return (
    <table className="sx-sides is-list">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Account</th><th scope="col">Dr ₹</th><th scope="col">Cr ₹</th></tr></thead>
      <tbody>
        {rows.map(([name, dr, cr, hot]) => <tr key={name} className={hot ? "is-hot" : ""}><td>{name}</td><td>{dr && num(dr)}</td><td>{cr && num(cr)}</td></tr>)}
        <tr className="is-total"><td /><td>{num(total)}</td><td>{num(total)}</td></tr>
      </tbody>
    </table>
  );
}
const Entry = ({ dr, cr, amount, being, hot }) => (
  <div className={`sx-entry${hot ? " is-hot" : ""}`}>
    <p><span>{dr} A/c</span><i>Dr</i><b className="is-dr">{num(amount)}</b><b /></p>
    <p><span>To {cr} A/c</span><i /><b /><b className="is-cr">{num(amount)}</b></p>
    <p><em>({being})</em></p>
  </div>
);

// ─── From one bill to the balance sheet ──────────────────────────────────────

// Meera's bookshop in April: capital 50,000, purchases 30,000, sales 45,000, rent 6,000, all in cash; no stock left
const TRAIL = [
  { name: "The bill", why: "Everything starts with a piece of paper. No bill, no entry.",
    page: <div className="sx-voucher"><small>Rent receipt, no. 14</small><p>Received with thanks from <b>Meera’s Books</b></p><strong className="is-hot">₹6,000</strong><p>Rupees six thousand only, in cash, for April’s rent.</p><span>30 April<em>S. Rao</em></span></div> },
  { name: "Journal", why: "The same day, it is written as an entry with two sides: rent is debited, cash is credited.",
    page: <><p className="sx-page-title">Journal, 30 April</p><Entry dr="Rent" cr="Cash" amount={6000} being="Being rent paid for April" hot /></> },
  { name: "Ledger", why: "Now each side goes to its own page. The rent account gets ₹6,000 on the left, the cash account on the right.",
    page: <><Sides caption="Rent Account" heads={["Dr", "Cr"]} parts={[{ left: [["To Cash", 6000, true]], right: [["By Balance c/d", 6000]], total: [6000, 6000] }]} />
      <Sides caption="Cash Account" heads={["Dr", "Cr"]} parts={[{ left: [["To Capital", 50000], ["To Sales", 45000]], right: [["By Purchases", 30000], ["By Rent", 6000, true], ["By Balance c/d", 59000]], total: [95000, 95000] }]} /></> },
  { name: "Trial balance", why: "All the balances on one page. If every entry had two equal sides, the two totals agree.",
    page: <List caption="Trial Balance, 30 April" rows={[["Capital", 0, 50000], ["Purchases", 30000, 0], ["Sales", 0, 45000], ["Rent", 6000, 0, true], ["Cash", 59000, 0]]} total={95000} /> },
  { name: "Profit", why: "Rent is an expense, so it stops here. Without it, the profit would be ₹15,000. With it, ₹9,000.",
    page: <Sides caption="Trading and Profit & Loss Account" heads={["Dr", "Cr"]} parts={[
      { left: [["To Purchases", 30000], ["To Gross Profit c/d", 15000]], right: [["By Sales", 45000]], total: [45000, 45000] },
      { left: [["To Rent", 6000, true], ["To Net Profit", 9000]], right: [["By Gross Profit b/d", 15000]], total: [15000, 15000] }]} /> },
  { name: "Balance sheet", why: "You cannot see the rent any more, but it is here twice: ₹6,000 less in the profit, and ₹6,000 less in the cash. So both sides still agree.",
    page: <Sides caption="Balance Sheet, 30 April" heads={["Liabilities", "Assets"]} parts={[{ left: [["Capital", 50000], ["Add: Net Profit", 9000, true]], right: [["Cash", 59000, true]], total: [59000, 59000] }]} /> },
];

export function TrailLab() {
  const [n, setN] = useState(0);
  const { page, why } = TRAIL[n], last = n === TRAIL.length - 1;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph"><div className="sx-page is-tall" key={n}>{page}</div></div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">Meera pays ₹6,000 rent for her bookshop. Follow the marked figure.</p>
        <ol className="sx-route">
          {TRAIL.map((x, k) => <li key={x.name} className={k <= n ? "is-past" : ""}><button type="button" aria-current={k === n ? "step" : undefined} onClick={() => setN(k)}><i aria-hidden="true">{k + 1}</i>{x.name}</button></li>)}
        </ol>
        <p className="sx-note is-big" aria-live="polite">{why}</p>
        <div className="sx-buttons is-small">
          {n > 0 && <button type="button" className="sx-shuffle" onClick={() => setN(n - 1)}><ArrowLeft aria-hidden="true" />Back</button>}
          <button type="button" className="sx-shuffle" onClick={() => setN(last ? 0 : n + 1)}>{last ? "Start again" : `On to: ${TRAIL[n + 1].name.toLowerCase()}`}<ArrowRight aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}

// ─── Which one is debited? ───────────────────────────────────────────────────

// dr, cr: the account, its kind, why by the golden rule, and the same thing by the modern rule
const CASES = [
  { story: "Asha starts her business with ₹50,000 in cash.", amount: 50000, being: "Being business started with cash", dr: ["Cash", "Real", "cash comes in", "an asset goes up"], cr: ["Capital", "Personal", "Asha is the giver", "capital goes up"] },
  { story: "She buys a table for the office and pays ₹8,000 in cash.", amount: 8000, being: "Being furniture bought for cash", dr: ["Furniture", "Real", "furniture comes in", "an asset goes up"], cr: ["Cash", "Real", "cash goes out", "an asset goes down"] },
  { story: "She pays ₹6,000 in cash for this month’s rent.", amount: 6000, being: "Being rent paid", dr: ["Rent", "Nominal", "rent is an expense", "an expense goes up"], cr: ["Cash", "Real", "cash goes out", "an asset goes down"] },
  { story: "She sells goods to Ravi for ₹12,000. He will pay later.", amount: 12000, being: "Being goods sold to Ravi on credit", dr: ["Ravi", "Personal", "Ravi is the receiver", "an asset (a debtor) goes up"], cr: ["Sales", "Nominal", "a sale is income", "income goes up"] },
  { story: "Ravi comes back and pays his ₹12,000 in cash.", amount: 12000, being: "Being cash received from Ravi", dr: ["Cash", "Real", "cash comes in", "an asset goes up"], cr: ["Ravi", "Personal", "Ravi is the giver", "an asset (a debtor) goes down"] },
  { story: "She earns ₹1,500 commission, received in cash.", amount: 1500, being: "Being commission received", dr: ["Cash", "Real", "cash comes in", "an asset goes up"], cr: ["Commission Received", "Nominal", "commission is income", "income goes up"] },
  { story: "She owes Suresh ₹9,000, and pays him by cheque.", amount: 9000, being: "Being Suresh paid by cheque", dr: ["Suresh", "Personal", "Suresh is the receiver", "a liability goes down"], cr: ["Bank", "Personal", "the bank is the giver", "an asset goes down"] },
  { story: "She takes ₹2,000 from the cash box for her own shopping.", amount: 2000, being: "Being cash taken for personal use", dr: ["Drawings", "Personal", "Asha is the receiver", "capital goes down"], cr: ["Cash", "Real", "cash goes out", "an asset goes down"] },
];

export function RulesLab() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState("");
  const [won, setWon] = useState([]);
  const { story, amount, being, dr, cr } = CASES[n], ok = pick === dr[0], picks = n % 3 === 1 ? [dr, cr] : [cr, dr];
  const choose = (x) => { setPick(x); if (x === dr[0] && !won.includes(n)) setWon([...won, n]); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-page">
          <p className="sx-page-title">Journal</p>
          <p className="sx-story">{story}</p>
          {ok ? <Entry key={n} dr={dr[0]} cr={cr[0]} amount={amount} being={being} /> : <div className="sx-entry is-blank" aria-hidden="true"><p><span>?</span><i>Dr</i><b>{num(amount)}</b><b /></p><p><span>To ?</span><i /><b /><b>{num(amount)}</b></p></div>}
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{CASES.map((x, k) => <i key={x.story} className={won.includes(k) ? "is-on" : ""} />)}</div>
        <p className="sx-equation is-rule">Which account is debited?</p>
        <div className="sx-places is-cells" role="group" aria-label="Pick the account to debit">
          {picks.map(([name, kind]) => <button key={name} type="button" aria-pressed={name === pick} className={name !== pick ? "" : ok ? "is-on" : "is-no"} onClick={() => choose(name)}>{name}<small>{kind} account</small></button>)}
        </div>
        <div aria-live="polite">
          {ok ? <ul className="sx-reasons">{[["Debit", dr], ["Credit", cr]].map(([side, x]) => <li key={side} className={`is-${side.toLowerCase()}`}><b>{side} {x[0]}</b><span>Golden rule: {x[2]}.</span><span>Modern rule: {x[3]}.</span></li>)}</ul>
            : <p className="sx-note is-big">{pick ? <>Not this one. {cr[0]} is a {cr[1].toLowerCase()} account, and here {cr[2]}. That is the credit side.</> : "Personal: debit the receiver. Real: debit what comes in. Nominal: debit expenses and losses."}</p>}
        </div>
        <button type="button" className="sx-shuffle" onClick={() => { setN((n + 1) % CASES.length); setPick(""); }}>Next one<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}

// ─── The trial balance that will not tally ───────────────────────────────────

// rows: name, side it is written on, figure as written. fix: the row with the mistake, and what it should be
const MYSTERIES = [
  { rows: [["Cash", "dr", 18000], ["Capital", "cr", 30000], ["Purchases", "dr", 36000], ["Sales", "cr", 32500], ["Wages", "dr", 7000], ["Drawings", "cr", 4000], ["Creditors", "cr", 2500]], fix: [5, "dr", 4000],
    clue: "Halve the difference: ₹8,000 ÷ 2 = ₹4,000. Is there a ₹4,000 on the wrong side?", found: "Drawings are always a debit. On the wrong side, a figure makes the difference twice its own size. That is why we halve it." },
  { rows: [["Cash", "dr", 12600], ["Capital", "cr", 40000], ["Purchases", "dr", 28000], ["Furniture", "dr", 15000], ["Sales", "cr", 27500], ["Electricity", "dr", 4740], ["Debtors", "dr", 9930], ["Commission received", "cr", 2500]], fix: [5, "dr", 4470],
    clue: "₹270 divides exactly by 9. That often means two digits changed places. The debit side is ₹270 too big, so look for a debit whose digits could be swapped to make it ₹270 smaller.", found: "The bill was ₹4,470, copied as ₹4,740. Swap two digits side by side and the difference always divides by 9." },
  { rows: [["Cash", "dr", 9500], ["Capital", "cr", 22000], ["Purchases", "dr", 24000], ["Rent", "dr", 6000], ["Sales", "cr", 17000], ["Discount allowed", "dr", 5000], ["Interest received", "cr", 1000]], fix: [5, "dr", 500],
    clue: "₹4,500 ÷ 9 = ₹500. An extra zero does this: 500 written as 5,000. Which debit could really be ₹500?", found: "One zero too many. Divide the difference by 9 and you get the real figure, ₹500." },
];
const totals = (rows) => ["dr", "cr"].map((side) => sum(rows.filter((r) => r[1] === side).map((r) => r[2])));

export function DetectiveLab() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState(null);
  const [clue, setClue] = useState(false);
  const { rows, fix, clue: hint, found } = MYSTERIES[n], ok = pick === fix[0];
  const shown = ok ? rows.map((r, k) => (k === fix[0] ? [r[0], fix[1], fix[2]] : r)) : rows, [dr, cr] = totals(shown), gap = Math.abs(dr - cr);
  const open = (k) => { setN(k); setPick(null); setClue(false); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className={`sx-page is-case${ok ? " is-solved" : ""}`} key={n}>
          <table className="sx-sides is-list">
            <caption>Trial Balance</caption>
            <thead><tr><th scope="col">Account</th><th scope="col">Dr ₹</th><th scope="col">Cr ₹</th></tr></thead>
            <tbody>
              {shown.map(([name, side, v], k) => {
                const [, oldSide, old] = rows[k], fixed = ok && k === fix[0];
                const cell = (s) => <>{fixed && oldSide === s && <s>{num(old)}</s>}{side === s && <span className={fixed ? "is-new" : ""}>{num(v)}</span>}</>;
                return <tr key={name} className={fixed ? "is-hot" : pick === k ? "is-wrong" : ""}><td><button type="button" disabled={ok} onClick={() => setPick(k)}>{name}</button></td><td>{cell("dr")}</td><td>{cell("cr")}</td></tr>;
              })}
              <tr className="is-total"><td>Total</td><td>{num(dr)}</td><td>{num(cr)}</td></tr>
            </tbody>
          </table>
          {ok && <span className="sx-stamp">Tallied</span>}
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="Pick a case">{MYSTERIES.map((_, k) => <button key={k} type="button" aria-pressed={k === n} className={k === n ? "is-on" : ""} onClick={() => open(k)}>Case {k + 1}</button>)}</div>
        <p className="sx-equation">{gap ? rs(gap) : "₹0"}<span className="sx-eq-soft">{gap ? `too much on the ${dr > cr ? "debit" : "credit"} side` : "difference"}</span></p>
        <p className="sx-note is-big" aria-live="polite">{ok ? <><b>Found it. </b>{found}</>
          : pick !== null ? <><b>{rows[pick][0]} is fine. </b>{clue ? "Read the clue again and try another line." : "Try another line, or ask for the clue."}</>
            : "One line is wrong. Tap the account you suspect."}</p>
        {clue && !ok && <p className="sx-note is-big"><b>The clue: </b>{hint}</p>}
        <div className="sx-buttons is-small">
          {!ok && !clue && <button type="button" className="sx-shuffle" onClick={() => setClue(true)}>Show me the clue</button>}
          {ok && <button type="button" className="sx-shuffle" onClick={() => open((n + 1) % MYSTERIES.length)}>Next case<ArrowRight aria-hidden="true" /></button>}
        </div>
      </div>
    </div>
  );
}

// ─── Adjustments and their two homes ─────────────────────────────────────────

// profit: what it does to the profit. one, two: where it goes
const ADJUST = [
  { id: "stock", name: "Closing stock", amount: 15000, profit: 15000, one: "Credit side of the trading account", two: "An asset in the balance sheet" },
  { id: "salary", name: "Salary still to pay", amount: 2000, profit: -2000, one: "Added to salaries", two: "A liability in the balance sheet" },
  { id: "prepaid", name: "Insurance paid ahead", amount: 1500, profit: 1500, one: "Taken away from insurance", two: "An asset in the balance sheet" },
  { id: "wear", name: "Depreciation, 10%", amount: 4000, profit: -4000, one: "An expense in the profit and loss account", two: "Taken away from furniture" },
  { id: "bad", name: "Bad debts", amount: 1000, profit: -1000, one: "A loss in the profit and loss account", two: "Taken away from debtors" },
];

export function AdjustLab() {
  const [on, setOn] = useState([]);
  const [last, setLast] = useState(null);
  const [forget, setForget] = useState(false);
  const it = ADJUST.find((a) => a.id === last && on.includes(a.id));
  const has = (id) => on.includes(id), of = (id) => (has(id) ? ADJUST.find((a) => a.id === id).amount : 0);
  // The second home, unless we are forgetting it for the one tapped last
  const second = (id) => (forget && id === it?.id ? 0 : of(id)), hot = (id) => it?.id === id, hot2 = (id) => hot(id) && !forget;
  const gross = 200000 - 120000 + of("stock"), net = gross - 22000 - of("salary") - 10000 - 6000 + of("prepaid") - of("wear") - of("bad");
  const owed = 40000 + net + 10000 + second("salary"), own = 40000 - second("wear") + 30000 - second("bad") + 22000 + second("stock") + second("prepaid");
  const tap = (id) => { setOn(has(id) ? on.filter((x) => x !== id) : [...on, id]); setLast(id); setForget(false); };
  const some = (id, row) => (row[1] ? [row] : []);
  return (
    <div className="sx-lab-box is-wide">
      <div className="sx-lab-graph">
        <div className="sx-page">
          <Sides caption="Trading and Profit & Loss Account" heads={["Dr", "Cr"]} parts={[
            { left: [["To Purchases", 120000], ["To Gross Profit c/d", gross]], right: [["By Sales", 200000], ...some("stock", ["By Closing Stock", of("stock"), hot("stock")])], total: [120000 + gross, 200000 + of("stock")] },
            { left: [["To Salaries", 22000 + of("salary"), hot("salary")], ["To Rent", 10000], ["To Insurance", 6000 - of("prepaid"), hot("prepaid")], ...some("wear", ["To Depreciation", of("wear"), hot("wear")]), ...some("bad", ["To Bad Debts", of("bad"), hot("bad")]), ["To Net Profit", net]], right: [["By Gross Profit b/d", gross]], total: [gross, gross] }]} />
          <Sides caption="Balance Sheet" heads={["Liabilities", "Assets"]} parts={[
            { left: [["Capital", 40000], ["Add: Net Profit", net], ["Creditors", 10000], ...some("salary", ["Outstanding Salary", second("salary"), hot2("salary")])], right: [["Furniture", 40000 - second("wear"), hot2("wear")], ["Debtors", 30000 - second("bad"), hot2("bad")], ["Cash", 22000], ...some("stock", ["Closing Stock", second("stock"), hot2("stock")]), ...some("prepaid", ["Prepaid Insurance", second("prepaid"), hot2("prepaid")])], total: [owed, own] }]} />
        </div>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation">{rs(net)}<span className="sx-eq-soft">net profit</span></p>
        <div className="sx-events" role="group" aria-label="Pick the adjustments">
          {ADJUST.map((a) => <button key={a.id} type="button" aria-pressed={has(a.id)} className={has(a.id) ? "is-on" : ""} onClick={() => tap(a.id)}><span>{a.name}</span><b>{rs(a.amount)}</b></button>)}
        </div>
        {it ? <ol className="sx-homes" key={it.id}><li>{it.one}</li><li className={forget ? "is-lost" : ""}>{it.two}</li></ol> : <p className="sx-note is-big">The trial balance is done. Now add an adjustment, and see the two places light up.</p>}
        {it && <button type="button" className="sx-shuffle" aria-pressed={forget} onClick={() => setForget(!forget)}>{forget ? "Put the second one back" : "Forget the second place"}</button>}
        <p className={`sx-tally${owed === own ? "" : " is-off"}`} aria-live="polite">{owed === own ? <><Check aria-hidden="true" />The balance sheet agrees: {rs(owed)}</> : <>The balance sheet is out by {rs(Math.abs(owed - own))}, exactly the figure we forgot.</>}</p>
      </div>
    </div>
  );
}

// ─── A new partner ───────────────────────────────────────────────────────────

const divisor = (a, b) => (b ? divisor(b, a % b) : a);
// Shares are counted in 3600ths, so that every one of them is a whole number
const WHOLE = 3600, GOODWILL = 120000;
const ratio = (list) => { const d = list.reduce(divisor); return list.map((v) => v / d).join(" : "); };
const part = (v) => { const d = divisor(v, WHOLE); return v ? `${v / d}/${WHOLE / d}` : "0"; };
const OLD = [[3, 2], [2, 1], [1, 1]];
const NEW = [[5, "1/5"], [4, "1/4"], [10, "1/10"]];
const FROM = [["ratio", "Both, in the old ratio"], ["equal", "Both, equally"], ["one", "Only Asha"]];
function admit([p, q], share, from) {
  const a = (WHOLE * p) / (p + q), b = WHOLE - a, c = WHOLE / share;
  const giveA = from === "one" ? c : from === "equal" ? c / 2 : (c * p) / (p + q), giveB = c - giveA;
  return { a, b, c, giveA, giveB, newA: a - giveA, newB: b - giveB, premium: GOODWILL / share };
}

export function PartnerLab() {
  const [old, setOld] = useState(0);
  const [share, setShare] = useState(0);
  const [from, setFrom] = useState("ratio");
  const s = admit(OLD[old], NEW[share][0], from), paidA = (s.premium * s.giveA) / s.c, paidB = s.premium - paidA;
  const arc = (r, start, size, cls) => <circle r={r} cx="170" cy="170" pathLength={WHOLE} className={cls} style={{ strokeDasharray: `${size - 20} ${WHOLE}`, strokeDashoffset: -(start + 10) }} />;
  const spot = (middle, r) => { const a = (middle / WHOLE) * Math.PI * 2 - Math.PI / 2; return [170 + Math.cos(a) * r, 170 + Math.sin(a) * r]; };
  const names = [["Asha", s.newA, s.newA / 2], ["Chitra", s.c, s.newA + s.c / 2], ["Bilal", s.newB, s.newA + s.c + s.newB / 2]];
  const pick = (list, value, set, name) => <div className="sx-chips-pick" role="group" aria-label={name}>{list.map(([id, label]) => <button key={id} type="button" aria-pressed={id === value} className={id === value ? "is-on" : ""} onClick={() => set(id)}>{label}</button>)}</div>;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <svg viewBox="0 0 340 340" className="sx-cake" role="img" aria-label={`Asha ${part(s.newA)}, Bilal ${part(s.newB)}, Chitra ${part(s.c)}`}>
          <g transform="rotate(-90 170 170)">{arc(156, 0, s.a, "is-a is-old")}{arc(156, s.a, s.b, "is-b is-old")}{arc(104, 0, s.newA, "is-a")}{arc(104, s.newA, s.c, "is-c")}{arc(104, s.newA + s.c, s.newB, "is-b")}</g>
          {names.map(([name, v, mid]) => { const [x, y] = spot(mid, 104); return <g key={name} className="sx-cake-name" style={{ transform: `translate(${x}px, ${y}px)` }}><text y="-3">{name}</text><text y="15">{part(v)}</text></g>; })}
          <text x="170" y="166" className="sx-cake-mid">{ratio([s.newA, s.newB, s.c])}</text><text x="170" y="185" className="sx-cake-cap">new ratio</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-row"><span>Old ratio</span>{pick(OLD.map((o, n) => [n, `Asha ${o[0]} : Bilal ${o[1]}`]), old, setOld, "Old ratio")}</div>
        <div className="sx-row"><span>Chitra gets</span>{pick(NEW.map((x, n) => [n, x[1]]), share, setShare, "Chitra’s share")}</div>
        <div className="sx-row"><span>Taken from</span>{pick(FROM, from, setFrom, "Who gives it up")}</div>
        <table className="sx-count is-partners">
          <thead><tr><th scope="col">Partner</th><th scope="col">Old</th><th scope="col">Gives up</th><th scope="col">New</th></tr></thead>
          <tbody>
            <tr><th scope="row"><i className="is-a" aria-hidden="true" />Asha</th><td>{part(s.a)}</td><td>{part(s.giveA)}</td><td>{part(s.newA)}</td></tr>
            <tr><th scope="row"><i className="is-b" aria-hidden="true" />Bilal</th><td>{part(s.b)}</td><td>{part(s.giveB)}</td><td>{part(s.newB)}</td></tr>
          </tbody>
        </table>
        <p className="sx-note is-big" aria-live="polite">The firm’s goodwill is {rs(GOODWILL)}, so Chitra brings {rs(s.premium)} for her share. {s.giveB
          ? <><b>Sacrificing ratio {ratio([s.giveA, s.giveB])}: </b>Asha gets {rs(paidA)} and Bilal gets {rs(paidB)}.</>
          : <><b>Only Asha gives something up, </b>so all of it goes to her.</>}</p>
      </div>
    </div>
  );
}
