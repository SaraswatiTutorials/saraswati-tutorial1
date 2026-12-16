import { useState } from "react";
import { Link } from "react-router-dom";
import RichText from "../../components/seo/RichText";
import { Areas, BoardPhoto, BoardShell, BookLink, Subjects, WhatsAppLink, examDates, otherBoards } from "../../components/boards/shared";
import { BOARD_PAGES } from "../../seo/boards";
import "../../styles/boards/nios.css";

// NIOS: the calendar on an Indian kitchen wall, because NIOS is about making your own
// timetable. Big red and black numbers, sheets on nails, and notes in blue pen.

const page = BOARD_PAGES["/nios-tuition-bangalore"];

const FACTS = [
  ["5", "subjects to pass"],
  ["9", "chances to write exams"],
  ["5", "years to finish in"],
  ["33%", "to pass a subject"],
];

// Two public exams a year, up to the ninth chance, for a student who joins in 2026
const SESSIONS = Array.from({ length: 9 }, (_, index) => ({ year: 2027 + Math.floor(index / 2), short: index % 2 ? "Oct–Nov" : "Apr–May", long: index % 2 ? "October and November" : "April and May" }));
const YEARS = [...new Set(SESSIONS.map((session) => session.year))];
const NEEDS = [{ count: 5, label: "All five" }, { count: 3, label: "Three, with two from the old board" }];

const WEEK = [
  { day: "Mon", date: 5, note: "Maths with the tutor, 5 to 6:30", tutor: true },
  { day: "Tue", date: 6, note: "Cricket practice. Revise Monday's sums" },
  { day: "Wed", date: 7, note: "Science with the tutor", tutor: true },
  { day: "Thu", date: 8, note: "Read the English lesson alone" },
  { day: "Fri", date: 9, note: "Maths with the tutor, old question papers", tutor: true },
  { day: "Sat", date: 10, note: "Finish one assignment" },
  { day: "Sun", date: 11, note: "Holiday!" },
];

function Planner({ chances }) {
  const [need, setNeed] = useState(5);
  const [each, setEach] = useState(2);
  const perExam = Math.min(each, need);
  const used = Math.ceil(need / perExam);
  const last = SESSIONS[used - 1];
  const countAt = (index) => (index < used - 1 ? perExam : index === used - 1 ? need - perExam * (used - 1) : 0);
  return (
    <section className="cal-planner">
      <div className="cal-wrap">
        <h2>{chances.title}</h2>
        <p className="cal-lead">A student gets up to nine public exams over five years, and keeps every subject they pass. Choose how many subjects to write each time, and see when your child could finish.</p>
        <div className="cal-controls">
          <fieldset>
            <legend>Subjects still to pass</legend>
            <div>{NEEDS.map((item) => <label key={item.count}><input type="radio" name="cal-need" checked={need === item.count} onChange={() => setNeed(item.count)} /><span>{item.label}</span></label>)}</div>
          </fieldset>
          <fieldset>
            <legend>Subjects in each exam</legend>
            <div>{Array.from({ length: need }, (_, index) => index + 1).map((count) => <label key={count}><input type="radio" name="cal-each" checked={perExam === count} onChange={() => setEach(count)} /><span>{count}</span></label>)}</div>
          </fieldset>
          <p aria-live="polite">Your child could finish in <b>{last.long} {last.year}</b>, with {9 - used} chances still unused.</p>
        </div>
        <ol className="cal-years">
          {YEARS.map((year) => (
            <li key={year}>
              <h3>{year}</h3>
              <div>
                {SESSIONS.map((session, index) => session.year === year && (
                  <p key={session.short} className={countAt(index) ? (index === used - 1 ? "is-used is-last" : "is-used") : ""}>
                    <span>{session.short}</span>
                    <b>{countAt(index) || index + 1}</b>
                    <i>{index === used - 1 ? "Finished!" : countAt(index) ? (countAt(index) === 1 ? "subject" : "subjects") : "spare chance"}</i>
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <p className="cal-after">This is an example for a student who joins in 2026 and passes every time. A subject that is not passed can be written again in a later chance. NIOS also has an On Demand Examination, which lets a student take a subject when they are ready. Source: <a href={chances.source.href} target="_blank" rel="noopener noreferrer" className="cal-link">{chances.source.label}</a>.</p>
      </div>
    </section>
  );
}

export default function NiosPage() {
  const { about, stages } = page;
  return (
    <BoardShell page={page} look="cal">
      <header className="cal-hero">
        <div className="cal-wrap">
          <svg className="cal-thread" viewBox="0 0 400 70" aria-hidden="true"><path d="M20 70L200 12L380 70" /><circle cx="200" cy="11" r="7" /></svg>
          <div className="cal-main">
            <div className="cal-main-top">
              <BoardPhoto name={page.photo.name} priority sizes="(min-width: 760px) 720px, 94vw" />
              <h1><strong>NIOS</strong> <span>home tuition in Bangalore</span></h1>
            </div>
            <div className="cal-main-text">
              <p>{page.intro}</p>
              <div className="cal-actions">
                <BookLink className="cal-button" />
                <a href="#fees" className="cal-link">Fees from {stages[0].home} a month</a>
              </div>
            </div>
            <ul className="cal-facts">{FACTS.map(([number, text]) => <li key={text}><b>{number}</b><span>{text}</span></li>)}</ul>
          </div>
        </div>
      </header>

      <section className="cal-about">
        <div className="cal-wrap">
          <figure><BoardPhoto name={about.photo.name} sizes="(min-width: 900px) 480px, 92vw" /><figcaption>{about.photo.caption}</figcaption></figure>
          <div>
            <h2>{about.title}</h2>
            <p>{about.text[0]}</p>
            <p>{about.text[1]}</p>
          </div>
        </div>
      </section>

      <section className="cal-sum">
        <div className="cal-wrap">
          <h2>Passed two subjects already? You don't start from zero.</h2>
          <div className="cal-sum-row">
            <p><b>5</b>subjects needed for the certificate</p>
            <i aria-label="minus">−</i>
            <p><b>2</b>already passed in the old board, and brought to NIOS</p>
            <i aria-label="equals">=</i>
            <p className="is-answer"><b>3</b>left to write</p>
          </div>
          <p className="cal-sum-note">{about.text[2]}</p>
        </div>
      </section>

      <Planner chances={page.chances} />

      <section className="cal-week">
        <div className="cal-wrap">
          <h2>One week, with a tutor three days</h2>
          <p className="cal-lead">There is no school bell, so the calendar does that job. This is an example. Your child's week will have its own training, travel or rest days.</p>
          <ol>
            {WEEK.map((item) => (
              <li key={item.day} className={item.tutor ? "is-tutor" : ""}><span>{item.day}</span><b>{item.date}</b><p>{item.note}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="cal-pairs">
        <div className="cal-wrap">
          <h2>With NIOS, nobody is watching. So the tutor does.</h2>
          <ul>{page.pairs.map(([ask, answer]) => <li key={ask}><h3>{ask}</h3><p>{answer}</p></li>)}</ul>
        </div>
      </section>

      <section id="fees" className="cal-fees">
        <div className="cal-wrap">
          <h2>NIOS tuition by class, with fees</h2>
          <p className="cal-lead">The lowest monthly fee for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. Every fee is in the <Link to="/#plans" className="cal-link">Plans section</Link>.</p>
          <div className="cal-fees-row">
            {stages.map((item) => {
              const [, level, number] = item.name.match(/^(.*) \(Class (\d+)\)$/);
              return (
                <div key={item.name} className="cal-pad">
                  <h3>{level} <span>Class <b>{number}</b></span></h3>
                  <p>{item.text}</p>
                  <dl>
                    <div><dt>At home, a month from</dt><dd>{item.home}</dd></div>
                    <div><dt>Online, a month from</dt><dd>{item.online}</dd></div>
                  </dl>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="cal-back">
        <div className="cal-wrap">
          <h2>On the back of the calendar</h2>
          <div className="cal-columns">
            {page.faqs.map((faq) => <div key={faq.q}><h3>{faq.q}</h3><p><RichText text={faq.a} linkClassName="cal-link" /></p></div>)}
            <div>
              <h3>Which subjects can we get a tutor for?</h3>
              <p><Subjects page={page} linkClassName="cal-link" /> Ask us on <WhatsAppLink className="cal-link" /> if your subject is not here.</p>
            </div>
            <div>
              <h3>When are the exams?</h3>
              <dl>{examDates(page).map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
            </div>
          </div>
        </div>
      </section>

      <section className="cal-end">
        <div className="cal-wrap">
          <div className="cal-today">
            <p className="cal-one" aria-hidden="true"><span>Day</span>1</p>
            <div>
              <h2>Find a NIOS tutor</h2>
              <p>Tell us the class, subjects and your area. We send up to three tutor profiles, and your child takes a demo class before you confirm.</p>
              <BookLink className="cal-button" />
            </div>
          </div>
          <nav aria-label="Other boards">
            <p>Other boards</p>
            <ul>{otherBoards(page.id).map((board) => <li key={board.id}><Link to={board.to}><b>{board.title}</b><span>{board.text}</span></Link></li>)}</ul>
          </nav>
          <Areas className="cal-areas" linkClassName="cal-link" />
        </div>
      </section>
    </BoardShell>
  );
}
