// Building blocks shared by the Resources pages and the Boards comparison: page frame, hero, taped photo, the
// pencil that draws the margin line, questions and the closing notebook cover.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import RichText from "../seo/RichText";
import Doodle from "./Doodle";
import { PHOTOS } from "./photos";
import { RESOURCE_LINKS } from "./links";
import { trackEvent } from "../../utils/analytics";

// The Mumbai site shows the same pages with its own city and phone number. Read after
// the first render, because the prerendered page has no address to look at.
function useCity() {
  const [city, setCity] = useState("Bangalore");
  useEffect(() => {
    if (window.location.hostname.startsWith("mumbai.")) setCity("Mumbai");
  }, []);
  return city;
}

// city: for pages about one city, whichever site they are opened on
export function DeskPage({ children, city: fixedCity }) {
  const siteCity = useCity();
  const city = fixedCity || siteCity;
  return (
    <div className="desk-site min-h-screen bg-white dark:bg-[#141b27]">
      <SiteHeader city={city} />
      <main className="desk desk-page" data-own-colors>
        {children}
      </main>
      <SiteFooter city={city} />
    </div>
  );
}

// tilt: degrees. priority: the first photo on a page, loaded straight away.
// captionSide: "left" or "right" when a drawing lies over the other end of the caption.
export function Photo({ name, caption, captionSide, tilt = 0, taped = false, priority = false, sizes = "(min-width: 900px) 520px, 92vw", className = "", style }) {
  const { src, srcSet, width, height, alt, credit } = PHOTOS[name];
  return (
    <figure className={`desk-photo ${taped ? "is-taped" : ""} ${className}`} style={{ transform: `rotate(${tilt}deg)`, ...style }}>
      <img src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} width={width} height={height} alt={alt} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />
      <figcaption className="desk-hand" style={captionSide ? { textAlign: captionSide, paddingInline: 16 } : undefined}>{caption}</figcaption>
      {credit && <p className="desk-credit" style={captionSide ? { textAlign: captionSide } : undefined}>Photo: <a href={credit.page} target="_blank" rel="noopener noreferrer">{credit.by}</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer license">CC BY-SA 4.0</a></p>}
    </figure>
  );
}

// items: { name | formula, style } placed by percentages
export function Scatter({ items, className = "" }) {
  return (
    <div className={`desk-scatter ${className}`} aria-hidden="true">
      {items.map((item, index) =>
        item.formula ? (
          <span key={index} className="desk-hand desk-formula" style={item.style}>{item.formula}</span>
        ) : (
          <Doodle key={index} name={item.name} style={item.style} />
        )
      )}
    </div>
  );
}

// page: what the "Page" line in the corner of the notebook says; date: "15 Dec 2026"
export function DeskHero({ page, date, title, children, actions, photos, scatter = [] }) {
  return (
    <section className="desk-hero desk-ruled">
      <Scatter items={scatter} className="hidden min-[1360px]:block" />
      <div className="desk-wrap relative">
        <p className="desk-pagehead">
          <span>Page <b className="desk-hand">{page}</b></span>
          {date && <span>Date <b className="desk-hand">{date}</b></span>}
        </p>
        <div className="desk-hero-grid">
          <div>
            <h1>{title}</h1>
            <div className="desk-hero-text">{children}</div>
            {actions && <div className="desk-hero-actions">{actions}</div>}
          </div>
          <div className="desk-hero-photos">{photos}</div>
        </div>
      </div>
    </section>
  );
}

// The three Resources pages, as the tabs on the edge of a notebook
export function DeskTabs({ current }) {
  const row = useRef(null);
  // On a narrow phone the row scrolls: bring the open page's tab into view
  useEffect(() => {
    const tab = row.current?.querySelector('[aria-current="page"]');
    if (tab) row.current.scrollLeft = tab.offsetLeft - row.current.offsetLeft - 20;
  }, [current]);
  return (
    <nav aria-label="Resources" className="desk-wrap">
      <div ref={row} className="desk-tabs">
        {RESOURCE_LINKS.map((link) => (
          <Link key={link.to} to={link.to} className="desk-tab" aria-current={link.to === current ? "page" : undefined}>{link.title}</Link>
        ))}
      </div>
    </nav>
  );
}

// Wraps the body of a page. On wide screens a red pencil draws the margin line as the
// reader moves down.
export function PencilTrail({ children }) {
  const ref = useRef(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.55", "end 0.75"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.0005 });
  const progress = still ? scrollYProgress : smooth;
  const top = useTransform(progress, (value) => `${Math.min(Math.max(value, 0), 1) * 100}%`);
  const tilt = useTransform(progress, (value) => -38 + Math.sin(value * 70) * (still ? 0 : 5));
  return (
    <div ref={ref} className="relative">
      <div className="desk-trail" aria-hidden="true">
        <motion.div className="desk-trail-line" style={{ scaleY: progress }} />
        <motion.div className="desk-trail-pencil" style={{ top, rotate: tilt }}>
          <Doodle name="pencil" className="w-full" />
        </motion.div>
      </div>
      {children}
    </div>
  );
}

export function DeskSection({ id, title, lead, onDesk = false, children, className = "" }) {
  return (
    <section id={id} className={`desk-section scroll-mt-24 ${onDesk ? "is-desk" : ""} ${className}`}>
      <div className="desk-wrap relative">
        <h2>{title}</h2>
        {lead && <p className="desk-lead"><RichText text={lead} linkClassName="desk-link" /></p>}
        {children}
      </div>
    </section>
  );
}

export function DeskFaqs({ title, faqs }) {
  return (
    <DeskSection title={title}>
      <div className="desk-faq mt-10">
        {faqs.map((faq) => (
          <details key={faq.q}>
            <summary><h3>{faq.q}</h3></summary>
            <p><RichText text={faq.a} linkClassName="desk-link" /></p>
          </details>
        ))}
      </div>
    </DeskSection>
  );
}

// The back cover: a brown-paper notebook with its name label
export function DeskCover({ title, text, links = [] }) {
  return (
    <section className="desk-section is-desk overflow-hidden">
      <div className="desk-wrap">
        <div className="desk-kraft relative rounded-[6px_14px_14px_6px] px-5 py-10 sm:px-12 sm:py-16" style={{ boxShadow: "var(--shadow)" }}>
          <Doodle name="plane" className="absolute right-6 top-5 hidden w-44 lg:block" style={{ "--pencil": "var(--kraft-ink)", "--d-soft": "var(--kraft-ink)", "--d-blue": "var(--kraft-ink)" }} />
          <div className="desk-label relative mx-auto max-w-2xl px-6 py-9 text-center sm:px-12 sm:py-11">
            <h2 style={{ fontSize: "clamp(25px, 3.4vw, 36px)", marginInline: "auto" }}>{title}</h2>
            <p className="mx-auto mt-4 max-w-lg text-[16px] leading-relaxed" style={{ color: "#4b5873" }}>{text}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")} className="desk-button" style={{ "--pen": "#1d4fd7", "--pen-strong": "#1a43b8", "--on-pen": "#fff" }}>Book a demo class</Link>
            </div>
          </div>
        </div>
        {links.length > 0 && (
          <p className="mt-9 text-[15.5px] leading-loose" style={{ color: "var(--ink-2)" }}>
            Tutors by subject and class:{" "}
            {links.map((link, index) => (
              <span key={link.path}><Link to={link.path} className="desk-link">{link.label}</Link>{index < links.length - 1 ? ", " : "."}</span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
