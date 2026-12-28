// The moving parts of the Social Science page: a turning globe with India lit up, then one thing to
// play with for each part of the subject. History: India's past on a map. Geography: pin the place.
// Civics: win a majority in the Lok Sabha. Economics: follow a shirt from the field to the shop.
import { useEffect, useState } from "react";
import { MapPin, Pause, Play } from "lucide-react";
import { useCanvas } from "./stemLab";
import { INDIA, LAND, RIVERS } from "./mapData";

// ─── The globe ───────────────────────────────────────────────────────────────

const RAD = Math.PI / 180;
const BENGALURU = [77.59, 12.97];
// Places from the history and politics chapters, with the year they are remembered for
const REMEMBERED = [["Paris, 1789", 2.35, 48.86], ["Petrograd, 1917", 30.3, 59.94], ["Bandung, 1955", 107.6, -6.9], ["Pretoria, 1994", 28.19, -25.75], ["San Francisco, 1945", -122.42, 37.77]];
const SKY = Array.from({ length: 70 }, (_, n) => [((n * 73) % 101) / 101, ((n * 37 + 11) % 97) / 97, 0.5 + ((n * 17) % 10) / 12, n]);
const unit = ([lon, lat]) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
const LAND_AT = LAND.map(unit), INDIA_AT = INDIA.slice(0, 3).map((ring) => ring.filter((_, n) => n % 2 === 0).map(unit));
// The way from Bengaluru to each place, lifted off the ground in the middle
const HOME = unit(BENGALURU);
const ROUTES = REMEMBERED.map(([name, lon, lat]) => {
  const end = unit([lon, lat]), angle = Math.acos(HOME.reduce((sum, v, k) => sum + v * end[k], 0));
  const path = Array.from({ length: 41 }, (_, n) => {
    const u = n / 40, a = Math.sin((1 - u) * angle) / Math.sin(angle), b = Math.sin(u * angle) / Math.sin(angle), lift = 1 + Math.sin(u * Math.PI) * angle * 0.17;
    return HOME.map((v, k) => (v * a + end[k] * b) * lift);
  });
  return { name, path };
});

function drawGlobe(ctx, w, h, t, pointer) {
  const R = Math.min(w / 2.75, h / 2.6), cx = w / 2, cy = h * 0.5;
  for (const [x, y, s, n] of SKY) { ctx.fillStyle = `rgba(255, 236, 200, ${0.15 + 0.3 * Math.abs(Math.sin(t * 0.6 + n))})`; ctx.fillRect(x * w, y * h, s * 1.6, s * 1.6); }
  const lon = (96 - t * 7 + pointer.x * 22) * RAD, lat = (17 + pointer.y * 12) * RAD;
  const cl = Math.cos(lon), sl = Math.sin(lon), ca = Math.cos(lat), sa = Math.sin(lat);
  // → right, up, towards us
  const turn = ([x, y, z]) => { const e = -x * sl + y * cl, f = x * cl + y * sl; return [e, z * ca - f * sa, f * ca + z * sa]; };
  const put = ([x, y]) => [cx + x * R, cy - y * R];

  const air = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.28);
  air.addColorStop(0, "rgba(94, 234, 212, 0.34)"); air.addColorStop(1, "rgba(94, 234, 212, 0)");
  ctx.fillStyle = air; ctx.beginPath(); ctx.arc(cx, cy, R * 1.28, 0, 7); ctx.fill();
  const sea = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R);
  sea.addColorStop(0, "#14625f"); sea.addColorStop(0.6, "#0b3a42"); sea.addColorStop(1, "#04161d");
  ctx.fillStyle = sea; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();

  // The compass ring
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.03);
  ctx.strokeStyle = "rgba(240, 201, 135, 0.5)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.17, 0, 7);
  for (let n = 0; n < 72; n++) { const a = n * 5 * RAD, long = n % 6 === 0 ? 0.05 : 0.022; ctx.moveTo(Math.cos(a) * R * 1.17, Math.sin(a) * R * 1.17); ctx.lineTo(Math.cos(a) * R * (1.17 + long), Math.sin(a) * R * (1.17 + long)); }
  ctx.stroke(); ctx.restore();

  // Lines of latitude and longitude
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"; ctx.beginPath();
  const line = (points) => { let pen = false; for (const p of points) { const q = turn(unit(p)); if (q[2] < 0) { pen = false; continue; } ctx[pen ? "lineTo" : "moveTo"](...put(q)); pen = true; } };
  for (let a = -60; a <= 60; a += 30) line(Array.from({ length: 73 }, (_, n) => [n * 5, a]));
  for (let a = 0; a < 360; a += 30) line(Array.from({ length: 33 }, (_, n) => [a, -80 + n * 5]));
  ctx.stroke();

  for (const p of LAND_AT) {
    const q = turn(p);
    if (q[2] < 0.02) continue;
    const [x, y] = put(q);
    ctx.fillStyle = `rgba(240, 201, 135, ${0.25 + q[2] * 0.6})`;
    ctx.beginPath(); ctx.arc(x, y, R * 0.0085 * (0.5 + q[2] * 0.6), 0, 7); ctx.fill();
  }
  // India, lit up
  const front = turn(HOME)[2];
  if (front > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, front * 2.4);
    ctx.shadowColor = "#fb923c"; ctx.shadowBlur = 24; ctx.fillStyle = "#f59e0b"; ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 1.2;
    for (const ring of INDIA_AT) { ctx.beginPath(); ring.forEach((p, n) => ctx[n ? "lineTo" : "moveTo"](...put(turn(p)))); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // Routes, and a light running along each
  const label = (text, x, y, alpha) => {
    ctx.font = '700 13px "Plus Jakarta Sans Variable", sans-serif';
    const wide = ctx.measureText(text).width + 18, left = Math.min(w - wide - 4, Math.max(4, x + 10));
    ctx.globalAlpha = alpha; ctx.fillStyle = "rgba(20, 12, 4, 0.86)"; ctx.beginPath(); ctx.roundRect(left, y - 25, wide, 24, 8); ctx.fill();
    ctx.fillStyle = "#ffe3ad"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(text, left + 9, y - 12.5); ctx.globalAlpha = 1;
  };
  const dot = (p, size, ink) => { const [x, y] = put(p); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x, y, size, 0, 7); ctx.fill(); return [x, y]; };
  const shows = (q) => q[2] > 0 || Math.hypot(q[0], q[1]) > 1; // not behind the globe
  ROUTES.forEach(({ name, path }, r) => {
    const at = path.map(turn);
    ctx.strokeStyle = "rgba(94, 234, 212, 0.75)"; ctx.lineWidth = 1.6; ctx.beginPath();
    let pen = false;
    for (const q of at) { if (!shows(q)) { pen = false; continue; } ctx[pen ? "lineTo" : "moveTo"](...put(q)); pen = true; }
    ctx.stroke();
    const run = at[Math.floor(((t * 0.22 + r * 0.2) % 1) * 40)];
    if (shows(run)) dot(run, 3, "#ffffff");
    const end = at[40];
    if (end[2] > 0.12) { const [x, y] = dot(end, 4.5, "#5eead4"); label(name, x, y, Math.min(1, (end[2] - 0.12) * 5)); }
  });
  if (front > 0.05) {
    const [x, y] = dot(turn(HOME), 4.5, "#ffffff"), pulse = (t * 0.7) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${1 - pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5 + pulse * 20, 0, 7); ctx.stroke();
    label("Bengaluru", x, y, Math.min(1, front * 2));
  }
}
export function GlobeCanvas({ className }) {
  return <canvas ref={useCanvas(drawGlobe)} className={className} aria-hidden="true" />;
}

// ─── The map of India ────────────────────────────────────────────────────────

const K = 12, WIDE = Math.cos(22 * RAD) * K;
const mx = (lon) => (lon - 66.8) * WIDE, my = (lat) => (37.9 - lat) * K;
const trace = (points) => points.map(([lon, lat], n) => `${n ? "L" : "M"}${mx(lon).toFixed(1)} ${my(lat).toFixed(1)}`).join("");
const INDIA_PATH = INDIA.map((ring) => `${trace(ring)}Z`).join("");
const RIVER_PATHS = Object.entries(RIVERS).map(([name, lines]) => [name, lines.map(trace).join("")]);
const LAKSHADWEEP = [[72.2, 11.6], [72.64, 10.57], [73.04, 8.28], [73.65, 10.08]];

function IndiaMap({ rivers = true, guides, children, ...rest }) {
  return (
    <svg viewBox="0 0 346 386" className="sx-india" {...rest}>
      <path d={INDIA_PATH} className="sx-india-glow" /><path d={INDIA_PATH} className="sx-india-land" />
      {LAKSHADWEEP.map(([lon, lat]) => <circle key={lat} cx={mx(lon)} cy={my(lat)} r="1.6" className="sx-india-isle" />)}
      {rivers && RIVER_PATHS.map(([name, d]) => <path key={name} d={d} className="sx-india-river" />)}
      {guides && (
        <g className="sx-india-guide">
          <path d={`M4 ${my(23.5)}H342`} /><text x="8" y={my(23.5) - 5}>Tropic of Cancer</text>
          <path d={`M${mx(82.5)} 90V360`} /><text x={mx(82.5) + 6} y="356">82½° E sets our clocks</text>
        </g>
      )}
      {children}
    </svg>
  );
}

// ─── History: a walk through time ────────────────────────────────────────────

const EVENTS = [
  { year: "c. 2500 BCE", place: "Dholavira", at: [70.21, 23.89], title: "A city that saved rain", text: "In the Rann of Kachchh, Harappans built a walled city with great stone reservoirs. They planned for water more than 4,000 years ago." },
  { year: "c. 260 BCE", place: "Dhauli, Kalinga", at: [85.84, 20.19], title: "The war that changed a king", text: "Ashoka won Kalinga, saw what it cost, and turned to peace. He had his words cut into rock, and you can still read them at Dhauli." },
  { year: "c. 1010", place: "Thanjavur", at: [79.13, 10.78], title: "The Chola temple", text: "Rajaraja Chola completes the great Brihadisvara temple. Its granite tower rises about 60 metres." },
  { year: "1336", place: "Hampi", at: [76.46, 15.34], title: "Vijayanagara begins", text: "A new empire rises on the Tungabhadra. Travellers later called its capital one of the great cities of the world." },
  { year: "1526", place: "Panipat", at: [76.97, 29.39], title: "The Mughals arrive", text: "Babur defeats Ibrahim Lodi in the first battle of Panipat, and Mughal rule begins in north India." },
  { year: "1537", place: "Bengaluru", at: BENGALURU, title: "A town is planned", text: "Kempe Gowda, a chief under Vijayanagara, builds a mud fort and market streets. The city your child lives in begins here." },
  { year: "1674", place: "Raigad", at: [73.44, 18.23], title: "Shivaji is crowned", text: "At his hill fort of Raigad, Shivaji is crowned Chhatrapati of an independent Maratha kingdom." },
  { year: "1757", place: "Plassey", at: [88.25, 23.8], title: "A company takes power", text: "The East India Company wins the battle of Plassey in Bengal. Traders begin to turn into rulers." },
  { year: "1799", place: "Srirangapatna", at: [76.69, 12.42], title: "The fall of Tipu Sultan", text: "Tipu Sultan of Mysore dies defending his island fort on the Kaveri, about 120 km from Bengaluru." },
  { year: "1857", place: "Meerut", at: [77.71, 28.98], title: "The great revolt", text: "Soldiers rise at Meerut and march to Delhi. The revolt spreads, and the next year the Crown takes over from the Company." },
  { year: "1919", place: "Amritsar", at: [74.88, 31.62], title: "Jallianwala Bagh", text: "On 13 April, troops fire on a peaceful crowd in a walled garden. The country never sees British rule the same way again." },
  { year: "1930", place: "Dandi", at: [72.8, 20.89], title: "A handful of salt", text: "Gandhi walks about 385 km from Sabarmati to the sea and picks up salt, breaking an unfair law in front of the world." },
  { year: "1947", place: "Delhi", at: [77.21, 28.61], title: "Independence", text: "At midnight on 15 August, India is free. The same days bring Partition, and millions of people leave their homes." },
  { year: "1950", place: "Delhi", at: [77.21, 28.61], title: "We, the people", text: "The Constitution comes into force on 26 January. India becomes a republic, and every adult citizen has a vote." },
];

export function TimeLab() {
  const [n, setN] = useState(5);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => (n < EVENTS.length - 1 ? setN(n + 1) : setPlaying(false)), 3200);
    return () => clearTimeout(timer);
  }, [playing, n]);
  const now = EVENTS[n];
  const go = (to) => { setPlaying(false); setN(to); };
  const x = mx(now.at[0]), y = my(now.at[1]), left = x > 200;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <IndiaMap aria-hidden="true">
          <path d={trace(EVENTS.slice(0, n + 1).map((e) => e.at))} className="sx-trail" />
          {EVENTS.map((e, k) => <circle key={e.year} cx={mx(e.at[0])} cy={my(e.at[1])} r={k < n ? 4 : 3} className={`sx-stop-dot${k < n ? " is-past" : ""}`} onClick={() => go(k)} />)}
          <g className="sx-here" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <circle r="16" className="sx-here-ring" /><circle r="7" className="sx-here-dot" />
            <text x={left ? -14 : 14} y="5" textAnchor={left ? "end" : "start"}>{now.place}</text>
          </g>
        </IndiaMap>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-event" key={n} aria-live={playing ? "off" : "polite"}>
          <p className="sx-event-year">{now.year}</p>
          <p className="sx-event-title">{now.title}</p>
          <p className="sx-note is-big">{now.text}</p>
        </div>
        <div className="sx-slider">
          <label htmlFor="sx-years">Walk through time<b>{n + 1} of {EVENTS.length}</b></label>
          <input id="sx-years" type="range" min="0" max={EVENTS.length - 1} step="1" value={n} aria-valuetext={`${now.year}, ${now.place}: ${now.title}`} style={{ "--at": `${(n / (EVENTS.length - 1)) * 100}%` }} onChange={(e) => go(Number(e.target.value))} />
        </div>
        <button type="button" className="sx-shuffle" onClick={() => { if (!playing && n === EVENTS.length - 1) setN(0); setPlaying(!playing); }}>
          {playing ? <><Pause aria-hidden="true" />Stop here</> : <><Play aria-hidden="true" />Play all 4,500 years</>}
        </button>
      </div>
    </div>
  );
}

// ─── Geography: pin the place ────────────────────────────────────────────────

const PLACES = [
  { name: "Bengaluru", at: BENGALURU, hint: "On the Deccan plateau, close to the southern tip of Karnataka.", fact: "At about 900 metres above the sea, it stays cooler than cities on the coast nearby." },
  { name: "Mumbai", at: [72.85, 19.02], hint: "On the west coast, south of the Tropic of Cancer.", fact: "Its natural harbour made it one of India's great port cities." },
  { name: "Kolkata", at: [88.36, 22.57], hint: "On the Hooghly, near the Bay of Bengal.", fact: "It sits on a branch of the Ganga, just south of the Tropic of Cancer." },
  { name: "Guwahati", at: [91.74, 26.14], hint: "In the north-east, on the bank of the Brahmaputra.", fact: "The Brahmaputra starts in Tibet and enters India in Arunachal Pradesh." },
  { name: "Bhakra Dam", at: [76.43, 31.41], hint: "On the Sutlej, where the Himalayan foothills meet the plains.", fact: "It gives water to the fields of Punjab, Haryana and Rajasthan." },
  { name: "Hirakud Dam", at: [83.87, 21.53], hint: "On the Mahanadi, in Odisha.", fact: "It is one of the longest dams in the world." },
  { name: "the mouth of the Kaveri", at: [79.85, 11.14], hint: "Follow Karnataka's best-known river east to the sea.", fact: "The delta here is called the rice bowl of Tamil Nadu." },
  { name: "Kandla Port", at: [70.22, 23.03], hint: "In the Gulf of Kachchh, Gujarat.", fact: "It was built after Partition, when Karachi's port went to Pakistan. Its name today is Deendayal Port." },
];
const apart = (a, b) => {
  const s = Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(s)));
};
const marksFor = (km) => (km <= 80 ? 3 : km <= 180 ? 2 : km <= 350 ? 1 : 0);

export function MapLab() {
  const [n, setN] = useState(0);
  const [pin, setPin] = useState(null);
  const [score, setScore] = useState([]); // marks for each place already answered
  const [shown, setShown] = useState(false);
  const place = PLACES[n], end = score.length === PLACES.length && !pin && !shown;
  const answered = pin || shown;
  const km = pin ? apart(pin, place.at) : 0;
  const drop = (event) => {
    if (answered || end) return;
    const svg = event.currentTarget, p = svg.createSVGPoint();
    p.x = event.clientX; p.y = event.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const at = [q.x / WIDE + 66.8, 37.9 - q.y / K];
    setPin(at); setScore([...score, marksFor(apart(at, place.at))]);
  };
  const next = () => { setPin(null); setShown(false); if (n < PLACES.length - 1) setN(n + 1); };
  const total = score.reduce((sum, v) => sum + v, 0);
  const says = shown ? "Here it is." : km <= 80 ? "Full marks!" : km <= 180 ? "Very close." : km <= 350 ? "The right part of the country." : "Not this time.";
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <IndiaMap guides onClick={drop} className={`sx-india${answered || end ? "" : " is-open"}`} role="img" aria-label="Outline map of India with its rivers">
          {answered && (
            <g>
              {pin && <><path d={trace([pin, place.at])} className="sx-miss" /><circle cx={mx(pin[0])} cy={my(pin[1])} r="6" className="sx-guess" /></>}
              <g className="sx-truth" style={{ transform: `translate(${mx(place.at[0])}px, ${my(place.at[1])}px)` }}><circle r="15" className="sx-here-ring" /><circle r="6" /></g>
            </g>
          )}
        </IndiaMap>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{PLACES.map((p, k) => <i key={p.name} className={k < score.length ? "is-on" : ""} />)}</div>
        {end ? (
          <>
            <p className="sx-event-year">{total} / {PLACES.length * 3}</p>
            <p className="sx-note is-big">{total >= 18 ? "Ready for the map question." : total >= 10 ? "A good start. One more round and it will stick." : "Now you know where they are. Try once more and see the change."}</p>
            <button type="button" className="sx-shuffle" onClick={() => { setN(0); setScore([]); }}>Play again</button>
          </>
        ) : (
          <>
            <p className="sx-equation is-rule">{answered ? `${place.name[0].toUpperCase()}${place.name.slice(1)}` : `Tap the map: where is ${place.name}?`}</p>
            <p className="sx-note is-big" aria-live="polite">{answered ? <><b>{says}{pin && km > 0 ? ` You were ${km} km away.` : ""}</b> {place.fact}</> : <><b>Clue: </b>{place.hint}</>}</p>
            <div className="sx-buttons is-small">
              {answered ? <button type="button" className="sx-shuffle" onClick={next}>{n < PLACES.length - 1 ? "Next place" : "See my score"}</button>
                : <button type="button" className="sx-shuffle" onClick={() => { setShown(true); setScore([...score, 0]); }}><MapPin aria-hidden="true" />Show me</button>}
            </div>
            <p className="sx-note">Three marks within 80 km, two within 180 km, one within 350 km. Score so far: {total}.</p>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Civics: win a majority ──────────────────────────────────────────────────

const SEATS = 543, NEED = 272;
const PARTIES = [
  { name: "Banyan Party", seats: 214, ink: "#34d399" }, { name: "Kite Party", seats: 157, ink: "#f472b6" }, { name: "River Party", seats: 88, ink: "#38bdf8" },
  { name: "Lamp Party", seats: 52, ink: "#facc15" }, { name: "Mango Party", seats: 32, ink: "#fb923c" },
];
// 543 seats in nine curved rows, counted from left to right
const HOUSE = (() => {
  const rows = Array.from({ length: 9 }, (_, n) => 78 + n * 14.5), sum = rows.reduce((a, b) => a + b, 0);
  let left = SEATS;
  return rows.flatMap((r, n) => {
    const count = n === rows.length - 1 ? left : Math.round((SEATS * r) / sum);
    left -= count;
    return Array.from({ length: count }, (_, k) => { const a = Math.PI * (1 - k / (count - 1)); return [210 + Math.cos(a) * r, 222 - Math.sin(a) * r, a]; });
  }).sort((p, q) => q[2] - p[2]);
})();

export function SeatsLab() {
  const [inside, setInside] = useState(["Banyan Party"]);
  const joined = PARTIES.filter((p) => inside.includes(p.name)), others = PARTIES.filter((p) => !inside.includes(p.name));
  const total = joined.reduce((sum, p) => sum + p.seats, 0), wins = total >= NEED;
  const owners = [...joined, ...others].flatMap((p) => Array(p.seats).fill(p));
  const flip = (name) => setInside(inside.includes(name) ? inside.filter((x) => x !== name) : [...inside, name]);
  let says;
  if (!joined.length) says = "Nobody has come forward yet. Tap a party to bring it in.";
  else if (!wins) says = `${NEED - total} more seats are needed. ${joined.length === 1 ? "No party has won enough alone, so it must find partners." : "Bring in one more partner."}`;
  else says = `That is a majority, and because ${joined.length} parties share power, it is a coalition government. If a big partner walks out, the government can fall. Tap one and see.`;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox="0 0 420 262" className={`sx-house${wins ? " is-won" : ""}`}>
          {HOUSE.map(([x, y], n) => <circle key={n} cx={x.toFixed(1)} cy={y.toFixed(1)} r="4.7" fill={owners[n].ink} className={n < total ? "" : "is-out"} />)}
          <path d="M210 8V150" className="sx-half" /><text x="210" y="216" className="sx-house-count">{total}</text><text x="210" y="250" className="sx-pun-cap">of {SEATS} seats. {NEED} needed.</text>
        </svg>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">{wins ? "You can form the government" : "Build a majority"}</p>
        <div className="sx-parties" role="group" aria-label="Parties in your government">
          {PARTIES.map((p) => <button key={p.name} type="button" aria-pressed={inside.includes(p.name)} className={inside.includes(p.name) ? "is-on" : ""} style={{ "--ink": p.ink }} onClick={() => flip(p.name)}><i aria-hidden="true" />{p.name}<b>{p.seats}</b></button>)}
        </div>
        <p className="sx-note is-big" aria-live="polite">{says}</p>
        <p className="sx-note">The parties are made up. The rule is real: the Lok Sabha has 543 elected seats, so more than half is 272.</p>
      </div>
    </div>
  );
}

// ─── Economics: follow the shirt ─────────────────────────────────────────────

const CHAIN = [
  { who: "Farmer", does: "grows cotton", sector: "Primary", price: 100 }, { who: "Mill", does: "weaves cloth", sector: "Secondary", price: 250 },
  { who: "Factory", does: "stitches the shirt", sector: "Secondary", price: 500 }, { who: "Shop", does: "sells it to you", sector: "Tertiary", price: 800 },
];
const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

export function ShirtLab() {
  const [mode, setMode] = useState("all");
  const [final, setFinal] = useState(800);
  const chain = CHAIN.map((c, n) => (n === 3 ? { ...c, price: final } : c));
  const added = chain.map((c, n) => c.price - (n ? chain[n - 1].price : 0));
  const every = chain.reduce((sum, c) => sum + c.price, 0), fresh = mode === "new";
  const tall = (v) => (v / 1200) * 220;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph" aria-hidden="true">
        <svg viewBox="0 0 420 330" className="sx-chain">
          <path d="M20 262H400" className="sx-axis" />
          {chain.map((c, n) => {
            const x = 32 + n * 96, before = c.price - added[n];
            return (
              <g key={c.who}>
                <rect x={x} y={262 - tall(before)} width="68" height={tall(before)} className={`sx-old${fresh ? " is-off" : ""}`} />
                <rect x={x} y={262 - tall(c.price)} width="68" height={tall(added[n])} rx="5" className={`sx-fresh is-${c.sector.toLowerCase()}`} />
                <text x={x + 34} y={262 - tall(c.price) - 10} className="sx-chain-price">{fresh ? `+${rupees(added[n])}` : rupees(c.price)}</text>
                <text x={x + 34} y="284" className="sx-chain-who">{c.who}</text><text x={x + 34} y="302" className="sx-chain-does">{c.does}</text>
                {n < 3 && <path d={`M${x + 74} 250h14m-5 -5l5 5l-5 5`} className="sx-chain-arrow" />}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-places is-cells" role="group" aria-label="How to count">
          {[["all", "Add every sale"], ["new", "Add only new value"]].map(([id, name]) => <button key={id} type="button" aria-pressed={id === mode} className={id === mode ? "is-on" : ""} onClick={() => setMode(id)}>{name}</button>)}
        </div>
        <p className="sx-equation" aria-live="polite">{rupees(fresh ? final : every)}<span className="sx-eq-soft">{fresh ? "counted in GDP" : "counted too much"}</span></p>
        <div className="sx-slider">
          <label htmlFor="sx-shirt">Price in the shop<b>{rupees(final)}</b></label>
          <input id="sx-shirt" type="range" min="550" max="1200" step="50" value={final} style={{ "--at": `${((final - 550) / 650) * 100}%` }} onChange={(e) => setFinal(Number(e.target.value))} />
        </div>
        <p className="sx-note is-big">{fresh ? "Each person’s own work is counted once. It always adds up to the final price of the shirt, and that is what goes into GDP." : "The same cotton is counted four times here: in the field, in the cloth, in the shirt and in the shop. GDP must not do that."}</p>
        <ul className="sx-sectors" aria-label="The three sectors"><li className="is-primary">Primary</li><li className="is-secondary">Secondary</li><li className="is-tertiary">Tertiary</li></ul>
      </div>
    </div>
  );
}
