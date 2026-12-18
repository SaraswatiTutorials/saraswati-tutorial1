import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Building2, CalendarClock, Laptop, LayoutDashboard, MapPin, Search, UserRound } from "lucide-react";
import { LoginLink, RegisterLink, TutorPhoto, TutorShell, otherTutorPages } from "../../components/tutors/shared";
import { usePicker } from "../../components/ui/usePicker";
import { cityOptions, gradeOptions, subjectOptions, travelDistanceOptions } from "../../data/tutorFormOptions";
import { TUTORS_UPDATED, TUTOR_PAGES } from "../../seo/tutors";
import "../../styles/tutors/noticeboard.css";

// Tutor Benefits: the notice board in a staff room. A typed circular gives the title, each
// benefit is pinned up on its own kind of paper, and there is a tutor's ID card to try out.

const page = TUTOR_PAGES["/tutor-benefits"];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const [YEAR, MONTH, DAY] = TUTORS_UPDATED.split("-").map(Number);
const DATE = `${DAY} ${MONTHS[MONTH - 1]} ${YEAR}`;

// The paper and the drawing for each note, in the order of page.why.items
const NOTES = [
  { paper: "index", Icon: Search },
  { paper: "yellow", Icon: MapPin },
  { paper: "page", Icon: Laptop },
  { paper: "pink", Icon: UserRound },
  { paper: "memo", Icon: BookOpen },
  { paper: "blue", Icon: CalendarClock },
  { paper: "graph", Icon: LayoutDashboard },
  { paper: "green", Icon: Building2 },
];

// The rubber stamp at the foot of the circular
function Stamp() {
  return (
    <svg className="nb-stamp" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" />
      <circle cx="60" cy="60" r="40" />
      <path id="nb-stamp-ring" d="M60 15a45 45 0 1 1 0 90a45 45 0 1 1 0-90" fill="none" stroke="none" />
      <text><textPath href="#nb-stamp-ring">SARASWATI TUTORIALS · BANGALORE · MUMBAI ·</textPath></text>
      <text x="60" y="66" textAnchor="middle" className="is-big">TUTORS</text>
    </svg>
  );
}

function Hero() {
  return (
    <header className="nb-hero">
      <div className="nb-wrap nb-hero-grid">
        <div className="nb-circular">
          <i className="nb-pin is-red" aria-hidden="true" />
          <p className="nb-letterhead"><b>Saraswati Tutorials</b><span>Bangalore · Mumbai</span></p>
          <p className="nb-ref"><span>Circular No. 1</span><span>Date: {DATE}</span></p>
          <p className="nb-to">To: all tutors, and tutors to be</p>
          <h1>{page.h1}</h1>
          <p className="nb-intro">{page.intro} Each note on this board is one of them.</p>
          <div className="nb-actions">
            <RegisterLink className="nb-button" />
            <LoginLink className="nb-plain" />
          </div>
          <div className="nb-sign">
            <p>The Saraswati Tutorials team</p>
            <Stamp />
          </div>
        </div>
        <div className="nb-hero-side">
          <figure className="nb-polaroid is-hero">
            <i className="nb-tape" aria-hidden="true" />
            <TutorPhoto name={page.photo} priority sizes="(min-width: 980px) 360px, 80vw" />
            <figcaption>Teach from where you are.</figcaption>
          </figure>
          <a href="#why" className="nb-sticky-link">
            <i className="nb-pin is-blue" aria-hidden="true" />
            {page.why.items.length} notes below. Read them all
          </a>
        </div>
      </div>
    </header>
  );
}

const HOME = { x: 0, y: 0 };
const within = (value, low, high) => Math.min(high, Math.max(low, value));

// The notes can be moved around the board: with a mouse by any part of the note, and with a
// finger by its pin, so the page still scrolls under a finger. They stay inside the board.
function useMovableNotes(count) {
  const board = useRef(null);
  const drag = useRef(null);
  const [places, setPlaces] = useState(() => Array.from({ length: count }, () => HOME));
  const [lifted, setLifted] = useState(null);
  const [onTop, setOnTop] = useState(null);
  const start = (index, event) => {
    if (event.button !== 0 || (event.pointerType !== "mouse" && !event.target.closest(".nb-pin"))) return;
    const area = board.current.getBoundingClientRect();
    const note = event.currentTarget.getBoundingClientRect();
    const from = places[index];
    drag.current = {
      index, from, x: event.clientX, y: event.clientY,
      left: from.x + area.left - note.left, right: from.x + area.right - note.right,
      top: from.y + area.top - note.top - 30, bottom: from.y + area.bottom - note.bottom + 30,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    setLifted(index);
    setOnTop(index);
  };
  const move = (event) => {
    const now = drag.current;
    if (!now) return;
    const place = { x: within(now.from.x + event.clientX - now.x, now.left, now.right), y: within(now.from.y + event.clientY - now.y, now.top, now.bottom) };
    setPlaces((list) => list.map((item, i) => (i === now.index ? place : item)));
  };
  const end = () => { drag.current = null; setLifted(null); };
  const tidy = () => { setPlaces((list) => list.map(() => HOME)); setOnTop(null); };
  const moved = places.some((place) => place.x || place.y);
  const noteProps = (index) => ({
    onPointerDown: (event) => start(index, event),
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
    style: { "--x": `${places[index].x}px`, "--y": `${places[index].y}px`, zIndex: onTop === index ? 3 : undefined },
  });
  return { board, lifted, moved, tidy, noteProps };
}

function Notes() {
  const { heading, items } = page.why;
  const { board, lifted, moved, tidy, noteProps } = useMovableNotes(items.length);
  return (
    <section id="why" className="nb-why">
      <div className="nb-wrap">
        <h2 className="nb-label">{heading}</h2>
        <div className="nb-board-bar">
          <p>Move the notes around the board. On a phone, drag a note by its pin.</p>
          {moved && <button type="button" onClick={tidy}>Tidy the board</button>}
        </div>
        <ul ref={board} className="nb-notes">
          {items.map((item, index) => {
            const { paper, Icon } = NOTES[index];
            return (
              <li key={item.title} className={`nb-note is-${paper} ${lifted === index ? "is-lifted" : ""}`} {...noteProps(index)}>
                <i className="nb-pin" aria-hidden="true" />
                <Icon className="nb-icon" aria-hidden="true" strokeWidth={1.8} />
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// "Class 6-8 (Middle)" to "6 to 8"
const classesOf = (grade) => grade.match(/(\d+)-(\d+)/).slice(1).join(" to ");
const KM = travelDistanceOptions.map((option) => ({ option, km: parseInt(option, 10) }));

// A tutor's ID card to fill in by tapping. Nothing here is saved or sent.
function CardMaker() {
  const [subjects, setSubjects] = useState(["Mathematics", "Science"]);
  const [grades, setGrades] = useState([gradeOptions[1]]);
  const [city, setCity] = useState(cityOptions[0]);
  const [online, setOnline] = useState(false);
  const [distance, setDistance] = useState(KM[1].option);
  // Each change gives the card a new key, so it swings on its strap again
  const [swing, setSwing] = useState(0);
  const toggle = (setList, value) => setList((list) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]));
  const reach = KM.findIndex((item) => item.option === distance);
  const farthest = reach === KM.length - 1;
  const shownSubjects = subjects.length > 3 ? `${subjects.slice(0, 3).join(", ")} +${subjects.length - 3}` : subjects.join(", ");
  const shownClasses = gradeOptions.filter((grade) => grades.includes(grade)).map(classesOf).join(", ");

  return (
    <section className="nb-maker" aria-labelledby="nb-maker-title">
      <div className="nb-wrap">
        <h2 id="nb-maker-title" className="nb-label">Make your tutor card</h2>
        <p className="nb-lead">Tap what you teach, and see where your students would come from. This is only to try: nothing you pick here is saved or sent.</p>
        <div className="nb-maker-grid">
          <div className="nb-hang">
            <svg className="nb-strap" viewBox="0 0 200 84" aria-hidden="true"><path d="M100 8 40 84M100 8l60 76" /><circle cx="100" cy="8" r="7" /></svg>
            <div className="nb-id" key={swing}>
              <p className="nb-id-top"><b>Saraswati Tutorials</b><span>Tutor</span></p>
              <div className="nb-id-body">
                <div className="nb-id-photo" aria-hidden="true"><UserRound strokeWidth={1.4} /><span>Your photo</span></div>
                <dl>
                  <div><dt>Name</dt><dd className="is-blank">Your name</dd></div>
                  <div><dt>Subjects</dt><dd>{shownSubjects || "Pick a subject"}</dd></div>
                  <div><dt>Classes</dt><dd>{shownClasses || "Pick a class"}</dd></div>
                  <div><dt>City</dt><dd>{city}</dd></div>
                  <div><dt>Teaches</dt><dd>{online ? "Online, from home" : farthest ? "At home, 20 km or more" : `At home, up to ${distance}`}</dd></div>
                </dl>
              </div>
              <p className="nb-id-foot"><span className="nb-barcode" aria-hidden="true" /><span>Example card</span></p>
            </div>
          </div>

          <div className="nb-form" onChange={() => setSwing((count) => count + 1)}>
            <i className="nb-pin is-green" aria-hidden="true" />
            <fieldset>
              <legend>I teach</legend>
              <div className="nb-chips">
                {subjectOptions.map((subject) => (
                  <label key={subject}><input type="checkbox" checked={subjects.includes(subject)} onChange={() => toggle(setSubjects, subject)} /><span>{subject}</span></label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Classes</legend>
              <div className="nb-chips">
                {gradeOptions.map((grade) => (
                  <label key={grade}><input type="checkbox" checked={grades.includes(grade)} onChange={() => toggle(setGrades, grade)} /><span>{classesOf(grade)}</span></label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>City</legend>
              <div className="nb-chips">
                {cityOptions.map((option) => (
                  <label key={option}><input type="radio" name="nb-city" checked={city === option} onChange={() => setCity(option)} /><span>{option}</span></label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Where</legend>
              <div className="nb-chips">
                <label><input type="radio" name="nb-where" checked={!online} onChange={() => setOnline(false)} /><span>At the student's home</span></label>
                <label><input type="radio" name="nb-where" checked={online} onChange={() => setOnline(true)} /><span>Online</span></label>
              </div>
            </fieldset>
            <fieldset disabled={online}>
              <legend>How far you travel</legend>
              <div className="nb-chips">
                {KM.map(({ option }) => (
                  <label key={option}><input type="radio" name="nb-km" checked={distance === option} onChange={() => setDistance(option)} /><span>{option}</span></label>
                ))}
              </div>
            </fieldset>
          </div>

          <figure className={`nb-reach ${online ? "is-online" : ""}`}>
            <svg viewBox="0 0 300 300" role="img" aria-label={online ? "Online: no travel." : `Families within ${farthest ? "20 km or more" : distance} of your home.`}>
              {KM.map(({ option }, index) => {
                const radius = 36 + index * 31;
                return (
                  <g key={option} className={index <= reach ? "is-in" : ""}>
                    <circle cx="150" cy="150" r={radius} className={index === reach ? "is-edge" : ""} />
                    <text x="150" y={150 - radius + 17} textAnchor="middle">{option}</text>
                  </g>
                );
              })}
              <path className="nb-house" d="M137 165v-14l13-11 13 11v14Z M146 165v-8h8v8" />
            </svg>
            <figcaption aria-live="polite">{online ? "Online: no travel at all. You teach from your own home." : farthest ? "You can travel 20 km or more, so we can match you with families further away." : `We only match you with families within ${distance} of your home.`}</figcaption>
          </figure>
        </div>
        <div className="nb-maker-end">
          <RegisterLink className="nb-button">Make it real: register</RegisterLink>
        </div>
      </div>
    </section>
  );
}

function Modes() {
  const { heading, modes } = page.modes;
  const { list, tab, panel } = usePicker(modes.length);
  return (
    <section className="nb-modes">
      <div className="nb-wrap">
        <h2 className="nb-label">{heading}</h2>
        <div {...list} aria-label="Where you teach" className="nb-switch">
          {modes.map((mode, index) => <button key={mode.id} {...tab(index)}>{mode.label}</button>)}
        </div>
        {modes.map((mode, index) => (
          <div key={mode.id} {...panel(index)} className="nb-mode">
            <figure className="nb-polaroid">
              <i className="nb-tape" aria-hidden="true" />
              <TutorPhoto name={mode.photo} sizes="(min-width: 980px) 460px, 86vw" />
              <figcaption>{mode.label}</figcaption>
            </figure>
            <div className="nb-note is-index nb-points">
              <i className="nb-pin is-red" aria-hidden="true" />
              <h3>{mode.label}</h3>
              <ul>{mode.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function End() {
  return (
    <section className="nb-end">
      <div className="nb-wrap nb-end-grid">
        <div className="nb-sheet">
          <i className="nb-pin is-red" aria-hidden="true" />
          <p className="nb-sheet-top">Tutors joining us</p>
          <h2>Pin your name on our board</h2>
          <p>Register once. When a family near you needs your subjects, we contact you.</p>
          <ol className="nb-lines" aria-hidden="true"><li><span>Your name</span></li><li /><li /></ol>
          <div className="nb-actions">
            <RegisterLink className="nb-button" />
            <LoginLink className="nb-plain">Already registered? Log in</LoginLink>
          </div>
        </div>
        <nav aria-label="More for tutors" className="nb-more">
          {otherTutorPages(page.path).map((item, index) => (
            <Link key={item.path} to={item.path} className={`nb-note ${index ? "is-yellow" : "is-blue"}`}>
              <i className="nb-pin" aria-hidden="true" />
              <b>{item.linkLabel}</b>
              <span>{item.menuText}</span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

export default function TutorBenefitsPage() {
  return (
    <TutorShell page={page} look="nb">
      <Hero />
      <Notes />
      <CardMaker />
      <Modes />
      <End />
    </TutorShell>
  );
}
