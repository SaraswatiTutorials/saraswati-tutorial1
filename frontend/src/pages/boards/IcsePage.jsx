import { useState } from "react";
import { Link } from "react-router-dom";
import RichText from "../../components/seo/RichText";
import { Areas, BoardPhoto, BoardShell, BookLink, Subjects, WhatsAppLink, examDates, otherBoards, usePicker } from "../../components/boards/shared";
import { BOARD_PAGES } from "../../seo/boards";
import hero from "../../assets/boards/board-icse-wide-1920.webp";
import heroSmall from "../../assets/boards/board-icse-wide-960.webp";
import "../../styles/boards/icse.css";

// ICSE and ISC: a school library. Subjects stand on a shelf by their library numbers, the
// exam dates are on the date slip, and the fees are in the drawers of the card cabinet.

const page = BOARD_PAGES["/icse-tuition-bangalore"];

// Class 10 subjects with their Dewey numbers, as on any library shelf
const SHELF = [
  { call: "005", code: "COM", title: "Computer Applications", split: [50, 50], cloth: "#3c4a52", height: 86, text: "Programs in Java. Half of the marks are for practical work, so your child has to type and run the programs, not only read them." },
  { call: "420", code: "ENG", title: "English Language", split: [80, 20], cloth: "#7d2b2b", height: 96, text: "Composition, letter or email, notice, comprehension and grammar. The tutor marks one written piece every week.", to: "/english-tuition-bangalore" },
  { call: "490", code: "LAN", title: "Second Language", split: [80, 20], cloth: "#b5792a", height: 80, text: "Usually Hindi or Kannada. Essay, letter, comprehension and grammar, along with the set book." },
  { call: "510", code: "MAT", title: "Mathematics", split: [80, 20], cloth: "#234a78", height: 100, text: "Algebra, geometry, trigonometry, statistics, and everyday sums such as GST and banking.", to: "/maths-home-tuition-bangalore" },
  { call: "530", code: "PHY", title: "Physics", split: [80, 20], cloth: "#8a4b23", height: 92, text: "Force, light, sound, electricity and heat. A sum needs the formula, the working and the unit.", to: "/physics-home-tuition-bangalore" },
  { call: "540", code: "CHE", title: "Chemistry", split: [80, 20], cloth: "#5c3a66", height: 84, text: "Mole concept, electrolysis, metals and organic chemistry. Equations are practised until they balance every time.", to: "/chemistry-home-tuition-bangalore" },
  { call: "570", code: "BIO", title: "Biology", split: [80, 20], cloth: "#3e6b3a", height: 94, text: "Cells, genetics, plants and the human body. Labelled diagrams are easy marks once the hand knows them.", to: "/biology-home-tuition-bangalore" },
  { call: "820", code: "LIT", title: "English Literature", split: [80, 20], cloth: "#9c3d3a", height: 88, text: "A play, short stories and poems, all set by the board. Read aloud first, then answered from the extract.", to: "/english-tuition-bangalore" },
  { call: "910", code: "GEO", title: "Geography", split: [80, 20], cloth: "#2d6a6b", height: 82, text: "Map work, then the climate, soil, farming and industry of India. The map question is worth weekly practice." },
  { call: "954", code: "HIS", title: "History and Civics", split: [80, 20], cloth: "#6b5a2a", height: 97, text: "The freedom movement, the world wars and how Parliament works. Points first, then full sentences." },
];

// Marks for questions 1 to 10. The first three are compulsory, and any four of the rest count.
const QUESTIONS = [15, 12, 13, 10, 10, 10, 10, 10, 10, 10];
const COMPULSORY = 3;
const TO_CHOOSE = 4;

function Hero() {
  return (
    <header className="lib-hero">
      <div className="lib-hero-photo"><img src={hero} srcSet={`${heroSmall} 960w, ${hero} 1920w`} sizes="(min-width: 900px) 90vw, 130vw" width="1920" height="1280" alt="A girl reading a book between library shelves" fetchpriority="high" decoding="async" /></div>
      <div className="lib-wrap">
        <div className="lib-hero-text">
          <h1><strong>ICSE and ISC</strong> home tuition in Bangalore</h1>
          <p>{page.intro}</p>
          <div className="lib-actions">
            <BookLink className="lib-button" />
            <a href="#fees" className="lib-plain">Fees from {page.stages[0].home} a month</a>
          </div>
        </div>
        <div className="lib-slip">
          <p className="lib-slip-head">Exam dates, 2027</p>
          <dl>
            {examDates(page).map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd><span>{row.from}</span><i>to</i><span>{row.to}</span></dd>
              </div>
            ))}
          </dl>
          <p className="lib-slip-foot"><Link to="/exam-preparation">Make a study plan up to the exam</Link></p>
        </div>
      </div>
    </header>
  );
}

function Shelf() {
  const { picked, list, tab, panel } = usePicker(SHELF.length, 3);
  return (
    <section className="lib-green lib-shelf-section">
      <div className="lib-wrap">
        <h2>One paper for every subject</h2>
        <p className="lib-lead">These are the Class 10 papers, kept in library order. Take a book down to see what is inside.</p>
        <div className="lib-shelf">
          <div className="lib-books" {...list} aria-label="Class 10 subjects">
            {SHELF.map((book, index) => (
              <button key={book.call} {...tab(index)} className="lib-book" style={{ "--cloth": book.cloth, "--tall": `${book.height}%` }}>
                <span className="lib-book-title">{book.title}</span>
                <span className="lib-book-label" aria-hidden="true">{book.call}<br />{book.code}</span>
              </button>
            ))}
          </div>
          <div className="lib-pulled">
            {SHELF.map((book, index) => (
              <div key={book.call} {...panel(index)} className="lib-card">
                <p className="lib-call" aria-hidden="true">{book.call}<br />{book.code}</p>
                <div>
                  <h3>{book.title}</h3>
                  <p>{book.text}</p>
                  <p className="lib-split"><span>Written paper <b>{book.split[0]}</b></span><span>{book.split[1] === 50 ? "Practical work" : "Internal marks"} <b>{book.split[1]}</b></span></p>
                  {book.to && <Link to={book.to} className="lib-link">{book.title.replace("English Literature", "English").replace("English Language", "English")} tutors in Bangalore</Link>}
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="lib-shelf-note"><Subjects page={page} linkClassName="lib-link" /> Not sure which to start with? Ask us on <WhatsAppLink className="lib-link" />.</p>
      </div>
    </section>
  );
}

// Ten questions on ten slips. The reader picks four from Section B, as in the exam hall.
function ChooseFour({ paper }) {
  const [chosen, setChosen] = useState([4, 6, 7, 9]);
  const [full, setFull] = useState(false);
  const toggle = (number) => {
    if (chosen.includes(number)) { setChosen(chosen.filter((item) => item !== number)); setFull(false); }
    else if (chosen.length < TO_CHOOSE) { setChosen([...chosen, number]); setFull(false); }
    else setFull(true);
  };
  const left = TO_CHOOSE - chosen.length;
  const message = full ? "Only four are marked. Put one back first." : left ? `${chosen.length} chosen, ${left} more to pick.` : "Four chosen: 4 × 10 = 40 marks. Leave the other three.";
  return (
    <section className="lib-cream lib-paper">
      <div className="lib-wrap">
        <h2>Seven questions, and your child picks four</h2>
        <p className="lib-lead">{paper.lead} Here it is as ten slips. Try picking four from Section B.</p>
        <div className="lib-slips">
          <div className="lib-part">
            <h3>Section A <span>All compulsory, 40 marks</span></h3>
            <ul>
              {QUESTIONS.slice(0, COMPULSORY).map((marks, index) => (
                <li key={index} className="lib-q is-fixed"><b>{index + 1}</b><span>{marks} marks</span></li>
              ))}
            </ul>
          </div>
          <div className="lib-part">
            <h3>Section B <span>Any four, 40 marks</span></h3>
            <ul>
              {QUESTIONS.slice(COMPULSORY).map((marks, index) => {
                const number = index + COMPULSORY + 1;
                return (
                  <li key={number}>
                    <button type="button" className="lib-q" aria-pressed={chosen.includes(number)} aria-label={`Question ${number}, ${marks} marks`} onClick={() => toggle(number)}><b>{number}</b><span>{marks} marks</span></button>
                  </li>
                );
              })}
            </ul>
            <p className={`lib-count ${full ? "is-full" : ""}`} aria-live="polite">{message}</p>
          </div>
        </div>
        <div className="lib-advice">
          <div>
            <h3>In the exam hall</h3>
            <ul>{[`${paper.time} for ${paper.marks} marks.`, ...paper.instructions].map((text) => <li key={text}>{text}</li>)}</ul>
          </div>
          {paper.sections.map((section) => (
            <div key={section.name}>
              <h3>{section.name.replace(/Section [AB], /, "")}</h3>
              <p>{section.what.replace(/\.?$/, ".")} <b>{section.sum}</b></p>
              <p className="lib-says">{section.note}</p>
            </div>
          ))}
        </div>
        <p className="lib-after">{paper.after} Source: <a href={paper.source.href} target="_blank" rel="noopener noreferrer" className="lib-link">{paper.source.label}</a>.</p>
      </div>
    </section>
  );
}

// English Literature has a play, so this part of the page is one
function Play() {
  return (
    <section className="lib-play">
      <div className="lib-wrap">
        <h2>The Board and the Tutor</h2>
        <p className="lib-play-by">a short play in four scenes</p>
        <div className="lib-script">
          <p className="lib-stage">A dining table in Bangalore, five in the evening. A pencil box, an open book, two cups of tea.</p>
          <ol>
            {page.pairs.map(([ask, answer]) => (
              <li key={ask}>
                <h3><span>The Board</span>{ask}</h3>
                <p><span>The Tutor</span><em>{answer}</em></p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Drawers() {
  return (
    <section id="fees" className="lib-cream lib-fees">
      <div className="lib-wrap">
        <h2>ICSE and ISC tuition by class, with fees</h2>
        <p className="lib-lead">The lowest monthly fee for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. Every fee is in the <Link to="/#plans" className="lib-link">Plans section</Link>.</p>
        <ul className="lib-cabinet">
          {page.stages.map((item) => (
            <li key={item.name}>
              <div className="lib-drawer-card">
                <p>{item.text}</p>
                <dl>
                  <div><dt>At home</dt><dd>from <b>{item.home}</b></dd></div>
                  <div><dt>Online</dt><dd>from <b>{item.online}</b></dd></div>
                </dl>
              </div>
              <div className="lib-drawer-front"><h3>{item.name}</h3><i aria-hidden="true" /></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const CLOTH = ["#234a78", "#7d2b2b", "#b5792a", "#3e6b3a", "#5c3a66", "#8a4b23"];

export default function IcsePage() {
  const { about } = page;
  return (
    <BoardShell page={page} look="lib">
      <Hero />

      <section className="lib-cream lib-about">
        <div className="lib-wrap">
          <div className="lib-card is-large">
            <p className="lib-call" aria-hidden="true">371.2<br />CIS</p>
            <div>
              <h2>{about.title}</h2>
              {about.text.map((text) => <p key={text}>{text}</p>)}
            </div>
          </div>
          <figure>
            <BoardPhoto name={about.photo.name} sizes="(min-width: 900px) 440px, 92vw" />
            <figcaption>{about.photo.caption}</figcaption>
          </figure>
        </div>
      </section>

      <Shelf />
      <ChooseFour paper={page.paper} />
      <Play />
      <Drawers />

      <section className="lib-cream lib-ask">
        <div className="lib-wrap">
          <h2>Ask at the desk</h2>
          <div className="lib-ask-grid">
            {page.faqs.map((faq) => (
              <div key={faq.q}><h3>{faq.q}</h3><p><RichText text={faq.a} linkClassName="lib-link" /></p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="lib-green lib-end">
        <div className="lib-wrap">
          <div className="lib-member">
            <h2>Find an ICSE or ISC tutor</h2>
            <p>Tell us the class, subjects and your area. We send up to three tutor profiles, and your child takes a demo class before you confirm.</p>
            <BookLink className="lib-button is-dark" />
          </div>
          <nav className="lib-stack" aria-label="Other boards">
            <p>On the next shelves</p>
            <ul>
              {otherBoards(page.id).map((board, index) => (
                <li key={board.id} style={{ "--cloth": CLOTH[index], "--long": `${[86, 94, 80, 100, 88, 97][index]}%`, "--in": `${[6, 2, 11, 0, 8, 3][index]}%` }}><Link to={board.to}>{board.title}</Link></li>
              ))}
            </ul>
          </nav>
          <Areas className="lib-areas" linkClassName="lib-link" />
        </div>
      </section>
    </BoardShell>
  );
}
