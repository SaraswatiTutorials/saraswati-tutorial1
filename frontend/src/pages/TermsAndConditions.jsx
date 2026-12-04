import React, { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import {
  ShieldCheck, CheckCircle, Loader2, Users, Home, Clock, RefreshCw, LayoutDashboard,
  BadgeCheck, Info, IndianRupee, CalendarX2, ArrowRight, X as XIcon,
  HelpCircle, CheckSquare, MessageCircle, FileText, Sparkles, Lock, Check, Calendar,
  CreditCard, AlertCircle, ChevronDown,
} from "lucide-react";
import { API_BASE } from "../config";
import { TNC_CONFIG, computeFees, formatINR } from "../data/tncConfig";
import BrandLogo from "../components/BrandLogo";
import { ParentDashboardPopup } from "./ParentDashboardPreview";

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** The parent's own monthly tuition from URL param ?fee= or session storage, or null. */
function getOwnMonthlyTuition() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlFee = parseInt(params.get("fee"), 10);
    if (!isNaN(urlFee) && urlFee > 0) return urlFee;
    const storedFee = parseInt(sessionStorage.getItem("parentMonthlyFee") || "", 10);
    if (!isNaN(storedFee) && storedFee > 0) return storedFee;
  } catch { /* ignore */ }
  return null;
}

async function recordAction(action, snapshot = {}) {
  try {
    await fetch(`${API_BASE}/tnc/record`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        source: "terms-conditions",
        pageVersion: TNC_CONFIG.termsVersion,
        ...snapshot,
      }),
    });
  } catch (err) {
    console.error("[TNC] record error:", err);
  }
}

function openClarificationWhatsApp() {
  const text = encodeURIComponent("I need some clarification regarding your Terms & Conditions. Please contact me.");
  window.open(`${TNC_CONFIG.whatsappBusinessUrl}?text=${text}`, "_blank", "noopener,noreferrer");
}

function openAcceptanceWhatsApp() {
  const text = encodeURIComponent("I agree with your Terms & Conditions, please schedule a demo.");
  // Extract phone number from the business URL (wa.me/XXXXXXXXXX) and build with pre-filled text
  const phoneMatch = TNC_CONFIG.whatsappBusinessUrl.match(/wa\.me\/(\d+)/);
  const phone = phoneMatch ? phoneMatch[1] : "918904457689";
  window.open(`https://wa.me/${phone}?text=${text}`, "_blank", "noopener,noreferrer");
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVICES DATA
// ─────────────────────────────────────────────────────────────────────────────
const SERVICES = [
  {
    icon: ShieldCheck,
    color: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40",
    title: "Verified Tutors",
    body: "Every tutor is verified with ID, education, and background checks.",
  },
  {
    icon: Users,
    color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40",
    title: "Tutor Matching",
    body: "We find a tutor based on your location, class, syllabus, subject, and preferred timing.",
  },
  {
    icon: Home,
    color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40",
    title: "Home Tuition",
    body: "Your tutor comes directly to your home for the classes.",
  },
  {
    icon: RefreshCw,
    color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40",
    title: "72-Hour Replacement",
    body: "If there is a genuine issue with the tutor, we arrange a replacement within 72 hours.",
  },
  {
    icon: BadgeCheck,
    color: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40",
    title: "Missed Class Support",
    body: "If a class is missed with 24 hours\u2019 notice, we help arrange a replacement class.",
  },
  {
    icon: LayoutDashboard,
    color: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40",
    title: "Parents Portal",
    body: "Complete digital tracking of class dates, topics covered, and attendance logs.",
  },
];

const FEE_BREAKDOWN = [
  { label: "Tutor Sourcing", pct: 20, desc: "Matching from 3200+ verified tutor database." },
  { label: "Tutor Verification", pct: 20, desc: "Govt ID & academic credentials validation." },
  { label: "Tutor Allocation", pct: 20, desc: "Arranging direct physical doorstep setup." },
  { label: "Parents Dashboard", pct: 20, desc: "Digital attendance tracking portal." },
  { label: "Backup & Replacement", pct: 20, desc: "Guaranteed replacement support within 72h max." },
];

const SECTIONS = [
  { id: "sec-services", label: "Services", short: "1. Services" },
  { id: "sec-fees", label: "Pricing & Payment", short: "2. Pricing & Payment" },
  { id: "sec-policies", label: "Replacement", short: "3. Replacement" },
  { id: "sec-terms", label: "Hiring Policy", short: "4. Hiring Policy" },
  { id: "sec-sign", label: "Sign & Accept", short: "5. Sign & Accept" },
];
const SECTION_IDS = SECTIONS.map((s) => s.id);

/** The section nearest the top of the screen, for the contents list. */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const seen = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = ids.find((id) => seen.get(id));
        if (first) setActive(first);
      },
      { rootMargin: "-90px 0px -55% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

// ─────────────────────────────────────────────────────────────────────────────
// SMALL BUILDING BLOCKS
// ─────────────────────────────────────────────────────────────────────────────
/**
 * A numbered section. With `collapsible` its heading is a dropdown button and
 * the body shows only while `open`.
 */
function Section({ id, num, icon: Icon, title, tone, children, sectionRef, highlight, collapsible, open = true, onToggle }) {
  const heading = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Section {num}</p>
        <h2 className="text-lg font-bold leading-tight text-slate-900 sm:text-xl dark:text-white">{title}</h2>
      </div>
    </>
  );
  return (
    <section
      id={id}
      ref={sectionRef}
      className={`scroll-mt-24 rounded-3xl border bg-white p-5 shadow-sm sm:p-7 dark:bg-slate-900 ${
        highlight
          ? "border-indigo-200 ring-4 ring-indigo-50 dark:border-indigo-800 dark:ring-indigo-950/40"
          : "border-slate-200/80 dark:border-slate-800"
      }`}
    >
      {collapsible ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${id}-body`}
          className={`flex w-full cursor-pointer items-center gap-3 text-left ${open ? "mb-5" : ""}`}
        >
          {heading}
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {open ? "Hide" : "Read"}
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
      ) : (
        <div className="mb-5 flex items-center gap-3">{heading}</div>
      )}
      {open && <div id={`${id}-body`} className="space-y-5">{children}</div>}
    </section>
  );
}

/** A small dropdown inside a section, for detail most parents can skip. */
function Dropdown({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 bg-slate-50 px-4 py-3 text-left text-sm font-bold text-slate-900 transition hover:bg-slate-100 dark:bg-slate-950/60 dark:text-white dark:hover:bg-slate-800"
      >
        {title}
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-slate-200 dark:border-slate-800">{children}</div>}
    </div>
  );
}

function KeyFact({ icon: Icon, label, value, note }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-1 text-lg font-bold leading-tight text-white">{value}</p>
      {note && <p className="mt-0.5 text-[11px] text-slate-300">{note}</p>}
    </div>
  );
}

function Callout({ tone = "slate", icon: Icon, children }) {
  const tones = {
    amber: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200",
    orange: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200",
    slate: "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300",
  };
  return (
    <div className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-semibold leading-snug ${tones[tone]}`}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PAYMENT TIMELINE — the most important UX element
// ─────────────────────────────────────────────────────────────────────────────
function PaymentStep({ step, tone, icon: Icon, period, name, amount, suffix, points, callout }) {
  const t = {
    blue: {
      ring: "border-blue-200 dark:border-blue-900/70",
      dot: "bg-blue-600 text-white",
      head: "text-blue-700 dark:text-blue-300",
      amount: "text-blue-700 dark:text-blue-300",
    },
    emerald: {
      ring: "border-emerald-200 dark:border-emerald-900/70",
      dot: "bg-emerald-600 text-white",
      head: "text-emerald-700 dark:text-emerald-300",
      amount: "text-emerald-700 dark:text-emerald-300",
    },
  }[tone];
  return (
    <div className={`relative flex-1 rounded-2xl border bg-white p-4 sm:p-5 dark:bg-slate-950/60 ${t.ring}`}>
      <div className="flex items-center gap-2.5">
        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${t.dot}`}>{step}</span>
        <span className={`text-xs font-bold uppercase tracking-wider ${t.head}`}>{period}</span>
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <Icon className="h-4 w-4 shrink-0 text-slate-400" />
        {name}
      </div>
      <p className={`mt-1 text-3xl font-extrabold tracking-tight ${t.amount}`}>
        {amount}
        {suffix && <span className="ml-0.5 text-sm font-semibold opacity-80">{suffix}</span>}
      </p>
      <ul className="mt-3 space-y-1.5">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-[13px] text-slate-600 dark:text-slate-300">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            {point}
          </li>
        ))}
      </ul>
      <div className="mt-4">{callout}</div>
    </div>
  );
}

function PaymentTimeline({ fees }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Your payment schedule at a glance</h3>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row">
        <PaymentStep
          step="1"
          tone="blue"
          icon={CreditCard}
          period="First Month"
          name="Parents Onboarding Fee"
          amount={formatINR(fees.admissionFee)}
          points={["Payable after tutor confirmation", "Payable before the first class", "One-time payment only"]}
          callout={<Callout tone="amber" icon={AlertCircle}>Onboarding Fee Only</Callout>}
        />

        <div className="flex items-center justify-center" aria-hidden="true">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" />
          </span>
        </div>

        <PaymentStep
          step="2"
          tone="emerald"
          icon={IndianRupee}
          period="Second Month Onwards"
          name="Monthly Tuition Fee"
          amount={formatINR(fees.tuition)}
          suffix="/month"
          points={["Tuition begins from the second month", "First monthly payment is due in the second month", "Billed monthly thereafter"]}
          callout={<Callout tone="orange" icon={Clock}>Your First Tuition Payment is Due from Month 2</Callout>}
        />
      </div>

      <Callout tone="slate" icon={Info}>
        <strong className="text-slate-900 dark:text-white">In summary:</strong>{" "}
        Parents Onboarding Fee ({formatINR(fees.admissionFee)}) is payable after tutor confirmation and before the first class.{" "}
        Monthly tuition starts from the beginning of the second month.{" "}
        Your first monthly tuition payment ({formatINR(fees.tuition)}) is due from the second month.
      </Callout>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function TermsConditions() {
  const [ownTuition] = useState(() => getOwnMonthlyTuition());
  const monthlyTuition = ownTuition ?? TNC_CONFIG.exampleMonthlyTuition;
  const fees = computeFees(monthlyTuition);
  const [fullName, setFullName] = useState("");
  const [showDashboard, setShowDashboard] = useState(false);
  // Fees and Sign & Accept stay open; the rest are dropdowns a parent can open.
  const [openSections, setOpenSections] = useState(() => new Set(["sec-fees", "sec-sign"]));
  const toggleSection = (id) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const [flow, setFlow] = useState("idle"); // "idle" | "preview" | "submitting" | "accepted" | "declined"
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const acceptRef = useRef(null);
  const active = useActiveSection(SECTION_IDS);

  const handleAcceptClick = () => setFlow("preview");

  const handleDeclineClick = () => {
    recordAction("dismissed", { name: fullName });
    setFlow("declined");
  };

  const handleConfirm = async () => {
    setFlow("submitting");
    await recordAction("accepted", {
      name: fullName,
      feeSnapshot: {
        tuition: fees.tuition,
        onboardingFee: fees.admissionFee,
        backupComponent: fees.backupComponent,
      },
    });
    setFlow("accepted");
    setTimeout(() => {
      openAcceptanceWhatsApp();
    }, 1500);
  };

  const handleBack = () => setFlow("idle");

  const scrollToSection = (id) => {
    // Jumping to a closed section opens it first
    setOpenSections((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const canAccept = fullName.trim() && agreedToTerms && flow !== "submitting";

  return (
    <>
      <Helmet>
        <title>Parent Service and Onboarding Fee | Saraswati Tutorials</title>
        <meta name="description" content="Saraswati Tutorials parent service and onboarding fee — what you get, what you pay and when, and the terms to accept." />
      </Helmet>

      {showDashboard && (
        <ParentDashboardPopup
          names={{ parentName: fullName.trim(), studentName: "" }}
          onClose={() => setShowDashboard(false)}
        />
      )}

      {/* Preview modal */}
      {(flow === "preview" || flow === "submitting") && (
        <PreviewModal
          fees={fees}
          fullName={fullName}
          onConfirm={handleConfirm}
          onBack={handleBack}
          submitting={flow === "submitting"}
        />
      )}

      {/* Accepted state overlay */}
      {flow === "accepted" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="animate-fadeIn space-y-4 px-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-xl shadow-emerald-500/30">
              <Check className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white">Terms Accepted!</h2>
            <p className="text-sm font-medium text-slate-300">Opening WhatsApp to schedule your demo…</p>
          </div>
        </div>
      )}

      <div className="min-h-screen bg-slate-50 pb-24 text-slate-800 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
        {/* Sticky header */}
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <BrandLogo alt="Saraswati Tutorials" className="h-9 w-auto shrink-0 object-contain sm:h-10" />
              <div className="hidden h-6 w-px bg-slate-200 sm:block dark:bg-slate-700" />
              <div className="hidden sm:block">
                <p className="text-sm font-bold leading-tight text-slate-900 dark:text-white">Saraswati Tutorials</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Bangalore & Mumbai</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 sm:inline-flex dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Document
              </span>
              <button
                type="button"
                onClick={() => scrollToSection("sec-sign")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Sign & Accept
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile: jump to a section */}
          <nav aria-label="Sections" className="border-t border-slate-100 lg:hidden dark:border-slate-800">
            <div className="scrollbar-none mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 py-2">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSection(s.id)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active === s.id
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {s.short}
                </button>
              ))}
            </div>
          </nav>
        </header>

        <div className="mx-auto max-w-6xl px-4 pt-6">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-indigo-100">
                <FileText className="h-3.5 w-3.5" />
                Terms Version {TNC_CONFIG.termsVersion} · Effective April 2026
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">Parent Service and Onboarding Fee</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                What you get, what you pay and when. Open any section below to read the full terms before signing.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                <KeyFact icon={Sparkles} label="1st Demo Session" value="₹0" note={`${TNC_CONFIG.demoDurationHours} Hour, 100% free`} />
                <KeyFact icon={CreditCard} label="Parents Onboarding Fee" value={formatINR(fees.admissionFee)} note="One-time payment only" />
                <KeyFact icon={RefreshCw} label="Tutor Replacement" value={`${TNC_CONFIG.replacementTimelineHours} hours`} note="Maximum" />
                <KeyFact icon={CalendarX2} label="Notice Period" value={`${TNC_CONFIG.noticePeriodDays} days`} note="Advance notice" />
              </div>

              {/* The same sample dashboard the Elite plan card opens on the enquiry form */}
              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-300/20 text-amber-200">
                    <LayoutDashboard className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">Your Parents Dashboard</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">See attendance, topics covered and class dates the way you will see them. Sample data.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDashboard(true)}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-300/10 px-4 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-300/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  View Dashboard
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            {/* Desktop: contents */}
            <aside className="hidden lg:block">
              <nav aria-label="Sections" className="sticky top-24 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="px-2 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">On this page</p>
                <ol className="space-y-0.5">
                  {SECTIONS.map((s, i) => {
                    const on = active === s.id;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => scrollToSection(s.id)}
                          aria-current={on ? "true" : undefined}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left text-sm transition ${
                            on
                              ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                              : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              on ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {i + 1}
                          </span>
                          {s.label}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <button
                  type="button"
                  onClick={openClarificationWhatsApp}
                  className="mt-3 flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:text-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  Questions? WhatsApp us
                </button>
              </nav>
            </aside>

            <main className="min-w-0 space-y-6">
              {/* SECTION 1: SERVICES & DEMO POLICY */}
              <Section
                id="sec-services"
                num={1}
                icon={ShieldCheck}
                tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300"
                title="What You Get & Free Demo"
                collapsible
                open={openSections.has("sec-services")}
                onToggle={() => toggleSection("sec-services")}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {SERVICES.map((s) => {
                    const Icon = s.icon;
                    return (
                      <div key={s.title} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                        <span className={`inline-flex rounded-xl p-2 ${s.color}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{s.title}</p>
                        <p className="mt-1 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</p>
                        {s.icon === LayoutDashboard && (
                          <button
                            type="button"
                            onClick={() => setShowDashboard(true)}
                            className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
                          >
                            View sample dashboard
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-base font-extrabold text-white shadow-sm">₹0</span>
                    <div>
                      <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">1st Demo Session</p>
                      <p className="mt-0.5 text-[13px] text-emerald-700 dark:text-emerald-300">100% FREE (1 Hour duration) with zero upfront risk.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-sm font-extrabold text-white shadow-sm">₹{TNC_CONFIG.additionalDemoFeeRs}</span>
                    <div>
                      <p className="text-sm font-bold text-blue-900 dark:text-blue-200">2nd Demo Session Onwards</p>
                      <p className="mt-0.5 text-[13px] text-blue-700 dark:text-blue-300">₹{TNC_CONFIG.additionalDemoFeeRs} per class, where applicable.</p>
                    </div>
                  </div>
                </div>
              </Section>

              {/* SECTION 2: FEE STRUCTURE & PAYMENT TIMELINE */}
              <Section
                id="sec-fees"
                num={2}
                icon={IndianRupee}
                tone="bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300"
                title="Pricing & Payment"
              >
                {/* The pricing written as one short example */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                    {ownTuition ? "Your fee" : "Example"}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {ownTuition ? "Your" : "If your"} monthly tuition is <strong>{formatINR(fees.tuition)}</strong>,
                    the one-time Parents Onboarding Fee is {TNC_CONFIG.admissionFeePercent}% of it ={" "}
                    <strong>{formatINR(fees.admissionFee)}</strong>, paid once before the first class.
                    From the second month you pay only the tuition, <strong>{formatINR(fees.tuition)}</strong> a month.
                  </p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    The 1st demo is free. Classes 1 to 5 have the same tuition fee.
                  </p>
                </div>

                {/* How the onboarding fee is worked out */}
                <div className="grid grid-cols-1 items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-emerald-50/60 p-5 text-center sm:grid-cols-[1fr_auto_1fr] sm:text-left dark:border-indigo-900/50 dark:from-indigo-950/30 dark:to-emerald-950/20">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Monthly Tuition Quote</p>
                    <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{formatINR(fees.tuition)}</p>
                  </div>
                  <p className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300">
                    × {TNC_CONFIG.admissionFeePercent}% Onboarding Rate =
                  </p>
                  <div className="sm:text-right">
                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Parents Onboarding Fee</p>
                    <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{formatINR(fees.admissionFee)}</p>
                  </div>
                </div>

                <PaymentTimeline fees={fees} />

                {/* Itemised breakdown */}
                <Dropdown title={`What the ${formatINR(fees.admissionFee)} Parents Onboarding Fee covers`}>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {FEE_BREAKDOWN.map((item) => {
                      const amount = Math.round((fees.admissionFee * item.pct) / 100);
                      return (
                        <li key={item.label} className="flex items-center gap-3 bg-white px-4 py-3 dark:bg-slate-950/40">
                          <span className="w-11 shrink-0 rounded-lg bg-indigo-50 py-1 text-center text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {item.pct}%
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-slate-900 dark:text-white">{formatINR(amount)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </Dropdown>
              </Section>

              {/* SECTION 3: TUTOR REPLACEMENT & CLASS COMPENSATION */}
              <Section
                id="sec-policies"
                num={3}
                icon={RefreshCw}
                tone="bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-300"
                title="Tutor Replacement & Class Compensation"
                collapsible
                open={openSections.has("sec-policies")}
                onToggle={() => toggleSection("sec-policies")}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-amber-100 p-1.5 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"><RefreshCw className="h-4 w-4" /></span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">72-Hour Max Replacement</p>
                    </div>
                    <p className="mt-3 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                      If any genuine academic concern arises, Saraswati Tutorials commits to assigning a qualified replacement tutor within <strong>{TNC_CONFIG.replacementTimelineHours} hours</strong>.
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      If we fail to provide a replacement, the {TNC_CONFIG.backupReplacementPercent}% backup component ({formatINR(fees.backupComponent)}) is fully refundable.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-emerald-100 p-1.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"><BadgeCheck className="h-4 w-4" /></span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">Class Compensation</p>
                    </div>
                    <p className="mt-3 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                      Missed classes are eligible for full makeup/compensation sessions provided parents inform the institute at least <strong>{TNC_CONFIG.classCompensationNoticeHours} hours</strong> in advance.
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Tutor reservation after demo requires confirmation within {TNC_CONFIG.tutorReservationHours} hours.
                    </p>
                  </div>
                </div>
              </Section>

              {/* SECTION 4: HIRING POLICY & NOTICE PERIOD */}
              <Section
                id="sec-terms"
                num={4}
                icon={Lock}
                tone="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                title="Bypass Policy and Notice Period"
                collapsible
                open={openSections.has("sec-terms")}
                onToggle={() => toggleSection("sec-terms")}
              >
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full text-left text-sm">
                    <thead className="hidden bg-slate-50 text-xs font-semibold text-slate-500 sm:table-header-group dark:bg-slate-950/60 dark:text-slate-400">
                      <tr>
                        <th scope="col" className="w-[34%] px-5 py-3">Policy</th>
                        <th scope="col" className="px-5 py-3">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {[
                        {
                          icon: Lock,
                          policy: "No Direct Off-Platform Hiring",
                          text: "Parents are strictly prohibited from hiring or paying assigned home tutors directly outside Saraswati Tutorials without written confirmation.",
                        },
                        {
                          icon: IndianRupee,
                          policy: "Bypass Penalty Rate",
                          value: `Equivalent to ${TNC_CONFIG.bypassPenaltyMonths} Months' Tuition Fee`,
                          amount: formatINR(fees.bypassPenalty),
                        },
                        {
                          icon: CalendarX2,
                          policy: "Notice Period",
                          value: `${TNC_CONFIG.noticePeriodDays} Days' Advance Notice Required`,
                          text: "15 days advance notice required for replacement and termination of service.",
                        },
                        {
                          icon: Calendar,
                          policy: "Service Validity",
                          value: TNC_CONFIG.academicYearValidity,
                          text: "Onboarding agreement remains active throughout the ongoing academic session, until the student promotes to next grade.",
                        },
                      ].map((row) => {
                        const Icon = row.icon;
                        return (
                          <tr key={row.policy} className="block sm:table-row">
                            <th scope="row" className="block px-5 pb-1 pt-4 align-top font-semibold text-slate-900 sm:table-cell sm:py-4 dark:text-white">
                              <span className="flex items-center gap-2">
                                <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                                {row.policy}
                              </span>
                            </th>
                            <td className="block px-5 pb-4 pt-0 align-top sm:table-cell sm:py-4">
                              {row.value && (
                                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                  <p className="font-semibold text-slate-900 dark:text-white">{row.value}</p>
                                  {row.amount && <p className="text-lg font-bold text-slate-900 dark:text-white">{row.amount}</p>}
                                </div>
                              )}
                              {row.text && (
                                <p className={`text-[13px] leading-relaxed text-slate-600 dark:text-slate-400 ${row.value ? "mt-1" : ""}`}>{row.text}</p>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Section>

              {/* SECTION 5: SIGN & ACCEPT */}
              <Section
                id="sec-sign"
                num={5}
                icon={CheckSquare}
                tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300"
                title="Sign & Accept"
                sectionRef={acceptRef}
                highlight
              >
                <p className="-mt-2 text-sm text-slate-500 dark:text-slate-400">Enter your name to digitally sign and confirm your acceptance.</p>

                <div className="space-y-1.5">
                  <label htmlFor="tnc-full-name" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Full Name <span className="font-medium text-indigo-600 dark:text-indigo-400">(name as per documentation)</span>{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="tnc-full-name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Enter your name exactly as on your ID (e.g. Ramesh Sharma)"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 transition placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-indigo-900/40"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Please enter your name exactly as it appears on your official ID or student documents.
                  </p>
                </div>

                <label
                  htmlFor="tnc-agree"
                  className={`flex cursor-pointer select-none items-start gap-3 rounded-2xl border p-4 transition ${
                    agreedToTerms
                      ? "border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30"
                      : "border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950/50"
                  }`}
                >
                  <input
                    id="tnc-agree"
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-indigo-200 ${
                      agreedToTerms ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                    }`}
                  >
                    {agreedToTerms && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    I, <strong className="text-slate-900 underline decoration-indigo-300 underline-offset-2 dark:text-white">{fullName.trim() || "___________"}</strong>, have read and agree to all the Terms &amp; Conditions outlined above for <strong>Saraswati Tutorials</strong> home tutoring services.
                  </span>
                </label>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    id="tnc-accept-btn"
                    type="button"
                    onClick={handleAcceptClick}
                    disabled={!canAccept}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition ${
                      canAccept
                        ? "cursor-pointer bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.99]"
                        : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                    }`}
                  >
                    {flow === "submitting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                    Accept Terms & Conditions
                  </button>
                  <button
                    id="tnc-decline-btn"
                    type="button"
                    onClick={handleDeclineClick}
                    disabled={flow === "submitting"}
                    className="cursor-pointer rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                  >
                    Decline
                  </button>
                </div>
                {!canAccept && flow !== "submitting" && (
                  <p className="-mt-2 text-xs text-slate-400">
                    {!fullName.trim() ? "Enter your full name and tick the box above to continue." : "Tick the box above to continue."}
                  </p>
                )}

                <div className="border-t border-slate-100 pt-4 text-center dark:border-slate-800">
                  <button
                    type="button"
                    onClick={openClarificationWhatsApp}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
                  >
                    <HelpCircle className="h-4 w-4" />
                    Need clarification before signing? Contact us on WhatsApp
                  </button>
                </div>
              </Section>

              <footer className="pt-2 text-center text-xs text-slate-400 dark:text-slate-500">
                © {new Date().getFullYear()} Saraswati Tutorials. Effective Date: April 2026 | Terms Version: {TNC_CONFIG.termsVersion}
              </footer>
            </main>
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PREVIEW MODAL — shown after clicking Accept
// ─────────────────────────────────────────────────────────────────────────────
function PreviewModal({ fees, fullName, onConfirm, onBack, submitting }) {
  const cfg = TNC_CONFIG;
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape" && !submitting) onBack(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onBack, submitting]);

  return (
    <div className="animate-fadeIn fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tnc-preview-title"
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex shrink-0 items-start justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">Final Onboarding Review</p>
            <h3 id="tnc-preview-title" className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">Confirm Your Acceptance</h3>
          </div>
          <button
            type="button"
            onClick={onBack}
            aria-label="Close"
            className="cursor-pointer rounded-xl p-1.5 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <XIcon className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-3 text-sm">
          <Row label="Name as per documentation" value={fullName} accent />
          <Row label="Monthly Tuition Fee" value={formatINR(fees.tuition)} />
          <Row label="Parents Onboarding Fee" value={`${cfg.admissionFeePercent}% — ${formatINR(fees.admissionFee)}`} accent />
          <Row label="Demo Sessions" value={`1st Demo FREE (₹0), 2nd Demo onwards ₹${cfg.additionalDemoFeeRs} per class, where applicable`} />
          <Row label="Tutor Replacement" value={`Within ${cfg.replacementTimelineHours} hours`} />
          <Row label="Class Compensation" value={`With ${cfg.classCompensationNoticeHours}h advance notice`} />
          <Row label="Payment Schedule" value="Month 1: Onboarding Fee Only · Month 2: Tuition Fee" />
          <Row label="Bypass Penalty" value={`${cfg.bypassPenaltyMonths} Months' Tuition`} warn />
          <Row label="Notice Period" value={`${cfg.noticePeriodDays} Days`} />

          <div className="my-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-800 dark:bg-emerald-950/30">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Message on Confirm:
            </p>
            <p className="text-sm italic text-emerald-800 dark:text-emerald-300">
              "I agree with your Terms & Conditions, please schedule a demo."
            </p>
          </div>
        </div>

        <div className="flex shrink-0 gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Go Back
          </button>
          <button
            id="tnc-confirm-btn"
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
            Confirm & Accept
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, accent, warn }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2.5 last:border-0 dark:border-slate-800/60">
      <span className="shrink-0 text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`text-right font-semibold ${warn ? "text-rose-600 dark:text-rose-400" : accent ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-white"}`}>
        {value}
      </span>
    </div>
  );
}
