import { useState } from "react";
import { Link } from "react-router-dom";
import RichText from "../../components/seo/RichText";
import { Areas, BoardPhoto, BoardShell, BookLink, Subjects, WhatsAppLink, otherBoards } from "../../components/boards/shared";
import { BOARD_PAGES } from "../../seo/boards";
import "../../styles/boards/ib.css";

// IB: a drawing-board sheet. The Diploma is a wheel drawn with a compass, the 45 points are
// read off a protractor, the fees sit along a wooden scale, and the sheet ends in a title block.

const page = BOARD_PAGES["/ib-tuition-bangalore"];

const GROUPS = ["Language and literature", "Language acquisition", "Individuals and societies", "Sciences", "Mathematics", "The arts"];
const CORE = [
  ["Theory of Knowledge", "A course and an essay about how we know what we know."],
  ["Extended Essay", "Up to 4,000 words on one question your child chooses."],
  ["Creativity, Activity, Service", "Regular work outside the classroom, with a record of it."],
];

// ── Drawing helpers: angles in degrees, clockwise from the right, on a 600 x 600 sheet ──
const point = (radius, angle, centre = 300) => [centre + radius * Math.cos((angle * Math.PI) / 180), centre + radius * Math.sin((angle * Math.PI) / 180)].map((value) => value.toFixed(2)).join(" ");
const arc = (radius, from, to, centre) => `M${point(radius, from, centre)}A${radius} ${radius} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${point(radius, to, centre)}`;
// Words in the lower half of a circle run the other way, so they are not upside down
const wordArc = (radius, middle, half) => (Math.sin((middle * Math.PI) / 180) > 0.1 ? arc(radius + 11, middle + half, middle - half) : arc(radius, middle - half, middle + half));

function Wheel() {
  const groups = GROUPS.map((name, index) => ({ name, middle: -90 + index * 60 }));
  const core = ["Theory of Knowledge", "Extended Essay", "CAS"].map((name, index) => ({ name, middle: -90 + index * 120 }));
  return (
    <div className="bp-wheel">
      <svg viewBox="-30 -30 660 660" role="img" aria-label={`The IB Diploma as a wheel. Six subject groups on the outside: ${GROUPS.join(", ")}. Inside them the core: Theory of Knowledge, the Extended Essay, and Creativity, Activity and Service.`}>
        <path className="bp-centre" d="M300 -26V626M-26 300H626" />
        {[290, 226, 182].map((radius, index) => <circle key={radius} className="bp-draw" style={{ "--wait": `${index * 0.35}s` }} cx="300" cy="300" r={radius} pathLength="1" />)}
        {groups.map((group) => <path key={group.name} className="bp-draw" style={{ "--wait": "1s" }} pathLength="1" d={`M${point(226, group.middle - 30)}L${point(290, group.middle - 30)}`} />)}
        {core.map((item) => <path key={item.name} className="bp-draw" style={{ "--wait": "1s" }} pathLength="1" d={`M${point(182, item.middle - 60)}L${point(226, item.middle - 60)}`} />)}
        {groups.map((group, index) => (
          <g key={group.name}>
            <path id={`bp-group-${index}`} d={wordArc(252, group.middle, 30)} fill="none" />
            <text className="bp-group"><textPath href={`#bp-group-${index}`} startOffset="50%">{group.name}</textPath></text>
          </g>
        ))}
        {core.map((item, index) => (
          <g key={item.name}>
            <path id={`bp-core-${index}`} d={wordArc(198, item.middle, 58)} fill="none" />
            <text className="bp-core"><textPath href={`#bp-core-${index}`} startOffset="50%">{item.name}</textPath></text>
          </g>
        ))}
        {/* One subject group is a sixth of the circle */}
        <path className="bp-thin" d={arc(312, -60, 0)} />
        <path className="bp-thin" d={`M${point(294, -60)}L${point(322, -60)}M${point(294, 0)}L${point(322, 0)}`} />
        <text className="bp-size" x="578" y="126">60°</text>
      </svg>
      <div className="bp-wheel-photo"><BoardPhoto name={page.photo.name} priority sizes="(min-width: 900px) 330px, 54vw" /></div>
    </div>
  );
}

// Ages of the three programmes, with dimension lines as on a plan
const AGE_FROM = 3;
const AGE_TO = 19;
const PROGRAMMES = [["Primary Years, PYP", 3, 12], ["Middle Years, MYP", 11, 16], ["Diploma, DP", 16, 19]];
const ageLeft = (age) => `${((age - AGE_FROM) / (AGE_TO - AGE_FROM)) * 100}%`;

function Programmes() {
  return (
    <figure className="bp-ages">
      {PROGRAMMES.map(([name, from, to]) => (
        <div key={name} style={{ marginLeft: ageLeft(from), width: `${((to - from) / (AGE_TO - AGE_FROM)) * 100}%` }}>
          <span>{name}</span>
          <i><b>{from}</b><b>{to}</b></i>
        </div>
      ))}
      <figcaption>Age of the student, in years</figcaption>
    </figure>
  );
}

// Six grades from 1 to 7, and up to 3 points for the essay and Theory of Knowledge
const TOP = 45;
const PASS = 24;
const dial = (value) => 180 + (value / TOP) * 180;

function Points() {
  const [grades, setGrades] = useState([5, 5, 6, 4, 6, 5]);
  const [extra, setExtra] = useState(2);
  const subjects = grades.reduce((sum, grade) => sum + grade, 0);
  const total = subjects + extra;
  const slider = (id, label, value, min, max, onChange) => (
    <div key={id} className="bp-slider">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} style={{ "--steps": max - min }} />
      <output htmlFor={id}>{value}</output>
    </div>
  );
  return (
    <section className="bp-section">
      <div className="bp-wrap">
        <h2>How the 45 points add up</h2>
        <p className="bp-lead">Move the markers to see a total. Six subjects give up to 7 points each. The Extended Essay and Theory of Knowledge can add three more.</p>
        <div className="bp-points">
          <div>
            {GROUPS.map((name, index) => slider(`bp-grade-${index}`, name, grades[index], 1, 7, (value) => setGrades(grades.map((grade, at) => (at === index ? value : grade)))))}
            {slider("bp-extra", "Essay and Theory of Knowledge", extra, 0, 3, setExtra)}
          </div>
          <div className="bp-dial">
            <svg viewBox="0 0 600 345" aria-hidden="true">
              <path className="bp-line" d={`${arc(280, 180, 360)}M20 300H580`} />
              <path className="bp-thin" d={arc(214, 180, 360)} />
              <path className="bp-passed" d={arc(247, dial(PASS), 360)} />
              {Array.from({ length: TOP + 1 }, (_, value) => <path key={value} className={value % 5 ? "bp-thin" : "bp-line"} d={`M${point(280, dial(value))}L${point(value % 5 ? 268 : 258, dial(value))}`} />)}
              {Array.from({ length: 10 }, (_, index) => index * 5).map((value) => { const [x, y] = point(238, dial(value)).split(" "); return <text key={value} x={x} y={Number(y) + (value % TOP ? 6 : -10)}>{value}</text>; })}
              <path className="bp-pass-mark" d={`M${point(196, dial(PASS))}L${point(290, dial(PASS))}`} />
              <g className="bp-needle" style={{ transform: `rotate(${(total / TOP) * 180}deg)` }}><path d="M300 294L86 300L300 306Z" /><circle cx="300" cy="300" r="13" /></g>
            </svg>
            <p className="bp-total" aria-live="polite"><b>{total}</b> <span>of 45</span></p>
            <p>{total >= PASS ? "24 or more, so the points are enough. The diploma has some other conditions too, such as completing CAS." : `${PASS - total} more needed to reach 24, the lowest total for the diploma.`}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// 40%, 40% and 20% of a circle are 144, 144 and 72 degrees
const SLICES = [{ from: -90, to: 54 }, { from: 54, to: 198 }, { from: 198, to: 270 }];

function MathsMarks({ paper }) {
  return (
    <section className="bp-section is-sheet">
      <div className="bp-wrap bp-maths">
        <div>
          <h2>{paper.title}</h2>
          <p className="bp-lead">{paper.lead} Set square and compass out: the marks make this circle.</p>
          <ol>
            {paper.sections.map((section) => (
              <li key={section.name}>
                <h3>{section.name} <b>{section.sum}</b></h3>
                <p>{section.what}.</p>
                <p className="bp-hand">{section.note}</p>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <svg viewBox="0 0 600 600" aria-hidden="true">
            <defs><pattern id="bp-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" /></pattern></defs>
            <path d={`${arc(250, 198, 270)}L300 300Z`} fill="url(#bp-hatch)" />
            <circle className="bp-line" cx="300" cy="300" r="250" />
            {SLICES.map((slice) => <path key={slice.from} className="bp-line" d={`M300 300L${point(274, slice.from)}`} />)}
            {SLICES.map((slice, index) => <path key={slice.from} className="bp-thin" d={arc(62 + index * 9, slice.from, slice.to)} />)}
            {SLICES.map((slice, index) => {
              const middle = (slice.from + slice.to) / 2;
              const [x, y] = point(168, middle).split(" ").map(Number);
              return <g key={slice.from}>{index === 2 && <rect x={x - 74} y={y - 31} width="148" height="66" />}<text x={x} y={y} className="bp-slice">{paper.sections[index].name}</text><text x={x} y={y + 26}>{slice.to - slice.from}°</text></g>;
            })}
          </svg>
          <ul>{[`${paper.time}. The final grade is ${paper.marks}.`, ...paper.instructions].map((text) => <li key={text}>{text}</li>)}</ul>
        </div>
        <p className="bp-after">{paper.after} Source: <a href={paper.source.href} target="_blank" rel="noopener noreferrer" className="bp-link">{paper.source.label}</a>.</p>
      </div>
    </section>
  );
}

// The fee table is laid along a scale of Grades 1 to 12
const SPANS = [[1, 5], [6, 8], [9, 10], [11, 12]];

function FeeScale() {
  return (
    <section id="fees" className="bp-section">
      <div className="bp-wrap">
        <h2>IB tuition by grade, with fees</h2>
        <p className="bp-lead">The lowest monthly fee for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. Every fee is in the <Link to="/#plans" className="bp-link">Plans section</Link>.</p>
        <ol className="bp-scale">
          {page.stages.map((item, index) => {
            const [from, to] = SPANS[index];
            return (
              <li key={item.name} style={{ "--grades": to - from + 1 }}>
                <p className="bp-ruler" aria-hidden="true">{Array.from({ length: to - from + 1 }, (_, at) => <span key={at}>{from + at}</span>)}</p>
                <h3>{item.name}</h3>
                <p>{item.text}</p>
                <dl>
                  <div><dt>At home</dt><dd>from <b>{item.home}</b></dd></div>
                  <div><dt>Online</dt><dd>from <b>{item.online}</b></dd></div>
                </dl>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default function IbPage() {
  const { about, dates } = page;
  return (
    <BoardShell page={page} look="bp">
      <header className="bp-hero">
        <div className="bp-wrap">
          <h1><strong>IB</strong> home tuition in Bangalore</h1>
          <div className="bp-plan">
            <div className="bp-intro">
              <p>{page.intro}</p>
              <BookLink className="bp-button" />
              <a href="#fees" className="bp-link">Fees from {page.stages[0].home} a month</a>
            </div>
            <Wheel />
            <dl className="bp-corelist">
              {CORE.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
            </dl>
          </div>
        </div>
      </header>

      <section className="bp-section is-sheet">
        <div className="bp-wrap bp-about">
          <h2>{about.title}</h2>
          <div>
            {about.text.map((text) => <p key={text}>{text}</p>)}
          </div>
          <div>
            <Programmes />
            <figure className="bp-photo"><BoardPhoto name={about.photo.name} sizes="(min-width: 900px) 520px, 92vw" /></figure>
          </div>
        </div>
      </section>

      <Points />
      <MathsMarks paper={page.paper} />

      <section className="bp-section">
        <div className="bp-wrap">
          <h2>What the board asks, and what the tutor does</h2>
          <ol className="bp-notes">
            {page.pairs.map(([ask, answer], index) => (
              <li key={ask}><b aria-hidden="true">{index + 1}</b><h3>{ask}</h3><p className="bp-hand">{answer}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bp-section is-sheet">
        <div className="bp-wrap bp-subjects">
          <h2>Subjects and exam dates</h2>
          <p><Subjects page={page} linkClassName="bp-link" /> Not sure which level? Ask us on <WhatsAppLink className="bp-link" />.</p>
          <dl>{dates.lines.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </div>
      </section>

      <FeeScale />

      <section className="bp-section is-sheet">
        <div className="bp-wrap">
          <h2>General notes, for parents</h2>
          <ol className="bp-faqs">
            {page.faqs.map((faq) => <li key={faq.q}><h3>{faq.q}</h3><p><RichText text={faq.a} linkClassName="bp-link" /></p></li>)}
          </ol>
        </div>
      </section>

      <section className="bp-section bp-end">
        <div className="bp-wrap">
          <nav aria-label="Other boards">
            <p>Other sheets in this set</p>
            <ol>{otherBoards(page.id).map((board) => <li key={board.id}><Link to={board.to}>{board.title}</Link></li>)}</ol>
          </nav>
          <div className="bp-block">
            <div className="is-wide">
              <h2>Find an IB tutor</h2>
              <p>Tell us the grade, subjects and levels, and your area. We send up to three tutor profiles, and your child takes a demo class before you confirm.</p>
              <BookLink className="bp-button" />
            </div>
            <p><span>Scale</span>1 : 1, one tutor and one student</p>
            <p><span>Levels</span>HL and SL, MYP, PYP</p>
            <p><span>Drawn by</span>Saraswati Tutorials</p>
            <p><span>Checked by</span>You, in a demo class</p>
          </div>
          <Areas className="bp-areas" linkClassName="bp-link" />
        </div>
      </section>
    </BoardShell>
  );
}
