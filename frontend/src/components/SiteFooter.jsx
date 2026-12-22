import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUp, Mail, MessageCircle, Phone } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { FOOTER_AREA_LINKS, FOOTER_SERVICE_LINKS } from "../seo/routes";
import { SUPPORT_CONTACT } from "../seo/site";
import { trackEvent } from "../utils/analytics";
import "../styles/footer.css";

// The site footer (home page and the other pages): the name and the contact, the links in
// groups, the tuition and area pages, and the legal links at the bottom.
// city: "Bangalore" | "Mumbai" (each city has its own support contact)
// audience: "parent" (default) lists Parent Enquiry; "tutor" leaves it out
export default function SiteFooter({ city = "Bangalore", audience = "parent" }) {
  const contact = SUPPORT_CONTACT[city] || SUPPORT_CONTACT.Bangalore;
  const forTutors = audience === "tutor";
  // The tuition and area pages are about Bangalore
  const showBangaloreLinks = city === "Bangalore";

  const groups = [
    {
      title: "For Parents",
      links: [
        !forTutors && { to: "/parent-enquiry", label: "Parent Enquiry" },
        { to: "/tuition-services", label: "Home Tuition Services" },
        { to: "/online-tuition-bangalore", label: "Online Tuition" },
        { to: "/exam-preparation", label: "Exam Preparation" },
        { to: "/study-tips", label: "Study Tips" },
        { to: "/blogs", label: "Educational Blogs" },
      ].filter(Boolean),
    },
    {
      title: "For Tutors",
      links: [
        { to: "/tutor-verification", label: "Become a Tutor" },
        { to: "/tutor-benefits", label: "Tutor Benefits" },
        { to: "/tutor-faqs", label: "Tutor FAQs" },
      ],
    },
    {
      title: "Company",
      links: [
        { to: "/about-us", label: "About Us" },
        { to: "/our-approach", label: "Our Approach" },
        { to: "/why-choose-us", label: "Why Choose Us" },
        { to: "/contact-details", label: "Contact Details" },
        { to: "/general-enquiry", label: "General Enquiry" },
      ],
    },
  ];

  const toTop = () => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  return (
    <footer className="sf">
      <div className="sf-in">
        <div className="sf-grid">
          <div className="sf-brand">
            <div className="sf-name">
              <span className="sf-logo"><BrandLogo alt="" className="sf-logo-img" /></span>
              <span>
                <b>Saraswati Tutorials</b>
                <small>Beyond Tuition</small>
              </span>
            </div>
            <p>
              One-to-one home and online tuition for Classes 1 to 12 and degree courses, across CBSE, ICSE, IGCSE, IB and State Board, in Bangalore and Mumbai.
            </p>
            <ul className="sf-contact">
              {contact.phones.map((item) => (
                <li key={item.tel}>
                  <a href={`tel:${item.tel}`} onClick={() => trackEvent("call_click")}><span className="sf-dot"><Phone aria-hidden="true" /></span>{item.label}</a>
                </li>
              ))}
              <li>
                <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")}><span className="sf-dot"><MessageCircle aria-hidden="true" /></span>WhatsApp us</a>
              </li>
              <li>
                <a href={`mailto:${contact.email}`}><span className="sf-dot"><Mail aria-hidden="true" /></span>{contact.email}</a>
              </li>
            </ul>
          </div>

          {groups.map((group) => (
            <div key={group.title} className="sf-group">
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {showBangaloreLinks && (
          <div className="sf-seo">
            <div>
              <h2>Popular Tuition in Bangalore</h2>
              <ul className="sf-pills">
                {FOOTER_SERVICE_LINKS.map((link) => (
                  <li key={link.path}><Link to={link.path}>{link.label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2><Link to="/areas-we-serve">Home Tuition by Area <ArrowRight aria-hidden="true" /></Link></h2>
              <ul className="sf-pills">
                {FOOTER_AREA_LINKS.map((link) => (
                  <li key={link.path}><Link to={link.path}>{link.label}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="sf-bottom">
          <p>&copy; {new Date().getFullYear()} Saraswati Tutorials. All rights reserved.</p>
          <ul className="sf-legal">
            <li><Link to="/terms-conditions">Terms &amp; Conditions</Link></li>
            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
            <li><Link to="/disclaimer">Disclaimer</Link></li>
          </ul>
          <button type="button" className="sf-top" onClick={toTop}>
            Back to top <ArrowUp aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
