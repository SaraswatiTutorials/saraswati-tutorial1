import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Phone, RotateCcw, SquarePen } from "lucide-react";
import { CONTACT, CallLink, EnquiryLink, ParentPhoto, ParentShell, RichText, WhatsAppLink, otherParentPages } from "../../components/parents/shared";
import { PARENT_PAGES } from "../../seo/parents";
import "../../styles/parents/boardgame.css";

// How It Works: a board game. The seven steps are squares on a winding track between Start
// and Finish; the dice moves the pawn one square at a time (no step is ever skipped), and a
// card shows what you do and what we do at that square. The rule book below lists them all.

const page = PARENT_PAGES["/how-it-works"];
const STEPS = page.steps;
// Squares on a 3 × 3 board, in the order the track runs (it turns at the end of each row)
const TRACK = [
  { col: 0, row: 0 }, { col: 1, row: 0 }, { col: 2, row: 0 },
  { col: 2, row: 1 }, { col: 1, row: 1 }, { col: 0, row: 1 },
  { col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 },
];
// Square 0 is Start, 1 to 7 are the steps, 8 is Finish
const SQUARES = [{ id: "start", mark: "Start" }, ...STEPS, { id: "finish", mark: "Finish" }];
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// What to do next, on the card for each step
const CARD_LINKS = {
  ask: { to: "/find-a-tutor", label: "Write what your child needs" },
  shortlist: { to: "/parent-faqs", label: "What the profiles show" },
  demo: { to: "/parent-enquiry", label: "Book the free demo" },
  confirm: { to: "/plans-and-fees", label: "See the monthly fee" },
  classes: { to: "/parent-dashboard", label: "See the Parents Dashboard" },
  tests: { to: "/plans-and-fees", label: "Compare the plans" },
  adjust: { to: "/terms-conditions", label: "Read the terms" },
};

function Die({ face, rolling }) {
  return (
    <span className={`bg-die${rolling ? " is-rolling" : ""}`} aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => <i key={index} className={PIPS[face].includes(index) ? "is-pip" : ""} />)}
    </span>
  );
}

function Game() {
  const [at, setAt] = useState(0);
  const [face, setFace] = useState(1);
  const [rolling, setRolling] = useState(false);
  const square = SQUARES[at];
  const step = at > 0 && at < 8 ? STEPS[at - 1] : null;
  const roll = () => {
    if (rolling) return;
    if (at === 8) {
      setAt(0);
      return;
    }
    setRolling(true);
    setFace(1 + Math.floor(Math.random() * 6));
    setTimeout(() => {
      setRolling(false);
      setAt((spot) => Math.min(8, spot + 1));
    }, 600);
  };
  const pawn = TRACK[at];
  const link = step && CARD_LINKS[step.id];

  return (
    <section className="bg-game" aria-labelledby="bg-game-title">
      <div className="bg-wrap">
        <h2 id="bg-game-title" className="bg-heading">Play it through</h2>
        <p className="bg-lead">Every roll moves one square: in this game, no step is ever skipped.</p>
        <div className="bg-game-grid">
          <div className="bg-board">
            <ol className="bg-track">
              {SQUARES.map((item, index) => (
                <li key={item.id} style={{ gridColumn: TRACK[index].col + 1, gridRow: TRACK[index].row + 1 }} className={`bg-square is-${index === 0 ? "start" : index === 8 ? "finish" : `c${index % 4}`}${index === at ? " is-here" : ""}${index < at ? " is-done" : ""}`}>
                  <button type="button" onClick={() => setAt(index)} aria-current={index === at ? "step" : undefined}>
                    <span className="bg-num">{index === 0 ? "GO" : index === 8 ? "★" : index}</span>
                    <span className="bg-mark">{item.mark}</span>
                  </button>
                </li>
              ))}
            </ol>
            <span className="bg-pawn" style={{ "--x": pawn.col, "--y": pawn.row }} aria-hidden="true">
              <svg key={at} viewBox="0 0 40 56"><circle cx="20" cy="13" r="10" /><path d="M11 25h18l5 25H6z" /><rect x="3" y="48" width="34" height="7" rx="3" /></svg>
            </span>
          </div>

          <div className="bg-side">
            <button type="button" className="bg-roll" onClick={roll} disabled={rolling}>
              {at === 8 ? <RotateCcw aria-hidden="true" /> : <Die face={face} rolling={rolling} />}
              <span>{at === 8 ? "Play again" : at === 0 ? "Roll to start" : "Roll the dice"}</span>
            </button>
            <article className={`bg-card is-${at === 0 ? "start" : at === 8 ? "finish" : `c${at % 4}`}`} key={square.id} aria-live="polite">
              {step ? (
                <>
                  <p className="bg-card-top">Step {at} of 7 · {step.mark}</p>
                  <h3>{step.title}</h3>
                  <dl>
                    <div><dt>You</dt><dd><RichText text={step.you} /></dd></div>
                    <div><dt>We</dt><dd><RichText text={step.we} /></dd></div>
                  </dl>
                  {link && <Link to={link.to} className="bg-card-link">{link.label} →</Link>}
                </>
              ) : at === 0 ? (
                <>
                  <p className="bg-card-top">Start</p>
                  <h3>Seven squares to regular classes</h3>
                  <p>Roll the dice, or tap any square on the board, to see what happens there.</p>
                </>
              ) : (
                <>
                  <p className="bg-card-top">Finish</p>
                  <h3>Classes every week, and every one logged</h3>
                  <p>That's the whole game. The first move is yours.</p>
                  <EnquiryLink className="bg-button">Make the first move</EnquiryLink>
                </>
              )}
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HowItWorksPage() {
  return (
    <ParentShell page={page} look="bg" photo="tutor-home">
      <header className="bg-hero">
        <div className="bg-wrap bg-hero-grid">
          <div className="bg-box">
            <p className="bg-box-top"><span>Ages: every parent</span><span>Players: you and us</span></p>
            <h1>{page.h1}</h1>
            <p className="bg-box-sub">The tuition game, from enquiry to classes</p>
            <p className="bg-intro">{page.intro}</p>
            <div className="bg-actions">
              <a href="#bg-game-title" className="bg-button">Play it through</a>
              <EnquiryLink className="bg-plain">Skip to the enquiry form</EnquiryLink>
            </div>
          </div>
          <figure className="bg-photo">
            <ParentPhoto name={page.photo} priority sizes="(min-width: 980px) 390px, 86vw" />
            <figcaption>Every match starts with a demo class</figcaption>
          </figure>
        </div>
      </header>

      <Game />

      <section className="bg-rules" aria-labelledby="bg-rules-title">
        <div className="bg-wrap">
          <div className="bg-rulebook">
            <h2 id="bg-rules-title">The rule book</h2>
            <ol>
              {STEPS.map((step, index) => (
                <li key={step.id}>
                  <span className={`bg-rule-num is-c${(index + 1) % 4}`}>{index + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p><b>You:</b> <RichText text={step.you} /></p>
                    <p><b>We:</b> <RichText text={step.we} /></p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-pieces" aria-labelledby="bg-pieces-title">
        <div className="bg-wrap bg-pieces-grid">
          <div>
            <h2 id="bg-pieces-title" className="bg-heading">{page.ready.heading}</h2>
            <ul className="bg-tokens">
              {page.ready.list.map((item, index) => <li key={item} className={`is-c${(index + 1) % 4}`}>{item}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="bg-heading">Make the first move</h2>
            <ul className="bg-starts">
              <li><EnquiryLink className="bg-start"><SquarePen aria-hidden="true" /><span><b>Enquiry form</b><small>A few minutes, any time</small></span></EnquiryLink></li>
              <li><CallLink className="bg-start"><Phone aria-hidden="true" /><span><b>Call us</b><small>{CONTACT.phones[0].label}</small></span></CallLink></li>
              <li><WhatsAppLink className="bg-start"><MessageCircle aria-hidden="true" /><span><b>WhatsApp</b><small>Send your child's class and board</small></span></WhatsAppLink></li>
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-faqs" aria-labelledby="bg-faqs-title">
        <div className="bg-wrap">
          <h2 id="bg-faqs-title" className="bg-heading">Questions about the rules</h2>
          <div className="bg-faq-list">
            {page.faqs.map((faq) => (
              <details key={faq.q}>
                <summary>{faq.q}</summary>
                <p><RichText text={faq.a} /></p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <nav className="bg-more" aria-label="More for parents">
        <div className="bg-wrap">
          <ul>
            {otherParentPages(page.path).map((link, index) => (
              <li key={link.to} className={`is-c${(index + 1) % 4}`}><Link to={link.to}><b>{link.title}</b><small>{link.text}</small></Link></li>
            ))}
          </ul>
        </div>
      </nav>
    </ParentShell>
  );
}
