// What the Contact pages have in common: the site frame, search data and the links that call,
// write or copy. Each page in pages/contact/ has its own layout and look on top of this.
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText, { plainText } from "../seo/RichText";
import { CONTACT_UPDATED } from "../../seo/contact";
import { absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema } from "../../seo/site";
import { trackEvent } from "../../utils/analytics";

// look: the page's own class, which carries its colours and fonts
export function ContactShell({ page, look, children }) {
  const schema = [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    { "@context": "https://schema.org", "@type": "ContactPage", "@id": `${absoluteUrl(page.path)}#webpage`, url: absoluteUrl(page.path), name: page.title, description: page.description, inLanguage: "en-IN", dateModified: CONTACT_UPDATED },
    faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))),
  ];
  return (
    <div className={`${look} min-h-screen`}>
      <SiteHeader city="Bangalore" />
      <main data-own-colors>
        <Seo title={page.title} description={page.description} path={page.path} schema={schema} />
        {children}
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}

export function CallLink({ phone, className, children }) {
  return <a href={`tel:${phone.tel}`} onClick={() => trackEvent("call_click")} className={className}>{children || phone.label}</a>;
}

export function WhatsAppLink({ href, className, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")} className={className}>{children}</a>;
}

// Text with links, where a phone number never splits over two lines
export function ContactText({ text, linkClassName }) {
  return <RichText text={text.replace(/\+91 (\d{5}) (\d{5})/g, "+91\u00a0$1\u00a0$2")} linkClassName={linkClassName} />;
}

// Copies text, and says so on the button for a moment
export function CopyButton({ text, className, children = "Copy", label }) {
  const [state, setState] = useState("ready");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    let done = true;
    try { await navigator.clipboard.writeText(text); } catch { done = false; }
    setState(done ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("ready"), 2200);
  };
  return (
    <button type="button" className={className} onClick={copy} aria-label={state === "ready" ? label : undefined}>
      {state === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : children}</span>
    </button>
  );
}
