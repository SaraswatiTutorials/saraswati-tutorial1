// Package cycles: 1 cycle = 1 "month" of classes for a student (ParentEnquiry).
// A cycle ends only when all its classes are marked Done; the next cycle then starts
// automatically. Time passing never ends a cycle, however long the classes take.
// (Until 8 Dec 2026 a cycle also ended one month after its first class, so older
// students can have earlier cycles that were closed with classes still left.)

import Attendance from "../models/Attendance.js";

// Work for the same student runs one at a time (attendance marking and the
// daily rollover), so a cycle can't be closed twice and skip a month.
const studentLocks = new Map();
export async function withStudentLock(key, task) {
  const previous = studentLocks.get(key) || Promise.resolve();
  const run = previous.then(task);
  const tail = run.catch(() => {});
  studentLocks.set(key, tail);
  try {
    return await run;
  } finally {
    if (studentLocks.get(key) === tail) studentLocks.delete(key);
  }
}

// "2026-10-05" → "2026-11-04" (last day of a one-month cycle)
export function addOneMonth(dateStr) {
  if (!dateStr) return "";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month - 1, day);
      d.setMonth(d.getMonth() + 1);
      d.setDate(d.getDate() - 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${dt}`;
    }
  } catch (e) {}
  return "";
}

// Today as "YYYY-MM-DD" in India time (attendance dates are local dates)
export function todayIST() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

// Attendance query for one cycle (logs without packageCycle belong to Cycle 1)
export function cycleFilterFor(cycle) {
  return cycle === 1
    ? { $or: [{ packageCycle: 1 }, { packageCycle: { $exists: false } }, { packageCycle: null }] }
    : { packageCycle: cycle };
}

// Cycle a new class goes into. A class dated before the current cycle began belongs to the
// earlier cycle whose month (first class date → one month later) covers its date, while that
// cycle still has classes left: a cycle closed by date under the old rule, or one an admin
// removed a class from. Anything else goes into the current cycle.
export async function cycleForClassDate(lead, date) {
  const current = lead.currentPackageCycle || 1;
  const firstDate = async (cycle) =>
    (await Attendance.findOne({ parentEnquiryId: lead._id, ...cycleFilterFor(cycle) })
      .sort({ date: 1 })
      .select("date")
      .lean())?.date || "";

  const currentStart = await firstDate(current);
  if (currentStart && date >= currentStart) return current;

  for (let cycle = current - 1; cycle >= 1; cycle--) {
    const start = await firstDate(cycle);
    if (!start || date < start) continue;
    if (date > addOneMonth(start)) return current;
    const total = (lead.packageHistory || []).find((h) => h.cycle === cycle)?.totalClasses || lead.totalClasses || 12;
    const done = await Attendance.countDocuments({
      parentEnquiryId: lead._id,
      ...cycleFilterFor(cycle),
      status: "Done",
    });
    return done < total ? cycle : current;
  }
  return current;
}

// Recount Done classes of an earlier cycle into its packageHistory entry (caller saves the lead)
export async function refreshPastCycleCount(lead, cycle) {
  const done = await Attendance.countDocuments({
    parentEnquiryId: lead._id,
    ...cycleFilterFor(cycle),
    status: "Done",
  });
  const entry = (lead.packageHistory || []).find((h) => h.cycle === cycle);
  if (entry) entry.completedClasses = done;
  return { done, total: entry?.totalClasses || lead.totalClasses || 12, changed: Boolean(entry) };
}

// Archive the current cycle into packageHistory and start the next one (caller saves the lead)
export function advanceToNextCycle(lead, doneCount) {
  const currentCycle = lead.currentPackageCycle || 1;
  const total = lead.totalClasses || 12;
  const completedClasses = doneCount || lead.completedClasses || 0;
  // The counter resets below, so the parent renewal reminder (checkParentRenewalReminders)
  // picks up a fully completed cycle from here instead, unless it was already sent
  const alreadyReminded = lead.packageStatus === "completed" && lead.renewalReminderSentForTotal === total;

  if (!lead.packageHistory) lead.packageHistory = [];
  lead.packageHistory.push({
    cycle: currentCycle,
    totalClasses: total,
    completedClasses,
    completedAt: new Date(),
    renewalReminderPending: completedClasses >= total && !alreadyReminded,
  });

  lead.currentPackageCycle = currentCycle + 1;
  lead.completedClasses = 0;
  lead.packageStatus = "active";
  return lead.currentPackageCycle;
}

/**
 * An admin puts the student in another cycle (caller saves the lead): the next one, or an
 * earlier one opened by mistake. The classes stay in the cycle they were marked in.
 * Returns an error message, or "" when done.
 */
export async function moveToCycle(lead, target) {
  const current = lead.currentPackageCycle || 1;
  if (!Number.isInteger(target) || target < 1) return "Choose a valid month.";
  if (target === current) return "";
  if (target > current + 1) return `Only Month ${current + 1} can be started now.`;

  const doneIn = (cycle) => Attendance.countDocuments({ parentEnquiryId: lead._id, ...cycleFilterFor(cycle), status: "Done" });
  if (target > current) {
    advanceToNextCycle(lead, await doneIn(current));
    lead.completedClasses = await doneIn(target); // classes left there if an admin had gone back
    return "";
  }

  const total = (lead.packageHistory || []).find((h) => h.cycle === target)?.totalClasses || lead.totalClasses || 12;
  const done = await doneIn(target);
  // A full month moves on by itself, and would ask the parent for the fee a second time
  if (done >= total) {
    return `All ${total} classes of Month ${target} are marked, so it can't be opened again. Delete a wrong class of that month first.`;
  }
  lead.packageHistory = (lead.packageHistory || []).filter((h) => h.cycle < target);
  lead.currentPackageCycle = target;
  lead.totalClasses = total;
  lead.completedClasses = done;
  lead.packageStatus = "active";
  return "";
}

// Close the current cycle automatically and save the lead
export async function completeCycle(lead, doneCount) {
  const nextCycle = advanceToNextCycle(lead, doneCount);
  await lead.save({ validateBeforeSave: false });
  return nextCycle;
}
