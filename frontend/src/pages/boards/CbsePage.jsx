import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RichText from "../../components/seo/RichText";
import { Areas, BoardPhoto, BoardShell, BookLink, Subjects, WhatsAppLink, examDates, otherBoards } from "../../components/boards/shared";
import { BOARD_PAGES } from "../../seo/boards";
import "../../styles/boards/cbse.css";

// CBSE: set like a chapter of an NCERT textbook. Black and one printing colour, numbered
// sections, figures and tables, an exercise at the end, and a tutor's pencil in the margin.

const page = BOARD_PAGES["/cbse-tuition-bangalore"];

const CONTENTS = [
  { id: "board", title: page.about.title },
  { id: "paper", title: page.paper.title },
  { id: "tutor", title: "What the board asks, and what the tutor does" },
  { id: "fees", title: "CBSE tuition by class, with fees" },
  { id: "subjects", title: "Subjects and exam dates" },
  { id: "exercise", title: "Questions about CBSE tuition", label: "Exercise 1.1" },
];
const numberOf = (id) => `1.${CONTENTS.findIndex((item) => item.id === id) + 1}`;
const MARKS = page.paper.sections.map((section) => ({ letter: section.name.slice(-1), marks: Number(section.sum.split("= ")[1]) }));

// The section being read is marked in the contents list
function useReading() {
  const [reading, setReading] = useState(null);
  useEffect(() => {
    const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => entry.isIntersecting && setReading(entry.target.id)), { rootMargin: "-25% 0px -65% 0px" });
    ["start", ...CONTENTS.map((item) => item.id)].forEach((id) => { const node = document.getElementById(id); if (node) watcher.observe(node); });
    return () => watcher.disconnect();
  }, []);
  return reading;
}

function Contents() {
  const reading = useReading();
  return (
    <nav className="tb-contents" aria-label="In this chapter">
      <p>In this chapter</p>
      <ol>
        {CONTENTS.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} aria-current={reading === item.id ? "true" : undefined}><b>{item.label ? "" : numberOf(item.id)}</b><span>{item.label || item.title}</span></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Section({ id, note, children }) {
  const { title, label } = CONTENTS.find((item) => item.id === id);
  return (
    <section id={id} className="tb-section">
      <h2><span>{label || numberOf(id)}</span>{title}</h2>
      {note && <p className="tb-note">{note}</p>}
      {children}
    </section>
  );
}

function Paper({ paper }) {
  const [active, setActive] = useState(null);
  const point = (letter) => ({ onMouseEnter: () => setActive(letter), onMouseLeave: () => setActive(null) });
  return (
    <>
      <p>{paper.lead} The pencil notes are what our tutors say about each part.</p>
      <ul className="tb-points">
        <li>The paper is {paper.subject}, for {paper.klass}: {paper.time} and {paper.marks} marks.</li>
        {paper.instructions.map((text) => <li key={text}>{text}</li>)}
      </ul>
      <figure className="tb-figure tb-wide">
        <div className="tb-bar" aria-hidden="true">
          {MARKS.map((part) => (
            <div key={part.letter} style={{ flexGrow: part.marks }} className={active === part.letter ? "is-active" : ""} {...point(part.letter)}>
              <b>{part.letter}</b><i className={`tb-fill-${part.letter}`} /><span>{part.marks}</span>
            </div>
          ))}
        </div>
        <figcaption><b>Fig. 1.3</b> Where the 80 marks of the Maths paper are, section by section.</figcaption>
      </figure>
      <div className="tb-wide">
        <p className="tb-caption"><b>Table 1.1</b> The five sections</p>
        <table className="tb-table is-paper">
          <thead><tr><th scope="col">Section</th><th scope="col">Questions</th><th scope="col">Marks</th><th scope="col">From the tutor</th></tr></thead>
          <tbody>
            {paper.sections.map((section, index) => (
              <tr key={section.name} className={active === MARKS[index].letter ? "is-active" : ""} {...point(MARKS[index].letter)}>
                <th scope="row"><i className={`tb-fill-${MARKS[index].letter}`} aria-hidden="true" />{section.name}</th>
                <td>{section.what}</td>
                <td>{section.sum}</td>
                <td className="tb-pencil">{section.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{paper.after}</p>
      <p className="tb-source">Source: <a href={paper.source.href} target="_blank" rel="noopener noreferrer" className="tb-link">{paper.source.label}</a></p>
    </>
  );
}

export default function CbsePage() {
  const { about, stages } = page;
  return (
    <BoardShell page={page} look="tb">
      <header className="tb-opening">
        <div className="tb-wrap">
          <p className="tb-chapter" aria-hidden="true">1</p>
          <h1><strong>CBSE</strong> home tuition in Bangalore</h1>
        </div>
      </header>

      <div className="tb-wrap tb-book">
        <Contents />
        <div className="tb-body">
          <div id="start" className="tb-section tb-intro">
            <figure className="tb-figure tb-wide">
              <BoardPhoto name={page.photo.name} priority sizes="(min-width: 1100px) 900px, 94vw" />
              <figcaption><b>Fig. 1.1</b> A full classroom. Home tuition is time for the questions a child did not ask there.</figcaption>
            </figure>
            <p>{page.intro}</p>
            <div className="tb-actions">
              <BookLink className="tb-button" />
              <a href="#fees" className="tb-link">See the fees, from {stages[0].home} a month</a>
            </div>
          </div>

          <Section id="board" note="Moving to another city? The books stay the same.">
            <p>{about.text[0]}</p>
            <p>{about.text[1]}</p>
            <aside className="tb-know">
              <h3>Do you know?</h3>
              <p>{about.text[2]}</p>
            </aside>
            <figure className="tb-figure is-side">
              <BoardPhoto name={about.photo.name} sizes="(min-width: 1100px) 640px, 94vw" />
              <figcaption><b>Fig. 1.2</b> Primary classes are where the reading habit starts.</figcaption>
            </figure>
          </Section>

          <Section id="paper" note="80 here + 20 from school = 100"><Paper paper={page.paper} /></Section>

          <Section id="tutor">
            <div className="tb-activities tb-wide">
              {page.pairs.map(([ask, answer], index) => (
                <div key={ask} className="tb-activity">
                  <p>Activity {index + 1}</p>
                  <h3>{ask}</h3>
                  <p><b>The tutor</b> {answer.charAt(0).toLowerCase() + answer.slice(1)}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section id="fees" note="Classes can be 3 or 5 days a week.">
            <p>The lowest monthly fee for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. Every fee is in the <Link to="/#plans" className="tb-link">Plans section</Link>.</p>
            <div className="tb-wide">
              <p className="tb-caption"><b>Table 1.2</b> Fees a month, for one child</p>
              <table className="tb-table is-fees">
                <thead><tr><th scope="col">Class</th><th scope="col">What the tutor works on</th><th scope="col">At home</th><th scope="col">Online</th></tr></thead>
                <tbody>
                  {stages.map((item) => (
                    <tr key={item.name}><th scope="row">{item.name}</th><td>{item.text}</td><td data-label="At home">from <b>{item.home}</b></td><td data-label="Online">from <b>{item.online}</b></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="subjects">
            <p><Subjects page={page} linkClassName="tb-link" /></p>
            <p>Not sure how to start? Read our <Link to="/study-tips" className="tb-link">study tips</Link>, or send the subjects to us on <WhatsAppLink className="tb-link" />.</p>
            <p className="tb-caption"><b>Table 1.3</b> Board exams in 2027</p>
            <table className="tb-table is-dates">
              <tbody>{examDates(page).map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.value}</td></tr>)}</tbody>
            </table>
            <p className="tb-source"><Link to="/exam-preparation" className="tb-link">Subject-wise dates and a study plan</Link></p>
          </Section>

          <Section id="exercise">
            <ol className="tb-exercise tb-wide">
              {page.faqs.map((faq, index) => (
                <li key={faq.q}>
                  <details open={index === 0}>
                    <summary><h3>{faq.q}</h3></summary>
                    <p><RichText text={faq.a} linkClassName="tb-link" /></p>
                  </details>
                </li>
              ))}
            </ol>
          </Section>

          <section className="tb-section">
            <div className="tb-learnt tb-wide">
              <h2>What you have learnt</h2>
              <ol>
                <li>CBSE papers are set from NCERT books, so a good tutor starts there.</li>
                <li>In Class 10, 80 marks come from the paper and 20 from the school year.</li>
                <li>Home tuition starts from {stages[0].home} a month. Online classes start from {stages[0].online}.</li>
                <li>You can see up to three tutor profiles, and take a demo class, before you decide.</li>
              </ol>
              <BookLink className="tb-button">Find a CBSE tutor</BookLink>
            </div>
            <Areas className="tb-areas" linkClassName="tb-link" />
          </section>
        </div>
      </div>

      <nav className="tb-next" aria-label="Other boards">
        <div className="tb-wrap">
          <h2>Other chapters</h2>
          <ol>
            {otherBoards(page.id).map((board, index) => (
              <li key={board.id}><Link to={board.to}><b>{index + 2}</b><span>{board.title}</span><i aria-hidden="true" /><em>{board.text}</em></Link></li>
            ))}
          </ol>
        </div>
      </nav>
    </BoardShell>
  );
}
