import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Check, 
  Sparkles, 
  Star, 
  Award, 
  Clock, 
  BookOpen, 
  ChevronDown, 
  X, 
  ShieldCheck, 
  Info,
  User,
  Phone,
  Mail,
  MapPin,
  GraduationCap,
  Calendar,
  Eye,
  LayoutDashboard,
  Settings,
  Grid,
  ArrowLeft,
  ArrowRight,
  Laptop,
  Home,
  Video,
  Smile,
  Compass,
  TrendingUp,
  MessageSquare
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import { PLANS, getDefaultOption, sortOptionsForDisplay } from "../data/plansConfig";
import { isParentPhone } from "../utils/parentPhone";
import {
  calculateListPrice,
  calculatePlanPrice,
  calculateQuote,
  getAvailableOptions,
  getEffectiveHourlyRate,
  getGradeGroup,
  getStruckListPrice,
  isPlanAvailable,
  toEnquiryFields,
} from "../pricing/feeEngine";
import { FEE_CONFIG } from "../pricing/feeConfig";
import FeeBreakdown from "../components/FeeBreakdown";
import RequestTicket from "../components/parents/RequestTicket";
import "@fontsource-variable/fraunces/standard.css";
import "@fontsource-variable/fraunces/standard-italic.css";
import { LocationField } from "../components/LocationPicker";
import FormErrors, { sendErrorText, showFirstError } from "../components/ui/FormErrors";
import { API_BASE } from "../config";
import { trackEvent } from "../utils/analytics";
import { metaEnquiryStep, metaLead } from "../utils/metaPixel";
import DemoParentDashboard from "./DemoParentDashboard";
import { ParentDashboardPopup } from "./ParentDashboardPreview";
import { lockPageScroll } from "../utils/lockPageScroll";
import FeedbackWidget from "../components/FeedbackWidget";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Seo from "../components/seo/Seo";
import { FORM_PAGES } from "../seo/forms";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 25 }
  }
};

const wardVariants = {
  hidden: { opacity: 0, height: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    height: "auto",
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 25 }
  },
  exit: {
    opacity: 0,
    height: 0,
    scale: 0.95,
    transition: { duration: 0.25, ease: "easeInOut" }
  }
};



const initialWard = {
  studentName: "",
  classGrade: "",
  curriculum: "",
  subjectsNeeded: [],
  specialNeeds: "",
};

const initialForm = {
  parentName: "",
  phone: "",
  // Ticked by default: WhatsApp messages go to the phone number. Unticked, the parent
  // types the WhatsApp number, which is sent as `whatsapp`.
  whatsappSameAsPhone: true,
  whatsapp: "",
  email: "",
  address: "",
  area: "",
  pincode: "",
  city: "",
  placeLabel: "",
  houseDetails: "",
  latitude: null,
  longitude: null,
  // "Any" (stored as "Flexible") is the recommended choice, so it starts selected
  preferredGender: "Flexible",
  preferredMode: "",
  // Classes always have a fixed time; the parent picks the start time on step 3
  classTimingType: "Fixed Timing",
  classTimingSlot: "",
  preferredDays: [],
  preferredTime: "",
  startTime: "",
  endTime: "",
  classDuration: "",
  planType: "",
  daysPerWeek: null,
  hoursPerDay: null,
  monthlyFees: null,
  siblingDiscount: 0,
  siblingConcessionPercent: 0,
  totalBaseFee: null,
  studentFees: [],
  discount: null,
  finalPrice: null,
  costPerClass: null,
  wards: [{ ...initialWard }],
  pricingConsent: false,
};

const dayOptions = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// Classes 1–5 are listed one by one but cost the same: the fee engine puts
// all five in one price group ("Grades 1–5").
const classOptions = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "Degree Courses",
];

// Maps retired class values ("PUC") from saved drafts or the homepage onto the
// current options. The old combined "1-5" becomes "" so the parent picks the
// exact class; anything else unknown becomes "" too.
const normalizeClassGrade = (value) => {
  const cg = String(value || "").trim();
  if (cg === "PUC") return "12";
  return classOptions.includes(cg) ? cg : "";
};

const getCurriculumOptions = (classGrade) => {
  if (!classGrade) return [];
  const cg = String(classGrade).trim();
  if (["1", "2", "3", "4", "5", "1-5", "6", "7", "8", "9", "10"].includes(cg)) {
    return ["CBSE", "ICSE", "IGCSE", "IB", "NIOS", "Others"];
  }
  if (["11", "12"].includes(cg)) {
    return ["CBSE", "ISC", "IB", "IGCSE", "State Board", "Other"];
  }
  if (cg === "Degree Courses") {
    return [
      "B.Com",
      "BBA",
      "BCA / MCA",
      "B.Sc",
      "B.A",
      "B.E / B.Tech",
      "Diploma",
      "Other"
    ];
  }
  return ["CBSE", "ICSE", "IGCSE", "IB", "NIOS", "ISC", "State Board", "Other"];
};

// Subject chips. `value` is what gets saved; it keeps the full names tutor profiles
// and earlier enquiries use (e.g. "Mathematics"), so tutor matching still lines up.
const subjectOptions = [
  { label: "Maths", value: "Mathematics" },
  { label: "Science", value: "Science" },
  { label: "Physics", value: "Physics" },
  { label: "Chemistry", value: "Chemistry" },
  { label: "Biology", value: "Biology" },
  { label: "Social", value: "Social Studies" },
  { label: "EVS", value: "EVS" },
  { label: "English", value: "English" },
  { label: "Hindi", value: "Hindi" },
  { label: "Tamil", value: "Tamil" },
  { label: "Kannada", value: "Kannada" },
  { label: "Marathi", value: "Marathi" },
  { label: "Telugu", value: "Telugu" },
  { label: "French", value: "French" },
  { label: "Sanskrit", value: "Sanskrit" },
  { label: "Computers", value: "Computer Science" },
  { label: "Accounts", value: "Accountancy" },
];

const preferredModeOptions = [
  "Online / One-to-One Tuition",
  "Home Tuition / In-Person",
];

const calculateDuration = (start, end) => {
  if (!start || !end) return "";
  const [startHours, startMinutes] = start.split(":").map(Number);
  const [endHours, endMinutes] = end.split(":").map(Number);
  const diffMinutes = (endHours * 60 + endMinutes) - (startHours * 60 + startMinutes);
  if (diffMinutes <= 0) return "";
  const hours = diffMinutes / 60;
  if (hours === 1) return "1 Hour";
  return `${hours.toFixed(1).replace(".0", "")} Hours`;
};

const formatTime12Hr = (timeString) => {
  if (!timeString) return "";
  const [hourStr, minuteStr] = timeString.split(":");
  let hour = parseInt(hourStr, 10);
  const minute = minuteStr;
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12;
  hour = hour ? hour : 12;
  return `${hour}:${minute} ${ampm}`;
};

const addHoursToTimeStr = (startTimeStr, hoursDuration) => {
  if (!startTimeStr) return "";
  const [hStr, mStr] = startTimeStr.split(":").map(Number);
  const totalMinutes = Math.round((hStr || 17) * 60 + (mStr || 0) + (hoursDuration || 1.5) * 60);
  const newH = Math.floor(totalMinutes / 60) % 24;
  const newM = totalMinutes % 60;
  return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
};

// Start times offered for a fixed class time, grouped by part of the day.
// Each one is shown as a full range worked out from the plan's hours per class.
const TIMING_GROUPS = [
  { label: "Morning", starts: ["07:00", "08:00", "09:00", "10:00", "11:00"] },
  { label: "Afternoon", starts: ["12:00", "13:00", "14:00", "15:00"] },
  { label: "Evening", starts: ["16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30"] },
];
const PRESET_START_TIMES = TIMING_GROUPS.flatMap((group) => group.starts);

// Form fields for a fixed class time starting at `start` ("17:00") and lasting `hours`
const getFixedTimingFields = (start, hours) => {
  const h = Number(hours) || 1.5;
  const end = addHoursToTimeStr(start, h);
  return {
    startTime: start,
    endTime: end,
    classTimingSlot: `${formatTime12Hr(start)} – ${formatTime12Hr(end)}`,
    classDuration: `${h} Hour${h !== 1 ? "s" : ""}`,
  };
};

// "17:00", 1.5 → "5:00 – 6:30 PM" (AM/PM written once when both times share it)
const formatSlotLabel = (start, hours) => {
  const s = formatTime12Hr(start);
  const e = formatTime12Hr(addHoursToTimeStr(start, Number(hours) || 1.5));
  return s.slice(-2) === e.slice(-2) ? `${s.slice(0, -3)} – ${e}` : `${s} – ${e}`;
};

// Error for the step 3 class timing choice, or "" when it is complete
const getTimingError = (form) => {
  if (!form.startTime) return "Please pick a class start time.";
  if (!calculateDuration(form.startTime, form.endTime)) {
    return "The class must end before midnight. Please pick an earlier start time.";
  }
  return "";
};

// Schedules offered to every student on the enquiry (unavailable and
// price-pending combinations are left out).
const getFilteredPricingOptions = (plan, wards = [], mode) => {
  if (!plan) return [];
  return getAvailableOptions(plan.id, wards, mode);
};

const safePlanPrice = (...args) => {
  try {
    return calculatePlanPrice(...args);
  } catch {
    return null;
  }
};

const getDynamicCalculation = (planId, option, classGrade = "6", curriculum = "CBSE", mode = "Home Tuition / In-Person") => {
  if (!option) return null;

  const cg = classGrade || "6";
  const curr = curriculum || "CBSE";
  const finalPrice = safePlanPrice(planId, cg, curr, option.days, option.hours, mode);
  if (finalPrice === null) return null;

  if (planId === 'foundation') {
    const originalPrice = calculateListPrice(cg, curr, option.days, option.hours, mode); // base board price
    return {
      originalPrice,
      finalPrice,
      discount: originalPrice - finalPrice,
      discountPercent: 18 // 18% OFF
    };
  }

  if (planId === 'advance') {
    return { finalPrice };
  }

  if (planId === 'elite') {
    const totalClasses = option.days * 4;
    return {
      finalPrice,
      totalClasses,
      costPerClass: Math.round(finalPrice / totalClasses)
    };
  }

  return null;
};

const buildQuote = (form, planType, option) =>
  calculateQuote({
    planType,
    daysPerWeek: option.days,
    hoursPerDay: option.hours,
    preferredMode: form.preferredMode,
    wards: form.wards,
  });

// Foundation "18% applied" savings: board list price total (after the same
// sibling concession) minus the Foundation total. Single-fee pricing only.
const getFoundationSavings = (quote) => {
  if (!quote?.ok || quote.planType !== 'foundation' || quote.rules.subjectPricingEnabled) return null;
  const listTotal = quote.students.reduce(
    (sum, s) => sum + (calculateListPrice(s.classGrade, s.curriculum, quote.daysPerWeek, quote.hoursPerDay, quote.preferredMode) ?? s.planPrice),
    0
  );
  const listAfterSibling = listTotal - Math.round(listTotal * (quote.siblingConcessionPercent / 100));
  return listAfterSibling - quote.monthlyPayable;
};

const formatFee = (value) =>
  value === null || value === undefined ? "—" : `₹${Number(value).toLocaleString('en-IN')}`;

// Hourly rate shown to parents: the average implied by the quoted monthly price,
// so it always follows the selected tuition mode. "≈" marks a rounded average.
const formatHourlyRate = (monthlyPrice, days, hours) => {
  const rate = getEffectiveHourlyRate(monthlyPrice, days, hours);
  if (rate === null) return "—";
  const exact = monthlyPrice === rate * Number(days) * Number(hours) * 4;
  return `${exact ? "" : "≈ "}${formatFee(rate)}/hour`;
};

const subjectPricingOn = (planId) =>
  FEE_CONFIG.subjectPricing.enabled && FEE_CONFIG.subjectPricing.appliesToPlans.includes(planId);

const EMPTY_FEE_FIELDS = {
  monthlyFees: null,
  siblingDiscount: 0,
  siblingConcessionPercent: 0,
  totalBaseFee: null,
  studentFees: [],
  discount: null,
  finalPrice: null,
  costPerClass: null,
};

// Fee values kept on the form. Only the existing keys are used, so the draft
// autosave payload and the submitted enquiry keep the same structure.
const getFeeFields = (quote) =>
  quote?.ok ? { ...toEnquiryFields(quote), discount: getFoundationSavings(quote) } : EMPTY_FEE_FIELDS;

const SimpleBenefitIcon = ({ title, planTheme }) => {
  const t = String(title || "").trim().toLowerCase();
  
  // Choose theme values based on planTheme
  let glowColor = "#64748B";       // Silver default
  let glassStart = "#F8FAFC";
  let glassMid = "#CBD5E1";
  let glassEnd = "#475569";
  let themeLight = "#E2E8F0";
  
  if (planTheme === "gold") {
    // Rich warm molten liquid gold theme colors
    glowColor = "#F59E0B";
    glassStart = "#FFF9DB";
    glassMid = "#F59E0B";
    glassEnd = "#B45309";
    themeLight = "#FBBF24";
  } else if (planTheme === "black") {
    // Elite uses high-end premium blue glass glow to contrast with dark theme card
    glowColor = "#3B82F6";
    glassStart = "#EFF6FF";
    glassMid = "#3B82F6";
    glassEnd = "#1D4ED8";
    themeLight = "#60A5FA";
  }
  
  // Decide which inner path markup to render
  let innerPaths = null;

  if (t.includes("experience")) {
    // GraduationCap
    innerPaths = (
      <>
        <path d="M40 24 L60 33 L40 42 L20 33 Z" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M29 38 V47 C29 47 33 52 40 52 C47 52 51 47 51 47 V38" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <line x1="60" y1="33" x2="60" y2="45" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
      </>
    );
  } else if (t.includes("verified") && !t.includes("allocation")) {
    // ShieldCheck
    innerPaths = (
      <>
        <path d="M40 22 C40 22 52 26 52 32 V44 C52 50 44 56 40 58 C36 56 28 50 28 44 V32 C28 26 40 22 40 22 Z" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M34 38 L38 42 L46 34" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    );
  } else if (t.includes("homework")) {
    // BookOpen
    innerPaths = (
      <>
        <path d="M40 52 V26 C40 26 34 22 26 22 H24 V48 C24 48 30 48 38 52 Z" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M40 52 V26 C40 26 46 22 54 22 H56 V48 C56 48 50 48 42 52 Z" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    );
  } else if (t.includes("beginner-friendly")) {
    // Smile
    innerPaths = (
      <>
        <circle cx="40" cy="40" r="16" stroke="white" strokeWidth="3.5" fill="none" />
        <circle cx="34" cy="36" r="2.5" fill="white" />
        <circle cx="46" cy="36" r="2.5" fill="white" />
        <path d="M32 44 Q40 50 48 44" stroke="white" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </>
    );
  } else if (t.includes("strategy") || t.includes("deadline")) {
    // Compass
    innerPaths = (
      <>
        <circle cx="40" cy="40" r="16" stroke="white" strokeWidth="3.5" fill="none" />
        <path d="M40 28 L45 39 L40 43 L35 39 Z" fill="white" />
        <circle cx="40" cy="40" r="1.5" fill="#111827" />
      </>
    );
  } else if (t.includes("internal test") || t.includes("bi-weekly test") || t.includes("assignment")) {
    // FileText
    innerPaths = (
      <>
        <rect x="28" y="24" width="24" height="32" rx="3" stroke="white" strokeWidth="3.5" fill="none" />
        <line x1="34" y1="32" x2="46" y2="32" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="34" y1="40" x2="46" y2="40" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="34" y1="48" x2="40" y2="48" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
      </>
    );
  } else if (t.includes("guidance") || t.includes("practice")) {
    // TrendingUp
    innerPaths = (
      <>
        <path d="M26 46 L34 38 L40 44 L54 28" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M46 28 H54 V36" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    );
  } else if (t.includes("allocation") || t.includes("km")) {
    // Premium Location Pin with pulse ring
    innerPaths = (
      <>
        {/* Outer pulse ring */}
        <circle cx="40" cy="33" r="14" stroke="white" strokeWidth="1.2" strokeOpacity="0.35" fill="none" strokeDasharray="3 3" />
        {/* Pin body */}
        <path d="M40 57 C40 57 27 44 27 34 C27 26.82 32.82 21 40 21 C47.18 21 53 26.82 53 34 C53 44 40 57 40 57 Z" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="white" fillOpacity="0.15" />
        {/* Inner filled dot */}
        <circle cx="40" cy="34" r="5.5" fill="white" />
        {/* Inner ring around dot */}
        <circle cx="40" cy="34" r="9" stroke="white" strokeWidth="1.5" fill="none" strokeOpacity="0.5" />
      </>
    );
  } else if (t.includes("replacement")) {
    // Premium circular sync — center(40,40) r=21, each arc 150°, 30° gap
    // Arc 1: 165°(20,45) → clockwise over TOP → 315°(55,25) [arrowhead V tangent-aligned]
    // Arc 2: 345°(60,35) → clockwise under BOTTOM → 135°(25,55) [arrowhead V tangent-aligned]
    innerPaths = (
      <>
        {/* Arc 1: over the top */}
        <path d="M 20 45 A 21 21 0 0 1 55 25" stroke="white" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        {/* V arrowhead at 315° (55,25): both arms go backward = upper-left; tip points lower-right ↘ */}
        <polyline points="47,24 55,25 54,17" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {/* Arc 2: under the bottom */}
        <path d="M 60 35 A 21 21 0 0 1 25 55" stroke="white" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        {/* V arrowhead at 135° (25,55): tangent direction 225° = upper-left */}
        <polyline points="33,56 25,55 26,63" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    );
  } else if (t.includes("result-oriented") || t.includes("learning")) {
    // Award
    innerPaths = (
      <>
        <circle cx="40" cy="32" r="9" stroke="white" strokeWidth="3.5" fill="none" />
        <path d="M35 41 L31 58 L40 52 L49 58 L45 41" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    );
  } else if (t.includes("doubt")) {
    // MessageSquare
    innerPaths = (
      <>
        <path d="M52 25 H28 C25.8 25 24 26.8 24 29 V43 C24 45.2 25.8 47 28 47 H44 L52 53 V29 C52 26.8 50.2 25 48 25 Z" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    );
  } else if (t.includes("attendance") || t.includes("compensation")) {
    // Calendar
    innerPaths = (
      <>
        <rect x="26" y="24" width="28" height="28" rx="3" stroke="white" strokeWidth="3.5" fill="none" />
        <line x1="26" y1="34" x2="54" y2="34" stroke="white" strokeWidth="3.5" />
        <line x1="33" y1="20" x2="33" y2="26" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="47" y1="20" x2="47" y2="26" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
      </>
    );
  }
  
  const cleanId = planTheme + t.replace(/[^a-z]/g, "");

  return (
    <svg viewBox="0 0 80 80" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        {/* Soft colorful glowing drop shadow */}
        <filter id={`glassShad-${cleanId}`} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor={glowColor} floodOpacity="0.45" />
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.22" />
        </filter>
        
        {/* Inner raised white icon emboss shadow */}
        <filter id={`iconShad-${cleanId}`} x="-35%" y="-35%" width="170%" height="170%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="2" floodColor="#000000" floodOpacity="0.5" />
        </filter>
        
        {/* Glass base radial gradient representing volumetric light reflection */}
        <radialGradient id={`glassBody-${cleanId}`} cx="30" cy="30" r="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={glassStart} stopOpacity="0.95" />
          <stop offset="60%" stopColor={glassMid} stopOpacity="0.75" />
          <stop offset="100%" stopColor={glassEnd} stopOpacity="0.35" />
        </radialGradient>
        
        {/* Glass border gradient representing refraction edges */}
        <linearGradient id={`glassBorder-${cleanId}`} x1="20" y1="10" x2="60" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="30%" stopColor={themeLight} stopOpacity="0.55" />
          <stop offset="70%" stopColor="#000000" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
        </linearGradient>
        
        {/* Dynamic diagonal glossy sheen */}
        <linearGradient id={`glossSheen-${cleanId}`} x1="16" y1="16" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="35.1%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      
      {/* Outer ambient border ring */}
      <circle cx="40" cy="40" r="33.5" stroke={themeLight} strokeWidth="1.2" strokeOpacity="0.25" fill="none" />
      
      {/* 3D Glassy base circle */}
      <circle cx="40" cy="40" r="32" fill={`url(#glassBody-${cleanId})`} filter={`url(#glassShad-${cleanId})`} />
      
      {/* Bevel reflection ring */}
      <circle cx="40" cy="40" r="31.8" stroke={`url(#glassBorder-${cleanId})`} strokeWidth="2" fill="none" />
      
      {/* Gel-button highlight overlay */}
      <path d="M11.6 34 C 18 18, 62 18, 68.4 34 A 32 32 0 0 0 11.6 34 Z" fill={`url(#glossSheen-${cleanId})`} />
      
      {/* Volumetric bottom shadow overlay */}
      <path d="M11.6 46 A 32 32 0 0 0 68.4 46 A 34 34 0 0 1 11.6 46 Z" fill="#000000" opacity="0.32" />
      
      {/* Raised white 3D Embossed Icon */}
      <g filter={`url(#iconShad-${cleanId})`}>
        {innerPaths}
      </g>
    </svg>
  );
};

const getBenefitIcon = (title, planTheme) => {
  return <SimpleBenefitIcon title={title} planTheme={planTheme} />;
};

// Colours for the plan cards on the enquiry form. These stay the same in light and dark mode.
const PLAN_CARD_LOOKS = {
  silver: {
    icon: BookOpen,
    card: "bg-gradient-to-br from-white via-slate-50 to-slate-200 border-slate-200 text-slate-900 shadow-[0_12px_30px_-14px_rgba(51,65,85,0.45)] hover:shadow-[0_22px_44px_-16px_rgba(51,65,85,0.55)]",
    glow: "bg-sky-300/30",
    iconTile: "bg-slate-800 text-white",
    badge: "bg-slate-800/10 text-slate-700",
    check: "bg-slate-800 text-white",
    divider: "border-slate-300/80",
    label: "text-slate-600",
    price: "text-slate-900",
    cta: "bg-slate-800 text-white group-hover:bg-slate-950",
  },
  gold: {
    icon: TrendingUp,
    card: "md:-translate-y-2 bg-gradient-to-br from-[#FFE88A] via-[#FBBF24] to-[#F59E0B] border-amber-300 ring-2 ring-amber-300/70 text-slate-950 shadow-[0_18px_40px_-14px_rgba(217,119,6,0.7)] hover:shadow-[0_26px_50px_-14px_rgba(217,119,6,0.8)]",
    glow: "bg-white/50",
    iconTile: "bg-slate-950 text-amber-300",
    badge: "bg-slate-950 text-amber-300",
    check: "bg-slate-950 text-amber-300",
    divider: "border-slate-950/20",
    label: "text-slate-800",
    price: "text-slate-950",
    cta: "bg-slate-950 text-white group-hover:bg-slate-800",
  },
  black: {
    icon: Award,
    card: "bg-gradient-to-br from-[#16204A] via-[#0B1229] to-black border-amber-300/40 text-white shadow-[0_18px_40px_-14px_rgba(11,18,41,0.8)] hover:shadow-[0_26px_50px_-14px_rgba(11,18,41,0.95)]",
    glow: "bg-indigo-500/30",
    iconTile: "bg-gradient-to-br from-amber-200 to-amber-400 text-slate-950",
    badge: "bg-amber-300/15 text-amber-200",
    check: "bg-gradient-to-br from-amber-200 to-amber-400 text-slate-950",
    divider: "border-white/15",
    label: "text-slate-300",
    price: "text-amber-200",
    cta: "bg-gradient-to-r from-amber-200 to-amber-400 text-slate-950 group-hover:from-amber-100 group-hover:to-amber-300",
  },
};

const DRAFT_KEY = "parentEnquiryDraft";

// Same look as the tutor forms: Fraunces for the large headings
const DISPLAY_FONT = { fontFamily: "'Fraunces Variable', Georgia, serif" };
const FORM_STEPS = [
  { number: 1, title: "Parent", subtitle: "Contact details" },
  { number: 2, title: "Student", subtitle: "Class & subjects" },
  { number: 3, title: "Classes & plan", subtitle: "Mode, time & fee" },
];

// Every student in Class 6 or below: the Advance plan comes first. Otherwise Elite does.
const YOUNG_GROUPS = ["Grades 1–5", "Grade 6"];
const plansInOrder = (wards) =>
  wards.length > 0 && wards.every((ward) => YOUNG_GROUPS.includes(getGradeGroup(ward.classGrade)))
    ? [...PLANS].sort((a, b) => (b.id === "advance") - (a.id === "advance"))
    : PLANS;

// Server drafts are keyed by the parent's phone (required on step 1) once it has 10+ digits,
// so a half-typed number or email never creates a stray draft
function draftKeyFor(form) {
  const phone = String(form?.phone || "").trim();
  return phone.replace(/\D/g, "").length >= 10 ? phone : "";
}

export default function ParentEnquiryForm() {
  const navigate = useNavigate();

  const host = window.location.hostname;
  let selectedCity = localStorage.getItem("userLocation") || "Bangalore";
  if (host.startsWith("mumbai.")) {
    selectedCity = "Mumbai";
  }

  const [step, setStep] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      return saved?.step || 1;
    } catch {
      return 1;
    }
  });

  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (saved?.form) {
        // Drafts saved before the timing had to be chosen carry pre-filled
        // defaults (marked by classTimingMode); drop them so the parent picks one.
        const { classTimingMode, ...savedForm } = saved.form;
        // Flexible timing is no longer offered, so a draft that chose it starts with no time picked.
        const timingReset = classTimingMode || savedForm.classTimingType !== "Fixed Timing"
          ? { classTimingType: "Fixed Timing", classTimingSlot: "", startTime: "", endTime: "", classDuration: "" }
          : {};
        const wards = Array.isArray(savedForm.wards)
          ? savedForm.wards.map((w) => withTutorTraitLimits({ ...w, classGrade: normalizeClassGrade(w?.classGrade) }))
          : savedForm.wards;
        return {
          ...initialForm,
          ...savedForm,
          ...(wards ? { wards } : {}),
          ...timingReset,
        };
      }
    } catch {}
    return initialForm;
  });

  const [submitting, setSubmitting] = useState(false);
  // Set while submitting and after: stops auto-saves re-creating the draft the server just cleared
  const submittingRef = useRef(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [errorList, setErrorList] = useState([]); // the same errors as sentences, for the box above the button
  const [geoInfo, setGeoInfo] = useState({});
  const [viewingPlanId, setViewingPlanId] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const [showDemoPreview, setShowDemoPreview] = useState(false);
  const [showDashboardPopup, setShowDashboardPopup] = useState(false);
  const [showCustomTime, setShowCustomTime] = useState(false);

  // Auto-save form draft whenever step or form state changes
  useEffect(() => {
    try {
      const draft = { step, form };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [step, form]);

  // Auto-save when tab or window is hidden / closed
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        try {
          const draft = { step, form };
          localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        } catch {}
        // keepalive lets the request finish even if the page is closing
        saveDraft(step, form, { keepalive: true });
      }
    };
    // pagehide covers closing the tab on iPhone, where visibilitychange is not always sent
    const handlePageHide = () => saveDraft(step, form, { keepalive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [step, form]);

  // Auto-save to the backend a moment after the parent stops typing, once the phone is complete,
  // so a parent who leaves part-way through a step (before Continue) still appears in Incomplete Drafts
  useEffect(() => {
    if (!draftKeyFor(form)) return;
    const timer = setTimeout(() => saveDraft(step, form), 2000);
    return () => clearTimeout(timer);
  }, [step, form]);

  useEffect(() => {
    setShowAllFeatures(false);
  }, [viewingPlanId]);

  // The page behind the plan details popup stays still while it's open
  useEffect(() => {
    if (!viewingPlanId) return undefined;
    return lockPageScroll();
  }, [viewingPlanId]);

  const handleOpenPlanModal = (plan) => {
    setViewingPlanId(plan.id);
    const allowedOptions = getFilteredPricingOptions(plan, form.wards, form.preferredMode);
    if (form.planType === plan.id) {
      const matched = allowedOptions.find(
        (opt) => opt.days === form.daysPerWeek && opt.hours === form.hoursPerDay
      );
      setSelectedOption(matched || getDefaultOption(plan, allowedOptions));
    } else {
      setSelectedOption(getDefaultOption(plan, allowedOptions));
    }
  };

  const handleChoosePlan = (plan) => {
    if (!selectedOption) return;
    const quote = buildQuote(form, plan.id, selectedOption);
    if (!quote.ok) {
      setMessage(`${quote.errors[0].message} Please choose another option.`);
      return;
    }

    setForm((prev) => ({
      ...prev,
      planType: plan.id,
      daysPerWeek: selectedOption.days,
      hoursPerDay: selectedOption.hours,
      ...getFeeFields(quote),
      preferredDays: [],
      // A fixed time already picked keeps its start; the end follows the new plan's hours
      ...(prev.classTimingType === "Fixed Timing" && prev.startTime
        ? getFixedTimingFields(prev.startTime, selectedOption.hours)
        : {}),
    }));
    setErrors((prev) => ({
      ...prev,
      planType: "",
      preferredDays: "",
      classTiming: "",
    }));
    setViewingPlanId(null);
    setSelectedOption(null);
    trackEvent("choose_plan", plan.id);
  };

  const handleChangePlan = () => {
    setForm((prev) => ({
      ...prev,
      planType: "",
      daysPerWeek: null,
      hoursPerDay: null,
      monthlyFees: null,
      discount: null,
      finalPrice: null,
      costPerClass: null,
      preferredDays: [],
      pricingConsent: false,
    }));
    setErrors((prev) => ({
      ...prev,
      preferredDays: "",
      pricingConsent: "",
    }));
  };

  // Live fee quote for the selected plan. Calculated on the fly and never stored
  // as a separate object; only the existing fee fields are kept on the form.
  const feeQuote = useMemo(() => {
    if (!form.planType || !form.daysPerWeek || !form.hoursPerDay) return null;
    return buildQuote(form, form.planType, { days: form.daysPerWeek, hours: form.hoursPerDay });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.wards, form.planType, form.daysPerWeek, form.hoursPerDay, form.preferredMode]);

  useEffect(() => {
    if (feeQuote) {
      setForm(prev => ({ ...prev, ...getFeeFields(feeQuote) }));
    } else {
      // No complete plan/schedule selection: never keep an earlier selection's totals
      setForm(prev => (prev.monthlyFees === null && prev.finalPrice === null ? prev : { ...prev, ...EMPTY_FEE_FIELDS }));
    }
  }, [feeQuote]);

  useEffect(() => {
    const prefilledPlan = localStorage.getItem("prefilledPlan");
    const prefilledClass = localStorage.getItem("prefilledClass");
    const prefilledBoard = localStorage.getItem("prefilledBoard");
    
    if (prefilledPlan || prefilledClass || prefilledBoard) {
      setForm(prev => {
        const updatedWards = [...prev.wards];
        if (updatedWards[0]) {
          // Clean up "Grade " prefix if it comes from the homepage selector
          let cgValue = prefilledClass || "";
          if (cgValue.startsWith("Grade ")) {
            cgValue = cgValue.replace("Grade ", "");
          }
          if (cgValue === "Degree") cgValue = "Degree Courses";
          cgValue = normalizeClassGrade(cgValue);
          
          updatedWards[0] = {
            ...updatedWards[0],
            classGrade: cgValue || updatedWards[0].classGrade,
            curriculum: prefilledBoard || updatedWards[0].curriculum,
          };
        }
        
        let newForm = {
          ...prev,
          wards: updatedWards,
        };

        // Only carry the homepage plan over when it is offered for this class.
        const planData = prefilledPlan && PLANS.find(p => p.id === prefilledPlan);
        const selectedOpt = planData && getDefaultOption(planData, getFilteredPricingOptions(planData, updatedWards, prev.preferredMode));
        if (selectedOpt) {
          newForm = {
            ...newForm,
            planType: prefilledPlan,
            daysPerWeek: selectedOpt.days,
            hoursPerDay: selectedOpt.hours,
            ...getFeeFields(buildQuote(newForm, prefilledPlan, selectedOpt)),
          };
        }
        return newForm;
      });
      
      localStorage.removeItem("prefilledPlan");
      localStorage.removeItem("prefilledClass");
      localStorage.removeItem("prefilledBoard");
    }
  }, []);

  useEffect(() => {
    // Fetch Location details silently in the background
    fetch("https://ipapi.co/json/")
      .then((res) => res.json())
      .then((data) => {
        setGeoInfo({
          city: data.city,
          region: data.region,
          postal: data.postal,
          country: data.country_name,
          ip: data.ip,
          org: data.org
        });
      })
      .catch((err) => console.log("Geo lookup error:", err));

    // Form start / abandonment tracking
    sessionStorage.setItem("enquiry_form_started", "true");
    sessionStorage.removeItem("enquiry_form_submitted");
    trackEvent("form_started");

    return () => {
      const started = sessionStorage.getItem("enquiry_form_started") === "true";
      const submitted = sessionStorage.getItem("enquiry_form_submitted") === "true";
      if (started && !submitted) {
        trackEvent("form_abandoned");
      }
      sessionStorage.removeItem("enquiry_form_started");
    };
  }, []);

  useEffect(() => {
    if (form.startTime && form.endTime) {
      const duration = calculateDuration(form.startTime, form.endTime);
      setForm((prev) => ({
        ...prev,
        classDuration: duration,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        classDuration: "",
      }));
    }
  }, [form.startTime, form.endTime]);

  const totalSteps = 3;

  const requiredLabel = (label) => (
    <>
      {label} <span className="text-red-500">*</span>
    </>
  );

  const isValidEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(String(email || "").trim());
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const handleDayToggle = (day) => {
    setForm((prev) => {
      const active = prev.preferredDays.includes(day);
      let updated;
      if (active) {
        updated = prev.preferredDays.filter((d) => d !== day);
      } else {
        if (prev.planType && prev.preferredDays.length >= prev.daysPerWeek) {
          updated = [...prev.preferredDays.slice(1), day];
        } else {
          updated = [...prev.preferredDays, day];
        }
      }
      return {
        ...prev,
        preferredDays: updated,
      };
    });
    setErrors((prev) => ({
      ...prev,
      preferredDays: "",
    }));
  };

  const handleWardChange = (index, e) => {
    const { name, value } = e.target;

    setForm((prev) => {
      const updatedWards = [...prev.wards];

      if (name === "classGrade") {
        updatedWards[index] = {
          ...updatedWards[index],
          classGrade: value,
          curriculum: "", // Reset curriculum when class changes
        };
      } else {
        updatedWards[index] = {
          ...updatedWards[index],
          [name]: value,
        };
      }

      return {
        ...prev,
        wards: updatedWards,
      };
    });

    setErrors((prev) => ({
      ...prev,
      [`wards.${index}.${name}`]: "",
      ...(name === "classGrade" ? { [`wards.${index}.curriculum`]: "" } : {}),
    }));
  };

  const addWard = () => {
    setForm((prev) => ({
      ...prev,
      wards: [...prev.wards, { ...initialWard }],
    }));
  };

  const removeWard = (index) => {
    if (form.wards.length === 1) return;

    setForm((prev) => ({
      ...prev,
      wards: prev.wards.filter((_, i) => i !== index),
    }));
  };

  const validateStep = (currentStep = step) => {
    const newErrors = {};

    // Step 1: Parent details validation
    if (currentStep === 1) {
      if (!form.parentName.trim()) {
        newErrors.parentName = "Parent / Guardian Name is required";
      }

      if (!form.phone.trim()) {
        newErrors.phone = "Phone Number is required";
      } else if (!isParentPhone(form.phone)) {
        newErrors.phone = "Please enter a valid 10-digit phone number";
      }

      if (!form.whatsappSameAsPhone) {
        if (!String(form.whatsapp || "").trim()) {
          newErrors.whatsapp = "WhatsApp Number is required";
        } else if (!isParentPhone(form.whatsapp)) {
          newErrors.whatsapp = "Please enter a valid 10-digit WhatsApp number";
        }
      }

      if (form.email.trim() && !isValidEmail(form.email)) {
        newErrors.email = "Please enter a valid email address";
      }

      // A typed area and pincode stand in for the pin only when the map could not load
      const typedAddress = form.placeLabel && /^\d{6}$/.test(form.pincode || "");
      if ((form.latitude == null || form.longitude == null) && !typedAddress) {
        newErrors.address = "Select your location on the map";
      } else if (!form.houseDetails || form.houseDetails.trim().length < 3) {
        newErrors.address = "Enter house, flat, or building details";
      }
    }

    // Step 2: Student details validation
    if (currentStep === 2) {
      form.wards.forEach((ward, index) => {
        if (!ward.studentName.trim()) {
          newErrors[`wards.${index}.studentName`] = "Student Name is required";
        }

        if (!ward.classGrade.trim()) {
          newErrors[`wards.${index}.classGrade`] = "Class is required";
        }

        if (ward.classGrade.trim() && !ward.curriculum.trim()) {
          newErrors[`wards.${index}.curriculum`] = "Curriculum is required";
        }

        if (!Array.isArray(ward.subjectsNeeded) || ward.subjectsNeeded.length === 0) {
          newErrors[`wards.${index}.subjectsNeeded`] =
            "Select at least one subject";
        }
      });

      if (!form.preferredGender.trim()) {
        newErrors.preferredGender = "Preferred Gender is required";
      }
    }

    // Step 3: Tutor preferences & plan validation
    if (currentStep === 3) {
      if (!form.preferredMode.trim()) {
        newErrors.preferredMode = "Preferred Mode is required";
      }

      if (!form.planType) {
        newErrors.planType = "Preferred Plan selection is required";
      } else {
        if (form.planType === "foundation" && !isPlanAvailable("foundation", form.wards, form.preferredMode)) {
          newErrors.planType = "Foundation Plan is available from Class 6 onward. Please select another plan.";
        } else if (feeQuote && !feeQuote.ok) {
          newErrors.planType = `${feeQuote.errors[0].message} Please choose another plan or schedule.`;
        }
        if (form.preferredDays.length !== form.daysPerWeek) {
          newErrors.preferredDays = `Please select exactly ${form.daysPerWeek} preferred days.`;
        }
        const timingError = getTimingError(form);
        if (timingError) {
          newErrors.classTiming = timingError;
        }
      }

      if (!form.pricingConsent) {
        newErrors.pricingConsent = "Acknowledgment of the pricing terms is required to submit.";
      }
    }

    setErrors(newErrors);
    setErrorList(Object.entries(newErrors).map(([key, text]) => {
      // With more than one student, say whose field it is
      const ward = key.match(/^wards\.(\d+)\./);
      return ward && form.wards.length > 1 ? `Student ${Number(ward[1]) + 1}: ${text}` : text;
    }));
    return Object.keys(newErrors).length === 0;
  };

  const saveDraft = async (nextStepNumber, currentForm = form, { keepalive = false } = {}) => {
    const emailOrPhone = draftKeyFor(currentForm);
    if (!emailOrPhone || submittingRef.current) return;

    try {
      await fetch(`${API_BASE}/parent-enquiries/draft`, {
        method: "POST",
        keepalive,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          emailOrPhone,
          stepReached: nextStepNumber,
          formData: currentForm,
          geoInfo,
          ipAddress: geoInfo.ip || "",
          visitor_id: localStorage.getItem("visitor_id") || "",
          session_id: sessionStorage.getItem("session_id") || "",
          utm_source: sessionStorage.getItem("utm_source") || "Direct",
          utm_medium: sessionStorage.getItem("utm_medium") || "none",
          utm_campaign: sessionStorage.getItem("utm_campaign") || "none",
          utm_content: sessionStorage.getItem("utm_content") || "none",
          utm_term: sessionStorage.getItem("utm_term") || "none"
        }),
      });
    } catch (err) {
      console.error("Draft save failed:", err);
    }
  };

  // After a failed Continue / Submit the step is checked again as the parent fills it in:
  // the warning goes away once everything is filled, and fields still missing stay marked.
  // Before, the warning stayed on screen until Continue was pressed again.
  const [recheckForm, setRecheckForm] = useState(false);
  useEffect(() => {
    if (!recheckForm) return;
    if (validateStep()) {
      setMessage("");
      setRecheckForm(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recheckForm, form, feeQuote, step]);

  // Continue, Previous and the step buttons at the top. Going back is always allowed. Going
  // forward needs every step in between filled in: otherwise the first one with something
  // missing opens, with the missing fields marked.
  const goToStep = (target) => {
    if (submitting || target === step || target < 1 || target > totalSteps) return;
    setMessage("");
    for (let n = step; n < target; n += 1) {
      if (!validateStep(n)) {
        setRecheckForm(true);
        if (n !== step) {
          saveDraft(n, form);
          setStep(n);
        }
        showFirstError(n === step ? undefined : 500); // another step slides in first
        return;
      }
      metaEnquiryStep(n);
    }

    setRecheckForm(false);
    if (target > step) saveDraft(target, form);
    else {
      setErrors({});
      setErrorList([]);
    }
    setStep(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nextStep = () => goToStep(step + 1);
  const prevStep = () => goToStep(step - 1);

  const buildPayload = () => {
    const formattedStart = form.startTime ? formatTime12Hr(form.startTime) : "";
    const formattedEnd = form.endTime ? formatTime12Hr(form.endTime) : "";
    const timeRange = formattedStart && formattedEnd ? `${formattedStart} - ${formattedEnd}` : "";

    const prefTime = form.planType
      ? `${form.daysPerWeek} Days • ${form.hoursPerDay} Hr (${form.planType.toUpperCase()})`
      : timeRange;

    const classDur = form.planType
      ? `${form.hoursPerDay} Hr`
      : form.classDuration;

    const prefDays = form.preferredDays;

    const citySuffixes = {
      Bangalore: "Bangalore, Karnataka",
      Mumbai: "Mumbai, Maharashtra",
    };
    const suffix = citySuffixes[selectedCity] || selectedCity;
    const finalAddress = form.latitude != null
      ? form.address.trim()
      : (form.address.trim() ? `${form.address.trim()}, ${suffix}` : suffix);

    // Flexible timing sends no clock time, so reminders and attendance never assume one
    const isFixedTiming = form.classTimingType === "Fixed Timing";

    return {
      ...form,
      // Empty when it is the same as the phone number
      whatsapp: form.whatsappSameAsPhone ? "" : String(form.whatsapp || "").trim(),
      startTime: isFixedTiming ? form.startTime : "",
      endTime: isFixedTiming ? form.endTime : "",
      classTimingSlot: isFixedTiming ? form.classTimingSlot : "Flexible",
      preferredTime: prefTime,
      classDuration: classDur,
      preferredDays: prefDays,
      address: finalAddress,
      area: form.area || "",
      pincode: form.pincode || "",
      city: form.city || selectedCity,
      latitude: form.latitude == null ? null : Number(form.latitude),
      longitude: form.longitude == null ? null : Number(form.longitude),
      wards: form.wards.map((ward) => ({
        studentName: ward.studentName,
        classGrade: ward.classGrade,
        curriculum: ward.curriculum,
        subjectsNeeded: ward.subjectsNeeded,
        specialNeeds: ward.specialNeeds,
      })),
      geoInfo,
      ipAddress: geoInfo.ip || "",
      visitor_id: localStorage.getItem("visitor_id") || "",
      session_id: sessionStorage.getItem("session_id") || "",
      utm_source: sessionStorage.getItem("utm_source") || "Direct",
      utm_medium: sessionStorage.getItem("utm_medium") || "none",
      utm_campaign: sessionStorage.getItem("utm_campaign") || "none",
      utm_content: sessionStorage.getItem("utm_content") || "none",
      utm_term: sessionStorage.getItem("utm_term") || "none"
    };
  };

  const handleSubmit = async (e) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }

    if (step !== totalSteps) {
      nextStep();
      return;
    }

    // A draft saved before the gender picker moved to step 2 can reach step 3 without it
    const unfinished = [1, 2].find((n) => !validateStep(n));
    if (unfinished) {
      setMessage("");
      setRecheckForm(true);
      setStep(unfinished);
      showFirstError(700); // after the other step has slid in
      return;
    }

    if (!validateStep(3)) {
      setMessage("");
      setRecheckForm(true);
      showFirstError();
      return;
    }

    setSubmitting(true);
    submittingRef.current = true;
    setMessage("");

    try {
      const payload = buildPayload();

      const res = await fetch(`${API_BASE}/parent-enquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setMessage(sendErrorText({ status: res.status, message: data?.message }));
        submittingRef.current = false;
        return;
      }

      sessionStorage.setItem("enquiry_form_submitted", "true");
      trackEvent("form_submitted", form.planType, true);
      metaLead({
        enquiryId: data?._id,
        quote: feeQuote,
        plan: form.planType,
        mode: form.preferredMode,
        city: payload.city,
        students: form.wards.length,
      });
      localStorage.removeItem(DRAFT_KEY);
      setForm(initialForm);
      setStep(1);
      setErrors({});
      navigate("/thank-you");
    } catch (error) {
      console.error("Enquiry submit failed:", error);
      setMessage(sendErrorText());
      // Submission failed: keep saving the draft while they fix it
      submittingRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f5f7fb] text-slate-800 antialiased dark:bg-[#0b1120] dark:text-slate-100">
      {/* Soft brand colour behind the top of the page */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_15%_0%,rgba(37,99,235,0.12),transparent),radial-gradient(50%_50%_at_90%_10%,rgba(16,185,129,0.10),transparent)] dark:opacity-70" />
      {/* Not sticky: the plan details popup sits inside the form card's own layer and would go under it */}
      <Seo title={FORM_PAGES["/parent-enquiry"].title} description={FORM_PAGES["/parent-enquiry"].description} path="/parent-enquiry" />
      <div className="relative">
        <SiteHeader city={selectedCity} sticky={false} />
      </div>
      <div className="relative px-4 pb-16 pt-6 sm:px-6 md:pt-10">
      <style>{`
        .animate-slideFade {
          animation: slideFade 0.28s ease both;
        }

        @keyframes slideFade {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.98);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .glass-card {
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }
        :root.dark .glass-card {
          background: rgba(15, 23, 42, 0.85);
        }

        @keyframes shineEffect {
          0% {
            transform: translateX(-150%) skewX(-15deg);
          }
          100% {
            transform: translateX(150%) skewX(-15deg);
          }
        }
        .shine-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.22),
            transparent
          );
          transform: translateX(-150%) skewX(-15deg);
        }
        .premium-shine-card:hover .shine-overlay {
          animation: shineEffect 1.5s ease-in-out forwards;
        }
      `}</style>

      <div className="mx-auto max-w-6xl">
        <div className="mb-8 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30">
            <GraduationCap className="h-3.5 w-3.5" />
            Parent enquiry
          </span>
          <h1 style={DISPLAY_FONT} className="mt-5 text-[2.5rem] font-semibold leading-[1.08] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Find the <span className="italic text-blue-600 dark:text-blue-400">right tutor</span> for your child
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
            Share your details, your child's class and subjects, and how you want classes. Our team will match you with the right tutor.
          </p>
        </div>

        {/* The form, and next to it the request filling in as the parent types */}
        <div className={step < totalSteps ? "lg:grid lg:grid-cols-[330px_minmax(0,1fr)] lg:items-start lg:gap-10" : ""}>
        {step < totalSteps && (
          <aside className="hidden lg:sticky lg:top-6 lg:block pt-3" aria-label="Your tutor request so far">
            <RequestTicket form={form} step={step} />
          </aside>
        )}
        <div className="min-w-0">
        <div className="lg:hidden">
          <RequestTicket form={form} step={step} variant="fold" />
        </div>
        {step === totalSteps && (
          <div className="hidden lg:block">
            <RequestTicket form={form} step={step} variant="strip" />
          </div>
        )}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="rounded-3xl bg-white shadow-xl shadow-slate-200/60 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:shadow-2xl dark:shadow-black/40 dark:ring-white/10"
        >
          {/* Step tracker */}
          <div className="border-b border-slate-100 px-5 py-5 dark:border-white/10 sm:px-8">
            <ol className="flex items-center gap-2 sm:gap-3">
              {FORM_STEPS.map((item, i) => {
                const active = step === item.number;
                const done = step > item.number;
                return (
                  <li key={item.number} className={`flex min-w-0 items-center gap-2 sm:gap-3 ${i < FORM_STEPS.length - 1 ? "flex-1" : ""}`}>
                    <button
                      type="button"
                      onClick={() => goToStep(item.number)}
                      aria-current={active ? "step" : undefined}
                      aria-label={`Step ${item.number}: ${item.title}`}
                      className={`group flex min-w-0 shrink-0 items-center gap-2 rounded-xl text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 dark:focus-visible:ring-blue-500/40 sm:shrink sm:gap-3 ${active ? "" : "cursor-pointer"}`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                          done
                            ? "bg-emerald-600 text-white"
                            : active
                            ? "bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-500/25"
                            : "bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-700 dark:bg-white/5 dark:text-slate-400 dark:group-hover:bg-blue-500/20 dark:group-hover:text-blue-300"
                        }`}
                      >
                        {done ? <Check className="h-5 w-5" strokeWidth={3} /> : item.number}
                      </span>
                      <span className="hidden min-w-0 sm:block">
                        <span className={`block truncate text-sm font-bold ${active ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"}`}>{item.title}</span>
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</span>
                      </span>
                    </button>
                    {i < FORM_STEPS.length - 1 && (
                      <span className={`h-0.5 min-w-4 flex-1 rounded-full ${done ? "bg-emerald-500" : "bg-slate-200 dark:bg-white/10"}`} aria-hidden="true" />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="px-5 py-6 sm:px-8 sm:py-8">
          <AnimatePresence mode="wait">
            {/* STEP 1: Parent Details */}
            {step === 1 && (
              <motion.section
                key="step1"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="space-y-6"
              >
                <motion.div variants={itemVariants}>
                  <SectionTitle
                    eyebrow="Step 1 of 3"
                    title="Parent Details"
                    description="Share contact details so our team can reach out with the best tutor match."
                  />
                </motion.div>

                <motion.div variants={itemVariants} className="grid gap-6 md:grid-cols-2">
                  <Input
                    label={requiredLabel("Parent / Guardian Name")}
                    name="parentName"
                    value={form.parentName}
                    onChange={handleChange}
                    error={errors.parentName}
                    placeholder="Enter parent name"
                    icon={User}
                  />

                  <div>
                    <Input
                      label={requiredLabel("Phone Number")}
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      error={errors.phone}
                      placeholder="10-digit phone number"
                      icon={Phone}
                    />
                    <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={form.whatsappSameAsPhone !== false}
                        onChange={(e) => {
                          const same = e.target.checked;
                          setForm((prev) => ({ ...prev, whatsappSameAsPhone: same }));
                          setErrors((prev) => ({ ...prev, whatsapp: "" }));
                        }}
                        className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                      />
                      My WhatsApp number is the same
                    </label>
                  </div>

                  {form.whatsappSameAsPhone === false && (
                    <div>
                      <Input
                        label={requiredLabel("WhatsApp Number")}
                        type="tel"
                        name="whatsapp"
                        value={form.whatsapp || ""}
                        onChange={handleChange}
                        error={errors.whatsapp}
                        placeholder="Enter WhatsApp number"
                        icon={MessageSquare}
                      />
                      <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        We send tutor details and updates to this number on WhatsApp.
                      </p>
                    </div>
                  )}

                  <Input
                    label="Parent Email Address (Optional)"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    error={errors.email}
                    placeholder="example@email.com"
                    icon={Mail}
                  />

                  <div className="md:col-span-2">
                    <LocationField
                      label="Address"
                      required
                      biasCity={form.city || selectedCity}
                      error={errors.address}
                      emptyText="Add the student's home location"
                      homeMode
                      typedWithoutMap
                      value={{
                        latitude: form.latitude,
                        longitude: form.longitude,
                        area: form.area,
                        city: form.city,
                        pincode: form.pincode,
                        placeLabel: form.placeLabel,
                        houseDetails: form.houseDetails,
                      }}
                      onChange={(location) => {
                        setForm((prev) => ({
                          ...prev,
                          latitude: location.latitude,
                          longitude: location.longitude,
                          area: location.area || "",
                          pincode: location.pincode || "",
                          city: location.city || prev.city || selectedCity,
                          placeLabel: location.placeLabel || "",
                          houseDetails: location.houseDetails || "",
                          address: location.fullAddress || "",
                        }));
                        setErrors((prev) => ({ ...prev, address: "" }));
                      }}
                    />
                  </div>
                </motion.div>
              </motion.section>
            )}

            {/* STEP 2: Student Details */}
            {step === 2 && (
              <motion.section
                key="step2"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="space-y-6"
              >
                <motion.div variants={itemVariants}>
                  <SectionTitle
                    eyebrow="Step 2 of 3"
                    title="Student Details"
                    description="Add one or more students and their academic requirements."
                  />
                </motion.div>

                <motion.div variants={itemVariants} className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm font-medium text-slate-500">
                    Mandatory fields are marked with{" "}
                    <span className="font-bold text-red-500">*</span>
                  </p>

                  <button
                    type="button"
                    onClick={addWard}
                    className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-300 dark:shadow-none transition hover:-translate-y-0.5 hover:bg-black dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer active:scale-95 flex items-center gap-2"
                  >
                    <User className="h-4.5 w-4.5" /> + Add Another Student
                  </button>
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-6">
                  <AnimatePresence initial={false}>
                    {form.wards.map((ward, index) => (
                      <motion.div
                        key={index}
                        variants={wardVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="relative overflow-hidden rounded-[2.2rem] border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md p-5 shadow-sm dark:shadow-none hover:shadow-xl transition-all duration-300 md:p-7 border-l-4 border-l-blue-600"
                      >
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 shadow-inner">
                              <GraduationCap className="h-6 w-6" />
                            </div>
                            <div>
                              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                                Student Profile {index + 1}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                Academic & subject specifications for child {index + 1}
                              </p>
                            </div>
                          </div>

                          {form.wards.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeWard(index)}
                              className="rounded-2xl border border-red-150 bg-red-50/70 hover:bg-red-100/80 px-4 py-2 text-xs font-black text-red-650 transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-[0.98]"
                            >
                              <X className="h-3.5 w-3.5" /> Remove Profile
                            </button>
                          )}
                        </div>

                        <div className="grid gap-6 md:grid-cols-2">
                          <Input
                            label={requiredLabel("Student Name")}
                            name="studentName"
                            value={ward.studentName}
                            onChange={(e) => handleWardChange(index, e)}
                            error={errors[`wards.${index}.studentName`]}
                            placeholder="Enter student name"
                            icon={User}
                          />

                          <SelectBox
                            label={requiredLabel("Class")}
                            name="classGrade"
                            value={ward.classGrade}
                            onChange={(e) => handleWardChange(index, e)}
                            options={classOptions}
                            placeholder="Select class"
                            error={errors[`wards.${index}.classGrade`]}
                            icon={GraduationCap}
                          />

                          {ward.classGrade && (
                            <div className="md:col-span-2">
                              <SelectBox
                                label={requiredLabel("Curriculum")}
                                name="curriculum"
                                value={ward.curriculum}
                                onChange={(e) => handleWardChange(index, e)}
                                options={getCurriculumOptions(ward.classGrade)}
                                placeholder="Select curriculum"
                                error={errors[`wards.${index}.curriculum`]}
                                icon={Award}
                              />
                            </div>
                          )}

                          <SubjectsMultiSelect
                            label={requiredLabel("Subjects Needed")}
                            options={subjectOptions}
                            selectedValues={ward.subjectsNeeded}
                            onChange={(newValues) => {
                              const previousValues = ward.subjectsNeeded || [];
                              const hadHindi = previousValues.includes("Hindi");
                              const hadKannada = previousValues.includes("Kannada");
                              const hasHindi = newValues.includes("Hindi");
                              const hasKannada = newValues.includes("Kannada");
                              
                              let filteredValues = newValues;
                              if (hasHindi && hasKannada) {
                                if (!hadHindi && hasHindi) {
                                  filteredValues = newValues.filter(x => x !== "Kannada");
                                } else if (!hadKannada && hasKannada) {
                                  filteredValues = newValues.filter(x => x !== "Hindi");
                                } else {
                                  filteredValues = newValues.filter(x => x !== "Kannada");
                                }
                              }

                              setForm((prev) => {
                                const updated = [...prev.wards];
                                updated[index] = {
                                  ...updated[index],
                                  subjectsNeeded: filteredValues,
                                };
                                return {
                                  ...prev,
                                  wards: updated,
                                };
                              });
                              setErrors((prev) => ({
                                ...prev,
                                [`wards.${index}.subjectsNeeded`]: "",
                              }));
                            }}
                            error={errors[`wards.${index}.subjectsNeeded`]}
                          />



                          <TutorTypePicker
                            ward={ward}
                            onChange={(fields) =>
                              setForm((prev) => {
                                const updated = [...prev.wards];
                                updated[index] = { ...updated[index], ...fields };
                                return { ...prev, wards: updated };
                              })
                            }
                          />
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>

                {/* Preferred tutor gender: "Any" is stored as "Flexible" (what the backend and Odoo expect) */}
                <motion.div variants={itemVariants} className="space-y-3 rounded-[2.2rem] border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md p-5 shadow-sm dark:shadow-none md:p-7">
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                    {requiredLabel("Tutor Gender Preference")}
                  </label>
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    {[
                      { id: "Flexible", label: "Any", emoji: "🤝", recommended: true },
                      { id: "Male", label: "Male", emoji: "👨‍🏫" },
                      { id: "Female", label: "Female", emoji: "👩‍🏫" },
                    ].map((gender) => {
                      const isSelected = form.preferredGender === gender.id;
                      return (
                        <button
                          type="button"
                          key={gender.id}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setForm(prev => ({ ...prev, preferredGender: gender.id }));
                            setErrors(prev => ({ ...prev, preferredGender: "" }));
                          }}
                          className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-5 text-sm font-bold transition-all duration-200 cursor-pointer ${
                            isSelected
                              ? "border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300"
                              : "border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:border-slate-600"
                          }`}
                        >
                          {gender.recommended && (
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-blue-700 px-2.5 py-0.5 text-[10px] font-black text-white shadow-sm">
                              Recommended
                            </span>
                          )}
                          <span className="text-2xl leading-none" aria-hidden="true">{gender.emoji}</span>
                          <span>{gender.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {errors.preferredGender && (
                    <p data-field-error className="mt-1.5 text-xs font-bold text-red-600 flex items-center gap-1">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-600" />
                      {errors.preferredGender}
                    </p>
                  )}
                </motion.div>
              </motion.section>
            )}

            {/* STEP 3: Tutor Preferences */}
            {step === 3 && (
              <motion.section
                key="step3"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="space-y-8"
              >
                <motion.div variants={itemVariants}>
                  <SectionTitle
                    eyebrow="Step 3 of 3"
                    title="Tutor Preferences & Plan"
                    description="Choose how the student should study and select a learning plan."
                  />
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-4">
                  {/* Preferred Mode Select Cards */}
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">
                      {requiredLabel("Preferred Mode of Tuition")}
                    </label>
                    <div className="grid gap-5 sm:grid-cols-2">
                      {[
                        {
                          id: "Online / One-to-One Tuition",
                          title: "Online Live Tuition",
                          desc: "One-to-one interactive online classes from home.",
                          icon: Video
                        },
                        {
                          id: "Home Tuition / In-Person",
                          title: "Home / In-Person Tuition",
                          desc: "A verified tutor visits your home for personalized guidance.",
                          icon: Home
                        }
                      ].map((mode) => {
                        const isSelected = form.preferredMode === mode.id;
                        const ModeIcon = mode.icon;
                        return (
                          <motion.div
                            key={mode.id}
                            whileHover={{ scale: 1.015 }}
                            whileTap={{ scale: 0.985 }}
                            onClick={() => {
                              setForm(prev => ({ ...prev, preferredMode: mode.id }));
                              setErrors(prev => ({ ...prev, preferredMode: "" }));
                            }}
                            className={`relative overflow-hidden rounded-[2rem] border p-6 flex items-start gap-4 cursor-pointer transition-all duration-300 ${
                              isSelected
                                ? "border-blue-600 bg-blue-50/15 shadow-md ring-2 ring-blue-500/10"
                                : "border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
                            }`}
                          >
                            <div className={`p-3 rounded-2xl shrink-0 transition-colors duration-300 ${
                              isSelected ? "bg-blue-600 text-white shadow-md shadow-blue-500/25" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"
                            }`}>
                              <ModeIcon className="h-6 w-6" />
                            </div>
                            <div>
                              <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">{mode.title}</h4>
                              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">{mode.desc}</p>
                            </div>
                            {isSelected && (
                              <div className="absolute right-4 top-4 h-5 w-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold shadow-sm">
                                ✓
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                    {errors.preferredMode && (
                      <p data-field-error className="mt-1.5 text-xs font-bold text-red-600 flex items-center gap-1">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-600" />
                        {errors.preferredMode}
                      </p>
                    )}
                  </div>

                </motion.div>

                {/* Plan Selection UI */}
                <motion.div id="plan-section" variants={itemVariants} className="mt-12 scroll-mt-24">
                  {form.planType ? (
                    <div className="flex flex-col gap-8">
                      <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md p-6 md:p-8 shadow-xl dark:shadow-none">
                        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                          <div className="flex items-center gap-4">
                            <div className={`p-4 rounded-2xl ${
                              form.planType === 'foundation' ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200' :
                              form.planType === 'advance' ? 'bg-amber-100 text-amber-700' :
                              'bg-slate-900 text-white dark:bg-slate-700 dark:ring-1 dark:ring-amber-300/40'
                            }`}>
                              {form.planType === 'elite' ? <Award className="h-8 w-8" /> : <Star className="h-8 w-8" />}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-xl font-black text-slate-900 dark:text-white">
                                  {PLANS.find(p => p.id === form.planType)?.title || form.planType}
                                </h4>
                                <span data-own-colors className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-700 border border-emerald-200">
                                  Selected
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-medium">
                                {form.daysPerWeek} Days/Week • {form.hoursPerDay} Hr/Day
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-100 dark:border-slate-700 pt-4 md:pt-0">
                            <div className="text-left md:text-right">
                              {form.wards.length > 1 ? (
                                <div className="text-right text-xs space-y-1 bg-slate-50 dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 min-w-[220px]">
                                  <div className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider mb-1.5 pb-1 border-b border-slate-200 dark:border-slate-700">
                                    Multiple Student Breakdown
                                  </div>
                                  {form.wards.map((ward, sIdx) => {
                                    const fee = form.studentFees?.[sIdx] ?? null;
                                    const name = ward.studentName || `Student ${sIdx + 1}`;
                                    return (
                                      <div key={sIdx} className="flex justify-between gap-4 font-semibold text-slate-600">
                                        <span>{name}:</span>
                                        <span className="font-extrabold text-slate-900 dark:text-white">{formatFee(fee)}</span>
                                      </div>
                                    );
                                  })}
                                  {form.siblingDiscount > 0 && (
                                    <>
                                      <div className="flex justify-between gap-4 font-semibold text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/50 dark:border-slate-700">
                                        <span>Total Base Fee:</span>
                                        <span>₹{form.totalBaseFee?.toLocaleString('en-IN')}</span>
                                      </div>
                                      <div className="flex justify-between gap-4 font-bold text-emerald-700">
                                        <span>Sibling Concession ({form.siblingConcessionPercent}%):</span>
                                        <span>-₹{form.siblingDiscount?.toLocaleString('en-IN')}</span>
                                      </div>
                                    </>
                                  )}
                                  <div className="flex justify-between gap-4 pt-1.5 border-t border-slate-200 dark:border-slate-700 font-black text-slate-900 dark:text-white text-sm">
                                    <span>Final Monthly Price:</span>
                                    <span className="text-base">{formatFee(form.monthlyFees)}</span>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  {form.planType === 'elite' ? (
                                    (() => {
                                      const planPrice = feeQuote?.ok ? feeQuote.students[0].planPrice : null;
                                      return (
                                        <div className="flex flex-col">
                                          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Hourly Rate</p>
                                          <p className="text-2xl font-black text-slate-900 dark:text-white">{formatHourlyRate(planPrice, form.daysPerWeek, form.hoursPerDay)}</p>
                                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5 block">
                                            Est: {formatFee(form.monthlyFees)}/month
                                          </span>
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <>
                                      <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Monthly Tuition Fee</p>
                                      <p className="text-2xl font-black text-slate-900 dark:text-white">
                                        {['foundation', 'advance'].includes(form.planType) ? (
                                          (() => {
                                            // Struck-through list price only for a valid Foundation fee (its 18% discount).
                                            // Advance is never discounted; an invalid plan shows no list price beside "—".
                                            const basePrice = getStruckListPrice(feeQuote);
                                            return (
                                              <>
                                                {basePrice !== null && (
                                                  <span className="line-through text-slate-400 text-lg mr-2 font-black">
                                                    ₹{basePrice.toLocaleString('en-IN')}
                                                  </span>
                                                )}
                                                <span className="text-slate-900 dark:text-white">
                                                  {formatFee(form.monthlyFees)}
                                                </span>
                                              </>
                                            );
                                          })()
                                        ) : (
                                          formatFee(form.monthlyFees)
                                        )}
                                      </p>
                                      {form.planType === 'foundation' && form.discount && (
                                        <span className="text-[10px] font-black text-emerald-600 block mt-0.5">
                                          Save ₹{form.discount.toLocaleString('en-IN')} (18% applied)
                                        </span>
                                      )}
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={handleChangePlan}
                              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-5 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                            >
                              Change Plan
                            </button>
                          </div>
                        </div>
                        <div className="mt-7">
                          <FeeBreakdown quote={feeQuote} showSummary />
                        </div>
                      </div>

                      {/* Preferred Days Selector */}
                      <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md p-6 md:p-8 shadow-xl dark:shadow-none">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h4 className="text-lg font-black text-slate-800 dark:text-slate-100">
                            Select Preferred Days <span className="text-red-500">*</span>
                          </h4>
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                            Selected {form.preferredDays.length} of {form.daysPerWeek} days
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-slate-400">
                          Please choose exactly {form.daysPerWeek} days when the child is available for tutoring classes.
                        </p>
                        
                        <div className="mt-6 flex flex-wrap gap-3">
                          {dayOptions.map((day) => {
                            const active = form.preferredDays.includes(day);
                            return (
                              <button
                                type="button"
                                key={day}
                                onClick={() => handleDayToggle(day)}
                                className={`rounded-full px-5 py-3 text-sm font-extrabold transition-all duration-300 cursor-pointer ${
                                  active
                                    ? "bg-slate-900 dark:bg-blue-600 text-white shadow-lg scale-[1.03]"
                                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                                }`}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>

                        {errors.preferredDays && (
                          <p data-field-error className="mt-3 text-xs font-bold text-red-600">{errors.preferredDays}</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 flex flex-col gap-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-black text-slate-800">
                          Choose Your Preferred Plan <span className="text-red-500">*</span>
                        </h3>
                        {errors.planType && (
                          <span data-field-error className="text-xs font-bold text-red-500">{errors.planType}</span>
                        )}
                      </div>

                      {PLANS.every((plan) => !isPlanAvailable(plan.id, form.wards, form.preferredMode)) && (
                        <p className="text-xs font-bold text-red-500">
                          No plans match the class details entered. Please check each student's class in the previous step.
                        </p>
                      )}

                      <div className="grid w-full grid-cols-1 gap-5 pt-3 md:grid-cols-3">
                        {plansInOrder(form.wards).map((plan) => {
                          // Plans with no schedule available for every student are hidden
                          // (e.g. Foundation below Class 6).
                          if (!isPlanAvailable(plan.id, form.wards, form.preferredMode)) {
                            return null;
                          }
                          const look = PLAN_CARD_LOOKS[plan.theme] || PLAN_CARD_LOOKS.silver;
                          const PlanIcon = look.icon;

                          return (
                            <div
                              key={plan.id}
                              data-own-colors
                              onClick={() => handleOpenPlanModal(plan)}
                              className={`plan-font relative overflow-hidden supports-[overflow:clip]:overflow-clip premium-shine-card w-full min-w-0 rounded-[1.75rem] border p-5 lg:p-6 flex flex-col md:min-h-[300px] cursor-pointer transition-all duration-300 group hover:scale-[1.02] ${look.card}`}
                            >
                              {/* Subtle shine effect overlay on hover */}
                              <div className="shine-overlay pointer-events-none" />
                              {/* Soft colour glow in the corner */}
                              <div aria-hidden="true" className={`pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-3xl ${look.glow}`} />

                              {/* Badge and plan icon */}
                              <div className="relative flex items-start justify-between gap-3">
                                <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${look.badge}`}>
                                  {plan.theme === "gold" && <Star className="h-3 w-3 fill-current" aria-hidden="true" />}
                                  {plan.badge}
                                </span>
                                {/* Elite shows only its badge, no icon */}
                                {plan.theme !== "black" && (
                                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md ${look.iconTile}`}>
                                    <PlanIcon className="h-5 w-5" aria-hidden="true" />
                                  </span>
                                )}
                              </div>

                              <h4 className="relative mt-3 text-[22px] font-extrabold leading-tight">{plan.title}</h4>

                              {/* Key benefits */}
                              <ul className="relative mt-3 space-y-2">
                                {plan.keyPoints.map((point) => (
                                  <li key={point} className="flex items-start gap-2 text-[13px] font-semibold leading-snug">
                                    <span className={`mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${look.check}`}>
                                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                                    </span>
                                    <span className="min-w-0">{point}</span>
                                  </li>
                                ))}
                              </ul>

                              {plan.id === "elite" && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setShowDashboardPopup(true); }}
                                  className="relative mt-3.5 inline-flex h-10 w-fit items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-300/10 px-3.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-300/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
                                >
                                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                                  Dashboard
                                </button>
                              )}

                              {plan.description && (
                                <p className="relative mt-2 text-xs leading-relaxed font-medium opacity-75 line-clamp-2">
                                  {plan.description}
                                </p>
                              )}

                              {/* Price and Explore Button */}
                              <div className="relative mt-auto pt-5">
                                <div className={`flex flex-wrap items-end justify-between gap-x-2 gap-y-3 border-t pt-3.5 ${look.divider}`}>
                                  {plan.id === "elite" ? (
                                    (() => {
                                      const firstOption = getFilteredPricingOptions(plan, form.wards, form.preferredMode)[0];
                                      const estMonthly = firstOption?.price ?? null;
                                      return (
                                        <div className="min-w-0">
                                          <span className={`block text-[11px] font-semibold ${look.label}`}>Hourly rate</span>
                                          <span className={`block text-2xl font-extrabold leading-tight tracking-tight ${look.price}`}>
                                            {formatHourlyRate(estMonthly, firstOption?.days, firstOption?.hours)}
                                          </span>
                                          <span className={`block mt-0.5 text-[11px] font-medium ${look.label}`}>
                                            Est: {formatFee(estMonthly)}/month
                                          </span>
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <div className="min-w-0">
                                      <span className={`block text-[11px] font-semibold ${look.label}`}>Starting price</span>
                                      <span className={`block text-2xl font-extrabold leading-tight tracking-tight ${look.price}`}>
                                        {formatFee(getFilteredPricingOptions(plan, form.wards, form.preferredMode)[0]?.price ?? null)}
                                        <span className={`text-xs font-semibold tracking-normal ${look.label}`}>/month</span>
                                      </span>
                                    </div>
                                  )}

                                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${look.cta}`}>
                                    View Details
                                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>

                {/* View Details Modal. Rendered on document.body because the animated sections around
                    it would otherwise become the frame its fixed position is measured from. */}
                {createPortal(
                <AnimatePresence>
                  {viewingPlanId && (
                    (() => {
                      const activePlanData = PLANS.find((p) => p.id === viewingPlanId);
                      if (!activePlanData) return null;
                      return (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35 }}
                          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 animate-none"
                          onClick={() => setViewingPlanId(null)}
                        >
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.35 }}
                            className="plan-font relative w-full max-w-3xl md:max-w-4xl lg:max-w-5xl max-h-[90vh] rounded-[1.2rem] sm:rounded-[2rem] bg-white dark:bg-slate-900 shadow-2xl border border-slate-100 dark:border-slate-700 flex flex-col overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {/* Modal Header */}
                            <div data-own-colors className={`px-5 py-4 md:px-6 md:py-5 text-white bg-gradient-to-r ${activePlanData.modalGradient || activePlanData.gradient} relative`}>
                              <button
                                type="button"
                                onClick={() => setViewingPlanId(null)}
                                className={`absolute top-4 right-4 p-1.5 rounded-full transition cursor-pointer flex items-center justify-center bg-black/5 hover:bg-black/15 ${
                                  activePlanData.theme === 'black' ? 'text-white' : 'text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                <X className="h-4.5 w-4.5" />
                              </button>
                              
                              <div className="mt-2">
                                <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold border mb-2 ${
                                  activePlanData.theme === 'silver' ? 'bg-slate-900/10 text-slate-800 border-slate-400/30' :
                                  activePlanData.theme === 'gold' ? 'bg-black/10 text-slate-900 border-black/20' :
                                  'bg-white/15 text-white border-white/10'
                                }`}>
                                  {activePlanData.badge}
                                </span>
                                <h3 className={`text-2xl font-black ${
                                  activePlanData.theme === 'black' ? 'text-white' : 'text-slate-900'
                                }`}>
                                  {activePlanData.title}
                                </h3>
                                <p className={`mt-1 text-xs leading-relaxed max-w-2xl ${
                                  activePlanData.theme === 'black' ? 'text-slate-300' : 'text-slate-700'
                                }`}>
                                  {activePlanData.description}
                                </p>
                              </div>
                            </div>

                            {/* Modal Body */}
                            <div className="p-5 md:p-6 grid gap-6 md:grid-cols-[1.4fr_0.6fr] flex-1 overflow-y-auto">
                              <div className="space-y-5 order-2 md:order-1">
                                {/* Benefits */}
                                <div>
                                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2.5">Core Benefits</h4>
                                  <div className="grid gap-2.5 sm:grid-cols-2">
                                    {activePlanData.fullDetails.benefits.map((benefit, idx) => {
                                      const isElite = activePlanData.theme === 'black';
                                      // The tutor-experience card spans the full row and uses the plan's accent
                                      const isDarkCard = isElite && benefit.highlight;
                                      const cardTheme = benefit.highlight
                                        ? isElite
                                          ? 'sm:col-span-2 bg-gradient-to-r from-[#0B1229] to-[#1E2A5A] border border-indigo-900/60 shadow-md shadow-indigo-900/20'
                                          : 'sm:col-span-2 bg-gradient-to-r from-amber-50 to-amber-100/70 dark:from-amber-900/30 dark:to-amber-800/20 border border-amber-300/70 dark:border-amber-700/50'
                                        : isElite
                                          ? 'bg-gradient-to-br from-white to-indigo-50/70 dark:from-slate-800 dark:to-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 hover:border-indigo-300 hover:shadow-sm'
                                          : 'bg-gradient-to-br from-[#F8FAFC] to-[#F1F5F9] dark:from-slate-800 dark:to-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-slate-300 hover:shadow-sm';
                                      return (
                                        <div
                                          key={idx}
                                          className={`flex gap-2.5 sm:gap-3 rounded-2xl p-2.5 sm:p-3 transition duration-300 ${
                                            benefit.desc ? 'items-start' : 'items-center'
                                          } ${cardTheme}`}
                                        >
                                          <div className="w-10 h-10 shrink-0 flex items-center justify-center">
                                            {getBenefitIcon(benefit.title, activePlanData.theme)}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <h5 className={`text-xs sm:text-[13px] font-bold leading-snug tracking-tight ${isDarkCard ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                                              {benefit.title}
                                            </h5>
                                            {benefit.desc && (
                                              <>
                                                <div className="h-[1.5px] w-5 bg-amber-500 rounded-full my-1" />
                                                <p className={`text-[11px] leading-normal font-medium ${isDarkCard ? 'text-indigo-200' : 'text-slate-500 dark:text-slate-400'}`}>
                                                  {benefit.desc}
                                                </p>
                                              </>
                                            )}
                                            {benefit.title && (benefit.title.toLowerCase().includes('attendance') || benefit.title.toLowerCase().includes('compensation')) && (
                                              <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setShowDemoPreview(true); }}
                                                className="mt-2 inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[10px] font-black px-3 py-1.5 rounded-lg transition-all duration-200 cursor-pointer shadow-sm shadow-blue-500/30"
                                              >
                                                <Eye className="h-3 w-3" />
                                                See Preview
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              {/* Pricing option matrix selection */}
                              <div className="flex flex-col justify-start rounded-2xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 shadow-inner self-start w-full order-1 md:order-2">
                                <div>
                                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Select Pricing Option</h4>
                                  <div className="space-y-2">
                                    {sortOptionsForDisplay(getFilteredPricingOptions(activePlanData, form.wards, form.preferredMode)).map((opt, idx) => {
                                      const isSelected = selectedOption && selectedOption.days === opt.days && selectedOption.hours === opt.hours;
                                      
                                      // Plan price for the first student (per subject when subject pricing is on).
                                      const rowPrice = opt.price;

                                      return (
                                        <div
                                          key={idx}
                                          onClick={() => setSelectedOption(opt)}
                                          className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                                            isSelected 
                                              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/50 shadow-sm'
                                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2.5">
                                            <div className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center shrink-0 ${
                                              isSelected ? 'border-blue-500 text-blue-500' : 'border-slate-300 dark:border-slate-600'
                                            }`}>
                                              {isSelected && <div className="h-2 w-2 rounded-full bg-blue-500" />}
                                            </div>
                                            <div>
                                              <p className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                                                {opt.days} Days / Week
                                              </p>
                                              <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400">
                                                {opt.hours} Hour{opt.hours !== 1 ? 's' : ''} / Day
                                              </p>
                                            </div>
                                          </div>
                                          <div className="text-right">
                                            <p className="text-[11px] font-black text-slate-900 dark:text-white">
                                              {formatFee(rowPrice)}
                                            </p>
                                            <p className="text-[8px] font-bold text-slate-400 dark:text-slate-500">
                                              / month{subjectPricingOn(activePlanData.id) ? " per subject" : ""}
                                            </p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="mt-4 space-y-3">
                                  {/* Dynamic Calculation Summary Card */}
                                  {(() => {
                                    const optionQuote = selectedOption ? buildQuote(form, activePlanData.id, selectedOption) : null;
                                    if (form.wards.length > 1 || optionQuote?.rules?.subjectPricingEnabled) {
                                      return (
                                        <div className="animate-slideFade">
                                          <FeeBreakdown quote={optionQuote} />
                                        </div>
                                      );
                                    } else {
                                      const firstWardClass = form.wards[0]?.classGrade || "6";
                                      const firstWardBoard = form.wards[0]?.curriculum || "CBSE";
                                      const calc = getDynamicCalculation(activePlanData.id, selectedOption, firstWardClass, firstWardBoard, form.preferredMode);
                                      if (!calc) return null;

                                      if (activePlanData.id === 'foundation') {
                                        return (
                                          <div data-own-colors className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/20 border border-emerald-200/60 dark:border-emerald-800/50 text-xs space-y-1.5 animate-slideFade">
                                            <div className="flex justify-between items-center">
                                              <span className="text-slate-500 dark:text-slate-400 font-semibold">Original Price:</span>
                                              <span className="text-slate-400 dark:text-slate-300 line-through font-extrabold">₹{calc.originalPrice.toLocaleString('en-IN')}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                              <span className="text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1">
                                                Discount:
                                                <span className="bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase">
                                                  -{calc.discountPercent}%
                                                </span>
                                              </span>
                                              <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">-₹{calc.discount.toLocaleString('en-IN')}</span>
                                            </div>
                                            <div className="pt-1.5 border-t border-emerald-200/50 dark:border-emerald-800/50 flex justify-between items-center">
                                              <span className="text-slate-900 dark:text-white font-black text-xs">Final Price:</span>
                                              <span className="text-slate-900 dark:text-white font-black text-base">₹{calc.finalPrice.toLocaleString('en-IN')}</span>
                                            </div>
                                            <div className="text-right">
                                              <span className="text-emerald-700 dark:text-emerald-400 text-[10px] font-black">
                                                Save ₹{calc.discount.toLocaleString('en-IN')} ({calc.discountPercent}%)
                                              </span>
                                            </div>
                                          </div>
                                        );
                                      }

                                      if (activePlanData.id === 'advance') {
                                        return (
                                          <div className="p-3.5 rounded-xl bg-amber-50/40 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-800/50 text-xs space-y-1.5 animate-slideFade">
                                            <div className="flex justify-between items-center">
                                              <span className="text-slate-900 dark:text-white font-black text-xs">Total Tuition Investment:</span>
                                              <span className="text-slate-900 dark:text-white font-black text-base">₹{calc.finalPrice.toLocaleString('en-IN')}</span>
                                            </div>
                                          </div>
                                        );
                                      }

                                      if (activePlanData.id === 'elite') {
                                        return (
                                          <div className="p-3 rounded-xl bg-gradient-to-br from-[#0B1229] to-[#1E2A5A] text-white text-xs space-y-1.5 animate-slideFade">
                                            <div className="flex justify-between items-center">
                                              <span className="text-slate-300 font-semibold">Hourly Rate:</span>
                                              <span className="font-black text-base text-amber-400">{formatHourlyRate(calc.finalPrice, selectedOption.days, selectedOption.hours)}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-slate-300">
                                              <span className="font-semibold">Estimated Monthly Fee:</span>
                                              <span className="font-extrabold text-white">₹{calc.finalPrice.toLocaleString('en-IN')}/month</span>
                                            </div>
                                            <div className="flex justify-between items-center text-slate-300">
                                              <span className="font-semibold">Schedules per Month:</span>
                                              <span className="font-extrabold text-white">{calc.totalClasses} classes</span>
                                            </div>
                                            <div className="pt-1.5 border-t border-white/10 flex justify-between items-center">
                                              <span className="font-black text-xs">Cost Per Class:</span>
                                              <span className="font-black text-sm text-white">₹{calc.costPerClass} / Class</span>
                                            </div>
                                          </div>
                                        );
                                      }

                                      return null;
                                    }
                                  })()}
                                <button
                                  type="button"
                                  onClick={() => handleChoosePlan(activePlanData)}
                                  disabled={!selectedOption}
                                  className="w-full flex h-10 items-center justify-center gap-2 rounded-xl font-black text-xs transition-all duration-300 bg-slate-900 text-white hover:bg-black dark:bg-blue-600 dark:hover:bg-blue-500 dark:ring-1 dark:ring-blue-400/40 active:scale-[0.98] shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  Choose This Plan
                                </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </motion.div>
                      );
                    })()
                  )}
                </AnimatePresence>,
                document.body
                )}

                {/* Class Timing: shown once a plan is chosen, so the time ranges match its hours per class */}
                {form.planType && (() => {
                  const hours = form.hoursPerDay || 1.5;
                  const customOpen = showCustomTime || (!!form.startTime && !PRESET_START_TIMES.includes(form.startTime));
                  const chosenDays = dayOptions
                    .filter((day) => form.preferredDays.includes(day))
                    .map((day) => day.slice(0, 3))
                    .join(", ");
                  const timingError = getTimingError(form);

                  const chooseStart = (start) => {
                    setForm((prev) =>
                      start
                        ? { ...prev, classTimingType: "Fixed Timing", ...getFixedTimingFields(start, prev.hoursPerDay) }
                        : { ...prev, classTimingType: "Fixed Timing", startTime: "", endTime: "", classTimingSlot: "", classDuration: "" }
                    );
                    setErrors((prev) => ({ ...prev, classTiming: "" }));
                  };

                  return (
                    <motion.div
                      variants={itemVariants}
                      className={`mt-12 rounded-3xl border bg-white/90 dark:bg-slate-900/80 backdrop-blur-md p-6 md:p-8 shadow-xl dark:shadow-none transition-colors ${
                        errors.classTiming ? "border-red-400" : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h4 className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                          <Clock className="h-5 w-5 text-blue-600" />
                          Class Timing <span className="text-red-500">*</span>
                        </h4>
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                          {hours} Hr per class
                        </span>
                      </div>

                      <div className="mt-5 space-y-4">
                        {TIMING_GROUPS.map((group) => (
                          <div key={group.label}>
                            <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
                              {group.label}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {group.starts.map((start) => {
                                const active = !customOpen && form.startTime === start;
                                return (
                                  <button
                                    type="button"
                                    key={start}
                                    onClick={() => {
                                      setShowCustomTime(false);
                                      chooseStart(start);
                                    }}
                                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                                      active
                                        ? "bg-blue-600 text-white border-blue-600 shadow-sm scale-[1.02]"
                                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                                    }`}
                                  >
                                    {formatSlotLabel(start, hours)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}

                        <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                          {customOpen ? (
                            <div className="flex flex-wrap items-end gap-3">
                              <div>
                                <label htmlFor="customStartTime" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                                  Other start time
                                </label>
                                <input
                                  id="customStartTime"
                                  type="time"
                                  step="900"
                                  value={form.startTime || ""}
                                  onChange={(e) => chooseStart(e.target.value)}
                                  className="rounded-xl border border-slate-300 dark:border-slate-600 p-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                              </div>
                              {form.startTime && form.endTime && (
                                <p className="pb-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  Ends at {formatTime12Hr(form.endTime)} ({hours} Hr)
                                </p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setShowCustomTime(true)}
                              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              + None of these? Enter another time
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Live summary of the schedule, so the choice is always visible before submitting */}
                      <div
                        className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 text-xs font-bold ${
                          timingError
                            ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-300"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                        }`}
                      >
                        {timingError ? (
                          <Info className="h-4 w-4 shrink-0 mt-0.5" />
                        ) : (
                          <Calendar className="h-4 w-4 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider opacity-70">Your class schedule</p>
                          <p className="mt-1 text-sm font-black">
                            {chosenDays || "Days not selected yet"}
                            {" · "}
                            {form.startTime && form.endTime
                              ? `${formatTime12Hr(form.startTime)} – ${formatTime12Hr(form.endTime)}`
                              : "Start time not picked yet"}
                          </p>
                        </div>
                      </div>

                      {errors.classTiming && (
                        <p data-field-error className="mt-3 text-xs font-bold text-red-600">{errors.classTiming}</p>
                      )}
                    </motion.div>
                  );
                })()}

                {/* Summary: everything the parent has chosen, in one place, right before they submit */}
                {form.planType && (() => {
                  const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? "" : "s"}`;
                  const isOnline = form.preferredMode.startsWith("Online");
                  const days = dayOptions
                    .filter((day) => form.preferredDays.includes(day))
                    .map((day) => day.slice(0, 3))
                    .join(", ");
                  const time = form.startTime && form.endTime
                    ? `${formatTime12Hr(form.startTime)} – ${formatTime12Hr(form.endTime)}`
                    : "";
                  const address = [form.houseDetails, form.address || form.placeLabel, form.pincode]
                    .map((part) => String(part || "").trim())
                    .filter(Boolean)
                    .join(", ");
                  const planTitle = PLANS.find((p) => p.id === form.planType)?.title || form.planType;
                  const chip = "rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-bold text-blue-700 dark:border-slate-600 dark:bg-slate-900 dark:text-blue-300";
                  const pending = "rounded-lg border border-dashed border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-300";
                  const sectionCls = "border-t border-indigo-200/80 pt-4 dark:border-slate-700";
                  const heading = "mb-2 text-[11px] font-black uppercase tracking-wider text-slate-400";
                  const linkCls = "text-xs font-bold text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-300 dark:hover:text-white cursor-pointer";
                  const row = (label, value) => (
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3 text-sm">
                      <span className="w-28 shrink-0 text-xs font-bold text-slate-400 sm:pt-0.5">{label}</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 break-words">{value}</span>
                    </div>
                  );
                  const goTo = (targetStep) => {
                    setStep(targetStep);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  };

                  return (
                    <motion.div variants={itemVariants} className="mt-12">
                      <h4 className="text-2xl font-black text-slate-900 dark:text-white">Summary &amp; Quotation</h4>
                      <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                        Everything you have chosen, with an approximate fee estimate. Please check it before submitting.
                      </p>

                      <div className="mt-4 space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 md:p-6 dark:border-slate-700 dark:bg-slate-800/60">
                        {/* Parent & address */}
                        <div>
                          <div className="flex items-center justify-between gap-3">
                            <p className={heading}>Parent details</p>
                            <button type="button" onClick={() => goTo(1)} className={linkCls}>Edit</button>
                          </div>
                          <div className="space-y-1.5">
                            {row("Name", form.parentName || "—")}
                            {row("Phone", form.phone || "—")}
                            {form.whatsappSameAsPhone === false && form.whatsapp && row("WhatsApp", form.whatsapp)}
                            {form.email && row("Email", form.email)}
                            {row("Address", address || "—")}
                          </div>
                        </div>

                        {/* Students */}
                        <div className={sectionCls}>
                          <div className="flex items-center justify-between gap-3">
                            <p className={heading}>{form.wards.length > 1 ? `Students (${form.wards.length})` : "Student"}</p>
                            <button type="button" onClick={() => goTo(2)} className={linkCls}>Edit</button>
                          </div>
                          <div className="space-y-3">
                            {form.wards.map((ward, i) => (
                              <div key={i} className="space-y-1.5">
                                <p className="text-sm font-black text-slate-800 dark:text-slate-100">
                                  {ward.studentName || `Student ${i + 1}`}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {ward.classGrade && <span className={chip}>{ward.classGrade}</span>}
                                  {ward.curriculum && <span className={chip}>{ward.curriculum}</span>}
                                  {ward.subjectsNeeded?.length > 0 && (
                                    <span className={chip}>{ward.subjectsNeeded.join(", ")}</span>
                                  )}
                                </div>
                                {ward.specialNeeds?.trim() && (
                                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Tutor wanted: {ward.specialNeeds.trim()}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Tutor preferences */}
                        <div className={sectionCls}>
                          <p className={heading}>Tutor preferences</p>
                          <div className="flex flex-wrap gap-2">
                            {form.preferredMode
                              ? <span className={chip}>{isOnline ? "💻 Online live tuition" : "🏠 Home / in-person tuition"}</span>
                              : <span className={pending}>Mode not chosen yet</span>}
                            {form.preferredGender
                              ? <span className={chip}>{form.preferredGender === "Flexible" ? "🤝 Any gender tutor" : `${form.preferredGender} tutor`}</span>
                              : <span className={pending}>Tutor gender not chosen yet</span>}
                          </div>
                        </div>

                        {/* Plan & schedule */}
                        <div className={sectionCls}>
                          <div className="flex items-center justify-between gap-3">
                            <p className={heading}>
                              Plan &amp; schedule · <span className="text-slate-600 dark:text-slate-300">{planTitle}</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                handleChangePlan();
                                document.getElementById("plan-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                              }}
                              className={linkCls}
                            >
                              Change Plan
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className={chip}>{plural(form.daysPerWeek, "day")} / week</span>
                            <span className={chip}>{plural(form.hoursPerDay, "hour")} / class</span>
                            {days ? <span className={chip}>📅 {days}</span> : <span className={pending}>Days not selected yet</span>}
                            {time ? <span className={chip}>🕒 {time}</span> : <span className={pending}>Start time not picked yet</span>}
                          </div>
                        </div>

                        {/* Fee */}
                        <div className={sectionCls}>
                          <p className={heading}>Fee estimate</p>
                          <div className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {form.wards.length > 1 && form.wards.map((ward, i) => (
                              <div key={i} className="flex justify-between gap-3">
                                <span>{ward.studentName || `Student ${i + 1}`}</span>
                                <span className="font-bold text-slate-800 dark:text-slate-100">{formatFee(form.studentFees?.[i] ?? null)}</span>
                              </div>
                            ))}
                            {form.planType === "foundation" && form.discount > 0 && (
                              <div className="flex justify-between gap-3 text-emerald-700 dark:text-emerald-400">
                                <span>Plan discount (18%)</span>
                                <span className="font-bold">-₹{form.discount.toLocaleString("en-IN")}</span>
                              </div>
                            )}
                            {form.siblingDiscount > 0 && (
                              <div className="flex justify-between gap-3 text-emerald-700 dark:text-emerald-400">
                                <span>Sibling concession ({form.siblingConcessionPercent}%)</span>
                                <span className="font-bold">-₹{form.siblingDiscount.toLocaleString("en-IN")}</span>
                              </div>
                            )}
                            {form.planType === "elite" && feeQuote?.ok && (
                              <div className="flex justify-between gap-3">
                                <span>Hourly rate</span>
                                <span className="font-bold text-slate-800 dark:text-slate-100">
                                  {formatHourlyRate(feeQuote.students[0].planPrice, form.daysPerWeek, form.hoursPerDay)}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="mt-2 flex items-end justify-between gap-3">
                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              Estimated monthly fee{form.wards.length > 1 ? ` (${form.wards.length} students)` : ""}
                            </p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white">
                              {formatFee(form.monthlyFees)}
                              <span className="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">/ month</span>
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })()}

                {/* Final Pricing Consent Declaration Checkbox at the end of Step 3 (Preference) */}
                <motion.div variants={itemVariants} className="mt-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-5 md:p-7 shadow-sm dark:shadow-none">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="pricingConsent"
                      checked={form.pricingConsent || false}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          pricingConsent: e.target.checked,
                        }))
                      }
                      className="mt-1 h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                      style={{ accentColor: "#2563eb" }}
                    />
                    <div className="flex-1">
                      <label
                        htmlFor="pricingConsent"
                        className="text-xs font-semibold text-slate-700 leading-relaxed cursor-pointer select-none block"
                      >
                        Fee is an estimate and may change after the demo on Transport connectivity, Student basics &amp; Parent's Special Requirement. <span className="text-red-500">*</span>
                      </label>
                      {errors.pricingConsent && (
                        <p data-field-error className="mt-1.5 text-xs font-bold text-red-600 flex items-center gap-1">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-600 animate-pulse" />
                          {errors.pricingConsent}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.section>
            )}

          </AnimatePresence>

          {recheckForm && <FormErrors messages={errorList} />}

          {message && (
            <div
              className={`mt-8 rounded-2xl px-5 py-4 text-sm font-bold flex items-center gap-2 ${message.toLowerCase().includes("success")
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50"
                : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/50"
                }`}
            >
              <Info className="h-5 w-5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-white/10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={prevStep}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-7 text-base font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </button>
            ) : (
              <div />
            )}

            {step < totalSteps ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-9 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-9 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
              >
                {submitting ? (
                  "Submitting..."
                ) : (
                  <>
                    Submit Enquiry <Check className="h-4.5 w-4.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
        </form>
        </div>
        </div>
      </div>
      {showDemoPreview && (
        <DemoParentDashboard
          onClose={() => setShowDemoPreview(false)}
          selectedPlan={form.planType || "advance"}
        />
      )}
      {showDashboardPopup && (
        <ParentDashboardPopup
          names={{ parentName: (form.parentName || "").trim(), studentName: (form.wards[0]?.studentName || "").trim() }}
          onClose={() => setShowDashboardPopup(false)}
        />
      )}
      </div>
      <SiteFooter city={selectedCity} />
      <FeedbackWidget
        source="parent-enquiry"
        contact={{ name: form.parentName, phone: form.phone }}
        step={step}
      />
    </div>
  );
}

function StepBox({ number, active, done, title, subtitle, icon: Icon }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[1.2rem] sm:rounded-[1.8rem] border p-2 sm:p-3.5 transition-all duration-300 flex items-center gap-2 sm:gap-3.5 cursor-default ${
        active
          ? "border-slate-900 dark:border-blue-700 bg-slate-900 dark:bg-slate-800 text-white shadow-lg shadow-slate-900/10 scale-[1.02]"
          : done
          ? "border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-850 dark:text-emerald-300"
          : "border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/60 backdrop-blur-md text-slate-500 dark:text-slate-400 shadow-sm hover:border-slate-300 dark:hover:border-slate-600"
      }`}
    >
      {active && (
        <div className="absolute top-0 right-0 h-16 w-16 rounded-full bg-blue-500/15 blur-xl pointer-events-none" />
      )}
      <div
        className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl transition-all duration-300 ${
          active
            ? "bg-blue-600 text-white font-extrabold"
            : done
            ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300"
            : "bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-400"
        }`}
      >
        {done ? <Check className="h-4.5 w-4.5 sm:h-5 sm:w-5" /> : Icon ? <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" /> : <span>{number}</span>}
      </div>
      <div className="hidden sm:block">
        <p className="text-[9px] font-black uppercase tracking-wider opacity-60">
          {done ? "Completed" : active ? "In Progress" : "Pending"}
        </p>
        <p className="text-sm font-black tracking-tight">{title}</p>
      </div>
    </div>
  );
}

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div className="mb-7">
      <p className="mb-1.5 text-sm font-bold text-blue-700 dark:text-blue-300">{eyebrow}</p>
      <h2 style={DISPLAY_FONT} className="text-[1.75rem] font-semibold leading-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

// max = how many chips of the group can be chosen at once
const TUTOR_TRAIT_GROUPS = [
  {
    label: "Secondary language tutor speaks in",
    hint: "Choose one",
    icon: "🗣️",
    options: ["Tamil", "Malayalam", "Telugu", "Kannada", "Hindi", "Marathi"],
    suffix: " speaking",
    max: 1,
  },
  {
    label: "Teaching style",
    hint: "Choose up to two",
    icon: "✨",
    options: ["Patient", "Strict", "Friendly", "Experienced", "Exam focused", "Good with young kids"],
    suffix: "",
    max: 2,
  },
];

// A group's chips as they are saved ("Tamil speaking", "Patient")
const traitsOfGroup = (group) => group.options.map((option) => `${option}${group.suffix}`);

// The picks and the note as one line, the text the backend stores
const tutorWantedText = (traits, note) =>
  [...traits, String(note || "").trim()].filter(Boolean).join(", ");

// Keeps each group within its limit, earliest picks first
function limitTutorTraits(traits) {
  const counts = new Map();
  return traits.filter((trait) => {
    const group = TUTOR_TRAIT_GROUPS.find((g) => traitsOfGroup(g).includes(trait));
    if (!group) return true;
    counts.set(group, (counts.get(group) || 0) + 1);
    return counts.get(group) <= group.max;
  });
}

// A draft saved before the limits can hold more picks than are allowed now
function withTutorTraitLimits(ward) {
  if (!Array.isArray(ward?.tutorTraits)) return ward;
  const tutorTraits = limitTutorTraits(ward.tutorTraits);
  if (tutorTraits.length === ward.tutorTraits.length) return ward;
  return { ...ward, tutorTraits, specialNeeds: tutorWantedText(tutorTraits, ward.tutorNote) };
}

// "What type of tutor do you want?" as quick-pick chips plus a short note.
// The picks and the note are joined into ward.specialNeeds ("Tamil speaking, Patient, ..."),
// the one field the backend stores, so admins see the same text as before.
function TutorTypePicker({ ward, onChange }) {
  const traits = Array.isArray(ward.tutorTraits) ? ward.tutorTraits : [];
  // Drafts from before the chips keep their typed text as the note
  const note = ward.tutorNote ?? (Array.isArray(ward.tutorTraits) ? "" : ward.specialNeeds || "");

  const save = (nextTraits, nextNote) =>
    onChange({
      tutorTraits: nextTraits,
      tutorNote: nextNote,
      specialNeeds: tutorWantedText(nextTraits, nextNote),
    });

  const pickedIn = (group) => traits.filter((t) => traitsOfGroup(group).includes(t));

  const toggle = (group, trait) => {
    if (traits.includes(trait)) return save(traits.filter((t) => t !== trait), note);
    const picked = pickedIn(group);
    if (picked.length < group.max) return save([...traits, trait], note);
    // One choice only: the new pick takes the place of the old one.
    // More than one: the group is full until a pick is removed (those chips are disabled).
    if (group.max === 1) save(traits.map((t) => (t === picked[0] ? trait : t)), note);
  };

  return (
    <div className="md:col-span-2 rounded-[1.8rem] border border-slate-200 bg-slate-50/60 p-5 md:p-6 dark:border-slate-700 dark:bg-slate-800/40">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-black text-slate-800 dark:text-slate-100">What type of tutor do you want?</p>
        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300">
          Optional
        </span>
      </div>
      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
        Tap what matters most to you. We use it to shortlist the right tutor.
      </p>

      <div className="mt-4 space-y-4">
        {TUTOR_TRAIT_GROUPS.map((group) => {
          // Full = no more picks until one is removed (a one-choice group swaps instead)
          const full = group.max > 1 && pickedIn(group).length >= group.max;
          return (
            <div key={group.label} role="group" aria-label={`${group.label}. ${group.hint}.`}>
              <p className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <span>
                  <span aria-hidden="true" className="mr-1">{group.icon}</span>
                  {group.label}
                </span>
                <span className="font-bold normal-case tracking-normal text-slate-500 dark:text-slate-400">
                  {full ? `${group.max} chosen. Tap one to remove it.` : group.hint}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const trait = `${option}${group.suffix}`;
                  const on = traits.includes(trait);
                  const blocked = full && !on;
                  return (
                    <button
                      type="button"
                      key={trait}
                      aria-pressed={on}
                      disabled={blocked}
                      onClick={() => toggle(group, trait)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        on
                          ? "cursor-pointer border-blue-700 bg-blue-700 text-white shadow-sm dark:border-blue-500 dark:bg-blue-600"
                          : blocked
                            ? "cursor-not-allowed border-slate-200 bg-white text-slate-600 opacity-45 dark:border-slate-600 dark:bg-slate-900/60 dark:text-slate-200"
                            : "cursor-pointer border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-700 dark:border-slate-600 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-white"
                      }`}
                    >
                      {on && <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />}
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div>
          <label className="mb-2 block text-[11px] font-black uppercase tracking-wider text-slate-400">
            <span aria-hidden="true" className="mr-1">📝</span>
            Anything else?
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => save(traits, e.target.value)}
            maxLength={200}
            placeholder="E.g. can also help with homework, knows the ICSE syllabus well"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/25 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>
    </div>
  );
}

function ErrorText({ message }) {
  if (!message) return null;

  return (
    <p data-field-error className="mt-2 text-xs font-bold text-red-600 flex items-center gap-1">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-600" />
      {message}
    </p>
  );
}

function Input({ label, error, icon: Icon, ...props }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-slate-800 dark:text-slate-100">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute left-4.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none z-10 transition-colors duration-200">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <input
          {...props}
          className={`h-14 w-full rounded-2xl border bg-slate-50/70 dark:bg-slate-950/50 text-[15px] font-semibold placeholder:font-medium placeholder:text-slate-400 outline-none transition hover:border-slate-300 dark:hover:border-white/20 focus:ring-4 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 ${
            Icon ? "pl-12 pr-5" : "px-5"
          } ${
            error
              ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100 dark:border-rose-500/50 dark:focus:ring-rose-500/20"
              : "border-slate-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-100 dark:focus:ring-blue-500/20"
          }`}
        />
      </div>
      <ErrorText message={error} />
    </div>
  );
}

function TextArea({ label, error, icon: Icon, ...props }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-slate-800 dark:text-slate-100">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute left-4.5 top-4.5 text-slate-400 dark:text-slate-500 pointer-events-none z-10">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <textarea
          {...props}
          className={`min-h-[120px] w-full rounded-2xl border bg-slate-50/70 dark:bg-slate-950/50 text-[15px] font-semibold placeholder:font-medium placeholder:text-slate-400 outline-none transition hover:border-slate-300 dark:hover:border-white/20 focus:ring-4 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 ${
            Icon ? "pl-12 pr-5 pt-3.5" : "px-5 py-4"
          } ${
            error
              ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100 dark:border-rose-500/50 dark:focus:ring-rose-500/20"
              : "border-slate-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-100 dark:focus:ring-blue-500/20"
          }`}
        />
      </div>
      <ErrorText message={error} />
    </div>
  );
}

function SelectBox({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select",
  error,
  icon: Icon,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-slate-800 dark:text-slate-100">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute left-4.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none z-10">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <select
          name={name}
          value={value}
          onChange={onChange}
          className={`h-14 w-full rounded-2xl border bg-slate-50/70 dark:bg-slate-950/50 text-[15px] font-semibold placeholder:font-medium placeholder:text-slate-400 outline-none transition hover:border-slate-300 dark:hover:border-white/20 appearance-none focus:ring-4 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 ${
            Icon ? "pl-12 pr-10" : "pl-5 pr-10"
          } ${
            error
              ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100 dark:border-rose-500/50 dark:focus:ring-rose-500/20"
              : "border-slate-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-100 dark:focus:ring-blue-500/20"
          }`}
        >
          <option value="" className="dark:bg-slate-950 dark:text-white">{placeholder}</option>

          {options.map((option) => (
            <option key={option} value={option} className="dark:bg-slate-950 dark:text-white">
              {option}
            </option>
          ))}
        </select>
        <div className="absolute right-4.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500 z-10">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>
      <ErrorText message={error} />
    </div>
  );
}

function SubjectsMultiSelect({
  label,
  options,
  selectedValues = [],
  onChange,
  error,
}) {
  const [othersOpen, setOthersOpen] = useState(false);
  const [otherText, setOtherText] = useState("");
  const knownValues = options.map((o) => o.value);
  // Subjects typed in through "+ Others" (or saved earlier under a name not in the list)
  const customValues = selectedValues.filter((v) => !knownValues.includes(v));

  const handleToggle = (value) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter((v) => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const addOther = () => {
    const name = otherText.trim().replace(/\s+/g, " ");
    if (!name) return;
    const match = options.find(
      (o) => o.label.toLowerCase() === name.toLowerCase() || o.value.toLowerCase() === name.toLowerCase()
    );
    const value = match ? match.value : name;
    if (!selectedValues.some((v) => v.toLowerCase() === value.toLowerCase())) {
      onChange([...selectedValues, value]);
    }
    setOtherText("");
    setOthersOpen(false);
  };

  const chipBase =
    "rounded-xl border px-4 py-2 text-sm font-bold transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
  const chipOff =
    "border-indigo-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-700 dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-white";
  const chipOn = "border-blue-700 bg-blue-700 text-white shadow-sm dark:border-blue-500 dark:bg-blue-600";

  return (
    <div className="md:col-span-2">
      <label className="mb-2.5 block text-sm font-bold text-slate-700 dark:text-slate-200">
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = selectedValues.includes(option.value);
          return (
            <button
              type="button"
              key={option.value}
              aria-pressed={checked}
              onClick={() => handleToggle(option.value)}
              className={`${chipBase} ${checked ? chipOn : chipOff}`}
            >
              {option.label}
            </button>
          );
        })}

        {customValues.map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed="true"
            onClick={() => handleToggle(value)}
            title="Remove"
            className={`${chipBase} ${chipOn} inline-flex items-center gap-1.5`}
          >
            {value}
            <span aria-hidden="true" className="text-xs opacity-80">✕</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setOthersOpen((o) => !o)}
          aria-expanded={othersOpen}
          className={`${chipBase} border-dashed border-indigo-300 bg-transparent text-slate-500 hover:border-blue-400 hover:text-blue-700 dark:border-slate-500 dark:text-slate-300 dark:hover:text-white`}
        >
          + Others
        </button>
      </div>

      {othersOpen && (
        <div className="mt-3 flex flex-wrap items-center gap-2 animate-slideFade">
          <input
            type="text"
            autoFocus
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addOther();
              }
            }}
            placeholder="Type the subject, e.g. German"
            maxLength={40}
            className="h-10 flex-1 min-w-[12rem] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={addOther}
            disabled={!otherText.trim()}
            className="h-10 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Add
          </button>
        </div>
      )}

      <ErrorText message={error} />
    </div>
  );
}
