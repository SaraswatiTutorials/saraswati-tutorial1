import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Mail, MessageCircle, Phone } from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Seo from "../components/seo/Seo";
import RichText from "../components/seo/RichText";
import { CONTENT_UPDATED, LINK_PAGES, SEO_PAGES } from "../seo/content";
import { feeFrom } from "../seo/fees";
import { CONTACT, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema, serviceSchema } from "../seo/site";
import { trackEvent } from "../utils/analytics";

// One page per subject, class, board, mode and Bangalore area, plus the hubs and
// About page. All text comes from seo/content.js and is prerendered to static HTML
// at build time, so search engines and AI crawlers read it without running JavaScript.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const formatDate = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

function pageSchema(page) {
  const schema = [organizationSchema(), breadcrumbSchema(page.crumbs)];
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
  if (page.kind === "about") {
    schema.push({
      "@context": "https://schema.org",
      "@type": "AboutPage",
      url: absoluteUrl(page.path),
      name: page.title,
      mainEntity: { "@id": `${absoluteUrl("/")}#organization` },
    });
  }
  if (page.faqs.length) schema.push(faqSchema(page.faqs));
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

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#eff6ff,transparent_50%),radial-gradient(ellipse_at_bottom,#f5f3ff,transparent_50%),linear-gradient(to_bottom,#f8fafc,#f1f5f9)] font-sans text-slate-900 selection:bg-blue-600 selection:text-white dark:bg-none dark:bg-slate-950 dark:text-slate-100">
      <Seo title={page.title} description={page.description} path={page.path} schema={pageSchema(page)} />
      <SiteHeader city="Bangalore" />

      <main>
        <section className="relative overflow-hidden bg-[#030d22] py-14 text-white md:py-20">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#1e3a8a30,transparent_50%),radial-gradient(circle_at_70%_60%,#3b82f615,transparent_50%)]" aria-hidden="true" />
          <div className="relative z-10 mx-auto max-w-7xl px-6">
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
            <p className="text-xs font-semibold text-slate-400">Last updated {formatDate(CONTENT_UPDATED)}</p>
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
