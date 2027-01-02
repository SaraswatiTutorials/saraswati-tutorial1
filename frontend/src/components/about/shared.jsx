// What the three About Us pages have in common: the site frame, search data, photos and
// links. Each page in pages/about/ has its own layout and look on top of this.
import { Link } from "react-router-dom";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText, { plainText } from "../seo/RichText";
import PagePhotoCredits from "../PagePhotoCredits";
import { ABOUT_PHOTOS } from "./photos";
import { ABOUT_LINKS } from "./links";
import { ABOUT_UPDATED } from "../../seo/about";
import { CONTACT, SITE_URL, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema } from "../../seo/site";
import { trackEvent } from "../../utils/analytics";

const imageOf = (page) => `${SITE_URL}${ABOUT_PHOTOS[page.photo.name].src}`;

// type: "AboutPage" for About Saraswati Tutorials, "WebPage" for the other two
function pageSchema(page, type) {
  return [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    {
      "@context": "https://schema.org",
      "@type": type,
      "@id": `${absoluteUrl(page.path)}#webpage`,
      url: absoluteUrl(page.path),
      name: page.title,
      description: page.description,
      inLanguage: "en-IN",
      dateModified: ABOUT_UPDATED,
      primaryImageOfPage: imageOf(page),
      [type === "AboutPage" ? "mainEntity" : "about"]: { "@id": `${SITE_URL}/#organization` },
    },
    faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))),
  ];
}

// look: the page's own class, which carries its colours and fonts
export function AboutShell({ page, look, type = "WebPage", children }) {
  return (
    <div className={`${look} min-h-screen`}>
      <SiteHeader city="Bangalore" />
      <main data-own-colors>
        <Seo title={page.title} description={page.description} path={page.path} image={imageOf(page)} schema={pageSchema(page, type)} />
        {children}
        <PagePhotoCredits photos={[page.photo.name, page.online?.photo.name, ...(page.homes || []).map((home) => home.photo)].map((name) => ABOUT_PHOTOS[name])} />
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}

export function AboutPhoto({ name, sizes, priority = false, className }) {
  const { src, srcSet, width, height, alt } = ABOUT_PHOTOS[name];
  return <img src={src} srcSet={srcSet} sizes={sizes} width={width} height={height} alt={alt} className={className} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />;
}

export function BookLink({ className, children = "Book a free demo class" }) {
  return <Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")} className={className}>{children}</Link>;
}

export function WhatsAppLink({ className, children = "WhatsApp us" }) {
  return <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")} className={className}>{children}</a>;
}

export function CallLink({ phone = CONTACT.phones[0], className }) {
  return <a href={`tel:${phone.tel}`} className={className}>{phone.label}</a>;
}

// A link inside the page text: [label](/path) for a site page, or an outside address
export function TextLink({ link, className }) {
  return link.to
    ? <Link to={link.to} className={className}>{link.label}</Link>
    : <a href={link.href} className={className}>{link.label}</a>;
}

export { RichText };

// The other two pages of the menu
export const otherPages = (path) => ABOUT_LINKS.filter((link) => link.to !== path);

// Questions and answers, all open to search engines (the answers are in the page)
export function Faqs({ faqs, className, linkClassName }) {
  return (
    <div className={className}>
      {faqs.map((faq) => (
        <details key={faq.q}>
          <summary><h3>{faq.q}</h3></summary>
          <p><RichText text={faq.a} linkClassName={linkClassName} /></p>
        </details>
      ))}
    </div>
  );
}
