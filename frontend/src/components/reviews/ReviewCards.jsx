import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { copyText } from "../../utils/copyText";
import { MUST_OPEN_BROWSER, accountLink, reportStep, reviewLink } from "../../utils/reviewFunnel";

// Under the thank-you of the demo feedback form: the parent's own answers as Google reviews
// (backend/utils/reviewCards.js), each with Copy & Post. Without cards, one plain button.
// Shown to every parent, whatever they rated.

const FROM = "feedback"; // its name in Insights → Google Reviews
const ink = "text-[#141a33] dark:text-[#eef0fb]";
const muted = "text-[#5d6583] dark:text-[#9aa3c3]";
const focus = "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#5b50e6]/30";
const primary = `flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5046d8] px-5 text-[16px] font-bold text-white hover:bg-[#4339c4] ${focus}`;
const second = `inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d5d9e8] bg-white px-4 text-[15px] font-semibold text-[#2a3150] hover:bg-[#f6f7fc] dark:border-[#2f3860] dark:bg-[#161c38] dark:text-[#dfe3f5] dark:hover:bg-[#1d2447] ${focus}`;

/** The cards with their buttons. Without cards, one plain button. */
export function CardList({ cards, report, onPosted }) {
  const [sent, setSent] = useState(null); // { text, copied }: the card whose button was pressed
  const post = async (text) => {
    report("google");
    setSent({ text, copied: text ? await copyText(text) : null });
  };
  // Found by its text: when the words change, the old "Copied" goes away
  const after = (text) => sent?.text === text && (
    <div role="status" className={`mt-3 rounded-xl bg-[#eefaf4] p-4 text-[14.5px] leading-relaxed dark:bg-[#34d399]/10 ${ink}`}>
      <p className="font-bold">{sent.copied === false ? "We could not copy it. Press and hold on the review to copy it." : sent.copied ? "Copied. On Google:" : "On Google:"}</p>
      <p className="mt-1">Choose your stars, {sent.copied === null ? "write if you like" : "paste, change anything you like"} and press Post.</p>
      <button type="button" onClick={() => { report("posted"); onPosted(); }} className={`${second} mt-3`}><Check className="h-4 w-4" aria-hidden="true" /> I have posted it</button>
    </div>
  );
  if (!cards.length) {
    return (
      <div className="mt-4">
        <a {...reviewLink} onClick={() => post("")} className={primary}>Review us on Google <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
        {after("")}
      </div>
    );
  }
  return (
    <ul className="mt-4 space-y-3.5">
      {cards.map((c) => (
        <li key={c.key} className="rounded-2xl border border-[#e6e8f2] bg-white p-5 dark:border-[#232a47] dark:bg-[#121730]">
          <h3 className={`text-[13.5px] font-semibold ${muted}`}>{c.title}</h3>
          <p className={`mb-4 mt-1.5 whitespace-pre-line break-words text-[16px] leading-relaxed ${ink}`}>{c.text}</p>
          <a {...reviewLink} onClick={() => post(c.text)} className={primary}>Copy &amp; Post <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
          {after(c.text)}
        </li>
      ))}
    </ul>
  );
}

export default function ReviewCards({ cards = [], preview = false }) {
  const [posted, setPosted] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const report = (step) => { if (!preview) reportStep(step, { from: FROM }); };
  useEffect(() => { if (!preview) reportStep("open", { from: FROM }); }, [preview]);


  if (posted) return <p role="status" className={`mt-6 text-center text-[16px] font-semibold ${ink}`}>Thank you for your Google review.</p>;
  return (
    <section className="mt-7">
      <h2 className={`text-[21px] font-bold tracking-[-0.02em] ${ink}`}>Would you share this on Google?</h2>
      <p className={`mt-1 text-[15px] leading-relaxed ${muted}`}>
        {cards.length ? "These are your own answers. If you would like to, pick one, copy it and post it." : "It helps other families choose. Only if you would like to."}
      </p>
      {MUST_OPEN_BROWSER && (
        <div className="mt-4 rounded-xl bg-[#fff4da] p-4 text-[14.5px] leading-relaxed text-[#6b4300] dark:bg-[#fbbf24]/12 dark:text-[#fde68a]">
          <p>You are inside another app, where Google will ask you to sign in again. Open this page in Safari instead: copy the link and paste it there.</p>
          <button type="button" onClick={async () => setLinkCopied(await copyText(window.location.href))} className={`${second} mt-3`}>
            {linkCopied ? <><Check className="h-4 w-4" aria-hidden="true" /> Link copied</> : <><Copy className="h-4 w-4" aria-hidden="true" /> Copy link</>}
          </button>
        </div>
      )}
      <CardList cards={cards} report={report} onPosted={() => setPosted(true)} />
      <p className="mt-3 text-center">
        <a {...accountLink} onClick={() => report("account")} className={`inline-flex min-h-11 items-center rounded-lg px-2 text-[14.5px] font-semibold text-[#4339c4] underline underline-offset-4 dark:text-[#b3aeff] ${focus}`}>Wrong Gmail? Choose another account</a>
      </p>
    </section>
  );
}
