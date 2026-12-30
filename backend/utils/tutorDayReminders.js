/**
 * Two WhatsApp reminders to a tutor, counted from the day they were assigned to
 * a student (lead.tutorAssignedAt):
 *
 *   day 15  tutor_attendance_reminder_15_days   mark attendance after each class
 *   day 24  tutor_billing_reminder_24_days      check attendance, billing is soon
 *
 * In both, {{1}} is the tutor's name and {{2}} the student's.
 *
 * Each goes once per assignment: a new tutor starts again at day 0. Only while
 * classes are going on (Enrolled, or a class with this tutor is marked). When it could
 * not go on its day (server down, template not approved yet) it is tried for
 * GRACE_DAYS more, and then left out, so old students never get a late one.
 *
 * TUTOR_DAY_REMINDERS=off switches both off.
 */
import { todayIST } from "./packageCycle.js";
import { nowMinutesIST } from "./missedClassWarning.js";

export const REMINDERS = [
  { day: 15, field: "tutorReminder15", label: "attendance", template: process.env.WHATSAPP_TUTOR_DAY15_TEMPLATE || "tutor_attendance_reminder_15_days" },
  { day: 24, field: "tutorReminder24", label: "billing", template: process.env.WHATSAPP_TUTOR_DAY24_TEMPLATE || "tutor_billing_reminder_24_days" },
];
const GRACE_DAYS = 2;
const SEND_FROM = 10 * 60; // 10:00 AM to 7:00 PM in India
const SEND_UNTIL = 19 * 60;
const MAX_TRIES = 3;
const RETRY_MS = 60 * 60 * 1000;
const NOT_APPROVED = "Template Deleted or Inactive"; // sendWhatsAppToTutor's reason
export const ENDED = ["Rejected", "Lost", "Demo Cancelled", "Cancelled"];

const istDay = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
/** Whole calendar days in India from one moment to a day: assigned 1 Jan, today 16 Jan → 15. */
export const daysSince = (from, today) => Math.round((Date.parse(today) - Date.parse(istDay(from))) / 86400000);

/** The reminder this student's tutor should get now, or null. */
export function dueReminder(lead, today, now = new Date()) {
  if (!lead?.assignedTutorId || !lead.tutorAssignedAt || ENDED.includes(lead.status)) return null;
  const age = daysSince(lead.tutorAssignedAt, today);
  const reminder = REMINDERS.find((r) => age >= r.day && age <= r.day + GRACE_DAYS);
  if (!reminder) return null;
  const was = lead[reminder.field];
  // Kept from an earlier tutor: does not count for this one
  if (!was || +new Date(was.assignedAt) !== +new Date(lead.tutorAssignedAt)) return reminder;
  // "sending" is never tried again: it may have gone just before the server stopped
  const again = was.result === "failed" && was.tries < MAX_TRIES && now - new Date(was.at) >= RETRY_MS;
  return again ? reminder : null;
}

let running = false;
export async function checkTutorDayReminders(deps) {
  if (String(process.env.TUTOR_DAY_REMINDERS || "").toLowerCase() === "off" || running) return { sent: 0, failed: 0 };
  running = true;
  const out = { sent: 0, failed: 0 };
  try {
    const d = deps || (await defaultDeps());
    const minutes = d.minutes();
    if (minutes < SEND_FROM || minutes >= SEND_UNTIL) return out;
    const today = d.today();
    for (const lead of await d.leads()) {
      // One student's problem must not stop the others
      try {
        const reminder = dueReminder(lead, today, d.now());
        if (!reminder) continue;
        if (!["Enrolled", "Won"].includes(lead.status) && !(await d.hasClass(lead))) continue;
        const ok = await sendReminder(lead, reminder, d);
        if (ok !== null) out[ok ? "sent" : "failed"] += 1;
      } catch (err) {
        console.error(`[Tutor Day Reminder] Lead ${lead._id}:`, err.message);
      }
    }
  } catch (err) {
    console.error("[Tutor Day Reminder Error]:", err.message);
  } finally {
    running = false;
  }
  return out;
}

async function sendReminder(lead, reminder, d) {
  const was = lead[reminder.field];
  const before = was && +new Date(was.assignedAt) === +new Date(lead.tutorAssignedAt) ? was.tries || 0 : 0;
  const state = { assignedAt: lead.tutorAssignedAt, at: d.now(), tries: before + 1, result: "sending", reason: "" };
  // Written down first, and only by one server, so it cannot go twice
  if (!(await d.claim(lead, reminder.field, state))) return null;

  const tutor = await d.tutor(lead.assignedTutorId);
  const phoneNumber = tutor?.whatsapp || tutor?.phone || "";
  let result;
  if (!phoneNumber) result = { success: false, failureReason: "The tutor has no WhatsApp number." };
  else {
    const tutorName = String(tutor.name || "").trim() || "Tutor";
    const student = [...new Set((lead.wards || []).map((w) => String(w.studentName || "").trim()).filter(Boolean))].join(", ") || "your student";
    try {
      result = await d.send({
        phoneNumber, templateName: reminder.template, templateVars: { "{{1}}": tutorName, "{{2}}": student },
        messageBody: `Day ${reminder.day} ${reminder.label} reminder for ${tutorName} (${student})`,
        forceTemplate: true, // always the approved wording from Odoo
      });
    } catch (err) {
      result = { success: false, failureReason: err.message };
    }
  }
  const ok = result?.success === true;
  const reason = ok ? "" : result?.failureReason || "Unknown reason";
  await d.save(lead, reminder.field, {
    ...state, result: ok ? "sent" : "failed", reason,
    // Waiting for WhatsApp's approval is not a failed try
    tries: reason === NOT_APPROVED ? before : state.tries,
  });
  if (ok) console.log(`[Tutor Day Reminder] Day ${reminder.day} sent for lead ${lead._id}.`);
  else console.warn(`[Tutor Day Reminder] Day ${reminder.day} not sent for lead ${lead._id}: ${reason}`);
  return ok;
}

async function defaultDeps() {
  const [{ default: Lead }, { default: Attendance }, { findTutorAccount }, { sendWhatsAppToTutor }] = await Promise.all([
    import("../models/ParentEnquiry.js"), import("../models/Attendance.js"), import("./tutorAccount.js"), import("./whatsappService.js"),
  ]);
  const now = () => new Date();
  const ago = (days) => new Date(Date.now() - days * 86400000);
  return {
    now, today: todayIST, minutes: nowMinutesIST,
    leads: () => Lead.find({
      assignedTutorId: { $ne: null }, status: { $nin: ENDED },
      tutorAssignedAt: { $gte: ago(REMINDERS.at(-1).day + GRACE_DAYS + 1), $lte: ago(REMINDERS[0].day - 1) },
    }).select(`status wards.studentName assignedTutorId tutorAssignedAt ${REMINDERS.map((r) => r.field).join(" ")}`).lean(),
    hasClass: (lead) => Attendance.exists({ parentEnquiryId: lead._id, tutorId: lead.assignedTutorId, status: "Done" }),
    tutor: (id) => findTutorAccount(id),
    send: sendWhatsAppToTutor,
    // Only when nobody else took it and the tutor is still the same
    claim: async (lead, field, state) => (await Lead.updateOne({
      _id: lead._id, assignedTutorId: lead.assignedTutorId, tutorAssignedAt: lead.tutorAssignedAt,
      ...(lead[field] ? { [`${field}.at`]: lead[field].at } : { [field]: null }),
    }, { $set: { [field]: state } })).modifiedCount === 1,
    save: (lead, field, state) => Lead.updateOne({ _id: lead._id, [`${field}.at`]: state.at }, { $set: { [field]: state } }),
  };
}
