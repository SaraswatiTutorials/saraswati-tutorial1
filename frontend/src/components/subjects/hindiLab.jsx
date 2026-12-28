// The moving parts of the Hindi page: a night sky of kites that carry letters while a word is written
// along its top line, a matra machine, a letter to trace with a finger, a sentence whose verb changes
// with who and what, and words that join (sandhi).
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eraser, Volume2 } from "lucide-react";
import { useCanvas } from "./stemLab";

const HINDI_FONT = '"Mukta", "Nirmala UI", sans-serif', TITLE_FONT = '"Rozha One", "Mukta", "Nirmala UI", serif';
const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

// ─── The kites ───────────────────────────────────────────────────────────────

const KITES = [
  ["अ", -0.84, 0.70, 0.9, "#f43f5e", "#fbbf24"], ["क", 0.80, 0.80, 1.05, "#06b6d4", "#fde047"], ["ज्ञ", 0.12, 0.90, 0.72, "#a855f7", "#f9a8d4"], ["म", -0.42, 0.93, 0.6, "#22c55e", "#fef08a"],
  ["ग", 0.48, 0.62, 0.55, "#fb923c", "#fef3c7"], ["ह", -0.90, 0.16, 0.62, "#3b82f6", "#fbbf24"], ["स", 0.90, 0.24, 0.7, "#ec4899", "#fde68a"], ["इ", -0.14, 0.68, 0.5, "#14b8a6", "#fecdd3"],
];
const SPELLED = [["कहानी", "kahaani, a story"], ["पतंग", "patang, a kite"], ["सपना", "sapna, a dream"], ["दोस्ती", "dosti, friendship"], ["कविता", "kavita, a poem"], ["ज्ञान", "gyaan, knowledge"]];
const SPARKS = Array.from({ length: 80 }, (_, n) => [((n * 73) % 101) / 101, ((n * 41 + 9) % 97) / 97, 0.6 + ((n * 17) % 10) / 10, n]);

function drawKites(ctx, w, h, t, pointer) {
  const size = Math.min(w / 4.4, h / 4.4), cx = w / 2;
  for (const [x, y, s, n] of SPARKS) { ctx.fillStyle = `rgba(255, 240, 210, ${0.12 + 0.4 * Math.abs(Math.sin(t * 0.7 + n * 1.7))})`; ctx.beginPath(); ctx.arc(x * w, y * h, s, 0, 7); ctx.fill(); }
  const glow = ctx.createRadialGradient(cx, h * 0.6, 0, cx, h * 0.6, Math.min(w, h) * 0.5);
  glow.addColorStop(0, "rgba(236, 72, 153, 0.24)"); glow.addColorStop(1, "rgba(236, 72, 153, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  for (const [letter, kx, ky, scale, ink, trim] of [...KITES].sort((a, b) => a[3] - b[3])) {
    const seed = kx * 9 + ky * 5, s = size * scale * 0.62;
    const x = cx + kx * w * 0.43 + Math.sin(t * 0.7 + seed) * 16 * scale + pointer.x * 26 * scale;
    const y = h * (0.98 - ky * 0.92) + Math.cos(t * 0.9 + seed) * 12 * scale + pointer.y * 16 * scale;
    const lean = Math.sin(t * 0.8 + seed) * 0.24 + kx * 0.2, turn = Math.cos(t * 0.6 + seed) * 0.28; // it twists a little in the wind
    // The string, down to a hand below the screen
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.1 + scale * 0.16})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x * 0.55 + cx * 0.45, h * 0.86, cx + kx * 24, h + 20); ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(1 - Math.abs(turn) * 0.5, 1); ctx.globalAlpha = 0.5 + scale * 0.45;
    // The tail
    ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, s);
    for (let k = 1; k <= 12; k++) ctx.lineTo(Math.sin(t * 3 + k * 0.7 + seed) * k * 0.9, s + k * s * 0.09);
    ctx.stroke();
    for (const k of [4, 8, 12]) { const bx = Math.sin(t * 3 + k * 0.7 + seed) * k * 0.9, by = s + k * s * 0.09; ctx.fillStyle = k === 8 ? ink : trim; ctx.beginPath(); ctx.moveTo(bx - 7, by - 4); ctx.lineTo(bx + 7, by + 4); ctx.lineTo(bx + 7, by - 4); ctx.lineTo(bx - 7, by + 4); ctx.fill(); }
    // Four paper panels
    const P = [[0, -s], [s * 0.88, 0], [0, s], [-s * 0.88, 0]];
    P.forEach((p, k) => { const q = P[(k + 1) % 4]; ctx.fillStyle = k % 2 ? ink : trim; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...p); ctx.lineTo(...q); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = ink; ctx.beginPath(); P.forEach(([a, b], k) => ctx[k ? "lineTo" : "moveTo"](a * 0.7, b * 0.7)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.moveTo(-s * 0.88, 0); ctx.quadraticCurveTo(0, -s * 0.5, s * 0.88, 0); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = `700 ${s * 0.72}px ${HINDI_FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(letter, 0, s * 0.08);
    ctx.restore();
  }

  // The word: first its top line, then the letters hanging from it
  const n = Math.floor(t / 6.4), s = t - n * 6.4, [word, means] = SPELLED[n % SPELLED.length];
  const px = Math.min(size * 1.25, w * 0.2), y = h * 0.62, fade = 1 - smooth((s - 5.6) / 0.7);
  ctx.save(); ctx.globalAlpha = fade; ctx.font = `400 ${px}px ${TITLE_FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  const wide = ctx.measureText(word).width, left = cx - wide / 2, line = smooth(s / 0.8), wrote = smooth((s - 0.5) / 1.9);
  ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 30; ctx.fillStyle = "#fff4d9";
  ctx.save(); ctx.beginPath(); ctx.rect(left - 40, y - px * 1.6, 40 + wide * wrote + (wrote === 1 ? 40 : 0), px * 2.6); ctx.clip(); ctx.fillText(word, left, y); ctx.restore();
  const top = y - px * 0.62;
  if (wrote < 1) {
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(left - 8, top); ctx.lineTo(left - 8 + (wide + 16) * line, top); ctx.stroke();
    const nib = left + wide * (wrote || line); ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(nib, wrote ? y - px * 0.3 + Math.sin(t * 22) * px * 0.2 : top, 4.5, 0, 7); ctx.fill();
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = fade * smooth((s - 2) / 0.6); ctx.textAlign = "center"; ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.font = '700 16px "Plus Jakarta Sans Variable", sans-serif'; ctx.fillText(means, cx, y + px * 0.62);
  ctx.restore();
}
export function KiteCanvas({ className }) {
  // The canvas draws with these fonts as soon as they are here
  useEffect(() => { document.fonts?.load(`400 40px ${TITLE_FONT}`, "कहानी"); document.fonts?.load(`700 40px ${HINDI_FONT}`, "अ"); }, []);
  return <canvas ref={useCanvas(drawKites)} className={className} aria-hidden="true" />;
}

// ─── The matra machine ───────────────────────────────────────────────────────

const LETTERS = [["क", "k"], ["म", "m"], ["स", "s"], ["प", "p"], ["ल", "l"], ["ग", "g"], ["न", "n"], ["र", "r"]];
// sign, the vowel it stands for, its sound, where it sits, a word that has it
const MATRAS = [
  ["", "अ", "a", "Nowhere: every letter already has a short “a” inside it", "कमल", "kamal", "lotus"],
  ["ा", "आ", "aa", "After the letter", "माला", "maala", "garland"],
  ["ि", "इ", "i", "Before the letter, but you say it after", "किताब", "kitaab", "book"],
  ["ी", "ई", "ee", "After the letter", "नदी", "nadee", "river"],
  ["ु", "उ", "u", "Below the letter", "गुलाब", "gulaab", "rose"],
  ["ू", "ऊ", "oo", "Below the letter", "फूल", "phool", "flower"],
  ["ृ", "ऋ", "ri", "Below the letter", "वृक्ष", "vriksh", "tree"],
  ["े", "ए", "e", "Above the letter", "केला", "kela", "banana"],
  ["ै", "ऐ", "ai", "Above the letter, two strokes", "पैसा", "paisa", "money"],
  ["ो", "ओ", "o", "After the letter, one stroke above", "मोर", "mor", "peacock"],
  ["ौ", "औ", "au", "After the letter, two strokes above", "नौका", "nauka", "boat"],
  ["ं", "अं", "an", "A dot above the letter", "रंग", "rang", "colour"],
];

// Reads Hindi aloud with the voice of the phone or computer, where it has one
function useHindiVoice() {
  const [voice, setVoice] = useState(null);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return undefined;
    const look = () => setVoice(speech.getVoices().find((v) => /^hi/i.test(v.lang)) || null);
    look(); speech.addEventListener?.("voiceschanged", look);
    return () => { speech.removeEventListener?.("voiceschanged", look); speech.cancel(); };
  }, []);
  return voice && ((text) => {
    const say = new SpeechSynthesisUtterance(text);
    say.voice = voice; say.lang = voice.lang; say.rate = 0.75;
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(say);
  });
}
const Hear = ({ say, text }) => (say ? <button type="button" className="sx-shuffle" onClick={() => say(text)}><Volume2 aria-hidden="true" />Hear it</button> : null);

export function MatraLab() {
  const [letter, setLetter] = useState(0);
  const [matra, setMatra] = useState(2);
  const say = useHindiVoice();
  const [L, sound] = LETTERS[letter], [sign, vowel, roman, where, word, wordRoman, means] = MATRAS[matra];
  const special = L === "र" && (sign === "ु" || sign === "ू");
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-matra" aria-live="polite">
          <p className="sx-matra-sum" lang="hi">{L} + {sign ? `◌${sign}` : vowel}</p>
          <p className="sx-matra-big" lang="hi" key={L + sign}><span className={sign === "ि" ? "is-first" : ""} data-letter={L}>{L}{sign}</span></p>
          <p className="sx-matra-say">{sound}{roman}</p>
          <p className="sx-matra-word"><b lang="hi">{word}</b><span>{wordRoman}, {means}</span></p>
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-letters" role="group" aria-label="Pick a letter" lang="hi">
          {LETTERS.map(([x], n) => <button key={x} type="button" aria-pressed={n === letter} className={n === letter ? "is-on" : ""} onClick={() => setLetter(n)}>{x}</button>)}
        </div>
        <div className="sx-letters is-matras" role="group" aria-label="Pick a matra" lang="hi">
          {MATRAS.map(([x, v, r], n) => <button key={v} type="button" aria-pressed={n === matra} className={n === matra ? "is-on" : ""} onClick={() => setMatra(n)}>{L}{x}<small>{r}</small></button>)}
        </div>
        <p className="sx-note is-big"><b>Where it sits: </b>{special ? "र is special. Its u and oo sit beside it, at the waist, not below." : `${where}.`}</p>
        <Hear say={say} text={`${L}${sign}। ${word}`} />
      </div>
    </div>
  );
}

// ─── Trace the letter ────────────────────────────────────────────────────────

const TRACES = [["अ", "अनार", "anaar, a pomegranate"], ["क", "कबूतर", "kabootar, a pigeon"], ["म", "मछली", "machhli, a fish"], ["ह", "हाथी", "haathee, an elephant"], ["श", "शेर", "sher, a lion"], ["ज्ञ", "ज्ञानी", "gyaanee, a wise person"]];
const PAD = 360, FINE = 90; // the drawing pad, and the small copy used for checking

const paintLetter = (ctx, side, letter) => {
  ctx.font = `600 ${side * 0.66}px ${HINDI_FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(letter, side / 2, side * 0.7);
};

export function TraceLab() {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(0); // how much of the letter is covered, in %
  const canvas = useRef(null), strokes = useRef([]), mask = useRef(null);
  const [letter, word, means] = TRACES[n];

  const redraw = () => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.setTransform(c.width / PAD, 0, 0, c.width / PAD, 0, 0); ctx.clearRect(0, 0, PAD, PAD);
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)"; paintLetter(ctx, PAD, letter);
    const ink = ctx.createLinearGradient(0, 40, PAD, PAD); ink.addColorStop(0, "#fbbf24"); ink.addColorStop(0.55, "#f472b6"); ink.addColorStop(1, "#2dd4bf");
    ctx.strokeStyle = ink; ctx.lineWidth = 26; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.shadowColor = "#f472b6"; ctx.shadowBlur = 16;
    for (const s of strokes.current) { ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]); s.forEach(([x, y]) => ctx.lineTo(x + 0.01, y)); ctx.stroke(); }
    ctx.shadowBlur = 0;
  };
  const check = () => {
    if (!mask.current) return;
    const c = document.createElement("canvas"); c.width = FINE; c.height = FINE;
    const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.scale(FINE / PAD, FINE / PAD); ctx.lineWidth = 34; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const s of strokes.current) { ctx.beginPath(); ctx.moveTo(s[0][0], s[0][1]); s.forEach(([x, y]) => ctx.lineTo(x + 0.01, y)); ctx.stroke(); }
    const mine = ctx.getImageData(0, 0, FINE, FINE).data;
    let all = 0, hit = 0;
    for (let k = 3; k < mine.length; k += 4) if (mask.current[k] > 90) { all++; if (mine[k] > 90) hit++; }
    setDone(all ? Math.round((hit / all) * 100) : 0);
  };
  useEffect(() => {
    let live = true;
    strokes.current = [];
    const ready = () => {
      if (!live) return;
      const c = document.createElement("canvas"); c.width = FINE; c.height = FINE;
      const ctx = c.getContext("2d", { willReadFrequently: true }); paintLetter(ctx, FINE, letter);
      mask.current = ctx.getImageData(0, 0, FINE, FINE).data;
      redraw();
    };
    (document.fonts?.load(`600 100px ${HINDI_FONT}`, letter) || Promise.resolve()).then(ready, ready);
    return () => { live = false; };
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (event) => { const r = event.currentTarget.getBoundingClientRect(); return [((event.clientX - r.left) / r.width) * PAD, ((event.clientY - r.top) / r.height) * PAD]; };
  const down = (event) => { event.currentTarget.setPointerCapture(event.pointerId); strokes.current.push([at(event)]); redraw(); };
  const move = (event) => { if (!event.currentTarget.hasPointerCapture(event.pointerId)) return; strokes.current.at(-1)?.push(at(event)); redraw(); };
  const clear = () => { strokes.current = []; setDone(0); redraw(); };
  const pick = (k) => { setN(k); setDone(0); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <canvas ref={canvas} width={PAD * 2} height={PAD * 2} className={`sx-trace${done >= 85 ? " is-done" : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={check} onPointerCancel={check} role="img" aria-label={`Trace the letter ${letter}`} />
      </div>
      <div className="sx-lab-controls">
        <div className="sx-letters is-six" role="group" aria-label="Pick a letter to trace" lang="hi">
          {TRACES.map(([x], k) => <button key={x} type="button" aria-pressed={k === n} className={k === n ? "is-on" : ""} onClick={() => pick(k)}>{x}</button>)}
        </div>
        <p className="sx-matra-word is-left"><b lang="hi">{letter} से {word}</b><span>{means}</span></p>
        <div className="sx-meter" aria-hidden="true"><i style={{ width: `${done}%` }} /></div>
        <p className="sx-note is-big" aria-live="polite">{done >= 85 ? <><b>शाबाश!</b> Well done, the whole letter is covered.</> : done ? `${done}% covered. Lift your finger and go on.` : "Draw over the letter with your finger or the mouse. Begin at the left, and finish with the line on top."}</p>
        <div className="sx-buttons is-small">
          <button type="button" className="sx-shuffle" onClick={clear}><Eraser aria-hidden="true" />Clear</button>
          <button type="button" className="sx-shuffle" onClick={() => pick((n + 1) % TRACES.length)}>Next letter<ArrowRight aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}

// ─── Who changes the verb? ───────────────────────────────────────────────────

const WHO = [
  { id: "ms", hi: "लड़का", ne: "लड़के ने", ro: "Ladka", roNe: "Ladke ne", en: "The boy", say: "one boy, masculine" },
  { id: "fs", hi: "लड़की", ne: "लड़की ने", ro: "Ladki", roNe: "Ladki ne", en: "The girl", say: "one girl, feminine" },
  { id: "mp", hi: "लड़के", ne: "लड़कों ने", ro: "Ladke", roNe: "Ladkon ne", en: "The boys", say: "many boys, masculine" },
  { id: "fp", hi: "लड़कियाँ", ne: "लड़कियों ने", ro: "Ladkiyaan", roNe: "Ladkiyon ne", en: "The girls", say: "many girls, feminine" },
];
// Endings that change are written after a "|"
const ACTS = {
  eat: { stem: ["खा", "khaa"], next: { ms: ["खाए|गा", "khaayega"], fs: ["खाए|गी", "khaayegi"], mp: ["खाएँ|गे", "khaayenge"], fp: ["खाएँ|गी", "khaayengi"] }, past: { m: ["खा|या", "khaaya"], f: ["खा|ई", "khaayi"] }, en: ["eats", "eat", "ate"] },
  read: { stem: ["पढ़", "padh"], next: { ms: ["पढ़े|गा", "padhega"], fs: ["पढ़े|गी", "padhegi"], mp: ["पढ़ें|गे", "padhenge"], fp: ["पढ़ें|गी", "padhengi"] }, past: { m: ["प|ढ़ा", "padha"], f: ["प|ढ़ी", "padhi"] }, en: ["reads", "read", "read"] },
  write: { stem: ["लिख", "likh"], next: { ms: ["लिखे|गा", "likhega"], fs: ["लिखे|गी", "likhegi"], mp: ["लिखें|गे", "likhenge"], fp: ["लिखें|गी", "likhengi"] }, past: { m: ["लि|खा", "likha"], f: ["लि|खी", "likhi"] }, en: ["writes", "write", "wrote"] },
};
const NOW = { ms: ["ता", "है", "ta hai"], fs: ["ती", "है", "ti hai"], mp: ["ते", "हैं", "te hain"], fp: ["ती", "हैं", "ti hain"] };
const WHAT = [
  { hi: "आम", ro: "aam", g: "m", act: "eat", en: "a mango" }, { hi: "रोटी", ro: "roti", g: "f", act: "eat", en: "a roti" },
  { hi: "अख़बार", ro: "akhbaar", g: "m", act: "read", en: "a newspaper" }, { hi: "किताब", ro: "kitaab", g: "f", act: "read", en: "a book" },
  { hi: "पत्र", ro: "patr", g: "m", act: "write", en: "a letter" }, { hi: "कविता", ro: "kavita", g: "f", act: "write", en: "a poem" },
];
const WHEN = [["now", "Every day"], ["past", "Yesterday"], ["next", "Tomorrow"]];

export function SentenceLab() {
  const [who, setWho] = useState(WHO[1]);
  const [what, setWhat] = useState(WHAT[0]);
  const [when, setWhen] = useState("now");
  const say = useHindiVoice();
  const act = ACTS[what.act], past = when === "past";
  const [form, roman] = past ? act.past[what.g] : when === "next" ? act.next[who.id] : [`${act.stem[0]}|${NOW[who.id][0]}`, act.stem[1] + NOW[who.id][2]];
  const [stem, ending] = form.split("|"), after = when === "now" ? NOW[who.id][1] : "";
  const day = { now: ["रोज़", "roz"], past: ["कल", "kal"], next: ["कल", "kal"] }[when];
  const first = past ? who.ne : who.hi, plural = who.id[1] === "p";
  const verb = past ? act.en[2] : when === "next" ? `will ${act.en[1]}` : act.en[plural ? 1 : 0];
  const line = `${first} ${day[0]} ${what.hi} ${stem}${ending}${after && ` ${after}`}।`;
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-vakya" aria-live="polite">
          <p className="sx-vakya-line" lang="hi" key={line}>
            <span className={past ? "" : "is-boss"}>{first}</span> <span>{day[0]}</span> <span className={past ? "is-boss" : ""}>{what.hi}</span> <span className="is-verb">{stem}<em>{ending}</em>{after && ` ${after}`}</span>।
          </p>
          <p className="sx-vakya-roman">{past ? who.roNe : who.ro} {day[1]} {what.ro} {roman}.</p>
          <p className="sx-vakya-en">{who.en} {verb} {what.en} {{ now: "every day", past: "yesterday", next: "tomorrow" }[when]}.</p>
          <p className="sx-vakya-rule">{past
            ? <>In the past, <b lang="hi">ने</b> steps in and the verb stops listening to {who.en.toLowerCase()}. It follows <b lang="hi">{what.hi}</b>, which is {what.g === "f" ? "feminine" : "masculine"}.</>
            : <>The verb follows <b lang="hi">{who.hi}</b>: {who.say}.</>}</p>
        </div>
      </div>
      <div className="sx-lab-controls">
        {[["Who", WHO, who, setWho], ["What", WHAT, what, setWhat]].map(([label, list, on, set]) => (
          <div className="sx-row" key={label}><span>{label}</span>
            <div className="sx-chips-pick is-hindi" role="group" aria-label={label}>{list.map((x) => <button key={x.hi} type="button" aria-pressed={x === on} className={x === on ? "is-on" : ""} onClick={() => set(x)}><span lang="hi">{x.hi}</span><small>{x.en.replace(/^(The|an?) /, "")}</small></button>)}</div>
          </div>
        ))}
        <div className="sx-row"><span>When</span>
          <div className="sx-chips-pick" role="group" aria-label="When">{WHEN.map(([id, name]) => <button key={id} type="button" aria-pressed={id === when} className={id === when ? "is-on" : ""} onClick={() => setWhen(id)}>{name}</button>)}</div>
        </div>
        <p className="sx-note"><b lang="hi">कल</b> means both yesterday and tomorrow. Only the verb tells you which.</p>
        <Hear say={say} text={line} />
      </div>
    </div>
  );
}

// ─── Two words become one ────────────────────────────────────────────────────

const JOINS = [
  { a: "विद्या", b: "आलय", picks: ["विद्याआलय", "विद्यालय", "विद्योलय"], right: "विद्यालय", rule: "आ + आ = आ", kind: "दीर्घ संधि", means: "vidyaalay, a school: the home of learning" },
  { a: "सूर्य", b: "उदय", picks: ["सूर्योदय", "सूर्यादय", "सूर्यउदय"], right: "सूर्योदय", rule: "अ + उ = ओ", kind: "गुण संधि", means: "sooryoday, sunrise" },
  { a: "हिम", b: "आलय", picks: ["हिमलय", "हिमोलय", "हिमालय"], right: "हिमालय", rule: "अ + आ = आ", kind: "दीर्घ संधि", means: "Himaalay, the home of snow" },
  { a: "देव", b: "इंद्र", picks: ["देविंद्र", "देवेंद्र", "देवैंद्र"], right: "देवेंद्र", rule: "अ + इ = ए", kind: "गुण संधि", means: "Devendra, king of the gods" },
  { a: "सदा", b: "एव", picks: ["सदैव", "सदाव", "सदेव"], right: "सदैव", rule: "आ + ए = ऐ", kind: "वृद्धि संधि", means: "sadaiv, always" },
  { a: "सु", b: "आगत", picks: ["सूगत", "सुगत", "स्वागत"], right: "स्वागत", rule: "उ + आ = वा", kind: "यण संधि", means: "swaagat, welcome" },
  { a: "इति", b: "आदि", picks: ["इतिदि", "इत्यादि", "इतादि"], right: "इत्यादि", rule: "इ + आ = या", kind: "यण संधि", means: "ityaadi, and so on" },
  { a: "ने", b: "अन", picks: ["नयन", "नेन", "नायन"], right: "नयन", rule: "ए + अ = अय", kind: "अयादि संधि", means: "nayan, an eye" },
];

export function SandhiLab() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState("");
  const [won, setWon] = useState([]);
  const j = JOINS[n], right = pick === j.right;
  const choose = (word) => { setPick(word); if (word === j.right && !won.includes(n)) setWon([...won, n]); };
  const next = () => { setN((n + 1) % JOINS.length); setPick(""); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className={`sx-join${right ? " is-joined" : ""}`} key={n} lang="hi">
          <span className="sx-join-a">{j.a}</span><i aria-hidden="true">+</i><span className="sx-join-b">{j.b}</span>
          {right && <b>{j.right}</b>}
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{JOINS.map((x, k) => <i key={x.right} className={won.includes(k) ? "is-on" : ""} />)}</div>
        <p className="sx-equation is-rule">Say them fast, together. What do you hear?</p>
        <div className="sx-places is-tricks is-joins" role="group" aria-label="Pick the joined word" lang="hi">
          {j.picks.map((x) => <button key={x} type="button" aria-pressed={x === pick} className={x !== pick ? "" : right ? "is-on" : "is-no"} onClick={() => choose(x)}>{x}</button>)}
        </div>
        <p className="sx-note is-big" aria-live="polite">{!pick ? "Two sounds meet, and they turn into a new one. That is sandhi." : right ? <><b lang="hi">{j.rule}</b> <span lang="hi">({j.kind})</span><br />{j.means}.</> : "Not this one. Listen to the last sound of the first word and the first sound of the second."}</p>
        <button type="button" className="sx-shuffle" onClick={next}>Next pair<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}
