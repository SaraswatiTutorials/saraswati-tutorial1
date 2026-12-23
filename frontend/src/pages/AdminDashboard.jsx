import React, { useEffect, useMemo, useState, useRef, useDeferredValue } from "react";
import { useTheme } from "../context/ThemeContext";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  FileText,
  Mail,
  Calendar,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  CalendarClock,
  Trophy,
  Search,
  Filter,
  Plus,
  Bell,
  RefreshCw,
  LogOut,
  Trash2,
  Edit,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  User,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  Lock,
  Unlock,
  Building2,
  Check,
  X,
  FileDown,
  Award,
  Settings,
  CreditCard,
  Activity,
  Globe,
  Laptop,
  Smartphone,
  Tablet,
  Eye,
  MousePointerClick,
  ExternalLink,
  FileCheck2,
  BarChart3,
  ClipboardCheck,
  Inbox,
  Archive,
  RotateCcw,
  MessageSquare,
  UserPlus,
  UserMinus,
  PhoneCall,
  StickyNote,
  UsersRound,
} from "lucide-react";
import { API_BASE } from "../config";
import { FEEDBACK_CATEGORY_LABELS, FEEDBACK_SOURCE_LABELS, FEEDBACK_STATUSES } from "../data/feedbackConfig";
import FeedbackCard from "../components/admin/FeedbackCard";
import ThemeToggle from "../components/ThemeToggle";
import AdminLayout from "../components/admin/AdminLayout";
import EditLeadModal from "../components/admin/EditLeadModal";
import SignedAgreements from "../components/admin/SignedAgreements";
import PartialDrafts from "../components/admin/PartialDrafts";
import TutorVerification from "../components/admin/TutorVerification";
import SameStudentPanel from "../components/admin/SameStudentPanel";
import { findSameStudentGroups, groupsByLeadId } from "../utils/sameStudent";
import HumanInteraction, { HUMAN_TABS, useHumanInteraction } from "../components/admin/HumanInteraction";
import { formatClassTimeRange, formatTime12, classTimeError, logMinutes, formatHours, plannedClassMinutes } from "../utils/classTime";
import TimeInput12 from "../components/TimeInput12";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReChartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend as ReChartsLegend,
  BarChart,
  Bar
} from "recharts";

// The map library is only downloaded when the Location Map page is opened
const LocationMap = React.lazy(() => import("../components/admin/LocationMap"));

// Header title and breadcrumb section for each sidebar page (keys = currentMainTab values)
const ADMIN_PAGES = {
  leads: { title: "Parent Leads", section: "Lead Stages" },
  tutors: { title: "Tutors", section: "Tutors" },
  partialTutors: { title: "Partial Forms", section: "Tutors" },
  agreements: { title: "Signed Agreements", section: "Tutors" },
  verification: { title: "Tutor Verification", section: "Tutors" },
  tutorDrafts: { title: "Tutor Drafts", section: "Tutors" },
  attendance: { title: "Attendance & Class Tracking", section: "Operations" },
  analytics: { title: "Analytics & Visitor Insights", section: "Insights" },
  locations: { title: "Location Map", section: "Insights" },
  feedback: { title: "Feedback", section: "Insights" },
  humanSlots: { title: "Slots: tutor chosen", section: "Human interaction" },
  humanFiles: { title: "Sent screenshot / PDF", section: "Human interaction" },
  humanFloods: { title: "4+ messages, no reply", section: "Human interaction" },
  humanChecked: { title: "Files checked", section: "Human interaction" },
  tncAcceptances: { title: "T&C Acceptances", section: "Compliance" },
  account: { title: "Change Password", section: "Account" },
};

const CARD_BATCH_SIZE = 10;
const BROADCAST_LOG_PAGE_SIZE = CARD_BATCH_SIZE;

const LEAD_STATUSES = [
  "New Lead",
  "Lead Posted",
  "Fees Finalized",
  "Demo Scheduled",
  "Demo Cancelled",
  "Feedback Pending",
  "Enrolled",
  "Rejected",
];

// The admin's phone follow-up on a lead. Must match backend/utils/callFollowUp.js.
const CALL_STATUSES = [
  "Not Called",
  "Call Done",
  "Not Picked Up",
  "Call Back Later",
  "Switched Off",
  "Wrong Number",
];
// Colour of each, as a key of STATUS_SELECT_TONES.
const CALL_STATUS_TONES = {
  "Not Called": "slate",
  "Call Done": "emerald",
  "Not Picked Up": "orange",
  "Call Back Later": "yellow",
  "Switched Off": "red",
  "Wrong Number": "red",
};
const NOTE_MAX_LENGTH = 2000;

// The lead stages, grouped into the four steps of the admission pipeline.
// A lead filter is "All Leads", one stage name, or "phase:<key>" for a whole group.
const LEAD_PHASES = [
  {
    key: "open", label: "New & in progress", short: "New & in progress", icon: Sparkles,
    stages: ["New Lead", "Lead Posted", "Fees Finalized"],
    dot: "bg-indigo-500", bar: "bg-indigo-500", soft: "bg-indigo-50 dark:bg-indigo-500/10", text: "text-indigo-700 dark:text-indigo-300",
    ring: "ring-indigo-500/30 border-indigo-400 dark:border-indigo-500",
  },
  {
    key: "demo", label: "Demo stage", short: "Demo stage", icon: CalendarClock,
    stages: ["Demo Scheduled", "Demo Cancelled", "Feedback Pending"],
    dot: "bg-amber-500", bar: "bg-amber-500", soft: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-700 dark:text-amber-300",
    ring: "ring-amber-500/30 border-amber-400 dark:border-amber-500",
  },
  {
    key: "converted", label: "Converted", short: "Converted", icon: Trophy,
    stages: ["Enrolled"],
    dot: "bg-emerald-500", bar: "bg-emerald-500", soft: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300",
    ring: "ring-emerald-500/30 border-emerald-400 dark:border-emerald-500",
  },
  {
    key: "lost", label: "Rejected", short: "Rejected", icon: XCircle,
    stages: ["Rejected"],
    dot: "bg-rose-500", bar: "bg-rose-500", soft: "bg-rose-50 dark:bg-rose-500/10", text: "text-rose-700 dark:text-rose-300",
    ring: "ring-rose-500/30 border-rose-400 dark:border-rose-500",
  },
];

// The "Lead stages" period: leads that came in this week (from Monday), this month, this year, or all.
const STAGE_PERIODS = [
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];
function stagePeriodStart(period, now = new Date()) {
  if (period === "all") return null;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (period === "week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (period === "month") d.setDate(1);
  if (period === "year") d.setMonth(0, 1);
  return d;
}

function leadMatchesFilter(status, filter) {
  if (filter === "All Leads") return true;
  if (filter.startsWith("phase:")) {
    const phase = LEAD_PHASES.find((p) => p.key === filter.slice(6));
    return Boolean(phase && phase.stages.includes(status));
  }
  return status === filter;
}

const emptyTutor = {
  name: "",
  email: "",
  subject: "",
  qualification: "",
  location: "",
  experience: "",
  price: "",
  about: "",
  photo: "",
  phone: "",
  category: "",
  mode: "",
  whatsapp: "",
  gender: "Male",
  dob: "",
  city: "Bangalore",
  area: "",
  fullAddress: "",
  pincode: "",
  grades: [],
  boards: [],
  subjects: [],
  timings: [],
  maxTravelDistance: "10 km",
  availabilityStatus: "Available",
};

function normalizeLeadStatus(status) {
  if (!status || status === "New") return "New Lead";
  if (status === "Contacted") return "Fees Finalized";
  if (status === "Assigned") return "Demo Scheduled";
  if (status === "Closed" || status === "Won") return "Enrolled"; // Won and Lost were merged into Enrolled and Rejected
  if (status === "Lost") return "Rejected";
  return status;
}

function formatSubmittedDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  const datePart = date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const timePart = date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${datePart} | ${timePart}`;
}

function getClassDuration(parentEnquiry) {
  return (
    parentEnquiry?.classDuration ||
    parentEnquiry?.duration ||
    parentEnquiry?.preferredClassDuration ||
    parentEnquiry?.tuitionDuration ||
    parentEnquiry?.preference?.classDuration ||
    parentEnquiry?.preferences?.classDuration ||
    "Not provided"
  );
}

const WEEKDAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

// Days in week order (Monday first), whatever order they were ticked in.
function getPreferredDays(days) {
  if (Array.isArray(days) && days.length > 0) {
    const rank = (d) => {
      const i = WEEKDAY_ORDER.findIndex((w) => String(d).toLowerCase().startsWith(w.slice(0, 3)));
      return i === -1 ? WEEKDAY_ORDER.length : i;
    };
    return [...days].sort((a, b) => rank(a) - rank(b)).join(", ");
  }
  if (typeof days === "string" && days.trim()) return days;
  return "Not provided";
}

// "5:00 PM – 6:00 PM · Fixed Timing": the class time once, with the kind of timing.
function getClassTime(p) {
  const time =
    p?.classTimingSlot ||
    (p?.startTime && p?.endTime
      ? formatClassTimeRange(p.startTime, p.endTime) || `${p.startTime} – ${p.endTime}`
      : p?.preferredTime && !p.preferredTime.includes("Days")
        ? p.preferredTime
        : "Flexible / Any Slot");
  return p?.classTimingType && !time.includes(p.classTimingType) ? `${time} · ${p.classTimingType}` : time;
}

function getSubjects(subjects) {
  if (Array.isArray(subjects) && subjects.length > 0) return subjects.join(", ");
  if (typeof subjects === "string" && subjects.trim()) return subjects;
  return "Not provided";
}

function isOnlineLead(parentEnquiry) {
  return String(parentEnquiry?.preferredMode || "")
    .toLowerCase()
    .includes("online");
}

function getLeadLocation(parentEnquiry) {
  return (
    parentEnquiry?.area ||
    parentEnquiry?.location ||
    parentEnquiry?.locality ||
    ""
  );
}

// ── Display-only duplicate handling ──────────────────────────────────────────
// The same person saved more than once is shown as ONE card. Nothing is deleted:
// the extra records stay in the database and are only left out of the lists.
//   Lead  = same phone (last 10 digits) + same student name(s)
//   Tutor = same phone (last 10 digits) + same name
// Records that only share a REQ ID / tutor code are different people and stay visible.
// The same rules are applied by GET /parent-enquiries/dashboard-counts.
function lastTenDigits(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

function leadDuplicateKey(lead) {
  const phone = lastTenDigits(lead?.phone);
  const students = (lead?.wards || [])
    .map((ward) => String(ward?.studentName || "").trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|");
  return phone && students ? `${phone}#${students}` : "";
}

// A search that looks like a tutor ID: "TUT0192", "tut 192", "TUT-0192".
// Returns the number (192), or null when the text isn't a tutor ID.
function tutorCodeQuery(text) {
  const m = String(text || "").trim().match(/^tut[\s-]*0*(\d{1,6})$/i);
  return m ? Number(m[1]) : null;
}

// Whether a tutor's ID has that number ("TUT0192" and older "TUT-192" both have 192).
function tutorCodeIs(code, number) {
  const m = String(code || "").match(/(\d+)\s*$/);
  return !!m && Number(m[1]) === number;
}

function tutorDuplicateKey(tutor) {
  const phone = lastTenDigits(tutor?.phone);
  const name = String(tutor?.name || "").trim().toLowerCase();
  return phone && name ? `${phone}#${name}` : "";
}

// Keeps one record per key: a preferred one if there is any, otherwise the newest.
// Returns the kept records in their original order, each with hiddenDuplicateCount.
function keepUniqueRecords(records, getKey, isPreferred) {
  const groups = new Map();
  for (const record of records) {
    const key = getKey(record);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }

  const hiddenIds = new Set();
  const hiddenCountById = new Map();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const keeper = [...group].sort(
      (a, b) =>
        Number(isPreferred(b)) - Number(isPreferred(a)) ||
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    )[0];
    for (const record of group) {
      if (record !== keeper) hiddenIds.add(record._id);
    }
    hiddenCountById.set(keeper._id, group.length - 1);
  }

  if (hiddenIds.size === 0) return records;

  return records
    .filter((record) => !hiddenIds.has(record._id))
    .map((record) =>
      hiddenCountById.has(record._id)
        ? { ...record, hiddenDuplicateCount: hiddenCountById.get(record._id) }
        : record
    );
}

const SAME_STUDENT_CHECKED_KEY = "adminSameStudentChecked";

function buildSearchText(parentEnquiry) {
  const wardTexts =
    parentEnquiry?.wards?.map((ward) =>
      [
        ward.studentName,
        ward.fullName,
        ward.schoolName,
        ward.classGrade,
        ward.curriculum,
        Array.isArray(ward.subjectsNeeded)
          ? ward.subjectsNeeded.join(" ")
          : ward.subjectsNeeded,
      ]
        .filter(Boolean)
        .join(" ")
    ) || [];

  return [
    parentEnquiry.parentName,
    parentEnquiry.name,
    parentEnquiry.phone,
    parentEnquiry.whatsapp,
    parentEnquiry.email,
    parentEnquiry.area,
    parentEnquiry.pincode,
    parentEnquiry.address,
    parentEnquiry.preferredMode,
    parentEnquiry.preferredGender,
    parentEnquiry.preferredTime,
    parentEnquiry.startTime,
    parentEnquiry.endTime,
    getClassDuration(parentEnquiry),
    ...wardTexts,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function buildSuggestionValues(parentEnquiries) {
  const values = [];

  parentEnquiries.forEach((p) => {
    values.push(p.parentName, p.name, p.phone, p.area, p.pincode, p.address);

    p.wards?.forEach((ward) => {
      values.push(
        ward.studentName,
        ward.fullName,
        ward.schoolName,
        ward.classGrade,
        ward.curriculum
      );

      if (Array.isArray(ward.subjectsNeeded)) {
        values.push(...ward.subjectsNeeded);
      } else {
        values.push(ward.subjectsNeeded);
      }
    });
  });

  return [...new Set(values.filter(Boolean).map((v) => String(v).trim()))];
}

// The dashboard is for viewing. Nobody sends WhatsApp or email to tutors or
// parents from here: invites go out automatically, the parent picks from the
// top 3, and the chosen tutor is told automatically. The Send WhatsApp /
// Send Email / Retry buttons are hidden unless VITE_DASHBOARD_CAN_SEND=true.
const DASHBOARD_CAN_SEND = String(import.meta.env.VITE_DASHBOARD_CAN_SEND || "").toLowerCase() === "true";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [parentEnquiries, setParentEnquiries] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [tutorDrafts, setTutorDrafts] = useState([]);
  const [tutorDraftSearch, setTutorDraftSearch] = useState("");
  const [expandedTutorDraftId, setExpandedTutorDraftId] = useState(null);
  const [tutors, setTutors] = useState([]);
  const [leadTab, setLeadTab] = useState("active");

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // Lists filter on a deferred copy so typing stays responsive with many records
  const deferredSearch = useDeferredValue(search);
  const [leadFilter, setLeadFilter] = useState("All Leads");
  const [stagePeriod, setStagePeriod] = useState("all"); // a key of STAGE_PERIODS
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [showParents, setShowParents] = useState(true);
  const [showTutors, setShowTutors] = useState(true);

  // Cards are drawn in batches so the page becomes usable quickly; search, filters and counts still use the full lists
  const [visibleLeadCount, setVisibleLeadCount] = useState(CARD_BATCH_SIZE);
  const [visibleTutorCount, setVisibleTutorCount] = useState(CARD_BATCH_SIZE);
  const [visibleDraftCount, setVisibleDraftCount] = useState(CARD_BATCH_SIZE);
  const [visibleTutorDraftCount, setVisibleTutorDraftCount] = useState(CARD_BATCH_SIZE);
  const [visibleTncRecordCount, setVisibleTncRecordCount] = useState(CARD_BATCH_SIZE);
  const [visibleTutorPanelCount, setVisibleTutorPanelCount] = useState(CARD_BATCH_SIZE);

  // True while only the quick first batch is on screen and the complete lists are still downloading
  const [showingFirstBatch, setShowingFirstBatch] = useState(false);
  const fullDataLoadedRef = useRef(false);
  const [fullDataLoaded, setFullDataLoaded] = useState(false);

  // Real totals from the server, shown on the stat cards until the complete lists have arrived
  const [dashboardCounts, setDashboardCounts] = useState(null);

  const [matchingLeadId, setMatchingLeadId] = useState(null);
  // Table rows whose full details are open
  const [expandedLeadIds, setExpandedLeadIds] = useState([]);
  const [expandedTutorIds, setExpandedTutorIds] = useState([]);
  const toggleExpanded = (setter, id) =>
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const [selectedTutorIds, setSelectedTutorIds] = useState([]);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastTemplate, setBroadcastTemplate] = useState(
    `Hello {{TutorName}}\n\nA new tuition opportunity is available.\n\nLocation:\n{{Location}}\n\nGrade:\n{{ParentGrade}}\n\nTiming:\n{{Timing}}\n\nRequirement ID:\n{{RequirementID}}\n\nReply YES if interested.`
  );
  const [broadcastLogs, setBroadcastLogs] = useState([]);
  const [hasMoreBroadcastLogs, setHasMoreBroadcastLogs] = useState(false);
  const loadingMoreBroadcastLogsRef = useRef(false);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [broadcastType, setBroadcastType] = useState("whatsapp");
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [whatsappTemplates, setWhatsappTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  const [editingLead, setEditingLead] = useState(null);
  // "Same Student" groups a team member has already looked at (kept in this browser)
  const [checkedSameIds, setCheckedSameIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(SAME_STUDENT_CHECKED_KEY) || "[]"));
    } catch {
      return new Set();
    }
  });
  const [rejectingLead, setRejectingLead] = useState(null); // asks why before a lead is marked Rejected
  const [editingTutor, setEditingTutor] = useState(null);
  const [editForm, setEditForm] = useState(emptyTutor);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTutor, setNewTutor] = useState(emptyTutor);

  const [currentMainTab, setCurrentMainTab] = useState("leads"); // a key of ADMIN_PAGES
  // Human interaction: green slots and red flags, kept fresh for the menu badges
  const human = useHumanInteraction();
  const humanTab = HUMAN_TABS.find((t) => t.page === currentMainTab);
  const [alerts, setAlerts] = useState([]);

  // T&C Acceptances state
  const [tncRecords, setTncRecords]         = useState([]);
  const [tncStats, setTncStats]             = useState({ totalAccepted: 0, totalDismissed: 0, total: 0 });
  const [tncFilter, setTncFilter]           = useState("all");  // "all" | "accepted" | "dismissed"
  const [tncLoading, setTncLoading]         = useState(false);

  // Feedback (from the parent enquiry and tutor registration forms)
  const [feedbackRecords, setFeedbackRecords] = useState([]);
  const [feedbackCounts, setFeedbackCounts]   = useState({ total: 0, "parent-enquiry": 0, "tutor-registration": 0 });
  const [feedbackFilter, setFeedbackFilter]   = useState("all"); // "all" | "parent-enquiry" | "tutor-registration"
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  // Stage of each issue, set from the admin panel: "all" | "open" (new + in progress) | a FEEDBACK_STATUSES key
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState("all");
  const [feedbackStatusCounts, setFeedbackStatusCounts] = useState({});
  const [feedbackOpen, setFeedbackOpen] = useState(0);        // not resolved, across both forms
  const [savingFeedbackId, setSavingFeedbackId] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const shownFeedback = useMemo(() => feedbackRecords.filter((r) => {
    const st = r.status || "new";
    if (feedbackStatusFilter === "all") return true;
    if (feedbackStatusFilter === "open") return st === "new" || st === "in-progress";
    return st === feedbackStatusFilter;
  }), [feedbackRecords, feedbackStatusFilter]);
  const [visibleFeedbackCount, setVisibleFeedbackCount] = useState(CARD_BATCH_SIZE);

  // Partial tutor forms (short sign-ups from /partial-verification)
  const [partialRecords, setPartialRecords] = useState([]);
  const [partialCounts, setPartialCounts] = useState({ total: 0, new: 0, contacted: 0, registered: 0 });
  const [partialFilter, setPartialFilter] = useState("all");
  const [partialLoading, setPartialLoading] = useState(false);
  const [visiblePartialCount, setVisiblePartialCount] = useState(CARD_BATCH_SIZE);
  const [partialSearch, setPartialSearch] = useState("");
  // Partial forms that were started but never submitted
  const [partialDrafts, setPartialDrafts] = useState([]);
  const [partialDraftsLoading, setPartialDraftsLoading] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("dismissedAlerts") || "[]");
    } catch {
      return [];
    }
  });
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);

  // States for tutor search panel tabs
  const [tutorPanelTab, setTutorPanelTab] = useState("matches"); // "matches" or "all"
  const [tutorSearchQuery, setTutorSearchQuery] = useState("");

  // States and helper functions for attendance tracking console
  const [attendanceLogs, setAttendanceLogs] = useState({});
  const [fetchingLogsLeadId, setFetchingLogsLeadId] = useState(null);

  const fetchLeadAttendanceLogs = async (leadId) => {
    if (!leadId) return;
    setFetchingLogsLeadId(leadId);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/attendance/logs/${leadId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAttendanceLogs(prev => ({
          ...prev,
          [leadId]: data.logs || [],
          [`${leadId}_meta`]: {
            cycles: data.cycles || [],
            studentCard: data.studentCard || null
          }
        }));
      }
    } catch (err) {
      console.error("Error fetching lead attendance logs:", err);
    } finally {
      setFetchingLogsLeadId(null);
    }
  };

  const fetchAlerts = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/attendance/admin-alerts`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAlerts(data.alerts || []);
      }
    } catch (err) {
      console.error("Error fetching admin alerts:", err);
    }
  };

  const dismissAlert = (alertId) => {
    const updated = [...dismissedAlerts, alertId];
    setDismissedAlerts(updated);
    localStorage.setItem("dismissedAlerts", JSON.stringify(updated));
  };

  // ── New-enquiry notifications ─────────────────────────────────────────
  // Enquiries submitted after "since" appear in the bell. "since" lives in this browser;
  // the first time it starts 24 hours back so old enquiries don't flood the bell.
  const ENQUIRY_ALERTS_SINCE_KEY = "adminEnquiryAlertsSince";
  const [enquiryAlertsSince, setEnquiryAlertsSince] = useState(() => {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    try {
      const saved = localStorage.getItem(ENQUIRY_ALERTS_SINCE_KEY);
      if (saved) return saved;
      localStorage.setItem(ENQUIRY_ALERTS_SINCE_KEY, dayAgo);
    } catch {}
    return dayAgo;
  });
  const markEnquiryAlertsSeen = () => {
    const now = new Date().toISOString();
    setEnquiryAlertsSince(now);
    try {
      localStorage.setItem(ENQUIRY_ALERTS_SINCE_KEY, now);
    } catch {}
  };

  // Newest few enquiries, re-checked every 2 minutes so new ones appear without a full refresh
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  useEffect(() => {
    const checkRecentEnquiries = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const token = localStorage.getItem("adminToken");
        const res = await fetch(`${API_BASE}/parent-enquiries?limit=${CARD_BATCH_SIZE}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) setRecentEnquiries(data);
      } catch {}
    };
    const intervalId = setInterval(checkRecentEnquiries, 2 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, []);

  const enquiryAlerts = useMemo(() => {
    const since = new Date(enquiryAlertsSince).getTime();
    const byId = new Map();
    [...recentEnquiries, ...parentEnquiries].forEach((e) => {
      if (e?._id && !byId.has(e._id)) byId.set(e._id, e);
    });
    return [...byId.values()]
      .filter((e) => e.createdAt && new Date(e.createdAt).getTime() > since)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((e) => {
        const students = (e.wards || [])
          .map((w) => `${w.studentName || "Student"}${w.classGrade ? ` (Class ${w.classGrade})` : ""}`)
          .join(", ");
        return {
          id: `enquiry-${e._id}`,
          type: "new_enquiry",
          severity: "info",
          leadId: e._id,
          message: `New enquiry from ${e.parentName || e.name || "a parent"}${students ? ` for ${students}` : ""} · ${formatSubmittedDate(e.createdAt)}`,
        };
      });
  }, [recentEnquiries, parentEnquiries, enquiryAlertsSince]);

  // ── New-feedback notifications ────────────────────────────────────────
  // Same idea as enquiries: feedback sent after "since" appears in the bell.
  const FEEDBACK_ALERTS_SINCE_KEY = "adminFeedbackAlertsSince";
  const [feedbackAlertsSince, setFeedbackAlertsSince] = useState(() => {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    try {
      const saved = localStorage.getItem(FEEDBACK_ALERTS_SINCE_KEY);
      if (saved) return saved;
      localStorage.setItem(FEEDBACK_ALERTS_SINCE_KEY, dayAgo);
    } catch {}
    return dayAgo;
  });
  const markFeedbackAlertsSeen = () => {
    const now = new Date().toISOString();
    setFeedbackAlertsSince(now);
    try {
      localStorage.setItem(FEEDBACK_ALERTS_SINCE_KEY, now);
    } catch {}
  };

  // Newest feedback, re-checked every 2 minutes like enquiries
  const [recentFeedback, setRecentFeedback] = useState([]);
  useEffect(() => {
    const checkRecentFeedback = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const token = localStorage.getItem("adminToken");
        const res = await fetch(`${API_BASE}/feedback?limit=20`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.records)) setRecentFeedback(data.records);
      } catch {}
    };
    const intervalId = setInterval(checkRecentFeedback, 2 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, []);

  const feedbackAlerts = useMemo(() => {
    const since = new Date(feedbackAlertsSince).getTime();
    const byId = new Map();
    [...recentFeedback, ...feedbackRecords].forEach((f) => {
      if (f?._id && !byId.has(f._id)) byId.set(f._id, f);
    });
    return [...byId.values()]
      .filter((f) => f.createdAt && new Date(f.createdAt).getTime() > since)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((f) => {
        const from = f.name || (f.source === "tutor-registration" ? "a tutor" : "a parent");
        const text = f.message?.length > 80 ? `${f.message.slice(0, 80)}…` : f.message;
        return {
          id: `feedback-${f._id}`,
          type: "new_feedback",
          severity: "info",
          message: `New feedback from ${from} (${FEEDBACK_SOURCE_LABELS[f.source] || f.source}) · ${FEEDBACK_CATEGORY_LABELS[f.category] || "Other"}: "${text}" · ${formatSubmittedDate(f.createdAt)}`,
        };
      });
  }, [recentFeedback, feedbackRecords, feedbackAlertsSince]);

  const activeAlerts = useMemo(() => {
    return [...enquiryAlerts, ...feedbackAlerts, ...alerts].filter(alert => !dismissedAlerts.includes(alert.id));
  }, [enquiryAlerts, feedbackAlerts, alerts, dismissedAlerts]);
  const [period, setPeriod] = useState("7d"); // "24h", "7d", "30d"
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  function handleLogout() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminEmail");
    navigate("/admin-login");
  }

  const fetchAnalyticsData = async () => {
    setLoadingAnalytics(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/analytics/stats?period=${period}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      }
    } catch (err) {
      console.error("Error fetching analytics stats:", err);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const fetchTncRecords = async (actionFilter = "all") => {
    setTncLoading(true);
    try {
      const token = localStorage.getItem("adminToken");
      const query = actionFilter !== "all" ? `?action=${actionFilter}` : "";
      const res = await fetch(`${API_BASE}/tnc/all${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTncRecords(data.records || []);
        setVisibleTncRecordCount(CARD_BATCH_SIZE);
        setTncStats({
          totalAccepted:  data.totalAccepted  || 0,
          totalDismissed: data.totalDismissed || 0,
          total:          data.total          || 0,
        });
      }
    } catch (err) {
      console.error("[TNC] fetch error:", err);
    } finally {
      setTncLoading(false);
    }
  };

  const fetchFeedback = async (sourceFilter = "all") => {
    setFeedbackLoading(true);
    try {
      const token = localStorage.getItem("adminToken");
      const query = sourceFilter !== "all" ? `?source=${sourceFilter}` : "";
      const res = await fetch(`${API_BASE}/feedback${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setFeedbackRecords(data.records || []);
        setVisibleFeedbackCount(CARD_BATCH_SIZE);
        setFeedbackCounts({ total: data.total || 0, ...data.counts });
        setFeedbackStatusCounts(data.statusCounts || {});
        setFeedbackOpen(data.open || 0);
      }
    } catch (err) {
      console.error("[Feedback] fetch error:", err);
    } finally {
      setFeedbackLoading(false);
    }
  };

  // Moves one feedback issue to another stage and/or saves the admin note. True when saved.
  const updateFeedback = async (fb, patch) => {
    setSavingFeedbackId(fb._id);
    setFeedbackError("");
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/feedback/${fb._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) { handleLogout(); return false; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.record) {
        setFeedbackError(data.message || "Could not save the change. Please try again.");
        return false;
      }
      const before = fb.status || "new";
      const after = data.record.status || "new";
      setFeedbackRecords((rows) => rows.map((r) => (r._id === fb._id ? { ...r, ...data.record, status: after } : r)));
      if (before !== after) {
        setFeedbackStatusCounts((c) => ({ ...c, [before]: Math.max(0, (c[before] || 0) - 1), [after]: (c[after] || 0) + 1 }));
        const isOpen = (st) => st === "new" || st === "in-progress";
        if (isOpen(before) !== isOpen(after)) setFeedbackOpen((n) => Math.max(0, n + (isOpen(after) ? 1 : -1)));
      }
      return true;
    } catch (err) {
      console.error("[Feedback] update error:", err);
      setFeedbackError("Could not reach the server. Please try again.");
      return false;
    } finally {
      setSavingFeedbackId("");
    }
  };

  const fetchPartialTutors = async (statusFilter = "all") => {
    setPartialLoading(true);
    try {
      const token = localStorage.getItem("adminToken");
      const query = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const res = await fetch(`${API_BASE}/partial-tutors${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setPartialRecords(data.records || []);
        setVisiblePartialCount(CARD_BATCH_SIZE);
        setPartialCounts({ total: data.total || 0, ...data.counts });
      }
    } catch (err) {
      console.error("[PartialTutor] fetch error:", err);
    } finally {
      setPartialLoading(false);
    }
  };

  const fetchPartialDrafts = async () => {
    setPartialDraftsLoading(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/partial-tutors/drafts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) setPartialDrafts((await res.json()).records || []);
    } catch (err) {
      console.error("[PartialTutor] unfinished forms fetch error:", err);
    } finally {
      setPartialDraftsLoading(false);
    }
  };

  // The submitted forms also carry the totals at the top, so both are read together
  const refreshPartialForms = (filter = partialFilter) => {
    fetchPartialTutors(filter === "incomplete" ? "all" : filter);
    fetchPartialDrafts();
  };

  const deletePartialDraft = async (id) => {
    if (!window.confirm("Delete this unfinished form? This cannot be undone.")) return;
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/partial-tutors/drafts/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      fetchPartialDrafts();
    } catch (err) {
      console.error("[PartialTutor] unfinished form delete error:", err);
    }
  };

  const updatePartialStatus = async (id, status) => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/partial-tutors/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) fetchPartialTutors(partialFilter);
    } catch (err) {
      console.error("[PartialTutor] status update error:", err);
    }
  };

  const deletePartialTutor = async (id) => {
    if (!window.confirm("Delete this partial form? This cannot be undone.")) return;
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/partial-tutors/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) fetchPartialTutors(partialFilter);
    } catch (err) {
      console.error("[PartialTutor] delete error:", err);
    }
  };

  const fetchData = async () => {
    setLoading(true);

    try {
      const token = localStorage.getItem("adminToken");
      const headers = {
        "Authorization": `Bearer ${token}`,
      };

      const [peRes, tRes, dRes, tdRes] = await Promise.all([
        fetch(`${API_BASE}/parent-enquiries`, { headers }),
        fetch(`${API_BASE}/tutors`, { headers }),
        fetch(`${API_BASE}/parent-enquiries/drafts`, { headers }),
        fetch(`${API_BASE}/tutors/drafts`, { headers }),
      ]);

      if (
        peRes.status === 401 ||
        tRes.status === 401 ||
        dRes.status === 401 ||
        tdRes.status === 401
      ) {
        handleLogout();
        return;
      }

      const [peData, tData, dData, tdData] = await Promise.all([
        peRes.json(),
        tRes.json(),
        dRes.json(),
        tdRes.json(),
      ]);

      fullDataLoadedRef.current = true;
      setFullDataLoaded(true);
      setShowingFirstBatch(false);
      setParentEnquiries(Array.isArray(peData) ? peData : []);
      setTutors(Array.isArray(tData) ? tData : []);
      setDrafts(Array.isArray(dData) ? dData : []);
      setTutorDrafts(Array.isArray(tdData) ? tdData : []);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardCounts = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/parent-enquiries/dashboard-counts`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (res.ok) {
        setDashboardCounts(await res.json());
      }
    } catch (err) {
      console.error("Error fetching dashboard counts:", err);
    }
  };

  // Quick first paint: fetch only the newest leads and tutors so cards appear right away.
  // fetchData() then loads the complete lists in the background and replaces them.
  const fetchFirstBatch = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const headers = {
        "Authorization": `Bearer ${token}`,
      };

      const [peRes, tRes] = await Promise.all([
        fetch(`${API_BASE}/parent-enquiries?limit=${CARD_BATCH_SIZE}`, { headers }),
        fetch(`${API_BASE}/tutors?limit=${CARD_BATCH_SIZE}`, { headers }),
      ]);

      if (!peRes.ok || !tRes.ok) return;

      const [peData, tData] = await Promise.all([peRes.json(), tRes.json()]);

      if (fullDataLoadedRef.current) return;

      setParentEnquiries(Array.isArray(peData) ? peData : []);
      setTutors(Array.isArray(tData) ? tData : []);
      setShowingFirstBatch(true);
    } catch (err) {
      console.error("Dashboard first batch fetch error:", err);
    }
  };

  const fetchWhatsAppTemplates = async () => {
    setLoadingTemplates(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/broadcast-dashboard/whatsapp-templates`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setWhatsappTemplates(data.templates || []);
    } catch (err) {
      console.error("Error fetching WhatsApp templates:", err);
      setWhatsappTemplates([]);
    } finally {
      setLoadingTemplates(false);
    }
  };

  // Loads the newest logs one page at a time. A refresh reloads as many rows as are already on screen.
  const fetchBroadcastLogs = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const limit = Math.max(BROADCAST_LOG_PAGE_SIZE, broadcastLogs.length);
      const res = await fetch(`${API_BASE}/parent-enquiries/broadcast-logs?limit=${limit}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const logs = Array.isArray(data) ? data : [];
        setBroadcastLogs(logs);
        setHasMoreBroadcastLogs(logs.length === limit);
      }
    } catch (err) {
      console.error("Error fetching broadcast logs:", err);
    }
  };

  // Next page of older logs, added below the ones already shown
  const fetchMoreBroadcastLogs = async () => {
    if (loadingMoreBroadcastLogsRef.current) return;
    loadingMoreBroadcastLogsRef.current = true;
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(
        `${API_BASE}/parent-enquiries/broadcast-logs?limit=${BROADCAST_LOG_PAGE_SIZE}&skip=${broadcastLogs.length}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        const page = Array.isArray(data) ? data : [];
        setBroadcastLogs((prev) => {
          const seen = new Set(prev.map((log) => log._id));
          return [...prev, ...page.filter((log) => !seen.has(log._id))];
        });
        setHasMoreBroadcastLogs(page.length === BROADCAST_LOG_PAGE_SIZE);
      }
    } catch (err) {
      console.error("Error fetching more broadcast logs:", err);
    } finally {
      loadingMoreBroadcastLogsRef.current = false;
    }
  };

  const handleUpdateResponseStatus = async (logId, responseStatus) => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/parent-enquiries/broadcast-logs/${logId}/response`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ responseStatus })
      });
      if (res.ok) {
        setBroadcastLogs(prev =>
          prev.map(log => log._id === logId ? { ...log, responseStatus } : log)
        );
      } else {
        alert("Failed to update response status");
      }
    } catch (err) {
      console.error("Error updating response status:", err);
      alert("Error updating response status");
    }
  };

  const handleSendBroadcast = async () => {
    if (!DASHBOARD_CAN_SEND) {
      alert("Sending from the dashboard is turned off. Tutors are invited automatically, and a tutor is told they were selected only when the parent picks them from the top 3.");
      return;
    }
    if (selectedTutorIds.length === 0 || !matchingLeadId) return;
    setSendingBroadcast(true);
    setBroadcastResults([]);
    try {
      const token = localStorage.getItem("adminToken");
      const adminEmail = localStorage.getItem("adminEmail") || "";

      // Build distance/match maps for privacy-safe message
      const distanceTiers = {};
      const distancesKm = {};
      const matchPercentages = {};
      matchedTutors.forEach(t => {
        if (t.distanceTier) distanceTiers[t._id] = t.distanceTier;
        if (t.distanceKm != null) distancesKm[t._id] = t.distanceKm;
        if (t.matchPercentage != null) matchPercentages[t._id] = t.matchPercentage;
      });

      const res = await fetch(`${API_BASE}/parent-enquiries/${matchingLeadId}/broadcast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          tutorIds: selectedTutorIds,
          adminName: "Admin",
          adminEmail,
          distanceTiers,
          distancesKm,
          matchPercentages,
          templateId: selectedTemplateId || undefined,
        })
      });

      const data = await res.json();
      if (res.ok) {
        setBroadcastResults(data.results || []);
        fetchBroadcastLogs();
        fetchMatchingTutors(matchingLeadId);
      } else {
        alert(`Failed to send broadcast: ${data.message}`);
      }
    } catch (err) {
      console.error("Error sending broadcast:", err);
      alert("Failed to send broadcast due to an error.");
    } finally {
      setSendingBroadcast(false);
    }
  };

  // Assigns the tutor, then — if the admin left it ticked in the Assign Demo
  // modal — sends the parent the Tutor Feedback form template about this tutor.
  const handleAssignTutor = async (tutorId, demoDate, demoTime, sendTo = {}) => {
    const leadId = matchingLeadId;
    if (!leadId) return;
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/parent-enquiries/${leadId}/assign-tutor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ tutorId, demoDate, demoTime })
      });

      if (res.ok) {
        const data = await res.json();
        let msg;
        if (sendTo.feedback) {
          // Same send as the "Send feedback form" button: a link already
          // sent for this tutor is not sent twice, and a parent who has
          // answered is never asked again (the server decides both).
          const fbRes = await fetch(`${API_BASE}/parent-enquiries/${leadId}/send-feedback`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ tutorId, tutorName: sendTo.tutorName || "", dryRun: false }),
          });
          const fb = await fbRes.json().catch(() => ({}));
          msg = fbRes.ok && fb.sent
            ? `✅ Tutor assigned.\n✅ Feedback form template sent to the parent about ${fb.tutorName || "this tutor"}.`
            : `✅ Tutor assigned.\n❌ Feedback form not sent to the parent: ${fb.message || fb.reason || "please try again."}`;
        } else {
          // Assigning on its own only records it; nobody is messaged.
          msg = data.parentDetailsSent
            ? "✅ Tutor assigned! Parent details sent via WhatsApp."
            : "✅ Tutor assigned. No WhatsApp was sent.";
        }
        alert(msg);
        fetchData();
        fetchBroadcastLogs();
      } else {
        const errData = await res.json();
        alert(`Failed to assign tutor: ${errData.message}`);
      }
    } catch (err) {
      console.error("Error assigning tutor:", err);
    }
  };

  const handleUnassignTutor = async (lead) => {
    const students = lead.wards?.map((ward) => ward.studentName).filter(Boolean).join(", ") || lead.parentName || "this student";
    const confirmed = window.confirm(
      `Remove ${lead.assignedTutor || "the tutor"} from ${students}?\n\n` +
      "The tutor will no longer see this student or be able to mark attendance. " +
      "Any demo date is cleared, and past attendance is kept. Nobody is messaged."
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/${lead._id}/unassign-tutor`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(`Couldn't unassign the tutor: ${data.message || "please try again."}`);
        return;
      }
      setParentEnquiries((prev) =>
        prev.map((item) => (item._id === lead._id ? { ...item, ...data.lead } : item))
      );
      fetchData();
      fetchBroadcastLogs();
    } catch (err) {
      console.error("Error unassigning tutor:", err);
      alert("Couldn't reach the server, so the tutor is still assigned. Please try again.");
    }
  };

  // Sends the parent Odoo's Terms & Conditions WhatsApp template (the PDF is its header)
  const [sendingTermsId, setSendingTermsId] = useState(null);
  const handleSendTerms = async (lead) => {
    const sentBefore = lead.termsSentAt
      ? `\n\nAlready sent on ${new Date(lead.termsSentAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}. This sends it again.`
      : "";
    const confirmed = window.confirm(
      `Send the Terms & Conditions PDF to ${lead.parentName || "the parent"} on WhatsApp (${lead.whatsapp || lead.phone || "no phone"})?${sentBefore}`
    );
    if (!confirmed) return;

    setSendingTermsId(lead._id);
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/${lead._id}/send-terms`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.sent) {
        alert(`Terms & Conditions not sent. ${data.message || "Please try again."}`);
        return;
      }
      setParentEnquiries((prev) =>
        prev.map((item) =>
          item._id === lead._id ? { ...item, termsSentAt: data.termsSentAt, termsSentBy: data.termsSentBy } : item
        )
      );
      alert(`✅ Terms & Conditions sent to ${lead.parentName || "the parent"} on WhatsApp.`);
    } catch (err) {
      console.error("Error sending terms:", err);
      alert("Couldn't reach the server, so nothing was sent. Please try again.");
    } finally {
      setSendingTermsId(null);
    }
  };

  function getTargetGradeOption(classGrade) {
    const cg = String(classGrade || "").trim();
    if (["1-5", "1–5", "1 to 5", "1", "2", "3", "4", "5"].includes(cg)) return "Class 1-5 (Primary)";
    if (["6", "7", "8"].includes(cg)) return "Class 6-8 (Middle)";
    if (["9", "10"].includes(cg)) return "Class 9-10 (Secondary)";
    if (["11", "12", "PUC"].includes(cg)) return "Class 11-12 (Senior Secondary)";
    return "";
  }

  const [matchedTutors, setMatchedTutors] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [broadcastResults, setBroadcastResults] = useState([]);
  const [assignModalTutorId, setAssignModalTutorId] = useState(null);
  const [assignDemoDate, setAssignDemoDate] = useState("");
  const [assignDemoTime, setAssignDemoTime] = useState("");
  const [assignModalTutorName, setAssignModalTutorName] = useState("");
  const [sendFeedbackToParent, setSendFeedbackToParent] = useState(true);
  // The enquiry whose own "Send feedback form" button was pressed (its modal is open)
  const [demoAssignLead, setDemoAssignLead] = useState(null);

  const fetchMatchingTutors = async (leadId) => {
    if (!leadId) {
      setMatchedTutors([]);
      return;
    }
    setLoadingMatches(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/tutors/match`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ leadId })
      });
      if (res.ok) {
        const data = await res.json();
        setMatchedTutors(data.tutors || []);
      } else {
        console.error("Failed to fetch matching tutors");
      }
    } catch (err) {
      console.error("Error fetching matching tutors:", err);
    } finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    fetchMatchingTutors(matchingLeadId);
  }, [matchingLeadId]);

  useEffect(() => {
    // The Attendance tab button already calls fetchData() itself, so it is not repeated here
    if (currentMainTab === "analytics") {
      fetchAnalyticsData();
    }
  }, [currentMainTab, period]);

  useEffect(() => {
    fetchDashboardCounts();
    fetchFirstBatch().then(() => fetchData());
    fetchAlerts();
    fetchFeedback();
    refreshPartialForms("all");
  }, []);

  // One card per person (see keepUniqueRecords). A lead with a tutor assigned, and a tutor
  // that leads are assigned to, is the copy that is kept.
  const uniqueParentEnquiries = useMemo(() => {
    return keepUniqueRecords(parentEnquiries, leadDuplicateKey, (lead) => Boolean(lead.assignedTutorId));
  }, [parentEnquiries]);

  // The same student name in two or more enquiries. Uses every record, including the
  // copies hidden above as duplicates: a second request from the same phone for the same
  // child is exactly what this is meant to show.
  const sameStudentGroups = useMemo(() => findSameStudentGroups(parentEnquiries), [parentEnquiries]);
  const sameStudentByLead = useMemo(() => groupsByLeadId(sameStudentGroups), [sameStudentGroups]);
  const visibleLeadIds = useMemo(() => new Set(uniqueParentEnquiries.map((lead) => lead._id)), [uniqueParentEnquiries]);
  const sameStudentToCheck = sameStudentGroups.filter((group) => !checkedSameIds.has(group.id)).length;

  const toggleSameChecked = (id) => {
    setCheckedSameIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      // Forget groups that no longer exist, so the list does not grow for ever
      const live = new Set(sameStudentGroups.map((group) => group.id));
      const kept = [...next].filter((key) => live.has(key));
      try {
        localStorage.setItem(SAME_STUDENT_CHECKED_KEY, JSON.stringify(kept));
      } catch {}
      return new Set(kept);
    });
  };

  const showSameStudents = (group) => {
    setCurrentMainTab("leads");
    setLeadTab("same");
    setShowParents(true);
    setTimeout(() => {
      if (group) document.getElementById(`same-${group.key.replace(/\s+/g, "-")}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0 });
    }, 150);
  };

  // "Open lead" in Same Student: shows the lead in Active Leads. A copy hidden as a
  // duplicate opens the card it is grouped with (same phone and student).
  const openSameStudentLead = (lead, shown) => {
    const target = shown ? lead : uniqueParentEnquiries.find((item) => leadDuplicateKey(item) === leadDuplicateKey(lead)) || lead;
    setLeadTab("active");
    setLeadFilter("All Leads");
    setSearch(String(target.phone || target.parentName || ""));
    setExpandedLeadIds((prev) => (prev.includes(target._id) ? prev : [...prev, target._id]));
    setTimeout(() => {
      document.getElementById(`lead-${target._id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 400);
  };

  const uniqueTutors = useMemo(() => {
    const assignedTutorIds = new Set(
      parentEnquiries.map((lead) => String(lead.assignedTutorId || "")).filter(Boolean)
    );
    return keepUniqueRecords(tutors, tutorDuplicateKey, (tutor) => assignedTutorIds.has(String(tutor._id)));
  }, [tutors, parentEnquiries]);

  const suggestionValues = useMemo(() => {
    return buildSuggestionValues(uniqueParentEnquiries);
  }, [uniqueParentEnquiries]);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return [];

    return suggestionValues
      .filter((value) => value.toLowerCase().includes(q))
      .slice(0, 8);
  }, [search, suggestionValues]);

  // The leads that came in during the chosen "Lead stages" period
  const periodParentEnquiries = useMemo(() => {
    const from = stagePeriodStart(stagePeriod);
    if (!from) return uniqueParentEnquiries;
    return uniqueParentEnquiries.filter((lead) => lead.createdAt && new Date(lead.createdAt) >= from);
  }, [uniqueParentEnquiries, stagePeriod]);

  const filteredParentEnquiries = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();

    return periodParentEnquiries.filter((parentEnquiry) => {
      const status = normalizeLeadStatus(parentEnquiry.status);

      const matchesFilter = leadMatchesFilter(status, leadFilter);

      const matchesSearch = !q || buildSearchText(parentEnquiry).includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [periodParentEnquiries, deferredSearch, leadFilter]);

  // How many leads sit at each stage in the chosen period (not affected by the search box)
  const leadStageCounts = useMemo(() => {
    const counts = {};
    for (const lead of periodParentEnquiries) {
      const status = normalizeLeadStatus(lead.status);
      counts[status] = (counts[status] || 0) + 1;
    }
    return counts;
  }, [periodParentEnquiries]);
  const phaseCount = (phase) => phase.stages.reduce((n, s) => n + (leadStageCounts[s] || 0), 0);

  const filteredDrafts = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();

    return drafts.filter((draft) => {
      const formData = draft.formData || {};
      const emailOrPhoneMatch = draft.emailOrPhone?.toLowerCase().includes(q);
      const nameMatch =
        formData.parentName?.toLowerCase().includes(q) ||
        formData.name?.toLowerCase().includes(q);
      const phoneMatch = formData.phone?.toLowerCase().includes(q);
      const emailMatch = formData.email?.toLowerCase().includes(q);
      const addressMatch = formData.address?.toLowerCase().includes(q);
      const cityMatch = draft.geoInfo?.city?.toLowerCase().includes(q);

      const matchesSearch =
        !q ||
        emailOrPhoneMatch ||
        nameMatch ||
        phoneMatch ||
        emailMatch ||
        addressMatch ||
        cityMatch;

      return matchesSearch;
    });
  }, [drafts, deferredSearch]);

  // Drafts still to follow up, and the ones the team has marked resolved (latest first)
  const openDrafts = useMemo(() => filteredDrafts.filter((d) => !d.resolvedAt), [filteredDrafts]);
  const resolvedDrafts = useMemo(
    () =>
      filteredDrafts
        .filter((d) => d.resolvedAt)
        .sort((a, b) => new Date(b.resolvedAt) - new Date(a.resolvedAt)),
    [filteredDrafts]
  );

  const filteredTutors = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    // Typed a tutor ID: only tutors with exactly that ID
    const codeNumber = tutorCodeQuery(q);
    if (codeNumber != null) return uniqueTutors.filter((t) => tutorCodeIs(t.tutorCode, codeNumber));
    return uniqueTutors.filter(
      (t) =>
        t.name?.toLowerCase().includes(q) ||
        t.tutorCode?.toLowerCase().includes(q) ||
        t.subject?.toLowerCase().includes(q) ||
        t.location?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q) ||
        t.phone?.toLowerCase().includes(q) ||
        t.whatsapp?.toLowerCase().includes(q)
    );
  }, [uniqueTutors, deferredSearch]);

  const filteredTutorDrafts = useMemo(() => {
    const q = tutorDraftSearch.trim().toLowerCase();
    return tutorDrafts.filter((draft) => {
      if (!q) return true;
      const formData = draft.formData || {};
      return (
        (formData.name || "").toLowerCase().includes(q) ||
        (draft.phone || "").includes(q) ||
        (formData.city || "").toLowerCase().includes(q) ||
        (formData.qualification || "").toLowerCase().includes(q) ||
        (formData.subjects || []).join(" ").toLowerCase().includes(q)
      );
    });
  }, [tutorDrafts, tutorDraftSearch]);

  // Every word must match somewhere, so "rahul koramangala" finds Rahul in Koramangala.
  // Digits are also compared with spaces and +91 removed, so a pasted number still matches.
  const filteredPartialRecords = useMemo(() => {
    const query = partialSearch.trim().toLowerCase();
    if (!query) return partialRecords;
    // Typed a tutor ID: only entries with exactly that ID
    const codeNumber = tutorCodeQuery(query);
    if (codeNumber != null) return partialRecords.filter((pt) => tutorCodeIs(pt.tutorCode, codeNumber));
    const words = query.split(/\s+/);
    // A query with no letters is a phone number, however it is spaced: "+91 98450 12345".
    const phone = /[a-z]/.test(query) ? "" : query.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    return partialRecords.filter((pt) => {
      const loc = pt.location || {};
      const text = [
        pt.name, pt.tutorCode, pt.whatsapp, pt.experience, pt.occupation,
        loc.placeLabel, loc.area, loc.city, loc.houseDetails, loc.pincode,
      ].filter(Boolean).join(" ").toLowerCase();
      if (phone.length >= 3 && String(pt.whatsapp || "").replace(/\D/g, "").includes(phone)) return true;
      return words.every((word) => text.includes(word));
    });
  }, [partialRecords, partialSearch]);

  useEffect(() => {
    setVisibleLeadCount(CARD_BATCH_SIZE);
    setVisibleTutorCount(CARD_BATCH_SIZE);
    setVisibleDraftCount(CARD_BATCH_SIZE);
  }, [search, leadFilter]);

  useEffect(() => {
    setVisibleTutorDraftCount(CARD_BATCH_SIZE);
  }, [tutorDraftSearch]);

  useEffect(() => {
    setVisibleTutorPanelCount(CARD_BATCH_SIZE);
  }, [matchingLeadId, tutorPanelTab, tutorSearchQuery]);

  // Until the complete lists have arrived, the numbers come from the server's totals
  const serverTotals = !fullDataLoaded ? dashboardCounts : null;
  const noSearch = !search.trim();

  const pendingTutors = serverTotals
    ? serverTotals.pendingTutors
    : uniqueTutors.filter((t) => !t.status || t.status === "pending").length;

  const approvedTutors = serverTotals
    ? serverTotals.approvedTutors
    : uniqueTutors.filter((t) => t.status === "approved").length;
  const rejectedTutors = serverTotals
    ? serverTotals.rejectedTutors
    : uniqueTutors.filter((t) => t.status === "rejected").length;

  const totalLeadCount = serverTotals ? serverTotals.leads : uniqueParentEnquiries.length;
  // Incomplete drafts still to follow up (resolved ones are not counted)
  const totalDraftCount = serverTotals
    ? serverTotals.drafts
    : drafts.filter((d) => !d.resolvedAt).length;
  const totalTutorDraftCount = serverTotals ? serverTotals.tutorDrafts : tutorDrafts.length;
  const visibleLeadTotal =
    serverTotals && noSearch && leadFilter === "All Leads" && stagePeriod === "all"
      ? serverTotals.leads
      : filteredParentEnquiries.length;
  const filteredDraftTotal =
    serverTotals && noSearch ? serverTotals.drafts : openDrafts.length;

  // Marking a lead Rejected asks why first (saved as its lostReason); every other stage saves at once.
  const changeLeadStatus = (lead, status) => {
    if (status === "Rejected" && normalizeLeadStatus(lead.status) !== "Rejected") {
      setRejectingLead(lead);
      return;
    }
    updateLeadStatus(lead._id, status);
  };

  const updateLeadStatus = async (id, status, lostReason) => {
    const token = localStorage.getItem("adminToken");
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(lostReason === undefined ? { status } : { status, lostReason }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Failed to update lead status");
        return false;
      }

      const updated = await res.json();

      setParentEnquiries((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );

      // Instantly trigger dashboard refetch to update tutor performance statistics
      fetchData();
      return true;
    } catch (error) {
      console.error(error);
      alert("Failed to update lead status");
      return false;
    }
  };

  // Call status and/or special note. Returns true when saved.
  const updateLeadCall = async (id, changes) => {
    const token = localStorage.getItem("adminToken");
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/${id}/call`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(changes),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Failed to save the call status or note");
        return false;
      }
      setParentEnquiries((prev) =>
        prev.map((item) => (item._id === id ? { ...item, ...data } : item))
      );
      return true;
    } catch (error) {
      console.error(error);
      alert("Failed to save the call status or note");
      return false;
    }
  };

  // Incomplete draft: call status, special note, or resolved / not resolved. Returns true when saved.
  const updateDraftFollowUp = async (id, changes) => {
    const token = localStorage.getItem("adminToken");
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/drafts/${id}/follow-up`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(changes),
      });
      if (res.status === 401) {
        handleLogout();
        return false;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Failed to save the draft follow-up");
        return false;
      }
      setDrafts((prev) => prev.map((item) => (item._id === id ? { ...item, ...data } : item)));
      return true;
    } catch (error) {
      console.error(error);
      alert("Failed to save the draft follow-up");
      return false;
    }
  };

  const deleteTutor = async (id) => {
    const token = localStorage.getItem("adminToken");

    if (!window.confirm("Delete this tutor?")) return;

    try {
      const res = await fetch(`${API_BASE}/tutors/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        alert("Failed to delete tutor");
        return;
      }

      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to delete tutor");
    }
  };

  const startEditTutor = (tutor) => {
    setEditingTutor(tutor);
    setEditForm({
      name: tutor.name || "",
      email: tutor.email || "",
      subject: tutor.subject || "",
      qualification: tutor.qualification || "",
      location: tutor.location || "",
      experience: tutor.experience || "",
      price: tutor.price || "",
      about: tutor.about || "",
      photo: tutor.photo || "",
      phone: tutor.phone || "",
      category: tutor.category || "",
      mode: tutor.mode || "",
      whatsapp: tutor.whatsapp || "",
      gender: tutor.gender || "Male",
      dob: tutor.dob || "",
      city: tutor.city || "Bangalore",
      area: tutor.area || "",
      fullAddress: tutor.fullAddress || "",
      pincode: tutor.pincode || "",
      grades: Array.isArray(tutor.grades) ? tutor.grades : [],
      boards: Array.isArray(tutor.boards) ? tutor.boards : [],
      subjects: Array.isArray(tutor.subjects) ? tutor.subjects : [],
      timings: Array.isArray(tutor.timings) ? tutor.timings : [],
      maxTravelDistance: tutor.maxTravelDistance || "10 km",
      availabilityStatus: tutor.availabilityStatus || "Available",
    });
  };

  const saveTutorEdit = async () => {
    const token = localStorage.getItem("adminToken");

    try {
      const res = await fetch(`${API_BASE}/tutors/${editingTutor._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });

      if (res.ok) {
        setEditingTutor(null);
        fetchData();
      } else {
        alert("Failed to update tutor");
      }
    } catch (error) {
      console.error(error);
      alert("Failed to update tutor");
    }
  };

  const createTutor = async () => {
    const token = localStorage.getItem("adminToken");

    try {
      const res = await fetch(`${API_BASE}/tutors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newTutor),
      });

      if (res.ok) {
        setShowAddForm(false);
        setNewTutor(emptyTutor);
        fetchData();
      } else {
        const data = await res.json();
        alert(data.message || "Failed to add tutor");
      }
    } catch (error) {
      console.error(error);
      alert("Failed to add tutor");
    }
  };

  const approveTutor = async (id) => {
    const token = localStorage.getItem("adminToken");

    if (!window.confirm("Approve this tutor?")) return;

    try {
      const res = await fetch(`${API_BASE}/tutors/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          verified: true,
          status: "approved",
        }),
      });

      if (!res.ok) {
        alert("Failed to approve tutor");
        return;
      }

      alert("Tutor approved successfully");
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Error approving tutor");
    }
  };

  const rejectTutor = async (id) => {
    const token = localStorage.getItem("adminToken");
    const comment = prompt("Enter rejection reason:");

    if (!comment) {
      alert("Rejection reason is required");
      return;
    }

    if (!window.confirm("Reject this tutor?")) return;

    try {
      const res = await fetch(`${API_BASE}/tutors/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          verified: false,
          status: "rejected",
          adminComment: comment,
        }),
      });

      if (!res.ok) {
        alert("Failed to reject tutor");
        return;
      }

      alert("Tutor rejected with comment");
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Error rejecting tutor");
    }
  };

  const handleDeleteParentEnquiry = async (id) => {
    const token = localStorage.getItem("adminToken");
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setParentEnquiries((prev) => prev.filter((item) => item._id !== id));
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Could not archive this enquiry. Please try again.");
      }
    } catch (err) {
      console.log(err);
      alert("Could not reach the server. The enquiry was not archived.");
    }
  };

  const handleDeleteDraft = async (id) => {
    if (!window.confirm("Are you sure you want to delete this incomplete draft lead?")) return;
    const token = localStorage.getItem("adminToken");
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/drafts/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setDrafts((prev) => prev.filter((item) => item._id !== id));
      } else {
        alert("Failed to delete draft");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete draft");
    }
  };

  const openEnquiryAlert = (alert) => {
    dismissAlert(alert.id);
    setShowAlertsDropdown(false);
    setSearch("");
    setLeadFilter("All Leads");
    setLeadTab("active");
    setCurrentMainTab("leads");
    setExpandedLeadIds((prev) => (prev.includes(alert.leadId) ? prev : [...prev, alert.leadId]));
    // Arrived since the lists were loaded: reload them so the lead is in the table
    if (!parentEnquiries.some((p) => p._id === alert.leadId)) fetchData();
    setTimeout(() => {
      document.getElementById(`lead-${alert.leadId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 400);
  };

  // Opens the Parent Leads page showing one stage, one stage group, or all leads
  const showLeadStage = (filter) => {
    setCurrentMainTab("leads");
    setLeadFilter(filter);
    setLeadTab("active");
    setShowParents(true);
  };

  const goToTab = (key) => {
    // Sidebar "Lead Stages" items: "leads" or "leads:<phase key>"
    if (key === "leads:same") {
      showSameStudents();
      return;
    }
    if (key.startsWith("leads")) {
      showLeadStage(key.includes(":") ? `phase:${key.split(":")[1]}` : "All Leads");
      window.scrollTo({ top: 0 });
      return;
    }
    setCurrentMainTab(key);
    if (key === "attendance") fetchData();
    if (key === "tncAcceptances") fetchTncRecords(tncFilter);
    if (key === "feedback") fetchFeedback(feedbackFilter);
    if (key === "partialTutors") refreshPartialForms();
    window.scrollTo({ top: 0 });
  };

  const openFeedbackAlert = (alert) => {
    dismissAlert(alert.id);
    setShowAlertsDropdown(false);
    setFeedbackFilter("all");
    setCurrentMainTab("feedback");
    fetchFeedback("all");
    window.scrollTo({ top: 0 });
  };

  // "View" on a notification opens the enquiry or the feedback it is about
  const openAlert = (alert) => {
    if (alert.type === "new_enquiry") openEnquiryAlert(alert);
    else if (alert.type === "new_feedback") openFeedbackAlert(alert);
  };

  const navGroups = [
    {
      label: "Lead Stages",
      items: [
        { key: "leads", label: "All Parent Leads", icon: Users, badge: totalLeadCount },
        { key: "leads:same", label: "Same Student", icon: UsersRound, badge: fullDataLoaded && sameStudentToCheck ? sameStudentToCheck : undefined },
        // Stage counts need the full lead list, so they appear once it has loaded
        ...LEAD_PHASES.map((phase) => ({
          key: `leads:${phase.key}`,
          label: phase.short,
          icon: phase.icon,
          badge: fullDataLoaded ? phaseCount(phase) : undefined,
        })),
      ],
    },
    {
      label: "Human interaction",
      items: HUMAN_TABS.map((t) => ({
        key: t.page, label: t.label, icon: t.icon, badge: human.data?.counts?.[t.key], badgeTone: t.tone,
      })),
    },
    {
      label: "Tutors",
      items: [
        { key: "tutors", label: "Tutors", icon: Award, badge: pendingTutors },
        { key: "tutorDrafts", label: "Tutor Drafts", icon: FileText, badge: totalTutorDraftCount },
        { key: "partialTutors", label: "Partial Forms", icon: UserPlus, badge: (partialCounts.new || 0) + partialDrafts.length },
        { key: "agreements", label: "Signed Agreements", icon: FileCheck2 },
        { key: "verification", label: "Tutor Verification", icon: ShieldCheck },
      ],
    },
    {
      label: "Operations",
      items: [{ key: "attendance", label: "Attendance & Classes", icon: ClipboardCheck }],
    },
    {
      label: "Insights",
      items: [
        { key: "analytics", label: "Analytics", icon: BarChart3 },
        { key: "locations", label: "Location Map", icon: MapPin },
        { key: "feedback", label: "Feedback", icon: MessageSquare, badge: feedbackOpen },
      ],
    },
    {
      label: "Compliance",
      items: [{ key: "tncAcceptances", label: "T&C Acceptances", icon: FileCheck2, badge: tncStats.totalAccepted }],
    },
    {
      label: "Account",
      items: [{ key: "account", label: "Change Password", icon: Lock }],
    },
  ];
  const activePage = ADMIN_PAGES[currentMainTab] || ADMIN_PAGES.leads;

  const adminEmail = (() => {
    try {
      return localStorage.getItem("adminEmail") || "";
    } catch {
      return "";
    }
  })();

  const headerActions = (
    <>
      <div className="relative">
        <button
          onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 shadow-sm transition hover:text-indigo-600 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            aria-label={`System alerts (${activeAlerts.length})`}
            aria-expanded={showAlertsDropdown}
          title="System Alerts"
        >
          <Bell className="h-[18px] w-[18px]" />
          {activeAlerts.length > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#f5f4f0] dark:border-slate-950 bg-rose-500 px-1 text-xs font-bold text-white">
              {activeAlerts.length}
            </span>
          )}
        </button>

        {showAlertsDropdown && (
          <>
            {/* Mobile Backdrop Overlay */}
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-[290] sm:hidden"
              onClick={() => setShowAlertsDropdown(false)}
            />
            <div className="fixed left-4 right-4 top-20 max-w-md mx-auto sm:absolute sm:left-auto sm:right-0 sm:top-14 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-2xl border border-slate-200 dark:border-slate-700 p-4.5 z-[300] animate-slideFade">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-rose-500" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">Notifications ({activeAlerts.length})</span>
                </div>
                <div className="flex items-center gap-2">
                  {activeAlerts.length > 0 && (
                    <button
                      onClick={() => {
                        // Enquiry and feedback notifications clear by moving the "seen" time forward
                        const allIds = activeAlerts.filter(a => a.type !== "new_enquiry" && a.type !== "new_feedback").map(a => a.id);
                        const updated = [...dismissedAlerts, ...allIds];
                        setDismissedAlerts(updated);
                        localStorage.setItem("dismissedAlerts", JSON.stringify(updated));
                        markEnquiryAlertsSeen();
                        markFeedbackAlertsSeen();
                      }}
                      className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                  <button
                    onClick={() => setShowAlertsDropdown(false)}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg sm:hidden cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 max-h-72 overflow-y-auto space-y-2 pr-1">
                {activeAlerts.length === 0 ? (
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 py-6 text-center">
                    <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500" />
                    No new notifications
                  </p>
                ) : (
                  activeAlerts.map(alert => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-2xl border text-xs flex flex-col gap-2 ${
                        alert.severity === "high"
                          ? "bg-rose-50/80 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-900/60 dark:text-rose-200"
                          : alert.severity === "info"
                          ? "bg-indigo-50/80 border-indigo-200 text-indigo-950 dark:bg-indigo-950/40 dark:border-indigo-900/60 dark:text-indigo-200"
                          : "bg-amber-50/80 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-200"
                      }`}
                    >
                      <p className="font-semibold leading-normal text-slate-800 dark:text-slate-200">{alert.message}</p>
                      <div className="flex justify-end gap-2">
                        {(alert.type === "new_enquiry" || alert.type === "new_feedback") && (
                          <button
                            onClick={() => openAlert(alert)}
                            className="text-xs font-bold uppercase tracking-wider bg-indigo-600 text-white px-3 py-1 rounded-lg hover:bg-indigo-700 transition cursor-pointer"
                          >
                            View
                          </button>
                        )}
                        <button
                          onClick={() => dismissAlert(alert.id)}
                          className="text-xs font-bold uppercase tracking-wider bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 px-3 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowAddForm(true)}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-600 px-3 md:px-5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 cursor-pointer"
        aria-label="Add tutor"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden md:inline">Add Tutor</span>
      </button>

      <button
        type="button"
        onClick={fetchData}
        disabled={loading}
        className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 shadow-sm transition hover:text-indigo-600 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
        aria-label={loading ? "Refreshing data" : "Refresh data"}
        title="Refresh"
      >
        <RefreshCw className={`h-[18px] w-[18px] ${loading ? "animate-spin" : ""}`} />
      </button>

      <ThemeToggle buttonClassName="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 shadow-sm transition hover:text-indigo-600 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer" />

      <div className="hidden md:flex items-center gap-3 border-l border-slate-200 dark:border-slate-800 pl-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-semibold text-white">
          {(adminEmail || "A").charAt(0).toUpperCase()}
        </div>
        <div className="hidden xl:block leading-tight">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">Admin</p>
          <p className="max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400">{adminEmail || "Administrator"}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 shadow-sm transition hover:text-indigo-600 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer hover:!text-rose-600 dark:hover:!text-rose-400"
        aria-label="Log out"
        title="Log out"
      >
        <LogOut className="h-[18px] w-[18px]" />
      </button>
    </>
  );

  return (
    <AdminLayout
      navGroups={navGroups}
      activeKey={
        currentMainTab !== "leads" ? currentMainTab
          : leadTab === "same" ? "leads:same"
          : leadFilter.startsWith("phase:") ? `leads:${leadFilter.slice(6)}`
          : leadFilter === "All Leads" ? "leads"
          // A single stage lights up the group it belongs to
          : `leads:${(LEAD_PHASES.find((p) => p.stages.includes(leadFilter)) || { key: "" }).key}`
      }
      onNavigate={goToTab}
      title={activePage.title}
      breadcrumb={["Admin", activePage.section]}
      actions={headerActions}
    >
      <style>{`
        .animate-slideFade {
          animation: slideFade 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes slideFade {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .glass-card {
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(226, 232, 240, 0.6);
        }
        .dark .glass-card {
          background: rgba(15, 23, 42, 0.85);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(30, 41, 59, 0.8);
        }
      `}</style>

        {/* Persistent Top System Alerts Banner */}
        {activeAlerts.length > 0 && (
          <div className={`mb-6 rounded-2xl border backdrop-blur-xl p-3.5 sm:p-4 text-slate-900 dark:text-slate-100 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-slideFade ${
            activeAlerts[0]?.severity === "info"
              ? "border-indigo-200 bg-indigo-50/95 dark:border-indigo-900/50 dark:bg-indigo-950/30"
              : "border-rose-200 bg-rose-50/95 dark:border-rose-900/50 dark:bg-rose-950/30"
          }`}>
            <div className="flex items-start sm:items-center gap-3">
              <div className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${activeAlerts[0]?.severity === "info" ? "bg-indigo-600" : "bg-rose-500"}`}>
                <Bell className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </div>
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${activeAlerts[0]?.severity === "info" ? "text-indigo-600 dark:text-indigo-300" : "text-rose-600 dark:text-rose-400"}`}>
                  Notifications ({activeAlerts.length})
                </p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5 leading-snug break-words">{activeAlerts[0]?.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 justify-end w-full sm:w-auto pt-2 sm:pt-0 border-t border-rose-200/60 dark:border-rose-900/60 sm:border-0">
              {(activeAlerts[0]?.type === "new_enquiry" || activeAlerts[0]?.type === "new_feedback") && (
                <button
                  onClick={() => openAlert(activeAlerts[0])}
                  className="flex-1 sm:flex-none rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow hover:bg-indigo-700 transition cursor-pointer text-center"
                >
                  View
                </button>
              )}
              <button
                onClick={() => dismissAlert(activeAlerts[0].id)}
                className="flex-1 sm:flex-none rounded-xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition cursor-pointer text-center"
              >
                Dismiss
              </button>
              <button
                onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
                className="flex-1 sm:flex-none rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-bold text-white shadow hover:bg-rose-700 transition cursor-pointer text-center"
              >
                View All ({activeAlerts.length})
              </button>
            </div>
          </div>
        )}

        {/* ───────────────── T&C ACCEPTANCES PANEL ───────────────── */}
        {currentMainTab === "tncAcceptances" && (
          <div className="animate-slideFade">
            {/* Header */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  T&amp;C Acceptances
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Parents who clicked Accept or Dismiss on the Terms &amp; Conditions page.
                </p>
              </div>
              <button
                onClick={() => fetchTncRecords(tncFilter)}
                className="flex items-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-2.5 text-sm font-bold text-emerald-700 dark:text-emerald-300 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[
                { label: "Total Responses", value: tncStats.total,          color: "text-slate-700 dark:text-slate-200",  bg: "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700" },
                { label: "Accepted",        value: tncStats.totalAccepted,  color: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-700" },
                { label: "Dismissed",       value: tncStats.totalDismissed, color: "text-rose-700 dark:text-rose-300",     bg: "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-700" },
              ].map(s => (
                <div key={s.label} className={`rounded-2xl border p-4 text-center ${s.bg}`}>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Filter */}
            <div className="mb-4 flex gap-2 flex-wrap">
              {["all", "accepted", "dismissed"].map(f => (
                <button
                  key={f}
                  onClick={() => { setTncFilter(f); fetchTncRecords(f); }}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                    tncFilter === f
                      ? "bg-emerald-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {/* Table */}
            {tncLoading ? (
              <div className="py-16 text-center">
                <RefreshCw className="mx-auto h-8 w-8 text-emerald-400 animate-spin mb-3" />
                <p className="text-sm text-slate-400">Loading records…</p>
              </div>
            ) : tncRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-16 text-center">
                <ShieldCheck className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-400 dark:text-slate-500">No T&amp;C records yet</p>
                <p className="mt-1 text-sm text-slate-400 dark:text-slate-600">Records appear here when parents click Accept or Dismiss on the Terms &amp; Conditions page.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 text-left">
                      {["#", "Action", "Name", "Phone", "Source", "IP Address", "Date & Time"].map(h => (
                        <th key={h} className="px-4 py-3 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap border-b border-slate-200 dark:border-slate-700">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {tncRecords.slice(0, visibleTncRecordCount).map((rec, idx) => (
                      <tr key={rec._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="px-4 py-3 text-xs text-slate-400 dark:text-slate-500 font-mono">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            rec.action === "accepted"
                              ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300"
                          }`}>
                            {rec.action === "accepted" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            {rec.action.charAt(0).toUpperCase() + rec.action.slice(1)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-800 dark:text-slate-200 font-medium whitespace-nowrap">{rec.name || <span className="text-slate-400 italic">—</span>}</td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap font-mono text-xs">{rec.phone || <span className="text-slate-400 italic">—</span>}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">{rec.source || "tnc-page"}</td>
                        <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-xs font-mono whitespace-nowrap">{rec.ipAddress || "—"}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">{formatSubmittedDate(rec.createdAt)}</td>
                      </tr>
                    ))}
                    {tncRecords.length > visibleTncRecordCount && (
                      <tr>
                        <td colSpan={7} className="py-4 text-center">
                          <ShowMoreButton onShowMore={() => setVisibleTncRecordCount((count) => count + CARD_BATCH_SIZE)}>
                            Show 10 more records ({tncRecords.length - visibleTncRecordCount} remaining)
                          </ShowMoreButton>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* HUMAN INTERACTION: green slots (tutor chosen) and red flags (files sent, 4+ unanswered messages) */}
        {humanTab && <HumanInteraction tab={humanTab.key} onTab={goToTab} state={human} />}

        {/* ───────────────── SIGNED AGREEMENTS (Odoo Sign) ───────────────── */}
        {currentMainTab === "agreements" && <SignedAgreements />}

        {/* TUTOR VERIFICATION ON WHATSAPP: Excel list, and templates that follow the buttons */}
        {currentMainTab === "verification" && <TutorVerification />}

        {/* Insights → Location Map: where parents and tutors are (loads the map only when opened) */}
        {currentMainTab === "locations" && (
          <React.Suspense
            fallback={<div className="rounded-2xl bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">Loading the map…</div>}
          >
            <LocationMap phases={LEAD_PHASES} />
          </React.Suspense>
        )}

        {/* ───────────────── PARTIAL FORMS PANEL ───────────────── */}
        {currentMainTab === "partialTutors" && (
          <div className="animate-slideFade">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Partial Tutor Forms
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Short tutor sign-ups from the Partial Verification page. Call them, then move them along.
                </p>
              </div>
              <button
                onClick={() => refreshPartialForms()}
                className="flex items-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-900/20 px-4 py-2.5 text-sm font-bold text-indigo-700 dark:text-indigo-300 transition hover:bg-indigo-100 dark:hover:bg-indigo-900/40 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              {[
                { key: "incomplete", label: "Incomplete", value: partialDrafts.length, color: "text-rose-700 dark:text-rose-300", bg: "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-700" },
                { key: "total", label: "Submitted", value: partialCounts.total, color: "text-slate-700 dark:text-slate-200", bg: "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700" },
                { key: "new", label: "New", value: partialCounts.new, color: "text-amber-700 dark:text-amber-300", bg: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700" },
                { key: "contacted", label: "Contacted", value: partialCounts.contacted, color: "text-sky-700 dark:text-sky-300", bg: "bg-sky-50 dark:bg-sky-900/20 border-sky-200 dark:border-sky-700" },
                { key: "registered", label: "Registered", value: partialCounts.registered, color: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-700" },
              ].map(s => (
                <div key={s.key} className={`rounded-2xl border p-4 text-center ${s.key === "incomplete" ? "col-span-2 md:col-span-1" : ""} ${s.bg}`}>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value || 0}</p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <label className="relative mb-4 block">
              <span className="sr-only">Search partial forms</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={partialSearch}
                onChange={(e) => { setPartialSearch(e.target.value); setVisiblePartialCount(CARD_BATCH_SIZE); }}
                placeholder="Search by tutor ID (e.g. TUT0250), name, WhatsApp number, area, PIN, experience or occupation..."
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-10 pr-4 text-sm font-medium text-slate-800 dark:text-white outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/40"
              />
            </label>

            <div className="mb-4 flex gap-2 flex-wrap items-center">
              {["all", "new", "contacted", "registered", "incomplete"].map(f => (
                <button
                  key={f}
                  aria-pressed={partialFilter === f}
                  onClick={() => { setPartialFilter(f); refreshPartialForms(f); }}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                    partialFilter === f
                      ? "bg-indigo-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  {f === "all" ? "All submitted" : f === "incomplete" ? `Incomplete (${partialDrafts.length})` : f}
                </button>
              ))}
              {partialSearch.trim() && !partialLoading && partialFilter !== "incomplete" && (
                <span className="ml-auto text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {filteredPartialRecords.length} of {partialRecords.length} match
                </span>
              )}
            </div>

            {partialFilter === "incomplete" ? (
              <PartialDrafts
                records={partialDrafts}
                search={partialSearch}
                loading={partialDraftsLoading}
                onDelete={deletePartialDraft}
              />
            ) : partialLoading ? (
              <div className="py-16 text-center">
                <RefreshCw className="mx-auto h-8 w-8 text-indigo-400 animate-spin mb-3" />
                <p className="text-sm text-slate-400">Loading partial forms…</p>
              </div>
            ) : partialRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-16 text-center">
                <UserPlus className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-400 dark:text-slate-500">No partial forms yet</p>
                <p className="mt-1 text-sm text-slate-400 dark:text-slate-600">Sign-ups from the Partial Verification page appear here.</p>
              </div>
            ) : filteredPartialRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-16 text-center">
                <Search className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-400 dark:text-slate-500">No tutor matches "{partialSearch.trim()}"</p>
                <button
                  onClick={() => setPartialSearch("")}
                  className="mt-3 text-sm font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPartialRecords.slice(0, visiblePartialCount).map((pt) => {
                  const loc = pt.location || {};
                  const mapsUrl = loc.latitude != null && loc.longitude != null
                    ? `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`
                    : "";
                  const statusStyle = {
                    new: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
                    contacted: "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
                    registered: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
                  }[pt.status] || "bg-slate-100 text-slate-700";
                  return (
                    <div key={pt._id} className="glass-card rounded-2xl p-5">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${statusStyle}`}>
                          {pt.status}
                        </span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                          {pt.experience}
                        </span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                          {pt.occupation}
                        </span>
                        <span className="ml-auto text-xs text-slate-400 dark:text-slate-500 font-medium">
                          {formatSubmittedDate(pt.createdAt)}
                        </span>
                      </div>

                      <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {pt.name}
                        {pt.tutorCode && (
                          <span className="ml-2 align-middle rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            {pt.tutorCode}
                          </span>
                        )}
                      </p>

                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
                          <a href={`https://wa.me/91${pt.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-emerald-600 dark:text-emerald-300 hover:underline">
                            <Phone className="h-3.5 w-3.5" />
                            WhatsApp {pt.whatsapp}
                          </a>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300">
                          <p className="flex items-start gap-1">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                              <span className="block font-semibold">{loc.placeLabel || loc.area || "No area"}</span>
                              {loc.houseDetails && <span className="block text-xs text-slate-500 dark:text-slate-400">{loc.houseDetails}</span>}
                              {loc.pincode && <span className="block text-xs text-slate-400">PIN {loc.pincode}</span>}
                            </span>
                          </p>
                          {mapsUrl && (
                            <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:underline">
                              Open on map
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="mt-3">
                        {pt.consent?.accepted ? (
                          <span
                            title={pt.consent.text}
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Consent given · {formatSubmittedDate(pt.consent.acceptedAt)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                            <AlertCircle className="h-3.5 w-3.5" />
                            No consent recorded
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                        {pt.status !== "contacted" && pt.status !== "registered" && (
                          <button
                            onClick={() => updatePartialStatus(pt._id, "contacted")}
                            className="rounded-xl px-3 py-1.5 text-xs font-bold bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-900/20 dark:text-sky-300 dark:hover:bg-sky-900/40 cursor-pointer"
                          >
                            Mark contacted
                          </button>
                        )}
                        {pt.status !== "registered" && (
                          <button
                            onClick={() => updatePartialStatus(pt._id, "registered")}
                            className="rounded-xl px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300 dark:hover:bg-emerald-900/40 cursor-pointer"
                          >
                            Mark registered
                          </button>
                        )}
                        {pt.status !== "new" && (
                          <button
                            onClick={() => updatePartialStatus(pt._id, "new")}
                            className="rounded-xl px-3 py-1.5 text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            Reset to new
                          </button>
                        )}
                        <button
                          onClick={() => deletePartialTutor(pt._id)}
                          className="ml-auto flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredPartialRecords.length > visiblePartialCount && (
                  <ShowMoreButton onShowMore={() => setVisiblePartialCount((count) => count + CARD_BATCH_SIZE)}>
                    Show 10 more ({filteredPartialRecords.length - visiblePartialCount} remaining)
                  </ShowMoreButton>
                )}
              </div>
            )}
          </div>
        )}

        {/* ───────────────── FEEDBACK PANEL ───────────────── */}
        {currentMainTab === "feedback" && (
          <div className="animate-slideFade">
            {/* Header */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Feedback &amp; Issues
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Issues parents and tutors reported with the Feedback button on the enquiry and registration forms.
                </p>
              </div>
              <button
                onClick={() => fetchFeedback(feedbackFilter)}
                className="flex items-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-900/20 px-4 py-2.5 text-sm font-bold text-indigo-700 dark:text-indigo-300 transition hover:bg-indigo-100 dark:hover:bg-indigo-900/40 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            {/* Stage overview: click a stage to list only those issues */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { key: "all", label: "All issues", value: Object.values(feedbackStatusCounts).reduce((n, v) => n + (v || 0), 0), hint: "Every stage", tone: "text-slate-700 dark:text-slate-200" },
                { key: "open", label: "Still open", value: (feedbackStatusCounts.new || 0) + (feedbackStatusCounts["in-progress"] || 0), hint: "New + in progress", tone: "text-rose-600 dark:text-rose-300" },
                ...FEEDBACK_STATUSES.map((st) => ({ key: st.key, label: st.label, value: feedbackStatusCounts[st.key] || 0, hint: st.hint, tone: "text-slate-900 dark:text-white", badge: st.badge })),
              ].map((card) => (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => { setFeedbackStatusFilter(card.key); setVisibleFeedbackCount(CARD_BATCH_SIZE); }}
                  aria-pressed={feedbackStatusFilter === card.key}
                  className={`rounded-2xl border bg-white p-4 text-left transition dark:bg-slate-900 cursor-pointer ${
                    feedbackStatusFilter === card.key
                      ? "border-indigo-500 ring-2 ring-indigo-500/20"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
                  }`}
                >
                  {card.badge
                    ? <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${card.badge}`}>{card.label}</span>
                    : <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{card.label}</span>}
                  <p className={`mt-2 text-2xl font-bold tabular-nums ${card.tone}`}>{card.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{card.hint}</p>
                </button>
              ))}
            </div>

            {/* Which form */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Form</span>
              {["all", "parent-enquiry", "tutor-registration"].map(f => (
                <button
                  key={f}
                  onClick={() => { setFeedbackFilter(f); fetchFeedback(f); }}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                    feedbackFilter === f
                      ? "bg-indigo-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  {f === "all" ? "All" : FEEDBACK_SOURCE_LABELS[f]}
                  <span className="ml-1.5 opacity-70">{f === "all" ? feedbackCounts.total || 0 : feedbackCounts[f] || 0}</span>
                </button>
              ))}
            </div>

            {feedbackError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
                {feedbackError}
              </div>
            )}

            {/* Cards */}
            {feedbackLoading ? (
              <div className="py-16 text-center">
                <RefreshCw className="mx-auto h-8 w-8 text-indigo-400 animate-spin mb-3" />
                <p className="text-sm text-slate-400">Loading feedback…</p>
              </div>
            ) : feedbackRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-16 text-center">
                <MessageSquare className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-400 dark:text-slate-500">No feedback yet</p>
                <p className="mt-1 text-sm text-slate-400 dark:text-slate-600">Issues appear here when parents or tutors send them with the Feedback button.</p>
              </div>
            ) : shownFeedback.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-12 text-center">
                <p className="text-base font-bold text-slate-400 dark:text-slate-500">Nothing at this stage</p>
                <p className="mt-1 text-sm text-slate-400 dark:text-slate-600">Choose another stage above to see those issues.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {shownFeedback.slice(0, visibleFeedbackCount).map((fb) => (
                  <FeedbackCard key={fb._id} fb={fb} onUpdate={updateFeedback} saving={savingFeedbackId === fb._id} />
                ))}
                {shownFeedback.length > visibleFeedbackCount && (
                  <ShowMoreButton onShowMore={() => setVisibleFeedbackCount((count) => count + CARD_BATCH_SIZE)}>
                    Show 10 more ({shownFeedback.length - visibleFeedbackCount} remaining)
                  </ShowMoreButton>
                )}
              </div>
            )}
          </div>
        )}

        {/* ───────────────── TUTOR DRAFTS PANEL ───────────────── */}
        {currentMainTab === "tutorDrafts" && (
          <div className="animate-slideFade">
            {/* Header */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Tutor Registration Drafts
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {tutorDrafts.length} incomplete tutor registration{tutorDrafts.length !== 1 ? "s" : ""} - auto-expire after 30 days.
                </p>
              </div>
              <button
                onClick={fetchData}
                className="flex items-center gap-2 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-violet-50 dark:bg-violet-900/20 px-4 py-2.5 text-sm font-bold text-violet-700 dark:text-violet-300 transition hover:bg-violet-100 dark:hover:bg-violet-900/40 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            {/* Search */}
            <div className="mb-6 relative">
              <input
                type="text"
                value={tutorDraftSearch}
                onChange={(e) => setTutorDraftSearch(e.target.value)}
                placeholder="Search by name, phone, city, subjects..."
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 pl-10 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-400 transition"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>

            {/* Draft Cards */}
            {filteredTutorDrafts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-16 text-center">
                <GraduationCap className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-400 dark:text-slate-500">No tutor drafts found</p>
                <p className="mt-1 text-sm text-slate-400 dark:text-slate-600">Drafts appear here when tutors save progress on the registration form.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTutorDrafts
                  .slice(0, visibleTutorDraftCount)
                  .map((draft) => {
                    const fd = draft.formData || {};
                    const isExpanded = expandedTutorDraftId === draft._id;
                    const stepLabels = ["", "Personal Info", "Teaching Profile", "Location & Docs"];
                    const stepColors = ["", "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300", "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300", "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"];

                    return (
                      <div
                        key={draft._id}
                        className="glass-card rounded-2xl overflow-hidden transition-all duration-300"
                      >
                        {/* Card Header */}
                        <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                          {/* Avatar */}
                          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-sm">
                            {(fd.name || "?")[0].toUpperCase()}
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <p className="font-bold text-slate-900 dark:text-slate-100 text-base truncate">
                                {fd.name || <span className="text-slate-400 italic">Name not provided</span>}
                              </p>
                              <span className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${stepColors[draft.stepReached] || "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                                Step {draft.stepReached} - {stepLabels[draft.stepReached] || "Unknown"}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                              {draft.phone && <span>Phone: {draft.phone}</span>}
                              {fd.city && <span>📍 {fd.city}{fd.area ? `, ${fd.area}` : ""}</span>}
                              {fd.qualification && <span>Qualification: {fd.qualification}</span>}
                              {(fd.subjects || []).length > 0 && (
                                <span>Subjects: {fd.subjects.slice(0, 3).join(", ")}{fd.subjects.length > 3 ? " +" + (fd.subjects.length - 3) : ""}</span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 font-medium">
                              Last updated: {new Date(draft.updatedAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => setExpandedTutorDraftId(isExpanded ? null : draft._id)}
                              className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                              {isExpanded ? "Hide" : "Details"}
                            </button>
                            <button
                              onClick={async () => {
                                if (!window.confirm(`Delete draft for ${fd.name || draft.phone}?`)) return;
                                const token = localStorage.getItem("adminToken");
                                try {
                                  const res = await fetch(`${API_BASE}/tutors/drafts/${draft._id}`, {
                                    method: "DELETE",
                                    headers: { Authorization: `Bearer ${token}` },
                                  });
                                  if (res.ok) {
                                    setTutorDrafts((prev) => prev.filter((d) => d._id !== draft._id));
                                  } else {
                                    alert("Failed to delete draft");
                                  }
                                } catch (err) {
                                  alert("Error: " + err.message);
                                }
                              }}
                              className="flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-900/20 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>

                        {/* Expanded Detail Panel */}
                        {isExpanded && (
                          <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-5 bg-slate-50/60 dark:bg-slate-900/30">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                              {[
                                { label: "Full Name", value: fd.name },
                                { label: "Phone", value: fd.phone || draft.phone },
                                { label: "WhatsApp", value: fd.whatsapp },
                                { label: "Email", value: fd.email },
                                { label: "Gender", value: fd.gender },
                                { label: "Date of Birth", value: fd.dob },
                                { label: "Qualification", value: fd.qualification },
                                { label: "Experience", value: fd.experience },
                                { label: "Occupation Status", value: fd.hasOccupation === "yes" ? `Working - ${fd.occupation || ""}` : "Not Working" },
                                { label: "City", value: fd.city },
                                { label: "Area", value: fd.area },
                                { label: "Full Address", value: fd.fullAddress },
                                { label: "Pincode", value: fd.pincode },
                                { label: "Has Vehicle", value: fd.hasVehicle === "yes" ? "Yes" : "No" },
                                { label: "Max Travel Distance", value: fd.maxTravelDistance },
                                { label: "Teaching Mode", value: fd.mode },
                                { label: "Grades", value: (fd.grades || []).join(", ") },
                                { label: "Boards", value: (fd.boards || []).join(", ") },
                                { label: "Subjects", value: (fd.subjects || []).join(", ") },
                                { label: "Timings", value: (fd.timings || []).join(", ") },
                                { label: "Languages", value: (fd.languages || []).join(", ") },
                                { label: "Service Areas", value: (fd.locations || []).join(", ") },
                                { label: "About", value: fd.about },
                                { label: "IP Address", value: draft.ipAddress },
                              ]
                                .filter((row) => row.value)
                                .map((row) => (
                                  <div key={row.label} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">{row.label}</p>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 break-words">{row.value}</p>
                                  </div>
                                ))}
                            </div>

                            {/* Uploaded Documents Section */}
                            {(fd.photoUrl || fd.idProofUrl || fd.expCertUrl || fd.otherDocUrl) && (
                              <div className="mt-5 space-y-2">
                                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                                  Uploaded Documents
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {[
                                    { label: "Profile Photo",          url: fd.photoUrl },
                                    { label: "ID Proof",               url: fd.idProofUrl },
                                    { label: "Education Certificate",  url: fd.expCertUrl },
                                    { label: "Resume",                 url: fd.otherDocUrl },
                                  ].filter((d) => d.url).map((doc) => (
                                    <div
                                      key={doc.label}
                                      className="flex items-center justify-between rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/40 px-4 py-3"
                                    >
                                      <div className="flex items-center gap-2">
                                        <div className="h-7 w-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                                          <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                        </div>
                                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{doc.label}</span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => openStoredDocument(doc.url)}
                                        className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                      >
                                        Open ↗
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {!(fd.photoUrl || fd.idProofUrl || fd.expCertUrl || fd.otherDocUrl) && draft.stepReached >= 3 && (
                              <div className="mt-5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 px-4 py-3 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                ⚠ No documents uploaded yet in this draft.
                              </div>
                            )}

                            <div className="mt-5 flex justify-end">
                              <a
                                href="/tutor-verification"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-90 transition cursor-pointer"
                              >
                                <GraduationCap className="h-4 w-4" />
                                Open Registration Form
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                {filteredTutorDrafts.length > visibleTutorDraftCount && (
                  <ShowMoreButton onShowMore={() => setVisibleTutorDraftCount((count) => count + CARD_BATCH_SIZE)}>
                    Show 10 more tutor drafts ({filteredTutorDrafts.length - visibleTutorDraftCount} remaining)
                  </ShowMoreButton>
                )}
              </div>
            )}
          </div>
        )}

        {["leads", "tutors"].includes(currentMainTab) && loading && !showingFirstBatch && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 text-sm font-medium text-indigo-700 dark:text-indigo-300" role="status">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Loading latest dashboard data...
          </div>
        )}

        {currentMainTab === "leads" && (
          <>

        <LeadStages
          counts={leadStageCounts}
          total={fullDataLoaded ? periodParentEnquiries.length : stagePeriod === "all" ? totalLeadCount : "…"}
          ready={fullDataLoaded}
          period={stagePeriod}
          onPeriod={setStagePeriod}
          filter={leadFilter}
          onSelect={showLeadStage}
          draftCount={totalDraftCount}
        />

        <div className="mb-6 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none">
          <div className="flex flex-wrap gap-3">
            <div className="relative min-w-[220px] flex-[1_1_320px]">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <Search className="h-5 w-5" />
              </div>
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  setTimeout(() => setShowSuggestions(false), 200);
                }}
                placeholder="Search parent, student, phone, area, subject, school..."
                className="h-11 w-full rounded-xl border border-slate-200/80 dark:border-slate-700 pl-11 pr-4 text-sm font-semibold outline-none transition duration-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              />

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-14 z-30 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 animate-slideFade">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onMouseDown={() => {
                        setSearch(suggestion);
                        setShowSuggestions(false);
                      }}
                      className="block w-full px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative w-full sm:w-52">
              <select
                value={leadFilter}
                onChange={(e) => setLeadFilter(e.target.value)}
                className="h-11 w-full appearance-none rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 pr-10 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none transition duration-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/40"
              >
                <option value="All Leads">All Leads</option>
                {LEAD_PHASES.map((phase) => (
                  <optgroup key={phase.key} label={phase.label}>
                    <option value={`phase:${phase.key}`}>All in {phase.label}</option>
                    {phase.stages.map((stage) => (
                      <option key={stage} value={stage}>{stage}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                <ChevronDown className="h-4.5 w-4.5 stroke-[2.5]" />
              </div>
            </div>

            <button
              onClick={() => setShowParents(!showParents)}
              aria-pressed={!showParents}
              className="flex items-center justify-center gap-2 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              {showParents ? "Hide Parent Leads" : "Show Parent Leads"}
            </button>

            <button
              onClick={() => setShowTutors(!showTutors)}
              aria-pressed={!showTutors}
              className="flex items-center justify-center gap-2 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              {showTutors ? "Hide Tutors" : "Show Tutors"}
            </button>

            <button
              onClick={() => {
                fetchBroadcastLogs();
                setShowLogsModal(true);
              }}
              className="flex items-center justify-center gap-2 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              <Users className="h-4 w-4" />
              View Broadcast Logs
            </button>
          </div>
        </div>

        {showParents && (
          <section className="mb-8 animate-slideFade">
            <SectionHeader
              icon={Users}
              title="Parent Leads"
              subtitle="Search, filter, and track every parent enquiry through the admission pipeline."
            />

            {/* Sub-tabs for Parent Leads */}
            <div className="mb-6 flex gap-6 overflow-x-auto whitespace-nowrap border-b border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setLeadTab("active")}
                className={`pb-4 text-sm font-semibold transition-all relative cursor-pointer ${
                  leadTab === "active"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Active Leads ({visibleLeadTotal})
                {leadTab === "active" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
              <button
                onClick={() => setLeadTab("same")}
                className={`pb-4 text-sm font-semibold transition-all relative cursor-pointer inline-flex items-center gap-1.5 ${
                  leadTab === "same"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Same Student ({fullDataLoaded ? sameStudentToCheck : "…"})
                {fullDataLoaded && sameStudentToCheck > 0 && (
                  <span className="h-2 w-2 rounded-full bg-rose-500" aria-label="Requests to check" />
                )}
                {leadTab === "same" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
              <button
                onClick={() => {
                  setLeadTab("drafts");
                  setVisibleDraftCount(CARD_BATCH_SIZE);
                }}
                className={`pb-4 text-sm font-semibold transition-all relative cursor-pointer ${
                  leadTab === "drafts"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Incomplete Drafts ({filteredDraftTotal})
                {leadTab === "drafts" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
              <button
                onClick={() => {
                  setLeadTab("resolved");
                  setVisibleDraftCount(CARD_BATCH_SIZE);
                }}
                className={`pb-4 text-sm font-semibold transition-all relative cursor-pointer ${
                  leadTab === "resolved"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Resolved ({resolvedDrafts.length})
                {leadTab === "resolved" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
              <button
                onClick={() => setLeadTab("archived")}
                className={`pb-4 text-sm font-semibold transition-all relative cursor-pointer ${
                  leadTab === "archived"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Archived
                {leadTab === "archived" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
            </div>

            {leadTab === "same" ? (
              <SameStudentPanel
                groups={sameStudentGroups}
                checkedIds={checkedSameIds}
                visibleIds={visibleLeadIds}
                ready={fullDataLoaded}
                onOpenLead={openSameStudentLead}
                onEditLead={setEditingLead}
                onToggleChecked={toggleSameChecked}
              />
            ) : leadTab === "archived" ? (
              <ArchivedLeads
                onRestored={(enquiry) =>
                  setParentEnquiries((prev) =>
                    [enquiry, ...prev.filter((item) => item._id !== enquiry._id)].sort(
                      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
                    )
                  )
                }
              />
            ) : leadTab === "active" ? (
              filteredParentEnquiries.length === 0 ? (
                <EmptyState text="No parent leads found for this search or filter." />
              ) : (
                <div className="xl:overflow-hidden xl:rounded-2xl xl:bg-white xl:dark:bg-slate-900 xl:shadow-[0_1px_3px_rgba(15,23,42,0.05)] xl:dark:shadow-none">
                  <div className="hidden gap-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 xl:grid xl:grid-cols-[2.25rem_minmax(0,1.75fr)_minmax(0,1.25fr)_minmax(0,0.95fr)_minmax(0,0.95fr)_10rem_10.25rem]">
                    <span>#</span>
                    <span>Parent</span>
                    <span>Students</span>
                    <span>Plan &amp; Fee</span>
                    <span>Submitted</span>
                    <span>Status</span>
                    <span className="text-right">Action</span>
                  </div>
                  <div className="space-y-3 xl:space-y-0 xl:divide-y xl:divide-slate-100 xl:dark:divide-slate-800">
                  {filteredParentEnquiries.slice(0, visibleLeadCount).map((p, leadIndex) => {
                    const currentStatus = normalizeLeadStatus(p.status);
                    const submittedAt = formatSubmittedDate(p.createdAt);
                    const online = isOnlineLead(p);
                    const leadLocation = getLeadLocation(p);

                    const borderColors = {
                      "New Lead": "border-l-4 border-l-indigo-500",
                      "Lead Posted": "border-l-4 border-l-sky-500",
                      "Fees Finalized": "border-l-4 border-l-purple-500",
                      "Demo Scheduled": "border-l-4 border-l-amber-500",
                      "Demo Cancelled": "border-l-4 border-l-orange-400",
                      "Feedback Pending": "border-l-4 border-l-orange-500",
                      "Enrolled": "border-l-4 border-l-emerald-600",
                      "Rejected": "border-l-4 border-l-red-500",
                    };
                    const borderClass = borderColors[currentStatus] || "border-l-4 border-l-slate-400";
                    const isExpanded = expandedLeadIds.includes(p._id) || matchingLeadId === p._id;
                    const leadName = p.parentName || p.name || "Unnamed Parent";
                    const toggleMatching = () => {
                      if (matchingLeadId === p._id) {
                        setMatchingLeadId(null);
                        setSelectedTutorIds([]);
                        setTutorPanelTab("matches");
                        setTutorSearchQuery("");
                      } else {
                        setMatchingLeadId(p._id);
                        setSelectedTutorIds([]);
                        setTutorPanelTab("matches");
                        setTutorSearchQuery("");
                      }
                    };

                    return (
                      <div key={p._id} id={`lead-${p._id}`} className={`scroll-mt-24 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none xl:rounded-none xl:shadow-none ${borderClass} ${isExpanded ? "xl:bg-slate-50/70 xl:dark:bg-slate-800/25" : "xl:bg-transparent xl:dark:bg-transparent"}`}>
                        <div
                          role="button"
                          tabIndex={0}
                          aria-expanded={isExpanded}
                          onClick={() => toggleExpanded(setExpandedLeadIds, p._id)}
                          onKeyDown={(e) => {
                            if (e.target !== e.currentTarget) return;
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              toggleExpanded(setExpandedLeadIds, p._id);
                            }
                          }}
                          className="grid cursor-pointer grid-cols-2 gap-x-4 gap-y-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:px-5 xl:items-center xl:gap-4 xl:grid-cols-[2.25rem_minmax(0,1.75fr)_minmax(0,1.25fr)_minmax(0,0.95fr)_minmax(0,0.95fr)_10rem_10.25rem]"
                        >
                          <span className="hidden text-sm font-medium tabular-nums text-slate-400 xl:block">
                            {String(leadIndex + 1).padStart(2, "0")}
                          </span>

                          <div className="col-span-2 flex min-w-0 items-center gap-3 xl:col-span-1">
                            <span className="shrink-0"><Avatar name={leadName} /></span>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 break-words text-[15px] font-semibold text-slate-900 dark:text-white">
                                <span className="min-w-0 break-words">{leadName}</span>
                                {p.odooSyncStatus === "failed" && (
                                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" aria-label="Odoo sync failed" />
                                )}
                              </p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">
                                {p.phone || "No phone"}
                                {p.requirementId ? <span className="text-slate-400 dark:text-slate-500"> · {p.requirementId}</span> : null}
                              </p>
                              {sameStudentByLead.has(p._id) && !checkedSameIds.has(sameStudentByLead.get(p._id).id) ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    showSameStudents(sameStudentByLead.get(p._id));
                                  }}
                                  title="This student's name is in another request too. Click to compare them."
                                  className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 transition cursor-pointer ${
                                    sameStudentByLead.get(p._id).level === "name"
                                      ? "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                                      : "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
                                  }`}
                                >
                                  <UsersRound className="h-3 w-3" />
                                  Same student · {sameStudentByLead.get(p._id).rows.length} requests
                                </button>
                              ) : null}
                              {p.whatsapp && !sameNumber(p.whatsapp, p.phone) ? (
                                <p
                                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400"
                                  title="This parent's WhatsApp number is different from their phone number. WhatsApp messages go here."
                                >
                                  WhatsApp: {p.whatsapp}
                                </p>
                              ) : null}
                              {p.adminNotes ? (
                                <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400" title={p.adminNotes}>
                                  <StickyNote className="h-3 w-3 shrink-0" aria-label="Special note" />
                                  <span className="truncate">{p.adminNotes}</span>
                                </p>
                              ) : null}
                              {currentStatus === "Rejected" && p.lostReason ? (
                                <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-400" title={`Why rejected: ${p.lostReason}`}>
                                  <XCircle className="h-3 w-3 shrink-0" aria-label="Why rejected" />
                                  <span className="truncate">{p.lostReason}</span>
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="order-last col-span-2 flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 xl:order-none xl:col-span-1 xl:col-start-7 xl:row-start-1 xl:justify-end xl:gap-1.5 xl:border-0 xl:pt-0">
                            <IconAction
                              label={isExpanded ? "Hide details" : "View details"}
                              icon={isExpanded ? ChevronUp : Eye}
                              tone="indigo"
                              onClick={() => toggleExpanded(setExpandedLeadIds, p._id)}
                            />
                            <IconAction
                              label={matchingLeadId === p._id ? "Close tutor search" : "Search tutor"}
                              icon={Search}
                              tone={matchingLeadId === p._id ? "dark" : "emerald"}
                              onClick={toggleMatching}
                            />
                            <IconAction
                              label="Send feedback form"
                              icon={Calendar}
                              tone="amber"
                              onClick={() => setDemoAssignLead(p)}
                            />
                            <IconAction
                              label="Edit details"
                              icon={Edit}
                              tone="slate"
                              onClick={() => setEditingLead(p)}
                            />
                            <IconAction
                              label="Archive enquiry"
                              icon={Archive}
                              tone="rose"
                              onClick={() => {
                                if (window.confirm(`Archive ${enquiryLabel(p)}?\n\nIt moves to the Archived tab and can be restored from there.`)) {
                                  handleDeleteParentEnquiry(p._id);
                                }
                              }}
                            />
                          </div>

                          <div className="col-span-2 min-w-0 text-sm text-slate-700 dark:text-slate-200 xl:col-span-1 xl:col-start-3 xl:row-start-1">
                            <CellLabel>Students</CellLabel>
                            {p.wards?.length ? (
                              <>
                                <p className="break-words font-medium">
                                  {p.wards.map((w) => `${w.studentName || w.fullName || "Student"}${w.classGrade ? ` (${w.classGrade})` : ""}`).join(", ")}
                                </p>
                                <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                                  {getSubjects(p.wards[0]?.subjectsNeeded)}
                                  {p.wards.length > 1 ? ` · ${p.wards.length} students` : ""}
                                </p>
                              </>
                            ) : (
                              <p className="text-slate-400">No ward data</p>
                            )}
                          </div>

                          <div className="min-w-0 text-sm xl:col-start-4 xl:row-start-1">
                            <CellLabel>Plan &amp; Fee</CellLabel>
                            {p.planType ? (
                              <>
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {p.monthlyFees ? `₹${p.monthlyFees.toLocaleString("en-IN")}` : "—"}
                                  <span className="font-normal text-slate-500 dark:text-slate-400">/mo</span>
                                </p>
                                <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                                  {p.planType}
                                  {p.daysPerWeek ? ` · ${p.daysPerWeek}d × ${p.hoursPerDay || "?"}h` : ""}
                                </p>
                              </>
                            ) : (
                              <p className="text-slate-400">No plan</p>
                            )}
                          </div>

                          <div className="min-w-0 text-sm xl:col-start-5 xl:row-start-1">
                            <CellLabel>Submitted</CellLabel>
                            <p className="text-slate-700 dark:text-slate-200">{submittedAt}</p>
                            <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                              {online ? "Online" : leadLocation || "—"}
                            </p>
                          </div>

                          <div className="col-span-2 flex flex-wrap items-center gap-2 xl:col-span-1 xl:col-start-6 xl:row-start-1" onClick={(e) => e.stopPropagation()}>
                            <label className="relative inline-flex">
                              <span className="sr-only">Lead status</span>
                              <select
                                value={currentStatus}
                                onChange={(e) => changeLeadStatus(p, e.target.value)}
                                className={`h-8 appearance-none rounded-full border pl-3 pr-8 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${STATUS_SELECT_TONES[getStatusColor(currentStatus)] || STATUS_SELECT_TONES.slate}`}
                              >
                                {LEAD_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-70" />
                            </label>
                          </div>
                        </div>

                        {isExpanded && (
                        <div className="px-3 pb-4 sm:px-5 animate-slideFade">
                        <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none ring-1 ring-slate-200/70 dark:ring-slate-800">
                        <div className="border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/80 dark:to-slate-900 px-4 py-4 sm:px-5">
                          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="min-w-0 break-words text-base font-semibold text-slate-900 dark:text-slate-100">
                                  Lead details
                                </h3>

                                {p.odooSyncStatus === "failed" ? null : (p.odooSyncStatus === "synced" || p.odooLeadId) ? (
                                  <Badge text={`Odoo Synced${p.odooLeadId ? ` (#${p.odooLeadId})` : ""}`} color="emerald" />
                                ) : null}

                                {p.hiddenDuplicateCount > 0 && (
                                  <Badge
                                    text={`${p.hiddenDuplicateCount} older duplicate ${p.hiddenDuplicateCount === 1 ? "enquiry" : "enquiries"} hidden`}
                                    color="yellow"
                                  />
                                )}

                                {online && <Badge text="Online" color="blue" />}

                                {!online && leadLocation && (
                                  <Badge text={leadLocation} color="slate" />
                                )}

                              </div>

                              {p.odooSyncStatus === "failed" && (
                                <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span className="min-w-0 break-words">
                                    Odoo sync failed{p.odooSyncError ? `: ${p.odooSyncError}` : ""}
                                  </span>
                                </p>
                              )}

                              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                <span>Submitted: {submittedAt}</span>
                                {p.geoInfo?.city && (
                                  <span className="text-emerald-700 dark:text-emerald-400">
                                    Filled from: {p.geoInfo.city}{p.geoInfo.region ? `, ${p.geoInfo.region}` : ""}
                                  </span>
                                )}
                                {p.ipAddress && <span className="min-w-0 break-all">IP: {p.ipAddress}</span>}
                              </p>
                            </div>

                          </div>
                        </div>

                        <div className="px-4 pt-4 sm:px-5">
                          <CallFollowUpCard lead={p} onSave={updateLeadCall} showCall={false} />
                        </div>

                        <div className="grid items-stretch gap-4 px-4 pt-4 sm:px-5 lg:grid-cols-3">
                          <DetailSection icon={User} tone="text-indigo-500" title="Parent">
                            <DetailItem label="Name" value={p.parentName || p.name} />
                            <DetailItem label="Phone" value={p.phone} />
                            <DetailItem
                              label="WhatsApp"
                              value={
                                p.whatsapp && !sameNumber(p.whatsapp, p.phone)
                                  ? `${p.whatsapp} (different from phone; WhatsApp messages go here)`
                                  : p.phone ? "Same as phone" : ""
                              }
                            />
                            <DetailItem label="Email" value={p.email} />
                            {p.occupation && (
                              <DetailItem
                                label="Occupation"
                                value={`${p.occupation}${p.occupationType ? ` (${p.occupationType})` : ""}`}
                              />
                            )}
                            {p.professionType && <DetailItem label="Profession" value={p.professionType} />}
                            {p.businessName && <DetailItem label="Business" value={p.businessName} />}
                            {p.otherOccupation && <DetailItem label="Other Occupation" value={p.otherOccupation} />}
                            {p.address ? (
                              <DetailItem label="Address" value={p.address} />
                            ) : (
                              <>
                                <DetailItem label="Area" value={p.area} />
                                <DetailItem label="PIN Code" value={p.pincode} />
                              </>
                            )}
                          </DetailSection>

                          <DetailSection icon={CreditCard} tone="text-emerald-500" title="Plan & Fee">
                            <DetailItem label="Plan" value={p.planType ? p.planType.charAt(0).toUpperCase() + p.planType.slice(1) : ""} />
                            <DetailItem
                              label="Sessions"
                              value={[
                                p.daysPerWeek ? `${p.daysPerWeek} days / week` : "",
                                p.hoursPerDay ? `${p.hoursPerDay} hr each` : "",
                              ].filter(Boolean).join(" · ")}
                            />
                            <DetailItem
                              label="Monthly Fee"
                              value={p.monthlyFees ? (
                                <span className="text-base font-bold text-slate-900 dark:text-white">
                                  ₹{p.monthlyFees.toLocaleString("en-IN")}
                                </span>
                              ) : ""}
                            />
                            {p.totalBaseFee && p.totalBaseFee !== p.monthlyFees ? (
                              <DetailItem label="Base Fee" value={`₹${p.totalBaseFee.toLocaleString("en-IN")}`} />
                            ) : null}
                            {p.siblingDiscount > 0 ? (
                              <DetailItem
                                label="Sibling Discount"
                                value={`-₹${p.siblingDiscount.toLocaleString("en-IN")} (${p.siblingConcessionPercent}%)`}
                              />
                            ) : null}
                            {p.pricingConsent !== undefined && (
                              <DetailItem label="Pricing Consent" value={p.pricingConsent ? "Agreed" : "No"} />
                            )}
                          </DetailSection>

                          <DetailSection icon={Clock} tone="text-purple-500" title="Class & Tutor Preference">
                            <DetailItem label="Mode" value={p.preferredMode} />
                            <DetailItem label="Class Time" value={getClassTime(p)} />
                            <DetailItem label="Duration" value={getClassDuration(p)} />
                            <DetailItem label="Days" value={getPreferredDays(p.preferredDays)} />
                            <DetailItem label="Tutor Gender" value={p.preferredGender} />
                          </DetailSection>
                        </div>

                        <div className="px-4 py-4 sm:px-5">
                          <DetailSection
                            icon={GraduationCap}
                            tone="text-indigo-500"
                            title={p.wards?.length > 1 ? `Students (${p.wards.length})` : "Student"}
                          >
                            {p.wards?.length ? (
                              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {p.wards.map((ward, index) => (
                                  <div key={index} className="grid grid-cols-2 gap-x-6 gap-y-3 py-3 sm:grid-cols-3 lg:grid-cols-6">
                                    <DetailField
                                      label={p.wards.length > 1 ? `Student ${index + 1}` : "Name"}
                                      value={ward.studentName || ward.fullName}
                                      strong
                                    />
                                    <DetailField label="Class" value={ward.classGrade} />
                                    <DetailField label="Board" value={ward.curriculum} />
                                    <DetailField label="Subjects" value={getSubjects(ward.subjectsNeeded)} />
                                    <DetailField label="School" value={ward.schoolName} />
                                    <DetailField label="Special Notes" value={ward.specialNeeds} />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="py-2 text-sm text-slate-500 dark:text-slate-400">No ward data available.</p>
                            )}
                          </DetailSection>
                        </div>

                        {/* Expandable Match Tutors Panel */}
                        <div className="border-t border-slate-100 dark:border-slate-800 px-4 py-4 sm:px-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              {p.requirementId && (
                                <span className="rounded-full bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                  ID: {p.requirementId}
                                </span>
                              )}
                              {p.assignedTutor && (
                                <span className="rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                  Assigned Tutor: {p.assignedTutor}
                                </span>
                              )}
                              {p.assignedTutor && <UnassignTutorButton onClick={() => handleUnassignTutor(p)} />}
                              <SendTermsButton lead={p} sending={sendingTermsId === p._id} onClick={() => handleSendTerms(p)} />
                            </div>

                            <button
                              onClick={() => {
                                if (matchingLeadId === p._id) {
                                  setMatchingLeadId(null);
                                  setSelectedTutorIds([]);
                                  setTutorPanelTab("matches");
                                  setTutorSearchQuery("");
                                } else {
                                  setMatchingLeadId(p._id);
                                  setSelectedTutorIds([]);
                                  setTutorPanelTab("matches");
                                  setTutorSearchQuery("");
                                }
                              }}
                              className={`h-11 flex items-center justify-center gap-1.5 rounded-2xl px-5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                                matchingLeadId === p._id
                                  ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm"
                                  : "bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40"
                              }`}
                            >
                              <Search className="h-4 w-4" />
                              {matchingLeadId === p._id ? "Close Search" : "Search Tutor"}
                            </button>
                          </div>

                          {matchingLeadId === p._id && (
                            <div className="mt-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 p-5 animate-slideFade">
                              <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 dark:border-slate-700 pb-4">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                    Matching Tutors ({matchedTutors.length} found)
                                  </h4>
                                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                                    Matched on Grade, Timing, Gender, and Locality.
                                  </p>
                                </div>

                                {!loadingMatches && matchedTutors.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-2">
                                    {/* Select All */}
                                    <button
                                      onClick={() => {
                                        if (selectedTutorIds.length === matchedTutors.length) {
                                          setSelectedTutorIds([]);
                                        } else {
                                          setSelectedTutorIds(matchedTutors.map(t => t._id));
                                        }
                                      }}
                                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
                                    >
                                      {selectedTutorIds.length === matchedTutors.length
                                        ? "Deselect All"
                                        : "Select All"}
                                    </button>

                                    {/* Action dropdown/buttons */}
                                    {selectedTutorIds.length > 0 && (
                                      <>
                                        {DASHBOARD_CAN_SEND && (<>
                                        <button
                                          onClick={() => {
                                            setBroadcastType("whatsapp");
                                            setBroadcastResults([]);
                                            setSelectedTemplateId("");
                                            fetchWhatsAppTemplates();
                                            setShowBroadcastModal(true);
                                          }}
                                          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer shadow-sm shadow-emerald-600/10"
                                        >
                                          Send WhatsApp ({selectedTutorIds.length})
                                        </button>
                                        <button
                                          onClick={() => {
                                            if (window.confirm(`Send email to ${selectedTutorIds.length} tutors?`)) {
                                              alert("Emails dispatched successfully!");
                                              setSelectedTutorIds([]);
                                            }
                                          }}
                                          className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition cursor-pointer shadow-sm shadow-indigo-600/10"
                                        >
                                          Send Email ({selectedTutorIds.length})
                                        </button>
                                        </>)}
                                        {selectedTutorIds.length === 1 && (
                                          <button
                                            onClick={() => {
                                              if (window.confirm("Assign this tutor to the lead?")) {
                                                handleAssignTutor(selectedTutorIds[0]);
                                              }
                                            }}
                                            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition cursor-pointer shadow-sm shadow-indigo-600/10"
                                          >
                                            Assign Tutor
                                          </button>
                                        )}
                                        <button
                                          onClick={() => setSelectedTutorIds([])}
                                          className="rounded-xl bg-slate-200 dark:bg-slate-700 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition cursor-pointer"
                                        >
                                          Clear Selection
                                        </button>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Tab selector for Best Matches vs Search All Tutors */}
                              <div className="mb-4 flex border-b border-slate-200/80 dark:border-slate-700 text-xs font-bold uppercase tracking-wider">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTutorPanelTab("matches");
                                    setSelectedTutorIds([]);
                                  }}
                                  className={`pb-2.5 pr-4 transition-all relative cursor-pointer ${
                                    tutorPanelTab === "matches" ? "text-indigo-600 dark:text-indigo-400 font-bold" : "text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                                  }`}
                                >
                                  Best Matches ({matchedTutors.length})
                                  {tutorPanelTab === "matches" && (
                                    <span className="absolute bottom-0 left-0 right-4 h-0.5 bg-indigo-600 dark:bg-indigo-500 rounded-full" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTutorPanelTab("all");
                                    setSelectedTutorIds([]);
                                  }}
                                  className={`pb-2.5 px-4 transition-all relative cursor-pointer ${
                                    tutorPanelTab === "all" ? "text-indigo-600 dark:text-indigo-400 font-bold" : "text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                                  }`}
                                >
                                  Search Other Tutors
                                  {tutorPanelTab === "all" && (
                                    <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-indigo-600 dark:bg-indigo-500 rounded-full" />
                                  )}
                                </button>
                              </div>

                              {loadingMatches && tutorPanelTab === "matches" ? (
                                <div className="py-12 text-center text-xs font-bold text-slate-500 dark:text-slate-400 flex flex-col items-center justify-center gap-2">
                                  <RefreshCw className="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" />
                                  Searching Master Tutors at database level...
                                </div>
                              ) : (() => {
                                // Decide list of tutors to display based on selected tab
                                let tutorsList = [];
                                if (tutorPanelTab === "matches") {
                                  tutorsList = matchedTutors;
                                } else {
                                  // "Search Other Tutors" filters over ALL loaded database tutors
                                  tutorsList = uniqueTutors.filter(t => {
                                    const q = tutorSearchQuery.toLowerCase().trim();
                                    if (!q) return false; // Show nothing by default until query is typed
                                    return (
                                      String(t.name || "").toLowerCase().includes(q) ||
                                      String(t.phone || "").toLowerCase().includes(q) ||
                                      String(t.whatsapp || "").toLowerCase().includes(q) ||
                                      String(t.email || "").toLowerCase().includes(q) ||
                                      String(t.tutorCode || "").toLowerCase().includes(q)
                                    );
                                  });
                                }

                                return (
                                  <>
                                    {tutorPanelTab === "all" && (
                                      <div className="mb-4 relative">
                                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                                          <Search className="h-3.5 w-3.5" />
                                        </span>
                                        <input
                                          type="text"
                                          placeholder="Type name, phone, email, or code to search any tutor..."
                                          value={tutorSearchQuery}
                                          onChange={(e) => setTutorSearchQuery(e.target.value)}
                                          className="w-full h-10 pl-9 pr-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 dark:text-slate-200"
                                        />
                                      </div>
                                    )}

                                    {tutorPanelTab === "all" && !tutorSearchQuery.trim() && (
                                      <div className="py-8 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                                        Enter search query above to find any tutor in the master database.
                                      </div>
                                    )}

                                    {tutorPanelTab === "matches" && tutorsList.length === 0 && (
                                      <div className="py-6 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                                        No best matches found for this tuition location.
                                      </div>
                                    )}

                                    {tutorSearchQuery.trim() && tutorPanelTab === "all" && tutorsList.length === 0 && (
                                      <div className="py-6 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                                        No tutors found matching your search.
                                      </div>
                                    )}

                                    {tutorsList.length > 0 && (
                                      <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                                        {tutorsList.slice(0, visibleTutorPanelCount).map(t => {
                                    const isSelected = selectedTutorIds.includes(t._id);
                                    return (
                                      <div
                                        key={t._id}
                                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border transition duration-200 bg-white dark:bg-slate-800 ${
                                          isSelected ? "border-indigo-400 bg-indigo-50/20 dark:border-indigo-600 dark:bg-indigo-900/30" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                                        }`}
                                      >
                                        <div className="flex items-center gap-3">
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => {
                                              if (isSelected) {
                                                setSelectedTutorIds(selectedTutorIds.filter(id => id !== t._id));
                                              } else {
                                                setSelectedTutorIds([...selectedTutorIds, t._id]);
                                              }
                                            }}
                                            className="h-4.5 w-4.5 rounded text-indigo-600 dark:text-indigo-400 dark:bg-slate-900 border-slate-300 dark:border-slate-600 focus:ring-indigo-500"
                                          />
                                          {t.photo ? (
                                            <img
                                              src={t.photo}
                                              alt={t.name}
                                              className="h-12 w-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                                            />
                                          ) : (
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-100 dark:from-indigo-900 dark:to-indigo-900 text-xs font-bold text-indigo-600 dark:text-indigo-300">
                                              {t.name?.charAt(0) || "?"}
                                            </div>
                                          )}

                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <p className="font-semibold text-slate-900 dark:text-white text-sm">{t.name}</p>

                                              {/* Match % badge */}
                                              {t.matchPercentage !== undefined && t.matchPercentage > 0 ? (
                                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border ${
                                                  t.matchPercentage >= 80
                                                    ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                                    : t.matchPercentage >= 60
                                                    ? "bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                                                    : "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                                                }`}>
                                                  {t.matchPercentage}% Match
                                                </span>
                                              ) : (
                                                <span className="inline-flex items-center rounded-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 text-xs font-bold text-slate-500 dark:text-slate-300">
                                                  No Match
                                                </span>
                                              )}

                                              {/* Distance badge */}
                                              {t.distanceTier && t.distanceTier !== "Unknown" && (
                                                <span className="inline-flex items-center rounded-full bg-violet-50 dark:bg-violet-900/30 border border-violet-200 dark:border-violet-800 px-2 py-0.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                                                  📍 {t.distanceTier}
                                                </span>
                                              )}

                                              {/* Onboarding badge */}
                                              {t.onboardingCompleted ? (
                                                <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                                  🟢 Ready to Broadcast
                                                </span>
                                              ) : t.onboardingMessageSentAt ? (
                                                <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                                                  🟡 Onboarding Sent
                                                </span>
                                              ) : (
                                                <span className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-900/30 border border-orange-200 dark:border-orange-800 px-2 py-0.5 text-xs font-bold text-orange-700 dark:text-orange-300">
                                                  🟠 Onboarding Pending
                                                </span>
                                              )}

                                              {/* Broadcast status overlay */}
                                              {t.broadcastStatus && (
                                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border ${
                                                  t.broadcastResponseStatus === "Assigned"
                                                    ? "bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                                                    : t.broadcastResponseStatus === "Interested"
                                                    ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                                    : t.broadcastResponseStatus === "Not Interested"
                                                    ? "bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
                                                    : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300"
                                                }`}>
                                                  {t.broadcastResponseStatus === "Assigned" ? "✓ Assigned" :
                                                   t.broadcastResponseStatus === "Interested" ? "✓ Interested" :
                                                   t.broadcastResponseStatus === "Not Interested" ? "✗ Not Interested" :
                                                   t.broadcastStatus === "Sent" || t.broadcastStatus === "Delivered" ? "📤 Sent" :
                                                   t.broadcastStatus === "Failed" ? "⚠ Failed" :
                                                   "Already Broadcast"}
                                                </span>
                                              )}
                                            </div>

                                            <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-bold">
                                              <span className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 rounded-full">
                                                {t.gender || "N/A"}
                                              </span>
                                              <span className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 rounded-full">
                                                Exp: {t.experience || "N/A"}
                                              </span>
                                              <span className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 rounded-full">
                                                {t.area || t.location || "N/A"}
                                              </span>
                                              {t.grades?.length > 0 && (
                                                <span className="bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800 px-2 py-0.5 rounded-full text-indigo-600 dark:text-indigo-300">
                                                  {t.grades.join(", ")}
                                                </span>
                                              )}
                                              {t.boards?.length > 0 && (
                                                <span className="bg-teal-50 dark:bg-teal-900/30 border border-teal-100 dark:border-teal-800 px-2 py-0.5 rounded-full text-teal-700 dark:text-teal-300">
                                                  {t.boards.slice(0,3).join(" • ")}
                                                </span>
                                              )}
                                              {t.subjects?.length > 0 && (
                                                <span className="bg-purple-50 dark:bg-purple-900/30 border border-purple-100 dark:border-purple-800 px-2 py-0.5 rounded-full text-purple-700 dark:text-purple-300">
                                                  {t.subjects.slice(0,3).join(", ")}
                                                </span>
                                              )}
                                              <span className={`px-2 py-0.5 rounded-full border ${
                                                t.availabilityStatus === "Available"
                                                  ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                                  : t.availabilityStatus === "Busy"
                                                  ? "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                                                  : t.availabilityStatus === "Blocked"
                                                  ? "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
                                                  : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300"
                                              }`}>
                                                {t.availabilityStatus || "Available"}
                                              </span>
                                              <span className={`px-2 py-0.5 rounded-full border ${
                                                t.status === "approved"
                                                  ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                                  : t.status === "rejected"
                                                  ? "bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
                                                  : "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                                              }`}>
                                                {t.status?.toUpperCase() || "PENDING"}
                                              </span>
                                              {t.qualification && (
                                                <span className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 rounded-full">
                                                  {t.qualification}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <button
                                            onClick={() => {
                                              setAssignModalTutorId(t._id);
                                              setAssignModalTutorName(t.name || "");
                                              setAssignDemoDate("");
                                              setAssignDemoTime("");
                                              setSendFeedbackToParent(true);
                                            }}
                                            className="px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 rounded-xl transition cursor-pointer"
                                          >
                                            Send Feedback Form
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                  {tutorsList.length > visibleTutorPanelCount && (
                                    <div className="text-center">
                                      <ShowMoreButton onShowMore={() => setVisibleTutorPanelCount((count) => count + CARD_BATCH_SIZE)}>
                                        Show 10 more tutors ({tutorsList.length - visibleTutorPanelCount} remaining)
                                      </ShowMoreButton>
                                    </div>
                                  )}
                                </div>
                              )}
                            </>
                          );
                        })()}
                            </div>
                          )}
                        </div>
                        </div>
                        </div>
                        )}
                      </div>
                    );
                  })}
                  </div>
                  {filteredParentEnquiries.length > visibleLeadCount && (
                    <div className="border-t border-slate-100 dark:border-slate-800 p-4 text-center">
                      <ShowMoreButton onShowMore={() => setVisibleLeadCount((count) => count + CARD_BATCH_SIZE)}>
                        Show 10 more leads ({filteredParentEnquiries.length - visibleLeadCount} remaining)
                      </ShowMoreButton>
                    </div>
                  )}
                </div>
              )
            ) : leadTab === "resolved" ? (
              resolvedDrafts.length === 0 ? (
                <EmptyState
                  text={
                    noSearch
                      ? "No resolved drafts yet. Mark an incomplete draft as resolved and it moves here."
                      : "No resolved drafts found for this search."
                  }
                />
              ) : (
                <DraftLeadsTable
                  key="resolved"
                  resolved
                  drafts={resolvedDrafts}
                  visibleCount={visibleDraftCount}
                  onShowMore={() => setVisibleDraftCount((count) => count + CARD_BATCH_SIZE)}
                  onFollowUp={updateDraftFollowUp}
                  onDelete={handleDeleteDraft}
                />
              )
            ) : (
              openDrafts.length === 0 ? (
                <EmptyState
                  text={
                    noSearch
                      ? "No incomplete drafts to follow up."
                      : "No incomplete draft leads found for this search."
                  }
                />
              ) : (
                <DraftLeadsTable
                  key="open"
                  drafts={openDrafts}
                  visibleCount={visibleDraftCount}
                  onShowMore={() => setVisibleDraftCount((count) => count + CARD_BATCH_SIZE)}
                  onFollowUp={updateDraftFollowUp}
                  onDelete={handleDeleteDraft}
                />
              )
            )}
          </section>
        )}
          </>
        )}

        {currentMainTab === "tutors" && (
          <>
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <MiniStat title="Pending Tutors" value={pendingTutors} color="yellow" icon={Clock} />
          <MiniStat title="Approved Tutors" value={approvedTutors} color="green" icon={CheckCircle2} />
          <MiniStat title="Rejected Tutors" value={rejectedTutors} color="red" icon={XCircle} />
        </div>

        <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search tutors</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by tutor ID (e.g. TUT0192), name, subject, location, email or phone..."
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-10 pr-4 text-sm font-medium text-slate-800 dark:text-white outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/40"
            />
          </label>
          <button
            type="button"
            onClick={() => setShowTutors(!showTutors)}
            aria-pressed={!showTutors}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
          >
            {showTutors ? "Hide Tutors" : "Show Tutors"}
          </button>
        </div>

        {!showTutors && <EmptyState text="The tutor list is hidden. Use Show Tutors to display it again." />}

        {showTutors && (
          <section className="mb-8 animate-slideFade">
            <SectionHeader
              icon={Award}
              title="Tutors"
              subtitle="Approve, reject, edit, and manage tutors."
            />

            {tutors.length === 0 ? (
              <EmptyState text="No tutors yet." />
            ) : filteredTutors.length === 0 ? (
              <EmptyState text="No tutors match your search." />
            ) : (
              <div className="xl:overflow-hidden xl:rounded-2xl xl:bg-white xl:dark:bg-slate-900 xl:shadow-[0_1px_3px_rgba(15,23,42,0.05)] xl:dark:shadow-none">
                <div className="hidden gap-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 xl:grid xl:grid-cols-[2.25rem_minmax(0,1.5fr)_minmax(0,1.05fr)_minmax(0,0.6fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_10.5rem_14rem]">
                  <span>#</span>
                  <span>Tutor</span>
                  <span>Phone / WhatsApp</span>
                  <span>Experience</span>
                  <span>Locations</span>
                  <span>Form submitted</span>
                  <span>Status</span>
                  <span className="text-right">Action</span>
                </div>
                <div className="space-y-3 xl:space-y-0 xl:divide-y xl:divide-slate-100 xl:dark:divide-slate-800">
                {filteredTutors.slice(0, visibleTutorCount).map((t, tutorIndex) => {
                  const statusBorderColors = {
                    approved: "border-l-4 border-l-emerald-500",
                    rejected: "border-l-4 border-l-rose-500",
                    pending: "border-l-4 border-l-amber-500",
                  };
                  const tStatus = t.status || "pending";
                  const tBorderClass = statusBorderColors[tStatus] || "border-l-4 border-l-slate-400";
                  const isTutorExpanded = expandedTutorIds.includes(t._id);
                  const markOnboarded = async () => {
                    if (!window.confirm(`Mark ${t.name} as Onboarding Completed? This will also set status to Approved.`)) return;
                    try {
                      const token = localStorage.getItem("adminToken");
                      const res = await fetch(`${API_BASE}/tutors/${t._id}/mark-onboarded`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ onboardingCompleted: true }),
                      });
                      if (res.ok) { alert("✅ Tutor marked as Onboarding Completed!"); fetchData(); }
                      else { const d = await res.json(); alert(`Failed: ${d.message}`); }
                    } catch (err) { console.error(err); alert("Error updating tutor onboarding."); }
                  };
                  const resetOnboarding = async () => {
                    if (!window.confirm(`Reset onboarding for ${t.name}?`)) return;
                    try {
                      const token = localStorage.getItem("adminToken");
                      const res = await fetch(`${API_BASE}/tutors/${t._id}/mark-onboarded`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ onboardingCompleted: false }),
                      });
                      if (res.ok) { alert("✅ Onboarding reset to Pending."); fetchData(); }
                      else { const d = await res.json(); alert(`Failed: ${d.message}`); }
                    } catch (err) { console.error(err); alert("Error resetting onboarding."); }
                  };
                  const onboardingBadge = t.onboardingCompleted
                    ? { text: "Onboarded", color: "emerald" }
                    : t.onboardingMessageSentAt
                    ? { text: "Onboarding Sent", color: "orange" }
                    : { text: "Onboarding Pending", color: "slate" };

                  return (
                    <div key={t._id} className={`overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none xl:rounded-none xl:shadow-none ${tBorderClass} ${isTutorExpanded ? "xl:bg-slate-50/70 xl:dark:bg-slate-800/25" : "xl:bg-transparent xl:dark:bg-transparent"}`}>
                      <div
                        role="button"
                        tabIndex={0}
                        aria-expanded={isTutorExpanded}
                        onClick={() => toggleExpanded(setExpandedTutorIds, t._id)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleExpanded(setExpandedTutorIds, t._id);
                          }
                        }}
                        className="grid cursor-pointer grid-cols-2 gap-x-4 gap-y-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:px-5 xl:items-center xl:gap-4 xl:grid-cols-[2.25rem_minmax(0,1.5fr)_minmax(0,1.05fr)_minmax(0,0.6fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_10.5rem_14rem]"
                      >
                        <span className="hidden text-sm font-medium tabular-nums text-slate-400 xl:block">
                          {String(tutorIndex + 1).padStart(2, "0")}
                        </span>

                        <div className="col-span-2 flex min-w-0 items-center gap-3 xl:col-span-1">
                          <span className="shrink-0"><Avatar name={t.name} src={t.photo} /></span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-900 dark:text-white">
                              <span className="min-w-0 break-words">{t.name || "Unnamed Tutor"}</span>
                              {t.odooSyncStatus === "failed" && (
                                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" aria-label="Odoo sync failed" />
                              )}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400 [overflow-wrap:anywhere]">
                              {t.tutorCode && (
                                <span className="mr-1.5 font-semibold text-indigo-600 dark:text-indigo-300">{t.tutorCode}</span>
                              )}
                              {t.email || "No email"}
                            </p>
                          </div>
                        </div>

                        <div className="order-last col-span-2 flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 xl:order-none xl:col-span-1 xl:col-start-8 xl:row-start-1 xl:flex-nowrap xl:justify-end xl:gap-1.5 xl:border-0 xl:pt-0">
                          <IconAction label={isTutorExpanded ? "Hide details" : "View details"} icon={isTutorExpanded ? ChevronUp : Eye} tone="indigo" compact onClick={() => toggleExpanded(setExpandedTutorIds, t._id)} />
                          <IconAction label="Approve" icon={Check} tone="emerald" compact onClick={() => approveTutor(t._id)} />
                          <IconAction label="Reject" icon={X} tone="rose" compact onClick={() => rejectTutor(t._id)} />
                          <IconAction label="Edit" icon={Edit} tone="slate" compact onClick={() => startEditTutor(t)} />
                          {!t.onboardingCompleted ? (
                            <IconAction label="Mark Onboarded" icon={UserCheck} tone="amber" compact onClick={markOnboarded} />
                          ) : (
                            <IconAction label="Reset Onboarding" icon={XCircle} tone="slate" compact onClick={resetOnboarding} />
                          )}
                          <IconAction label="Delete" icon={Trash2} tone="rose" compact onClick={() => deleteTutor(t._id)} />
                        </div>

                        <div className="min-w-0 text-sm tabular-nums text-slate-700 dark:text-slate-200 [overflow-wrap:anywhere] xl:col-start-3 xl:row-start-1">
                          <CellLabel>Phone / WhatsApp</CellLabel>
                          <TutorNumbers tutor={t} />
                        </div>

                        <div className="min-w-0 text-sm text-slate-700 dark:text-slate-200 xl:col-start-4 xl:row-start-1">
                          <CellLabel>Experience</CellLabel>
                          {t.experience || "—"}
                        </div>

                        <div className="col-span-2 min-w-0 break-words text-sm text-slate-700 dark:text-slate-200 xl:col-span-1 xl:col-start-5 xl:row-start-1">
                          <CellLabel>Locations</CellLabel>
                          {t.locations?.length ? t.locations.join(", ") : "—"}
                        </div>

                        <div className="col-span-2 min-w-0 text-sm text-slate-700 dark:text-slate-200 xl:col-span-1 xl:col-start-6 xl:row-start-1">
                          <CellLabel>Form submitted</CellLabel>
                          {formatSubmittedDate(t.createdAt)}
                        </div>

                        <div className="col-span-2 flex flex-wrap items-center gap-1.5 xl:col-span-1 xl:col-start-7 xl:row-start-1 xl:flex-col xl:items-start [&>span]:whitespace-nowrap">
                          <Badge text={tStatus.charAt(0).toUpperCase() + tStatus.slice(1)} color={tStatus === "approved" ? "emerald" : tStatus === "rejected" ? "red" : "yellow"} />
                          <Badge text={onboardingBadge.text} color={onboardingBadge.color} />
                        </div>
                      </div>

                      {isTutorExpanded && (
                      <div className="px-3 pb-4 sm:px-5 animate-slideFade">
                      <div className="rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none p-5 ring-1 ring-slate-200/70 dark:ring-slate-800">
                      <div className="flex flex-col justify-between gap-6 lg:flex-row">
                        <div className="flex flex-col gap-6 sm:flex-row items-start">
                          {t.photo ? (
                            <img
                              src={t.photo.replace(
                                "/upload/",
                                "/upload/f_auto,q_auto,w_180/"
                              )}
                              alt={t.name}
                              loading="lazy"
                              className="h-28 w-28 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm"
                            />
                          ) : (
                            <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-400">
                              No Image
                            </div>
                          )}

                          <div className="flex-1">
                            <div className="mb-3.5 flex flex-wrap items-center gap-2">
                              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                                {t.name || "Unnamed Tutor"}
                              </h3>

                              {t.hiddenDuplicateCount > 0 && (
                                <Badge
                                  text={`${t.hiddenDuplicateCount} duplicate ${t.hiddenDuplicateCount === 1 ? "record" : "records"} hidden`}
                                  color="yellow"
                                />
                              )}

                              {t.status === "approved" && (
                                <Badge text="Approved" color="emerald" />
                              )}
                              {t.status === "rejected" && (
                                <Badge text="Rejected" color="red" />
                              )}
                              {(!t.status || t.status === "pending") && (
                                <Badge text="Pending" color="yellow" />
                              )}

                              {t.onboardingCompleted ? (
                                <Badge text="Onboarding Completed" color="emerald" />
                              ) : t.onboardingMessageSentAt ? (
                                <Badge text="Onboarding Sent" color="orange" />
                              ) : (
                                <Badge text="Onboarding Pending" color="slate" />
                              )}

                              {t.odooSyncStatus === "failed" ? (
                                <Badge text={`⚠ Odoo Sync Failed${t.odooSyncError ? `: ${t.odooSyncError}` : ""}`} color="red" />
                              ) : (t.odooSyncStatus === "synced" || t.odooLeadId) ? (
                                <Badge text={`Odoo Synced${t.tutorCode ? ` (${t.tutorCode})` : ""}`} color="emerald" />
                              ) : null}
                            </div>

                            <div className="grid gap-x-8 gap-y-2 text-sm text-slate-700 dark:text-slate-300 md:grid-cols-2">
                              <InfoRow icon={Mail} label="Email" value={t.email} />
                              <InfoRow icon={Phone} label="Phone" value={t.phone} />
                              <InfoRow
                                icon={MessageSquare}
                                label="WhatsApp"
                                value={
                                  t.whatsapp
                                    ? sameNumber(t.whatsapp, t.phone) ? `${t.whatsapp} (same as phone)` : `${t.whatsapp} (different from phone; WhatsApp messages go here)`
                                    : t.phone ? "Not given, so WhatsApp messages go to the phone number" : ""
                                }
                              />
                              <InfoRow icon={CalendarClock} label="Form submitted" value={formatSubmittedDate(t.createdAt)} />
                              <InfoRow
                                icon={Briefcase}
                                label="Occupation"
                                value={
                                  t.hasOccupation === "yes" ? t.occupation : "No"
                                }
                              />
                              <InfoRow icon={Building2} label="Organization" value={t.organization} />
                              <InfoRow icon={Award} label="Experience" value={t.experience} />
                              <InfoRow
                                icon={MapPin}
                                label="Locations"
                                value={t.locations?.join(", ")}
                              />
                              <InfoRow
                                icon={Briefcase}
                                label="Vehicle"
                                value={
                                  t.hasVehicle === "yes"
                                    ? `Yes (${t.vehicleNumber || "No number"})`
                                    : "No"
                                }
                              />
                              <InfoRow
                                icon={Clock}
                                label="Timings"
                                value={t.timings?.join(", ")}
                              />
                            </div>

                            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                                <FileText className="h-4 w-4" />
                                Verification Documents
                              </p>

                              <div className="flex flex-wrap gap-2">
                                <DocumentLink
                                  href={t.documents?.idProof}
                                  label="ID Proof"
                                />

                                <DocumentLink
                                  href={t.documents?.expCert}
                                  label="Education Certificate"
                                />

                                {/* Optional, so only shown when sent */}
                                {t.documents?.otherDoc && (
                                  <DocumentLink
                                    href={t.documents.otherDoc}
                                    label="Resume"
                                  />
                                )}

                                <ProfilePhotoLink href={t.photo} />
                              </div>
                            </div>

                            {t.performanceStats && (
                              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 animate-slideFade">
                                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                                  <Activity className="h-4 w-4 text-indigo-500" />
                                  CRM Performance Statistics
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/50 dark:bg-slate-800/30 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                                  <div className="text-center p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                                    <span className="block text-xs font-bold uppercase text-slate-400 dark:text-slate-500">Total Assignments</span>
                                    <span className="block text-lg font-bold text-slate-800 dark:text-white mt-0.5">{t.performanceStats.totalAssignments}</span>
                                  </div>
                                  <div className="text-center p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                                    <span className="block text-xs font-bold uppercase text-amber-500">Demo Scheduled</span>
                                    <span className="block text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">{t.performanceStats.demoScheduled}</span>
                                  </div>
                                  <div className="text-center p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                                    <span className="block text-xs font-bold uppercase text-rose-500">Demo Cancelled</span>
                                    <span className="block text-lg font-bold text-rose-600 dark:text-rose-400 mt-0.5">{t.performanceStats.demoCancelled}</span>
                                  </div>
                                  <div className="text-center p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                                    <span className="block text-xs font-bold uppercase text-red-500">Rejected</span>
                                    <span className="block text-lg font-bold text-red-600 dark:text-red-400 mt-0.5">{t.performanceStats.rejected}</span>
                                  </div>
                                  <div className="text-center p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                                    <span className="block text-xs font-bold uppercase text-emerald-500">Enrolled</span>
                                    <span className="block text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{t.performanceStats.successfullyEnrolled}</span>
                                  </div>
                                  <div className="text-center p-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                                    <span className="block text-xs font-bold uppercase text-indigo-500">Active Tuitions</span>
                                    <span className="block text-lg font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">{t.performanceStats.activeTuitionCount}</span>
                                  </div>
                                  <div className="col-span-2 text-center p-2 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/40 dark:to-purple-900/40 border border-indigo-200 dark:border-indigo-800 flex flex-col justify-center">
                                    <span className="block text-xs font-bold uppercase text-indigo-600 dark:text-indigo-300">Success Rate</span>
                                    <span className="block text-xl font-bold text-indigo-700 dark:text-indigo-200">{t.performanceStats.successPercentage}%</span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                      </div>
                      </div>
                      </div>
                      )}
                    </div>
                  );
                })}
                </div>
                {filteredTutors.length > visibleTutorCount && (
                  <div className="border-t border-slate-100 dark:border-slate-800 p-4 text-center">
                    <ShowMoreButton onShowMore={() => setVisibleTutorCount((count) => count + CARD_BATCH_SIZE)}>
                      Show 10 more tutors ({filteredTutors.length - visibleTutorCount} remaining)
                    </ShowMoreButton>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

          </>
        )}

        {currentMainTab === "analytics" && (
          <AnalyticsConsole
            data={analyticsData}
            loading={loadingAnalytics}
            period={period}
            setPeriod={setPeriod}
            refresh={fetchAnalyticsData}
          />
        )}

        {currentMainTab === "account" && <AdminPasswordPanel adminEmail={adminEmail} />}

        {currentMainTab === "attendance" && (
          <AdminAttendanceConsole
            parentEnquiries={uniqueParentEnquiries}
            onUnassignTutor={handleUnassignTutor}
            onSendTerms={handleSendTerms}
            sendingTermsId={sendingTermsId}
            fetchLeadAttendanceLogs={fetchLeadAttendanceLogs}
            attendanceLogs={attendanceLogs}
            fetchingLogsLeadId={fetchingLogsLeadId}
            setAttendanceLogs={setAttendanceLogs}
            fetchData={fetchData}
          />
        )}

        {rejectingLead && (
          <RejectLeadModal
            lead={rejectingLead}
            onClose={() => setRejectingLead(null)}
            onSave={async (reason) => {
              const ok = await updateLeadStatus(rejectingLead._id, "Rejected", reason);
              if (ok) setRejectingLead(null);
              return ok;
            }}
          />
        )}

        {editingLead && (
          <EditLeadModal
            lead={editingLead}
            onClose={() => setEditingLead(null)}
            onSaved={(updated) => {
              setParentEnquiries((prev) =>
                prev.map((item) => (item._id === updated._id ? { ...item, ...updated } : item))
              );
              setEditingLead(null);
              fetchData();
            }}
          />
        )}

        {editingTutor && (
          <TutorModal
            title="Edit Tutor"
            form={editForm}
            setForm={setEditForm}
            primaryText="Save Changes"
            onPrimary={saveTutorEdit}
            onClose={() => setEditingTutor(null)}
          />
        )}

        {showAddForm && (
          <TutorModal
            title="Add Tutor"
            form={newTutor}
            setForm={setNewTutor}
            primaryText="Add Tutor"
            onPrimary={createTutor}
            onClose={() => setShowAddForm(false)}
          />
        )}

        {/* Broadcast Confirm + Results Modal */}
        {showBroadcastModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-slideFade">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl flex flex-col relative z-50 max-h-[85vh]">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-4 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                    WhatsApp Broadcast
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                    Sending target messages to {selectedTutorIds.length} tutor(s) via Odoo WhatsApp.
                  </p>
                </div>
                <button
                  onClick={() => { setShowBroadcastModal(false); setBroadcastResults([]); }}
                  className="rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 text-slate-500 dark:text-slate-400 transition cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Privacy Notice */}
              <div className="mb-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3.5">
                <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
                  🔒 <strong>Privacy Protected:</strong> Parent details (name, phone, address, map link) are NEVER shared with tutors during broadcasts.
                </p>
              </div>

              {/* Template Picker */}
              {broadcastResults.length === 0 && (
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    WhatsApp Template {loadingTemplates && <span className="font-normal text-slate-400">(loading...)</span>}
                  </label>
                  {whatsappTemplates.length > 0 ? (
                    <select
                      value={selectedTemplateId}
                      onChange={e => setSelectedTemplateId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition cursor-pointer"
                    >
                      <option value="">— Auto-select (use env default) —</option>
                      {whatsappTemplates.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name}{t.lang && t.lang !== "en" ? ` (${t.lang})` : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                      {loadingTemplates ? "Fetching approved templates from Odoo…" : "No approved templates found — using environment default."}
                    </div>
                  )}
                </div>
              )}

              {/* Pre-broadcast Preview list */}
              {broadcastResults.length === 0 && (
                <div className="flex-1 overflow-y-auto space-y-2 mb-4 max-h-[260px] border border-slate-100 dark:border-slate-700 p-2 rounded-2xl bg-slate-50/50 dark:bg-slate-800/50">
                  <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Tutor Workflow Breakdown:</p>
                  {selectedTutorIds.map((tId) => {
                    const tutor = matchedTutors.find(t => t._id === tId);
                    if (!tutor) return null;
                    const isNewTutorWorkflow = !(tutor.status === "approved" && tutor.onboardingCompleted);
                    return (
                      <div key={tId} className="flex items-center justify-between rounded-xl p-2.5 border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-700 shadow-sm">
                        <span className="text-slate-800 dark:text-slate-200">{tutor.name}</span>
                        <span>
                          {isNewTutorWorkflow ? (
                            <span className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-900/30 border border-orange-200 dark:border-orange-800 px-2 py-0.5 text-xs font-bold text-orange-700 dark:text-orange-300">
                              🔐 Onboarding Msg (Odoo ID 72)
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                              📋 Requirement Msg
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Results (shown after send) */}
              {broadcastResults.length > 0 && (
                <div className="flex-1 overflow-y-auto space-y-2 mb-4 max-h-[260px]">
                  {broadcastResults.map((r, i) => {
                    const tutor = matchedTutors.find(t => t._id === r.tutorId);
                    const isNewTutorWorkflow = tutor ? !(tutor.status === "approved" && tutor.onboardingCompleted) : (r.workflow === "onboarding");
                    return (
                      <div key={i} className={`flex flex-col rounded-xl p-3 border text-xs font-bold ${
                        r.status === "Sent" ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                        : r.status === "Suppressed" ? "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200"
                        : "bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200"
                      }`}>
                        <div className="flex items-center justify-between">
                          <span>{r.tutorName || r.tutorId}</span>
                          <span className="flex items-center gap-2">
                            {r.status === "Sent" ? "✅ Sent" : r.status === "Suppressed" ? "⚠ Suppressed" : `❌ ${r.failureReason || "Failed"}`}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                          Workflow: {isNewTutorWorkflow ? "🔐 Onboarding Message" : "📋 Requirement Notification"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-auto pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <button
                  onClick={() => { setShowBroadcastModal(false); setSelectedTutorIds([]); setBroadcastResults([]); }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  {broadcastResults.length > 0 ? "Close" : "Cancel"}
                </button>
                {broadcastResults.length === 0 && (
                  <button
                    onClick={handleSendBroadcast}
                    disabled={sendingBroadcast}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold rounded-xl transition cursor-pointer text-white shadow-sm disabled:opacity-50 flex items-center gap-2"
                  >
                    {sendingBroadcast ? (
                      <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Sending...</>
                    ) : (
                      `Confirm & Send (${selectedTutorIds.length})`
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* "Send feedback form" on a parent enquiry: Tutor Feedback template to the parent */}
        {demoAssignLead && (
          <DemoAssignModal
            lead={demoAssignLead}
            tutors={tutors}
            onClose={() => setDemoAssignLead(null)}
            onSent={(msg) => alert(msg)}
          />
        )}

        {/* Assign Demo Modal */}
        {assignModalTutorId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-slideFade">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">Send Feedback Form</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mb-5">
                {assignModalTutorName ? <><span className="text-slate-700 dark:text-slate-200">{assignModalTutorName}</span> for {parentEnquiries.find((p) => p._id === matchingLeadId)?.parentName || "this parent"}. </> : null}
                The parent gets the Tutor Feedback form about this tutor on WhatsApp. Untick it to only record the assignment.
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Demo Date <span className="text-slate-400 font-semibold">(optional)</span></label>
                  <input
                    type="date"
                    value={assignDemoDate}
                    onChange={e => setAssignDemoDate(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Demo Time <span className="text-slate-400 font-semibold">(optional)</span></label>
                  <input
                    type="time"
                    value={assignDemoTime}
                    onChange={e => setAssignDemoTime(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={sendFeedbackToParent} onChange={(e) => setSendFeedbackToParent(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                    Feedback form to parent <span className="text-xs font-semibold text-slate-400">(Tutor Feedback template)</span>
                  </label>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  onClick={() => setAssignModalTutorId(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleAssignTutor(assignModalTutorId, assignDemoDate, assignDemoTime, {
                      feedback: sendFeedbackToParent, tutorName: assignModalTutorName,
                    });
                    setAssignModalTutorId(null);
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-xl transition cursor-pointer text-white shadow-sm"
                >
                  {sendFeedbackToParent ? "Assign & Send Feedback Form" : "Assign Only"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Broadcast Logs Modal */}
        {showLogsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-slideFade">
            <div className="max-h-[85vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl flex flex-col relative z-50">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-4 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <Users className="h-5 w-5 text-indigo-500" />
                    Broadcast History Logs
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                    Real-time WhatsApp delivery tracking, tutor responses, and failure diagnostics.
                  </p>
                </div>
                <button
                  onClick={() => setShowLogsModal(false)}
                  className="rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 text-slate-500 dark:text-slate-400 transition cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[300px]">
                {broadcastLogs.length === 0 ? (
                  <div className="text-center py-20 text-xs text-slate-400 font-semibold italic">No broadcast events logged yet.</div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <table className="w-full text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <thead>
                        <tr className="text-left border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          <th className="p-3">Time</th>
                          <th className="p-3">Tutor</th>
                          <th className="p-3">Req ID</th>
                          <th className="p-3">Match</th>
                          <th className="p-3">Delivery</th>
                          <th className="p-3">Failure Reason</th>
                          <th className="p-3">Response</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {broadcastLogs.map((log) => {
                          const timeStr = formatSubmittedDate(log.time || log.createdAt);
                          return (
                            <tr key={log._id} className="border-b border-slate-200/70 dark:border-slate-700 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/50">
                              <td className="p-3 text-slate-500 dark:text-slate-400 text-xs">{timeStr}</td>
                              <td className="p-3 text-slate-900 dark:text-white font-bold">
                                <span className="block">{log.tutorName}</span>
                                {log.tutorCode && <span className="text-xs text-indigo-500 dark:text-indigo-400 font-bold">{log.tutorCode}</span>}
                              </td>
                              <td className="p-3 text-indigo-600 dark:text-indigo-400 font-bold text-xs">{log.requirementId}</td>
                              <td className="p-3">
                                {log.matchPercentage != null ? (
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                                    log.matchPercentage >= 80 ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                    : log.matchPercentage >= 60 ? "bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                                    : "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                                  }`}>{log.matchPercentage}%</span>
                                ) : <span className="text-slate-400">—</span>}
                              </td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                                  log.status === "Delivered" || log.status === "Read" || log.status === "Replied"
                                    ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                    : log.status === "Sent"
                                    ? "bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                                    : log.status === "Failed"
                                    ? "bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
                                    : log.status === "Suppressed"
                                    ? "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                                    : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300"
                                }`}>
                                  {log.status}
                                </span>
                              </td>
                              <td className="p-3 text-xs text-rose-600 dark:text-rose-400 font-semibold max-w-[120px] truncate">
                                {log.failureReason || "—"}
                              </td>
                              <td className="p-3">
                                <select
                                  value={log.responseStatus || "No Response"}
                                  onChange={(e) => handleUpdateResponseStatus(log._id, e.target.value)}
                                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 rounded-lg p-1.5 outline-none focus:border-indigo-500 cursor-pointer"
                                >
                                  <option value="No Response">No Response</option>
                                  <option value="Interested">Interested</option>
                                  <option value="Not Interested">Not Interested</option>
                                  <option value="Accepted">Accepted</option>
                                  <option value="Rejected">Rejected</option>
                                  <option value="Assigned">Assigned</option>
                                  <option value="Joined">Joined</option>
                                </select>
                              </td>
                              <td className="p-3">
                                {DASHBOARD_CAN_SEND && log.status === "Failed" && log.retryCount < 3 && (
                                  <button
                                    onClick={async () => {
                                      const token = localStorage.getItem("adminToken");
                                      const res = await fetch(`${API_BASE}/parent-enquiries/broadcast-logs/${log._id}/retry`, {
                                        method: "POST",
                                        headers: { Authorization: `Bearer ${token}` }
                                      });
                                      const data = await res.json();
                                      alert(data.message);
                                      fetchBroadcastLogs();
                                    }}
                                    className="px-2.5 py-1 text-xs font-bold bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg hover:bg-rose-100 transition cursor-pointer"
                                  >
                                    Retry
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {hasMoreBroadcastLogs && (
                          <tr>
                            <td colSpan={8} className="p-3 text-center">
                              <ShowMoreButton onShowMore={fetchMoreBroadcastLogs}>
                                Show 10 older logs
                              </ShowMoreButton>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                <button
                  onClick={() => setShowLogsModal(false)}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-xl transition cursor-pointer text-white shadow-sm"
                >
                  Close Logs
                </button>
              </div>
            </div>
          </div>
        )}
    </AdminLayout>
  );
}

function getStatusColor(status) {
  if (status === "New Lead") return "blue";
  if (status === "Lead Posted") return "sky";
  if (status === "Fees Finalized") return "purple";
  if (status === "Demo Scheduled") return "yellow";
  if (status === "Demo Cancelled") return "orange";
  if (status === "Feedback Pending") return "orange";
  if (status === "Enrolled") return "emerald";
  if (status === "Rejected") return "red";
  return "slate";
}

// Renders a manual control for revealing the next batch of records.
function ShowMoreButton({ onShowMore, children }) {
  return (
    <button
      type="button"
      onClick={onShowMore}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
    >
      {children}
      <ChevronDown className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

// The admission pipeline at a glance: every lead stage, grouped into its four steps.
// Clicking a stage, or a whole group, filters the lead list below.
function LeadStages({ counts, total, ready, filter, onSelect, draftCount, period = "all", onPeriod }) {
  const phaseTotal = (phase) => phase.stages.reduce((n, s) => n + (counts[s] || 0), 0);
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
  const [open, demo, converted, lost] = LEAD_PHASES.map(phaseTotal);
  const other = Math.max(0, total - open - demo - converted - lost);
  const shown = (n) => (ready ? n : "…");

  const summary = [
    { label: period === "all" ? "Total leads" : `Leads ${STAGE_PERIODS.find((p) => p.key === period)?.label.toLowerCase()}`, value: total, note: draftCount && period === "all" ? `+ ${draftCount} incomplete drafts` : "Every stage", filter: "All Leads", icon: Users, tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
    { label: "Still in progress", value: shown(open + demo), note: ready ? `${pct(open + demo)}% of leads` : "Counting…", icon: Clock, tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300" },
    { label: "Converted", value: shown(converted), note: ready ? `${pct(converted)}% conversion rate` : "Counting…", filter: "phase:converted", icon: Trophy, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
    { label: "Rejected", value: shown(lost), note: ready ? `${pct(lost)}% of leads` : "Counting…", filter: "phase:lost", icon: XCircle, tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300" },
  ];

  return (
    <section className="mb-6 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none sm:p-5" aria-label="Lead stages">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">Lead stages</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Where every parent lead is in the admission pipeline. Click a stage to see its leads.
          </p>
        </div>
        <div className="ml-auto inline-flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-700" role="group" aria-label="Leads that came in">
          {STAGE_PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={period === p.key}
              onClick={() => onPeriod?.(p.key)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                period === p.key
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {filter !== "All Leads" && (
          <button
            type="button"
            onClick={() => onSelect("All Leads")}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            Showing: {filter.startsWith("phase:") ? LEAD_PHASES.find((p) => `phase:${p.key}` === filter)?.label : filter} · Clear
          </button>
        )}
      </div>

      {/* Headline numbers */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map(({ label, value, note, filter: target, icon: Icon, tone }) => {
          const Tag = target ? "button" : "div";
          return (
            <Tag
              key={label}
              {...(target ? { type: "button", onClick: () => onSelect(target) } : {})}
              className={`flex min-w-0 items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                target && filter === target
                  ? "border-indigo-400 ring-2 ring-indigo-500/20 dark:border-indigo-500"
                  : "border-slate-200 dark:border-slate-800"
              } ${target ? "cursor-pointer hover:border-slate-300 dark:hover:border-slate-700" : ""}`}
            >
              <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full sm:flex ${tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-500 dark:text-slate-400">{label}</span>
                <span className="block text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white">{value}</span>
                <span className="block truncate text-xs font-medium text-slate-500 dark:text-slate-400">{note}</span>
              </span>
            </Tag>
          );
        })}
      </div>

      {/* One bar for the whole pipeline, split by step */}
      <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="img"
        aria-label={LEAD_PHASES.map((p, i) => `${p.label}: ${[open, demo, converted, lost][i]}`).join(", ")}>
        {ready && LEAD_PHASES.map((phase, i) => {
          const n = [open, demo, converted, lost][i];
          return n ? <span key={phase.key} className={phase.bar} style={{ width: `${(n / Math.max(total, 1)) * 100}%` }} title={`${phase.label}: ${n}`} /> : null;
        })}
      </div>

      {/* The four steps, each with its stages */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {LEAD_PHASES.map((phase, i) => {
          const n = [open, demo, converted, lost][i];
          const phaseFilter = `phase:${phase.key}`;
          const PhaseIcon = phase.icon;
          return (
            <div
              key={phase.key}
              className={`overflow-hidden rounded-xl border transition ${
                filter === phaseFilter ? `ring-2 ${phase.ring}` : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(phaseFilter)}
                className={`flex w-full items-center gap-2.5 px-3.5 py-3 text-left cursor-pointer ${phase.soft}`}
              >
                <PhaseIcon className={`h-4.5 w-4.5 shrink-0 ${phase.text}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {i < 2 ? `Step ${i + 1}` : "Outcome"}
                  </span>
                  <span className={`block truncate text-sm font-semibold ${phase.text}`}>{phase.label}</span>
                </span>
                <span className="text-right">
                  <span className="block text-xl font-semibold tabular-nums text-slate-900 dark:text-white">{shown(n)}</span>
                  {ready && <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">{pct(n)}%</span>}
                </span>
              </button>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {phase.stages.map((stage) => {
                  const c = counts[stage] || 0;
                  const active = filter === stage;
                  return (
                    <li key={stage}>
                      <button
                        type="button"
                        onClick={() => onSelect(stage)}
                        aria-pressed={active}
                        className={`block w-full px-3.5 py-2.5 text-left transition cursor-pointer ${
                          active ? "bg-slate-100 dark:bg-slate-800" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${phase.dot}`} aria-hidden="true" />
                          <span className={`flex-1 truncate ${active ? "font-semibold text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"}`}>{stage}</span>
                          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{shown(c)}</span>
                        </span>
                        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                          <span className={`block h-full rounded-full ${phase.bar}`} style={{ width: ready && n ? `${(c / n) * 100}%` : "0%" }} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      {ready && other > 0 && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {other} {other === 1 ? "lead has" : "leads have"} a status outside these stages and {other === 1 ? "is" : "are"} only counted in the total.
        </p>
      )}
    </section>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, gradientClass }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5 rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none p-4">
      {Icon && (
        <div className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${gradientClass || "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug text-slate-500 dark:text-slate-400">{title}</p>
        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums">{value}</span>
          {subtitle && <span className="text-xs font-medium text-indigo-600 dark:text-indigo-300">{subtitle}</span>}
        </div>
      </div>
    </div>
  );
}

const COMPACT_HEADER_LABELS = {
  requirementId: "Req ID",
  studentName: "Student",
  parentName: "Parent",
  teacherName: "Teacher",
  currentCycle: "Cycle",
  cycleDates: "Dates",
  totalClasses: "Total",
  completedClasses: "Done",
  missedClasses: "Missed",
  remainingClasses: "Left",
};

const DEFAULT_ATTENDANCE_COLUMNS = [
  { key: "requirementId", label: "Req ID", enabled: true },
  { key: "studentName", label: "Student", enabled: true },
  { key: "parentName", label: "Parent", enabled: true },
  { key: "teacherName", label: "Teacher", enabled: true },
  { key: "currentCycle", label: "Cycle", enabled: true },
  { key: "cycleDates", label: "Dates", enabled: true },
  { key: "totalClasses", label: "Total", enabled: true },
  { key: "completedClasses", label: "Done", enabled: true },
  { key: "missedClasses", label: "Missed", enabled: true },
  { key: "remainingClasses", label: "Left", enabled: true },
];

// Sections of the attendance table, by whether the student has a tutor
const ATTENDANCE_TUTOR_FILTERS = [
  { key: "assigned", label: "Assigned" },
  { key: "unassigned", label: "Not assigned" },
  { key: "all", label: "All" },
];

function AdminAttendanceConsole({
  parentEnquiries,
  onUnassignTutor,
  onSendTerms,
  sendingTermsId,
  fetchLeadAttendanceLogs,
  attendanceLogs,
  fetchingLogsLeadId,
  setAttendanceLogs,
  fetchData,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  // Which students the table lists: "assigned" (have a tutor), "unassigned" or "all"
  const [tutorFilter, setTutorFilter] = useState("assigned");

  // Width of the scrollable table area. The expanded row panel is sized to it and
  // pinned left, so on narrow screens it stays fully visible while the table scrolls.
  const tableWrapRef = useRef(null);
  const [tableWrapWidth, setTableWrapWidth] = useState(0);
  useEffect(() => {
    const el = tableWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([entry]) => setTableWrapWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Rows are drawn in batches; search still runs over every student
  const [visibleRowCount, setVisibleRowCount] = useState(CARD_BATCH_SIZE);
  useEffect(() => {
    setVisibleRowCount(CARD_BATCH_SIZE);
  }, [searchTerm, tutorFilter]);
  const [expandedId, setExpandedId] = useState(null);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [showTutorHours, setShowTutorHours] = useState(false);
  const [activeCycleFilter, setActiveCycleFilter] = useState({}); // { [leadId]: 'all' | cycleNumber }
  const [attendanceColumns, setAttendanceColumns] = useState(() => {
    try {
      const saved = localStorage.getItem("attendanceColumnsConfig");
      if (!saved) return DEFAULT_ATTENDANCE_COLUMNS;
      const parsed = JSON.parse(saved);
      const existingKeys = new Set(parsed.map((c) => c.key));
      const missingDefaults = DEFAULT_ATTENDANCE_COLUMNS.filter((c) => !existingKeys.has(c.key));
      return [...parsed, ...missingDefaults];
    } catch {
      return DEFAULT_ATTENDANCE_COLUMNS;
    }
  });

  // Dates of the month a student is in now. A month starts with its first logged class and
  // has no end date: it stays open until all its classes are marked. (Finished months get
  // their first-to-last class dates from the server.)
  const formatCycleDateRange = (lead, cycleNum, includeYear = false) => {
    const cycle = cycleNum || lead.currentPackageCycle || 1;
    if (cycle !== (lead.currentPackageCycle || 1)) return "—";
    if (!lead.currentCycleStartDate) return "Not started";
    const [y, m, d] = lead.currentCycleStartDate.split("-").map(Number);
    const start = new Date(y, m - 1, d).toLocaleDateString(
      "en-US",
      includeYear ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", day: "numeric" }
    );
    return `From ${start}`;
  };

  // Edit Tuition Inline States
  const [tDuration, setTDuration] = useState("");
  const [tTotalClasses, setTTotalClasses] = useState("");
  const [tCompletedClasses, setTCompletedClasses] = useState("");
  const [tSchedule, setTSchedule] = useState("");
  const [startNewCycle, setStartNewCycle] = useState(false);
  const [tuitionUpdating, setTuitionUpdating] = useState(false);
  const [tuitionError, setTuitionError] = useState("");

  // Edit Log Inline States
  const [editingLogId, setEditingLogId] = useState(null);
  const [logStatus, setLogStatus] = useState("Done");
  const [logDate, setLogDate] = useState("");
  const [logStartTime, setLogStartTime] = useState("");
  const [logEndTime, setLogEndTime] = useState("");
  const [logTopics, setLogTopics] = useState("");
  const [logMissedReason, setLogMissedReason] = useState("");
  const [logCustomReason, setLogCustomReason] = useState("");
  const [logUpdating, setLogUpdating] = useState(false);
  const [logError, setLogError] = useState("");

  const adminToken = localStorage.getItem("adminToken");

  const missedReasons = [
    "Cancelled by Parent",
    "Cancelled by Teacher",
    "Teacher Sick",
    "Student Unavailable",
    "Emergency",
    "Public Holiday",
    "Other"
  ];

  const matchingSearch = parentEnquiries.filter((p) => {
    const studentName = p.wards?.map((w) => w.studentName).join(", ") || "";
    const teacherName = p.assignedTutor || "";
    const parentName = p.parentName || "";
    const reqId = p.requirementId || "";
    const query = searchTerm.toLowerCase();

    return (
      studentName.toLowerCase().includes(query) ||
      teacherName.toLowerCase().includes(query) ||
      parentName.toLowerCase().includes(query) ||
      reqId.toLowerCase().includes(query)
    );
  });

  // Students with a tutor and students still waiting for one are listed separately
  const hasTutor = (p) => Boolean(p.assignedTutorId || p.assignedTutor);
  const tutorFilterCounts = {
    assigned: matchingSearch.filter(hasTutor).length,
    unassigned: matchingSearch.filter((p) => !hasTutor(p)).length,
    all: matchingSearch.length,
  };
  const filtered =
    tutorFilter === "all"
      ? matchingSearch
      : matchingSearch.filter((p) => hasTutor(p) === (tutorFilter === "assigned"));

  const handleToggleExpand = (p) => {
    if (expandedId === p._id) {
      setExpandedId(null);
      setEditingLogId(null);
    } else {
      setExpandedId(p._id);
      setEditingLogId(null);
      fetchLeadAttendanceLogs(p._id);
      
      // Pre-fill tuition details inline form
      setTDuration(p.classDuration || "");
      setTTotalClasses(p.totalClasses !== null && p.totalClasses !== undefined ? p.totalClasses : "");
      setTCompletedClasses(p.completedClasses || 0);
      setTSchedule(p.classSchedule || "");
      setStartNewCycle(false);
      setTuitionError("");
    }
  };

  const handleUpdateTuitionInline = async (e, leadId) => {
    e.preventDefault();
    setTuitionError("");
    setTuitionUpdating(true);

    try {
      const res = await fetch(`${API_BASE}/attendance/update-tuition/${leadId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          classDuration: tDuration,
          totalClasses: Number(tTotalClasses),
          completedClasses: Number(tCompletedClasses),
          classSchedule: tSchedule,
          startNewCycle,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        alert("✅ Tuition configuration updated successfully!");
        fetchData();
      } else {
        setTuitionError(data.message || "Failed to update tuition details.");
      }
    } catch (err) {
      setTuitionError("Failed to connect to the server.");
    } finally {
      setTuitionUpdating(false);
    }
  };

  const startEditLogInline = (log) => {
    setEditingLogId(log._id);
    setLogStatus(log.status || "Done");
    setLogDate(log.date || "");
    setLogStartTime(log.classStartTime || "");
    setLogEndTime(log.classEndTime || "");
    setLogTopics(log.topicsCovered || "");
    setLogMissedReason(log.missedReason || "");
    setLogCustomReason(log.customReason || "");
    setLogError("");
  };

  const handleUpdateLogInline = async (e, logId, leadId) => {
    e.preventDefault();
    setLogError("");
    setLogUpdating(true);

    if (logStatus === "Done" && !logTopics.trim()) {
      setLogError("Topics covered is required.");
      setLogUpdating(false);
      return;
    }

    if (logStatus === "Missed" && !logMissedReason) {
      setLogError("Please select a reason.");
      setLogUpdating(false);
      return;
    }

    if (logStatus === "Missed" && logMissedReason === "Other" && !logCustomReason.trim()) {
      setLogError("Please specify custom reason.");
      setLogUpdating(false);
      return;
    }

    if ((logStartTime || logEndTime) && classTimeError(logStartTime, logEndTime)) {
      setLogError(classTimeError(logStartTime, logEndTime));
      setLogUpdating(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/attendance/log/${logId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          status: logStatus,
          date: logDate,
          classStartTime: logStartTime,
          classEndTime: logEndTime,
          topicsCovered: logStatus === "Done" ? logTopics : "",
          missedReason: logStatus === "Missed" ? logMissedReason : "",
          customReason: logStatus === "Missed" && logMissedReason === "Other" ? logCustomReason : "",
        }),
      });

      if (res.ok) {
        setEditingLogId(null);
        alert("✅ Log updated successfully!");
        fetchData();
        fetchLeadAttendanceLogs(leadId);
      } else {
        const data = await res.json();
        setLogError(data.message || "Failed to update log.");
      }
    } catch (err) {
      setLogError("Failed to connect to the server.");
    } finally {
      setLogUpdating(false);
    }
  };

  const handleDeleteLog = async (leadId, logId) => {
    if (!window.confirm("⚠️ Delete this attendance log? Completed count will be updated.")) return;

    try {
      const res = await fetch(`${API_BASE}/attendance/log/${logId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });

      if (res.ok) {
        alert("✅ Log deleted successfully!");
        fetchData();
        fetchLeadAttendanceLogs(leadId);
      } else {
        const data = await res.json();
        alert(data.message || "Failed to delete log.");
      }
    } catch (err) {
      alert("Failed to connect to the server.");
    }
  };

  const [syncingOdoo, setSyncingOdoo] = useState(false);
  const [syncingLeadId, setSyncingLeadId] = useState(null);

  const handleSyncAllToOdoo = async () => {
    if (syncingOdoo) return;
    if (!window.confirm("🔄 Sync all student attendance metrics and session logs to Odoo CRM?")) return;
    setSyncingOdoo(true);
    try {
      const res = await fetch(`${API_BASE}/attendance/sync-all-to-odoo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✅ ${data.message}`);
        fetchData();
        if (expandedId) fetchLeadAttendanceLogs(expandedId);
      } else {
        alert(`❌ Odoo sync failed: ${data.message}`);
      }
    } catch (err) {
      alert("Failed to connect to the server during Odoo sync.");
    } finally {
      setSyncingOdoo(false);
    }
  };

  const handleSyncSingleLeadToOdoo = async (leadId) => {
    if (syncingLeadId === leadId) return;
    setSyncingLeadId(leadId);
    try {
      const res = await fetch(`${API_BASE}/attendance/sync-lead-to-odoo/${leadId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✅ ${data.message}`);
        fetchData();
        fetchLeadAttendanceLogs(leadId);
      } else {
        alert(`❌ Sync failed: ${data.message}`);
      }
    } catch (err) {
      alert("Failed to connect to the server.");
    } finally {
      setSyncingLeadId(null);
    }
  };

  const [retryingLogId, setRetryingLogId] = useState(null);

  const handleRetryLogSync = async (logId, leadId) => {
    setRetryingLogId(logId);
    try {
      const res = await fetch(`${API_BASE}/attendance/retry-sync/${logId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert("✅ Attendance successfully synchronized to Odoo Community!");
        fetchLeadAttendanceLogs(leadId);
      } else {
        alert(`❌ Retry failed: ${data.error || data.message || "Unknown error"}`);
        fetchLeadAttendanceLogs(leadId);
      }
    } catch (err) {
      alert("Failed to connect to the server.");
    } finally {
      setRetryingLogId(null);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 dark:text-white">Attendance & Class Tracking Dashboard</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Centralized monitoring of teacher logs, completed classes, remaining classes, and topics covered.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full xl:w-auto">
          <div className="relative w-full basis-full sm:basis-auto sm:flex-1 xl:w-80 xl:flex-none">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <Search className="h-4 w-4" />
            </div>
            <input
              type="text"
              placeholder="Search student, parent, teacher, ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-11 pl-9 pr-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-800 transition-all text-slate-800 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowTutorHours(true)}
            className="flex items-center gap-1.5 px-3.5 h-11 rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition cursor-pointer shrink-0 shadow-sm"
            title="Completed classes and hours per tutor, for payment"
          >
            <Clock className="h-4 w-4" />
            Tutor Hours
          </button>

          <button
            type="button"
            onClick={handleSyncAllToOdoo}
            disabled={syncingOdoo}
            className="flex items-center gap-1.5 px-3.5 h-11 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition cursor-pointer shrink-0 shadow-sm disabled:opacity-50"
            title="Sync all student attendance metrics and class logs to Odoo CRM"
          >
            <RefreshCw className={`h-4 w-4 ${syncingOdoo ? "animate-spin text-indigo-600 dark:text-indigo-400" : "text-indigo-500"}`} />
            {syncingOdoo ? "Syncing Odoo..." : "Sync Odoo"}
          </button>

          <button
            type="button"
            onClick={() => {
              fetchData();
              if (expandedId) fetchLeadAttendanceLogs(expandedId);
            }}
            className="flex items-center gap-1.5 px-3.5 h-11 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer shrink-0 shadow-sm"
          >
            <RefreshCw className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setShowCustomizeModal(true)}
            className="flex items-center gap-1.5 px-3.5 h-11 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer shrink-0 shadow-sm"
          >
            <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            Columns
          </button>
        </div>
      </div>

      <div
        role="group"
        aria-label="Show students by tutor assignment"
        className="mb-4 inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-1"
      >
        {ATTENDANCE_TUTOR_FILTERS.map((f) => {
          const active = tutorFilter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setTutorFilter(f.key);
                setExpandedId(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 h-9 text-xs font-bold transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                active
                  ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {f.label}
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  active
                    ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                    : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tutorFilterCounts[f.key]}
              </span>
            </button>
          );
        })}
      </div>

      <div ref={tableWrapRef} className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-x-auto xl:overflow-x-hidden">
        <table className="w-full text-left border-collapse table-auto text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {attendanceColumns.filter(c => c.enabled).map(c => (
                <th
                  key={c.key}
                  className={`py-3 px-2 ${
                    ["totalClasses", "completedClasses", "missedClasses", "remainingClasses", "currentCycle", "cycleDates"].includes(c.key)
                      ? "text-center"
                      : "text-left"
                  }`}
                >
                  {COMPACT_HEADER_LABELS[c.key] || c.label}
                </th>
              ))}
              <th className="py-3 px-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={attendanceColumns.filter(c => c.enabled).length + 1} className="py-12 text-center text-slate-400 font-bold">
                  {searchTerm.trim()
                    ? "No students match this search here."
                    : tutorFilter === "assigned"
                      ? "No student has a tutor assigned yet."
                      : tutorFilter === "unassigned"
                        ? "Every student has a tutor assigned."
                        : "No students yet."}
                </td>
              </tr>
            ) : (
              <>
              {filtered.slice(0, visibleRowCount).map((p) => {
                const isExpanded = expandedId === p._id;
                const studentName = p.wards?.map((w) => w.studentName).join(", ") || "Unknown Student";
                const hasTotal = p.totalClasses !== null && p.totalClasses !== undefined;
                const totalDisplay = hasTotal ? p.totalClasses : "—";
                const completed = p.completedClasses || 0;
                const remainingDisplay = hasTotal ? Math.max(0, p.totalClasses - completed) : "—";

                const tutorMissedLogs = attendanceLogs[p._id]?.filter((l) => l.status === "Missed") || [];
                const missedCount = attendanceLogs[p._id] ? tutorMissedLogs.length : "-";

                return (
                  <React.Fragment key={p._id}>
                    <tr
                      onClick={() => handleToggleExpand(p)}
                      className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-all cursor-pointer border-b border-slate-100 dark:border-slate-800 ${
                        isExpanded ? "bg-slate-50/40 dark:bg-slate-800/40 font-semibold" : ""
                      }`}
                    >
                      {attendanceColumns.filter(c => c.enabled).map(c => {
                        if (c.key === "requirementId") {
                          return (
                            <td key={c.key} className="py-2.5 px-2">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded text-xs font-bold font-mono whitespace-nowrap">
                                  {p.requirementId || "REQ-N/A"}
                                </span>
                                {p.odooLeadId && (
                                  <a
                                    href={`https://odoo.saraswatitutorial.com/web#id=${p.odooLeadId}&model=crm.lead&view_type=form`}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 px-1 py-0.2 rounded hover:underline inline-flex items-center"
                                    title={`Linked to Odoo Lead #${p.odooLeadId} — Click to view in Odoo`}
                                  >
                                    Odoo
                                  </a>
                                )}
                              </div>
                            </td>
                          );
                        }
                        if (c.key === "studentName") {
                          return (
                            <td key={c.key} className="py-2.5 px-2">
                              <div className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[130px]" title={studentName}>{studentName}</div>
                              <div className="text-xs text-slate-400 dark:text-slate-500 font-semibold truncate max-w-[130px]">{p.classDuration || "1 hr"}</div>
                            </td>
                          );
                        }
                        if (c.key === "parentName") {
                          return (
                            <td key={c.key} className="py-2.5 px-2">
                              <div className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[110px]" title={p.parentName || "Unknown"}>
                                {p.parentName || "Unknown"}
                              </div>
                            </td>
                          );
                        }
                        if (c.key === "teacherName") {
                          return (
                            <td key={c.key} className="py-2.5 px-2">
                              <div className="font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[110px]" title={p.assignedTutor || "Not Assigned"}>
                                {p.assignedTutor || "Not Assigned"}
                              </div>
                            </td>
                          );
                        }
                        if (c.key === "currentCycle") {
                          const cycle = p.currentPackageCycle || 1;
                          return (
                            <td key={c.key} className="py-2.5 px-1.5 text-center whitespace-nowrap">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                                Month {cycle}
                              </span>
                            </td>
                          );
                        }
                        if (c.key === "cycleDates") {
                          return (
                            <td key={c.key} className="py-2.5 px-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap text-center">
                              {formatCycleDateRange(p)}
                            </td>
                          );
                        }
                        if (c.key === "totalClasses") {
                          return (
                            <td key={c.key} className="py-2.5 px-1 text-center text-slate-500 dark:text-slate-400 font-semibold">{totalDisplay}</td>
                          );
                        }
                        if (c.key === "completedClasses") {
                          return (
                            <td key={c.key} className="py-2.5 px-1 text-center text-emerald-600 dark:text-emerald-400 font-bold">{completed}</td>
                          );
                        }
                        if (c.key === "missedClasses") {
                          return (
                            <td key={c.key} className="py-2.5 px-1 text-center text-rose-500 dark:text-rose-400 font-bold">{missedCount}</td>
                          );
                        }
                        if (c.key === "remainingClasses") {
                          return (
                            <td key={c.key} className="py-2.5 px-1 text-center text-indigo-600 dark:text-indigo-400 font-bold">{remainingDisplay}</td>
                          );
                        }
                        return null;
                      })}
                      <td className="py-2.5 px-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 transition cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleExpand(p);
                          }}
                        >
                          {isExpanded ? "Close" : "Logs"}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/30 dark:bg-slate-800/30">
                        <td colSpan={attendanceColumns.filter(c => c.enabled).length + 1} className="p-3 sm:p-5 border-t border-slate-100 dark:border-slate-800">
                          <div
                            className="sticky left-3 sm:left-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-inner"
                            style={tableWrapWidth ? { width: Math.max(260, tableWrapWidth - (tableWrapWidth < 640 ? 24 : 40)) } : undefined}
                          >
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                              
                              {/* Left Columns: Timeline and Logs */}
                              <div className="lg:col-span-2 space-y-4">
                                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">Class Logs & Topics History</h4>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {onSendTerms && (
                                      <SendTermsButton lead={p} sending={sendingTermsId === p._id} onClick={() => onSendTerms(p)} />
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleSyncSingleLeadToOdoo(p._id)}
                                      disabled={syncingLeadId === p._id}
                                      className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs disabled:opacity-50"
                                      title="Sync this student's attendance metrics and logs to Odoo CRM"
                                    >
                                      <RefreshCw className={`h-3.5 w-3.5 ${syncingLeadId === p._id ? "animate-spin text-purple-600 dark:text-purple-400" : "text-purple-500"}`} />
                                      {syncingLeadId === p._id ? "Syncing..." : "Push to Odoo"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => window.open(`${API_BASE}/attendance/download-history/${p._id}?cycle=all`, "_blank")}
                                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                                    >
                                      <FileDown className="h-3.5 w-3.5" /> Download History CSV
                                    </button>
                                  </div>
                                </div>

                                {fetchingLogsLeadId === p._id ? (
                                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 animate-pulse text-center py-4">
                                    Loading attendance history...
                                  </p>
                                ) : !attendanceLogs[p._id] ? (
                                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 text-center py-4">
                                    Failed to fetch logs. Click view again.
                                  </p>
                                ) : attendanceLogs[p._id].length === 0 ? (
                                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 text-center py-4">
                                    No classes logged for this requirement yet.
                                  </p>
                                ) : (() => {
                                  const allLogs = attendanceLogs[p._id] || [];
                                  const meta = attendanceLogs[`${p._id}_meta`];
                                  const leadCycles = meta?.cycles || [];
                                  const logCycles = allLogs.map(l => l.packageCycle || 1);
                                  const maxCycle = Math.max(p.currentPackageCycle || 1, ...logCycles, ...(leadCycles.map(c => c.cycleNumber || 1)), 1);
                                  const availableCycles = [];
                                  for (let cyc = 1; cyc <= maxCycle; cyc++) {
                                    availableCycles.push(cyc);
                                  }
                                  const currentSelectedCycle = activeCycleFilter[p._id] !== undefined 
                                    ? activeCycleFilter[p._id] 
                                    : (p.currentPackageCycle || 1);

                                  const selectedCycleObj = leadCycles.find(c => c.cycleNumber === currentSelectedCycle);
                                  const cycleDates = selectedCycleObj?.dateRangeDisplay || formatCycleDateRange(p, currentSelectedCycle, true);
                                  
                                  const filteredLogs = currentSelectedCycle === "all"
                                    ? allLogs
                                    : allLogs.filter(l => (l.packageCycle || 1) === currentSelectedCycle);

                                  return (
                                    <div className="space-y-4">
                                      {/* Month / Cycle Selection Tabs */}
                                      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700 pb-2.5 overflow-x-auto">
                                        <span className="text-xs font-bold text-slate-400 uppercase mr-1 shrink-0">Month / Cycle:</span>
                                        {availableCycles.map((cyc) => {
                                          const isSelected = currentSelectedCycle === cyc;
                                          const isCurrent = (p.currentPackageCycle || 1) === cyc;
                                          return (
                                            <button
                                              key={cyc}
                                              type="button"
                                              onClick={() => setActiveCycleFilter(prev => ({ ...prev, [p._id]: cyc }))}
                                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                                                isSelected
                                                  ? "bg-indigo-600 text-white shadow-sm"
                                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                                              }`}
                                            >
                                              Month {cyc} (Cycle {cyc})
                                              {isCurrent && (
                                                <span className={`text-xs px-1.5 py-0.2 rounded font-semibold ${isSelected ? "bg-indigo-800 text-white" : "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"}`}>
                                                  Active
                                                </span>
                                              )}
                                            </button>
                                          );
                                        })}
                                        <button
                                          type="button"
                                          onClick={() => setActiveCycleFilter(prev => ({ ...prev, [p._id]: "all" }))}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                                            currentSelectedCycle === "all"
                                              ? "bg-indigo-600 text-white shadow-sm"
                                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                                          }`}
                                        >
                                          All Cycles ({allLogs.length})
                                        </button>
                                      </div>

                                      {/* Cycle Summary Card */}
                                      {currentSelectedCycle !== "all" && (
                                        <div className="bg-gradient-to-r from-indigo-50/80 via-slate-50 to-white rounded-2xl border border-indigo-100 dark:border-indigo-900/60 p-4 shadow-xs">
                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                                            <div>
                                              <div className="flex items-center gap-2">
                                                <h5 className="text-sm font-bold text-indigo-950">Month {currentSelectedCycle} (Cycle {currentSelectedCycle})</h5>
                                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                                  (p.currentPackageCycle || 1) === currentSelectedCycle 
                                                    ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60" 
                                                    : "bg-slate-200 text-slate-700 dark:text-slate-200"
                                                }`}>
                                                  {(p.currentPackageCycle || 1) === currentSelectedCycle ? "Current Active Cycle" : "Archived Cycle"}
                                                </span>
                                              </div>
                                              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">Cycle Dates: {cycleDates}</p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                                              <span>Current Assigned: <strong className="text-slate-800 dark:text-slate-100">{p.assignedTutor || "Not Assigned"}</strong></span>
                                              {p.assignedTutor && <UnassignTutorButton onClick={() => onUnassignTutor(p)} />}
                                            </div>
                                          </div>

                                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                                            <div className="bg-white dark:bg-slate-800 rounded-xl p-2 border border-slate-200 dark:border-slate-700 shadow-xs">
                                              <span className="text-xs font-bold uppercase text-slate-400 block">Total</span>
                                              <strong className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                                {selectedCycleObj?.totalScheduled ?? (p.totalClasses || 12)}
                                              </strong>
                                            </div>
                                            <div className="bg-white dark:bg-slate-800 rounded-xl p-2 border border-slate-200 dark:border-slate-700 shadow-xs">
                                              <span className="text-xs font-bold uppercase text-slate-400 block">Completed</span>
                                              <strong className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                                {selectedCycleObj?.completedCount ?? filteredLogs.filter(l => l.status === "Done").length}
                                              </strong>
                                            </div>
                                            <div className="bg-white dark:bg-slate-800 rounded-xl p-2 border border-slate-200 dark:border-slate-700 shadow-xs">
                                              <span className="text-xs font-bold uppercase text-slate-400 block">Missed</span>
                                              <strong className="text-sm font-bold text-rose-500">
                                                {selectedCycleObj?.missedCount ?? filteredLogs.filter(l => l.status === "Missed").length}
                                              </strong>
                                            </div>
                                            <div className="bg-white dark:bg-slate-800 rounded-xl p-2 border border-slate-200 dark:border-slate-700 shadow-xs">
                                              <span className="text-xs font-bold uppercase text-slate-400 block">Remaining</span>
                                              <strong className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                                                {selectedCycleObj?.remainingCount ?? Math.max(0, (selectedCycleObj?.totalScheduled ?? p.totalClasses ?? 12) - filteredLogs.filter(l => l.status === "Done").length)}
                                              </strong>
                                            </div>
                                            <div className="bg-white dark:bg-slate-800 rounded-xl p-2 border border-slate-200 dark:border-slate-700 shadow-xs">
                                              <span className="text-xs font-bold uppercase text-slate-400 block">Hours Taught</span>
                                              <strong className="text-sm font-bold text-violet-600 dark:text-violet-400">
                                                {formatHours(filteredLogs.filter(l => l.status === "Done").reduce((sum, l) => sum + (logMinutes(l) || 0), 0)) || "0 hrs"}
                                              </strong>
                                            </div>
                                          </div>
                                        </div>
                                      )}

                                      {/* Logs in selected cycle */}
                                      {filteredLogs.length === 0 ? (
                                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 text-center py-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                          No class logs recorded for Month {currentSelectedCycle}.
                                        </p>
                                      ) : (
                                        <div className="space-y-3">
                                          {filteredLogs.map((log, idx) => {
                                            const logIndex = filteredLogs.length - idx;
                                            const isEditingThisLog = editingLogId === log._id;

                                            if (isEditingThisLog) {
                                              return (
                                                <form
                                                  key={log._id}
                                                  onSubmit={(e) => handleUpdateLogInline(e, log._id, p._id)}
                                                  className="bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-indigo-200 dark:border-indigo-900/60 p-4 space-y-3 shadow-sm"
                                                >
                                                  <p className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">Editing Class {logIndex} log (Month {log.packageCycle || 1})</p>
                                                  {logError && <p className="text-xs text-rose-600 dark:text-rose-400 font-bold">{logError}</p>}
                                                  
                                                  <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Status</label>
                                                      <select
                                                        value={logStatus}
                                                        onChange={(e) => setLogStatus(e.target.value)}
                                                        className="w-full h-9 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                                      >
                                                        <option value="Done">Done</option>
                                                        <option value="Missed">Missed</option>
                                                      </select>
                                                    </div>
                                                    <div>
                                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Date</label>
                                                      <input
                                                        type="date"
                                                        required
                                                        value={logDate}
                                                        onChange={(e) => setLogDate(e.target.value)}
                                                        className="w-full h-9 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                                      />
                                                    </div>
                                                  </div>

                                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <div>
                                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Class From</label>
                                                      <TimeInput12
                                                        value={logStartTime}
                                                        onChange={setLogStartTime}
                                                        ariaLabel="Class start time"
                                                        className="h-9 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                                      />
                                                    </div>
                                                    <div>
                                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Class To</label>
                                                      <TimeInput12
                                                        value={logEndTime}
                                                        onChange={setLogEndTime}
                                                        ariaLabel="Class end time"
                                                        className="h-9 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                                      />
                                                    </div>
                                                  </div>

                                                  {logStatus === "Done" ? (
                                                    <div>
                                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Topics Covered</label>
                                                      <textarea
                                                        rows="2"
                                                        required
                                                        value={logTopics}
                                                        onChange={(e) => setLogTopics(e.target.value)}
                                                        className="w-full p-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                                      />
                                                    </div>
                                                  ) : (
                                                    <div className="space-y-2">
                                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Missed Reason</label>
                                                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                                        {missedReasons.map((reason) => (
                                                          <button
                                                            key={reason}
                                                            type="button"
                                                            onClick={() => setLogMissedReason(reason)}
                                                            className={`px-2 py-1.5 rounded-lg border text-xs font-bold text-center transition-all cursor-pointer ${
                                                              logMissedReason === reason
                                                                ? "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                                                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                                            }`}
                                                          >
                                                            {reason}
                                                          </button>
                                                        ))}
                                                      </div>
                                                      {logMissedReason === "Other" && (
                                                        <input
                                                          type="text"
                                                          required
                                                          placeholder="Specify custom reason..."
                                                          value={logCustomReason}
                                                          onChange={(e) => setLogCustomReason(e.target.value)}
                                                          className="w-full h-9 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                                        />
                                                      )}
                                                    </div>
                                                  )}

                                                  <div className="flex gap-2 justify-end">
                                                    <button
                                                      type="button"
                                                      onClick={() => setEditingLogId(null)}
                                                      className="px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                                    >
                                                      Cancel
                                                    </button>
                                                    <button
                                                      type="submit"
                                                      disabled={logUpdating}
                                                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer"
                                                    >
                                                      {logUpdating ? "Saving..." : "Save Log"}
                                                    </button>
                                                  </div>
                                                </form>
                                              );
                                            }

                                            return (
                                              <div key={log._id} className="bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3.5 flex justify-between gap-4 text-xs font-semibold">
                                                <div className="space-y-1">
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                                                      Class {logIndex} ({log.date}{formatClassTimeRange(log.classStartTime, log.classEndTime) ? ` · ${formatClassTimeRange(log.classStartTime, log.classEndTime)}` : ""})
                                                    </span>
                                                    <span className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-400 text-xs font-bold px-2 py-0.5 rounded">
                                                      Month {log.packageCycle || 1}
                                                    </span>
                                                    {log.status === "Done" && (() => {
                                                      const minutes = logMinutes(log);
                                                      const planned = plannedClassMinutes(p);
                                                      const mismatch = minutes && planned && minutes !== planned;
                                                      return (
                                                        <span
                                                          title={mismatch ? `Plan is ${formatHours(planned)} per class` : undefined}
                                                          className={`text-xs font-bold px-1.5 py-0.5 rounded border ${
                                                            mismatch
                                                              ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400"
                                                              : "bg-violet-50 dark:bg-violet-950/40 border-violet-100 dark:border-violet-900/60 text-violet-700 dark:text-violet-400"
                                                          }`}
                                                        >
                                                          {formatHours(minutes) || "Duration unknown"}{mismatch ? ` (plan ${formatHours(planned)})` : ""}
                                                        </span>
                                                      );
                                                    })()}
                                                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                                                      log.status === "Done"
                                                        ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400"
                                                        : "bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 text-rose-700 dark:text-rose-400"
                                                    }`}>
                                                      {log.status === "Done" ? "Done" : "Missed"}
                                                    </span>

                                                    {/* Odoo Community Sync Status Badge */}
                                                    {log.odooSyncStatus === "synced" ? (
                                                      <span
                                                        className="inline-flex items-center gap-1 text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60"
                                                        title={log.odooAttendanceId ? `Synchronized to Odoo (Attendance #${log.odooAttendanceId})` : "Synchronized to Odoo Community"}
                                                      >
                                                        <Check className="h-2.5 w-2.5" />
                                                        Odoo Synced {log.odooAttendanceId ? `#${log.odooAttendanceId}` : ""}
                                                      </span>
                                                    ) : log.odooSyncStatus === "failed" ? (
                                                      <span
                                                        className="inline-flex items-center gap-1 text-xs font-bold px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60"
                                                        title={log.odooSyncError ? `Odoo Sync Error: ${log.odooSyncError}` : "Odoo synchronization failed"}
                                                      >
                                                        <X className="h-2.5 w-2.5" />
                                                        Odoo Sync Failed
                                                      </span>
                                                    ) : (
                                                      <span
                                                        className="inline-flex items-center gap-1 text-xs font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60"
                                                        title="Odoo synchronization pending or retrying"
                                                      >
                                                        <Clock className="h-2.5 w-2.5" />
                                                        {log.odooSyncStatus === "retrying" ? "Odoo Retrying..." : "Odoo Pending"}
                                                      </span>
                                                    )}
                                                  </div>

                                                  {log.status === "Done" ? (
                                                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                                                      <strong className="text-slate-700 dark:text-slate-200 font-semibold">Topics Covered:</strong> {log.topicsCovered}
                                                    </p>
                                                  ) : (
                                                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                                                      <strong className="text-slate-700 dark:text-slate-200 font-semibold">Reason:</strong> {log.missedReason === "Other" ? log.customReason : log.missedReason}
                                                    </p>
                                                  )}

                                                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap">
                                                    <button
                                                      type="button"
                                                      onClick={() => startEditLogInline(log)}
                                                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                                    >
                                                      Edit Log
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => handleDeleteLog(p._id, log._id)}
                                                      className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                                    >
                                                      Delete Log
                                                    </button>
                                                    {log.odooSyncStatus !== "synced" && (
                                                      <button
                                                        type="button"
                                                        disabled={retryingLogId === log._id}
                                                        onClick={() => handleRetryLogSync(log._id, p._id)}
                                                        className="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-200 dark:border-amber-900/60 px-2 py-0.5 rounded-md cursor-pointer inline-flex items-center gap-1 transition"
                                                        title="Retry synchronizing this attendance record to Odoo Community"
                                                      >
                                                        <RefreshCw className={`h-2.5 w-2.5 ${retryingLogId === log._id ? "animate-spin text-amber-700 dark:text-amber-400" : ""}`} />
                                                        {retryingLogId === log._id ? "Retrying..." : "Retry Odoo Sync"}
                                                      </button>
                                                    )}
                                                  </div>
                                                </div>

                                                <div className="text-right text-xs font-bold text-slate-400 shrink-0 self-center">
                                                  <span>By {log.tutorName || p.assignedTutor || "Teacher"}</span>
                                                  <span className="block mt-0.5">{new Date(log.timestamp).toLocaleDateString()}</span>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>

                              {/* Right Column: Inline Edit Tuition Details */}
                              <div className="border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-700 pt-5 lg:pt-0 lg:pl-6 space-y-4">
                                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">Edit Tuition Details</h4>
                                
                                <form onSubmit={(e) => handleUpdateTuitionInline(e, p._id)} className="space-y-3.5">
                                  {tuitionError && (
                                    <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 rounded-xl text-rose-700 dark:text-rose-400 text-xs font-bold">
                                      {tuitionError}
                                    </div>
                                  )}

                                  <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Class Duration</label>
                                    <input
                                      type="text"
                                      required
                                      placeholder="e.g. 1.5 hours"
                                      value={tDuration}
                                      onChange={(e) => setTDuration(e.target.value)}
                                      className="w-full h-10 px-3.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                    />
                                  </div>

                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Total Classes</label>
                                      <input
                                        type="number"
                                        required
                                        min="1"
                                        value={tTotalClasses}
                                        onChange={(e) => setTTotalClasses(e.target.value)}
                                        className="w-full h-10 px-3.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Completed</label>
                                      <input
                                        type="number"
                                        required
                                        min="0"
                                        value={tCompletedClasses}
                                        onChange={(e) => setTCompletedClasses(e.target.value)}
                                        className="w-full h-10 px-3.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Class Schedule</label>
                                    <input
                                      type="text"
                                      placeholder="e.g. Mon, Wed, Fri @ 5 PM"
                                      value={tSchedule}
                                      onChange={(e) => setTSchedule(e.target.value)}
                                      className="w-full h-10 px-3.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                                    />
                                  </div>

                                  <div className="flex items-center gap-2 py-1.5 px-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 rounded-xl">
                                    <input
                                      type="checkbox"
                                      id={`startNewCycle-${p._id}`}
                                      checked={startNewCycle}
                                      onChange={(e) => setStartNewCycle(e.target.checked)}
                                      className="w-4 h-4 text-indigo-600 dark:text-indigo-400 rounded focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                                    />
                                    <label htmlFor={`startNewCycle-${p._id}`} className="text-xs font-bold text-indigo-900 dark:text-indigo-300 cursor-pointer">
                                      Start New Package Cycle #{ (p.currentPackageCycle || 1) + 1 } (Resets counter to 0, keeps history)
                                    </label>
                                  </div>

                                  <button
                                    type="submit"
                                    disabled={tuitionUpdating}
                                    className="w-full h-10 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer shadow-sm disabled:opacity-50"
                                  >
                                    {tuitionUpdating ? "Saving Changes..." : "Save Tuition Config"}
                                  </button>
                                </form>
                              </div>

                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {filtered.length > visibleRowCount && (
                <tr>
                  <td colSpan={attendanceColumns.filter(c => c.enabled).length + 1} className="py-4 text-center">
                    <ShowMoreButton onShowMore={() => setVisibleRowCount((count) => count + CARD_BATCH_SIZE)}>
                      Show 10 more students ({filtered.length - visibleRowCount} remaining)
                    </ShowMoreButton>
                  </td>
                </tr>
              )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {showTutorHours && <TutorHoursReport onClose={() => setShowTutorHours(false)} />}

      {showCustomizeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-fadeIn">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col max-h-[85vh] z-50">
            <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
              <h3 className="text-sm font-bold uppercase tracking-wider">Customize Attendance Columns</h3>
              <button 
                type="button"
                onClick={() => setShowCustomizeModal(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-black/5 text-slate-500 dark:text-slate-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Enable/disable columns and change their order. These settings are saved in your browser.
              </p>
              <div className="space-y-2">
                {attendanceColumns.map((col, idx) => (
                  <div key={col.key} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 rounded-xl p-3 border border-slate-200 dark:border-slate-700">
                    <label className="flex items-center gap-3 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={col.enabled}
                        onChange={(e) => {
                          const updated = [...attendanceColumns];
                          updated[idx] = { ...col, enabled: e.target.checked };
                          setAttendanceColumns(updated);
                          localStorage.setItem("attendanceColumnsConfig", JSON.stringify(updated));
                        }}
                        className="rounded border-slate-300 dark:border-slate-700 accent-indigo-600"
                      />
                      {col.label}
                    </label>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const updated = [...attendanceColumns];
                          const temp = updated[idx - 1];
                          updated[idx - 1] = updated[idx];
                          updated[idx] = temp;
                          setAttendanceColumns(updated);
                          localStorage.setItem("attendanceColumnsConfig", JSON.stringify(updated));
                        }}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={idx === attendanceColumns.length - 1}
                        onClick={() => {
                          const updated = [...attendanceColumns];
                          const temp = updated[idx + 1];
                          updated[idx + 1] = updated[idx];
                          updated[idx] = temp;
                          setAttendanceColumns(updated);
                          localStorage.setItem("attendanceColumnsConfig", JSON.stringify(updated));
                        }}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800 px-6 py-4 flex justify-between border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setAttendanceColumns(DEFAULT_ATTENDANCE_COLUMNS);
                  localStorage.removeItem("attendanceColumnsConfig");
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Reset Default
              </button>
              <button
                type="button"
                onClick={() => setShowCustomizeModal(false)}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer shadow-md"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tutor Hours report (payroll) ─────────────────────────────────────
// Classes marked Done in a date range, per tutor and student, with hours.
// Classes whose length differs from the student's plan are flagged in amber.
const localDate = (d) => d.toLocaleDateString("en-CA"); // "2026-10-15"
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

function TutorHoursReport({ onClose }) {
  const today = new Date();
  const [from, setFrom] = useState(localDate(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(localDate(today));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedTutorId, setExpandedTutorId] = useState(null);

  async function loadReport() {
    setError("");
    if (!from || !to) return setError("Select a From and To date.");
    if (from > to) return setError("The From date must be on or before the To date.");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/attendance/tutor-hours?from=${from}&to=${to}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load tutor hours.");
      setReport(data);
      setExpandedTutorId(null);
    } catch (err) {
      setError(err.message || "Failed to load tutor hours.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function downloadCsv() {
    const rows = [["Tutor", "Student", "Requirement ID", "Date", "From", "To", "Hours", "Plan Hours", "Different From Plan"]];
    report.tutors.forEach((t) => {
      t.students.forEach((s) => {
        s.classes.forEach((c) => {
          rows.push([
            t.tutorName,
            s.studentName,
            s.requirementId,
            c.date,
            formatTime12(c.classStartTime),
            formatTime12(c.classEndTime),
            c.minutes ? Math.round((c.minutes / 60) * 100) / 100 : "",
            s.plannedMinutes ? s.plannedMinutes / 60 : "",
            c.mismatch ? "Yes" : "",
          ]);
        });
      });
      rows.push([`${t.tutorName} — TOTAL`, "", "", "", "", "", Math.round((t.totalMinutes / 60) * 100) / 100, "", t.mismatchClasses ? `${t.mismatchClasses} flagged` : ""]);
    });
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `tutor-hours_${from}_to_${to}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const dateInputClass =
    "h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="text-sm font-bold">Tutor Hours</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed classes and hours per tutor, for payment.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 text-slate-500 cursor-pointer" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3 flex flex-wrap items-end gap-3 border-b border-slate-100 dark:border-slate-800">
          <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
            <span className="block mb-1">From</span>
            <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={dateInputClass} />
          </label>
          <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
            <span className="block mb-1">To</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={dateInputClass} />
          </label>
          <button
            type="button"
            onClick={loadReport}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Loading..." : "Show Hours"}
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            disabled={!report || report.tutors.length === 0}
            className="flex items-center gap-1.5 px-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            Download CSV
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {error && (
            <p className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/60 rounded-xl p-3">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </p>
          )}

          {report && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                {[
                  ["Tutors", report.tutors.length, "text-slate-800 dark:text-slate-100"],
                  ["Classes Done", report.totals.classesDone, "text-emerald-600 dark:text-emerald-400"],
                  ["Total Hours", formatHours(report.totals.totalMinutes) || "0 hrs", "text-violet-600 dark:text-violet-400"],
                  ["Different From Plan", report.totals.mismatchClasses, "text-amber-600 dark:text-amber-400"],
                ].map(([label, value, color]) => (
                  <div key={label} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3">
                    <span className="block text-xs font-bold uppercase text-slate-400">{label}</span>
                    <strong className={`text-lg font-bold ${color}`}>{value}</strong>
                  </div>
                ))}
              </div>

              {report.totals.unknownDurationClasses > 0 && (
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {report.totals.unknownDurationClasses} older class{report.totals.unknownDurationClasses === 1 ? " has" : "es have"} no class time recorded, so {report.totals.unknownDurationClasses === 1 ? "it isn't" : "they aren't"} included in the hours.
                </p>
              )}

              {report.tutors.length === 0 ? (
                <p className="text-xs font-bold text-slate-400 text-center py-8">No completed classes between these dates.</p>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {report.tutors.map((t) => {
                    const open = expandedTutorId === t.tutorId;
                    return (
                      <div key={t.tutorId}>
                        <button
                          type="button"
                          onClick={() => setExpandedTutorId(open ? null : t.tutorId)}
                          className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                        >
                          {open ? <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" /> : <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />}
                          <span className="flex-1 min-w-0 text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{t.tutorName}</span>
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">{t.classesDone} classes</span>
                          <span className="text-sm font-bold text-violet-600 dark:text-violet-400 shrink-0 w-20 text-right">{formatHours(t.totalMinutes) || "0 hrs"}</span>
                          {t.mismatchClasses > 0 && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 shrink-0">
                              {t.mismatchClasses} flagged
                            </span>
                          )}
                        </button>

                        {open && (
                          <div className="px-4 pb-4 space-y-3 bg-slate-50/60 dark:bg-slate-950/30">
                            {t.students.map((s) => (
                              <div key={s.parentEnquiryId} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                    {s.studentName} <span className="text-slate-400 font-semibold">({s.requirementId || "—"})</span>
                                  </div>
                                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    Plan: {formatHours(s.plannedMinutes) || "—"} · {s.classesDone} classes · <strong className="text-violet-600 dark:text-violet-400">{formatHours(s.totalMinutes) || "0 hrs"}</strong>
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {s.classes.map((c) => (
                                    <span
                                      key={c.logId}
                                      title={formatClassTimeRange(c.classStartTime, c.classEndTime) || "No class time recorded"}
                                      className={`text-xs font-semibold px-2 py-1 rounded-lg border ${
                                        c.mismatch
                                          ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400"
                                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                      }`}
                                    >
                                      {c.date} · {formatHours(c.minutes) || "no time"}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ title, value, color, icon }) {
  const colors = {
    yellow: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15",
    green: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15",
    red: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15",
  };
  return <StatCard title={title} value={value} icon={icon} gradientClass={colors[color]} />;
}

function SectionHeader({ title, subtitle, icon: Icon }) {
  return (
    <div className="mb-5 flex items-center gap-3.5">
      {Icon && (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
    </div>
  );
}

// "REQ-00367 – Rima Sengupta (Aishani Ray)", so confirmations name the exact enquiry
function enquiryLabel(p) {
  const students = (p.wards || []).map((w) => w.studentName).filter(Boolean).join(", ");
  return `${p.requirementId || "Enquiry"} – ${p.parentName || "Unknown parent"}${students ? ` (${students})` : ""}`;
}

function ArchivedLeads({ onRestored }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [restoringId, setRestoringId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/parent-enquiries/archived`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
        });
        const data = await res.json().catch(() => []);
        if (cancelled) return;
        if (res.ok) setItems(Array.isArray(data) ? data : []);
        else setError(data.message || "Could not load archived enquiries.");
      } catch {
        if (!cancelled) setError("Could not reach the server.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const restore = async (p) => {
    if (!window.confirm(`Restore ${enquiryLabel(p)}?\n\nIt goes back to Active Leads.`)) return;
    setRestoringId(p._id);
    try {
      const res = await fetch(`${API_BASE}/parent-enquiries/${p._id}/restore`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item._id !== p._id));
        onRestored?.(data.enquiry);
      } else {
        alert(data.message || "Could not restore this enquiry.");
      }
    } catch {
      alert("Could not reach the server. The enquiry was not restored.");
    } finally {
      setRestoringId(null);
    }
  };

  if (loading) return <EmptyState text="Loading archived enquiries…" />;
  if (error) return <EmptyState text={error} />;
  if (items.length === 0) return <EmptyState text="No archived enquiries. Enquiries you archive appear here and can be restored." />;

  return (
    <div className="space-y-3">
      {items.map((p) => (
        <div
          key={p._id}
          className="flex flex-col gap-3 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">{enquiryLabel(p)}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Submitted {formatSubmittedDate(p.createdAt)} · Archived{" "}
              {p.archivedAt ? new Date(p.archivedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"}
              {p.archivedBy ? ` by ${p.archivedBy}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => restore(p)}
            disabled={restoringId === p._id}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            {restoringId === p._id ? "Restoring…" : "Restore"}
          </button>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
        <Inbox className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">{text}</p>
    </div>
  );
}

const isBlank = (v) => v === undefined || v === null || v === "" || v === "Not provided";

// A card of the lead details: icon + title, then its rows.
function DetailSection({ icon: Icon, tone = "text-indigo-500", title, children }) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
      <h4 className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {Icon && <Icon className={`h-4 w-4 ${tone}`} />}
        {title}
      </h4>
      <dl className="divide-y divide-slate-100 dark:divide-slate-800">{children}</dl>
    </section>
  );
}

// One row of a DetailSection: the label in a fixed column, the value beside it.
function DetailItem({ label, value }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-slate-800 dark:text-slate-100">
        {isBlank(value) ? <span className="font-normal italic text-slate-400">Not provided</span> : value}
      </dd>
    </div>
  );
}

// A label over its value, for the students' grid.
function DetailField({ label, value, strong = false }) {
  const blank = isBlank(value);
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</p>
      <p
        className={`mt-0.5 break-words text-sm ${
          blank
            ? "italic text-slate-400"
            : strong
              ? "font-semibold text-slate-900 dark:text-white"
              : "font-medium text-slate-800 dark:text-slate-100"
        }`}
      >
        {blank ? "—" : value}
      </p>
    </div>
  );
}

function InfoRow({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start gap-2 py-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
      {Icon && <Icon className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <span className="text-slate-800 dark:text-slate-100">{label}: </span>
        <span className="text-slate-600 dark:text-slate-300 font-normal break-words leading-relaxed">
          {value || value === 0 ? value : <span className="text-slate-400 italic font-medium">Not provided</span>}
        </span>
      </div>
    </div>
  );
}

const AVATAR_TONES = [
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
];

// Round avatar: photo when available, otherwise initials on a colour picked from the name
function Avatar({ name, src }) {
  const label = (name || "?").trim();
  if (src) {
    return (
      <img
        src={src.includes("/upload/") ? src.replace("/upload/", "/upload/f_auto,q_auto,w_96/") : src}
        alt=""
        loading="lazy"
        className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-900"
      />
    );
  }
  const initials = label.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  const tone = AVATAR_TONES[[...label].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_TONES.length];
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${tone}`} aria-hidden="true">
      {initials}
    </span>
  );
}

const ICON_ACTION_TONES = {
  indigo: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25",
  emerald: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25",
  rose: "bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25",
  amber: "bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25",
  slate: "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700",
  dark: "bg-slate-900 text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white",
};

// "Send feedback form" on a parent enquiry: the admin writes the name of the tutor
// who went for the demo, and the parent gets the Tutor Feedback template
// (tutor_feedback_request, with its Give Feedback link) about that tutor.
// The server checks first (dry run), then sends after the admin confirms.
function DemoAssignModal({ lead, tutors, onClose, onSent }) {
  const [query, setQuery] = useState(lead.assignedTutor || "");
  const [picked, setPicked] = useState(() =>
    tutors.find((t) => String(t._id) === String(lead.assignedTutorId || "")) || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const typed = query.trim();
  const q = typed.toLowerCase();
  const matches = picked && query === picked.name
    ? []
    : tutors
      .filter((t) => q && (String(t.name || "").toLowerCase().includes(q) || String(t.tutorCode || "").toLowerCase().includes(q)))
      .slice(0, 6);
  const tutorName = picked?.name || typed;
  const studentName = lead.wards?.[0]?.studentName || "your child";
  const field = "h-11 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";

  const call = async (body) => {
    const res = await fetch(`${API_BASE}/parent-enquiries/${lead._id}/send-feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
      body: JSON.stringify({ tutorId: picked?._id || null, tutorName, ...body }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  };

  const send = async () => {
    setError("");
    setBusy(true);
    try {
      // 1) Ask the server what would be sent (nothing is sent or saved)
      const check = await call({ dryRun: true });
      if (!check.ok) { setError(check.data.message || "Could not check the feedback template."); return; }
      let resend = false;
      if (check.data.willSend === false) {
        if (!window.confirm(`${check.data.reason}\n\nSend the feedback template again?`)) return;
        resend = true;
      }
      if (check.data.templateApproved === false) {
        setError(`The "${check.data.templateName}" template is not approved in Odoo, so it cannot be sent.`);
        return;
      }
      if (!window.confirm(`Send the Tutor Feedback template to ${lead.parentName || "the parent"} (${lead.whatsapp || lead.phone || "no phone"}) about ${check.data.tutorName}?`)) return;

      // 2) Send it
      const sent = await call({ dryRun: false, resend });
      if (!sent.ok || !sent.data.sent) { setError(sent.data.message || "The feedback template was not sent."); return; }
      onSent?.(`✅ Tutor Feedback template sent to ${lead.parentName || "the parent"} about ${sent.data.tutorName}.`);
      onClose();
    } catch {
      setError("Couldn't reach the server, so nothing was sent. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-slideFade" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-1 text-lg font-bold text-slate-800 dark:text-white">Send Feedback Form</h3>
        <p className="mb-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {lead.parentName || "Parent"}{lead.requirementId ? ` · ${lead.requirementId}` : ""}{lead.phone ? ` · ${lead.phone}` : ""}
        </p>

        <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
          Tutor who went for the demo <span className="text-rose-500">*</span>
        </label>
        <input
          autoFocus
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPicked(null); setError(""); }}
          placeholder="Write the tutor's name"
          className={field}
          aria-label="Tutor who went for the demo"
        />
        {matches.length > 0 && (
          <div className="mt-1 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
            {matches.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => { setPicked(t); setQuery(t.name || ""); }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{t.name}</span>
                <span className="text-xs text-slate-500">{t.tutorCode || ""}{t.area ? ` · ${t.area}` : ""}</span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-1 text-xs font-medium text-slate-400">
          {picked ? `Registered tutor ${picked.tutorCode || ""} selected.` : typed ? "Not picked from the list: the name is sent as written." : ""}
        </p>

        {tutorName && (
          <div className="mt-4 rounded-2xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
            <p className="mb-1 font-bold">Parent will get (Tutor Feedback Request):</p>
            <p>Hello <b>{lead.parentName || "Parent"}</b>,</p>
            <p>Thank you for choosing <b>Saraswati Tutorials</b>. 🙏</p>
            <p>We would like to know how the demo class with tutor <b>{tutorName}</b> went for <b>{studentName}</b>.</p>
            <p className="mt-1 font-semibold">[ Give Feedback ]</p>
          </div>
        )}

        {error && <p className="mt-3 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button onClick={onClose} className="cursor-pointer rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            Cancel
          </button>
          <button
            disabled={!tutorName || busy}
            onClick={send}
            className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send Feedback Template"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Asks why a lead is lost before it is marked Rejected. The reason is required.
const REJECT_REASONS = ["Fees too high", "Found another tutor", "No tutor available", "Not reachable", "Plan changed / not needed now", "Duplicate enquiry"];
function RejectLeadModal({ lead, onClose, onSave }) {
  const [reason, setReason] = useState(lead.lostReason || "");
  const [busy, setBusy] = useState(false);
  const typed = reason.trim();

  const save = async () => {
    if (!typed || busy) return;
    setBusy(true);
    const ok = await onSave(typed);
    if (!ok) setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-slideFade" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-lead-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="reject-lead-title" className="mb-1 text-lg font-bold text-slate-800 dark:text-white">Why is this lead lost?</h3>
        <p className="mb-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {lead.parentName || "Parent"}{lead.requirementId ? ` · ${lead.requirementId}` : ""}{lead.phone ? ` · ${lead.phone}` : ""}
        </p>

        <div className="mb-3 flex flex-wrap gap-2">
          {REJECT_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition ${
                typed === r
                  ? "border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-500/10 dark:text-rose-300"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <label htmlFor="reject-lead-reason" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
          Note <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="reject-lead-reason"
          autoFocus
          rows={4}
          maxLength={NOTE_MAX_LENGTH}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); }}
          placeholder="Write what happened, e.g. parent chose a coaching centre"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-500/20"
        />
        <p className="mt-1 text-xs font-medium text-slate-400">The lead is marked Rejected only after this note is saved.</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            Cancel
          </button>
          <button
            type="button"
            disabled={!typed || busy}
            onClick={save}
            className="cursor-pointer rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Saving…" : "Mark Rejected"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Round icon-only action button (label is shown as a tooltip and read by screen readers)
function IconAction({ label, icon: Icon, tone = "indigo", onClick, compact = false }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={`flex ${compact ? "h-8 w-8" : "h-9 w-9"} shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${ICON_ACTION_TONES[tone] || ICON_ACTION_TONES.slate}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function UnassignTutorButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="inline-flex items-center gap-1 rounded-full border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 transition hover:bg-rose-50 dark:hover:bg-rose-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
    >
      <UserMinus className="h-3.5 w-3.5" />
      Unassign
    </button>
  );
}

// Sends the parent the Terms & Conditions PDF on WhatsApp. Once sent, it says when.
function SendTermsButton({ lead, sending, onClick }) {
  const sentAt = lead.termsSentAt ? new Date(lead.termsSentAt) : null;
  const sentLabel = sentAt && !Number.isNaN(sentAt.getTime())
    ? sentAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : "";
  const tone = sentLabel
    ? "border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 focus-visible:ring-emerald-500"
    : "border-indigo-200 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 focus-visible:ring-indigo-500";
  return (
    <button
      type="button"
      disabled={sending}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={sentLabel
        ? `Terms & Conditions sent ${sentAt.toLocaleString("en-IN")}${lead.termsSentBy ? ` by ${lead.termsSentBy}` : ""}. Click to send again.`
        : "Send the Terms & Conditions PDF to the parent on WhatsApp"}
      className={`inline-flex items-center gap-1 rounded-full border bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60 disabled:cursor-wait cursor-pointer ${tone}`}
    >
      {sentLabel ? <CheckCircle2 className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
      {sending ? "Sending…" : sentLabel ? `T&C sent ${sentLabel}` : "Send T&C"}
    </button>
  );
}

const STATUS_SELECT_TONES = {
  blue: "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300",
  sky: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300",
  purple: "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300",
  yellow: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
  orange: "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  red: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
  slate: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
};

// Steps of the parent enquiry form, by number
const DRAFT_STEP_NAMES = { 1: "Parent details", 2: "Student details", 3: "Tutor preferences & plan" };
const DRAFT_ROW_GRID =
  "xl:grid-cols-[2.25rem_minmax(0,1.6fr)_minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.95fr)_10rem_8rem]";

// Incomplete drafts (parents who left the enquiry form half-filled), listed the way
// active leads are: one closed row each, which opens to the details and the call
// follow-up. With `resolved` it lists the drafts the team has marked resolved.
function DraftLeadsTable({ drafts, visibleCount, onShowMore, resolved = false, onFollowUp, onDelete }) {
  const [expandedIds, setExpandedIds] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const toggle = (id) =>
    setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const setResolved = async (draft, value) => {
    if (busyId) return;
    setBusyId(draft._id);
    await onFollowUp(draft._id, { resolved: value });
    setBusyId(null);
  };

  return (
    <div className="xl:overflow-hidden xl:rounded-2xl xl:bg-white xl:dark:bg-slate-900 xl:shadow-[0_1px_3px_rgba(15,23,42,0.05)] xl:dark:shadow-none">
      <div className={`hidden gap-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 xl:grid ${DRAFT_ROW_GRID}`}>
        <span>#</span>
        <span>Parent</span>
        <span>Students</span>
        <span>Left at</span>
        <span>{resolved ? "Resolved" : "Last active"}</span>
        <span>Call status</span>
        <span className="text-right">Action</span>
      </div>

      <div className="space-y-3 xl:space-y-0 xl:divide-y xl:divide-slate-100 xl:dark:divide-slate-800">
        {drafts.slice(0, visibleCount).map((d, index) => {
          const f = d.formData || {};
          const contact = String(d.emailOrPhone || "");
          const name = f.parentName || f.name || "Anonymous Parent";
          const phone = f.phone || (contact.includes("@") ? "" : contact);
          const email = f.email || (contact.includes("@") ? contact : "");
          const whatsapp = f.whatsappSameAsPhone === false && f.whatsapp && !sameNumber(f.whatsapp, phone) ? f.whatsapp : "";
          const wards = (Array.isArray(f.wards) ? f.wards : []).filter(
            (w) => w && (w.studentName || w.fullName || w.classGrade || w.curriculum || w.subjectsNeeded?.length)
          );
          const step = Math.min(3, Math.max(1, Number(d.stepReached) || 1));
          const reachedTutorStep = step >= 3;
          const callStatus = d.callStatus || "Not Called";
          const isExpanded = expandedIds.includes(d._id);
          const classTime =
            f.preferredTime ||
            (f.startTime ? formatClassTimeRange(f.startTime, f.endTime) || `${f.startTime} - ${f.endTime || ""}` : "");
          const geo = d.geoInfo || {};
          const filledFrom = [geo.city, geo.region].filter(Boolean).join(", ");

          return (
            <div
              key={d._id}
              className={`overflow-hidden rounded-2xl border-l-4 bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none xl:rounded-none xl:shadow-none ${
                resolved ? "border-l-emerald-500" : "border-l-amber-500"
              } ${isExpanded ? "xl:bg-slate-50/70 xl:dark:bg-slate-800/25" : "xl:bg-transparent xl:dark:bg-transparent"}`}
            >
              <div
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onClick={() => toggle(d._id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(d._id);
                  }
                }}
                className={`grid cursor-pointer grid-cols-2 gap-x-4 gap-y-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:px-5 xl:items-center xl:gap-4 ${DRAFT_ROW_GRID}`}
              >
                <span className="hidden text-sm font-medium tabular-nums text-slate-400 xl:block">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="col-span-2 flex min-w-0 items-center gap-3 xl:col-span-1">
                  <span className="shrink-0"><Avatar name={name} /></span>
                  <div className="min-w-0">
                    <p className="break-words text-[15px] font-semibold text-slate-900 dark:text-white">{name}</p>
                    <p className="break-words text-sm text-slate-500 dark:text-slate-400">{phone || email || "No phone"}</p>
                    {whatsapp ? (
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">WhatsApp: {whatsapp}</p>
                    ) : null}
                    {d.adminNotes ? (
                      <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400" title={d.adminNotes}>
                        <StickyNote className="h-3 w-3 shrink-0" aria-label="Special note" />
                        <span className="truncate">{d.adminNotes}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="order-last col-span-2 flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 xl:order-none xl:col-span-1 xl:col-start-7 xl:row-start-1 xl:justify-end xl:gap-1.5 xl:border-0 xl:pt-0">
                  <IconAction
                    label={isExpanded ? "Hide details" : "View details"}
                    icon={isExpanded ? ChevronUp : Eye}
                    tone="indigo"
                    onClick={() => toggle(d._id)}
                  />
                  {resolved ? (
                    <IconAction label="Move back to Incomplete Drafts" icon={RotateCcw} tone="amber" onClick={() => setResolved(d, false)} />
                  ) : (
                    <IconAction label="Mark resolved" icon={CheckCircle2} tone="emerald" onClick={() => setResolved(d, true)} />
                  )}
                  <IconAction label="Delete draft" icon={Trash2} tone="rose" onClick={() => onDelete(d._id)} />
                </div>

                <div className="col-span-2 min-w-0 text-sm text-slate-700 dark:text-slate-200 xl:col-span-1 xl:col-start-3 xl:row-start-1">
                  <CellLabel>Students</CellLabel>
                  {wards.length ? (
                    <>
                      <p className="break-words font-medium">
                        {wards.map((w) => `${w.studentName || w.fullName || "Student"}${w.classGrade ? ` (${w.classGrade})` : ""}`).join(", ")}
                      </p>
                      <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                        {getSubjects(wards[0]?.subjectsNeeded)}
                        {wards.length > 1 ? ` · ${wards.length} students` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="text-slate-400">Not filled yet</p>
                  )}
                </div>

                <div className="min-w-0 text-sm xl:col-start-4 xl:row-start-1">
                  <CellLabel>Left at</CellLabel>
                  <p className="font-semibold text-slate-900 dark:text-white">Step {step} of 3</p>
                  <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                    {DRAFT_STEP_NAMES[step]}
                    {f.planType && f.monthlyFees ? ` · ₹${Number(f.monthlyFees).toLocaleString("en-IN")}/mo` : ""}
                  </p>
                </div>

                <div className="min-w-0 text-sm xl:col-start-5 xl:row-start-1">
                  <CellLabel>{resolved ? "Resolved" : "Last active"}</CellLabel>
                  <p className="text-slate-700 dark:text-slate-200">
                    {formatSubmittedDate(resolved ? d.resolvedAt : d.updatedAt)}
                  </p>
                  <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                    {resolved ? `Last active ${formatSubmittedDate(d.updatedAt)}` : filledFrom || "—"}
                  </p>
                </div>

                <div
                  className="col-span-2 flex flex-wrap items-center gap-2 xl:col-span-1 xl:col-start-6 xl:row-start-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="relative inline-flex">
                    <span className="sr-only">Call status</span>
                    <PhoneCall className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 opacity-70" />
                    <select
                      value={callStatus}
                      onChange={(e) => onFollowUp(d._id, { callStatus: e.target.value })}
                      title={d.callStatusAt ? `Updated ${formatSubmittedDate(d.callStatusAt)}${d.callStatusBy ? ` by ${d.callStatusBy}` : ""}` : "Call status"}
                      className={`h-8 appearance-none rounded-full border pl-7 pr-7 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${STATUS_SELECT_TONES[CALL_STATUS_TONES[callStatus]] || STATUS_SELECT_TONES.slate}`}
                    >
                      {CALL_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-70" />
                  </label>
                </div>
              </div>

              {isExpanded && (
                <div className="px-3 pb-4 sm:px-5 animate-slideFade">
                  <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-none ring-1 ring-slate-200/70 dark:ring-slate-800">
                    <div className="border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/80 dark:to-slate-900 px-4 py-4 sm:px-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Draft details</h3>
                        <Badge text={`Left at step ${step} of 3`} color="yellow" />
                        {d.resolvedAt && <Badge text="Resolved" color="emerald" />}
                      </div>
                      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span>Last active: {formatSubmittedDate(d.updatedAt)}</span>
                        {filledFrom && <span className="text-emerald-700 dark:text-emerald-400">Filled from: {filledFrom}</span>}
                        {d.resolvedAt && (
                          <span>
                            Resolved: {formatSubmittedDate(d.resolvedAt)}{d.resolvedBy ? ` by ${d.resolvedBy}` : ""}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="px-4 pt-4 sm:px-5">
                      <CallFollowUpCard lead={d} onSave={onFollowUp} />
                    </div>

                    <div className="grid items-stretch gap-4 px-4 pt-4 sm:px-5 lg:grid-cols-3">
                      <DetailSection icon={User} tone="text-indigo-500" title="Parent">
                        <DetailItem label="Name" value={f.parentName || f.name} />
                        <DetailItem label="Phone" value={phone} />
                        {whatsapp ? <DetailItem label="WhatsApp" value={`${whatsapp} (different from phone)`} /> : null}
                        <DetailItem label="Email" value={email} />
                        <DetailItem label="Address" value={f.address} />
                      </DetailSection>

                      <DetailSection icon={CreditCard} tone="text-emerald-500" title="Plan & Fee">
                        {f.planType ? (
                          <>
                            <DetailItem label="Plan" value={String(f.planType).charAt(0).toUpperCase() + String(f.planType).slice(1)} />
                            <DetailItem
                              label="Sessions"
                              value={[
                                f.daysPerWeek ? `${f.daysPerWeek} days / week` : "",
                                f.hoursPerDay ? `${f.hoursPerDay} hr each` : "",
                              ].filter(Boolean).join(" · ")}
                            />
                            <DetailItem
                              label="Monthly Fee"
                              value={f.monthlyFees ? (
                                <span className="text-base font-bold text-slate-900 dark:text-white">
                                  ₹{Number(f.monthlyFees).toLocaleString("en-IN")}
                                </span>
                              ) : ""}
                            />
                            {f.totalBaseFee && f.totalBaseFee !== f.monthlyFees ? (
                              <DetailItem label="Base Fee" value={`₹${Number(f.totalBaseFee).toLocaleString("en-IN")}`} />
                            ) : null}
                            {f.siblingDiscount > 0 ? (
                              <DetailItem
                                label="Sibling Discount"
                                value={`-₹${Number(f.siblingDiscount).toLocaleString("en-IN")} (${f.siblingConcessionPercent}%)`}
                              />
                            ) : null}
                          </>
                        ) : (
                          <p className="py-2 text-sm text-slate-500 dark:text-slate-400">
                            {reachedTutorStep ? "No plan chosen yet." : "Not reached yet."}
                          </p>
                        )}
                      </DetailSection>

                      <DetailSection icon={Clock} tone="text-purple-500" title="Class & Tutor Preference">
                        {reachedTutorStep && (f.preferredMode || classTime || f.preferredDays?.length) ? (
                          <>
                            <DetailItem label="Mode" value={f.preferredMode} />
                            <DetailItem label="Class Time" value={classTime} />
                            <DetailItem label="Duration" value={f.classDuration} />
                            <DetailItem label="Days" value={getPreferredDays(f.preferredDays)} />
                            <DetailItem label="Tutor Gender" value={f.preferredGender} />
                          </>
                        ) : (
                          <p className="py-2 text-sm text-slate-500 dark:text-slate-400">
                            {reachedTutorStep ? "Nothing filled in yet." : "Not reached yet."}
                          </p>
                        )}
                      </DetailSection>
                    </div>

                    <div className="px-4 pt-4 sm:px-5">
                      <DetailSection
                        icon={GraduationCap}
                        tone="text-indigo-500"
                        title={wards.length > 1 ? `Students (${wards.length})` : "Student"}
                      >
                        {wards.length ? (
                          <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {wards.map((ward, i) => (
                              <div key={i} className="grid grid-cols-2 gap-x-6 gap-y-3 py-3 sm:grid-cols-3 lg:grid-cols-6">
                                <DetailField
                                  label={wards.length > 1 ? `Student ${i + 1}` : "Name"}
                                  value={ward.studentName || ward.fullName}
                                  strong
                                />
                                <DetailField label="Class" value={ward.classGrade} />
                                <DetailField label="Board" value={ward.curriculum} />
                                <DetailField label="Subjects" value={getSubjects(ward.subjectsNeeded)} />
                                <DetailField label="School" value={ward.schoolName} />
                                <DetailField label="Special Notes" value={ward.specialNeeds} />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="py-2 text-sm text-slate-500 dark:text-slate-400">
                            {step >= 2 ? "No student details filled in yet." : "Not reached yet."}
                          </p>
                        )}
                      </DetailSection>
                    </div>

                    <div className="px-4 pt-4 sm:px-5">
                      <DetailSection icon={MapPin} tone="text-emerald-500" title="Where the form was filled">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-3 py-3 sm:grid-cols-3 lg:grid-cols-6">
                          <DetailField label="City" value={geo.city} />
                          <DetailField label="Region" value={geo.region} />
                          <DetailField label="PIN" value={geo.postal} />
                          <DetailField label="Country" value={geo.country} />
                          <DetailField label="IP Address" value={d.ipAddress} />
                          <DetailField label="Provider" value={geo.org} />
                        </div>
                      </DetailSection>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-4 sm:px-5">
                      <button
                        type="button"
                        onClick={() => onDelete(d._id)}
                        className="flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 text-xs font-semibold text-rose-700 dark:text-rose-300 transition hover:bg-rose-100 dark:hover:bg-rose-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete draft
                      </button>
                      <button
                        type="button"
                        disabled={busyId === d._id}
                        onClick={() => setResolved(d, !resolved)}
                        className={`flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 cursor-pointer ${
                          resolved
                            ? "bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-500"
                            : "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500"
                        }`}
                      >
                        {resolved ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {busyId === d._id ? "Saving…" : resolved ? "Move back to Incomplete Drafts" : "Mark resolved"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {drafts.length > visibleCount && (
        <div className="border-t border-slate-100 dark:border-slate-800 p-4 text-center">
          <ShowMoreButton onShowMore={onShowMore}>
            Show 10 more ({drafts.length - visibleCount} remaining)
          </ShowMoreButton>
        </div>
      )}
    </div>
  );
}

// The team's follow-up: call status (with the last few updates) and a special note.
// Incomplete drafts get both (PATCH /parent-enquiries/drafts/:id/follow-up). Active
// leads keep only the note, with showCall={false} (PATCH /parent-enquiries/:id/call).
function CallFollowUpCard({ lead, onSave, showCall = true }) {
  const [note, setNote] = useState(lead.adminNotes || "");
  const [saving, setSaving] = useState(""); // "status" | "note" | ""

  useEffect(() => {
    setNote(lead.adminNotes || "");
  }, [lead._id, lead.adminNotes]);

  const current = lead.callStatus || "Not Called";
  const noteChanged = note.trim() !== (lead.adminNotes || "").trim();
  const history = (lead.callHistory || []).slice(-5).reverse();

  const chooseStatus = async (status) => {
    if (status === current || saving) return;
    setSaving("status");
    await onSave(lead._id, { callStatus: status });
    setSaving("");
  };

  const saveNote = async () => {
    setSaving("note");
    await onSave(lead._id, { adminNotes: note });
    setSaving("");
  };

  return (
    <div className="rounded-2xl border border-amber-100 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-4">
      <div className={`grid gap-5 ${showCall ? "lg:grid-cols-2" : ""}`}>
        {showCall && (
        <div className="min-w-0">
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <PhoneCall className="h-4 w-4" />
            Call Status
          </h4>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Call status">
            {CALL_STATUSES.map((s) => {
              const active = s === current;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  disabled={!!saving}
                  onClick={() => chooseStatus(s)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-wait ${
                    active
                      ? `${STATUS_SELECT_TONES[CALL_STATUS_TONES[s]]} ring-1 ring-current`
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {active && <Check className="mr-1 inline h-3 w-3" />}
                  {s}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {saving === "status"
              ? "Saving…"
              : lead.callStatusAt
                ? `Last updated ${formatSubmittedDate(lead.callStatusAt)}${lead.callStatusBy ? ` by ${lead.callStatusBy}` : ""}`
                : "Not called yet."}
          </p>
          {history.length > 1 && (
            <ul className="mt-2 space-y-0.5 border-l-2 border-amber-200 dark:border-amber-900/60 pl-2.5 text-xs text-slate-500 dark:text-slate-400">
              {history.map((h, i) => (
                <li key={`${h.at}-${i}`}>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{h.status}</span>
                  {" · "}{formatSubmittedDate(h.at)}
                </li>
              ))}
            </ul>
          )}
        </div>
        )}

        <div className="min-w-0">
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <StickyNote className="h-4 w-4" />
            Special Note
          </h4>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={NOTE_MAX_LENGTH}
            rows={3}
            placeholder="e.g. Call after 6 pm — father takes the decision. Wants a female tutor."
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-indigo-500/20"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {lead.adminNotesAt
                ? `Saved ${formatSubmittedDate(lead.adminNotesAt)}${lead.adminNotesBy ? ` by ${lead.adminNotesBy}` : ""}`
                : "Only the admin team sees this."}
            </span>
            <button
              type="button"
              onClick={saveNote}
              disabled={!noteChanged || !!saving}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving === "note" ? "Saving…" : "Save note"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Two numbers are the same when their last ten digits match, however they are written.
function sameNumber(a, b) {
  const digits = (v) => String(v || "").replace(/\D/g, "").slice(-10);
  return digits(a) !== "" && digits(a) === digits(b);
}

/** A tutor's phone number and WhatsApp number, one under the other. WhatsApp messages go to the second. */
function TutorNumbers({ tutor }) {
  const { phone, whatsapp } = tutor;
  const differs = Boolean(whatsapp) && Boolean(phone) && !sameNumber(whatsapp, phone);
  return (
    <>
      <span className="block whitespace-nowrap">{phone || "—"}</span>
      <span
        className={`mt-0.5 block text-xs ${differs ? "font-semibold text-emerald-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}
        title={
          differs ? "Different from the phone number. WhatsApp messages go to this number."
            : whatsapp ? "Same as the phone number."
            : "No WhatsApp number was given, so WhatsApp messages go to the phone number."
        }
      >
        WhatsApp: <span className="whitespace-nowrap">{whatsapp || "not given"}</span>
      </span>
    </>
  );
}

// Label shown above a table cell's value when the table collapses into cards (below xl)
function CellLabel({ children }) {
  return <span className="mb-0.5 block text-xs font-medium text-slate-400 dark:text-slate-500 xl:hidden">{children}</span>;
}

function Badge({ text, color = "slate" }) {
  const colors = {
    blue: "bg-indigo-50 text-indigo-700 border-indigo-200/50 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900/60",
    sky: "bg-sky-50 text-sky-700 border-sky-200/50 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900/60",
    purple: "bg-purple-50 text-purple-700 border-purple-200/50 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900/60",
    orange: "bg-orange-50 text-orange-700 border-orange-200/50 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900/60",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/50 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60",
    red: "bg-rose-50 text-rose-700 border-rose-200/50 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60",
    yellow: "bg-amber-50 text-amber-700 border-amber-200/50 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60",
    slate: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        colors[color] || colors.slate
      }`}
    >
      {text}
    </span>
  );
}

// Cloudinary blocks direct PDF links (401), so PDFs open through a signed link from the backend.
// The tab is opened before the request so the browser doesn't treat it as a popup.
async function openStoredDocument(url) {
  if (!url) return;
  if (!/\.pdf$/i.test(url)) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }

  const tab = window.open("", "_blank");
  try {
    const res = await fetch(`${API_BASE}/tutors/document-link`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
      },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const { url: openUrl } = await res.json();
    if (tab) {
      tab.opener = null;
      tab.location.href = openUrl;
    } else {
      window.open(openUrl, "_blank", "noopener,noreferrer");
    }
  } catch (err) {
    console.error("Could not open document:", err);
    if (tab) tab.close();
    alert("Could not open this document. Please log in again and retry.");
  }
}

function DocumentLink({ href, label }) {
  if (!href) {
    return (
      <span className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/50 dark:border-rose-900/60 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        {label} Missing
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openStoredDocument(href)}
      className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/50 dark:border-indigo-900/60 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition duration-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:border-indigo-300 cursor-pointer"
    >
      <FileDown className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

// Cloudinary's fl_attachment flag makes the browser download the photo instead of opening it
function ProfilePhotoLink({ href }) {
  if (!href) return <DocumentLink href={href} label="Profile Picture" />;

  const downloadUrl = href.includes("/upload/")
    ? href.replace("/upload/", "/upload/fl_attachment/")
    : href;

  return (
    <a
      href={downloadUrl}
      download
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/50 dark:border-indigo-900/60 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition duration-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:border-indigo-300"
    >
      <FileDown className="h-3.5 w-3.5" />
      Profile Picture
    </a>
  );
}

function TutorModal({ title, form, setForm, primaryText, onPrimary, onClose }) {
  const GENDER_OPTIONS = ["Male", "Female", "Other"];
  const CITY_OPTIONS = ["Bangalore", "Mumbai"];
  const TRAVEL_OPTIONS = ["5 km", "10 km", "15 km", "20+ km"];
  const AVAILABILITY_OPTIONS = ["Available", "Busy", "Inactive", "Archived"];
  const GRADE_OPTIONS = ["Class 1-5 (Primary)", "Class 6-8 (Middle)", "Class 9-10 (Secondary)", "Class 11-12 (Senior Secondary)"];
  const BOARD_OPTIONS = ["CBSE", "ICSE", "IB", "IGCSE", "State Board"];
  const SUBJECT_OPTIONS = ["Mathematics", "Science", "Physics", "Chemistry", "Biology", "English", "Hindi", "Commerce", "Social Studies"];
  const TIMING_OPTIONS = ["Morning (AM)", "Evening (PM)"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-slideFade">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 md:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Edit className="h-6 w-6 text-slate-800 dark:text-slate-200" />
            {title}
          </h2>

          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Section 1: Personal & Contact Details */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 border-b border-slate-100 dark:border-slate-700 pb-1">Personal & Contact Info</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <ModalInput
              placeholder="Name"
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
            />

            <ModalInput
              placeholder="Email"
              value={form.email}
              onChange={(value) => setForm({ ...form, email: value })}
            />

            <ModalInput
              placeholder="Phone Number"
              value={form.phone}
              onChange={(value) => setForm({ ...form, phone: value })}
            />

            <ModalInput
              placeholder="WhatsApp Number"
              value={form.whatsapp}
              onChange={(value) => setForm({ ...form, whatsapp: value })}
            />

            <div className="flex flex-col">
              <label className="text-xs font-bold uppercase text-slate-400 mb-1 ml-2">Gender</label>
              <ModalSelect
                placeholder="Gender"
                value={form.gender}
                onChange={(value) => setForm({ ...form, gender: value })}
                options={GENDER_OPTIONS}
              />
            </div>

            <div className="flex flex-col">
              <label className="text-xs font-bold uppercase text-slate-400 mb-1 ml-2">Date of Birth</label>
              <ModalDateInput
                placeholder="Date of Birth"
                value={form.dob}
                onChange={(value) => setForm({ ...form, dob: value })}
              />
            </div>

            <ModalInput
              placeholder="Image URL"
              value={form.photo}
              onChange={(value) => setForm({ ...form, photo: value })}
            />
          </div>
        </div>

        {/* Section 2: Professional & Address Info */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 border-b border-slate-100 dark:border-slate-700 pb-1">Professional & Address Info</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <ModalInput
              placeholder="Qualification"
              value={form.qualification}
              onChange={(value) => setForm({ ...form, qualification: value })}
            />

            <ModalInput
              placeholder="Experience (Years)"
              value={form.experience}
              onChange={(value) => setForm({ ...form, experience: value })}
            />

            <ModalInput
              placeholder="Price"
              value={form.price}
              onChange={(value) => setForm({ ...form, price: value })}
            />

            <div className="flex flex-col">
              <label className="text-xs font-bold uppercase text-slate-400 mb-1 ml-2">City</label>
              <ModalSelect
                placeholder="City"
                value={form.city}
                onChange={(value) => setForm({ ...form, city: value })}
                options={CITY_OPTIONS}
              />
            </div>

            <ModalInput
              placeholder="Area"
              value={form.area}
              onChange={(value) => setForm({ ...form, area: value })}
            />

            <ModalInput
              placeholder="Pincode"
              value={form.pincode}
              onChange={(value) => setForm({ ...form, pincode: value })}
            />

            <div className="col-span-2">
              <ModalInput
                placeholder="Full Address"
                value={form.fullAddress}
                onChange={(value) => setForm({ ...form, fullAddress: value })}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Teaching Preferences & Availability */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 border-b border-slate-100 dark:border-slate-700 pb-1">Teaching Preferences & Availability</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col">
              <label className="text-xs font-bold uppercase text-slate-400 mb-1 ml-2">Max Travel Distance</label>
              <ModalSelect
                placeholder="Max Travel Distance"
                value={form.maxTravelDistance}
                onChange={(value) => setForm({ ...form, maxTravelDistance: value })}
                options={TRAVEL_OPTIONS}
              />
            </div>

            <div className="flex flex-col">
              <label className="text-xs font-bold uppercase text-slate-400 mb-1 ml-2">Availability Status</label>
              <ModalSelect
                placeholder="Availability Status"
                value={form.availabilityStatus}
                onChange={(value) => setForm({ ...form, availabilityStatus: value })}
                options={AVAILABILITY_OPTIONS}
              />
            </div>

            <CheckboxGroup
              label="Grades Can Teach"
              options={GRADE_OPTIONS}
              selectedValues={form.grades}
              onChange={(values) => setForm({ ...form, grades: values })}
            />

            <CheckboxGroup
              label="Boards Can Teach"
              options={BOARD_OPTIONS}
              selectedValues={form.boards}
              onChange={(values) => setForm({ ...form, boards: values })}
            />

            <CheckboxGroup
              label="Subjects Can Teach"
              options={SUBJECT_OPTIONS}
              selectedValues={form.subjects}
              onChange={(values) => setForm({ ...form, subjects: values })}
            />

            <CheckboxGroup
              label="Preferred Timings"
              options={TIMING_OPTIONS}
              selectedValues={form.timings}
              onChange={(values) => setForm({ ...form, timings: values })}
            />
          </div>
        </div>

        <textarea
          className="mt-4 min-h-[120px] w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 text-sm font-semibold"
          placeholder="About tutor..."
          value={form.about}
          onChange={(e) => setForm({ ...form, about: e.target.value })}
        />

        <div className="mt-6 flex gap-3 border-t border-slate-100 dark:border-slate-700 pt-4">
          <button
            onClick={onPrimary}
            className="rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 cursor-pointer"
          >
            {primaryText}
          </button>

          <button
            onClick={onClose}
            className="rounded-2xl border border-slate-200 dark:border-slate-700 px-6 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalSelect({ placeholder, value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-12 w-full rounded-2xl border border-slate-200 dark:border-slate-700 px-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 text-sm font-semibold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer"
    >
      <option value="" disabled>{placeholder}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  );
}

function ModalDateInput({ placeholder, value, onChange }) {
  return (
    <input
      type="date"
      className="h-12 w-full rounded-2xl border border-slate-200 dark:border-slate-700 px-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 text-sm font-semibold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
      placeholder={placeholder}
      value={value ? value.substring(0, 10) : ""}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function CheckboxGroup({ label, options, selectedValues, onChange }) {
  return (
    <div className="col-span-2 mt-2">
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isChecked = selectedValues?.includes(option);
          return (
            <label
              key={option}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer select-none ${
                isChecked
                  ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-400 font-semibold shadow-sm"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => {
                  if (isChecked) {
                    onChange(selectedValues.filter((v) => v !== option));
                  } else {
                    onChange([...(selectedValues || []), option]);
                  }
                }}
                className="hidden"
              />
              {option}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function ModalInput({ value, onChange, placeholder }) {
  return (
    <input
      className="h-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-4 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 text-sm font-semibold"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// Lets the signed-in admin set a new password (stored hashed on the server).
function AdminPasswordPanel({ adminEmail }) {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.currentPassword || !form.newPassword) return setError("Please fill in every field.");
    if (form.newPassword.length < 8) return setError("New password must be at least 8 characters.");
    if (form.newPassword !== form.confirmPassword) return setError("New password and confirmation do not match.");
    if (form.newPassword === form.currentPassword) return setError("New password must be different from the current password.");

    setSaving(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Could not change the password.");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSuccess("Password changed. Use the new password the next time you log in.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition";
  const fields = [
    { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
    { name: "newPassword", label: "New password", autoComplete: "new-password", hint: "At least 8 characters." },
    { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
  ];

  return (
    <div className="animate-slideFade max-w-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Change Password</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Signed in as {adminEmail || "admin"}. Set a new password for this admin account.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm"
      >
        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={`admin-${f.name}`} className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              {f.label}
            </label>
            <input
              id={`admin-${f.name}`}
              name={f.name}
              type="password"
              autoComplete={f.autoComplete}
              value={form[f.name]}
              onChange={update}
              className={inputClass}
            />
            {f.hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{f.hint}</p>}
          </div>
        ))}

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="flex items-center gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
        >
          <Lock className="h-4 w-4" />
          {saving ? "Saving..." : "Change Password"}
        </button>
      </form>
    </div>
  );
}

// Premium Analytics & Visitor Insights Component
function AnalyticsConsole({ data, loading, period, setPeriod, refresh }) {
  const PIE_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#94a3b8"];

  // 1. Auto-Refresh Logic
  const [autoRefresh, setAutoRefresh] = useState(false);
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      refreshRef.current();
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  // 2. CSV Export Utility
  const exportToCSV = (dataList, filename, headers, columnNames) => {
    const headerRow = columnNames ? columnNames.join(",") : headers.join(",");
    const csvRows = [headerRow];
    for (const row of dataList) {
      const values = headers.map(header => {
        const val = row[header];
        const escaped = ('' + (val ?? '')).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(","));
    }
    const csvString = csvRows.join("\n");
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to format source name
  const formatSourceName = (name) => {
    if (!name || name === "Direct Visit") return "Direct";
    if (name === "Google Search") return "Google";
    if (name === "Other Referral Websites") return "Other";
    return name;
  };

  // Prepare traffic sources data
  const pieData = useMemo(() => {
    if (!data || !Array.isArray(data.trafficSources)) return [];
    return data.trafficSources.map((item) => ({
      name: formatSourceName(item?._id),
      value: item?.count || 0
    }));
  }, [data?.trafficSources]);

  // Normalize actions counts for UI display
  const actionCounts = useMemo(() => {
    const defaultActions = {
      homepage_visit: 0,
      plans_viewed: 0,
      explore_plan: 0,
      choose_plan: 0,
      book_demo: 0,
      become_tutor: 0,
      whatsapp_click: 0,
      call_click: 0,
      form_started: 0,
      form_submitted: 0,
      backend_validation_success: 0,
      database_saved_success: 0,
      thank_you_viewed: 0,
      google_ads_conversion: 0,
      ga_generate_lead: 0,
      lead_recorded: 0
    };

    if (data && Array.isArray(data.actions)) {
      data.actions.forEach((item) => {
        if (item && item._id in defaultActions) {
          defaultActions[item._id] = item.count || 0;
        }
      });
    }

    return defaultActions;
  }, [data?.actions]);

  // Funnel calculations
  const funnelSteps = useMemo(() => {
    const homepage = actionCounts.homepage_visit || data?.summary?.totalVisitors || 0;
    const planViewed = actionCounts.plans_viewed || Math.round(homepage * 0.85);
    const explorePlan = actionCounts.explore_plan || 0;
    const enquiryStarted = actionCounts.enquiry_started || actionCounts.form_started || 0;
    const enquirySubmitted = actionCounts.form_submitted || 0;
    const backendValidation = actionCounts.backend_validation_success || enquirySubmitted;
    const dbSaved = actionCounts.database_saved_success || backendValidation;
    const thankYouPage = actionCounts.thank_you_viewed || dbSaved;
    const googleAdsConversion = actionCounts.google_ads_conversion || thankYouPage;
    const gaGenerateLead = actionCounts.ga_generate_lead || googleAdsConversion;
    const leadRecorded = actionCounts.lead_recorded || gaGenerateLead;

    const stepsRaw = [
      { label: "1. Homepage", count: homepage },
      { label: "2. Plan Viewed", count: planViewed },
      { label: "3. Explore Plan", count: explorePlan },
      { label: "4. Enquiry Started", count: enquiryStarted },
      { label: "5. Enquiry Submitted", count: enquirySubmitted },
      { label: "6. Backend Validation Success", count: backendValidation },
      { label: "7. Database Saved Successfully", count: dbSaved },
      { label: "8. Thank You Page", count: thankYouPage },
      { label: "9. Google Ads Conversion", count: googleAdsConversion },
      { label: "10. Google Analytics generate_lead", count: gaGenerateLead },
      { label: "11. Lead Recorded", count: leadRecorded },
    ];

    return stepsRaw.map((step, idx) => {
      const pct = homepage > 0 ? Math.round((step.count / homepage) * 100) : 0;
      let dropoff = 0;
      if (idx > 0) {
        const prevCount = stepsRaw[idx - 1].count;
        dropoff = prevCount > 0 ? Math.round(((prevCount - step.count) / prevCount) * 100) : 0;
      }

      const colors = [
        "bg-indigo-500", "bg-sky-500", "bg-indigo-500", "bg-violet-500",
        "bg-fuchsia-500", "bg-pink-500", "bg-rose-500", "bg-red-500",
        "bg-orange-500", "bg-amber-500", "bg-emerald-500"
      ];

      return {
        label: step.label,
        count: step.count,
        pct: Math.min(100, Math.max(0, pct)),
        dropoff: Math.min(100, Math.max(0, dropoff)),
        color: colors[idx % colors.length]
      };
    });
  }, [data?.summary?.totalVisitors, actionCounts]);  // 3. Interactive sorting and filtering for Page table
  const [pageSearch, setPageSearch] = useState("");
  const [pageSortField, setPageSortField] = useState("views");
  const [pageSortOrder, setPageSortOrder] = useState("desc");

  const togglePageSort = (field) => {
    if (pageSortField === field) {
      setPageSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setPageSortField(field);
      setPageSortOrder("desc");
    }
  };

  const sortedAndFilteredPages = useMemo(() => {
    if (!data || !Array.isArray(data.pages)) return [];

    let filtered = data.pages.filter(p =>
      String(p.page || "").toLowerCase().includes(pageSearch.toLowerCase())
    );

    filtered.sort((a, b) => {
      let valA = a[pageSortField];
      let valB = b[pageSortField];

      if (typeof valA === 'string') {
        return pageSortOrder === 'asc'
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      } else {
        return pageSortOrder === 'asc'
          ? (valA || 0) - (valB || 0)
          : (valB || 0) - (valA || 0);
      }
    });

    return filtered;
  }, [data?.pages, pageSearch, pageSortField, pageSortOrder]);

  const [visiblePageCount, setVisiblePageCount] = useState(CARD_BATCH_SIZE);
  const [visibleActivityCount, setVisibleActivityCount] = useState(CARD_BATCH_SIZE);

  useEffect(() => {
    setVisiblePageCount(CARD_BATCH_SIZE);
  }, [pageSearch, period]);

  useEffect(() => {
    setVisibleActivityCount(CARD_BATCH_SIZE);
  }, [period]);

  // 4. Session Timeline Modal state
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionLogs, setSessionLogs] = useState([]);
  const [sessionIdentity, setSessionIdentity] = useState(null);
  const [loadingSession, setLoadingSession] = useState(false);

  const handleOpenSession = async (sessionId) => {
    if (!sessionId) return;
    setSelectedSessionId(sessionId);
    setLoadingSession(true);
    setSessionLogs([]);
    setSessionIdentity(null);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_BASE}/analytics/session/${sessionId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (res.ok) {
        const result = await res.json();
        setSessionLogs(result.logs || []);
        setSessionIdentity(result.identity || null);
      }
    } catch (err) {
      console.error("Error loading session:", err);
    } finally {
      setLoadingSession(false);
    }
  };

  // Compute scroll color
  const getScrollColor = (depth) => {
    if (depth >= 75) return "text-emerald-400";
    if (depth >= 45) return "text-indigo-400";
    return "text-slate-500 dark:text-slate-400";
  };

  // Compute time format
  const formatTimeSpent = (secs) => {
    if (!secs) return "0s";
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}m ${remainingSecs}s`;
  };

  const clarityProjectId = import.meta.env.VITE_CLARITY_PROJECT_ID || "xbj2we9di2";

  const handleExportPages = () => {
    if (!data || !Array.isArray(data.pages)) return;
    exportToCSV(
      data.pages,
      `page_engagement_${period}.csv`,
      ["page", "views", "avgTimeSpent", "avgScrollDepth", "bounceRate"],
      ["Page Path", "Views", "Avg Time Spent (s)", "Avg Scroll Depth (%)", "Bounce Rate (%)"]
    );
  };

  const handleExportActivity = () => {
    if (!data || !Array.isArray(data.recentActivity)) return;
    exportToCSV(
      data.recentActivity.map(act => ({
        ...act,
        time: new Date(act.createdAt).toLocaleString("en-IN")
      })),
      `recent_activity_${period}.csv`,
      ["time", "city", "source", "device", "action", "page_visited", "plan_clicked"],
      ["Timestamp", "City", "Traffic Source", "Device", "Action Type", "Page Path", "Plan Clicked"]
    );
  };

  return (
    <div className="animate-slideFade rounded-2xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden">
      {/* Background radial overlays */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.15),transparent_45%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.1),transparent_40%)] pointer-events-none" />

      {/* Header section */}
      <div className="relative z-10 flex flex-col justify-between gap-6 border-b border-slate-200 dark:border-slate-800/80 pb-6 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
              Visitor Insights Console
            </p>
          </div>

          <h2 className="text-3xl font-bold tracking-tight">
            Web Traffic & Action Analytics
          </h2>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-semibold">
            Real-time user sessions, conversion funnel, devices, and Microsoft Clarity integration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Auto-Refresh Control */}
          <button
            onClick={() => setAutoRefresh(prev => !prev)}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition duration-200 cursor-pointer ${
              autoRefresh
                ? "bg-emerald-600/90 text-white shadow-sm border border-emerald-500/30"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${autoRefresh ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
            Auto-Refresh (30s)
          </button>

          {/* Period Selector */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-1 flex">
            {["24h", "7d", "30d"].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                  period === p
                    ? "bg-indigo-600 text-white shadow-lg"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {p === "24h" ? "24 Hours" : p === "7d" ? "7 Days" : "30 Days"}
              </button>
            ))}
          </div>

          {/* Refresh Action */}
          <button
            onClick={refresh}
            className="flex items-center justify-center p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Refresh statistics"
          >
            <RefreshCw className={`h-4.5 w-4.5 text-slate-600 dark:text-slate-300 ${loading ? "animate-spin text-indigo-400" : ""}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="min-h-[500px] flex flex-col items-center justify-center relative z-10 gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
          <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold">Compiling latest visitor metrics...</p>
        </div>
      ) : (
        <div className="mt-8 relative z-10 space-y-8">

          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 hover:border-indigo-900/50 transition animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Visitors</span>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{data?.summary?.totalVisitors || 0}</p>
              <span className="mt-1 text-xs text-emerald-400 font-semibold block">Unique users</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 border-l-2 border-l-emerald-500 animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active Users</span>
              <p className="mt-2 text-3xl font-bold text-emerald-400 tracking-tight">{data?.summary?.activeUsers || 0}</p>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-medium block">Active (last 5 min)</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 hover:border-indigo-900/50 transition animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">New Visitors</span>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{data?.summary?.newVisitors || 0}</p>
              <span className="mt-1 text-xs text-indigo-400 font-semibold block">First sessions</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-800 transition animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Returning Users</span>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{data?.summary?.returningVisitors || 0}</p>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-medium block">Recurring visits</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-800 transition animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Session Duration</span>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{formatTimeSpent(data?.summary?.avgSessionDuration || 0)}</p>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-medium block">Avg time spent</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-800 transition animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Bounce Rate</span>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{data?.summary?.avgBounceRate || 0}%</p>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-medium block">Single page views</span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 hover:border-slate-800 transition animate-slideFade">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Scroll Depth</span>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{data?.summary?.avgScrollDepth || 0}%</p>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-medium block">Average depth</span>
            </div>
          </div>

          {/* Visual Conversion Funnel */}
          <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-4 sm:p-6 animate-slideFade">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
              <Award className="h-4 w-4 text-emerald-400" />
              Complete Admissions Lead Conversion Funnel
            </span>
            <div className="space-y-3">
              {funnelSteps.map((step, idx) => (
                <div key={step.label} className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 p-3.5 px-4 sm:px-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4 sm:min-w-[250px]">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{String(idx + 1).padStart(2, "0")}</span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{step.label.replace(/^\d+\.\s*/, '')}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">{step.count} Visitors</p>
                    </div>
                  </div>

                  <div className="flex-1 max-w-md">
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">
                      <span>Funnel Rate</span>
                      <span>{step.pct}%</span>
                    </div>
                    <div className="w-full bg-white dark:bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800">
                      <div className={`h-full ${step.color}`} style={{ width: `${step.pct}%` }} />
                    </div>
                  </div>

                  <div className="flex gap-6 text-right sm:min-w-[150px] justify-between sm:justify-end">
                    <div>
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Conversion</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{step.pct}%</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Drop-off</p>
                      <p className={`text-sm font-semibold ${idx === 0 ? "text-slate-500 dark:text-slate-400" : "text-rose-400"}`}>
                        {idx === 0 ? "0%" : `-${step.dropoff}%`}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Primary Graphs Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Daily Visitors Line Chart */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-indigo-500" />
                  Visitor Traffic Trend
                </span>
              </div>

              <div className="h-72 w-full text-slate-500 dark:text-slate-400">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data?.dailyVisitors || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="visitorColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis
                      dataKey="date"
                      stroke="#64748b"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ReChartsTooltip
                      contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", color: "#fff" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Unique Visitors"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#visitorColor)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Traffic Sources Pie Chart */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
                <Globe className="h-4 w-4 text-emerald-500" />
                Traffic Referral Sources
              </span>

              {pieData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  No source data available
                </div>
              ) : (
                <div className="flex-1 flex flex-col sm:flex-row items-center justify-around gap-4">
                  <div className="h-44 w-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <ReChartsTooltip
                          contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", color: "#fff" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex flex-col gap-1.5 text-xs text-slate-600 dark:text-slate-300 w-full sm:w-auto">
                    {pieData.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                        />
                        <span className="font-semibold">{entry.name}</span>
                        <span className="text-slate-500 dark:text-slate-400">({entry.value})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Marketing Lead Generation Breakdown (UTM Sources) */}
          <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-6 animate-slideFade">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
              <Award className="h-4 w-4 text-emerald-400" />
              Marketing Lead Generation Acquisition (UTM Sources)
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-semibold">
              Breakdown of successfully created parent enquiry leads grouped by marketing acquisition channels (UTM source).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
              {(data?.leadSources || []).map((src) => {
                const totalLeads = data?.leadSources?.reduce((sum, s) => sum + s.count, 0) || 1;
                const pct = Math.round((src.count / totalLeads) * 100);

                const sourceColors = {
                  Google: "bg-indigo-500",
                  WhatsApp: "bg-green-500",
                  Instagram: "bg-pink-500",
                  Facebook: "bg-indigo-500",
                  Direct: "bg-slate-500",
                  YouTube: "bg-red-500",
                  Referral: "bg-amber-500"
                };
                const colorClass = sourceColors[src.name] || "bg-slate-600";

                return (
                  <div key={src.name} className="relative bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between overflow-hidden">
                    <div>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{src.name} Leads</span>
                      <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{src.count}</p>
                    </div>
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">
                        <span>Share</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-full ${colorClass}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Locations & Devices Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Top Cities Bar Chart */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 lg:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
                <MapPin className="h-4 w-4 text-rose-500" />
                Top Cities Geolocation
              </span>

              <div className="h-64 w-full">
                {!Array.isArray(data?.locationStats) || data.locationStats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 font-semibold">
                    No location data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.locationStats.slice(0, 10)}
                      margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis
                        dataKey="city"
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ReChartsTooltip
                        contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "12px", color: "#fff" }}
                      />
                      <Bar dataKey="count" name="Visitors" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Devices and Tech Specs */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
                <Laptop className="h-4 w-4 text-purple-500" />
                Devices & Technology Specs
              </span>

              <div className="space-y-4 flex-1 flex flex-col justify-around">
                {/* Device Breakdown */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                    <span>DEVICE CATEGORY</span>
                    <span>VISITORS</span>
                  </div>
                  <div className="space-y-2">
                    {["Mobile", "Desktop", "Tablet"].map((dev) => {
                      const found = data?.devices?.find((d) => d._id?.toLowerCase() === dev.toLowerCase());
                      const count = found ? found.count : 0;
                      const totalDevices = data?.devices?.reduce((sum, d) => sum + d.count, 0) || 1;
                      const pct = Math.round((count / totalDevices) * 100);

                      const barColors = { Mobile: "bg-emerald-500", Desktop: "bg-indigo-500", Tablet: "bg-amber-500" };
                      const Icon = dev === "Mobile" ? Smartphone : dev === "Desktop" ? Laptop : Tablet;

                      return (
                        <div key={dev} className="flex items-center gap-3">
                          <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" />
                          <span className="text-xs font-semibold w-16">{dev}</span>
                          <div className="flex-1 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className={`h-full ${barColors[dev]}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs font-bold w-12 text-right">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top Browser and Top OS */}
                <div className="grid grid-cols-2 gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                  <div>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Top Operating System</span>
                    <p className="mt-1 text-sm font-bold text-slate-700 dark:text-slate-200">
                      {data?.operatingSystems?.[0]?._id || "Unknown"}
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-1">({data?.operatingSystems?.[0]?.count || 0})</span>
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Top Browser</span>
                    <p className="mt-1 text-sm font-bold text-slate-700 dark:text-slate-200">
                      {data?.browsers?.[0]?._id || "Unknown"}
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-1">({data?.browsers?.[0]?.count || 0})</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Plan Analytics & Custom Actions Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Plans Conversion Performance */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 lg:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
                <Award className="h-4 w-4 text-indigo-400" />
                Plans Carousel Conversion Funnel
              </span>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <thead>
                    <tr className="text-left border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <th className="pb-3">PLAN NAME</th>
                      <th className="pb-3 text-center">VIEWS</th>
                      <th className="pb-3 text-center">EXPLORE CLICKS</th>
                      <th className="pb-3 text-center">SELECTIONS</th>
                      <th className="pb-3 text-center">ENQUIRIES</th>
                      <th className="pb-3 text-center">DEMOS</th>
                      <th className="pb-3 text-right">CONVERSION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(data?.plans) && data.plans.map((plan) => (
                      <tr key={plan.name} className="border-b border-slate-200 dark:border-slate-800/50 last:border-0">
                        <td className="py-4 font-bold text-slate-900 dark:text-white text-sm">{plan.name}</td>
                        <td className="py-4 text-center font-bold text-slate-500 dark:text-slate-400">{plan.views || 0}</td>
                        <td className="py-4 text-center font-bold text-slate-500 dark:text-slate-400">{plan.exploreClicks || 0}</td>
                        <td className="py-4 text-center font-bold text-emerald-400">{plan.selections || 0}</td>
                        <td className="py-4 text-center font-bold text-indigo-400">{plan.enquiries || 0}</td>
                        <td className="py-4 text-center font-bold text-purple-400">{plan.demos || 0}</td>
                        <td className="py-4 text-right">
                          <span className="bg-emerald-950/60 border border-emerald-900/60 text-emerald-400 font-bold rounded-lg px-2.5 py-1">
                            {plan.conversionRate || 0}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Custom Interactive Action Events */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
                <MousePointerClick className="h-4 w-4 text-amber-500" />
                Key CTA Button Clicks
              </span>

              <div className="space-y-2 flex-1 flex flex-col justify-around">
                <div className="flex justify-between items-center text-xs font-semibold border-b border-slate-200 dark:border-slate-800/60 py-2">
                  <span className="text-slate-500 dark:text-slate-400">Explore Plans</span>
                  <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-900 dark:text-white font-bold">{actionCounts.explore_plan}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-b border-slate-200 dark:border-slate-800/60 py-2">
                  <span className="text-slate-500 dark:text-slate-400">Book Demo CTA</span>
                  <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-900 dark:text-white font-bold">{actionCounts.book_demo}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-b border-slate-200 dark:border-slate-800/60 py-2">
                  <span className="text-slate-500 dark:text-slate-400">Plan Selected</span>
                  <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-900 dark:text-white font-bold">{actionCounts.choose_plan}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-b border-slate-200 dark:border-slate-800/60 py-2">
                  <span className="text-slate-500 dark:text-slate-400">Become a Tutor CTA</span>
                  <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-900 dark:text-white font-bold">{actionCounts.become_tutor}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-b border-slate-200 dark:border-slate-800/60 py-2">
                  <span className="text-slate-500 dark:text-slate-400">WhatsApp Button Clicks</span>
                  <span className="bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-2 py-0.5 rounded font-bold">{actionCounts.whatsapp_click}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-b border-slate-200 dark:border-slate-800/60 py-2">
                  <span className="text-slate-500 dark:text-slate-400">Phone Call Clicks</span>
                  <span className="bg-indigo-950/40 border border-indigo-900/60 text-indigo-400 px-2 py-0.5 rounded font-bold">{actionCounts.call_click}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold py-2">
                  <span className="text-slate-500 dark:text-slate-400">Enquiry Started vs Submitted</span>
                  <span className="text-slate-600 dark:text-slate-300 font-bold">
                    <span className="text-slate-500 dark:text-slate-400">{actionCounts.form_started}</span>
                    <span className="mx-1 text-slate-600 dark:text-slate-300">/</span>
                    <span className="text-emerald-400">{actionCounts.form_submitted}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Page Analytics Table with Search and Sort */}
          <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-emerald-400" />
                Most Visited Pages & Engagement Metrics
              </span>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <input
                  type="text"
                  placeholder="Filter pages..."
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs rounded-xl text-slate-900 dark:text-white font-semibold outline-none focus:border-indigo-500 max-w-[200px]"
                />

                <button
                  onClick={handleExportPages}
                  className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold px-3 py-1.5 rounded-xl cursor-pointer transition"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-semibold text-slate-600 dark:text-slate-300">
                <thead>
                  <tr className="text-left border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
                    <th className="pb-3 cursor-pointer hover:text-slate-900 dark:hover:text-white transition" onClick={() => togglePageSort("page")}>
                      PAGE PATH {pageSortField === "page" ? (pageSortOrder === "asc" ? "▲" : "▼") : ""}
                    </th>
                    <th className="pb-3 text-center cursor-pointer hover:text-slate-900 dark:hover:text-white transition" onClick={() => togglePageSort("views")}>
                      PAGE VIEWS {pageSortField === "views" ? (pageSortOrder === "asc" ? "▲" : "▼") : ""}
                    </th>
                    <th className="pb-3 text-center cursor-pointer hover:text-slate-900 dark:hover:text-white transition" onClick={() => togglePageSort("avgTimeSpent")}>
                      AVG TIME SPENT {pageSortField === "avgTimeSpent" ? (pageSortOrder === "asc" ? "▲" : "▼") : ""}
                    </th>
                    <th className="pb-3 text-center cursor-pointer hover:text-slate-900 dark:hover:text-white transition" onClick={() => togglePageSort("avgScrollDepth")}>
                      MAX SCROLL DEPTH {pageSortField === "avgScrollDepth" ? (pageSortOrder === "asc" ? "▲" : "▼") : ""}
                    </th>
                    <th className="pb-3 text-right cursor-pointer hover:text-slate-900 dark:hover:text-white transition" onClick={() => togglePageSort("bounceRate")}>
                      BOUNCE RATE {pageSortField === "bounceRate" ? (pageSortOrder === "asc" ? "▲" : "▼") : ""}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedAndFilteredPages.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-6 text-slate-500 dark:text-slate-400 italic">No matching pages found</td>
                    </tr>
                  ) : (
                    sortedAndFilteredPages.slice(0, visiblePageCount).map((page) => (
                      <tr key={page.page} className="border-b border-slate-200 dark:border-slate-800/50 last:border-0 hover:bg-slate-900/20 transition">
                        <td className="py-4 font-mono font-bold text-indigo-400 text-xs break-all pr-4">{page.page}</td>
                        <td className="py-4 text-center font-bold text-slate-900 dark:text-white">{page.views}</td>
                        <td className="py-4 text-center font-bold text-slate-500 dark:text-slate-400">{formatTimeSpent(page.avgTimeSpent)}</td>
                        <td className="py-4 text-center font-bold">
                          <span className={getScrollColor(page.avgScrollDepth)}>{page.avgScrollDepth}%</span>
                        </td>
                        <td className="py-4 text-right">
                          <span className={`font-bold ${page.bounceRate >= 60 ? 'text-rose-400' : 'text-slate-400'}`}>
                            {page.bounceRate}%
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                  {sortedAndFilteredPages.length > visiblePageCount && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center">
                        <ShowMoreButton onShowMore={() => setVisiblePageCount((count) => count + CARD_BATCH_SIZE)}>
                          Show 10 more pages ({sortedAndFilteredPages.length - visiblePageCount} remaining)
                        </ShowMoreButton>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Real-time activity & Clarity Integration Cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Real-time Activity feed with timeline modal hooks */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 lg:col-span-2">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-indigo-400 animate-pulse" />
                  Live Visitor Event Log (Click to view session timeline)
                </span>

                <button
                  onClick={handleExportActivity}
                  className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold px-3 py-1.5 rounded-xl cursor-pointer transition"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto space-y-3.5 pr-2 no-scrollbar">
                {!Array.isArray(data?.recentActivity) || data.recentActivity.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                    No recent activities recorded.
                  </div>
                ) : (
                  data.recentActivity.slice(0, visibleActivityCount).map((act) => {
                    const dateObj = act?.createdAt ? new Date(act.createdAt) : null;
                    const timeStr = dateObj && !isNaN(dateObj.getTime())
                      ? dateObj.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true
                        })
                      : "00:00";

                    const actionLabels = {
                      page_view: `Visited ${act.page_visited}`,
                      explore_plan: `Explored ${act.plan_clicked || "plan details"}`,
                      choose_plan: `Chose ${act.plan_clicked || "plan"} option`,
                      book_demo: `Clicked Book Demo`,
                      become_tutor: `Clicked Become a Tutor`,
                      whatsapp_click: `Clicked WhatsApp button`,
                      call_click: `Clicked Phone Call button`,
                      form_started: `Started Enquiry Form`,
                      form_submitted: `Submitted Enquiry Form`,
                      form_abandoned: `Abandoned Enquiry Form`
                    };

                    const actionColors = {
                      form_submitted: "bg-emerald-950/40 border-emerald-900/50 text-emerald-400",
                      form_abandoned: "bg-rose-950/40 border-rose-900/50 text-rose-400",
                      form_started: "bg-indigo-950/40 border-indigo-900/50 text-indigo-400",
                      whatsapp_click: "bg-emerald-950/40 border-emerald-900/50 text-emerald-400",
                      page_view: "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                    };

                    const actionClass = actionColors[act.action] || "bg-indigo-950/40 border-indigo-900/50 text-indigo-400";

                    return (
                      <div
                        key={act._id}
                        onClick={() => handleOpenSession(act.session_id)}
                        className="flex gap-4 items-start border-b border-slate-200 dark:border-slate-800/50 pb-3 last:border-0 last:pb-0 cursor-pointer hover:bg-slate-800/30 transition p-2.5 rounded-2xl"
                      >
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 w-14 shrink-0 mt-1">{timeStr}</span>
                        <div className="flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap animate-fadeIn">
                            {act.identity ? (
                              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                                {act.identity.name} {act.identity.phone ? `(${act.identity.phone})` : ""}
                                {act.identity.isDraft ? (
                                  <span className="ml-1 text-xs bg-amber-500/10 text-amber-300 font-medium px-1 rounded border border-amber-500/20">Draft</span>
                                ) : (
                                  <span className="ml-1 text-xs bg-emerald-500/10 text-emerald-300 font-medium px-1 rounded border border-emerald-500/20">Lead</span>
                                )}
                              </span>
                            ) : (
                              <span>User</span>
                            )}
                            <span>from</span> <span className="text-indigo-400 font-bold">{act.city || "Unknown City"}</span>
                            <span className="text-slate-700 dark:text-slate-200">•</span>
                            Source: <span className="text-slate-500 dark:text-slate-400 font-semibold">{formatSourceName(act.source)}</span>
                            <span className="text-slate-700 dark:text-slate-200">•</span>
                            Device: <span className="text-slate-500 dark:text-slate-400 font-semibold">{act.device || "Desktop"}{act.os ? ` (${act.os})` : ""}</span>
                            {act.ipAddress && (
                              <>
                                <span className="text-slate-700 dark:text-slate-200">•</span>
                                IP: <span className="text-slate-500 dark:text-slate-400 font-mono font-semibold">{act.ipAddress}</span>
                              </>
                            )}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded border ${actionClass}`}>
                              {actionLabels[act.action] || act.action}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                {Array.isArray(data?.recentActivity) && data.recentActivity.length > visibleActivityCount && (
                  <div className="text-center">
                    <ShowMoreButton onShowMore={() => setVisibleActivityCount((count) => count + CARD_BATCH_SIZE)}>
                      Show 10 more events ({data.recentActivity.length - visibleActivityCount} remaining)
                    </ShowMoreButton>
                  </div>
                )}
              </div>
            </div>

            {/* Microsoft Clarity Project Widget */}
            <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 backdrop-blur-md rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3">
                  <Activity className="h-4 w-4 text-indigo-400" />
                  Session Recordings & Heatmaps
                </span>

                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 mt-2 font-medium">
                  We have integrated Microsoft Clarity to enable advanced heatmaps, mouse click records, scroll depth tracking, and user session replay recordings.
                </p>

                <div className="mt-4 p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl flex flex-col gap-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Integrate Mode:</span>
                    <span className="text-emerald-400 font-bold">Active</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Project ID:</span>
                    <span className="font-mono font-bold">{clarityProjectId}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <a
                  href={`https://clarity.microsoft.com/projects/view/${clarityProjectId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 transition font-bold text-xs text-white shadow-lg cursor-pointer"
                >
                  Watch Session Replays
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <p className="text-xs text-center text-slate-500 dark:text-slate-400 font-semibold leading-normal">
                  * Note: You must log into your Microsoft Clarity account in this browser to open recordings directly.
                </p>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* 5. Timeline Journey Modal popup */}
      {selectedSessionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4 backdrop-blur-md animate-slideFade">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white dark:bg-[#090e1a] border border-slate-200 dark:border-slate-800 p-6 text-slate-900 dark:text-white shadow-2xl flex flex-col relative z-50">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-indigo-400 animate-pulse" />
                  Chronological Session Timeline
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">Session: {selectedSessionId}</p>
              </div>
              <button
                onClick={() => setSelectedSessionId(null)}
                className="rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 transition cursor-pointer border border-slate-200 dark:border-slate-700/50"
              >
                Close
              </button>
            </div>

            {sessionIdentity && (
              <div className="bg-white dark:bg-[#101726]/85 border border-emerald-500/20 shadow-lg shadow-[#090e1a]/80 rounded-2xl p-4 mb-4 flex items-center justify-between gap-4 animate-slideFade shrink-0">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-emerald-400">{sessionIdentity.name}</span>
                    {sessionIdentity.isDraft ? (
                      <span className="text-xs bg-amber-500/10 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/20">Draft Lead</span>
                    ) : (
                      <span className="text-xs bg-emerald-500/10 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">Submitted Lead</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                    {sessionIdentity.phone && <span className="flex items-center gap-1">📞 {sessionIdentity.phone}</span>}
                    {sessionIdentity.email && <span className="flex items-center gap-1">✉️ {sessionIdentity.email}</span>}
                    {sessionLogs.length > 0 && (
                      <>
                        <span className="flex items-center gap-1">📱 {sessionLogs[0].device || "Desktop"}{sessionLogs[0].os ? ` (${sessionLogs[0].os})` : ""}</span>
                        <span className="flex items-center gap-1">🧭 Source: {formatSourceName(sessionLogs[0].source)}</span>
                      </>
                    )}
                  </div>
                </div>
                {sessionLogs.length > 0 && (
                  <div className="text-right text-xs text-slate-500 dark:text-slate-400 font-mono space-y-0.5 hidden sm:block">
                    <div>IP: {sessionLogs[0].ipAddress || "Unknown"}</div>
                    <div>Location: {sessionLogs[0].city || "Unknown City"}</div>
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 no-scrollbar min-h-60">
              {loadingSession ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <RefreshCw className="h-6 w-6 animate-spin text-indigo-500" />
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Retrieving session timeline events...</p>
                </div>
              ) : sessionLogs.length === 0 ? (
                <div className="text-center py-20 text-xs text-slate-500 dark:text-slate-400 font-semibold italic">No logged events found for this session.</div>
              ) : (
                <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3 pl-6 space-y-5">
                  {sessionLogs.map((log) => {
                    const dateObj = log.createdAt ? new Date(log.createdAt) : null;
                    const timeStr = dateObj && !isNaN(dateObj.getTime())
                      ? dateObj.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: true
                        })
                      : "00:00:00";

                    const actionLabels = {
                      page_view: `Visited page`,
                      explore_plan: `Explored plan details`,
                      choose_plan: `Chose plan option`,
                      book_demo: `Clicked Book Demo`,
                      become_tutor: `Clicked Become a Tutor`,
                      whatsapp_click: `Clicked WhatsApp button`,
                      call_click: `Clicked Phone Call button`,
                      form_started: `Started Enquiry Form`,
                      form_submitted: `Submitted Enquiry Form`,
                      form_abandoned: `Abandoned Enquiry Form`
                    };

                    const actionStyles = {
                      page_view: "border-indigo-500/50 bg-indigo-950/20 text-indigo-400",
                      form_started: "border-indigo-500/50 bg-indigo-950/20 text-indigo-400",
                      form_submitted: "border-emerald-500/50 bg-emerald-950/20 text-emerald-400",
                      form_abandoned: "border-rose-500/50 bg-rose-950/20 text-rose-400",
                      whatsapp_click: "border-emerald-500/50 bg-emerald-950/20 text-emerald-400",
                      call_click: "border-indigo-500/50 bg-indigo-950/20 text-indigo-400"
                    };

                    const actionStyle = actionStyles[log.action] || "border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400";

                    return (
                      <div key={log._id} className="relative">
                        {/* Timeline dot marker */}
                        <span className={`absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 bg-[#090e1a] ${
                          log.action === "form_submitted" ? "border-emerald-500" : "border-slate-200 dark:border-slate-800"
                        }`} />

                        <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 p-3.5 rounded-2xl">
                          <div className="flex items-center justify-between gap-4 mb-1">
                            <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded border ${actionStyle}`}>
                              {actionLabels[log.action] || log.action.replace("_", " ")}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-bold">{timeStr}</span>
                          </div>

                          {log.action === "page_view" && (
                            <p className="text-xs font-mono font-bold text-indigo-400 mt-1 break-all">{log.page_visited}</p>
                          )}

                          {log.plan_clicked && (
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                              Plan: <span className="text-indigo-400 font-bold">{log.plan_clicked}</span>
                            </p>
                          )}

                          {(log.time_spent > 0 || log.scroll_depth > 0) && (
                            <div className="flex gap-4 mt-2 text-xs text-slate-500 dark:text-slate-400 font-bold border-t border-slate-200 dark:border-slate-900 pt-2">
                              {log.time_spent > 0 && <span>⏱️ Dwell Time: {log.time_spent}s</span>}
                              {log.scroll_depth > 0 && <span>📜 Scroll Depth: {log.scroll_depth}%</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedSessionId(null)}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-xl transition cursor-pointer text-white shadow-sm"
              >
                Close Session Timeline
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
