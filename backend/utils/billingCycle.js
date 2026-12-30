// The monthly billing cycle of a tuition: it starts the day the tutor is assigned and
// renews on the same day of every month (assigned 24 Dec → next billing 24 Jan).
// The month's tuition fee becomes payable on the billing date, however many classes were done.
// An admin can move the next billing date (lead.billingOverride); it then renews on that day.
// This is by date only. Package cycles (packageCycle.js) are by class count and are separate.

import { todayIST } from "./packageCycle.js";

const toDay = (value) =>
  value ? new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "";

const pad = (n) => String(n).padStart(2, "0");

// "2026-12-24" + 1 → "2027-01-24". A day the month doesn't have becomes its last day
// (31 Jan → 28 Feb), always counted from the first date so it returns to the 31st after.
export function addMonths(day, months) {
  const [y, m, d] = day.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(d, last))}`;
}

/**
 * The billing month in progress, and the one before it.
 *   startDate        first day of this billing month
 *   nextBillingDate  the day the next one starts (not part of this month)
 *   done / missed    classes dated inside it
 * Students assigned before the assign date was saved start from their first class.
 * Returns null when neither date is known.
 */
export function billingCycleOf(lead, logs = [], today = todayIST()) {
  const firstClass = logs.map((l) => l.date).filter(Boolean).sort()[0] || "";
  const anchor = toDay(lead?.tutorAssignedAt) || (lead?.assignedTutorId ? firstClass : "");
  const moved = lead?.billingOverride?.nextBillingDate ? lead.billingOverride : null;
  if (!anchor && !moved) return null;

  const between = (startDate, nextBillingDate) => {
    const inside = logs.filter((l) => l.date >= startDate && l.date < nextBillingDate);
    return {
      startDate,
      nextBillingDate,
      done: inside.filter((l) => l.status === "Done").length,
      missed: inside.filter((l) => l.status === "Missed").length,
    };
  };
  const from = moved ? moved.nextBillingDate : anchor;
  const period = (k) => between(addMonths(from, k), addMonths(from, k + 1));

  // The month whose billing date was moved: it keeps its own first day
  if (moved && today < from) {
    const monthBefore = addMonths(moved.startDate, -1);
    const first = anchor > monthBefore ? anchor : monthBefore;
    return {
      ...between(moved.startDate, from),
      previous: first < moved.startDate ? between(first, moved.startDate) : null,
    };
  }

  let n = 0;
  while (addMonths(from, n + 1) <= today) n += 1;
  const beforeFirst = moved ? between(moved.startDate, from) : null;
  return { ...period(n), previous: n > 0 ? period(n - 1) : beforeFirst };
}

/** Moves the next billing date (caller saves the lead). Returns an error message, or "" when done. */
export function moveBillingDate(lead, logs, nextBillingDate, today = todayIST()) {
  const day = String(nextBillingDate || "");
  const real = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
  if (!real) return "Enter a valid billing date.";
  if (!lead.assignedTutorId) return "Assign a tutor first. Billing starts when a tutor is assigned.";
  const current = billingCycleOf(lead, logs, today);
  if (current?.nextBillingDate === day) return "";
  const startDate = current?.startDate || today;
  if (day < today) return "The next billing date can't be in the past.";
  if (day <= startDate) return "The next billing date must be after this billing month's first day.";
  if (day > addMonths(today, 12)) return "The next billing date must be within one year.";
  lead.billingOverride = { startDate, nextBillingDate: day };
  return "";
}

/* ── What a tutor may see: the billing dates, never how many classes are done or left ── */

export function cycleForTutor(cycle) {
  const { totalScheduled, completedCount, remainingCount, ...rest } = cycle;
  return rest;
}

export function cardForTutor(card) {
  const { totalClasses, completedClasses, remainingClasses, packageHistory, billingCycle, cycles, ...rest } = card;
  return {
    ...rest,
    cycles: (cycles || []).map(cycleForTutor),
    billingCycle: billingCycle
      ? { startDate: billingCycle.startDate, nextBillingDate: billingCycle.nextBillingDate }
      : null,
  };
}
