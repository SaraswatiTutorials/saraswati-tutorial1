// What the three Tutors pages have in common: the site frame, search data, photos and links.
// Each page in pages/tutors/ has its own layout and look on top of this.
import { Link } from "react-router-dom";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText, { plainText } from "../seo/RichText";
import { TUTOR_PHOTOS } from "./photos";
import { TUTORS_UPDATED, TUTOR_PAGE_LIST } from "../../seo/tutors";
import { CONTACT, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema } from "../../seo/site";
import { trackEvent } from "../../utils/analytics";

function pageSchema(page) {
  const schema = [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    { "@context": "https://schema.org", "@type": "WebPage", "@id": `${absoluteUrl(page.path)}#webpage`, url: absoluteUrl(page.path), name: page.title, description: page.description, inLanguage: "en-IN", dateModified: TUTORS_UPDATED, primaryImageOfPage: absoluteUrl(TUTOR_PHOTOS[page.photo].src) },
  ];
  if (page.faqs.length) schema.push(faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))));
  return schema;
}

// look: the page's own class, which carries its colours and fonts
export function TutorShell({ page, look, children }) {
  return (
    <div className={`${look} min-h-screen`}>
      <SiteHeader city="Bangalore" audience="tutor" />
      <main data-own-colors>
        <Seo title={page.title} description={page.description} path={page.path} image={absoluteUrl(TUTOR_PHOTOS[page.photo].src)} schema={pageSchema(page)} />
        {children}
      </main>
      <SiteFooter city="Bangalore" audience="tutor" />
    </div>
  );
}

export function TutorPhoto({ name, sizes, priority = false, className }) {
  const { src, srcSet, width, height, alt } = TUTOR_PHOTOS[name];
  return <img src={src} srcSet={srcSet} sizes={sizes} width={width} height={height} alt={alt} className={className} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />;
}

export function RegisterLink({ className, children = "Register as a tutor" }) {
  return <Link to="/tutor-verification" onClick={() => trackEvent("become_tutor")} className={className}>{children}</Link>;
}

export function LoginLink({ className, children = "Tutor login" }) {
  return <Link to="/teacher/login" className={className}>{children}</Link>;
}

export function CallLink({ className, index = 0 }) {
  const phone = CONTACT.phones[index];
  return <a href={`tel:${phone.tel}`} onClick={() => trackEvent("call_click")} className={className}>{phone.label}</a>;
}

export function WhatsAppLink({ className, children = "WhatsApp" }) {
  return <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")} className={className}>{children}</a>;
}

// The other two Tutors pages, for the links at the end of each page
export const otherTutorPages = (path) => TUTOR_PAGE_LIST.filter((item) => item.path !== path);

export { CONTACT, RichText, plainText };
