import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Seo from "../components/seo/Seo";
import SiteFooter from "../components/SiteFooter";
import { plainText } from "../components/seo/RichText";
import { faqSchema, organizationSchema, websiteSchema } from "../seo/site";
import { FOOTER_SERVICE_LINKS } from "../seo/routes";
import FrontDoor from "../components/home/FrontDoor";
import Gate from "../components/home/Gate";
import Tutors, { getInitials, getTutorImage, tutorSubject } from "../components/home/Tutors";
import { Letterboxes, NameBoard } from "../components/home/Lobby";
import Keys from "../components/home/Keys";
import City from "../components/home/City";
import Questions from "../components/home/Questions";
import { FAQS, subjectsFor } from "../seo/home";
import ThemeToggle from "../components/ThemeToggle";
import { API_BASE } from "../config";
import { trackEvent } from "../utils/analytics";
import {
  MapPin,
  CheckCircle2,
  ChevronDown,
  Phone,
  Menu,
  X,
  Check,
  Calendar,
  User,
  Home,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import BrandLogo from "../components/BrandLogo";
import { ResourcesDropdown, ResourcesMobileMenu } from "../components/resources/ResourcesMenu";
import { BoardsDropdown, BoardsMobileMenu } from "../components/boards/BoardsMenu";
import { AboutDropdown, AboutMobileMenu } from "../components/about/AboutMenu";
import { TutorDropdown, TutorMobileMenu } from "../components/tutors/TutorMenu";
import { ParentDropdown, ParentMobileMenu } from "../components/parents/ParentMenu";
import { ContactDropdown, ContactMobileMenu } from "../components/contact/ContactMenu";
import SlamBook from "../components/reviews/SlamBook";
import { REVIEWS } from "../data/reviews";
import "../styles/home.css";
import { AREAS_PATH } from "../seo/routes";

const MotionLink = motion(Link);

// The line under the menu item of the section being read
const NAV_UNDERLINE = (
  <motion.div
    layoutId="navUnderline"
    className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-blue-600 rounded-full"
    transition={{ type: "spring", stiffness: 380, damping: 30 }}
  />
);


const handleLocationRedirect = (city) => {
  localStorage.setItem("userLocation", city);
  const currentHost = window.location.hostname;

  if (city === "Mumbai") {
    if (currentHost.includes("localhost")) {
      window.location.href = "/mumbai";
    } else {
      window.location.href = "https://mumbai.saraswatitutorial.com/";
    }
  } else {
    if (currentHost.includes("localhost")) {
      window.location.href = "/";
    } else {
      window.location.href = "https://saraswatitutorial.com/";
    }
  }
};

function LocationSelector({ activeCity }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayLabel = activeCity === "Bangalore" ? "BLR" : activeCity === "Mumbai" ? "MUM" : activeCity;

  return (
    <div ref={dropdownRef} className="relative inline-block z-30 select-none">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 py-1.5 px-2.5 text-xs font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition duration-300 cursor-pointer shadow-sm hover:border-slate-300 dark:hover:border-slate-600"
      >
        <span className="inline-flex animate-pulse"><MapPin className="h-3.5 w-3.5 text-blue-600" /></span>
        <span>{displayLabel}</span>
        <ChevronDown className={`h-3 w-3 text-slate-500 dark:text-slate-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-36 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700 shadow-xl py-1.5 text-slate-700 dark:text-slate-200 animate-slideFade">
          {[
            { id: "Bangalore", label: "Bangalore / BLR" },
            { id: "Mumbai", label: "Mumbai" }
          ].map((city) => {
            const isSelected = activeCity === city.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  if (activeCity !== city.id) {
                    handleLocationRedirect(city.id);
                  }
                }}
                className={`flex items-center justify-between w-full text-left px-3.5 py-2 text-xs font-bold transition duration-150 cursor-pointer ${
                  isSelected 
                    ? "text-blue-600 bg-blue-50/50" 
                    : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>{city.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 text-blue-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Modal({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ y: 28, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-6 py-5 backdrop-blur">
              <h3 className="text-xl font-black text-slate-950 dark:text-slate-100">{title}</h3>

              <button
                onClick={onClose}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 text-slate-800 dark:text-slate-200">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function ProfileStat({ title, label }) {
  return (
    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/60 p-4">
      <div className="font-black text-slate-950 dark:text-slate-100">{title}</div>
      <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tutors, setTutors] = useState([]);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [bookingTutor, setBookingTutor] = useState(null);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // The tutor the visitor is looking for: shared by the front door and the plans
  const [want, setWant] = useState({ klass: "10", subject: "Maths", area: "Koramangala", board: "CBSE", mode: "home", picked: false });
  const change = (next) => setWant((now) => {
    const wanted = { ...now, ...next, picked: true };
    const subjects = subjectsFor(wanted.klass);
    return subjects.includes(wanted.subject) ? wanted : { ...wanted, subject: subjects[0] };
  });
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    // The active section is the one crossing a line 160px below the top of the window.
    // An observer reports this without reading positions on scroll, which made scrolling stutter.
    const sections = ["home", "tutors", "subjects", "boards", "plans", "areas", "faqs"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const crossing = entries.find((entry) => entry.isIntersecting);
        if (crossing) setActiveSection(crossing.target.id);
      },
      { rootMargin: `-160px 0px ${161 - window.innerHeight}px 0px` }
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const [bookingForm, setBookingForm] = useState({
    learnerName: "",
    phone: "",
    preferredDate: "",
    preferredSlot: "",
    message: "",
  });

  const loadTutors = (tries = 2) => {
    setLoading(true);
    setFailed(false);
    fetch(`${API_BASE}/tutors`)
      .then((res) => {
        if (!res.ok) throw new Error(`tutors: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setTutors(Array.isArray(data) ? data.filter((tutor) => tutor.status === "approved") : []);
        setLoading(false);
      })
      .catch(() => {
        if (tries > 1) return void setTimeout(() => loadTutors(tries - 1), 3000);
        setLoading(false);
        setFailed(true);
      });
  };
  useEffect(() => loadTutors(), []);

  // Sections rise into view as the visitor scrolls (not the first one, and not when motion is off).
  // The page is built without this, so everything is there for search engines and without JavaScript.
  useEffect(() => {
    const main = document.querySelector("main.hm");
    if (!main || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sections = [...main.children].filter((el) => el.tagName === "SECTION").slice(1);
    sections.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("hm-shown"); });
    main.classList.add("hm-rise");
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("hm-shown"); observer.unobserve(entry.target); }
    }), { rootMargin: "0px 0px -10% 0px" });
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Links from other pages (e.g. the navbar on the enquiry form) land on /#plans etc.
  // The browser's own jump runs before the page has rendered, so scroll here. Things above
  // can still change size after that (the tutor list arriving, a late font), so follow the
  // section for a few seconds, and stop as soon as the visitor scrolls.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const target = id && document.getElementById(id);
    if (!target) return undefined;
    target.scrollIntoView();
    let y = window.scrollY;
    const watch = new ResizeObserver(() => {
      if (window.scrollY !== y) return stop();
      target.scrollIntoView();
      y = window.scrollY;
    });
    const timer = setTimeout(stop, 8000);
    function stop() {
      watch.disconnect();
      clearTimeout(timer);
    }
    watch.observe(document.querySelector("main") || document.body);
    return stop;
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  async function submitBooking() {
    if (!bookingTutor) return;

    if (!bookingForm.learnerName.trim() || !bookingForm.phone.trim()) {
      setToast("Please enter learner name and phone number.");
      return;
    }

    const payload = {
      tutorId: bookingTutor._id,
      tutorName: bookingTutor.name,
      ...bookingForm,
    };

    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setToast(`Demo requested with ${bookingTutor.name}`);
        setBookingTutor(null);
        setBookingForm({
          learnerName: "",
          phone: "",
          preferredDate: "",
          preferredSlot: "",
          message: "",
        });
      } else {
        setToast("Booking failed");
      }
    } catch {
      setToast("Booking failed");
    }
  }


  // Structured data for the home page: who we are and what we teach, the site, and the FAQs above
  const homeSchema = [
    organizationSchema({ catalog: FOOTER_SERVICE_LINKS.map((link) => ({ name: link.label, path: link.path })) }),
    websiteSchema(),
    faqSchema(FAQS.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))),
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#eff6ff,transparent_50%),radial-gradient(ellipse_at_bottom,#f5f3ff,transparent_50%),linear-gradient(to_bottom,#f8fafc,#f1f5f9)] dark:bg-none dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 selection:bg-blue-600 selection:text-white">
      <Seo
        title="Best Home Tuition in Bangalore | Saraswati Tutorials"
        description="Experienced home tutors in Bangalore for Classes 1–12 and degree courses across CBSE, ICSE, IGCSE, IB and State Board. One-to-one, at home or online."
        path="/"
        schema={homeSchema}
      />

      <header className="sticky top-0 z-50 w-full py-3 px-4 sm:px-6 lg:px-8 xl:px-4 bg-transparent">
        <div className="mx-auto flex max-w-7xl xl:max-w-[1560px] items-center justify-between gap-3 px-2.5 min-[22.5rem]:px-4 min-[90rem]:px-6 py-2.5 xl:py-3.5 bg-white/95 dark:bg-slate-900/95 border border-slate-200/50 dark:border-slate-800/80 rounded-[1.75rem] shadow-[0_8px_30px_rgba(0,0,0,0.05)] dark:shadow-none">
          <div className="flex items-center gap-2 min-[92.5rem]:gap-3 shrink-0">
            <Link to="/" className="flex items-center gap-2 min-[92.5rem]:gap-3 group shrink-0">
              <motion.div
                whileHover={{ scale: 1.08, rotate: [0, -3, 3, 0] }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                className="h-[72px] w-[72px] sm:h-[60px] sm:w-[60px] shrink-0 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-700 shadow-sm flex items-center justify-center cursor-pointer"
              >
                <BrandLogo alt="Saraswati Tutorials logo" className="h-full w-full sm:h-[48px] sm:w-[48px] rounded-xl object-contain" />
              </motion.div>
              <div className="hidden sm:block shrink-0 leading-tight">
                <motion.div 
                  whileHover={{ x: 2 }}
                  className="text-lg xl:text-base min-[90rem]:text-lg min-[102.5rem]:text-xl font-black tracking-tight text-slate-900 dark:text-white transition-all duration-300 group-hover:text-blue-600"
                >
                  Saraswati Tutorials
                </motion.div>
                <div className="text-[10px] xl:text-[11px] font-black uppercase tracking-widest text-blue-600">
                  “Beyond Tuition”
                </div>
              </div>
            </Link>

            <div className="hidden sm:block xl:hidden 2xl:block h-8 w-px bg-slate-200 mx-2 xl:mx-3 shrink-0" />

            <div className="shrink-0">
              <LocationSelector activeCity="Bangalore" />
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-2 min-[90rem]:gap-2.5 2xl:gap-3 text-[12.5px] min-[90rem]:text-[13px] min-[102.5rem]:text-[14px] font-bold text-slate-600 xl:flex shrink-0">
            {[
              { href: "#home", label: "Home", id: "home" },
              { href: "#tutors", label: "Tutors", id: "tutors" },
              { href: "#why-choose", label: "Why Us", id: "why-choose" },
              { href: "#plans", label: "Plans", id: "plans" },
              { href: "#subjects", label: "Subjects", id: "subjects" },
              { href: "#boards", label: "Boards", id: "boards" },
              { href: "#areas", label: "Areas", id: "areas" },
              { to: "/testimonials", label: "Testimonials", id: "testimonials" },
            ].map((link) => {
              const isActive = activeSection === link.id;
              if (link.id === "boards") return <BoardsDropdown key={link.id} active={isActive} underline={NAV_UNDERLINE} />;
              if (link.id === "tutors") return <TutorDropdown key={link.id} active={isActive} underline={NAV_UNDERLINE} />;
              // About Us holds the Why Us section, as Why Choose Us
              if (link.id === "why-choose") return <AboutDropdown key={link.id} active={isActive} underline={NAV_UNDERLINE} />;
              if (link.to) return <Link key={link.id} to={link.to} className="relative py-1.5 transition duration-300 whitespace-nowrap shrink-0 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white">{link.label}</Link>;
              // Parents holds the Plans section, as Plans & Fees
              if (link.id === "plans") return <ParentDropdown key={link.id} active={isActive} underline={NAV_UNDERLINE} />;
              // Areas has a page of its own, with the 3D model of the city
              const NavLink = link.id === "areas" ? Link : "a";
              return (
                <NavLink
                  key={link.id}
                  {...(link.id === "areas" ? { to: AREAS_PATH } : { href: link.href })}
                  className={`relative py-1.5 transition duration-300 whitespace-nowrap shrink-0 ${
                    isActive ? "text-blue-600 font-extrabold" : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                  }`}
                >
                  {link.label}
                  {isActive && NAV_UNDERLINE}
                </NavLink>
              );
            })}
            <ResourcesDropdown
              faqHref="#faqs"
              active={activeSection === "faqs"}
              underline={NAV_UNDERLINE}
            />
            <ContactDropdown />
          </nav>

          <div className="hidden items-center gap-2 2xl:gap-3 xl:flex shrink-0">
            <MotionLink
              to="/parent-enquiry"
              onClick={() => trackEvent("book_demo")}
              whileHover={{ scale: 1.05, translateY: -2, boxShadow: "0 10px 20px rgba(37,99,235,0.25)" }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              className="whitespace-nowrap flex items-center gap-1.5 xl:gap-2 rounded-xl xl:rounded-[14px] bg-blue-600 px-3 xl:px-2.5 min-[85rem]:px-3 min-[102.5rem]:px-4 py-2 xl:py-2.5 text-[11px] xl:text-xs font-black text-white shadow-md transition-all duration-300 hover:bg-blue-700 shrink-0"
            >
              <Calendar className="hidden min-[102.5rem]:block h-4 w-4 text-white" />
              Book Demo
            </MotionLink>
            <MotionLink
              to="/tutor-verification"
              onClick={() => trackEvent("become_tutor")}
              whileHover={{ scale: 1.05, translateY: -2, boxShadow: "0 8px 16px rgba(15,23,42,0.06)" }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              className="whitespace-nowrap flex items-center gap-1.5 xl:gap-2 rounded-xl xl:rounded-[14px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 xl:px-2.5 min-[85rem]:px-3 min-[102.5rem]:px-4 py-2 xl:py-2.5 text-[11px] xl:text-xs font-black text-slate-800 dark:text-slate-100 shadow-sm transition-all duration-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-600 shrink-0"
            >
              <User className="hidden min-[102.5rem]:block h-4 w-4 text-slate-500 dark:text-slate-400" />
              Become a Tutor
            </MotionLink>
            <ThemeToggle />
          </div>

          <div className="flex items-center gap-2 xl:hidden">
            <ThemeToggle />
            <motion.button
              onClick={() => setMenuOpen(!menuOpen)}
              whileTap={{ scale: 0.95, backgroundColor: "rgba(15, 23, 42, 0.1)" }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-800 dark:text-slate-100 cursor-pointer"
              aria-label="Open Navigation Menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </motion.button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-white/20 dark:border-slate-800 bg-white/80 dark:bg-slate-900/90 backdrop-blur-lg px-6 py-4 xl:hidden shadow-xl max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain"
            >
              <div className="flex flex-col gap-4 text-base font-bold text-slate-800 dark:text-slate-100">
                <div className="flex items-center justify-between py-2 border-b border-white/20">
                  <span className="text-xs font-black uppercase text-slate-400">Select City:</span>
                  <LocationSelector activeCity="Bangalore" />
                </div>
                <a href="#home" onClick={() => setMenuOpen(false)} className="py-2">Home</a>
                <TutorMobileMenu onPick={() => setMenuOpen(false)} />
                <AboutMobileMenu onPick={() => setMenuOpen(false)} />
                <ParentMobileMenu onPick={() => setMenuOpen(false)} />
                <a href="#subjects" onClick={() => setMenuOpen(false)} className="py-2">Subjects</a>
                <BoardsMobileMenu onPick={() => setMenuOpen(false)} />
                <Link to={AREAS_PATH} onClick={() => setMenuOpen(false)} className="py-2">Areas We Serve</Link>
                <Link to="/testimonials" onClick={() => setMenuOpen(false)} className="py-2">Testimonials</Link>
                
                <ResourcesMobileMenu faqHref="#faqs" onPick={() => setMenuOpen(false)} />
                <ContactMobileMenu onPick={() => setMenuOpen(false)} />

                <MotionLink
                  to="/parent-enquiry"
                  onClick={() => { setMenuOpen(false); trackEvent("book_demo"); }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="rounded-xl border border-transparent bg-blue-600 py-3 text-center text-white font-black transition-all duration-300 shadow-md"
                >
                  Book Demo
                </MotionLink>
                <MotionLink
                  to="/tutor-verification"
                  onClick={() => { setMenuOpen(false); trackEvent("become_tutor"); }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-3 text-center text-slate-800 dark:text-slate-100 font-black transition-all duration-300 shadow-sm"
                >
                  Become a Tutor
                </MotionLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="hm">
      <FrontDoor want={want} change={change} />

      <Tutors
        tutors={tutors}
        loading={loading}
        failed={failed}
        onRetry={() => loadTutors()}
        want={want}
        onViewProfile={setSelectedTutor}
        onBook={setBookingTutor}
      />
      <Gate />

      <Letterboxes />
      <NameBoard />
      <Keys want={want} change={change} />
      <City />

      {/* Reviews from parents and students */}
      <SlamBook reviews={REVIEWS} />

      <Questions />
      </main>

      {/* Footer (shared with the other pages, with links to the tuition and area pages) */}
      <SiteFooter />

      {/* Floating WhatsApp Chat. The bob runs in CSS on the wrapper: animating it
          from JavaScript every frame made the page lag */}
      <div className="fixed bottom-6 left-6 z-50 animate-float-bob">
      <motion.a
        href="https://wa.me/918904457689"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("whatsapp_click")}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95, backgroundColor: "rgba(37, 211, 102, 0.2)", borderColor: "rgba(37, 211, 102, 0.5)" }}
        transition={{ duration: 0.3 }}
        className="group flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-[#25D366] shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-colors hover:bg-[#128C7E]"
        aria-label="Contact WhatsApp"
      >
        <svg
          className="h-8 w-8"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill="white"
            d="M12.004 2C6.48 2 2 6.48 2 12c0 2.17.69 4.19 1.86 5.86L2 22l4.27-1.13C7.9 21.58 9.9 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z"
          />
          <path
            className="fill-[#25D366] transition-colors duration-200 group-hover:fill-[#128C7E]"
            d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
          />
        </svg>
      </motion.a>
      </div>

      {/* Tutor Profile Details Modal */}
      <Modal
        open={!!selectedTutor}
        onClose={() => setSelectedTutor(null)}
        title="Tutor Profile"
      >
        {selectedTutor ? (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              {selectedTutor.photo ? (
                <img
                  src={getTutorImage(selectedTutor.photo)}
                  alt={selectedTutor.name}
                  loading="lazy"
                  className="h-20 w-20 rounded-3xl object-cover"
                />
              ) : (
                <Avatar className="h-20 w-20 rounded-3xl">
                  <AvatarFallback className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 dark:bg-slate-800 text-lg font-black text-slate-800 dark:text-slate-100">
                    {getInitials(selectedTutor.name)}
                  </AvatarFallback>
                </Avatar>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-2xl font-black text-slate-950 dark:text-white">
                    {selectedTutor.name}
                  </h4>

                  {selectedTutor.verified ? (
                    <Badge className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                      Verified
                    </Badge>
                  ) : null}
                </div>

                <p className="mt-1 text-sm font-semibold text-slate-600">
                  {tutorSubject(selectedTutor)} •{" "}
                  {selectedTutor.location ||
                    selectedTutor.locations?.[0] ||
                    "Bangalore"}
                </p>
              </div>
            </div>

            <p className="text-sm leading-7 text-slate-600">
              {selectedTutor.about ||
                "Experienced tutor available for personalized learning support."}
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              <ProfileStat
                title={selectedTutor.qualification || "Qualified tutor"}
                label="Qualification"
              />
              <ProfileStat
                title={selectedTutor.experience || "Experienced"}
                label="Experience"
              />
              <ProfileStat
                title={selectedTutor.mode || "Online / Home"}
                label="Teaching mode"
              />
            </div>

            <Button
              className="rounded-2xl bg-slate-950 px-5 py-3 font-black text-white"
              onClick={() => {
                setBookingTutor(selectedTutor);
                setSelectedTutor(null);
              }}
              aria-label={`Book demo with ${selectedTutor?.name || "tutor"}`}
            >
              Book demo
            </Button>
          </div>
        ) : null}
      </Modal>

      {/* Booking Form Modal */}
      <Modal
        open={!!bookingTutor}
        onClose={() => setBookingTutor(null)}
        title="Book Demo Class"
      >
        {bookingTutor ? (
          <div className="space-y-5">
            <div className="rounded-3xl bg-slate-50 dark:bg-slate-800/60 p-4">
              <p className="font-black text-slate-950 dark:text-white">{bookingTutor.name}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {tutorSubject(bookingTutor) || "Subject expert"}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Input
                className="h-12 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                placeholder="Learner name"
                value={bookingForm.learnerName}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    learnerName: e.target.value,
                  })
                }
              />

              <Input
                className="h-12 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                placeholder="Phone number"
                value={bookingForm.phone}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    phone: e.target.value,
                  })
                }
              />

              <Input
                type="date"
                className="h-12 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                value={bookingForm.preferredDate}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    preferredDate: e.target.value,
                  })
                }
              />

              <Input
                className="h-12 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                placeholder="Preferred slot"
                value={bookingForm.preferredSlot}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    preferredSlot: e.target.value,
                  })
                }
              />
            </div>

            <textarea
              className="min-h-[110px] w-full rounded-2xl border border-slate-200 dark:border-slate-700 px-4 py-3 text-sm outline-none focus:border-slate-950 dark:focus:border-slate-400 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              placeholder="Message or learning requirement"
              value={bookingForm.message}
              onChange={(e) =>
                setBookingForm({
                  ...bookingForm,
                  message: e.target.value,
                })
              }
            />

            <div className="flex items-center justify-between rounded-3xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Demo request will be shared instantly.
              </div>
              <span>Secure flow</span>
            </div>

            <div className="flex gap-3">
              <Button
                className="rounded-2xl bg-slate-950 px-5 py-3 font-black text-white"
                onClick={submitBooking}
                aria-label="Confirm tutor booking"
              >
                Confirm booking
              </Button>

              <Button
                className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3 font-black text-slate-800 dark:text-slate-100"
                onClick={() => setBookingTutor(null)}
                aria-label="Cancel booking"
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-5 right-5 z-50 rounded-2xl bg-slate-950 px-5 py-4 text-sm font-bold text-white shadow-2xl"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>

    </div>
  );
}
