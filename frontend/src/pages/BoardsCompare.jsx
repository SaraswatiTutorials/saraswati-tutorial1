import { useState } from "react";
import { Link } from "react-router-dom";
import Seo from "../components/seo/Seo";
import Doodle from "../components/resources/Doodle";
import { DeskFaqs, DeskPage, DeskSection } from "../components/resources/Desk";
import { BOARD_PHOTOS } from "../components/boards/photos";
import { BOARD_LINKS } from "../components/boards/links";
import { BOARDS_HUB, BOARDS_UPDATED, BOARD_PAGE_LIST, CHOOSING, COMPARE_FAQS, COMPARE_ROWS, HUB_CRUMBS, MATHS_PAPERS, NOTICES, SWITCHING } from "../seo/boards";
import { SITE_URL, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema } from "../seo/site";
import { formatDay } from "../utils/studyPlan";
import { trackEvent } from "../utils/analytics";

// Boards > Compare: all six boards side by side. Text is in seo/boards.js.

const PHOTO = BOARD_PHOTOS["board-compare"];
const Pin = ({ color }) => <i className="desk-pin" style={{ "--pin": color }} aria-hidden="true" />;
const SHORT = { cbse: "CBSE", icse: "ICSE", igcse: "IGCSE", ib: "IB", karnataka: "SSLC and PUC", nios: "NIOS" };
const IDS = BOARD_PAGE_LIST.map((board) => board.id);

const SCHEMA = [
  organizationSchema(),
  breadcrumbSchema(HUB_CRUMBS),
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "School boards we teach in Bangalore",
    itemListElement: BOARD_PAGE_LIST.map((board, index) => ({ "@type": "ListItem", position: index + 1, name: board.heading, url: absoluteUrl(board.path) })),
  },
  faqSchema(COMPARE_FAQS),
];

// The page opens on the school notice board: the notice, a photo, and one note for each board
function NoticeBoard() {
  return (
    <header className="desk-felt">
      <div className="desk-wrap">
        <div className="desk-felt-top">
          <div className="desk-notice">
            <Pin color="#d8404f" />
            <p className="desk-notice-head"><span>Notice for parents</span><span>Date: {formatDay(BOARDS_UPDATED, { weekday: false, year: true })}</span></p>
            <h1>{BOARDS_HUB.h1}</h1>
            <p>{BOARDS_HUB.intro}</p>
            <div className="desk-hero-actions">
              <a href="#compare" className="desk-button">Compare the boards</a>
              <Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")} className="desk-button is-quiet">Book a demo class</Link>
            </div>
          </div>
          <figure className="desk-pinned">
            <Pin color="#f2b92c" />
            <img src={PHOTO.src} srcSet={PHOTO.srcSet} sizes="(min-width: 900px) 440px, 80vw" width={PHOTO.width} height={PHOTO.height} alt={PHOTO.alt} fetchpriority="high" decoding="async" />
            <figcaption className="desk-hand">The right teacher makes the difference</figcaption>
          </figure>
        </div>
        <ul className="desk-notes">
          {NOTICES.map((note, index) => (
            <li key={note.id} style={{ "--turn": `${[-1.6, 1.2, -0.7, 1.5, -1.1, 0.9][index]}deg` }}>
              <Link to={note.board.path}>
                <Pin color={["#3d6fe0", "#d8404f", "#f2b92c"][index % 3]} />
                <img src={BOARD_LINKS.find((link) => link.id === note.id).photo} alt="" width="192" height="144" />
                <span>
                  <strong>{note.board.name}</strong>
                  <span>{note.line}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

// Every board is in the table; on a phone only the two chosen columns are shown
function MarkSheet() {
  const [pair, setPair] = useState(["cbse", "icse"]);
  const choose = (side, id) => setPair(([first, second]) => {
    const other = side === 0 ? second : first;
    const next = id === other ? (side === 0 ? first : second) : other;
    return side === 0 ? [id, next] : [next, id];
  });
  return (
    <DeskSection id="compare" onDesk title="All six, side by side" lead="Exam facts are from the boards' 2026–27 papers and rules. Fees are the lowest monthly fee for one Class 10 student.">
      <div className="mt-8 grid grid-cols-2 gap-3 lg:hidden">
        {[0, 1].map((side) => (
          <div key={side} className="desk-field">
            <label htmlFor={`board-${side}`}>{side ? "with" : "Compare"}</label>
            <select id={`board-${side}`} value={pair[side]} onChange={(event) => choose(side, event.target.value)}>
              {IDS.map((id) => <option key={id} value={id}>{SHORT[id]}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="desk-sheet mt-6 rounded-sm lg:mt-10">
        <table className="desk-marksheet">
          <thead>
            <tr>
              <td />
              {IDS.map((id) => (
                <th key={id} scope="col" className={pair.includes(id) ? "is-picked" : ""}><Link to={BOARD_PAGE_LIST.find((board) => board.id === id).path}>{SHORT[id]}</Link></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((row) => (
              <tr key={row.label} className={row.fee ? "is-fee" : ""}>
                <th scope="row">{row.label}</th>
                {IDS.map((id) => <td key={id} className={pair.includes(id) ? "is-picked" : ""}>{row.values[id]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DeskSection>
  );
}

function MathsPapers() {
  return (
    <DeskSection title="The Class 10 Maths paper in four boards" lead="The same subject, set in four ways. The notes on each board's page show every section.">
      <div className="desk-sheet mt-10 rounded-sm">
        <table className="desk-fees is-maths">
          <thead><tr><th scope="col">Paper</th><th scope="col">Time</th><th scope="col">Marks</th><th scope="col">Choice of questions</th><th scope="col">Calculator</th></tr></thead>
          <tbody>
            {MATHS_PAPERS.map((paper) => (
              <tr key={paper.board}>
                <th scope="row">{paper.board}</th>
                <td data-label="Time">{paper.time}</td>
                <td data-label="Marks"><b>{paper.marks}</b></td>
                <td data-label="Choice">{paper.choice}</td>
                <td data-label="Calculator">{paper.calculator}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DeskSection>
  );
}

function Choosing() {
  return (
    <DeskSection onDesk title={<>Which one <span className="desk-mark">suits your child?</span></>} lead="Start from your family, not from the name of the board. Find the line that sounds like you.">
      <ol className="desk-choose mt-10">
        {CHOOSING.map((item) => (
          <li key={item.to}>
            <h3>{item.if}</h3>
            <Doodle name="arrow" style={{ "--mark": "var(--d-soft)" }} />
            <p className="desk-hand"><Link to={item.to}>{item.then}</Link></p>
          </li>
        ))}
      </ol>
    </DeskSection>
  );
}

function Switching() {
  return (
    <DeskSection title="Moving from one board to another">
      <ol className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
        {SWITCHING.map((tip, index) => (
          <li key={tip.title} className="grid grid-cols-[62px_minmax(0,1fr)] gap-4">
            <span className="desk-number desk-hand"><Doodle name="circle" /><span className="relative">{index + 1}</span></span>
            <div>
              <h3 className="text-[21px] font-extrabold leading-tight tracking-tight" style={{ marginTop: 12 }}>{tip.title}</h3>
              <p className="mt-2 text-[16.5px] leading-relaxed" style={{ color: "var(--ink-2)" }}>{tip.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </DeskSection>
  );
}

export default function BoardsCompare() {
  return (
    <DeskPage city="Bangalore">
      <Seo title={BOARDS_HUB.title} description={BOARDS_HUB.description} path={BOARDS_HUB.path} image={`${SITE_URL}${PHOTO.src}`} schema={SCHEMA} />
      <NoticeBoard />
      <MarkSheet />
      <MathsPapers />
      <Choosing />
      <Switching />
      <DeskFaqs title="Questions parents ask about boards" faqs={COMPARE_FAQS} />
      <section className="desk-felt is-end">
        <div className="desk-wrap">
          <div className="desk-notice">
            <Pin color="#d8404f" />
            <h2>We have tutors for all six</h2>
            <p>Tell us the board, class and subjects. We send up to three tutor profiles, and your child takes a demo class before you confirm.</p>
            <div className="desk-hero-actions"><Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")} className="desk-button">Book a demo class</Link></div>
          </div>
        </div>
      </section>
    </DeskPage>
  );
}
