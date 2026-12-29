import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import Seo from "../components/seo/Seo";
import Doodle from "../components/resources/Doodle";
import { DeskCover, DeskFaqs, DeskHero, DeskPage, DeskSection, DeskTabs, PencilTrail, Photo } from "../components/resources/Desk";
import { PARENT_TIPS, RESOURCE_PAGES, RESOURCES_UPDATED, STEPS, STUDY_FAQS, SUBJECTS, TIMETABLES } from "../seo/resources";
import { formatDay, isDate, revisionDates, todayIso } from "../utils/studyPlan";
import { resourceSchema } from "../components/resources/schema";
import ogImage from "../assets/resources/desk-study-1280.webp";
import { SITE_URL } from "../seo/site";

// Resources > Study Tips. Text is in seo/resources.js.
const PAGE = RESOURCE_PAGES["/study-tips"];

const SCATTER = [
  { name: "compass", style: { width: 84, right: "3%", top: 118, transform: "rotate(14deg)", opacity: 0.55 } },
  { name: "eraser", style: { width: 84, left: "46%", bottom: 22, transform: "rotate(-8deg)", opacity: 0.6 } },
  { formula: "a² + b² = c²", style: { left: "44%", top: 128, transform: "rotate(-5deg)" } },
  { formula: "H₂O", style: { right: "1.5%", bottom: 92, transform: "rotate(8deg)" } },
];

// ── What each of the five steps looks like on paper ──

function MarginQuestions() {
  return (
    <div className="desk-sheet grid grid-cols-[1fr_38%] rounded-sm" style={{ transform: "rotate(-1deg)" }}>
      <div className="desk-printed p-5 pr-4">
        <b className="block text-[16px]">Rusting of iron</b>
        <span className="mt-2 block">Iron turns reddish brown when it is left in moist air for some time. Both <span className="desk-mark">air and water</span> are needed for this change.</span>
        <span className="mt-3 block">Painting, oiling and galvanising keep them away from the metal.</span>
      </div>
      <div className="desk-hand border-l-2 py-5 pl-3 pr-3 text-[17px] leading-snug" style={{ borderColor: "var(--margin)", color: "var(--pen)" }}>
        What two things does rust need?
        <span className="mt-5 block">Why is a bicycle chain oiled?</span>
      </div>
    </div>
  );
}

function MarkedPage() {
  const rows = [
    ["Rust needs air and water", true, ""],
    ["Galvanising uses tin", false, "zinc, not tin"],
    ["Paint keeps moisture away", true, ""],
  ];
  return (
    <div className="desk-sheet desk-ruled desk-note desk-hand rounded-sm" style={{ transform: "rotate(1deg)" }}>
      {rows.map(([text, right, fix]) => (
        <div key={text} className="relative pr-10">
          <span style={right ? undefined : { textDecoration: "line-through", textDecorationColor: "var(--red)", textDecorationThickness: 2 }}>{text}</span>
          {fix && <span className="block" style={{ color: "var(--red)" }}>{fix}</span>}
          <Doodle name={right ? "tick" : "cross"} className="absolute right-1 top-1 w-6" />
        </div>
      ))}
      <div style={{ color: "var(--red)" }}>2 / 3. Copy the zinc one to the mistake book.</div>
    </div>
  );
}

// Studied on the 3rd: back on the 4th, 6th, 10th and 24th
function RevisionMonth() {
  const ringed = { 4: "day 1", 6: "day 3", 10: "day 7", 24: "day 21" };
  return (
    <div className="desk-sheet rounded-sm p-5" style={{ transform: "rotate(-0.8deg)" }}>
      <div className="grid grid-cols-7 gap-y-1 text-center text-[15px] font-semibold tabular-nums">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={index} className="pb-2 text-[12.5px] font-bold" style={{ color: "var(--ink-2)" }}>{day}</span>)}
        {Array.from({ length: 28 }, (_, index) => index + 1).map((day) => (
          <span key={day} className="relative grid h-10 place-items-center" style={ringed[day] ? { color: "var(--red)", fontWeight: 800 } : undefined}>
            {day === 3 ? <span className="desk-mark px-1">{day}</span> : day}
            {ringed[day] && <Doodle name="ring" className="absolute left-1/2 top-1/2 w-12 -translate-x-1/2 -translate-y-1/2" />}
          </span>
        ))}
      </div>
      <p className="desk-hand mt-3 text-[17px] leading-snug" style={{ color: "var(--pen)" }}>Studied on the 3rd. Back on the 4th, 6th, 10th and 24th.</p>
    </div>
  );
}

const STEP_ART = {
  read: <MarginQuestions />,
  recall: <Photo name="writing-notes" caption="Book closed, pencil moving" tilt={1.4} taped sizes="(min-width: 900px) 480px, 92vw" />,
  mark: <MarkedPage />,
  return: <RevisionMonth />,
  teach: <Photo name="learn-together" caption="If you can teach it, you know it" tilt={-1.4} taped sizes="(min-width: 900px) 480px, 92vw" />,
};

function FiveSteps() {
  return (
    <DeskSection
      title={<>One chapter, <span className="desk-mark">five steps</span></>}
      lead="Most students read a chapter three times and hope it stays. Try this order for one week with one subject, and compare."
    >
      <ol className="desk-steps">
        {STEPS.map((step, index) => (
          <li key={step.id} className="desk-step">
            <span className="desk-number desk-hand"><Doodle name="circle" />{index + 1}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
            <div className="min-w-0 max-w-[480px]">{STEP_ART[step.id]}</div>
          </li>
        ))}
      </ol>
      <p className="mt-14 max-w-3xl border-l-4 pl-5 text-[16px] leading-relaxed" style={{ borderColor: "var(--margin)", color: "var(--ink-2)" }}>
        Why this order works: in 2013 a team of psychologists compared ten common study methods. Testing yourself and spreading
        revision over days came out on top. Highlighting and rereading came out low.{" "}
        <a href="https://www.aft.org/ae/fall2013/dunlosky" target="_blank" rel="noopener noreferrer" className="desk-link">Read the summary for teachers</a>
      </p>
    </DeskSection>
  );
}

// ── Revision dates for one chapter ──

function RevisionPlanner() {
  const id = useId();
  const [chapter, setChapter] = useState("");
  const [studiedOn, setStudiedOn] = useState("");
  const [copied, setCopied] = useState(false);
  // The visitor's own date, so it is read in the browser and not at build time
  useEffect(() => setStudiedOn(todayIso()), []);

  const ready = isDate(studiedOn);
  const dates = ready ? revisionDates(studiedOn) : [];
  const name = chapter.trim() || "this chapter";
  const message = ready ? `Revision dates for ${name}:\n${dates.map(({ date }) => formatDay(date, { year: true })).join("\n")}\n10 minutes each, book closed first.` : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <DeskSection id="revision-dates" onDesk title="Get your four revision dates" lead="Type the chapter and the day you studied it. Put the dates in the school diary or send them to your own WhatsApp.">
      <div className="desk-sheet relative mt-10 grid gap-8 rounded-md p-5 sm:p-9 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-12">
        <div className="grid content-start gap-5">
          <div className="desk-field">
            <label htmlFor={`${id}-chapter`}>Chapter</label>
            <input id={`${id}-chapter`} value={chapter} onChange={(event) => setChapter(event.target.value)} placeholder="Light: reflection" maxLength={60} autoComplete="off" />
          </div>
          <div className="desk-field">
            <label htmlFor={`${id}-date`}>Studied on</label>
            <input id={`${id}-date`} type="date" value={studiedOn} onChange={(event) => setStudiedOn(event.target.value)} />
          </div>
        </div>
        <div aria-live="polite" className="min-w-0">
          <p className="desk-hand min-h-[34px] break-words text-[23px] leading-snug" style={{ color: "var(--pen)" }}>
            {ready ? `Come back to ${name} on` : "Choose the day you studied it"}
          </p>
          <div className="desk-days mt-4">
            {(ready ? dates : [1, 3, 7, 21].map((gap) => ({ gap, date: null }))).map(({ gap, date }) => (
              <div key={gap} className="desk-day">
                <span>Day {gap}</span>
                <strong className="desk-hand my-2">
                  {date ? formatDay(date, { weekday: false }) : "-- ---"}
                  <Doodle name="ring" />
                </strong>
                <span>{date ? formatDay(date).slice(0, 3) : " "}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              className="desk-button"
              href={ready ? `https://wa.me/?text=${encodeURIComponent(message)}` : undefined}
              aria-disabled={!ready}
              target="_blank"
              rel="noopener noreferrer"
            >
              Send to WhatsApp
            </a>
            <button type="button" className="desk-button is-quiet" onClick={copy} disabled={!ready}>{copied ? "Copied" : "Copy the dates"}</button>
          </div>
        </div>
      </div>
    </DeskSection>
  );
}

// ── After school, on a ruler from 4 pm to 10:30 pm ──

const RULER_MINUTES = 390;
const HOURS = [4, 5, 6, 7, 8, 9, 10];
const fromFour = (clock) => {
  const [hour, minute] = clock.split(":").map(Number);
  return (hour - 4) * 60 + minute;
};
const percent = (minutes) => `${(minutes / RULER_MINUTES) * 100}%`;

function Timetable() {
  const [band, setBand] = useState("9-10");
  const table = TIMETABLES.find((item) => item.id === band);
  return (
    <DeskSection id="timetable" title="An evening that fits after school" lead="Pick the class. Move the blocks around your own tuition, sport and dinner times, and keep the order.">
      <div className="desk-choice mt-9" role="group" aria-label="Class">
        {TIMETABLES.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === band} onClick={() => setBand(item.id)}>{item.label}</button>
        ))}
      </div>

      <div className="desk-ruler mt-10" aria-hidden="true">
        <div className="desk-ruler-blocks">
          {table.slots.map((slot, index) => (
            <div
              key={index}
              className={`desk-slot is-${slot.kind} ${slot.minutes <= 25 ? "is-slim" : ""}`}
              style={{ left: percent(fromFour(slot.at)), width: `calc(${percent(slot.minutes)} - 4px)` }}
            >
              <span className="desk-ruler-label">{slot.minutes < 15 ? "" : slot.what}</span>
            </div>
          ))}
        </div>
        <div className="desk-ruler-scale mt-3">
          {Array.from({ length: 38 }, (_, index) => (index + 1) * 10).map((minute) => (
            <i key={minute} className={minute % 60 === 0 ? "is-hour" : ""} style={{ left: percent(minute) }} />
          ))}
          {HOURS.slice(1).map((hour) => <b key={hour} style={{ left: percent((hour - 4) * 60) }}>{hour} pm</b>)}
        </div>
      </div>

      <ul className="desk-day-list mt-8 lg:sr-only">
        {table.slots.map((slot, index) => (
          <li key={index}>
            <time className="whitespace-nowrap pt-2 text-[14.5px] font-bold tabular-nums" style={{ color: "var(--ink-2)" }}>{slot.at} pm</time>
            <div className={`desk-slot is-${slot.kind}`} style={{ minHeight: 34 + Math.min(slot.minutes, 90) * 0.45 }}>
              <span>{slot.what}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-9 flex flex-wrap items-baseline gap-x-10 gap-y-3">
        <p className="text-[16px] font-bold">{table.study} of study</p>
        <p className="text-[16px] font-bold">{table.sleep}</p>
        <p className="desk-hand text-[20px] leading-snug" style={{ color: "var(--pen)" }}>{table.note}</p>
      </div>
    </DeskSection>
  );
}

// ── Five notebooks in brown-paper covers ──

function SampleLine({ line }) {
  const wrong = line.startsWith("x ");
  const right = line.startsWith("/ ");
  return (
    <div className="relative whitespace-pre-wrap pr-9">
      {wrong || right ? line.slice(2) : line}
      {(wrong || right) && <Doodle name={right ? "tick" : "cross"} className="absolute right-0 top-1 w-6" />}
    </div>
  );
}

function SubjectNotebooks() {
  const [open, setOpen] = useState("maths");
  const subject = SUBJECTS.find((item) => item.id === open);
  const move = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = SUBJECTS[(SUBJECTS.findIndex((item) => item.id === open) + step + SUBJECTS.length) % SUBJECTS.length];
    setOpen(next.id);
    document.getElementById(`book-${next.id}`)?.focus();
  };
  return (
    <DeskSection id="subjects" onDesk title="Open the notebook you need" lead="Each subject asks for a different kind of practice. Pick a book.">
      <div className="desk-books mt-8" role="tablist" aria-label="Subject" onKeyDown={move}>
        {SUBJECTS.map((item) => (
          <button
            key={item.id}
            id={`book-${item.id}`}
            type="button"
            role="tab"
            aria-selected={item.id === open}
            aria-controls="open-book"
            tabIndex={item.id === open ? 0 : -1}
            className="desk-book desk-kraft"
            onClick={() => setOpen(item.id)}
          >
            <span className="desk-label" style={{ "--label": item.color }}>
              <small>Subject</small>
              <span className="desk-hand">{item.name}</span>
            </span>
          </button>
        ))}
      </div>
      <div id="open-book" role="tabpanel" aria-labelledby={`book-${subject.id}`} className="desk-sheet desk-spread mt-6">
        <div>
          <h3 className="text-[23px] font-extrabold tracking-tight">{subject.name}</h3>
          <ul className="desk-ticks mt-5">
            {subject.tips.map((tip) => <li key={tip}><Doodle name="tick" /><span>{tip}</span></li>)}
          </ul>
        </div>
        <div>
          <p className="text-[15px] font-bold" style={{ color: "var(--ink-2)" }}>{subject.sampleTitle}</p>
          <div className="desk-ruled desk-note desk-hand mt-3" lang={subject.id === "languages" ? "kn" : undefined}>
            {subject.sample.map((line) => <SampleLine key={line} line={line} />)}
          </div>
          <p className="desk-hand mt-5 text-[19px] leading-snug" style={{ color: "var(--red)" }}>{subject.note}</p>
        </div>
      </div>
    </DeskSection>
  );
}

function ForParents() {
  return (
    <DeskSection title="What parents can do">
      <div className="mt-10 grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="relative max-w-[500px]">
          <Photo name="quiet-desk" caption="A clear table does half the work" tilt={-1.6} taped sizes="(min-width: 900px) 500px, 92vw" />
          <Doodle name="lamp" className="absolute -bottom-12 -right-4 hidden w-28 sm:block lg:-right-10" />
        </div>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {PARENT_TIPS.map((tip) => (
            <div key={tip.title}>
              <dt className="text-[18.5px] font-extrabold tracking-tight">{tip.title}</dt>
              <dd className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--ink-2)" }}>{tip.text}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-14 text-[16px] leading-relaxed" style={{ color: "var(--ink-2)" }}>
        Board exams this year? Use the <Link to="/exam-preparation" className="desk-link">exam preparation plan</Link> along with these steps.
      </p>
    </DeskSection>
  );
}

export default function StudyTips() {
  return (
    <DeskPage>
      <Seo title={PAGE.title} description={PAGE.description} path={PAGE.path} type="article" image={`${SITE_URL}${ogImage}`} schema={resourceSchema(PAGE, STUDY_FAQS, ogImage)} />
      <DeskHero
        page="Study tips"
        date={formatDay(RESOURCES_UPDATED, { weekday: false, year: true })}
        title={<>Study tips for <span className="desk-mark">Classes 1 to 12</span></>}
        scatter={SCATTER}
        actions={
          <>
            <a href="#revision-dates" className="desk-button">Get my revision dates</a>
            <a href="#timetable" className="desk-button is-quiet">See a timetable</a>
          </>
        }
        photos={
          <>
            <Photo name="desk-study" caption="Two friends, one lesson" captionSide="right" tilt={1.6} taped priority className="lg:ml-auto lg:max-w-[510px]" />
            <Doodle name="pencil" className="absolute -bottom-3 -left-2 w-44 sm:w-60 lg:-left-16 lg:bottom-3" style={{ transform: "rotate(-24deg)" }} />
          </>
        }
      >
        <p>School, homework, tuition, dinner, sleep. The evening is short, so the hour your child does study should count. Here is how to use it, class by class and subject by subject.</p>
      </DeskHero>
      <DeskTabs current="/study-tips" />
      <PencilTrail>
        <FiveSteps />
        <RevisionPlanner />
        <Timetable />
        <SubjectNotebooks />
        <ForParents />
        <DeskFaqs title="Questions parents ask us" faqs={STUDY_FAQS} />
      </PencilTrail>
      <DeskCover
        title="Would a tutor at home help?"
        text="Tell us the class, board and subjects. We suggest tutors who can come to your home or teach online, and arrange a demo class first."
        links={[
          { path: "/maths-home-tuition-bangalore", label: "Maths" },
          { path: "/physics-home-tuition-bangalore", label: "Physics" },
          { path: "/chemistry-home-tuition-bangalore", label: "Chemistry" },
          { path: "/biology-home-tuition-bangalore", label: "Biology" },
          { path: "/english-tuition-bangalore", label: "English" },
          { path: "/class-10-tuition-bangalore", label: "Class 10" },
          { path: "/class-12-tuition-bangalore", label: "Class 12" },
        ]}
      />
    </DeskPage>
  );
}
