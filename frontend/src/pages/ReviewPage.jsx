import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowDown, Check, Copy, UsersRound } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { CardList } from "../components/reviews/ReviewCards";
import { AREAS, CLASSES, PEOPLE, SUBJECTS, tapCards } from "../data/reviewTaps";
import { copyText } from "../utils/copyText";
import { MUST_OPEN_BROWSER, accountLink, reportStep, startNextPerson } from "../utils/reviewFunnel";
import "@fontsource-variable/plus-jakarta-sans";

// The page behind our "review us on Google" link: /review, or /r/<name> to count one place the
// link was shared (/r/whatsapp, /r/qr). People tap what is true for them, and review cards made
// from those taps appear, each with Copy & Post (wording and rules: data/reviewTaps.js). Nobody
// has to tap: the plain Google button is there for everyone.

const ink = "text-[#141a33] dark:text-[#eef0fb]";
const muted = "text-[#5d6583] dark:text-[#9aa3c3]";
const focus = "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#5b50e6]/30";
const second = `inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d5d9e8] bg-white px-4 text-[15px] font-semibold text-[#2a3150] hover:bg-[#f6f7fc] dark:border-[#2f3860] dark:bg-[#161c38] dark:text-[#dfe3f5] dark:hover:bg-[#1d2447] ${focus}`;

export default function ReviewPage() {
  const from = useParams().from || "";
  const [role, setRole] = useState("parent");
  const [tapped, setTapped] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [areas, setAreas] = useState([]);
  const [posted, setPosted] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const cardsRef = useRef(null);
  const [cardsSeen, setCardsSeen] = useState(false);

  useEffect(() => { reportStep("open", { from }); }, [from]);
  useEffect(() => {
    if (!cardsRef.current) return undefined; // the thank-you is showing
    // Seen once their top is in the upper 80% of the screen, and after that
    const watch = new IntersectionObserver(([e]) => setCardsSeen(e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -20% 0px" });
    watch.observe(cardsRef.current);
    return () => watch.disconnect();
  }, [posted]);

  const person = PEOPLE.find((p) => p.key === role);
  const cards = tapCards(person, tapped, { classes, subjects, areas });
  const report = (step) => reportStep(step, { from });
  const clear = () => { setTapped([]); setClasses([]); setSubjects([]); setAreas([]); };
  const flip = (list, label) => (list.includes(label) ? list.filter((l) => l !== label) : [...list, label]);
  // One class and one area for a parent or student, several for a tutor
  const choose = (set) => (label) => set((list) => (role === "teacher" ? flip(list, label) : list.includes(label) ? [] : [label]));
  // "All subjects" and single subjects replace each other
  const tapSubject = (label) => setSubjects((list) => (label === SUBJECTS[0] ? (list.includes(label) ? [] : [label]) : flip(list.filter((l) => l !== SUBJECTS[0]), label)));
  const taps = (title, labels, chosen, tap) => (
    <fieldset className="mt-5">
      <legend className={`text-[15px] font-semibold ${ink}`}>{title}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {labels.map((label) => {
          const on = chosen.includes(label);
          return (
            <button key={label} type="button" aria-pressed={on} onClick={() => tap(label)}
              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 text-[15px] font-medium ${focus} ${on
                ? "border-[#5046d8] bg-[#f1f0ff] text-[#3d33b8] dark:border-[#8f88ff] dark:bg-[#8f88ff]/15 dark:text-[#dedbff]"
                : "border-[#d5d9e8] bg-white text-[#2a3150] dark:border-[#2f3860] dark:bg-[#161c38] dark:text-[#dfe3f5]"}`}>
              {on && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}{label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <div data-own-colors className="min-h-screen bg-[#f4f5fa] px-4 py-6 dark:bg-[#0b1020] sm:py-10" style={{ fontFamily: "'Plus Jakarta Sans Variable', system-ui, sans-serif" }}>
      <Helmet><title>Review us on Google | Saraswati Tutorials</title></Helmet>
      <main className="mx-auto w-full max-w-[560px]">
        <div className="flex items-center gap-2.5">
          <BrandLogo alt="" className="h-10 w-10 rounded-lg object-contain" />
          <span className={`text-[16px] font-bold ${ink}`}>Saraswati Tutorials</span>
        </div>

        {posted ? (
          <div className="mt-6 rounded-2xl border border-[#e6e8f2] bg-white p-6 text-center dark:border-[#232a47] dark:bg-[#121730]">
            <h1 role="status" className={`text-[26px] font-bold leading-tight tracking-[-0.02em] ${ink}`}>Thank you for your review</h1>
            <p className={`mt-2 text-[15.5px] leading-relaxed ${muted}`}>Google can take a little while to show it. You can close this page now.</p>
            {/* For a parent and a student on one phone: one review each, from their own account */}
            <div className="mt-6 border-t border-[#e6e8f2] pt-5 dark:border-[#232a47]">
              <p className={`text-[15px] font-semibold ${ink}`}>Is someone else in your family reviewing too?</p>
              <button type="button" onClick={() => { startNextPerson(from); report("open"); clear(); setPosted(false); window.scrollTo(0, 0); }} className={`${second} mt-3`}>
                <UsersRound className="h-4 w-4" aria-hidden="true" /> Start their review
              </button>
              <p className={`mt-2 text-[13.5px] leading-relaxed ${muted}`}>One review per person, from their own Gmail.</p>
            </div>
          </div>
        ) : (
          <>
            <h1 className={`mt-5 text-[27px] font-bold leading-tight tracking-[-0.025em] sm:text-[31px] ${ink}`}>How was your experience with us?</h1>
            <p className={`mt-1.5 text-[15.5px] leading-relaxed ${muted}`}>Tap what is true for you. Your reviews appear below, ready to copy and post.</p>

            {MUST_OPEN_BROWSER && (
              <div className="mt-5 rounded-xl bg-[#fff4da] p-4 text-[14.5px] leading-relaxed text-[#6b4300] dark:bg-[#fbbf24]/12 dark:text-[#fde68a]">
                <p>You are inside another app, where Google will ask you to sign in again. Open this page in Safari instead: copy the link and paste it there.</p>
                <button type="button" onClick={async () => setLinkCopied(await copyText(window.location.href))} className={`${second} mt-3`}>
                  {linkCopied ? <><Check className="h-4 w-4" aria-hidden="true" /> Link copied</> : <><Copy className="h-4 w-4" aria-hidden="true" /> Copy link</>}
                </button>
              </div>
            )}

            <div role="group" aria-label="I am a" className="mt-5 grid grid-cols-3 gap-2">
              {PEOPLE.map((p) => (
                <button key={p.key} type="button" aria-pressed={role === p.key} onClick={() => { if (p.key !== role) { setRole(p.key); clear(); } }}
                  className={`min-h-11 cursor-pointer rounded-xl border text-[15px] font-semibold ${focus} ${role === p.key ? "border-[#5046d8] bg-[#5046d8] text-white" : "border-[#d5d9e8] bg-white text-[#2a3150] dark:border-[#2f3860] dark:bg-[#161c38] dark:text-[#dfe3f5]"}`}>
                  {p.label}
                </button>
              ))}
            </div>
            {taps(role === "teacher" ? "Classes you teach" : "Class", CLASSES, classes, choose(setClasses))}
            {taps(role === "teacher" ? "Subjects you teach" : "Subject", SUBJECTS, subjects, tapSubject)}
            {taps(role === "teacher" ? "Areas you teach in" : "Location", AREAS, areas, choose(setAreas))}
            {taps("What is good?", person.good.map((c) => c[0]), tapped, (label) => setTapped((list) => flip(list, label)))}
            {taps("What could be better?", person.better.map((c) => c[0]), tapped, (label) => setTapped((list) => flip(list, label)))}

            <section ref={cardsRef} className="scroll-mt-4 pt-7">
              <h2 aria-live="polite" className={`text-[19px] font-bold tracking-[-0.02em] ${ink}`}>{cards.length ? "Pick one, copy it and post it" : "Or go straight to Google"}</h2>
              <CardList cards={cards} report={report} onPosted={() => { setPosted(true); window.scrollTo(0, 0); }} />
            </section>
            {/* The cards start below all the buttons: this shows until they are on screen */}
            {cards.length > 0 && !cardsSeen && (
              <div className="fixed inset-x-0 bottom-0 z-30 px-4" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
                <button type="button" onClick={() => cardsRef.current?.scrollIntoView({ behavior: "smooth" })}
                  className={`mx-auto flex min-h-12 w-full max-w-[560px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#141a33] px-5 text-[16px] font-bold text-white shadow-lg dark:bg-[#eef0fb] dark:text-[#141a33] ${focus}`}>
                  See your {cards.length} reviews <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            <p className="mt-4 text-center">
              <a {...accountLink} onClick={() => report("account")} className={`inline-flex min-h-11 items-center rounded-lg px-2 text-[14.5px] font-semibold text-[#4339c4] underline underline-offset-4 dark:text-[#b3aeff] ${focus}`}>Wrong Gmail? Choose another account</a>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
