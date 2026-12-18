import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Layers, LayoutGrid, Mail, MessageCircle, Phone, RotateCcw, Search, Shuffle } from "lucide-react";
import { CONTACT, CallLink, LoginLink, RegisterLink, RichText, TutorPhoto, TutorShell, WhatsAppLink, otherTutorPages, plainText } from "../../components/tutors/shared";
import { TUTOR_PAGES } from "../../seo/tutors";
import "../../styles/tutors/cards.css";

// Tutor FAQs: a box of revision cards on a cutting mat. Each question is on the front of a
// card and its answer on the back. Coloured dividers sort the cards, and a search finds the rest.
// Every answer stays in the page, so search engines and AI tools can read them all.

const page = TUTOR_PAGES["/tutor-faqs"];
const TABS = [{ id: "all", label: "All" }, ...page.topics];
const countOf = (id) => page.faqs.filter((faq) => id === "all" || faq.topic === id).length;
const labelOf = (id) => page.topics.find((topic) => topic.id === id).label;
const numberOf = (index) => String(index + 1).padStart(2, "0");

// A card leans towards the mouse, as if lifted at that corner. Only for a mouse.
const TILT = 7;
function tilt(event) {
  if (event.pointerType !== "mouse") return;
  const box = event.currentTarget.getBoundingClientRect();
  const across = (event.clientX - box.left) / box.width - 0.5;
  const down = (event.clientY - box.top) / box.height - 0.5;
  event.currentTarget.style.setProperty("--tilt-x", `${(-down * TILT).toFixed(2)}deg`);
  event.currentTarget.style.setProperty("--tilt-y", `${(across * TILT).toFixed(2)}deg`);
}
function untilt(event) {
  event.currentTarget.style.removeProperty("--tilt-x");
  event.currentTarget.style.removeProperty("--tilt-y");
}

function Hero() {
  return (
    <header className="rv-hero">
      <div className="rv-wrap rv-hero-grid">
        <div className="rv-stack">
          <div className="rv-under is-first" aria-hidden="true" />
          <div className="rv-under is-second" aria-hidden="true" />
          <div className="rv-top">
            <span className="rv-hole" aria-hidden="true" />
            <p className="rv-kicker"><span>For tutors</span><span>{page.faqs.length} cards</span></p>
            <h1>{page.h1}</h1>
            <p className="rv-intro">
              Questions tutors ask before they register. Turn a card over to read its answer. If yours isn't here, call or WhatsApp <CallLink className="rv-link" /> or <CallLink index={1} className="rv-link" />.
            </p>
            <div className="rv-actions">
              <a href="#cards" className="rv-button">Open the cards</a>
              <RegisterLink className="rv-plain" />
            </div>
          </div>
          <svg className="rv-ring" viewBox="0 0 44 60" aria-hidden="true"><path d="M30 40C31 14 8 4 6 30c-1 9 2 16 6 20" /><path d="M30 40C31 14 8 4 6 30c-1 9 2 16 6 20" /></svg>
        </div>
        <figure className="rv-photo">
          <span className="rv-clip" aria-hidden="true" />
          <TutorPhoto name={page.photo} priority sizes="(min-width: 980px) 380px, 84vw" />
          <figcaption>Read them before you register.</figcaption>
        </figure>
      </div>
    </header>
  );
}

// One card. The front holds the question, the back the answer. When the card is turned
// with the keyboard, focus moves to the other side, so Enter turns it back again.
function Card({ faq, index, hidden, turned, onTurn }) {
  const front = useRef(null);
  const back = useRef(null);
  const id = `rv-answer-${index + 1}`;
  const turn = (toBack, event) => {
    onTurn();
    // detail is 0 for Enter or Space, and the click count for a mouse or a finger
    if (event.detail === 0) requestAnimationFrame(() => (toBack ? back : front).current?.focus());
  };
  return (
    <li className={`rv-card is-${faq.topic} ${turned ? "is-turned" : ""}`} hidden={hidden} onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="rv-inner">
        <div className="rv-face rv-front">
          <p className="rv-meta"><span>Q.{numberOf(index)}</span><span>{labelOf(faq.topic)}</span></p>
          <h3><button ref={front} type="button" aria-expanded={turned} aria-controls={id} onClick={(event) => turn(true, event)}>{faq.q}</button></h3>
          <p className="rv-hint" aria-hidden="true"><RotateCcw /> Turn over</p>
        </div>
        <div className="rv-face rv-back" id={id}>
          <p className="rv-meta"><span>A.{numberOf(index)}</span><span>{labelOf(faq.topic)}</span></p>
          <p className="rv-back-q">{faq.q}</p>
          <p className="rv-answer"><RichText text={faq.a} linkClassName="rv-link" /></p>
          <button ref={back} type="button" className="rv-turn-back" onClick={(event) => turn(false, event)}><RotateCcw aria-hidden="true" /> Turn back</button>
        </div>
      </div>
    </li>
  );
}

// Revise one card at a time, as with a real pack: read it, turn it over, then the next.
// The arrow keys move between cards too.
function Deck({ faqs, onClose }) {
  const [order, setOrder] = useState(() => faqs.map((_, index) => index));
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [deals, setDeals] = useState(0);
  const box = useRef(null);
  const total = order.length;
  const done = at === total;
  const faq = done ? null : faqs[order[at]];
  const number = faq ? page.faqs.indexOf(faq) : 0;
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const go = (step) => { setOpen(false); setAt((now) => Math.min(total, Math.max(0, now + step))); };
  const shuffle = () => {
    const next = [...order];
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    setAt(0);
    setOpen(false);
    setDeals((count) => count + 1);
  };
  const onKeyDown = (event) => {
    if (event.key === "ArrowRight" && !done) { event.preventDefault(); go(1); }
    if (event.key === "ArrowLeft" && at > 0) { event.preventDefault(); go(-1); }
  };
  // A tap on the card turns it, unless it was on a link in the answer
  const flip = (event) => { if (!event.target.closest("a")) setOpen((now) => !now); };

  return (
    <div ref={box} tabIndex={-1} className="rv-deck" role="region" aria-label="Revise one card at a time" onKeyDown={onKeyDown}>
      <div className="rv-deck-top">
        <p aria-live="polite">{done ? `All ${total} cards read` : `Card ${at + 1} of ${total}`}</p>
        <div className="rv-progress" aria-hidden="true"><span style={{ width: `${(at / total) * 100}%` }} /></div>
        <div className="rv-deck-tools">
          <button type="button" onClick={shuffle}><Shuffle aria-hidden="true" /> Shuffle</button>
          <button type="button" onClick={onClose}><LayoutGrid aria-hidden="true" /> Show all cards</button>
        </div>
      </div>
      <div className={`rv-deck-stage ${done ? "is-done" : ""}`}>
        {done ? (
          <div className="rv-deck-done">
            <p className="rv-deck-big">Well done!</p>
            <p>You have read all {total} {total === 1 ? "card" : "cards"}. Ready to teach with us?</p>
            <div className="rv-actions">
              <RegisterLink className="rv-button" />
              <button type="button" className="rv-plain" onClick={shuffle}>Shuffle and go again</button>
            </div>
          </div>
        ) : (
          <div key={`${deals}-${at}`} className={`rv-card rv-deck-card is-${faq.topic} ${open ? "is-turned" : ""}`}>
            <div className="rv-inner">
              <div className="rv-face rv-front" onClick={flip}>
                <p className="rv-meta"><span>Q.{numberOf(number)}</span><span>{labelOf(faq.topic)}</span></p>
                <p className="rv-deck-q">{faq.q}</p>
                <p className="rv-hint" aria-hidden="true"><RotateCcw /> Tap the card to turn it over</p>
              </div>
              <div className="rv-face rv-back" onClick={flip}>
                <p className="rv-meta"><span>A.{numberOf(number)}</span><span>{labelOf(faq.topic)}</span></p>
                <p className="rv-back-q">{faq.q}</p>
                <p className="rv-answer"><RichText text={faq.a} linkClassName="rv-link" /></p>
              </div>
            </div>
          </div>
        )}
      </div>
      {!done && (
        <div className="rv-deck-nav">
          <button type="button" className="rv-step" onClick={() => go(-1)} disabled={at === 0}><ArrowLeft aria-hidden="true" /> Back</button>
          <button type="button" className="rv-button" onClick={() => setOpen((now) => !now)}>{open ? "Show the question" : "Show the answer"}</button>
          <button type="button" className="rv-step" onClick={() => go(1)}>{at === total - 1 ? "Finish" : "Next"} <ArrowRight aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}

function CardBox() {
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const [turned, setTurned] = useState(() => new Set());
  const [deck, setDeck] = useState(false);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (faq) => (topic === "all" || faq.topic === topic) && words.every((word) => `${faq.q} ${plainText(faq.a)}`.toLowerCase().includes(word));
  const shown = page.faqs.filter(matches);
  const allTurned = shown.length > 0 && shown.every((faq) => turned.has(faq.q));
  const turnOne = (q) => setTurned((now) => { const next = new Set(now); if (next.has(q)) next.delete(q); else next.add(q); return next; });
  const turnAll = () => setTurned((now) => { const next = new Set(now); shown.forEach((faq) => (allTurned ? next.delete(faq.q) : next.add(faq.q))); return next; });

  return (
    <section id="cards" className="rv-box" aria-labelledby="rv-box-title">
      <div className="rv-wrap">
        <h2 id="rv-box-title">Questions and answers</h2>
        <div className="rv-tools">
          <div className="rv-tabs" role="group" aria-label="Show the questions about">
            {TABS.map((tab) => (
              <button key={tab.id} type="button" className={`rv-tab is-${tab.id}`} aria-pressed={topic === tab.id} onClick={() => setTopic(tab.id)}>
                {tab.label}<span>{countOf(tab.id)}</span>
              </button>
            ))}
          </div>
          <label className="rv-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search the questions</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search: documents, online, pay" />
          </label>
        </div>
        <div className="rv-status">
          <p aria-live="polite">{shown.length === page.faqs.length ? `${page.faqs.length} cards` : `${shown.length} of ${page.faqs.length} cards`}</p>
          <div className="rv-status-tools">
            {!deck && <button type="button" onClick={turnAll} disabled={!shown.length}><RotateCcw aria-hidden="true" />{allTurned ? "Turn them all back" : "Turn them all over"}</button>}
            <button type="button" className={deck ? "" : "is-strong"} onClick={() => setDeck((now) => !now)} disabled={!shown.length}>
              {deck ? <LayoutGrid aria-hidden="true" /> : <Layers aria-hidden="true" />}{deck ? "Show all cards" : "Revise one by one"}
            </button>
          </div>
        </div>
        {deck && shown.length > 0 && <Deck key={`${topic} ${query}`} faqs={shown} onClose={() => setDeck(false)} />}
        <ol className="rv-cards" hidden={deck && shown.length > 0}>
          {page.faqs.map((faq, index) => <Card key={faq.q} faq={faq} index={index} hidden={!matches(faq)} turned={turned.has(faq.q)} onTurn={() => turnOne(faq.q)} />)}
        </ol>
        {shown.length === 0 && (
          <p className="rv-empty">No card says that. Call or WhatsApp <CallLink className="rv-link" />, and we will answer it.</p>
        )}
      </div>
    </section>
  );
}

function Ask() {
  return (
    <section className="rv-ask">
      <div className="rv-wrap">
        <h2>Still have a question?</h2>
        <p className="rv-lead">Ask us before you register. We answer tutors on the phone, on WhatsApp and by email.</p>
        <ul className="rv-ways">
          <li className="is-joining">
            <Phone aria-hidden="true" />
            <h3>Call</h3>
            <p><CallLink className="rv-link" /><br /><CallLink index={1} className="rv-link" /></p>
          </li>
          <li className="is-students">
            <MessageCircle aria-hidden="true" />
            <h3>WhatsApp</h3>
            <p><WhatsAppLink className="rv-link">{CONTACT.phones[0].label}</WhatsAppLink></p>
          </li>
          <li className="is-pay">
            <Mail aria-hidden="true" />
            <h3>Email</h3>
            <p><a href={`mailto:${CONTACT.email}`} className="rv-link">{CONTACT.email}</a></p>
          </li>
        </ul>
      </div>
    </section>
  );
}

function End() {
  return (
    <section className="rv-end">
      <div className="rv-wrap">
        <div className="rv-end-card">
          <p className="rv-kicker"><span>Last card</span><span>For tutors</span></p>
          <h2>Ready to teach with us?</h2>
          <p>Registration takes a few minutes. Keep your photo and ID proof ready.</p>
          <div className="rv-actions">
            <RegisterLink className="rv-button" />
            <LoginLink className="rv-plain">Already registered? Log in</LoginLink>
          </div>
        </div>
        <nav aria-label="More for tutors" className="rv-more">
          {otherTutorPages(page.path).map((item) => (
            <Link key={item.path} to={item.path}>
              <b>{item.linkLabel}</b>
              <span>{item.menuText}</span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

export default function TutorFaqsPage() {
  return (
    <TutorShell page={page} look="rv">
      <Hero />
      <CardBox />
      <Ask />
      <End />
    </TutorShell>
  );
}
