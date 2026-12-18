import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ClipboardCheck, House, UserRound } from "lucide-react";
import { CallLink, EnquiryLink, ParentPhoto, ParentShell, RichText, otherParentPages, rupees } from "../../components/parents/shared";
import { useReveal } from "../../components/tutors/useReveal";
import { AREAS, BOARD_CHOICES, CLASS_CHOICES, PARENT_PAGES } from "../../seo/parents";
import { PLANS } from "../../data/plansConfig";
import { calculatePlanPrice } from "../../pricing/feeEngine";
import "../../styles/parents/fridge.css";

// Home Tuition: the fridge door, where a family keeps its week. Letter magnets, a polaroid,
// a magnetic week planner that works out the monthly fee on each plan, notes held up by
// magnets, and souvenir magnets for the areas.

const page = PARENT_PAGES["/home-tuition-bangalore"];
const HOME = "Home Tuition / In-Person";
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STARTS = [16, 17, 18, 19];
const PLAN_ORDER = ["foundation", "advance", "elite"].map((id) => PLANS.find((plan) => plan.id === id));
const DEFAULT_DAYS = { 3: ["Mon", "Wed", "Fri"], 5: ["Mon", "Tue", "Wed", "Thu", "Fri"] };
const NOTE_ICONS = [CalendarDays, UserRound, ClipboardCheck, House];
const TILTS = [-3, 2, -1.5, 3, -2, 1];

const clock = (hour) => {
  const whole = Math.floor(hour);
  const minutes = hour % 1 ? "30" : "00";
  return `${whole > 12 ? whole - 12 : whole}:${minutes}`;
};
const priceOf = (planId, grade, board, days, hours) => {
  try {
    return calculatePlanPrice(planId, grade, board, days, hours, HOME);
  } catch {
    return null;
  }
};

function Planner() {
  const [grade, setGrade] = useState("7");
  const [board, setBoard] = useState("CBSE");
  const [count, setCount] = useState(3);
  const [days, setDays] = useState(DEFAULT_DAYS[3]);
  const [hours, setHours] = useState(1.5);
  const [start, setStart] = useState(17);

  const degree = grade === "Degree Courses";
  const full = days.length === count;
  const pickCount = (next) => {
    setCount(next);
    setDays(DEFAULT_DAYS[next]);
  };
  // Tapping a day adds a magnet; when all are placed, the one placed first moves
  const toggleDay = (day) => setDays((list) => (list.includes(day) ? list.filter((item) => item !== day) : [...(list.length >= count ? list.slice(1) : list), day]));
  const prices = PLAN_ORDER.map((plan) => ({ plan, price: priceOf(plan.id, grade, degree ? "CBSE" : board, count, hours) }));
  const time = `${clock(start)} to ${clock(start + hours)} pm`;

  return (
    <section className="fd-planner" aria-labelledby="fd-planner-title">
      <div className="fd-wrap">
        <h2 id="fd-planner-title" className="fd-heading">Plan the week</h2>
        <p className="fd-lead">Pick the class, the days and the time, and see the monthly fee on each plan. Only to try: nothing here is saved or sent.</p>
        <div className="fd-planner-grid">
          <div className="fd-controls">
            <fieldset>
              <legend>Class</legend>
              <div className="fd-magnets">
                {CLASS_CHOICES.map((item) => (
                  <label key={item.value} className="fd-magnet"><input type="radio" name="fd-class" checked={grade === item.value} onChange={() => setGrade(item.value)} /><span>{item.short}</span></label>
                ))}
              </div>
            </fieldset>
            {!degree && (
              <fieldset>
                <legend>Board</legend>
                <div className="fd-magnets">
                  {BOARD_CHOICES.map((item) => (
                    <label key={item.value} className="fd-magnet is-wide"><input type="radio" name="fd-board" checked={board === item.value} onChange={() => setBoard(item.value)} /><span>{item.label}</span></label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend>Days a week</legend>
              <div className="fd-magnets">
                {[3, 5].map((item) => (
                  <label key={item} className="fd-magnet is-wide"><input type="radio" name="fd-count" checked={count === item} onChange={() => pickCount(item)} /><span>{item} days</span></label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Hours a class</legend>
              <div className="fd-magnets">
                {[1, 1.5, 2].map((item) => (
                  <label key={item} className="fd-magnet is-wide"><input type="radio" name="fd-hours" checked={hours === item} onChange={() => setHours(item)} /><span>{item} {item === 1 ? "hour" : "hours"}</span></label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Starts at</legend>
              <div className="fd-magnets">
                {STARTS.map((item) => (
                  <label key={item} className="fd-magnet is-wide"><input type="radio" name="fd-start" checked={start === item} onChange={() => setStart(item)} /><span>{clock(item)} pm</span></label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="fd-pad">
            <p className="fd-pad-top"><b>This week</b><span>{full ? "All set" : `Tap ${count - days.length} more ${count - days.length === 1 ? "day" : "days"}`}</span></p>
            <div className="fd-week" role="group" aria-label={`Class days: pick ${count}`}>
              {WEEK.map((day) => {
                const on = days.includes(day);
                return (
                  <button key={day} type="button" className={`fd-day${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => toggleDay(day)}>
                    <span className="fd-day-name">{day}</span>
                    <span className="fd-slot">{on ? <><b>Tuition</b><small>{time}</small></> : <small>Free</small>}</span>
                  </button>
                );
              })}
            </div>
            <p className="fd-sum" aria-live="polite">{CLASS_CHOICES.find((item) => item.value === grade).label}{degree ? "" : `, ${BOARD_CHOICES.find((item) => item.value === board).label}`}: {count} days × {hours} {hours === 1 ? "hour" : "hours"}, about {count * hours * 4} hours of class a month.</p>
            <ul className="fd-prices">
              {prices.map(({ plan, price }) => (
                <li key={plan.id} className={price ? "" : "is-off"}>
                  <span>{plan.title.replace(" Plan", "")}</span>
                  <b>{price ? rupees(price) : "—"}</b>
                  <small>{price ? "a month" : "Not on this plan"}</small>
                </li>
              ))}
            </ul>
            <p className="fd-small">The fee for one student at home, a month. <Link to="/plans-and-fees">Plans & Fees</Link> shows what each plan includes.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Checks() {
  const [ref, state] = useReveal();
  return (
    <div ref={ref} className={`fd-checklist is-${state}`}>
      <i className="fd-dot is-red" aria-hidden="true" />
      <h2 className="fd-note-title">{page.checks.heading}</h2>
      <p className="fd-note-sub">Every tutor we send has:</p>
      <ul>
        {page.checks.list.map((item, index) => (
          <li key={item} style={{ "--i": index }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" /></svg>
            <span><RichText text={item} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HomeTuitionPage() {
  return (
    <ParentShell page={page} look="fd">
      <div className="fd-door">
        <i className="fd-handle" aria-hidden="true" />
        <header className="fd-hero">
          <div className="fd-wrap fd-hero-grid">
            <div>
              <p className="fd-letters" aria-hidden="true">{"HOME".split("").map((letter, index) => <span key={index} style={{ "--i": index }}>{letter}</span>)}</p>
              <div className="fd-board">
                <h1>{page.h1}</h1>
                <p>{page.intro}</p>
                <div className="fd-actions">
                  <EnquiryLink className="fd-button">Book the free demo</EnquiryLink>
                  <CallLink className="fd-plain" />
                </div>
              </div>
            </div>
            <figure className="fd-polaroid">
              <i className="fd-dot is-yellow" aria-hidden="true" />
              <ParentPhoto name={page.photo} priority sizes="(min-width: 980px) 420px, 86vw" />
              <figcaption>Same table, same tutor, every class</figcaption>
            </figure>
          </div>
        </header>

        <Planner />

        <section className="fd-visit" aria-labelledby="fd-visit-title">
          <div className="fd-wrap">
            <h2 id="fd-visit-title" className="fd-heading">{page.visit.heading}</h2>
            <ol className="fd-notes">
              {page.visit.steps.map((step, index) => {
                const Icon = NOTE_ICONS[index];
                return (
                  <li key={step.title}>
                    <i className="fd-dot" aria-hidden="true" />
                    <Icon aria-hidden="true" />
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="fd-trust">
          <div className="fd-wrap fd-trust-grid">
            <Checks />
            <div className="fd-areas">
              <h2 className="fd-heading">{page.areas.heading}</h2>
              <p className="fd-lead"><RichText text={page.areas.text} /></p>
              <ul>
                {AREAS.map((area, index) => (
                  <li key={area.path} style={{ "--r": `${TILTS[index % TILTS.length]}deg` }}>
                    <Link to={area.path}>{area.name}</Link>
                  </li>
                ))}
                <li className="is-more"><Link to="/areas-we-serve">All areas</Link></li>
              </ul>
            </div>
          </div>
        </section>

        <section className="fd-faqs" aria-labelledby="fd-faqs-title">
          <div className="fd-wrap">
            <div className="fd-notepad">
              <h2 id="fd-faqs-title" className="fd-note-title">Questions on the fridge</h2>
              {page.faqs.map((faq) => (
                <details key={faq.q}>
                  <summary>{faq.q}</summary>
                  <p><RichText text={faq.a} /></p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="fd-end">
          <div className="fd-wrap fd-end-grid">
            <div className="fd-board">
              <h2>See it at your own table</h2>
              <p>The first demo class is free. Your child meets the tutor before anything is fixed.</p>
              <div className="fd-actions">
                <EnquiryLink className="fd-button">Book the free demo</EnquiryLink>
                <Link to="/how-it-works" className="fd-plain">How it works</Link>
              </div>
            </div>
            <ul className="fd-more">
              {otherParentPages(page.path).map((link) => (
                <li key={link.to}><Link to={link.to}><b>{link.title}</b><small>{link.text}</small></Link></li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </ParentShell>
  );
}
