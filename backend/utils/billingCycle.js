// The monthly billing cycle of a tuition: it starts the day the tutor is assigned and
// renews on the same day of every month (assigned 24 Dec → next billing 24 Jan).
// The month's tuition fee becomes payable on the billing date, however many classes were done.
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
  if (!anchor) return null;

  let n = 0;
  while (addMonths(anchor, n + 1) <= today) n += 1;

  const period = (k) => {
    const startDate = addMonths(anchor, k);
    const nextBillingDate = addMonths(anchor, k + 1);
    const inside = logs.filter((l) => l.date >= startDate && l.date < nextBillingDate);
    return {
      startDate,
      nextBillingDate,
      done: inside.filter((l) => l.status === "Done").length,
      missed: inside.filter((l) => l.status === "Missed").length,
    };
  };
  return { ...period(n), previous: n > 0 ? period(n - 1) : null };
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
