import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Seo from "../components/seo/Seo";
import Doodle from "../components/resources/Doodle";
import { DeskCover, DeskFaqs, DeskHero, DeskPage, DeskSection, DeskTabs, PencilTrail, Photo } from "../components/resources/Desk";
import { resourceSchema } from "../components/resources/schema";
import { COUNTDOWN, EXAMS, EXAM_BAG, EXAM_FAQS, LOST_MARKS, OFFICIAL_LINKS, PAPER, RESOURCE_PAGES, RESOURCES_UPDATED } from "../seo/resources";
import { daysBetween, examPlan, formatDay, isDate, todayIso } from "../utils/studyPlan";
import ogImage from "../assets/resources/exam-hall-1280.webp";
import { SITE_URL } from "../seo/site";

// Resources > Exam Preparation. Text and exam dates are in seo/resources.js.
const PAGE = RESOURCE_PAGES["/exam-preparation"];

const SCATTER = [
  { name: "watch", style: { width: 62, right: "2.5%", top: 122, transform: "rotate(12deg)", opacity: 0.6 } },
  { name: "setsquare", style: { width: 96, left: "45%", bottom: 18, transform: "rotate(9deg)", opacity: 0.55 } },
  { formula: "v = u + at", style: { left: "44%", top: 132, transform: "rotate(-4deg)" } },
  { formula: "πr²", style: { right: "2%", bottom: 96, transform: "rotate(9deg)" } },
];

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// The visitor's own date. Empty until the page runs in the browser, so the prerendered
// page never shows a countdown from the day it was built.
function useToday() {
  const [today, setToday] = useState("");
  useEffect(() => setToday(todayIso()), []);
  return today;
}

function countdown(today, exam) {
  if (!today) return "";
  const days = daysBetween(today, exam.from);
  if (days > 1) return `${days} days to go`;
  if (days === 1) return "Starts tomorrow";
  if (days === 0) return "Starts today";
  return daysBetween(today, exam.to) >= 0 ? "Going on now" : "Over for this year";
}

// Two cards for each board; ICSE and ISC come last because CISCE has no subject list here
const BOARDS = [
  { name: "CBSE", ids: ["cbse10", "cbse12"] },
  { name: "Karnataka", ids: ["sslc", "puc"] },
  { name: "Maharashtra", ids: ["ssc", "hsc"] },
  { name: "ICSE and ISC", ids: ["icse", "isc"] },
].map(({ name, ids }) => ({ name, exams: ids.map((id) => EXAMS.find((exam) => exam.id === id)) }));

function DateCard({ exam, today }) {
  return (
    <article className="desk-sheet desk-date">
      <p className="text-[14.5px] font-bold" style={{ color: "var(--ink-2)" }}>{exam.board}</p>
      <h3 className="text-[23px] font-extrabold leading-tight tracking-tight">{exam.name}</h3>
      <p className="mt-2 text-[15.5px] font-semibold tabular-nums">
        {formatDay(exam.from, { weekday: false })} to {formatDay(exam.to, { weekday: false, year: true })}
        {exam.time && <span style={{ color: "var(--ink-2)" }}>, {exam.time}</span>}
      </p>
      <p className="desk-hand mt-1 min-h-[33px] text-[23px]" style={{ color: "var(--red)" }}>{countdown(today, exam)}</p>
      {exam.papers.length > 0 ? (
        <table>
          <caption className="sr-only">{exam.board} {exam.name} main papers</caption>
          <tbody>
            {exam.papers.map(([subject, date]) => (
              <tr key={subject}><td className="pr-3">{subject}</td><td>{formatDay(date)}</td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-4 border-t pt-4 text-[15px] leading-relaxed" style={{ borderColor: "var(--line)", color: "var(--ink-2)" }}>
          Subject-wise dates and timings are in the timetable on the CISCE website.
        </p>
      )}
      <a href={exam.source} target="_blank" rel="noopener noreferrer" className="desk-link mt-auto self-start pt-5 text-[14.5px]">Official {exam.papers.length ? "timetable" : "website"}</a>
    </article>
  );
}

function DateSheets({ today }) {
  const [picked, setPicked] = useState("CBSE"); // phones show one board at a time
  return (
    <DeskSection
      id="dates"
      title="2027 board exam dates"
      lead="CBSE, Karnataka and Maharashtra dates are from the boards' own timetables. ICSE and ISC dates are the ones CISCE announced on 10 November 2026. Boards can change a date, so check the official link before you plan."
    >
      <div className="mt-8 min-[700px]:hidden">
        <div className="desk-choice" role="group" aria-label="Board">
          {BOARDS.map(({ name }) => <button key={name} type="button" aria-pressed={picked === name} onClick={() => setPicked(name)}>{name}</button>)}
        </div>
      </div>
      <div className="desk-dates mt-6 min-[700px]:mt-10">
        {BOARDS.map(({ name, exams }) => (
          <div key={name} className={`desk-board-dates ${picked === name ? "is-picked" : ""} ${exams[0].papers.length ? "" : "is-wide"}`}>
            {exams.map((exam) => <DateCard key={exam.id} exam={exam} today={today} />)}
          </div>
        ))}
      </div>
    </DeskSection>
  );
}

// ── A plan up to one exam ──

const PHASES = {
  finish: {
    title: "Finish the chapters",
    say: (phase) => {
      if (phase.rushed) return `${plural(phase.chaptersADay, "chapter")} a day is too much to study well. Choose the chapters with the most marks and leave the rest.`;
      if (phase.chaptersADay > 1) return `${phase.chaptersADay} chapters a day. Three past questions at the end of each.`;
      return phase.daysAChapter > 1 ? `One chapter every ${phase.daysAChapter} days. Three past questions at the end of each.` : "One chapter a day. Three past questions at the end of each.";
    },
  },
  revise: { title: "Revise everything once", say: () => "Answer from memory first, then open the book. Keep a one-page sheet for each chapter." },
  papers: { title: "Write full papers", say: (phase) => `${plural(phase.papers, "full paper")}, each in one sitting. Use the day after to mark it and fix the mistakes.` },
  light: { title: "The day before", say: () => "Read the one-page sheets once. Pack the bag and sleep early." },
};
const BAR = { finish: "var(--d-blue)", revise: "var(--d-green)", papers: "var(--d-yellow)", light: "var(--d-red)" };

const PAPER_OPTIONS = EXAMS.filter((exam) => exam.papers.length).map((exam) => ({
  label: `${exam.board} ${exam.name}`,
  papers: exam.papers.map(([subject, date]) => ({ id: `${exam.id}|${subject}`, subject, date })),
}));
const ALL_PAPERS = PAPER_OPTIONS.flatMap((group) => group.papers);

function PlanMaker({ today }) {
  const id = useId();
  const [paperId, setPaperId] = useState("cbse10|Mathematics");
  const [ownDate, setOwnDate] = useState("");
  const [chapters, setChapters] = useState("6");
  const paper = ALL_PAPERS.find((item) => item.id === paperId);
  const exam = paper ? paper.date : ownDate;
  const plan = useMemo(
    () => (today && isDate(exam) ? examPlan({ today, exam, chapters }) : null),
    [today, exam, chapters]
  );

  return (
    <DeskSection id="plan" onDesk title="Make a plan for one paper" lead="Choose the paper and how many chapters are still left. The plan counts from today.">
      <div className="desk-sheet relative mt-10 rounded-md p-5 sm:p-9">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
          <div className="desk-field">
            <label htmlFor={`${id}-paper`}>Paper</label>
            <select id={`${id}-paper`} value={paperId} onChange={(event) => setPaperId(event.target.value)}>
              {PAPER_OPTIONS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.papers.map((item) => <option key={item.id} value={item.id}>{item.subject}</option>)}
                </optgroup>
              ))}
              <option value="own">Another exam</option>
            </select>
          </div>
          <div className="desk-field">
            <label htmlFor={`${id}-date`}>Exam date</label>
            {/* A listed paper shows its own date; changing it makes it "Another exam" */}
            <input id={`${id}-date`} type="date" value={exam} min={today || undefined} onChange={(event) => { setOwnDate(event.target.value); setPaperId("own"); }} />
          </div>
          <div className="desk-field">
            <label htmlFor={`${id}-chapters`}>Chapters left</label>
            <input id={`${id}-chapters`} type="number" inputMode="numeric" min="0" max="40" value={chapters} onChange={(event) => setChapters(event.target.value.replace(/\D/g, "").slice(0, 2))} />
          </div>
        </div>

        <div aria-live="polite" className="mt-9 min-h-[300px]">
          {!plan && <p className="desk-hand text-[23px]" style={{ color: "var(--pen)" }}>{today ? "Choose the exam date to see the plan." : ""}</p>}
          {plan?.status === "past" && <p className="desk-hand text-[23px]" style={{ color: "var(--pen)" }}>That date has passed. Choose the next paper.</p>}
          {plan?.status === "today" && <p className="desk-hand text-[23px]" style={{ color: "var(--pen)" }}>The exam is today. Read your one-page sheet once, and go with a calm head.</p>}
          {plan?.status === "ahead" && (
            <>
              <p className="desk-hand text-[26px] leading-snug" style={{ color: "var(--pen)" }}>{plural(plan.daysLeft, "day")} from today to the exam</p>
              <div className="mt-5 flex h-11 gap-1" aria-hidden="true">
                {plan.phases.map((phase) => (
                  <div key={phase.id} className="desk-slot min-w-[8px]" style={{ "--hatch": BAR[phase.id], flexGrow: phase.days, flexBasis: 0, transition: "flex-grow .5s cubic-bezier(.2,.8,.2,1)" }} />
                ))}
              </div>
              <ol className="mt-7 grid gap-x-9 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
                {plan.phases.map((phase) => (
                  <li key={phase.id} className="border-t-4 pt-4" style={{ borderColor: BAR[phase.id] }}>
                    <p className="text-[14px] font-bold tabular-nums" style={{ color: "var(--ink-2)" }}>
                      {formatDay(phase.from, { weekday: false })}{phase.days > 1 ? ` to ${formatDay(phase.to, { weekday: false })}` : ""}, {plural(phase.days, "day")}
                    </p>
                    <h3 className="mt-1 text-[18.5px] font-extrabold tracking-tight">{PHASES[phase.id].title}</h3>
                    <p className="mt-2 text-[15.5px] leading-relaxed" style={{ color: "var(--ink-2)" }}>{PHASES[phase.id].say(phase)}</p>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
    </DeskSection>
  );
}

function Countdown() {
  return (
    <DeskSection title={<>From three months out <span className="desk-mark">to the bell</span></>} lead="The work changes as the exam comes closer. Learn first, then write, then rest.">
      <ol className="desk-count">
        {COUNTDOWN.map((stop) => (
          <li key={stop.when}>
            <Doodle name={stop.doodle} className="mb-4 h-[78px] w-auto" />
            <p className="desk-hand text-[21px] leading-tight" style={{ color: "var(--red)" }}>{stop.when}</p>
            <h3 className="mt-1">{stop.title}</h3>
            <ul>{stop.points.map((point) => <li key={point}>{point}</li>)}</ul>
          </li>
        ))}
      </ol>
    </DeskSection>
  );
}

// ── Three hours, worked out on a blackboard ──

const CHALKS = ["#b7d6ff", "#ffe691", "#b9efcf", "#ffb0a8", "#e3c8ff", "#f4f7f2"];
const LONGEST = Math.max(...PAPER.parts.map((part) => part.minutes));

function Blackboard() {
  let spent = 0;
  return (
    <DeskSection onDesk title="Use all three hours" lead={`This is one way to divide the time in the ${PAPER.name} paper: 38 questions, 80 marks, 180 minutes. The pattern is from the [2026-27 sample paper](${PAPER.source}).`}>
      <div className="desk-board mt-10 mb-7 px-5 py-8 sm:px-10 sm:py-11">
        <div className="desk-hand grid gap-y-5 sm:gap-y-4">
          {PAPER.parts.map((part, index) => {
            const start = spent;
            spent += part.minutes;
            return (
              <div key={part.what} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 sm:grid-cols-[250px_minmax(0,1fr)_92px] lg:grid-cols-[300px_minmax(0,1fr)_92px]">
                <p className="text-[19px] leading-snug sm:text-[21px]">
                  {part.section && <b className="mr-2 text-[24px]" style={{ color: CHALKS[index] }}>{part.section}</b>}
                  {part.what}
                </p>
                <p className="text-right text-[21px] font-bold sm:order-last">{part.minutes} min</p>
                <div className="col-span-2 sm:col-span-1">
                  <motion.div
                    className="desk-chalkbar"
                    style={{ color: CHALKS[index], width: `${(part.minutes / LONGEST) * 100}%` }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.6 }}
                    transition={{ duration: 0.55, delay: index * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
                    title={`Minute ${start} to ${spent}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="desk-hand mt-8 text-[20px] leading-snug sm:text-[22px]" style={{ color: "#ffe691" }}>Stuck for more than 3 minutes? Leave space, move on, come back.</p>
      </div>
    </DeskSection>
  );
}

function LostMarks() {
  return (
    <DeskSection title="Five easy marks students lose" lead="None of these needs extra study. They only need care.">
      <div className="mt-10 grid items-center gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16">
        <ol className="desk-sheet rounded-sm">
          {LOST_MARKS.map((item, index) => (
            <li key={item.wrote} className="grid gap-x-6 gap-y-1 px-5 py-5 sm:grid-cols-2 sm:px-8" style={index ? { borderTop: "1px solid var(--rule)" } : undefined}>
              <p className="desk-hand text-[20px] leading-snug" style={{ color: "var(--pen)" }}>{item.wrote}</p>
              <div className="relative pr-11">
                <p className="desk-hand text-[20px] leading-snug" style={{ color: "var(--red)" }}>{item.fix}</p>
                <p className="text-[15px] leading-relaxed" style={{ color: "var(--ink-2)" }}>{item.why}</p>
                <span className="desk-hand absolute right-0 top-0 text-[20px] font-bold" style={{ color: "var(--red)" }}>−1</span>
              </div>
            </li>
          ))}
        </ol>
        <div className="relative max-w-[460px]">
          <Photo name="class-doubts" caption="Clear every doubt before exam day" captionSide="right" tilt={1.8} taped sizes="(min-width: 900px) 460px, 92vw" />
          <Doodle name="pen" className="absolute -bottom-16 -left-6 w-48" style={{ transform: "rotate(-18deg)" }} />
        </div>
      </div>
    </DeskSection>
  );
}

// ── The exam bag ──

const BAG_KEY = "examBag";

function ExamBag() {
  const [packed, setPacked] = useState([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_KEY) || "[]");
      if (Array.isArray(saved)) setPacked(saved.filter((item) => EXAM_BAG.take.includes(item)));
    } catch { /* storage blocked: the list still works until the page closes */ }
  }, []);
  const toggle = (item) => {
    const next = packed.includes(item) ? packed.filter((other) => other !== item) : [...packed, item];
    setPacked(next);
    try { localStorage.setItem(BAG_KEY, JSON.stringify(next)); } catch { /* as above */ }
  };
  const left = EXAM_BAG.take.length - packed.length;
  return (
    <DeskSection id="bag" onDesk title="Pack the bag the night before" lead={`Tick each thing as it goes in. The list follows [CBSE's notice on permitted items](${EXAM_BAG.source}). Other boards are similar, so read the instructions on your own admit card.`}>
      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="desk-sheet relative rounded-md p-6 sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <p className="desk-hand min-h-[36px] text-[24px] leading-snug" style={{ color: "var(--pen)" }} aria-live="polite">{left ? `${plural(left, "thing")} to pack` : "All packed. Sleep well."}</p>
            <Doodle name="bag" className="-mt-2 w-20 shrink-0 sm:w-24" />
          </div>
          <div className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {EXAM_BAG.take.map((item) => (
              <label key={item} className="desk-check">
                <input type="checkbox" checked={packed.includes(item)} onChange={() => toggle(item)} />
                <i aria-hidden="true"><Doodle name="tick" /></i>
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="self-start rounded-md border-2 border-dashed p-6 sm:p-9" style={{ borderColor: "var(--red)" }}>
          <h3 className="text-[20px] font-extrabold tracking-tight">Leave these at home</h3>
          <ul className="desk-ticks mt-5">
            {EXAM_BAG.leave.map((item) => <li key={item}><Doodle name="cross" /><span>{item}</span></li>)}
          </ul>
        </div>
      </div>
    </DeskSection>
  );
}

function StressAndLinks() {
  return (
    <DeskSection title="When it feels too much">
      <div className="mt-8 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="text-[17px] leading-relaxed">
          <p style={{ color: "var(--ink-2)" }}>
            Some fear before an exam is normal. Not sleeping for days, crying often or not eating is a sign to talk to someone. A parent, a teacher or a counsellor can help, and so can these free helplines.
          </p>
          <dl className="mt-7 grid gap-6">
            <div className="flex items-start gap-5">
              <Doodle name="chai" className="w-14 shrink-0" />
              <div>
                <dt className="font-bold">Tele-MANAS, Government of India, day and night</dt>
                <dd><a href="tel:14416" className="desk-hand text-[32px] font-bold leading-tight" style={{ color: "var(--pen)" }}>14416</a></dd>
              </div>
            </div>
            <div className="flex items-start gap-5">
              <Doodle name="bell" className="w-14 shrink-0" />
              <div>
                <dt className="font-bold">CBSE helpline for students and parents</dt>
                <dd><a href="tel:1800118004" className="desk-hand text-[32px] font-bold leading-tight" style={{ color: "var(--pen)" }}>1800-11-8004</a></dd>
              </div>
            </div>
          </dl>
        </div>
        <div>
          <h3 className="text-[20px] font-extrabold tracking-tight">Official papers and timetables</h3>
          <ul className="mt-4">
            {OFFICIAL_LINKS.map((link) => (
              <li key={link.href} className="border-t py-3.5 text-[16px]" style={{ borderColor: "var(--line)" }}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="desk-link">{link.label}</a>
              </li>
            ))}
            <li className="border-t py-3.5 text-[16px]" style={{ borderColor: "var(--line)", color: "var(--ink-2)" }}>
              Our own articles: <Link to="/blogs?topic=exams" className="desk-link">board exams</Link> and <Link to="/blogs?topic=habits" className="desk-link">study habits</Link>
            </li>
          </ul>
        </div>
      </div>
    </DeskSection>
  );
}

export default function ExamPreparation() {
  const today = useToday();
  const next = today ? EXAMS.filter((exam) => daysBetween(today, exam.from) > 0).sort((a, b) => daysBetween(b.from, a.from))[0] : null;
  return (
    <DeskPage>
      <Seo title={PAGE.title} description={PAGE.description} path={PAGE.path} type="article" image={`${SITE_URL}${ogImage}`} schema={resourceSchema(PAGE, EXAM_FAQS, ogImage)} />
      <DeskHero
        page="Exam prep"
        date={formatDay(RESOURCES_UPDATED, { weekday: false, year: true })}
        title={<>Board exam preparation <span className="desk-mark">for 2027</span></>}
        scatter={SCATTER}
        actions={
          <>
            <a href="#plan" className="desk-button">Make my plan</a>
            <a href="#dates" className="desk-button is-quiet">See exam dates</a>
          </>
        }
        photos={
          <>
            <Photo name="exam-hall" caption="One paper, three hours" captionSide="left" tilt={-1.5} taped priority className="lg:ml-auto lg:max-w-[510px]" />
            <div className="absolute -bottom-7 right-1 w-32 sm:w-44 lg:-right-4" style={{ transform: "rotate(7deg)" }}>
              <div className="rounded-sm" style={{ background: "var(--sheet)", boxShadow: "var(--shadow)" }}><Doodle name="admitcard" className="w-full" /></div>
            </div>
          </>
        }
      >
        <p>
          Exam dates for the CBSE, ICSE, Karnataka and Maharashtra boards, a plan that counts back from your own paper, and what to do in the hall.
          {next && <> The first one to start is {next.board} {next.name}, in <b style={{ color: "var(--ink)" }}>{plural(daysBetween(today, next.from), "day")}</b>.</>}
        </p>
      </DeskHero>
      <DeskTabs current="/exam-preparation" />
      <PencilTrail>
        <DateSheets today={today} />
        <PlanMaker today={today} />
        <Countdown />
        <Blackboard />
        <LostMarks />
        <ExamBag />
        <StressAndLinks />
        <DeskFaqs title="Questions about board exams" faqs={EXAM_FAQS} />
      </PencilTrail>
      <DeskCover
        title="Need help before the exam?"
        text="Someone to clear doubts, mark written papers and keep the plan on track. Tell us the board, subjects and exam date."
        links={[
          { path: "/class-10-tuition-bangalore", label: "Class 10" },
          { path: "/class-12-tuition-bangalore", label: "Class 12" },
          { path: "/cbse-tuition-bangalore", label: "CBSE" },
          { path: "/icse-tuition-bangalore", label: "ICSE" },
          { path: "/maths-home-tuition-bangalore", label: "Maths" },
          { path: "/physics-home-tuition-bangalore", label: "Physics" },
          { path: "/chemistry-home-tuition-bangalore", label: "Chemistry" },
        ]}
      />
    </DeskPage>
  );
}
