import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Search } from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Seo from "../components/seo/Seo";
import RichText, { plainText } from "../components/seo/RichText";
import { TUTOR_PHOTOS } from "../components/tutors/photos";
import { usePicker } from "../components/ui/usePicker";
import { TUTORS_UPDATED, TUTOR_PAGES, TUTOR_PAGE_LIST } from "../seo/tutors";
import { CONTACT, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema } from "../seo/site";
import { trackEvent } from "../utils/analytics";

// Two pages of the Tutors menu: Tutor Benefits and Tutor FAQs. Become a Tutor has its own
// design, in pages/tutors/BecomeTutorPage.jsx.
// A plain page in the style of the tuition pages: a title band with a photo, then text in
// cards. A few parts respond: the checklist of what you need, the home or online switch,
// and the search above the questions.

const LINK = "font-bold text-blue-600 underline-offset-4 hover:underline dark:text-blue-400";
const CARD = "rounded-[1.5rem] border border-white/60 bg-white/50 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/40 dark:shadow-none sm:rounded-[2rem] sm:p-8";
const H2 = "text-2xl font-black tracking-tight text-slate-950 dark:text-white md:text-3xl";
const BUTTON = "inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-7 py-4 font-black text-white transition hover:bg-blue-500";

function pageSchema(page) {
  const schema = [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    { "@context": "https://schema.org", "@type": "WebPage", "@id": `${absoluteUrl(page.path)}#webpage`, url: absoluteUrl(page.path), name: page.title, description: page.description, inLanguage: "en-IN", dateModified: TUTORS_UPDATED, primaryImageOfPage: absoluteUrl(TUTOR_PHOTOS[page.photo].src) },
  ];
  if (page.faqs.length) schema.push(faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))));
  return schema;
}

function TutorPhoto({ name, sizes, priority = false, className }) {
  const { src, srcSet, width, height, alt } = TUTOR_PHOTOS[name];
  return <img src={src} srcSet={srcSet} sizes={sizes} width={width} height={height} alt={alt} className={className} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />;
}

function RegisterLink({ className }) {
  return (
    <Link to="/tutor-verification" onClick={() => trackEvent("become_tutor")} className={className}>
      Register as a tutor
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

function CheckList({ items }) {
  return (
    <ul className="mt-5 space-y-3">
      {items.map((text) => (
        <li key={text} className="flex gap-3 text-slate-700 dark:text-slate-300">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

// Boxes to tick for what you have ready, with a count and a bar
function ReadyList({ items }) {
  const [ticked, setTicked] = useState(() => items.map(() => false));
  const count = ticked.filter(Boolean).length;
  const ready = count === items.length;
  return (
    <>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Tick what you have ready.</p>
      <ul className="mt-4 space-y-1">
        {items.map((text, index) => (
          <li key={text}>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-blue-50 dark:hover:bg-slate-800/60">
              <input
                type="checkbox"
                checked={ticked[index]}
                onChange={() => setTicked((now) => now.map((value, i) => (i === index ? !value : value)))}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-blue-600"
              />
              <span className={ticked[index] ? "font-semibold text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-300"}>{text}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-4 border-t border-slate-200 pt-5 dark:border-slate-700/60">
        <div className="h-2 min-w-[140px] flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true">
          <div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${(count / items.length) * 100}%` }} />
        </div>
        <p className="font-black text-slate-900 dark:text-white" aria-live="polite">
          {ready ? "You're ready to register." : `${count} of ${items.length} ready`}
        </p>
        {ready && <RegisterLink className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-black text-white transition hover:bg-blue-500" />}
      </div>
    </>
  );
}

// At home or online: a switch, with a photo and the points for each. Both are in the page.
function Modes({ modes }) {
  const { list, tab, panel } = usePicker(modes.length);
  return (
    <>
      <div {...list} aria-label="Where you teach" className="mt-5 inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {modes.map((mode, index) => (
          <button
            key={mode.id}
            {...tab(index)}
            className="rounded-xl px-5 py-2.5 text-sm font-black text-slate-600 transition hover:text-slate-900 aria-selected:bg-white aria-selected:text-blue-700 aria-selected:shadow dark:text-slate-300 dark:hover:text-white dark:aria-selected:bg-slate-950 dark:aria-selected:text-blue-300"
          >
            {mode.label}
          </button>
        ))}
      </div>
      {modes.map((mode, index) => (
        <div key={mode.id} {...panel(index)}>
          <div className="mt-6 grid items-center gap-6 md:grid-cols-2">
            <TutorPhoto name={mode.photo} sizes="(min-width: 768px) 420px, 90vw" className="aspect-[4/3] w-full rounded-2xl object-cover" />
            <CheckList items={mode.points} />
          </div>
        </div>
      ))}
    </>
  );
}

function Section({ section }) {
  return (
    <section className={CARD}>
      <h2 className={H2}>{section.heading}</h2>
      {section.list && (section.checklist ? <ReadyList items={section.list} /> : <CheckList items={section.list} />)}
      {section.steps && (
        <ol className="mt-5 space-y-5">
          {section.steps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600 text-sm font-black text-white">{index + 1}</span>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300"><RichText text={step.text} linkClassName={LINK} /></p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {section.items && (
        <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {section.items.map((item) => (
            <div key={item.title} className="border-l-2 border-blue-500/40 pl-4">
              <h3 className="font-black text-slate-900 dark:text-white">{item.title}</h3>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">{item.text}</p>
            </div>
          ))}
        </div>
      )}
      {section.modes && <Modes modes={section.modes} />}
    </section>
  );
}

// Every question stays in the page for search engines; the search only hides the others
function Faqs({ faqs, heading, search }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (faq) => words.every((word) => `${faq.q} ${plainText(faq.a)}`.toLowerCase().includes(word));
  const shown = faqs.filter(matches).length;
  return (
    <section className={CARD}>
      <h2 className={H2}>{heading}</h2>
      {search && (
        <>
          <label className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-blue-400 dark:border-slate-700 dark:bg-slate-900">
            <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="sr-only">Search the questions</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search, for example: documents, online, pay"
              className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
          </label>
          <p className="mt-3 text-sm font-semibold text-slate-500 dark:text-slate-400" aria-live="polite">
            {words.length ? `${shown} of ${faqs.length} questions` : `${faqs.length} questions`}
          </p>
        </>
      )}
      <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-700/60">
        {faqs.map((faq) => (
          <details key={faq.q} hidden={!matches(faq)} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
              <h3 className="font-black text-slate-900 dark:text-white">{faq.q}</h3>
              <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300"><RichText text={faq.a} linkClassName={LINK} /></p>
          </details>
        ))}
      </div>
      {shown === 0 && (
        <p className="mt-4 text-slate-600 dark:text-slate-300">
          No question matches that. Call or WhatsApp <a href={`tel:${CONTACT.phones[0].tel}`} className={LINK}>{CONTACT.phones[0].label}</a>, and we will answer it.
        </p>
      )}
    </section>
  );
}

export default function TutorPage() {
  const { pathname } = useLocation();
  const page = TUTOR_PAGES[pathname.replace(/\/+$/, "")];
  if (!page) return null;
  const others = TUTOR_PAGE_LIST.filter((item) => item.path !== page.path);

  return (
    <div className="min-h-screen bg-[linear-gradient(to_bottom,#f8fafc,#f1f5f9)] font-sans text-slate-900 dark:bg-none dark:bg-slate-950 dark:text-slate-100">
      <Seo title={page.title} description={page.description} path={page.path} image={absoluteUrl(TUTOR_PHOTOS[page.photo].src)} schema={pageSchema(page)} />
      <SiteHeader city="Bangalore" />

      <main>
        <section className="bg-[#030d22] py-14 text-white md:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div>
              <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-400">
                <ol className="flex flex-wrap items-center gap-1.5">
                  {page.crumbs.map((crumb, index) => (
                    <li key={crumb.path} className="flex items-center gap-1.5">
                      {index > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      {index < page.crumbs.length - 1
                        ? <Link to={crumb.path} className="hover:text-white">{crumb.name}</Link>
                        : <span aria-current="page" className="text-slate-200">{crumb.name}</span>}
                    </li>
                  ))}
                </ol>
              </nav>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">For tutors</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl md:leading-tight">{page.h1}</h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 md:text-lg">{page.intro}</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <RegisterLink className={BUTTON} />
                <Link to="/teacher/login" className="inline-flex items-center rounded-2xl border border-white/20 px-6 py-4 font-black text-white transition hover:bg-white/10">
                  Tutor login
                </Link>
              </div>
            </div>
            <TutorPhoto name={page.photo} priority sizes="(min-width: 1024px) 460px, 90vw" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl shadow-black/40 ring-1 ring-white/10" />
          </div>
        </section>

        <div className="mx-auto max-w-5xl space-y-8 px-6 py-12 md:py-16">
          {page.sections.map((section) => <Section key={section.heading} section={section} />)}
          {page.faqs.length > 0 && <Faqs faqs={page.faqs} search={page.search} heading={page.sections.length ? "Questions tutors ask" : "Questions and answers"} />}

          <section className={`${CARD} text-center`}>
            <h2 className={H2}>Ready to teach with us?</h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-600 dark:text-slate-300">Registration takes a few minutes. Keep your photo and ID proof ready.</p>
            <RegisterLink className={`mt-6 ${BUTTON}`} />
          </section>

          <nav aria-label="More for tutors" className="grid gap-4 sm:grid-cols-2">
            {others.map((item) => (
              <Link key={item.path} to={item.path} className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-900">
                <span className="flex items-center justify-between font-black text-slate-900 dark:text-white">
                  {item.linkLabel}
                  <ArrowRight className="h-4 w-4 text-blue-600 transition group-hover:translate-x-1" aria-hidden="true" />
                </span>
                <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{item.menuText}</span>
              </Link>
            ))}
          </nav>
        </div>
      </main>

      <SiteFooter city="Bangalore" />
    </div>
  );
}
