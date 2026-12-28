// The moving parts of the English page: a 3D book whose letters fly up and spell words, a tense
// "time machine", a page of a child's writing to mark with a red pen, and sentences that change
// their meaning with one small mark.
import { useState } from "react";
import { useCanvas } from "./stemLab";

// ─── The book ────────────────────────────────────────────────────────────────

const WORDS = ["STORY", "WONDER", "POEM", "IDEAS", "VOICE", "DREAM"];
const ALPHABET = "abcdefghijklmnopqrstuvwxyzABGKMQRSTW&?!“”";
const MOTES = Array.from({ length: 52 }, (_, n) => ({
  letter: ALPHABET[(n * 17) % ALPHABET.length], offset: ((n * 61) % 100) / 100, turn: ((n * 37) % 100) / 16,
  size: 0.13 + ((n * 29) % 10) / 75, ink: n % 3,
}));
const INKS = ["#fde68a", "#fdba74", "#fda4af"];
const CYCLE = 7;
const ease = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

function drawBook(ctx, w, h, t, pointer) {
  const size = Math.min(w / 4.1, h / 4.4);
  const cx = w / 2, cy = h * 0.7;
  const yaw = Math.sin(t * 0.35) * 0.16 + pointer.x * 0.35, pitch = 0.62 + pointer.y * 0.12;
  const cw = Math.cos(yaw), sw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // x to the right, y up, z towards the reader
  const at = (x, y, z) => {
    const x1 = x * cw + z * sw, z1 = -x * sw + z * cw;
    const near = z1 * cp + y * sp, k = 8 / (8 - near);
    return [cx + x1 * size * k, cy - (y * cp - z1 * sp) * size * k];
  };
  const shape = (points, fill, stroke) => {
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  };

  // Light rising out of the pages
  const [gx, gy] = at(0, 0.2, 0);
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.min(w / 2, size * 2.6));
  glow.addColorStop(0, "rgba(251, 191, 36, 0.42)"); glow.addColorStop(0.4, "rgba(244, 63, 94, 0.14)"); glow.addColorStop(1, "rgba(244, 63, 94, 0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);

  // The cover, then the pages in strips, so each page curves
  const W = 1.5, D = 1.02;
  ctx.lineWidth = 1;
  shape([at(-W - 0.1, -0.1, -D - 0.08), at(W + 0.1, -0.1, -D - 0.08), at(W + 0.1, -0.1, D + 0.08), at(-W - 0.1, -0.1, D + 0.08)], "#9f1239", "#fb7185");
  const STRIPS = 14;
  const page = (point, shade, lines) => {
    for (let i = 0; i < STRIPS; i++) {
      const a = point(i / STRIPS), b = point((i + 1) / STRIPS);
      const light = shade(i / STRIPS), color = `rgb(${light}, ${light * 0.955}, ${light * 0.86})`;
      shape([at(a[0], a[1], -D), at(b[0], b[1], -D), at(b[0], b[1], D), at(a[0], a[1], D)], color, color);
      if (lines && i > 1 && i < STRIPS - 1) {
        ctx.strokeStyle = "rgba(76, 29, 49, 0.42)";
        ctx.beginPath();
        for (let row = 0; row < 11; row++) {
          if (row % 4 === 3 && i > 8) continue; // the last line of a paragraph is short
          const z = -D * 0.78 + row * D * 0.155, p = at(a[0], a[1] + 0.006, z), q = at(b[0], b[1] + 0.006, z);
          ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
        }
        ctx.stroke();
      }
    }
  };
  const lift = (u) => 0.27 * Math.sin(Math.PI * Math.pow(u, 0.62));
  page((u) => [-W * u, lift(u)], (u) => 196 + 56 * Math.min(1, u * 2.4), true);
  page((u) => [W * u, lift(u)], (u) => 188 + 60 * Math.min(1, u * 2.1), true);
  // One page turning, right to left
  const turn = (t % 4.6) / 2.1;
  if (turn < 1) {
    const angle = ease(turn) * Math.PI, curl = Math.sin(angle) * 0.7;
    page((u) => {
      const bend = angle - curl * (1 - u) * 0.9;
      return [Math.cos(bend) * W * u, Math.sin(bend) * W * u * 0.92 + lift(u) * Math.abs(Math.cos(angle)) + 0.01];
    }, (u) => 210 + 42 * Math.abs(Math.cos(angle)) * (0.4 + u * 0.6), false);
  }

  // Loose letters, circling up
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const m of MOTES) {
    const p = (t * 0.075 + m.offset) % 1, angle = p * 5.2 + m.turn, r = 0.15 + p * 1.55;
    const [x, y] = at(Math.cos(angle) * r, 0.25 + p * 3.3, Math.sin(angle) * r * 0.7);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.6 + m.turn) * 0.5);
    ctx.globalAlpha = Math.sin(Math.PI * p) * 0.62;
    ctx.fillStyle = INKS[m.ink];
    ctx.font = `600 ${Math.max(9, size * m.size)}px "Fraunces Variable", Georgia, serif`;
    ctx.fillText(m.letter, 0, 0);
    ctx.restore();
  }

  // The word the letters come together to spell
  const n = Math.floor(t / CYCLE), s = t - n * CYCLE, word = WORDS[n % WORDS.length];
  const px = Math.min(size * 0.78, (w * 0.64) / word.length);
  ctx.font = `800 ${px}px "Fraunces Variable", Georgia, serif`;
  const widths = [...word].map((c) => ctx.measureText(c).width + px * 0.07);
  let x = w / 2 - widths.reduce((sum, v) => sum + v, 0) / 2;
  const y = h * 0.27;
  [...word].forEach((c, i) => {
    const tx = x + widths[i] / 2; x += widths[i];
    const come = ease((s - 0.25 - i * 0.13) / 1.25), go = ease((s - 5.2 - i * 0.1) / 1.1);
    if (!come || go >= 1) return;
    const swing = Math.sin(come * Math.PI) * size * (i % 2 ? 0.8 : -0.8);
    ctx.save();
    ctx.translate(gx + (tx - gx) * come + swing, gy + (y - gy) * come - go * size * 0.7 + Math.sin(t * 1.6 + i * 0.7) * 4);
    ctx.rotate((1 - come) * (i % 2 ? 2 : -2));
    ctx.scale(0.3 + come * 0.7, 0.3 + come * 0.7);
    ctx.globalAlpha = Math.min(1, come * 1.6) * (1 - go);
    ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 26;
    ctx.fillStyle = "#fff7e0";
    ctx.fillText(c, 0, 0);
    ctx.restore();
  });
}
export function BookCanvas({ className }) {
  return <canvas ref={useCanvas(drawBook)} className={className} aria-hidden="true" />;
}

// ─── The tense time machine ──────────────────────────────────────────────────

const VERBS = [
  { id: "write", base: "write", s: "writes", past: "wrote", pp: "written", ing: "writing", object: "a poem" },
  { id: "read", base: "read", s: "reads", past: "read", pp: "read", ing: "reading", object: "a story" },
  { id: "draw", base: "draw", s: "draws", past: "drew", pp: "drawn", ing: "drawing", object: "a map" },
  { id: "sing", base: "sing", s: "sings", past: "sang", pp: "sung", ing: "singing", object: "a song" },
  { id: "play", base: "play", s: "plays", past: "played", pp: "played", ing: "playing", object: "cricket" },
];
const PEOPLE = ["I", "She", "They"];
const TIMES = ["Past", "Present", "Future"];
const ASPECTS = ["Simple", "Continuous", "Perfect", "Perfect continuous"];
const FORMS = [["yes", "Statement"], ["no", "Negative"], ["ask", "Question"]];

// For each tense: when it happens, the rule, and when to use it
const TENSES = {
  "Past Simple": ["yesterday", "past form", "One finished action in the past."],
  "Present Simple": ["every day", "base form (+ s for he, she, it)", "A habit, or something that is always true."],
  "Future Simple": ["tomorrow", "will + base form", "Something that will happen later."],
  "Past Continuous": ["at 6 pm yesterday", "was / were + -ing", "In the middle of happening at a moment in the past."],
  "Present Continuous": ["right now", "am / is / are + -ing", "Happening at this very moment."],
  "Future Continuous": ["at 6 pm tomorrow", "will be + -ing", "In the middle of happening at a moment in the future."],
  "Past Perfect": ["before dinner yesterday", "had + past participle", "Finished before another moment in the past."],
  "Present Perfect": ["today", "have / has + past participle", "Already done, in a time that is not over yet."],
  "Future Perfect": ["by tomorrow evening", "will have + past participle", "It will be finished before a moment in the future."],
  "Past Perfect continuous": ["for an hour before dinner", "had been + -ing", "It had been going on for some time before a moment in the past."],
  "Present Perfect continuous": ["for an hour", "have / has been + -ing", "It started earlier and is still going on."],
  "Future Perfect continuous": ["for an hour by 7 pm", "will have been + -ing", "By a moment in the future, it will have gone on for some time."],
};

// The helping verbs and the main verb of a sentence
function verbFor(who, time, aspect, v) {
  const she = who === "She";
  const be = time === "Past" ? (who === "They" ? "were" : "was") : who === "I" ? "am" : she ? "is" : "are";
  const have = time === "Past" ? "had" : she ? "has" : "have";
  if (aspect === "Continuous") return { help: time === "Future" ? ["will", "be"] : [be], main: v.ing };
  if (aspect === "Perfect") return { help: time === "Future" ? ["will", "have"] : [have], main: v.pp };
  if (aspect === "Perfect continuous") return { help: [...(time === "Future" ? ["will", "have"] : [have]), "been"], main: v.ing };
  if (time === "Future") return { help: ["will"], main: v.base };
  return { help: [], main: time === "Past" ? v.past : she ? v.s : v.base, doing: time === "Past" ? "did" : she ? "does" : "do" };
}
function sentence(who, time, aspect, v, form) {
  let { help, main, doing } = verbFor(who, time, aspect, v);
  // Simple tenses borrow do, does or did to say no or to ask
  if (form !== "yes" && !help.length) { help = [doing]; main = v.base; }
  const [first, ...rest] = help;
  const word = (text, kind) => ({ text, kind });
  const words = form === "ask"
    ? [word(first, "help"), word(who === "I" ? "I" : who.toLowerCase(), "who"), ...rest.map((x) => word(x, "help"))]
    : [word(who, "who"), ...(first ? [word(first, "help")] : []), ...(form === "no" ? [word("not", "not")] : []), ...rest.map((x) => word(x, "help"))];
  words.push(word(main, "main"), word(v.object, "rest"), word(TENSES[`${time} ${aspect}`][0], "rest"));
  words[0] = { ...words[0], text: words[0].text[0].toUpperCase() + words[0].text.slice(1) };
  return words;
}

const MOMENT = { Past: 104, Present: 210, Future: 316 };
function TimeLine({ time, aspect }) {
  const x = MOMENT[time], long = aspect.includes("ontinuous"), done = aspect.startsWith("Perfect");
  const habit = time === "Present" && aspect === "Simple";
  return (
    <svg viewBox="0 0 420 132" className="sx-time" aria-hidden="true">
      <path d="M14 74H402" className="sx-time-line" /><path d="M396 67l10 7-10 7" className="sx-time-line" />
      {TIMES.map((name) => (
        <g key={name}>
          <circle cx={MOMENT[name]} cy="74" r="4" className="sx-time-stop" />
          <text x={MOMENT[name]} y="112" className={`sx-time-name${name === time ? " is-on" : ""}`}>{name === "Present" ? "Now" : name}</text>
        </g>
      ))}
      <g key={time + aspect} className="sx-time-mark">
        {habit && [48, 88, 128, 168, 210, 252, 292, 332, 372].map((v) => <circle key={v} cx={v} cy="74" r="8" />)}
        {!habit && !long && !done && <circle cx={x} cy="74" r="12" />}
        {long && !done && <rect x={x - 42} y="66" width="84" height="16" rx="8" />}
        {done && long && <rect x={x - 82} y="66" width="82" height="16" rx="8" />}
        {done && !long && <><circle cx={x - 62} cy="74" r="11" /><path d={`M${x - 62} 54q31 -30 62 -4`} className="sx-time-arrow" /></>}
        {(long || done) && <path d={`M${x} 40V92`} className="sx-time-flag" />}
      </g>
    </svg>
  );
}

function Choices({ label, options, value, onPick, className = "" }) {
  return (
    <div className="sx-row">
      <span>{label}</span>
      <div className={`sx-chips-pick ${className}`} role="group" aria-label={label}>
        {options.map(([id, name]) => <button key={id} type="button" aria-pressed={id === value} className={id === value ? "is-on" : ""} onClick={() => onPick(id)}>{name}</button>)}
      </div>
    </div>
  );
}
const same = (names) => names.map((name) => [name, name]);

export function TenseLab() {
  const [time, setTime] = useState("Past");
  const [aspect, setAspect] = useState("Continuous");
  const [who, setWho] = useState("She");
  const [verb, setVerb] = useState("write");
  const [form, setForm] = useState("yes");
  const words = sentence(who, time, aspect, VERBS.find((v) => v.id === verb), form);
  const [, rule, use] = TENSES[`${time} ${aspect}`];
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-tense">
          <p className="sx-tense-name">{time} {aspect.toLowerCase()}</p>
          <p className="sx-tense-line" aria-live="polite" key={words.map((x) => x.text).join(" ")}>
            {words.map((x, n) => <span key={n}><span className={`is-${x.kind}`} style={{ "--sd": `${n * 0.05}s` }}>{x.text}{n === words.length - 1 && (form === "ask" ? "?" : ".")}</span> </span>)}
          </p>
          <TimeLine time={time} aspect={aspect} />
          <ul className="sx-tense-key" aria-hidden="true"><li className="is-help">helping verb</li><li className="is-main">main verb</li></ul>
        </div>
      </div>
      <div className="sx-lab-controls">
        <Choices label="When" options={same(TIMES)} value={time} onPick={setTime} />
        <Choices label="Tense" options={same(ASPECTS)} value={aspect} onPick={setAspect} />
        <Choices label="Who" options={same(PEOPLE)} value={who} onPick={setWho} />
        <Choices label="Verb" options={VERBS.map((v) => [v.id, v.base])} value={verb} onPick={setVerb} />
        <Choices label="Form" options={FORMS} value={form} onPick={setForm} />
        <dl className="sx-readout is-one"><div><dt>The rule</dt><dd>{rule}</dd></div></dl>
        <p className="sx-note is-big">{use}</p>
      </div>
    </div>
  );
}

// ─── Be the examiner ─────────────────────────────────────────────────────────

// Wrong words are written [wrong|right|why]
const PAPERS = [
  {
    id: "dog", tab: "My dog Bruno", level: "Classes 3 to 5",
    text: "My dog Bruno [love|loves|One dog, so the verb takes an s: Bruno loves.] to play. Every morning he [run|runs|He, she and it take an s in the simple present.] to the gate and waits for me. He has [too|two|Two is the number. Too means also, or more than enough.] brown ears and a white tail. [yesterday|Yesterday|A sentence always starts with a capital letter.] he hid my shoe under the bed. I looked for it [everywhere|everywhere.|Two sentences ran into one. The first needs a full stop.] I was late for school!",
  },
  {
    id: "park", tab: "A day at Cubbon Park", level: "Classes 6 to 8",
    text: "Last Sunday, my family and [i|I|The word I is always a capital letter.] went to Cubbon Park. The weather was lovely, and we [carry|carried|The story is in the past, so every verb stays in the past.] our lunch in a basket. My brother brought his kite, but [it's|its|It's means it is. The tail belongs to the kite, so its.] tail was torn. We sat under a tree [wich|which|A silent h hides after the w.] was full of parrots. [Their|There|Their means belonging to them. There points to a place.] were many children playing near the pond. When it started to [rain|rain,|A comma closes the opening part: When it started to rain, we ran.] we ran to the car, laughing.",
  },
].map((paper) => ({
  ...paper,
  words: paper.text.split(/(\[[^\]]+\])|\s+/).filter(Boolean).map((piece) => {
    if (piece[0] !== "[") return { text: piece };
    const [text, right, why] = piece.slice(1, -1).split("|");
    return { text, right, why };
  }),
}));

export function MarkingLab() {
  const [paper, setPaper] = useState(PAPERS[1]);
  const [found, setFound] = useState([]);
  const [last, setLast] = useState(null);
  const wrong = paper.words.map((x, n) => (x.right ? n : -1)).filter((n) => n >= 0);
  const all = found.length === wrong.length;
  const start = (p) => { setPaper(p); setFound([]); setLast(null); };
  const tap = (n) => {
    setLast(n);
    if (paper.words[n].right && !found.includes(n)) setFound([...found, n]);
  };
  const word = last === null ? null : paper.words[last];
  return (
    <div className="sx-lab-box">
      <div className="sx-lab-graph">
        <div className="sx-paper">
          <p className="sx-paper-top"><span>{paper.tab}</span><b className={all ? "is-done" : ""}>{found.length}/{wrong.length}</b></p>
          <p className="sx-paper-text">
            {paper.words.map((x, n) => (
              <span key={`${paper.id}-${n}`}>
                <button type="button" onClick={() => tap(n)} className={found.includes(n) ? "is-wrong" : n === last ? "is-fine" : ""}>
                  {found.includes(n) ? <><s>{x.text}</s><ins>{x.right}</ins></> : x.text}
                </button>{" "}
              </span>
            ))}
          </p>
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-places is-cells" role="group" aria-label="Which page to mark">
          {PAPERS.map((p) => <button key={p.id} type="button" aria-pressed={p === paper} className={p === paper ? "is-on" : ""} onClick={() => start(p)}>{p.tab}<small>{p.level}</small></button>)}
        </div>
        <p className="sx-equation is-rule">{all ? "All found. You mark like an examiner." : `${wrong.length} mistakes are hiding here`}</p>
        <div className="sx-pips" aria-hidden="true">{wrong.map((n, i) => <i key={n} className={i < found.length ? "is-on" : ""} />)}</div>
        <p className="sx-note is-big" aria-live="polite">
          {!word ? "Tap a word you think is wrong. The red pen does the rest."
            : word.right ? <><b>{word.text} → {word.right}</b><br />{word.why}</>
              : <><b>{word.text}</b><br />Nothing wrong with this one. Keep looking.</>}
        </p>
        <div className="sx-buttons is-small">
          {!all && <button type="button" className="sx-shuffle" onClick={() => { setFound(wrong); setLast(null); }}>Show me all of them</button>}
          {found.length > 0 && <button type="button" className="sx-shuffle" onClick={() => start(paper)}>Start again</button>}
        </div>
      </div>
    </div>
  );
}

// ─── One small mark ──────────────────────────────────────────────────────────

// {…} is the part that changes
const MARKS = [
  { id: "comma", tab: "The comma", sides: [
    { name: "Without the comma", line: "Let’s eat{} Grandma!", means: "Grandma is on the menu. Run, Grandma!" },
    { name: "With the comma", line: "Let’s eat{,} Grandma!", means: "Lunch is ready, and we are calling Grandma to the table." }],
  rule: "Use a comma to set apart the name of the person you are speaking to." },
  { id: "apostrophe", tab: "The apostrophe", sides: [
    { name: "Before the s", line: "The student{’}s books are on the table.", means: "One student owns all the books." },
    { name: "After the s", line: "The students{’} books are on the table.", means: "The books belong to two or more students." }],
  rule: "One owner: add ’s. More than one owner ending in s: add only the apostrophe." },
  { id: "quotes", tab: "Quotation marks", sides: [
    { name: "The teacher speaks", line: "The teacher said{, “T}he student is late.{”}", means: "The student is late. The teacher is talking." },
    { name: "The student speaks", line: "{“}The teacher{,”} said the student{, “}is late.{”}", means: "The teacher is late. The student is talking." }],
  rule: "Quotation marks go around the exact words a person says, and nothing else." },
  { id: "only", tab: "The word only", sides: [
    { name: "Only first", line: "{Only} Meera ate the mango.", means: "Nobody else ate it. Just Meera." },
    { name: "Only later", line: "Meera ate {only} the mango.", means: "Meera ate nothing else. Just the mango." }],
  rule: "Put only right next to the word it is about." },
];

export function MarksLab() {
  const [mark, setMark] = useState(MARKS[0]);
  const [side, setSide] = useState(0);
  const now = mark.sides[side];
  return (
    <div className="sx-lab-box is-wide">
      <div className="sx-lab-graph">
        <div className="sx-quip" aria-live="polite">
          <p className="sx-quip-line" key={mark.id + side}>{now.line.split(/[{}]/).map((part, n) => (n % 2 ? <mark key={n}>{part}</mark> : part))}</p>
          <p className="sx-quip-means"><span>It means</span>{now.means}</p>
        </div>
      </div>
      <div className="sx-lab-controls">
        <div className="sx-chips-pick" role="group" aria-label="Pick a mark">
          {MARKS.map((m) => <button key={m.id} type="button" aria-pressed={m === mark} className={m === mark ? "is-on" : ""} onClick={() => { setMark(m); setSide(0); }}>{m.tab}</button>)}
        </div>
        <div className="sx-places is-cells" role="group" aria-label="Which sentence">
          {mark.sides.map((s, n) => <button key={s.name} type="button" aria-pressed={n === side} className={n === side ? "is-on" : ""} onClick={() => setSide(n)}>{s.name}</button>)}
        </div>
        <p className="sx-note is-big">{mark.rule}</p>
      </div>
    </div>
  );
}
