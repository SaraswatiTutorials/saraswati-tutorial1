// Issue types for the feedback form on the parent enquiry and tutor registration pages.
// Keys must match FEEDBACK_CATEGORIES in backend/models/Feedback.js.
export const FEEDBACK_CATEGORY_LABELS = {
  form: "Problem filling the form",
  upload: "Document / photo upload problem",
  location: "Location / address problem",
  error: "Error or page not working",
  fees: "Question about fees or plans",
  suggestion: "Suggestion",
  other: "Other",
};

// Issue types offered on each form (tutors upload documents; parents see fees)
export const FEEDBACK_CATEGORIES_BY_SOURCE = {
  "parent-enquiry": ["form", "location", "error", "fees", "suggestion", "other"],
  "tutor-registration": ["form", "upload", "location", "error", "suggestion", "other"],
};

export const FEEDBACK_SOURCE_LABELS = {
  "parent-enquiry": "Parent Enquiry",
  "tutor-registration": "Tutor Registration",
};

// Where the admin team is with each issue. Keys must match FEEDBACK_STATUSES in backend/models/Feedback.js.
export const FEEDBACK_STATUSES = [
  {
    key: "new", label: "New", hint: "Not looked at yet",
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
    edge: "border-l-sky-400", active: "bg-sky-600 text-white border-sky-600",
  },
  {
    key: "in-progress", label: "In progress", hint: "Someone is working on it",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    edge: "border-l-amber-400", active: "bg-amber-500 text-white border-amber-500",
  },
  {
    key: "resolved", label: "Resolved", hint: "Fixed or answered",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    edge: "border-l-emerald-500", active: "bg-emerald-600 text-white border-emerald-600",
  },
  {
    key: "wont-fix", label: "Won't fix", hint: "Closed without a change",
    badge: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    edge: "border-l-slate-400", active: "bg-slate-600 text-white border-slate-600",
  },
];

export const feedbackStatus = (key) => FEEDBACK_STATUSES.find((s) => s.key === key) || FEEDBACK_STATUSES[0];
