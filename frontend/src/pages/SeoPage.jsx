import { Link, useLocation } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Lightbulb, Mail, MessageCircle, Phone } from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import StemPage, { STEM_LOOKS } from "../components/subjects/StemPage";
import { SUBJECT_PHOTOS } from "../components/subjects/photos";
import Seo from "../components/seo/Seo";
import RichText, { plainText } from "../components/seo/RichText";
import { CONTENT_UPDATED, LINK_PAGES, SEO_PAGES } from "../seo/content";
import { feeFrom } from "../seo/fees";
import { CONTACT, breadcrumbSchema, faqSchema, organizationSchema, serviceSchema, webPageSchema } from "../seo/site";
import { trackEvent } from "../utils/analytics";

// One page per subject, class, mode and Bangalore area, plus the hubs. All text comes from seo/content.js and is prerendered to static HTML
// at build time, so search engines and AI crawlers read it without running JavaScript. The Maths, Physics, Chemistry, Biology, English and Science pages
// have their own layout (components/subjects/StemPage.jsx). The other subject pages add a photo (components/subjects/photos.js),
// and their sections can have stages (class by class), mistakes (where marks are lost) and a tip from our tutors.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const formatDate = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

function pageSchema(page) {
  const schema = [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    webPageSchema({ path: page.path, name: page.title, description: page.description, dateModified: page.updated || CONTENT_UPDATED }),
  ];
  if (page.service) {
    schema.push(
      serviceSchema({
        name: page.h1,
        description: page.description,
        path: page.path,
        serviceType: page.service.serviceType,
        area: page.service.area,
        audience: page.service.audience,
        feeFrom: feeFrom(page.service.feeClass, "CBSE", page.service.online),
      })
    );
  }
  if (page.faqs.length) schema.push(faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))));
  return schema;
}

function Breadcrumbs({ crumbs }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-400">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={crumb.path} className="flex items-center gap-1.5">
              {last ? (
                <span aria-current="page" className="text-blue-300">{crumb.name}</span>
              ) : (
                <>
                  <Link to={crumb.path} className="hover:text-white">{crumb.name}</Link>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function LinkCards({ paths }) {
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2">
      {paths.map((path) => {
        const target = LINK_PAGES[path];
        if (!target) return null;
        return (
          <li key={path}>
            <Link
              to={path}
              className="group flex h-full flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_16px_30px_rgba(0,0,0,0.06)] dark:border-white/[0.07] dark:bg-slate-900/60 dark:shadow-none dark:hover:border-blue-400/40"
            >
              <span className="flex items-center justify-between gap-3 text-base font-black text-slate-900 dark:text-white">
                {target.linkLabel}
                <ArrowRight className="h-4 w-4 shrink-0 text-blue-600 transition group-hover:translate-x-1 dark:text-blue-400" aria-hidden="true" />
              </span>
              <span className="mt-2 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{target.description}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// table: { head, rows }. The first cell of each row is its heading. Tables with four
// columns become a list on phones, so nothing is cut off.
function Table({ table, label }) {
  const { head, rows } = table;
  const wide = head.length > 3;
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:border-slate-700/60 dark:bg-slate-900/60">
      <table className="w-full border-collapse text-left text-[14px] sm:text-[15px]" aria-label={label}>
        <thead className={wide ? "max-sm:sr-only" : ""}>
          <tr className="bg-slate-50 dark:bg-slate-800/60">
            {head.map((name, index) => name
              ? <th key={index} scope="col" className="px-3 py-3 font-black sm:px-4 max-sm:first:pl-4 text-slate-900 dark:text-white">{name}</th>
              : <td key={index} />)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name} className={`border-t border-slate-200/80 dark:border-slate-700/60 ${wide ? "max-sm:block max-sm:px-4 max-sm:py-4" : ""}`}>
              <th scope="row" className={`py-3.5 pl-4 pr-3 align-top font-bold text-slate-900 dark:text-white ${wide ? "max-sm:block max-sm:p-0" : ""}`}>{name}</th>
              {cells.map((cell, index) => (
                <td key={index} className={`px-3 py-3.5 align-top text-slate-600 sm:px-4 dark:text-slate-300 ${wide ? "max-sm:mt-2 max-sm:flex max-sm:justify-between max-sm:gap-6 max-sm:p-0 max-sm:text-right" : "whitespace-nowrap"}`}>
                  {wide && <span className="shrink-0 text-left font-semibold text-slate-500 dark:text-slate-400 sm:hidden">{head[index + 1]}</span>}
                  <span>{cell}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ContentSection({ section }) {
  return (
    <section className="rounded-[1.5rem] border border-white/60 bg-white/40 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/30 dark:shadow-none sm:rounded-[2rem] sm:p-8">
      <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white md:text-3xl">{section.heading}</h2>
      {section.paragraphs?.map((text, index) => (
        <p key={index} className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
          <RichText text={text} />
        </p>
      ))}
      {section.list && (
        <ul className="mt-5 space-y-3">
          {section.list.map((text, index) => (
            <li key={index} className="flex gap-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span><RichText text={text} /></span>
            </li>
          ))}
        </ul>
      )}
      {section.stages && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {section.stages.map((stage) => (
            <li key={stage.label} className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-700/60 dark:bg-slate-900/60">
              <h3 className="text-base font-black text-slate-950 dark:text-white">{stage.label}</h3>
              {stage.classes && <p className="mt-1 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">{stage.classes}</p>}
              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300"><RichText text={stage.text} /></p>
            </li>
          ))}
        </ul>
      )}
      {section.mistakes && (
        <ul className="mt-6 space-y-3">
          {section.mistakes.map(({ label, text }) => (
            <li key={label} className="flex gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-[15px] leading-relaxed text-slate-700 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-slate-300">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span><b className="font-black text-slate-950 dark:text-white">{label}.</b> <RichText text={text} /></span>
            </li>
          ))}
        </ul>
      )}
      {section.tip && (
        <aside className="mt-6 flex gap-3 rounded-2xl bg-blue-600/[0.07] p-5 text-[15px] leading-relaxed text-slate-700 dark:bg-blue-400/10 dark:text-slate-200">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <p><b className="font-black text-slate-950 dark:text-white">A tip from our tutors:</b> <RichText text={section.tip} /></p>
        </aside>
      )}
      {section.table && <Table table={section.table} label={section.heading} />}
      {section.links && <LinkCards paths={section.links} />}
    </section>
  );
}

function AtAGlance({ page }) {
  return (
    <aside className="space-y-6 lg:sticky lg:top-28">
      <div className="rounded-[1.5rem] border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:border-white/[0.07] dark:bg-slate-900/60 dark:shadow-none sm:rounded-[2rem]">
        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">At a glance</h2>
        <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {page.glance.map((fact) => (
            <div key={fact.label} className="py-3">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{fact.label}</dt>
              <dd className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <Link
          to="/parent-enquiry"
          onClick={() => trackEvent("book_demo")}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-blue-700"
        >
          Book a Demo Class
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="rounded-[1.5rem] border border-slate-800 bg-[#081229] p-6 text-white sm:rounded-[2rem]">
        <h2 className="text-lg font-black">Talk to our team</h2>
        <p className="mt-1 text-xs text-slate-400">Fees, availability or anything else about tuition.</p>
        <ul className="mt-4 space-y-3 text-sm">
          {CONTACT.phones.map((phone) => (
            <li key={phone.tel}>
              <a href={`tel:${phone.tel}`} onClick={() => trackEvent("call_click")} className="flex items-center gap-3 font-bold hover:text-blue-300">
                <Phone className="h-4 w-4 text-blue-400" aria-hidden="true" />
                {phone.label}
              </a>
            </li>
          ))}
          <li>
            <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")} className="flex items-center gap-3 font-bold hover:text-blue-300">
              <MessageCircle className="h-4 w-4 text-blue-400" aria-hidden="true" />
              WhatsApp us
            </a>
          </li>
          <li>
            <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 font-bold hover:text-blue-300">
              <Mail className="h-4 w-4 text-blue-400" aria-hidden="true" />
              {CONTACT.email}
            </a>
          </li>
        </ul>
      </div>
    </aside>
  );
}

function Faqs({ page }) {
  return (
    <section className="rounded-[1.5rem] border border-white/60 bg-white/40 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/30 dark:shadow-none sm:rounded-[2rem] sm:p-8">
      <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white md:text-3xl">Questions parents ask</h2>
      <div className="mt-6 space-y-3">
        {page.faqs.map((faq) => (
          <details key={faq.q} className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white/70 dark:border-slate-700/60 dark:bg-slate-900/40">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <h3 className="text-[15px] font-black text-slate-950 dark:text-white">{faq.q}</h3>
              <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180 group-open:text-blue-600" aria-hidden="true" />
            </summary>
            <p className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-700 dark:border-slate-700/60 dark:text-slate-300">
              <RichText text={faq.a} />
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function SeoPage() {
  const { pathname } = useLocation();
  const page = SEO_PAGES[pathname.replace(/\/+$/, "") || "/"];
  if (!page) return null;
  if (STEM_LOOKS[page.path]) return <StemPage page={page} schema={pageSchema(page)} updated={formatDate(page.updated || CONTENT_UPDATED)} />;
  const photo = SUBJECT_PHOTOS[page.path];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#eff6ff,transparent_50%),radial-gradient(ellipse_at_bottom,#f5f3ff,transparent_50%),linear-gradient(to_bottom,#f8fafc,#f1f5f9)] font-sans text-slate-900 selection:bg-blue-600 selection:text-white dark:bg-none dark:bg-slate-950 dark:text-slate-100">
      <Seo title={page.title} description={page.description} path={page.path} schema={pageSchema(page)} />
      <SiteHeader city="Bangalore" />

      <main>
        {/* It runs up behind the navbar, like the tops of the other pages */}
        <section className="relative -mt-[118px] overflow-hidden bg-[#030d22] pb-14 pt-[174px] text-white md:pb-20 md:pt-[198px]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#1e3a8a30,transparent_50%),radial-gradient(circle_at_70%_60%,#3b82f615,transparent_50%)]" aria-hidden="true" />
          <div className={`relative z-10 mx-auto max-w-7xl px-6${photo ? " lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-14 xl:grid-cols-[minmax(0,1fr)_470px]" : ""}`}>
            <div>
              <Breadcrumbs crumbs={page.crumbs} />
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-blue-300">
                {page.eyebrow}
              </p>
              <h1 className="max-w-4xl text-3xl font-black tracking-tight md:text-5xl lg:leading-tight">{page.h1}</h1>
              <div className="mt-6 max-w-3xl space-y-4 border-l-2 border-blue-500/20 pl-6">
                {page.intro.map((text, index) => (
                  <p key={index} className="text-base leading-relaxed text-slate-300 md:text-lg">
                    <RichText text={text} linkClassName="font-bold text-blue-300 underline-offset-4 hover:underline" />
                  </p>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/parent-enquiry"
                  onClick={() => trackEvent("book_demo")}
                  className="group inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-7 py-4 font-black text-white shadow-xl shadow-blue-900/40 transition hover:bg-blue-500"
                >
                  Book a Demo Class
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <a
                  href={CONTACT.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("whatsapp_click")}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-6 py-4 font-black text-white transition hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp {CONTACT.phones[0].label}
                </a>
              </div>
            </div>
            {photo && (
              <figure className="mt-10 lg:mt-0">
                <img
                  src={photo.src}
                  srcSet={photo.srcSet}
                  sizes="(min-width: 1280px) 470px, (min-width: 1024px) 420px, calc(100vw - 48px)"
                  width={photo.width}
                  height={photo.height}
                  alt={photo.alt}
                  decoding="async"
                  fetchpriority="high"
                  className="aspect-[4/3] w-full rounded-[1.75rem] border border-white/10 object-cover shadow-2xl shadow-black/40"
                />
                <figcaption className="mt-3 text-[13px] leading-relaxed text-slate-400">{photo.caption}</figcaption>
              </figure>
            )}
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 md:py-16 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            {page.sections.map((section) => (
              <ContentSection key={section.heading} section={section} />
            ))}
            {page.faqs.length > 0 && <Faqs page={page} />}
            {page.related.length > 0 && (
              <section className="rounded-[1.5rem] border border-white/60 bg-white/40 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/30 dark:shadow-none sm:rounded-[2rem] sm:p-8">
                <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white md:text-3xl">Related pages</h2>
                <LinkCards paths={page.related} />
              </section>
            )}
            <p className="text-xs font-semibold text-slate-400">Last updated {formatDate(page.updated || CONTENT_UPDATED)}</p>
          </div>
          <AtAGlance page={page} />
        </div>

        <section className="relative overflow-hidden border-t border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 py-16 text-white">
          <div className="relative mx-auto max-w-4xl px-6 text-center">
            <h2 className="text-3xl font-black tracking-tight md:text-4xl">Find the right tutor for your child</h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-400">
              Share the class, board, subjects and your locality. We shortlist tutors, send you their profiles and arrange a demo class.
            </p>
            <Link
              to="/parent-enquiry"
              onClick={() => trackEvent("book_demo")}
              className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-4 font-black text-slate-950 shadow-xl transition hover:-translate-y-0.5 hover:bg-slate-100"
            >
              Enquire Now
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
