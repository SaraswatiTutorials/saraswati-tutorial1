// What the Parents pages have in common: the site frame, search data, photos, links and the
// fee engine. Each page in pages/parents/ has its own layout and look on top of this.
import { Link } from "react-router-dom";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText, { plainText } from "../seo/RichText";
import { PARENT_PHOTOS } from "./photos";
import { PARENT_LINKS } from "./links";
import { PARENTS_UPDATED } from "../../seo/parents";
import { feeFrom } from "../../seo/fees";
import { CONTACT, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema, serviceSchema } from "../../seo/site";
import { trackEvent } from "../../utils/analytics";

// page.service: the Online Tuition page, which keeps the service data of seo/content.js
function pageSchema(page, photo) {
  const schema = [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    { "@context": "https://schema.org", "@type": "WebPage", "@id": `${absoluteUrl(page.path)}#webpage`, url: absoluteUrl(page.path), name: page.title, description: page.description, inLanguage: "en-IN", dateModified: page.updated || PARENTS_UPDATED, primaryImageOfPage: absoluteUrl(PARENT_PHOTOS[photo].src) },
  ];
  if (page.service) {
    schema.push(serviceSchema({ name: page.h1, description: page.description, path: page.path, serviceType: page.service.serviceType, area: page.service.area, audience: page.service.audience, feeFrom: feeFrom(page.service.feeClass, "CBSE", page.service.online) }));
  }
  if (page.faqs.length) schema.push(faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))));
  return schema;
}

// look: the page's own class, which carries its colours and fonts
export function ParentShell({ page, look, photo = page.photo, children }) {
  return (
    <div className={`${look} min-h-screen`}>
      <SiteHeader city="Bangalore" />
      <main data-own-colors>
        <Seo title={page.title} description={page.description} path={page.path} image={absoluteUrl(PARENT_PHOTOS[photo].src)} schema={pageSchema(page, photo)} />
        {children}
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}

export function ParentPhoto({ name, sizes, priority = false, className }) {
  const { src, srcSet, width, height, alt } = PARENT_PHOTOS[name];
  return <img src={src} srcSet={srcSet} sizes={sizes} width={width} height={height} alt={alt} className={className} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />;
}

export function EnquiryLink({ className, children = "Request a tutor" }) {
  return <Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")} className={className}>{children}</Link>;
}

export function CallLink({ className, index = 0, children }) {
  const phone = CONTACT.phones[index];
  return <a href={`tel:${phone.tel}`} onClick={() => trackEvent("call_click")} className={className}>{children || phone.label}</a>;
}

// text: a message the parent sends from their own WhatsApp (nothing is sent from the page)
export function WhatsAppLink({ className, text, children = "WhatsApp" }) {
  const href = text ? `${CONTACT.whatsapp}?text=${encodeURIComponent(text)}` : CONTACT.whatsapp;
  return <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")} className={className}>{children}</a>;
}

// The other Parents pages, for the links at the end of each page
export const otherParentPages = (path) => PARENT_LINKS.filter((item) => item.to !== path);

export const rupees = (amount) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

export { CONTACT, RichText, plainText };
