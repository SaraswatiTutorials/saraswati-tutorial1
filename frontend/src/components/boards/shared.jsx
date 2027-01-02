// What the six board pages have in common: the site frame, search data, exam dates, photos
// and links. Each page in pages/boards/ has its own layout and look on top of this.
import { Link } from "react-router-dom";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText, { plainText } from "../seo/RichText";
import PagePhotoCredits from "../PagePhotoCredits";
import { PHOTOS } from "../resources/photos";
import { BOARD_PHOTOS } from "./photos";
import { BOARD_LINKS } from "./links";
import { EXAMS } from "../../seo/resources";
import { BOARDS_HUB_PATH } from "../../seo/routes";
import { feeFrom } from "../../seo/fees";
import { CONTACT, SITE_URL, breadcrumbSchema, faqSchema, organizationSchema, serviceSchema, webPageSchema } from "../../seo/site";
import { BOARDS_UPDATED } from "../../seo/boards";
import { formatDay } from "../../utils/studyPlan";
import { trackEvent } from "../../utils/analytics";

export const photoOf = (name) => BOARD_PHOTOS[name] || PHOTOS[name];

function pageSchema(page) {
  return [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    webPageSchema({ path: page.path, name: page.title, description: page.description, dateModified: page.updated || BOARDS_UPDATED, image: `${SITE_URL}${photoOf(page.photo.name).src}` }),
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
        <PagePhotoCredits photos={[photoOf(page.photo.name)]} />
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

// The other five boards, and the page that compares them all
export const otherBoards = (id) => [...BOARD_LINKS.filter((link) => link.id !== id), { id: "hub", to: BOARDS_HUB_PATH, title: "All six compared", text: "Exams, marks and fees side by side" }];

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

export { usePicker } from "../ui/usePicker";
