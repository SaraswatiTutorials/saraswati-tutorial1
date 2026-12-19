import React from "react";
import { Link } from "react-router-dom";
import { Phone, Mail } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { FOOTER_AREA_LINKS, FOOTER_SERVICE_LINKS } from "../seo/routes";

// The site footer (home page and the other pages).
// city: "Bangalore" | "Mumbai" (each city has its own support contact)
const SUPPORT_CONTACT = {
  Bangalore: { phone: "+91 8904457689 / +91 9041157689", email: "support@saraswatitutorial.com" },
  Mumbai: { phone: "+91 9041157689", email: "services@saraswatitutorial.com" },
};

// audience: "parent" (default) lists Parent Enquiry; "tutor" leaves it out
export default function SiteFooter({ city = "Bangalore", audience = "parent" }) {
  const contact = SUPPORT_CONTACT[city] || SUPPORT_CONTACT.Bangalore;
  // The tuition and area pages are about Bangalore
  const showBangaloreLinks = city === "Bangalore";

  return (
    <footer className="border-t border-white/20 dark:border-slate-800 bg-white/30 dark:bg-slate-900/30 py-12 text-slate-600 dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-8 md:grid-cols-[1fr_1fr_1fr_1.6fr] lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo alt="Saraswati Tutorials logo" className="h-10 w-10 rounded-xl object-contain" />
              <span className="text-lg font-black text-slate-950 dark:text-white">Saraswati Tutorials</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              One-to-one home and online tuition for Classes 1 to 12 and degree courses, across CBSE, ICSE, IGCSE, IB and State Board, in Bangalore and Mumbai.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">Direct Services</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {audience !== "tutor" && (
                <li><Link to="/parent-enquiry" className="hover:text-blue-600">Parent Enquiry</Link></li>
              )}
              <li><Link to="/tutor-verification" className="hover:text-blue-600">Become a Tutor</Link></li>
              <li><Link to="/tutor-benefits" className="hover:text-blue-600">Tutor Benefits</Link></li>
              <li><Link to="/tutor-faqs" className="hover:text-blue-600">Tutor FAQs</Link></li>
              <li><Link to="/tuition-services" className="hover:text-blue-600">Home Tuition Services</Link></li>
              <li><Link to="/online-tuition-bangalore" className="hover:text-blue-600">Online Tuition</Link></li>
              <li><Link to="/about-us" className="hover:text-blue-600">About Us</Link></li>
              <li><Link to="/our-approach" className="hover:text-blue-600">Our Approach</Link></li>
              <li><Link to="/why-choose-us" className="hover:text-blue-600">Why Choose Us</Link></li>
              <li><Link to="/blogs" className="hover:text-blue-600">Educational Blogs</Link></li>
              <li><Link to="/study-tips" className="hover:text-blue-600">Study Tips</Link></li>
              <li><Link to="/exam-preparation" className="hover:text-blue-600">Exam Preparation</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">Legal Details</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link to="/terms-conditions" className="hover:text-blue-600">Terms & Conditions</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-blue-600">Privacy Policy</Link></li>
              <li><Link to="/disclaimer" className="hover:text-blue-600">Disclaimer</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">Support Contact</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>{contact.phone}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>{contact.email}</span>
              </li>
              <li><Link to="/contact-details" className="hover:text-blue-600">Contact Details</Link></li>
              <li><Link to="/general-enquiry" className="hover:text-blue-600">General Enquiry</Link></li>
            </ul>
          </div>
        </div>

        {showBangaloreLinks && (
          <div className="mt-10 grid gap-8 border-t border-slate-100 dark:border-slate-800 pt-8 md:grid-cols-2">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">Popular Tuition in Bangalore</h2>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {FOOTER_SERVICE_LINKS.map((link) => (
                  <li key={link.path}><Link to={link.path} className="hover:text-blue-600">{link.label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
                <Link to="/areas-we-serve" className="hover:text-blue-600">Home Tuition by Area</Link>
              </h2>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {FOOTER_AREA_LINKS.map((link) => (
                  <li key={link.path}><Link to={link.path} className="hover:text-blue-600">{link.label}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="mt-12 border-t border-slate-100 dark:border-slate-800 pt-6 text-center text-xs text-slate-400 dark:text-slate-500">
          &copy; {new Date().getFullYear()} Saraswati Tutorials. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
