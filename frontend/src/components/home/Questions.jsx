// The questions parents ask first, and the intercom by the door for every other question.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, MessageCircle, PenLine, Phone, Plus } from "lucide-react";
import RichText from "../seo/RichText";
import { FAQS } from "../../seo/home";
import { trackEvent } from "../../utils/analytics";

export default function Questions() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faqs" className="hm-faqs" data-own-colors aria-labelledby="hm-faqs-title">
      <div className="hm-wrap">
        <div>
          <h2 id="hm-faqs-title">Questions parents ask</h2>
          <div className="hm-list">
            {FAQS.map((faq, n) => (
              <div key={faq.q} className={open === n ? "is-open" : ""}>
                <h3><button type="button" id={`faq-q-${n}`} aria-expanded={open === n} aria-controls={`faq-a-${n}`} onClick={() => setOpen(open === n ? null : n)}>{faq.q}<Plus aria-hidden="true" /></button></h3>
                {/* The answer stays in the page while closed, so search engines can read it */}
                <div id={`faq-a-${n}`} role="region" aria-labelledby={`faq-q-${n}`} inert={open === n ? undefined : ""} className="hm-answer"><div><p><RichText text={faq.a} linkClassName="hm-link" /></p></div></div>
              </div>
            ))}
          </div>
          <p className="hm-links"><Link to="/parent-faqs">More answers for parents <ArrowRight aria-hidden="true" /></Link></p>
        </div>
        <div className="hm-intercom">
          <i className="hm-speaker" aria-hidden="true" />
          <h3>Still have a question?</h3>
          <ul>
            <li><a href="tel:+918904457689" onClick={() => trackEvent("call_click")}><Phone aria-hidden="true" /><span>Call us<small>+91 89044 57689</small></span></a></li>
            <li><a href="https://wa.me/918904457689" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")}><MessageCircle aria-hidden="true" /><span>WhatsApp<small>Same number</small></span></a></li>
            <li><Link to="/general-enquiry"><PenLine aria-hidden="true" /><span>Write to us<small>Ask any question</small></span></Link></li>
            <li className="is-main"><Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")}><CalendarCheck aria-hidden="true" /><span>Book a free demo<small>The first one is free</small></span></Link></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
