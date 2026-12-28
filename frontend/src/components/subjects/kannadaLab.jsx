// The moving parts of the Kannada page: Mysuru Palace on a Dasara night, drawn in lights that fly apart
// and spell Kannada words; the kagunita machine; the letter that hides below (ottakshara); a street
// where an auto takes you to your first conversations; and a verb that already knows who did it.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff, House, School, Store, Volume2 } from "lucide-react";
import { Hear, Joining, Trace, useVoice } from "./scriptLab";
import { useCanvas } from "./stemLab";

const KANNADA_FONT = '"Anek Kannada Variable", "Nirmala UI", "Tunga", sans-serif';
const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

// ─── The palace of lights ────────────────────────────────────────────────────

const LIGHTS = 2400;
// Numbers that look random but are the same on every visit
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const SEEDS = Array.from({ length: LIGHTS }, (_, n) => [chance(n), chance(n + 5000), chance(n + 9000)]);
const SHOWS = [
  ["", "Mysuru Palace on a Dasara night"], ["ಕನ್ನಡ", "Kannada"], ["", "The real one glows with nearly a lakh bulbs"], ["ಬೆಳಕು", "belaku, light"],
  ["", "The palace of the Wadiyars"], ["ಮೈಸೂರು", "Mysooru, the city of this palace"],
];
const HOLD = 4.6, FLY = 1.9, TURN = HOLD + FLY;

// The front of the palace on a 300 by 200 sheet: arches, floors, towers and domes
function drawPalace(ctx) {
  ctx.lineWidth = 1; ctx.strokeStyle = "#fff"; ctx.beginPath();
  const line = (...p) => { ctx.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]); };
  const arch = (x, wide, foot, top) => { const r = wide / 2; line(x, foot, x, top + r); ctx.arc(x + r, top + r, r, Math.PI, 0); ctx.lineTo(x + wide, foot); };
  const dome = (x, y, r) => { ctx.moveTo(x - r, y); ctx.bezierCurveTo(x - r * 1.35, y - r * 0.9, x - r * 0.35, y - r * 1.35, x, y - r * 1.9); ctx.bezierCurveTo(x + r * 0.35, y - r * 1.35, x + r * 1.35, y - r * 0.9, x + r, y); line(x - r, y, x + r, y); line(x, y - r * 1.9, x, y - r * 2.5); };
  const tower = (x, half, foot, top, r) => { line(x - half, foot, x - half, top, x + half, top, x + half, foot); if (half > 14) arch(x - half * 0.5, half, foot, top + 6); dome(x, top, r); };
  line(6, 190, 294, 190); line(18, 146, 282, 146);
  for (let x = 20; x < 120; x += 27) { arch(x, 22, 190, 156); arch(278 - x, 22, 190, 156); }
  arch(131, 38, 190, 154);
  line(48, 143, 48, 113, 252, 113, 252, 143);
  for (let x = 54; x < 120; x += 24) { arch(x, 17, 143, 120); arch(283 - x, 17, 143, 120); }
  arch(138, 24, 143, 119);
  tower(27, 9, 143, 122, 9); tower(273, 9, 143, 122, 9); tower(76, 12, 112, 88, 12); tower(224, 12, 112, 88, 12);
  line(126, 112, 126, 84, 174, 84, 174, 112); arch(130, 17, 112, 91); arch(153, 17, 112, 91);
  tower(150, 15, 84, 58, 17);
  ctx.stroke();
}

// Where every light stands to make a picture or a word: x from -1 to 1, y up from the ground
function placesFor(word) {
  const c = document.createElement("canvas"); c.width = 600; c.height = 400;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (word) {
    ctx.font = `700 100px ${KANNADA_FONT}`;
    const px = Math.min(230, (560 / ctx.measureText(word).width) * 100);
    ctx.font = `700 ${px}px ${KANNADA_FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff"; ctx.fillText(word, 300, 270);
  } else { ctx.scale(2, 2); drawPalace(ctx); }
  const data = ctx.getImageData(0, 0, 600, 400).data, spots = [];
  for (let y = 0; y < 400; y += 2) for (let x = 0; x < 600; x += 2) if (data[(y * 600 + x) * 4 + 3] > 110) spots.push([(x - 300) / 300, (380 - y) / 300]);
  if (!spots.length) return null;
  // The same light always goes to the same spot, spread evenly over the whole picture
  return SEEDS.map((_, n) => spots[Math.floor(((n * 0.61803398875) % 1) * spots.length)]);
}
const places = new Map();
function placesOf(word) {
  if (!places.has(word)) {
    if (word && document.fonts && !document.fonts.check(`700 40px "Anek Kannada Variable"`, word)) return placesOf(""); // the letters are still on their way
    places.set(word, placesFor(word));
  }
  return places.get(word) || placesOf("");
}
// One soft bulb, drawn once and stamped everywhere
const bulbs = {};
function bulb(ink) {
  if (bulbs[ink]) return bulbs[ink];
  const c = document.createElement("canvas"); c.width = 32; c.height = 32;
  const ctx = c.getContext("2d"), g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255, 252, 235, 1)"); g.addColorStop(0.2, `rgba(${ink}, 0.95)`); g.addColorStop(0.45, `rgba(${ink}, 0.24)`); g.addColorStop(1, `rgba(${ink}, 0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  return (bulbs[ink] = c);
}

function drawLights(ctx, w, h, t, pointer) {
  if (!w || !h) return;
  const unit = Math.min(w * 0.45, h * 0.5), cx = w / 2, ground = h * (w < 640 ? 0.76 : 0.67);
  const n = Math.floor(t / TURN), s = t - n * TURN, [word, says] = SHOWS[n % SHOWS.length], [nextWord] = SHOWS[(n + 1) % SHOWS.length];
  const here = placesOf(word), there = s > HOLD ? placesOf(nextWord) : here;
  const spin = Math.sin(t * 0.32) * 0.3 + pointer.x * 0.35, sin = Math.sin(spin), cos = Math.cos(spin);

  const glow = ctx.createRadialGradient(cx, ground - unit * 0.4, 0, cx, ground - unit * 0.4, unit * 1.15);
  glow.addColorStop(0, "rgba(251, 146, 60, 0.24)"); glow.addColorStop(1, "rgba(251, 146, 60, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const every = w < 480 ? 2 : 1, gold = bulb("255, 190, 70"), red = bulb("255, 92, 60"), size = Math.max(4.6, unit * 0.019) * (every === 2 ? 1.1 : 1);
  for (let k = 0; k < LIGHTS; k += every) {
    const [r1, r2, r3] = SEEDS[k], go = smooth((s - HOLD - r1 * 0.7) / (FLY - 0.7)), arc = Math.sin(go * Math.PI);
    const [ax, ay] = here[k], [bx, by] = there[k];
    // On its way each light swings out, up and towards you
    const px = ax + (bx - ax) * go + arc * Math.cos(r2 * 6.283) * 0.42, py = ay + (by - ay) * go + arc * (0.12 + r3 * 0.42);
    const pz = (r2 - 0.5) * 0.12 + arc * (r3 - 0.3) * 0.9;
    const x3 = px * cos + pz * sin, z3 = pz * cos - px * sin, near = 1 / (1 + z3 * 0.28);
    const x = cx + x3 * unit * near, up = py * unit * near + pointer.y * 5 * z3;
    // The bulbs come on from the middle outwards, then twinkle
    const lit = smooth((t - Math.abs(ax) * 0.9 - r1 * 0.35) / 0.4) * (0.62 + 0.38 * Math.sin(t * (1.4 + r3 * 3) + r1 * 40)), d = size * near * (0.75 + r2 * 0.6);
    const face = r3 > 0.86 ? red : gold;
    ctx.globalAlpha = lit; ctx.drawImage(face, x - d, ground - up - d, d * 2, d * 2);
    if (k % 2 === 0) { // the wet ground below
      ctx.globalAlpha = lit * 0.2 * Math.max(0, 1 - py * 0.75);
      ctx.drawImage(face, x - d + Math.sin(t * 2.2 + up * 0.09) * 3, ground + up * 0.42 - d * 0.6, d * 2, d * 1.2);
    }
  }
  ctx.restore();

  ctx.globalAlpha = smooth((s - 0.3) / 0.7) * (1 - smooth((s - HOLD + 0.2) / 0.5)); ctx.textAlign = "center"; ctx.fillStyle = "rgba(255, 246, 225, 0.95)";
  ctx.font = `700 ${w < 480 ? 14 : 16}px "Plus Jakarta Sans Variable", sans-serif`; ctx.fillText(says, cx, ground + unit * 0.34); ctx.globalAlpha = 1;
}
export function PalaceCanvas({ className }) {
  useEffect(() => { document.fonts?.load(`700 40px ${KANNADA_FONT}`, "ಕನ್ನಡ"); }, []);
  return <canvas ref={useCanvas(drawLights)} className={className} aria-hidden="true" />;
}

// ─── A big word with one part in gold ────────────────────────────────────────

// text: what is drawn. from, end: the plain letters before and after the gold part, drawn over it in
// white, so that only what changed stays gold. ask: a ring below the last letter of "from".
function GoldWord({ text, from, end = "", ask, label }) {
  const canvas = useRef(null);
  useEffect(() => {
    const c = canvas.current;
    let live = true;
    const paint = () => {
      if (!live || !c.clientWidth) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
      c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
      const sheet = document.createElement("canvas"); sheet.width = c.width; sheet.height = c.height;
      const ctx = sheet.getContext("2d");
      ctx.scale(ratio, ratio); ctx.textBaseline = "alphabetic";
      ctx.font = `700 100px ${KANNADA_FONT}`;
      const px = Math.min(h * 0.56, ((w * 0.86) / ctx.measureText(text).width) * 100);
      ctx.font = `700 ${px}px ${KANNADA_FONT}`;
      const wide = ctx.measureText(text).width, left = (w - wide) / 2, y = h * 0.6;
      ctx.fillStyle = ask ? "#ffffff" : "#ffc93c"; ctx.fillText(text, left, y);
      if (!ask) {
        ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1.5, px * 0.012);
        ctx.fillText(from, left, y); ctx.strokeText(from, left, y);
        if (end) { const x = left + wide - ctx.measureText(end).width; ctx.fillText(end, x, y); ctx.strokeText(end, x, y); }
      }
      const out = c.getContext("2d");
      out.shadowColor = "rgba(255, 180, 60, 0.55)"; out.shadowBlur = 40 * ratio; out.drawImage(sheet, 0, 0);
      if (ask) {
        const before = ctx.measureText(from.slice(0, -1)).width, x = left + (before + ctx.measureText(from).width) / 2, r = px * 0.17;
        out.setTransform(ratio, 0, 0, ratio, 0, 0); out.shadowBlur = 0; out.strokeStyle = "#ffc93c"; out.lineWidth = 3; out.setLineDash([7, 7]);
        out.beginPath(); out.arc(x, y + r * 1.45, r, 0, 7); out.stroke();
        out.fillStyle = "#ffc93c"; out.font = `800 ${r * 1.2}px "Plus Jakarta Sans Variable", sans-serif`; out.textAlign = "center"; out.textBaseline = "middle"; out.fillText("?", x, y + r * 1.5);
      }
    };
    (document.fonts?.load(`700 100px ${KANNADA_FONT}`, text) || Promise.resolve()).then(paint, paint);
    const sizes = new ResizeObserver(paint); sizes.observe(c);
    return () => { live = false; sizes.disconnect(); };
  }, [text, from, end, ask]);
  return <canvas ref={canvas} className="sx-gold" role="img" aria-label={label || text} lang="kn" />;
}

// ─── The kagunita machine ────────────────────────────────────────────────────

const LETTERS = [["ಕ", "k"], ["ಗ", "g"], ["ತ", "t"], ["ದ", "d"], ["ನ", "n"], ["ರ", "r"], ["ಲ", "l"], ["ಸ", "s"]];
// sign, the vowel it stands for, its sound, what changes, a word that has it
const SIGNS = [
  ["", "ಅ", "a", "Nothing. A plain letter already has a short “a” inside it", "ಮರ", "mara", "tree"],
  ["ಾ", "ಆ", "aa", "The tick on top opens into a curve on the right", "ಶಾಲೆ", "shaale", "school"],
  ["ಿ", "ಇ", "i", "The top closes into a round loop", "ಕಿವಿ", "kivi", "ear"],
  ["ೀ", "ಈ", "ee", "The round loop again, and then the long tail", "ನೀರು", "neeru", "water"],
  ["ು", "ಉ", "u", "A hook on the right", "ಕುದುರೆ", "kudure", "horse"],
  ["ೂ", "ಊ", "oo", "A longer hook on the right", "ಹೂವು", "hoovu", "flower"],
  ["ೃ", "ಋ", "ru", "A small curl, low on the right", "ಕೃಷಿ", "krushi", "farming"],
  ["ೆ", "ಎ", "e", "A new curl on top", "ಕೆರೆ", "kere", "lake"],
  ["ೇ", "ಏ", "ay", "The curl on top, and then the long tail", "ಮೇಕೆ", "mayke", "goat"],
  ["ೈ", "ಐ", "ai", "The curl on top, and a second mark below", "ಕೈ", "kai", "hand"],
  ["ೊ", "ಒ", "o", "The curl on top, and the long hook", "ಕೊಡೆ", "kode", "umbrella"],
  ["ೋ", "ಓ", "oh", "The curl, the hook, and then the long tail", "ಕೋಳಿ", "kohli", "hen"],
  ["ೌ", "ಔ", "au", "A wide curl on the right", "ಮೌನ", "mauna", "silence"],
  ["ಂ", "ಅಂ", "am", "A full circle after the letter", "ಹಂಸ", "hamsa", "swan"],
  ["ಃ", "ಅಃ", "aha", "Two small circles after the letter", "ದುಃಖ", "duhkha", "sorrow"],
];

export function KagunitaLab() {
  const [letter, setLetter] = useState(0);
  const [sign, setSign] = useState(3);
  const say = useVoice("kn");
  const [L, sound] = LETTERS[letter], [mark, vowel, roman, change, word, wordRoman, means] = SIGNS[sign];
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-matra" aria-live="polite">
          <p className="sx-matra-sum" lang="kn">{L} + {vowel}</p>
          <GoldWord text={L + mark} from={L} key={L + mark} />
          <p className="sx-matra-say">{sound}{roman}</p>
          <p className="sx-matra-word"><b lang="kn">{word}</b><span>{wordRoman}, {means}</span></p>
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-letters" role="group" aria-label="Pick a letter" lang="kn">
          {LETTERS.map(([x], n) => <button key={x} type="button" aria-pressed={n === letter} className={n === letter ? "is-on" : ""} onClick={() => setLetter(n)}>{x}</button>)}
        </div>
        <div className="sx-letters is-kagunita" role="group" aria-label="Pick a vowel" lang="kn">
          {SIGNS.map(([x, v, r], n) => <button key={v} type="button" aria-pressed={n === sign} className={n === sign ? "is-on" : ""} onClick={() => setSign(n)}>{L}{x}<small>{r}</small></button>)}
        </div>
        <p className="sx-note is-big"><b>What changes: </b>{change}.</p>
        <p className="sx-note">The secret: one long tail, <b lang="kn">ೕ</b>, turns three short vowels into long ones. Look at <span lang="kn">{L}ೀ, {L}ೇ</span> and <span lang="kn">{L}ೋ</span>.</p>
        <Hear say={say} text={`${L}${mark}. ${word}`} />
      </div>
    </div>
  );
}

// ─── The letter that hides below ─────────────────────────────────────────────

// The word without its hidden letter: what comes before (with the letter on top), and after
const HIDDEN = [
  { from: "ಅಕ", word: "ಅಕ್ಕ", picks: ["ಗ", "ಕ", "ತ"], right: "ಕ", ro: "akka", en: "elder sister" },
  { from: "ಅಣ", word: "ಅಣ್ಣ", picks: ["ಣ", "ನ", "ಡ"], right: "ಣ", ro: "anna", en: "elder brother" },
  { from: "ಅಮ", word: "ಅಮ್ಮ", picks: ["ವ", "ಯ", "ಮ"], right: "ಮ", ro: "amma", en: "mother" },
  { from: "ಅಜ", word: "ಅಜ್ಜ", picks: ["ಚ", "ಜ", "ದ"], right: "ಜ", ro: "ajja", en: "grandfather" },
  { from: "ಬೆಟ", word: "ಬೆಟ್ಟ", picks: ["ಟ", "ತ", "ಡ"], right: "ಟ", ro: "betta", en: "hill" },
  { from: "ಪುಸ", end: "ಕ", word: "ಪುಸ್ತಕ", picks: ["ಸ", "ಕ", "ತ"], right: "ತ", ro: "pustaka", en: "book" },
  { from: "ಚಂದ", word: "ಚಂದ್ರ", picks: ["ರ", "ದ", "ಯ"], right: "ರ", ro: "chandra", en: "moon" },
  { from: "ಕನ", end: "ಡ", word: "ಕನ್ನಡ", picks: ["ಣ", "ನ", "ಮ"], right: "ನ", ro: "Kannada", en: "the language itself" },
];

export function OttaksharaLab() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState("");
  const [won, setWon] = useState([]);
  const say = useVoice("kn");
  const { from, end = "", word, picks, right, ro, en } = HIDDEN[n], ok = pick === right, top = from.at(-1);
  const choose = (x) => { setPick(x); if (x === right && !won.includes(n)) setWon([...won, n]); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className={`sx-ott${ok ? " is-found" : ""}`}>
          {ok ? <GoldWord key={word} text={word} from={from} end={end} /> : <GoldWord key={from} text={from + end} from={from} end={end} ask label={`${from}${end}, with one letter missing`} />}
          <p className="sx-matra-say">{ro}</p>
          <p className="sx-vakya-en">{en}</p>
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{HIDDEN.map((x, k) => <i key={x.word} className={won.includes(k) ? "is-on" : ""} />)}</div>
        <p className="sx-equation is-rule">Which letter hides below?</p>
        <div className="sx-places is-tricks is-joins" role="group" aria-label="Pick the hidden letter" lang="kn">
          {picks.map((x) => <button key={x} type="button" aria-pressed={x === pick} className={x !== pick ? "" : ok ? "is-on" : "is-no"} onClick={() => choose(x)}>{x}</button>)}
        </div>
        <p className="sx-note is-big" aria-live="polite">{!pick ? "Say the word slowly and listen to the middle. Two consonants meet, with no vowel between them." : ok
          ? <><b lang="kn">{top}್ + {right} = {top}್{right}</b><br />{top === right ? "The same sound twice, so the letter sits under itself, in its small form." : "Two different sounds. The first stands on top and the second goes below."}</>
          : "Not this one. Say the word again, a little slower."}</p>
        <div className="sx-buttons is-small">
          <Hear say={say} text={word} />
          <button type="button" className="sx-shuffle" onClick={() => { setN((n + 1) % HIDDEN.length); setPick(""); }}>Next word<ArrowRight aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}

// ─── Trace, and sandhi ───────────────────────────────────────────────────────

const TRACES = [["ಅ", "ಅರಸ", "arasa, a king"], ["ಆ", "ಆನೆ", "aane, an elephant"], ["ಇ", "ಇಲಿ", "ili, a mouse"], ["ಕ", "ಕಮಲ", "kamala, a lotus"], ["ಗ", "ಗಿಳಿ", "gili, a parrot"], ["ಮ", "ಮಳೆ", "male, rain"]];
export const KannadaTrace = () => (
  <Trace letters={TRACES} lang="kn" font={KANNADA_FONT} says={(letter, word) => `${letter} – ${word}`} bravo="ಭಲೇ!"
    start="Draw over the letter with your finger or the mouse. Take the curves slowly, and lift as little as you can." />
);

const JOINS = [
  { a: "ಊರು", b: "ಅಲ್ಲಿ", picks: ["ಊರುಲ್ಲಿ", "ಊರಲ್ಲಿ", "ಊರಿಲ್ಲಿ"], right: "ಊರಲ್ಲಿ", rule: "One sound drops out: ಉ", kind: "ಲೋಪ ಸಂಧಿ", means: "ooralli, in the town" },
  { a: "ಮನೆ", b: "ಅಲ್ಲಿ", picks: ["ಮನೆಯಲ್ಲಿ", "ಮನೆವಲ್ಲಿ", "ಮನಲ್ಲಿ"], right: "ಮನೆಯಲ್ಲಿ", rule: "A new sound comes in: ಯ", kind: "ಆಗಮ ಸಂಧಿ", means: "maneyalli, in the house" },
  { a: "ಮಳೆ", b: "ಕಾಲ", picks: ["ಮಳೆಕಾಲ", "ಮಳೆಯಾಲ", "ಮಳೆಗಾಲ"], right: "ಮಳೆಗಾಲ", rule: "One sound changes: ಕ → ಗ", kind: "ಆದೇಶ ಸಂಧಿ", means: "malegaala, the rainy season" },
  { a: "ಬೇರೆ", b: "ಒಬ್ಬ", picks: ["ಬೇರೊಬ್ಬ", "ಬೇರೆಬ್ಬ", "ಬೇರಬ್ಬ"], right: "ಬೇರೊಬ್ಬ", rule: "One sound drops out: ಎ", kind: "ಲೋಪ ಸಂಧಿ", means: "berobba, another person" },
  { a: "ಗುರು", b: "ಅನ್ನು", picks: ["ಗುರನ್ನು", "ಗುರುಯನ್ನು", "ಗುರುವನ್ನು"], right: "ಗುರುವನ್ನು", rule: "A new sound comes in: ವ", kind: "ಆಗಮ ಸಂಧಿ", means: "guruvannu, the teacher (as the object)" },
  { a: "ಬೆಟ್ಟ", b: "ತಾವರೆ", picks: ["ಬೆಟ್ಟತಾವರೆ", "ಬೆಟ್ಟದಾವರೆ", "ಬೆಟ್ಟಾವರೆ"], right: "ಬೆಟ್ಟದಾವರೆ", rule: "One sound changes: ತ → ದ", kind: "ಆದೇಶ ಸಂಧಿ", means: "bettadaavare, a lotus of the hills" },
  { a: "ಕಣ್", b: "ಪನಿ", picks: ["ಕಂಬನಿ", "ಕಣ್ಪನಿ", "ಕಮನಿ"], right: "ಕಂಬನಿ", rule: "One sound changes: ಪ → ಬ", kind: "ಆದೇಶ ಸಂಧಿ", means: "kambani, a tear: a drop from the eye" },
  { a: "ವಿದ್ಯಾ", b: "ಆಲಯ", picks: ["ವಿದ್ಯೆಯಾಲಯ", "ವಿದ್ಯಾಲಯ", "ವಿದ್ಯಲಯ"], right: "ವಿದ್ಯಾಲಯ", rule: "ಆ + ಆ = ಆ", kind: "ಸವರ್ಣದೀರ್ಘ ಸಂಧಿ", means: "vidyaalaya, a school. This one is a Sanskrit rule, for words that came from Sanskrit" },
];
export const KannadaSandhi = () => <Joining joins={JOINS} lang="kn" intro="In Kannada’s own sandhi, three things can happen: a sound drops out, a new one comes in, or one changes." />;

// ─── A street in Bangalore ───────────────────────────────────────────────────

const AutoIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17V8a3 3 0 0 1 3-3h8l5 7v5M3 12h16M12 5v7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></svg>;
// x: where the auto stops. who: "me" or "you" (the other person)
const PLACES = [
  { id: "auto", name: "In the auto", x: 34, Icon: AutoIcon, talk: [["me", "ಜಯನಗರಕ್ಕೆ ಬರ್ತೀರಾ?", "Jayanagarakke barteera?", "Will you come to Jayanagar?"], ["you", "ಬನ್ನಿ, ಕೂತ್ಕೊಳ್ಳಿ.", "Banni, kootkolli.", "Come, sit down."], ["me", "ಇಲ್ಲಿ ನಿಲ್ಲಿಸಿ.", "Illi nillisi.", "Stop here, please."]],
    note: <>Add <b lang="kn">-ಕ್ಕೆ</b> (kke) to a place and it means “to”: Jayanagara, Jayanagarakke.</> },
  { id: "shop", name: "At the shop", x: 142, Icon: Store, talk: [["me", "ಟೊಮೆಟೊ ಕೆಜಿಗೆ ಎಷ್ಟು?", "Tomato kejige eshtu?", "How much are tomatoes a kilo?"], ["you", "ಮೂವತ್ತು ರೂಪಾಯಿ.", "Moovattu roopaayi.", "Thirty rupees."], ["me", "ಸರಿ, ಎರಡು ಕೆಜಿ ಕೊಡಿ.", "Sari, eradu keji kodi.", "All right, give me two kilos."]],
    note: <><b lang="kn">ಎಷ್ಟು?</b> (eshtu) means “how much?” That one word works in every shop.</> },
  { id: "school", name: "At school", x: 252, Icon: School, talk: [["me", "ನಿನ್ನ ಹೆಸರು ಏನು?", "Ninna hesaru enu?", "What is your name?"], ["you", "ನನ್ನ ಹೆಸರು ಅನು.", "Nanna hesaru Anu.", "My name is Anu."], ["me", "ಬಾ, ಆಟ ಆಡೋಣ!", "Baa, aata aadona!", "Come, let’s play!"]],
    note: <><b lang="kn">ನಿನ್ನ</b> (ninna) is for a friend. To a teacher or an elder, say <b lang="kn">ನಿಮ್ಮ</b> (nimma).</> },
  { id: "home", name: "Next door", x: 362, Icon: House, talk: [["you", "ನಮಸ್ಕಾರ, ಚೆನ್ನಾಗಿದ್ದೀರಾ?", "Namaskaara, chennaagiddeera?", "Hello, are you well?"], ["me", "ಚೆನ್ನಾಗಿದ್ದೇನೆ. ಊಟ ಆಯ್ತಾ?", "Chennaagiddene. Oota aayta?", "I am well. Have you eaten?"], ["you", "ಆಯ್ತು, ಧನ್ಯವಾದಗಳು.", "Aaytu, dhanyavaadagalu.", "Yes I have, thank you."]],
    note: <><b lang="kn">ಊಟ ಆಯ್ತಾ?</b> (oota aayta) asks about food, but it is really a warm hello.</> },
];

export function StreetLab() {
  const [at, setAt] = useState(0);
  const say = useVoice("kn");
  const place = PLACES[at];
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph is-street">
        <svg viewBox="0 0 460 172" className="sx-street" aria-hidden="true">
          <circle cx="398" cy="30" r="13" className="sx-moon" />
          <path d="M0 118V84h22V66h20v24h26V74h18v44zM90 118V60h16v18h22V52h18v66zM206 118V70h22V56h18v62zM318 118V62h20v20h20V54h18v64zM428 118V78h32v40z" className="sx-far" />
          {/* The auto stand, the shop, the school and the house */}
          <g className={at === 0 ? "is-here" : ""}><path d="M14 118V76h62v42" className="sx-wall" /><path d="M8 76h74l-7-14H15z" fill="#e11d48" /><rect x="22" y="84" width="46" height="13" rx="3" fill="#ffc93c" /><text x="45" y="94">ಆಟೋ</text></g>
          <g className={at === 1 ? "is-here" : ""}><path d="M118 118V66h78v52z" className="sx-wall" /><path d="M112 66h90v10a7.5 7.5 0 0 1-15 0 7.5 7.5 0 0 1-15 0 7.5 7.5 0 0 1-15 0 7.5 7.5 0 0 1-15 0 7.5 7.5 0 0 1-15 0 7.5 7.5 0 0 1-15 0z" fill="#f97316" /><rect x="130" y="48" width="54" height="15" rx="3" fill="#ffc93c" /><text x="157" y="59.5">ಅಂಗಡಿ</text><path d="M126 118v-16h62v16z" fill="#7c2d12" /><g fill="#ef4444"><circle cx="134" cy="100" r="4" /><circle cx="143" cy="100" r="4" /><circle cx="152" cy="100" r="4" /></g><g fill="#4ade80"><circle cx="163" cy="100" r="4" /><circle cx="172" cy="100" r="4" /><circle cx="181" cy="100" r="4" /></g></g>
          <g className={at === 2 ? "is-here" : ""}><path d="M224 118V72h88v46z" className="sx-wall" /><path d="M218 72h100l-50-26z" fill="#e11d48" /><rect x="246" y="76" width="44" height="13" rx="3" fill="#ffc93c" /><text x="268" y="86">ಶಾಲೆ</text><path d="M260 118V98h16v20z" fill="#7c2d12" /><path d="M232 96h16v12h-16zM288 96h16v12h-16z" className="sx-lamp" /><path d="M268 46V26" stroke="#fff" strokeWidth="1.5" /><path d="M268 27h17v5h-17z" fill="#ffc93c" /><path d="M268 32h17v5h-17z" fill="#e11d48" /></g>
          <g className={at === 3 ? "is-here" : ""}><path d="M340 118V80h74v38z" className="sx-wall" /><path d="M332 80h90l-16-24h-58z" fill="#c2410c" /><rect x="357" y="62" width="40" height="13" rx="3" fill="#ffc93c" /><text x="377" y="72">ಮನೆ</text><path d="M368 118V94h18v24z" fill="#7c2d12" /><path d="M348 92h13v13h-13zM393 92h13v13h-13z" className="sx-lamp" /></g>
          <path d="M0 118h460v54H0z" fill="#241014" /><path d="M0 118h460v7H0z" fill="#4a2a24" /><path d="M0 149h460" className="sx-dashes" />
          {/* The auto: green below, yellow above */}
          <g className="sx-auto" style={{ transform: `translateX(${place.x}px)` }}>
            <path d="M62 130l44 17V126z" fill="rgba(255, 226, 130, 0.3)" />
            <path d="M4 124c0-14 4-20 16-20h20c8 0 13 7 17 18l5 5v12H4z" fill="#15803d" /><path d="M4 122c0-13 4-19 16-19h20c8 0 12 6 16 16l-3 3z" fill="#ffc93c" /><path d="M13 122v-11h13v11zM30 122v-11h9c5 0 8 5 11 11z" fill="#1c1917" /><path d="M4 128h57" stroke="#ffc93c" strokeWidth="1.6" />
            <circle cx="61" cy="131" r="2.4" fill="#fff7d6" />
            <g className="sx-wheel" key={`a${at}`}><circle cx="17" cy="141" r="7" /><path d="M17 136v10M12 141h10" /></g><g className="sx-wheel is-front" key={`b${at}`}><circle cx="51" cy="141" r="7" /><path d="M51 136v10M46 141h10" /></g>
          </g>
        </svg>
        <ul className="sx-talk" key={place.id} aria-live="polite">
          {place.talk.map(([who, kn, ro, en], n) => (
            <li key={kn} className={who === "me" ? "is-me" : ""} style={{ "--n": n }}>
              <p><b lang="kn">{kn}</b><span>{ro}</span><small>{en}</small></p>
              {say && <button type="button" aria-label={`Hear: ${ro}`} onClick={() => say(kn)}><Volume2 aria-hidden="true" /></button>}
            </li>
          ))}
        </ul>
      </div>
      <div className="sx-lab-controls">
        <p className="sx-equation is-rule">Where shall we go?</p>
        <div className="sx-stops" role="group" aria-label="Pick a place">
          {PLACES.map(({ id, name, Icon }, n) => <button key={id} type="button" aria-pressed={n === at} className={n === at ? "is-on" : ""} onClick={() => setAt(n)}><Icon aria-hidden="true" />{name}</button>)}
        </div>
        <p className="sx-note is-big">{place.note}</p>
        <p className="sx-note">This is spoken Kannada, as you hear it in Bangalore. School books use the longer, written forms.</p>
      </div>
    </div>
  );
}

// ─── The verb that knows who did it ──────────────────────────────────────────

const WHO = [
  { kn: "ನಾನು", ro: "Naanu", en: "I", small: "I", end: "me" }, { kn: "ನೀನು", ro: "Neenu", en: "You", small: "you", end: "you" }, { kn: "ಅವನು", ro: "Avanu", en: "He", small: "he", end: "he" },
  { kn: "ಅವಳು", ro: "Avalu", en: "She", small: "she", end: "she" }, { kn: "ನಾವು", ro: "Naavu", en: "We", small: "we", end: "we" }, { kn: "ಅವರು", ro: "Avaru", en: "They", small: "they", end: "they" },
];
const ENDS = {
  now: { me: ["ತ್ತೇನೆ", "ttene"], you: ["ತ್ತೀಯ", "tteeya"], he: ["ತ್ತಾನೆ", "ttaane"], she: ["ತ್ತಾಳೆ", "ttaale"], we: ["ತ್ತೇವೆ", "tteve"], they: ["ತ್ತಾರೆ", "ttaare"] },
  past: { me: ["ದೆನು", "denu"], you: ["ದೆ", "de"], he: ["ದನು", "danu"], she: ["ದಳು", "dalu"], we: ["ದೆವು", "devu"], they: ["ದರು", "daru"] },
  next: { me: ["ವೆನು", "venu"], you: ["ವೆ", "ve"], he: ["ವನು", "vanu"], she: ["ವಳು", "valu"], we: ["ವೆವು", "vevu"], they: ["ವರು", "varu"] },
};
// stem: for today and tomorrow, then for yesterday. en: with he and she, with the others, yesterday
const WHAT = [
  { kn: "ದೋಸೆಯನ್ನು", ro: "doseyannu", pick: ["ದೋಸೆ", "eat a dosa"], stem: [["ತಿನ್ನು", "tinnu"], ["ತಿಂ", "tin"]], en: ["eats", "eat", "ate"], thing: "a dosa" },
  { kn: "ಪುಸ್ತಕವನ್ನು", ro: "pustakavannu", pick: ["ಪುಸ್ತಕ", "read a book"], stem: [["ಓದು", "odu"], ["ಓದಿ", "odi"]], en: ["reads", "read", "read"], thing: "a book" },
  { kn: "ಪತ್ರವನ್ನು", ro: "patravannu", pick: ["ಪತ್ರ", "write a letter"], stem: [["ಬರೆಯು", "bareyu"], ["ಬರೆ", "bare"]], en: ["writes", "write", "wrote"], thing: "a letter" },
];
const WHEN = [["now", "Every day", "ದಿನವೂ", "dinavoo", "every day"], ["past", "Yesterday", "ನಿನ್ನೆ", "ninne", "yesterday"], ["next", "Tomorrow", "ನಾಳೆ", "naale", "tomorrow"]];

export function VerbLab() {
  const [who, setWho] = useState(3);
  const [what, setWhat] = useState(0);
  const [when, setWhen] = useState(0);
  const [hidden, setHidden] = useState(false);
  const say = useVoice("kn");
  const w = WHO[who], a = WHAT[what], [time, , day, dayRo, dayEn] = WHEN[when];
  const [stem, stemRo] = a.stem[time === "past" ? 1 : 0], [end, endRo] = ENDS[time][w.end];
  const verb = time === "past" ? a.en[2] : time === "next" ? `will ${a.en[1]}` : a.en[w.end === "he" || w.end === "she" ? 0 : 1];
  const line = `${hidden ? "" : `${w.kn} `}${day} ${a.kn} ${stem}${end}.`;
  const roman = `${dayRo} ${a.ro} ${stemRo}${endRo}.`;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-vakya" aria-live="polite">
          <p className="sx-vakya-line" lang="kn" key={line}>{!hidden && <><span className="is-boss">{w.kn}</span> </>}<span>{day}</span> <span>{a.kn}</span> <span className="is-verb">{stem}<em>{end}</em></span>.</p>
          <p className="sx-vakya-roman">{hidden ? roman.charAt(0).toUpperCase() + roman.slice(1) : `${w.ro} ${roman}`}</p>
          <p className="sx-vakya-en">{w.en} {verb} {a.thing} {dayEn}.</p>
          <p className="sx-vakya-rule">{hidden
            ? <>The word <b lang="kn">{w.kn}</b> is gone, and nobody is confused. <b lang="kn">{end}</b> at the end points straight to “{w.small}”.</>
            : <>The ending <b lang="kn">{end}</b> says two things at once: {dayEn}, and “{w.small}”.{w.end === "they" && " It is also how you speak of one person you respect."}</>}</p>
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-row"><span>Who</span>
          <div className="sx-chips-pick is-hindi" role="group" aria-label="Who">{WHO.map((x, n) => <button key={x.kn} type="button" aria-pressed={n === who} className={n === who ? "is-on" : ""} onClick={() => setWho(n)}><span lang="kn">{x.kn}</span><small>{x.small}</small></button>)}</div>
        </div>
        <div className="sx-row"><span>What</span>
          <div className="sx-chips-pick is-hindi" role="group" aria-label="What">{WHAT.map((x, n) => <button key={x.kn} type="button" aria-pressed={n === what} className={n === what ? "is-on" : ""} onClick={() => setWhat(n)}><span lang="kn">{x.pick[0]}</span><small>{x.pick[1]}</small></button>)}</div>
        </div>
        <div className="sx-row"><span>When</span>
          <div className="sx-chips-pick" role="group" aria-label="When">{WHEN.map(([id, name], n) => <button key={id} type="button" aria-pressed={n === when} className={n === when ? "is-on" : ""} onClick={() => setWhen(n)}>{name}</button>)}</div>
        </div>
        <div className="sx-buttons is-small">
          <button type="button" className="sx-shuffle" onClick={() => setHidden(!hidden)}>{hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}{hidden ? "Bring the first word back" : "Hide the first word"}</button>
          <Hear say={say} text={line} />
        </div>
      </div>
    </div>
  );
}
