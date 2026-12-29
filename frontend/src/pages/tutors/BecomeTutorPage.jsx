import PhotoCredit from "../../components/PhotoCredit";
import { TUTOR_PHOTOS } from "../../components/tutors/photos";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LoginLink, RegisterLink, RichText, TutorPhoto, TutorShell, otherTutorPages } from "../../components/tutors/shared";
import { useReveal } from "../../components/tutors/useReveal";
import { TUTOR_PAGES } from "../../seo/tutors";
import "../../styles/tutors/classroom.css";

// Become a Tutor: a classroom on the first day. The title is in chalk on the blackboard, the
// people who can apply answer the roll call, what you need is a chart to tick, the three
// steps are back on the board, and what happens next is the timetable on the wall.

const page = TUTOR_PAGES["/become-a-tutor"];
const [LEAD, NAME] = page.h1.split(" with ");
const PERIODS = ["I", "II", "III", "IV"];

// A word for each person in the roll call, in the order of page.who.list. Every line comes from
// the facts on the Tutors pages.
const TIPS = [
  "Welcome, teacher. Families on our higher plans ask for experienced tutors, so your experience counts.",
  "Teach the subjects you are strongest in, for Classes 1 to 12.",
  "Start with the younger classes. You can register with no teaching experience.",
  "A few free hours a week is enough. Days and times are agreed with each family.",
  "No experience needed. You teach a demo class, and the family decides.",
];

// A line of chalk, drawn when the page opens
const Underline = () => (
  <svg className="cr-underline" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 11C62 5 128 4 190 8s86 4 107-1" /></svg>
);

function Hero() {
  return (
    <header className="cr-hero">
      <div className="cr-wrap cr-hero-grid">
        <div className="cr-board">
          <div className="cr-board-top">
            <p>For tutors</p>
            <p>Bangalore <span aria-hidden="true">·</span> Mumbai</p>
          </div>
          <h1>{LEAD} with <span className="cr-name">{NAME}<Underline /></span></h1>
          <p className="cr-intro">{page.intro}</p>
          <div className="cr-actions">
            <RegisterLink className="cr-button" />
            <LoginLink className="cr-ghost" />
          </div>
          <div className="cr-ledge" aria-hidden="true"><i /><i className="is-yellow" /><i className="is-pink" /><b /></div>
        </div>
        <figure className="cr-frame">
          <TutorPhoto name={page.photo} priority sizes="(min-width: 980px) 360px, 80vw" />
          <figcaption>Your subjects. Your students. Your class.</figcaption>
          <PhotoCredit credit={TUTOR_PHOTOS[page.photo].credit} className="cr-credit" />
        </figure>
      </div>
    </header>
  );
}

// Who can apply, as names in the attendance register. Every one of them is marked present.
// Tap the line that is you, and the register says a word to you.
function RollCall() {
  const { heading, list } = page.who;
  const [ref, state] = useReveal();
  const [me, setMe] = useState(null);
  return (
    <div className="cr-register">
      <p className="cr-register-head"><span>Attendance register</span><span>Roll call</span></p>
      <h2>{heading}</h2>
      <p className="cr-roll-ask">Which one are you? Tap your line.</p>
      <p className="cr-roll-cols" aria-hidden="true"><span>No.</span><span>Name</span><span>Present</span></p>
      <ol ref={ref} className={`cr-roll is-${state}`}>
        {list.map((text, index) => (
          <li key={text} style={{ "--i": index }} className={me === index ? "is-me" : ""}>
            <button type="button" aria-pressed={me === index} onClick={() => setMe(me === index ? null : index)}>
              <span className="cr-no" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span>{text}</span>
              <b aria-hidden="true">P</b>
            </button>
          </li>
        ))}
      </ol>
      <p className={`cr-pen ${me === null ? "" : "is-tip"}`} aria-live="polite">{me === null ? "All present. Freshers too." : TIPS[me]}</p>
      {me !== null && <RegisterLink className="cr-roll-go">That's me: register</RegisterLink>}
    </div>
  );
}

// What you need: a chart to tick, with a pencil that grows as you go
function PackingChart() {
  const { heading, list, extra } = page.need;
  const items = [...list, extra];
  const [ticked, setTicked] = useState(() => items.map(() => false));
  const count = ticked.slice(0, list.length).filter(Boolean).length;
  const ready = count === list.length;
  return (
    <div className="cr-chart">
      <i className="cr-pin" aria-hidden="true" /><i className="cr-pin is-right" aria-hidden="true" />
      <h2>{heading}</h2>
      <p className="cr-chart-sub">Pack your bag before you register. Tick what you have ready.</p>
      <ul>
        {items.map((text, index) => (
          <li key={text}>
            <label>
              <input type="checkbox" checked={ticked[index]} onChange={() => setTicked((now) => now.map((value, i) => (i === index ? !value : value)))} />
              <span className="cr-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 13c2.4 1.8 4 3.6 5.5 6.5C12 12 15.5 7.5 21 3.5" /></svg></span>
              <span>{text}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="cr-progress">
        <div className="cr-pencil" aria-hidden="true"><span style={{ width: `${Math.max(8, (count / list.length) * 100)}%` }} /></div>
        <p aria-live="polite">{ready ? "You're ready to register." : `${count} of ${list.length} ready`}</p>
      </div>
      {ready && (
        <div className="cr-ready">
          <span className="cr-stamp" aria-hidden="true">Ready</span>
          <RegisterLink className="cr-button is-small" />
        </div>
      )}
    </div>
  );
}

function Lesson() {
  const { heading, steps } = page.register;
  return (
    <section className="cr-lesson">
      <div className="cr-wrap">
        <div className="cr-board is-wide">
          <p className="cr-lesson-top"><span>Today's lesson</span><span>Registration takes a few minutes</span></p>
          <h2>{heading}</h2>
          <ol className="cr-steps">
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="cr-num" aria-hidden="true">{index + 1}</span>
                <h3><span className="sr-only">Step {index + 1}: </span>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="cr-lesson-end">
            <p>Homework: keep your photo and ID proof ready.</p>
            <RegisterLink className="cr-button">Start step 1</RegisterLink>
          </div>
        </div>
      </div>
    </section>
  );
}

// Ring the bell, and the four periods come one after another, as the weeks after you register will
const BELL_GAP = 1800;

function Timetable() {
  const { heading, steps } = page.after;
  const [now, setNow] = useState(null);
  const [rings, setRings] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const ring = () => {
    clearInterval(timer.current);
    let period = 0;
    setNow(0);
    setRings((count) => count + 1);
    timer.current = setInterval(() => {
      period += 1;
      if (period >= steps.length) { clearInterval(timer.current); return; }
      setNow(period);
      setRings((count) => count + 1);
    }, BELL_GAP);
  };
  const pick = (index) => { clearInterval(timer.current); setNow(index); };
  return (
    <section className="cr-after">
      <div className="cr-wrap">
        <div className="cr-tt">
          <i className="cr-pin" aria-hidden="true" /><i className="cr-pin is-right" aria-hidden="true" />
          <div className="cr-tt-head">
            <svg key={rings} className={`cr-bell ${rings ? "is-ringing" : ""}`} viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c-8 0-13 6-13 14v9l-4 6h34l-4-6v-9c0-8-5-14-13-14Z" /><circle cx="24" cy="40" r="4" /><path d="M21 6a3 3 0 0 1 6 0" /></svg>
            <div>
              <p>Time table</p>
              <h2>{heading}</h2>
            </div>
            <button type="button" className="cr-ring" onClick={ring}>{now === null ? "Ring the bell" : "Ring it again"}</button>
          </div>
          <ol className={`cr-periods ${now === null ? "" : "is-running"}`}>
            {steps.map((step, index) => (
              <li key={step.title} className={now === index ? "is-now" : now !== null && index < now ? "is-done" : ""}>
                <p className="cr-period"><button type="button" aria-pressed={now === index} onClick={() => pick(index)}>Period {PERIODS[index]}</button>{now === index && <span className="cr-now">Now</span>}</p>
                <h3>{step.title}</h3>
                <p><RichText text={step.text} linkClassName="cr-link" /></p>
              </li>
            ))}
          </ol>
          <p className="sr-only" aria-live="polite">{now === null ? "" : `Period ${PERIODS[now]}: ${steps[now].title}`}</p>
        </div>
      </div>
    </section>
  );
}

function Doubts() {
  return (
    <section className="cr-doubts">
      <div className="cr-wrap cr-doubts-grid">
        <div>
          <h2>Any doubts?</h2>
          <p className="cr-doubts-sub">Two that every new tutor asks. There are more on the <Link to="/tutor-faqs" className="cr-link">Tutor FAQs</Link> page.</p>
        </div>
        <dl>
          {page.faqs.map((faq) => (
            <div key={faq.q} className="cr-qa">
              <dt><span aria-hidden="true">Q.</span> {faq.q}</dt>
              <dd><RichText text={faq.a} linkClassName="cr-link" /></dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function End() {
  return (
    <section className="cr-end">
      <div className="cr-wrap">
        <div className="cr-end-card">
          <h2>Ready to teach with us?</h2>
          <p>Registration takes a few minutes. Keep your photo and ID proof ready.</p>
          <div className="cr-actions">
            <RegisterLink className="cr-button" />
            <LoginLink className="cr-plain">Already registered? Log in</LoginLink>
          </div>
        </div>
        <nav aria-label="More for tutors" className="cr-labels">
          {otherTutorPages(page.path).map((item) => (
            <Link key={item.path} to={item.path} className="cr-label">
              <span>Subject</span>
              <b>{item.linkLabel}</b>
              <span>Topic</span>
              <em>{item.menuText}</em>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

export default function BecomeTutorPage() {
  return (
    <TutorShell page={page} look="cr">
      <Hero />
      <section className="cr-wall">
        <div className="cr-wrap cr-wall-grid">
          <RollCall />
          <PackingChart />
        </div>
      </section>
      <Lesson />
      <Timetable />
      <Doubts />
      <End />
    </TutorShell>
  );
}
