// What the board pages have in common: the site frame, search data, exam dates, photos
// and links. Each page in pages/boards/ has its own layout and look on top of this.
import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText, { plainText } from "../seo/RichText";
import { PHOTOS } from "../resources/photos";
import { BOARD_PHOTOS } from "./photos";
import { BOARD_LINKS } from "./links";
import { EXAMS } from "../../seo/resources";
import { feeFrom } from "../../seo/fees";
import { CONTACT, SITE_URL, breadcrumbSchema, faqSchema, organizationSchema, serviceSchema } from "../../seo/site";
import { formatDay } from "../../utils/studyPlan";
import { trackEvent } from "../../utils/analytics";

export const photoOf = (name) => BOARD_PHOTOS[name] || PHOTOS[name];

function pageSchema(page) {
  return [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    {
      ...serviceSchema({
        name: page.heading,
        description: page.description,
        path: page.path,
        serviceType: page.service.serviceType,
        audience: page.service.audience,
        feeFrom: feeFrom(page.id === "nios" ? "10" : "3", page.service.board),
      }),
      image: `${SITE_URL}${photoOf(page.photo.name).src}`,
    },
    faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))),
  ];
}

// look: the page's own class, which carries its colours and fonts
export function BoardShell({ page, look, children }) {
  return (
    <div className={`${look} min-h-screen`}>
      <SiteHeader city="Bangalore" />
      <main data-own-colors>
        <Seo title={page.title} description={page.description} path={page.path} image={`${SITE_URL}${photoOf(page.photo.name).src}`} schema={pageSchema(page)} />
        {children}
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}

export function BoardPhoto({ name, sizes, priority = false, className }) {
  const { src, srcSet, width, height, alt } = photoOf(name);
  return <img src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} width={width} height={height} alt={alt} className={className} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />;
}

export function BookLink({ className, children = "Book a demo class" }) {
  return <Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")} className={className}>{children}</Link>;
}

export function WhatsAppLink({ className, children = "WhatsApp" }) {
  return <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")} className={className}>{children}</a>;
}

export function Subjects({ page, linkClassName }) {
  return <RichText text={page.subjects} linkClassName={linkClassName} />;
}

// [{ label, from, to, value }]: exam dates from the Exam Preparation page, then the other lines
export function examDates(page) {
  return [
    ...page.dates.exams.map((id) => EXAMS.find((exam) => exam.id === id)).map((exam) => {
      const from = formatDay(exam.from, { weekday: false });
      const to = formatDay(exam.to, { weekday: false });
      return { label: page.id === "icse" ? `${exam.board}, ${exam.name}` : exam.name, from, to, value: `${from} to ${to} 2027` };
    }),
    ...page.dates.lines.map(([label, value]) => ({ label, value })),
  ];
}

// The other boards, and the page with every subject and class
export const otherBoards = (id) => [...BOARD_LINKS.filter((link) => link.id !== id), { id: "all", to: "/tuition-services", title: "All tuition services", text: "Every subject, class and board" }];

const AREAS = [
  ["/home-tuition-whitefield", "Whitefield"],
  ["/home-tuition-marathahalli", "Marathahalli"],
  ["/home-tuition-bellandur", "Bellandur"],
  ["/home-tuition-sarjapur-road", "Sarjapur Road"],
  ["/home-tuition-hsr-layout", "HSR Layout"],
  ["/home-tuition-koramangala", "Koramangala"],
  ["/home-tuition-indiranagar", "Indiranagar"],
  ["/home-tuition-jayanagar", "Jayanagar"],
  ["/home-tuition-electronic-city", "Electronic City"],
  ["/home-tuition-yelahanka", "Yelahanka"],
];

export function Areas({ className, linkClassName }) {
  return (
    <p className={className}>
      Home tutors in{" "}
      {AREAS.map(([path, label], index) => (
        <span key={path}><Link to={path} className={linkClassName}>{label}</Link>{index < AREAS.length - 1 ? ", " : ""}</span>
      ))}
      , and <Link to="/online-tuition-bangalore" className={linkClassName}>online classes</Link> anywhere.
    </p>
  );
}

// One choice out of a row of buttons, with its panel. Arrow keys move between the buttons.
// Every panel stays in the page, so search engines and AI tools can read them all.
export function usePicker(count, start = 0) {
  const [picked, setPicked] = useState(start);
  const buttons = useRef([]);
  const id = useId();
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : step ? (picked + step + count) % count : null;
    if (next === null) return;
    event.preventDefault();
    setPicked(next);
    buttons.current[next]?.focus();
  };
  return {
    picked,
    list: { role: "tablist", onKeyDown },
    tab: (index) => ({
      ref: (node) => { buttons.current[index] = node; },
      type: "button",
      role: "tab",
      id: `${id}-tab-${index}`,
      "aria-controls": `${id}-panel-${index}`,
      "aria-selected": index === picked,
      tabIndex: index === picked ? 0 : -1,
      onClick: () => setPicked(index),
    }),
    panel: (index) => ({ role: "tabpanel", id: `${id}-panel-${index}`, "aria-labelledby": `${id}-tab-${index}`, hidden: index !== picked }),
  };
}
