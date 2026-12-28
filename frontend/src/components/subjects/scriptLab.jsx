// What the Hindi and the Kannada page share: a voice that reads aloud, a letter to trace with a finger,
// and two words that join into one (sandhi).
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eraser, Volume2 } from "lucide-react";

// Reads a language aloud with the voice of the phone or computer, where it has one. lang: "hi", "kn"
export function useVoice(lang) {
  const [voice, setVoice] = useState(null);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return undefined;
    const look = () => setVoice(speech.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang)) || null);
    look(); speech.addEventListener?.("voiceschanged", look);
    return () => { speech.removeEventListener?.("voiceschanged", look); speech.cancel(); };
  }, [lang]);
  return voice && ((text) => {
    const say = new SpeechSynthesisUtterance(text);
    say.voice = voice; say.lang = voice.lang; say.rate = 0.75;
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(say);
  });
}
export const Hear = ({ say, text }) => (say ? <button type="button" className="sx-shuffle" onClick={() => say(text)}><Volume2 aria-hidden="true" />Hear it</button> : null);

// ─── Trace the letter ────────────────────────────────────────────────────────

const PAD = 360, FINE = 90; // the drawing pad, and the small copy used for checking

const paintLetter = (ctx, side, letter, font) => {
  ctx.font = `600 ${side * 0.66}px ${font}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(letter, side / 2, side * 0.7);
};

// letters: [letter, a word that begins with it, how to say it and what it means]
export function Trace({ letters, lang, font, says, bravo, start }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(0); // how much of the letter is covered, in %
  const canvas = useRef(null), strokes = useRef([]), mask = useRef(null);
  const [letter, word, means] = letters[n];

  const redraw = () => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.setTransform(c.width / PAD, 0, 0, c.width / PAD, 0, 0); ctx.clearRect(0, 0, PAD, PAD);
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)"; paintLetter(ctx, PAD, letter, font);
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
      const ctx = c.getContext("2d", { willReadFrequently: true }); paintLetter(ctx, FINE, letter, font);
      mask.current = ctx.getImageData(0, 0, FINE, FINE).data;
      redraw();
    };
    (document.fonts?.load(`600 100px ${font}`, letter) || Promise.resolve()).then(ready, ready);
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
        <div className="sx-letters is-six" role="group" aria-label="Pick a letter to trace" lang={lang}>
          {letters.map(([x], k) => <button key={x} type="button" aria-pressed={k === n} className={k === n ? "is-on" : ""} onClick={() => pick(k)}>{x}</button>)}
        </div>
        <p className="sx-matra-word is-left"><b lang={lang}>{says(letter, word)}</b><span>{means}</span></p>
        <div className="sx-meter" aria-hidden="true"><i style={{ width: `${done}%` }} /></div>
        <p className="sx-note is-big" aria-live="polite">{done >= 85 ? <><b lang={lang}>{bravo}</b> Well done, the whole letter is covered.</> : done ? `${done}% covered. Lift your finger and go on.` : start}</p>
        <div className="sx-buttons is-small">
          <button type="button" className="sx-shuffle" onClick={clear}><Eraser aria-hidden="true" />Clear</button>
          <button type="button" className="sx-shuffle" onClick={() => pick((n + 1) % letters.length)}>Next letter<ArrowRight aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}

// ─── Two words become one ────────────────────────────────────────────────────

// joins: two words (a, b), three answers (picks), the right one, and the rule behind it
export function Joining({ joins, lang, intro }) {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState("");
  const [won, setWon] = useState([]);
  const j = joins[n], right = pick === j.right;
  const choose = (word) => { setPick(word); if (word === j.right && !won.includes(n)) setWon([...won, n]); };
  const next = () => { setN((n + 1) % joins.length); setPick(""); };
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className={`sx-join${right ? " is-joined" : ""}`} key={n} lang={lang}>
          <span className="sx-join-a">{j.a}</span><i aria-hidden="true">+</i><span className="sx-join-b">{j.b}</span>
          {right && <b>{j.right}</b>}
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-pips" aria-hidden="true">{joins.map((x, k) => <i key={x.right} className={won.includes(k) ? "is-on" : ""} />)}</div>
        <p className="sx-equation is-rule">Say them fast, together. What do you hear?</p>
        <div className="sx-places is-tricks is-joins" role="group" aria-label="Pick the joined word" lang={lang}>
          {j.picks.map((x) => <button key={x} type="button" aria-pressed={x === pick} className={x !== pick ? "" : right ? "is-on" : "is-no"} onClick={() => choose(x)}>{x}</button>)}
        </div>
        <p className="sx-note is-big" aria-live="polite">{!pick ? intro : right ? <><b lang={lang}>{j.rule}</b> <span lang={lang}>({j.kind})</span><br />{j.means}.</> : "Not this one. Listen to the last sound of the first word and the first sound of the second."}</p>
        <button type="button" className="sx-shuffle" onClick={next}>Next pair<ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}
