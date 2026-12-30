import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check, ChevronDown, GraduationCap, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import BrandLogo from "./BrandLogo";
import { ResourcesDropdown, ResourcesMobileMenu } from "./resources/ResourcesMenu";
import { BoardsDropdown, BoardsMobileMenu } from "./boards/BoardsMenu";
import { AboutDropdown, AboutMobileMenu } from "./about/AboutMenu";
import { TutorDropdown, TutorMobileMenu } from "./tutors/TutorMenu";
import { ParentDropdown, ParentMobileMenu } from "./parents/ParentMenu";
import { ContactDropdown, ContactMobileMenu } from "./contact/ContactMenu";
import { AREAS_PATH } from "../seo/routes";
import { SUPPORT_CONTACT } from "../seo/site";
import { trackEvent } from "../utils/analytics";
import "../styles/header.css";

// The navbar of every page of the website, the home pages included: one white bar with the name,
// the menu, the city, the theme and Book a free demo. It stays at the top of the screen while the
// page scrolls. On phones and tablets the menu opens from a button. Section links go to that
// section of the city's home page.
// It is fixed to the screen, in a slot that keeps its place in the page: many pages start with a
// coloured band that runs up 118px behind the navbar.
// city: "Bangalore" | "Mumbai"
// sticky: false where the page has popups inside its own layers (they would sit under the navbar)
// audience: "parent" (default) shows Book a free demo next to Become a Tutor; "tutor" leaves it out
// activeSection: on the home page, the section being read

// Become a Tutor opens the short sign-up form; the full form comes after our team's call
const TUTOR_FORM = "/partial-verification";

const handleLocationRedirect = (city) => {
  localStorage.setItem("userLocation", city);
  const onLocalhost = window.location.hostname.includes("localhost");
  if (city === "Mumbai") {
    window.location.href = onLocalhost ? "/mumbai" : "https://mumbai.saraswatitutorial.com/";
  } else {
    window.location.href = onLocalhost ? "/" : "https://saraswatitutorial.com/";
  }
};

// Locally the Mumbai home page is at /mumbai; live it is the root of its own subdomain
// (No window while the pages are prerendered at build time.)
function getHomePath(city) {
  const onLocalhost = typeof window !== "undefined" && window.location.hostname.includes("localhost");
  return city === "Mumbai" && onLocalhost ? "/mumbai" : "/";
}

// On the Bangalore pages, Tutors, Boards, About Us and Parents open menus (the Why Us section of
// the home page is part of About Us, and Plans is part of Parents). The Mumbai pages keep plain links.
const MENUS = { tutors: [TutorDropdown, TutorMobileMenu], boards: [BoardsDropdown, BoardsMobileMenu], "why-choose": [AboutDropdown, AboutMobileMenu], plans: [ParentDropdown, ParentMobileMenu] };
const menuFor = (link, city) => (city !== "Mumbai" ? MENUS[link.id] : null);

function getSectionLinks(city) {
  const links = [
    { id: "home", label: "Home" },
    { id: "tutors", label: "Tutors" },
    { id: "why-choose", label: "Why Us" },
    { id: "plans", label: "Plans" },
    { id: "subjects", label: "Subjects" },
    { id: "boards", label: "Boards" },
    { id: "areas", label: "Areas", mobileLabel: "Areas We Serve" },
    { id: "testimonials", label: "Testimonials", to: "/testimonials" },
  ];
  // The Mumbai page has no tutors list, and the testimonials are from Bangalore
  return city === "Mumbai" ? links.filter((link) => link.id !== "tutors" && link.id !== "testimonials") : links;
}

// short: on the chip; tiny: on the chip where the bar is short of room
const CITIES = [{ id: "Bangalore", label: "Bangalore / BLR", short: "Bangalore", tiny: "BLR" }, { id: "Mumbai", label: "Mumbai", short: "Mumbai", tiny: "Mumbai" }];

function LocationSelector({ activeCity }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const current = CITIES.find((city) => city.id === activeCity);
  const shown = current?.short || activeCity;

  return (
    <div ref={dropdownRef} className="sh-city">
      <button type="button" className="sh-chip" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} aria-label={`City: ${shown}. Change city`}>
        <MapPin className="sh-pin" aria-hidden="true" />
        <span className="sh-city-long">{shown}</span><span className="sh-city-tiny">{current?.tiny || shown}</span>
        <ChevronDown className={`sh-caret${isOpen ? " is-open" : ""}`} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="sh-city-list animate-fadeIn">
          {CITIES.map((city) => {
            const isSelected = activeCity === city.id;
            return (
              <button
                key={city.id}
                type="button"
                className={isSelected ? "is-on" : undefined}
                onClick={() => {
                  setIsOpen(false);
                  if (!isSelected) handleLocationRedirect(city.id);
                }}
              >
                <span>{city.label}</span>
                {isSelected && <Check aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SiteHeader({ city = "Bangalore", sticky = true, audience = "parent", activeSection = "" }) {
  const showBookDemo = audience !== "tutor";
  const [menuOpen, setMenuOpen] = useState(false);
  const homePath = getHomePath(city);
  const sectionLinks = getSectionLinks(city);
  const { pathname } = useLocation();
  const contact = SUPPORT_CONTACT[city] || SUPPORT_CONTACT.Bangalore;
  const close = () => setMenuOpen(false);
  const bookDemo = () => { close(); trackEvent("book_demo"); };
  const [scrolled, setScrolled] = useState(false);

  // The panel closes when the page changes
  useEffect(close, [pathname]);

  // Once the page has scrolled, the bar casts a shadow over it
  useEffect(() => {
    if (!sticky) return undefined;
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sticky]);

  return (
    <div className={`sh-slot${sticky ? "" : " is-still"}`}>
    <header className={`sh${scrolled || menuOpen ? " is-raised" : ""}`}>
      <div className="sh-bar">
        <div className="sh-wrap">
          <Link to={homePath} className="sh-brand" aria-label="Saraswati Tutorials, home">
            <span className="sh-logo"><BrandLogo alt="" className="sh-logo-img" /></span>
            <span className="sh-name">
              <b>Saraswati Tutorials</b>
              <small>Beyond Tuition</small>
            </span>
          </Link>

          {/* Wide screens: the menu */}
          <nav className="sh-nav" aria-label="Main">
            {sectionLinks.map((link) => {
              const isActive = activeSection === link.id;
              const LinkMenu = menuFor(link, city)?.[0];
              if (LinkMenu) return <LinkMenu key={link.id} active={isActive} />;
              if (link.to) {
                const here = pathname === link.to;
                return <Link key={link.id} to={link.to} aria-current={here ? "page" : undefined} className={`sh-link${here ? " is-active" : ""}`}>{link.label}</Link>;
              }
              if (link.id === "areas" && city !== "Mumbai") return <Link key={link.id} to={AREAS_PATH} className={`sh-link${pathname === AREAS_PATH ? " is-active" : ""}`}>{link.label}</Link>;
              return <a key={link.id} href={`${homePath}#${link.id}`} className={`sh-link${isActive ? " is-active" : ""}`}>{link.label}</a>;
            })}
            <ResourcesDropdown faqHref={`${homePath}#faqs`} active={activeSection === "faqs"} />
            {city !== "Mumbai" && <ContactDropdown />}
          </nav>

          <div className="sh-actions">
            <span className="sh-roomy"><LocationSelector activeCity={city} /></span>
            <span className="sh-roomy"><ThemeToggle buttonClassName="sh-icon" /></span>
            {showBookDemo ? (
              <Link to="/parent-enquiry" className="sh-cta" onClick={() => trackEvent("book_demo")}>
                <span className="sh-cta-long">Book a free demo</span><span className="sh-cta-short">Book demo</span> <ArrowRight aria-hidden="true" />
              </Link>
            ) : (
              <Link to={TUTOR_FORM} className="sh-cta sh-yellow" onClick={() => trackEvent("become_tutor")}>
                <span className="sh-cta-long">Become a Tutor</span><span className="sh-cta-short">Apply now</span> <ArrowRight aria-hidden="true" />
              </Link>
            )}
            {showBookDemo && (
              <Link to={TUTOR_FORM} className="sh-ghost sh-yellow sh-tutor" onClick={() => trackEvent("become_tutor")}>
                <GraduationCap aria-hidden="true" /><span className="sh-cta-long">Become a Tutor</span><span className="sh-cta-short">Be a Tutor</span>
              </Link>
            )}
            <button type="button" className="sh-icon sh-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Open Navigation Menu">
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* Phones and tablets: the menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="sh-panel"
          >
            {/* Small phones: the city and the theme are here, not in the bar */}
            <div className="sh-panel-tools">
              <LocationSelector activeCity={city} />
              <ThemeToggle buttonClassName="sh-icon" />
            </div>
            <div className="sh-panel-list">
              {sectionLinks.map((link) => {
                const LinkMenu = menuFor(link, city)?.[1];
                if (LinkMenu) return <LinkMenu key={link.id} onPick={close} />;
                if (link.to) return <Link key={link.id} to={link.to} onClick={close} className="sh-row">{link.label}</Link>;
                if (link.id === "areas" && city !== "Mumbai") return <Link key={link.id} to={AREAS_PATH} onClick={close} className="sh-row">{link.mobileLabel}</Link>;
                return <a key={link.id} href={`${homePath}#${link.id}`} onClick={close} className="sh-row">{link.mobileLabel || link.label}</a>;
              })}
              <ResourcesMobileMenu faqHref={`${homePath}#faqs`} onPick={close} />
              {city !== "Mumbai" && <ContactMobileMenu onPick={close} />}
            </div>

            <div className="sh-panel-actions">
              {showBookDemo && <Link to="/parent-enquiry" onClick={bookDemo} className="sh-cta">Book a free demo <ArrowRight aria-hidden="true" /></Link>}
              <Link to={TUTOR_FORM} onClick={() => { close(); trackEvent("become_tutor"); }} className="sh-ghost sh-yellow"><GraduationCap aria-hidden="true" />Become a Tutor</Link>
            </div>
            <div className="sh-panel-contact">
              {contact.phones.map((item) => <a key={item.tel} href={`tel:${item.tel}`} onClick={() => trackEvent("call_click")}><Phone aria-hidden="true" />{item.label}</a>)}
              <a href={`mailto:${contact.email}`}><Mail aria-hidden="true" />{contact.email}</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    </div>
  );
}
