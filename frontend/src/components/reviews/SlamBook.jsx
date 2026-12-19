// Reviews as a school slam book: the book friends pass around at the end of school, one page
// each. The first page holds everyone's signature (tap one to open that page), then come the
// parents, the students, and a blank page the visitor can write and send to us on WhatsApp.
// Every page stays in the HTML, so search engines and AI tools can read them all.
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import WhatsAppIcon from "../WhatsAppIcon";
import Doodle from "./Doodle";
import { CONTACT } from "../../seo/site";
import { trackEvent } from "../../utils/analytics";
import "../../styles/slambook.css";

const INKS = ["Blue", "Red", "Green", "Purple"];
const HANDS = 3;
const MAX_WORDS = 280;

// Each writer gets their own pen and handwriting
const penOf = (index) => `sb-ink-${index % INKS.length} sb-hand-${index % HANDS}`;
const shortRole = (review) => [review.by === "student" ? "Student" : "Parent", [review.childClass, review.board].filter(Boolean).join(" "), review.area].filter(Boolean).join(", ");

const STARTERS = {
  parent: ["In the demo class, ", "What changed for my child is ", "I would tell other parents "],
  student: ["Before tuition, I was stuck on ", "Now I can ", "The best thing about my tutor is "],
};

function Facts({ review, index }) {
  const rows = [
    ["Name", review.name],
    ["I am a", review.by],
    ["Class", review.childClass],
    ["Board", review.board],
    ["Subject", review.subject],
    ["Area", review.area],
  ].filter(([, value]) => value);
  return (
    <div className={`sb-facts ${penOf(index)}`}>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Doodle name={review.doodle} className="sb-doodle" />
    </div>
  );
}

function Words({ review, index }) {
  return (
    <figure className={`sb-words ${penOf(index)}`}>
      <p className="sb-print">In my words</p>
      <blockquote>{review.text}</blockquote>
      <figcaption>
        <span className="sb-sign">{review.name}</span>
        <span className="sb-role">{shortRole(review)}</span>
      </figcaption>
    </figure>
  );
}

function Signatures({ reviews, onOpen }) {
  return (
    <div className="sb-signatures">
      <p className="sb-print">Signed by. Tap a name to open the page.</p>
      <ul>
        {reviews.map((review, index) => (
          <li key={review.name}>
            <button type="button" className={penOf(index)} onClick={() => onOpen(index + 1)}>{review.name}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BookLabel() {
  return (
    <div className="sb-inside">
      <dl className="sb-label">
        <div><dt>Name</dt><dd>Saraswati Tutorials</dd></div>
        <div><dt>Subject</dt><dd>Beyond tuition</dd></div>
        <div><dt>Pages by</dt><dd>Parents and students</dd></div>
      </dl>
    </div>
  );
}

const reviewMessage = ({ by, name, childClass, words }) => [
  "A page for your slam book:",
  `I am a: ${by}`,
  name.trim() && `Name: ${name.trim()}`,
  childClass.trim() && `Class: ${childClass.trim()}`,
  `In my words: ${words.trim()}`,
].filter(Boolean).join("\n");

// Nothing is saved or sent from here: the link opens the visitor's own WhatsApp with the text.
function YourPage({ page, change, wordsRef }) {
  const [hint, setHint] = useState(false);
  const ready = page.words.trim().length > 0;
  return (
    <div className={`sb-yours sb-hand-0 sb-ink-${page.ink}`}>
      <div className="sb-yours-top">
        <div className="sb-who" role="group" aria-label="I am a">
          {["parent", "student"].map((by) => (
            <button key={by} type="button" aria-pressed={page.by === by} onClick={() => change({ by })}>{by === "parent" ? "Parent" : "Student"}</button>
          ))}
        </div>
        <div className="sb-pens" role="group" aria-label="Pen colour">
          {INKS.map((ink, index) => (
            <button key={ink} type="button" className={`sb-ink-${index}`} aria-pressed={page.ink === index} aria-label={`${ink} pen`} onClick={() => change({ ink: index })}><span /></button>
          ))}
        </div>
      </div>
      <div className="sb-line">
        <label htmlFor="sb-name">Name</label>
        <input id="sb-name" value={page.name} maxLength={40} autoComplete="off" placeholder="First name is enough" onChange={(event) => change({ name: event.target.value })} />
      </div>
      <div className="sb-line">
        <label htmlFor="sb-class">Class</label>
        <input id="sb-class" value={page.childClass} maxLength={30} autoComplete="off" placeholder="Class 8, CBSE" onChange={(event) => change({ childClass: event.target.value })} />
      </div>
      <label className="sb-print" htmlFor="sb-own-words">In my words</label>
      <textarea id="sb-own-words" ref={wordsRef} value={page.words} maxLength={MAX_WORDS} aria-describedby="sb-note" onChange={(event) => { setHint(false); change({ words: event.target.value }); }} />
      <p id="sb-note" className="sb-note" role="status">{hint ? "Write a line first, then send it." : "Opens in your WhatsApp. Nothing is published from here."}</p>
      {ready ? (
        <a className="sb-send" href={`${CONTACT.whatsapp}?text=${encodeURIComponent(reviewMessage(page))}`} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")}><WhatsAppIcon /> Send my page</a>
      ) : (
        <button type="button" className="sb-send" onClick={() => { setHint(true); wordsRef.current?.focus(); }}><WhatsAppIcon /> Send my page</button>
      )}
    </div>
  );
}

function Starters({ by, onPick }) {
  return (
    <div className="sb-starters">
      <p className="sb-blank">This page is yours.</p>
      <p className="sb-print">Not sure how to begin? Pick a line and finish it.</p>
      <ul>
        {STARTERS[by].map((line) => <li key={line}><button type="button" onClick={() => onPick(line)}>{line.trim()}…</button></li>)}
      </ul>
    </div>
  );
}

// heading: "h2" inside a page, "h1" on /testimonials
export default function SlamBook({ reviews, heading: Heading = "h2", className = "" }) {
  const last = reviews.length + 1;
  const [{ at, from }, setPlace] = useState({ at: 0, from: 0 });
  const [page, setPage] = useState({ by: "parent", name: "", childClass: "", words: "", ink: 0 });
  const wordsRef = useRef(null);
  const touch = useRef(null);

  const change = (part) => setPage((current) => ({ ...current, ...part }));
  const open = (next) => setPlace((place) => ({ at: Math.max(0, Math.min(last, next)), from: place.at }));
  const firstStudent = reviews.findIndex((review) => review.by === "student") + 1;
  const parts = [
    { label: "Signatures", start: 0 },
    ...(reviews.some((review) => review.by === "parent") ? [{ label: "Parents", start: 1 }] : []),
    ...(firstStudent ? [{ label: "Students", start: firstStudent }] : []),
    { label: "Your page", start: last },
  ];
  const part = parts.filter((item) => item.start <= at).length - 1;

  const left = (spread) => {
    if (spread === 0) return <BookLabel />;
    if (spread === last) return <Starters by={page.by} onPick={(line) => { change({ words: line }); wordsRef.current?.focus(); }} />;
    return <Facts review={reviews[spread - 1]} index={spread - 1} />;
  };
  const right = (spread) => {
    if (spread === 0) return <Signatures reviews={reviews} onOpen={open} />;
    if (spread === last) return <YourPage page={page} change={change} wordsRef={wordsRef} />;
    return <Words review={reviews[spread - 1]} index={spread - 1} />;
  };
  const side = (spread, name, children, extra = "") => (
    <div className={`sb-page sb-${name} sb-tint-${spread === 0 ? `cover-${name}` : spread % 4} ${extra}`} inert={spread === at ? undefined : ""}>{children}</div>
  );

  // A jump over many pages turns them one after another
  const turning = Math.abs(at - from);
  const gap = turning > 1 ? Math.min(80, 480 / turning) : 0;
  const delayOf = (leaf) => {
    if (leaf >= from && leaf < at) return (leaf - from) * gap;
    if (leaf >= at && leaf < from) return (from - 1 - leaf) * gap;
    return 0;
  };

  const onTouchStart = (event) => {
    const point = event.touches[0];
    touch.current = event.target.closest("input, textarea") ? null : { x: point.clientX, y: point.clientY };
  };
  const onTouchEnd = (event) => {
    if (!touch.current) return;
    const point = event.changedTouches[0];
    const x = point.clientX - touch.current.x;
    const y = point.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) open(x < 0 ? at + 1 : at - 1);
  };

  const pageName = at === 0 ? "Signatures" : at === last ? "Your page" : reviews[at - 1].name;

  return (
    <section id="reviews" className={`sb ${className}`} data-own-colors>
      <div className="sb-wrap">
        <div className="sb-head">
          <Heading>What parents and students say</Heading>
          <p>Remember the slam book that went around on the last day of school? This one is ours. Turn the pages, or write your own.</p>
        </div>

        <div className="sb-set">
          <nav className="sb-flags" aria-label="Parts of the slam book">
            {parts.map((item, index) => (
              <button key={item.label} type="button" aria-current={index === part ? "true" : undefined} onClick={() => open(item.start)}>{item.label}</button>
            ))}
          </nav>
          <div className="sb-cover" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="sb-book">
              {side(0, "left", left(0), "is-base")}
              {Array.from({ length: last }, (_, leaf) => (
                <div key={leaf} className={`sb-leaf${at > leaf ? " is-turned" : ""}`} style={{ "--z": at > leaf ? leaf + 1 : last - leaf, "--wait": `${delayOf(leaf)}ms` }}>
                  {side(leaf, "right", right(leaf))}
                  {side(leaf + 1, "left", left(leaf + 1), "is-back")}
                </div>
              ))}
              {side(last, "right", right(last), "is-base")}
            </div>
          </div>
        </div>

        <div className="sb-turn">
          <button type="button" onClick={() => open(at - 1)} disabled={at === 0}><ArrowLeft aria-hidden="true" /> Back</button>
          <p aria-live="polite"><b>{pageName}</b> <span>Page {at + 1} of {last + 1}</span></p>
          <button type="button" onClick={() => open(at + 1)} disabled={at === last}>Next <ArrowRight aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}
