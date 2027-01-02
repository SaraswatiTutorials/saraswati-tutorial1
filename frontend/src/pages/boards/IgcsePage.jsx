import { useState } from "react";
import { Link } from "react-router-dom";
import RichText from "../../components/seo/RichText";
import { Areas, BoardPhoto, BoardShell, BookLink, Subjects, WhatsAppLink, otherBoards } from "../../components/boards/shared";
import { BOARD_PAGES } from "../../seo/boards";
import "../../styles/boards/igcse.css";

// IGCSE: an optical answer sheet. Pink form lines, black timing marks down the side, and
// bubbles filled in with a pencil. The Core or Extended question is answered on the sheet.

const page = BOARD_PAGES["/igcse-tuition-bangalore"];

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const WORD = [..."IGCSE"];
const GRADES = ["A*", "A", "B", "C", "D", "E", "F", "G"];
const LEVELS = [
  { name: "Extended", from: 0, to: 5, text: "Papers 2 and 4" },
  { name: "Core", from: 3, to: 7, text: "Papers 1 and 3" },
];
const CODES = [
  ["0580", "Mathematics"], ["0606", "Additional Maths"], ["0625", "Physics"], ["0620", "Chemistry"], ["0610", "Biology"],
  ["0500", "First Language English"], ["0455", "Economics"], ["0478", "Computer Science"], ["0520", "French"], ["0549", "Hindi"],
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SERIES_MONTHS = [2, 4, 5, 9, 10];
// Codes used in Cambridge Maths mark schemes: method, accuracy, and a mark on its own
const MARK_CODES = ["M1", "B1", "A1", "M1"];

const Dot = ({ children, filled = false, style }) => <span className={`omr-dot ${filled ? "is-filled" : ""}`} style={style} aria-hidden="true">{children}</span>;

function Section({ number, id, title, children, className = "" }) {
  return (
    <section id={id} className={`omr-section ${className}`}>
      <h2><span aria-hidden="true">{number}</span>{title}</h2>
      {children}
    </section>
  );
}

// The candidate's word, one letter in each column
function WordGrid() {
  return (
    <div className="omr-word" aria-hidden="true">
      {WORD.map((letter, column) => (
        <div key={column}>
          <b>{letter}</b>
          {LETTERS.map((item) => <Dot key={item} filled={item === letter} style={{ "--wait": `${0.35 + column * 0.3}s` }}>{item}</Dot>)}
        </div>
      ))}
    </div>
  );
}

const QUIZ = [
  { id: "later", q: "After Grade 10, does your child want to take Maths, Physics or Economics?", kind: "need" },
  { id: "grade", q: "Does your child need an A*, A or B in Maths?", kind: "need" },
  { id: "hand", q: "Can your child do fractions and algebra without a calculator?", kind: "ready" },
  { id: "time", q: "Is there time to practise Maths four or five days a week?", kind: "ready" },
];
const OPTIONS = [["A", "Yes"], ["B", "No"], ["C", "Not sure"]];

function verdict(answers) {
  const left = QUIZ.filter((item) => !answers[item.id]).length;
  if (left) return { title: left === QUIZ.length ? "Fill in four bubbles" : `${left} more to fill in`, text: "Your answer will be written here.", levels: [] };
  const yes = (kind) => QUIZ.filter((item) => item.kind === kind && answers[item.id] === "A").length;
  const ready = yes("ready") === 2;
  if (yes("need")) {
    return ready
      ? { title: "Extended looks right", text: "The goal needs it, and the basics are there. Start Paper 2 practice early, because it has no calculator.", levels: ["Extended"] }
      : { title: "Extended, with some work first", text: "The goal needs Extended. Spend the first weeks on algebra and fractions by hand, then try a full Paper 2.", levels: ["Extended"] };
  }
  if (QUIZ.some((item) => answers[item.id] === "C")) {
    return { title: "Try both papers first", text: "It is fine to be unsure. Let a tutor mark one Core paper and one Extended paper, then compare the two.", levels: ["Extended", "Core"] };
  }
  return ready
    ? { title: "Try a paper of each", text: "Core would be enough for the goal, but your child may be able to do more. Mark one paper of each kind and compare.", levels: ["Extended", "Core"] }
    : { title: "Core looks right", text: "Core papers are shorter and give grades C to G. Make the basics strong, then look at it again after one term.", levels: ["Core"] };
}

function CoreOrExtended() {
  const [answers, setAnswers] = useState({});
  const result = verdict(answers);
  return (
    <Section number="3" title="Core or Extended? Four questions">
      <div className="omr-quiz">
        <div>
          {QUIZ.map((item, index) => (
            <fieldset key={item.id}>
              <legend><b>{index + 1}</b>{item.q}</legend>
              <div>
                {OPTIONS.map(([letter, label]) => (
                  <label key={letter}>
                    <input type="radio" name={`omr-${item.id}`} checked={answers[item.id] === letter} onChange={() => setAnswers({ ...answers, [item.id]: letter })} />
                    <Dot filled={answers[item.id] === letter}>{letter}</Dot>{label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="omr-result" aria-live="polite">
          <h3>{result.title}</h3>
          <p>{result.text}</p>
          <div className="omr-grades is-small" aria-hidden="true">
            {GRADES.map((grade, index) => <Dot key={grade} filled={LEVELS.some((level) => result.levels.includes(level.name) && index >= level.from && index <= level.to)}>{grade}</Dot>)}
          </div>
          <p className="omr-fine">The school makes the final entry. In a demo class, a tutor can mark your child's paper and tell you which level fits now.</p>
        </div>
      </div>
    </Section>
  );
}

function MathsPaper({ paper }) {
  return (
    <Section number="2" title={paper.title}>
      <p className="omr-lead">{paper.lead} {paper.instructions[2]}</p>
      <div className="omr-papers">
        {paper.sections.map((section) => {
          const [time, ...rest] = section.what.split(". ");
          return (
            <div key={section.name}>
              <h3>{section.name}</h3>
              <p className="omr-big">{section.sum.split(",")[0]}</p>
              <p><b>{time}.</b> {rest.join(". ")}</p>
              <p className="omr-pencil">{section.note}</p>
            </div>
          );
        })}
        <div className="omr-range">
          <h3>Grades you can get</h3>
          {LEVELS.map((level) => (
            <div key={level.name}>
              <p><b>{level.name}</b> {GRADES[level.from]} to {GRADES[level.to]}</p>
              <div className="omr-grades" aria-hidden="true">{GRADES.map((grade, index) => <Dot key={grade} filled={index >= level.from && index <= level.to}>{grade}</Dot>)}</div>
              <p className="omr-fine">{level.text}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="omr-after">{paper.after} Source: <a href={paper.source.href} target="_blank" rel="noopener noreferrer" className="omr-link">{paper.source.label}</a>.</p>
    </Section>
  );
}

export default function IgcsePage() {
  const { about, stages, dates } = page;
  return (
    <BoardShell page={page} look="omr">
      <div className="omr-sheet">
        <header className="omr-hero">
          <div className="omr-hero-text">
            <h1><strong>IGCSE</strong> home tuition in Bangalore</h1>
            <p>{page.intro}</p>
            <div className="omr-actions">
              <BookLink className="omr-button" />
              <a href="#fees" className="omr-link">Fees from {stages[0].home} a month</a>
            </div>
          </div>
          <div className="omr-hero-side">
            <WordGrid />
            {/* A wide photo in a tall box: sizes is the width of the whole photo, not of the box */}
            <div className="omr-hero-photo"><BoardPhoto name={page.photo.name} priority sizes="(min-width: 900px) 960px, 820px" /></div>
          </div>
        </header>

        <Section number="1" title={about.title}>
          <div className="omr-cells">
            {about.text.map((text) => <p key={text}>{text}</p>)}
            <div className="omr-cell-photo"><BoardPhoto name={about.photo.name} sizes="(min-width: 900px) 560px, 92vw" /></div>
          </div>
        </Section>

        <MathsPaper paper={page.paper} />
        <CoreOrExtended />

        <Section number="4" title="What the board asks, and what the tutor does">
          <p className="omr-lead">Set out like a Cambridge mark scheme. In a real one, M is a mark for the method, A is for accuracy and B is a mark on its own.</p>
          <table className="omr-scheme">
            <thead><tr><th scope="col">IGCSE asks</th><th scope="col">The tutor</th><th scope="col">Marks</th></tr></thead>
            <tbody>
              {page.pairs.map(([ask, answer], index) => (
                <tr key={ask}><th scope="row">{ask}</th><td>{answer}</td><td aria-hidden="true">{MARK_CODES[index]}</td></tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section number="5" id="fees" title="IGCSE tuition by grade, with fees">
          <p className="omr-lead">The lowest monthly fee for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. Every fee is in the <Link to="/#plans" className="omr-link">Plans section</Link>.</p>
          <ul className="omr-fees">
            {stages.map((item) => {
              const [from, to] = item.name.match(/\d+/g);
              return (
                <li key={item.name}>
                  <p className="omr-boxes" aria-hidden="true">{[from, to].map((number) => <span key={number}>{[...number.padStart(2, "0")].map((digit, index) => <i key={index}>{digit}</i>)}</span>)}</p>
                  <div><h3>{item.name}</h3><p>{item.text}</p></div>
                  <dl>
                    <div><dt><Dot filled>H</Dot>At home</dt><dd>from <b>{item.home}</b></dd></div>
                    <div><dt><Dot filled>O</Dot>Online</dt><dd>from <b>{item.online}</b></dd></div>
                  </dl>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section number="6" title="Find the code on your child's timetable">
          <p className="omr-lead"><Subjects page={page} linkClassName="omr-link" /> You can also send the code on <WhatsAppLink className="omr-link" />.</p>
          <ul className="omr-codes">
            {CODES.map(([code, subject]) => (
              <li key={code}><span className="omr-boxes" aria-hidden="true"><span>{[...code].map((digit, index) => <i key={index}>{digit}</i>)}</span></span><b>{subject}</b><span className="sr-only"> {code}</span></li>
            ))}
          </ul>
        </Section>

        <Section number="7" title="When the exams are held">
          <div className="omr-year" aria-hidden="true">{MONTHS.map((month, index) => <span key={month} className={SERIES_MONTHS.includes(index) ? "is-on" : ""}><Dot filled={SERIES_MONTHS.includes(index)} />{month}</span>)}</div>
          <dl className="omr-series">{dates.lines.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </Section>

        <Section number="8" title="Questions about IGCSE tuition">
          <div className="omr-faqs">
            {page.faqs.map((faq, index) => (
              <details key={faq.q} open={index === 0}>
                <summary><Dot>{"ABCDE"[index]}</Dot><h3>{faq.q}</h3></summary>
                <p><RichText text={faq.a} linkClassName="omr-link" /></p>
              </details>
            ))}
          </div>
        </Section>

        <section className="omr-end">
          <div>
            <h2>Find an IGCSE tutor</h2>
            <p>Tell us the grade, subjects and your area. We send up to three tutor profiles, and your child takes a demo class before you confirm.</p>
            <BookLink className="omr-button" />
          </div>
          <nav aria-label="Other boards">
            <p>Is your other child in a different board?</p>
            <ul>{otherBoards(page.id).map((board, index) => <li key={board.id}><Link to={board.to}><Dot>{"ABCDEF"[index]}</Dot>{board.title}</Link></li>)}</ul>
          </nav>
        </section>
        <Areas className="omr-areas" linkClassName="omr-link" />
      </div>
    </BoardShell>
  );
}
