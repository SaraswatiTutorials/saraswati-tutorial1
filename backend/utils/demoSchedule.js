/**
 * Demo class scheduling: the parent picks the day and time, the tutor confirms.
 *
 * Panel 2's step 8, "Schedule the demo". Every message is an Odoo template:
 *   1. The parent gets DEMO_LINK_TEMPLATE, whose "Pick demo time" button opens
 *      DEMO_URL + token: a page with the next DEMO_DAYS_AHEAD days and
 *      one-hour times from 7 AM to 9 PM (routes/demoTimeRoutes.js and the
 *      frontend's DemoTimePicker page).
 *   2. When the parent picks, the pick is saved on the `demo_schedules` row
 *      and the confirmed tutor gets TUTOR_CONFIRM_TEMPLATE with the quick
 *      replies "Yes, I can" / "Need another time".
 *   3. The tutor's tap comes back through Odoo (odooInboundSync.js →
 *      handleTutorReply). "Yes" saves the demo date and time on the enquiry
 *      and sends the parent PARENT_CONFIRMED_TEMPLATE; "Need another time"
 *      shows on Panel 2, where the link can be sent to the parent again.
 *      Yes has priority: "Need another time" after "Yes" leaves the demo
 *      confirmed and is only noted on the Odoo lead.
 *
 * Odoo's templates cannot carry WhatsApp's own calendar (a Flow button). With
 * DEMO_TIME_CHANNEL=flow (and Meta set up, see utils/demoFlow.js), step 1
 * instead sends Meta's template DEMO_FLOW_TEMPLATE straight from Meta, whose
 * button opens a calendar inside WhatsApp; the pick comes back to
 * routes/demoFlowRoutes.js and goes on from step 2 exactly as above. The web
 * page keeps working with the same token either way.
 * Automatic messages (to the tutor after a pick, to the parent after the
 * tutor says yes) obey Panel 2's sending switch, PANEL_SENDING_ENABLED.
 */
import crypto from "node:crypto";
import { classOrdinal } from "./classOrdinal.js";
import { whatsappNumberOf as whatsappNumberOfParent } from "./tutorNumbers.js";

export const DEMO_LINK_TEMPLATE = process.env.WHATSAPP_DEMO_LINK_TEMPLATE || "demo_time_request";
export const TUTOR_CONFIRM_TEMPLATE = process.env.WHATSAPP_DEMO_CONFIRM_TEMPLATE || "demo_time_tutor_confirm";
export const PARENT_CONFIRMED_TEMPLATE = process.env.WHATSAPP_DEMO_CONFIRMED_TEMPLATE || "demo_time_confirmed";
export const DEMO_URL = process.env.DEMO_TIME_URL || "https://saraswatitutorial.com/demo-time/";
export const DEMO_DAYS_AHEAD = Number(process.env.DEMO_CALENDAR_DAYS || 14);
export const FIRST_HOUR = 7;   // first demo starts 7 AM
export const LAST_HOUR = 21;   // last demo ends 9 PM
/** A same-day demo needs at least this much notice. */
export const MIN_NOTICE_HOURS = 2;

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const newToken = () => crypto.randomBytes(12).toString("base64url");
export const linkFor = (token) => DEMO_URL + token;

const twelveHour = (h) => `${h % 12 || 12}:00 ${h < 12 ? "AM" : "PM"}`;

/** Hourly one-hour slots: { id: "07:00", title: "7:00 AM – 8:00 AM" }. */
export const DEMO_SLOTS = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, i) => {
  const h = FIRST_HOUR + i;
  return { id: `${String(h).padStart(2, "0")}:00`, title: `${twelveHour(h)} – ${twelveHour(h + 1)}` };
});

export const slotLabel = (id) => DEMO_SLOTS.find((s) => s.id === id)?.title || "";

/** Today's date in India as YYYY-MM-DD. */
export const istToday = (now = new Date()) => new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

export function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-12" → "Sat, 12 Dec 2026" (built by hand: Intl's punctuation differs between Node versions) */
export function dateLabel(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ""))) return "";
  const d = new Date(`${ymd}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const dateWindow = (now = new Date()) => {
  const today = istToday(now);
  return { minDate: today, maxDate: addDays(today, DEMO_DAYS_AHEAD) };
};

const tooSoon = (date, slot, now) =>
  new Date(`${date}T${slot}:00+05:30`).getTime() - now.getTime() < MIN_NOTICE_HOURS * 3600 * 1000;

/**
 * The days the page offers, each with the times still open: today drops the
 * times less than MIN_NOTICE_HOURS away (and is left out once none is left).
 */
export function calendarDays(now = new Date()) {
  const { minDate } = dateWindow(now);
  const days = [];
  for (let i = 0; i <= DEMO_DAYS_AHEAD; i++) {
    const date = addDays(minDate, i);
    const d = new Date(`${date}T00:00:00Z`);
    const slots = DEMO_SLOTS.filter((s) => i > 0 || !tooSoon(date, s.id, now)).map((s) => s.id);
    if (!slots.length) continue;
    days.push({ date, weekday: DAYS[d.getUTCDay()], day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()], today: i === 0, slots });
  }
  return days;
}

/** Checks the parent's pick. Returns { pick } or { error }. */
export function checkPick({ date, slot } = {}, now = new Date()) {
  const { minDate, maxDate } = dateWindow(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return { error: "Please pick a date." };
  if (date < minDate || date > maxDate) return { error: `Please pick a date between ${dateLabel(minDate)} and ${dateLabel(maxDate)}.` };
  const label = slotLabel(slot);
  if (!label) return { error: "Please pick a time." };
  if (date === minDate && tooSoon(date, slot, now)) {
    return { error: `That time is too soon. Please pick a time at least ${MIN_NOTICE_HOURS} hours from now, or another day.` };
  }
  return { pick: { date, slot, dateLabel: dateLabel(date), slotLabel: label } };
}

const firstName = (name) => String(name || "").trim().split(/\s+/)[0] || "";

/** What the page shows. First names only; no phone numbers. */
export function publicView(record, now = new Date()) {
  return {
    parentName: firstName(record.parentName),
    studentName: record.studentName || "",
    studentClass: classOrdinal(record.studentClass),
    tutorName: record.tutorName || "",
    status: record.status || "",
    pick: record.pick ? { date: record.pick.date, slot: record.pick.slot, dateLabel: record.pick.dateLabel, slotLabel: record.pick.slotLabel } : null,
    days: calendarDays(now),
    slots: DEMO_SLOTS,
    noticeHours: MIN_NOTICE_HOURS,
  };
}

/* ── Messages (the Odoo templates' text, for previews and the 24-hour window) ─ */

export function linkMessage({ parentName, tutorName, studentName, link }) {
  return `Hello *${parentName || "Parent"}*,\n\n` +
    `Tutor *${tutorName}* is ready for *${studentName || "your child"}*'s demo class. 📅\n\n` +
    `Please tap *Pick demo time* below and choose a day and time that suits you. ` +
    `We will confirm it with the tutor and let you know.` +
    (link ? `\n\nPick demo time: ${link}` : "");
}

export function tutorAskMessage({ tutorName, parentName, student, pick }) {
  return `Hello *${firstName(tutorName) || "Tutor"}*,\n\n` +
    `Parent *${parentName || "Parent"}* has picked a demo class for *${student}*:\n\n` +
    `📅 ${pick.dateLabel}\n🕒 ${pick.slotLabel}\n\n` +
    `Can you take the demo at this time?`;
}

export function parentConfirmedMessage({ parentName, tutorName, pick }) {
  return `Hello *${parentName || "Parent"}*, your demo class is confirmed ✅\n\n` +
    `👩‍🏫 Tutor: ${tutorName}\n📅 ${pick.dateLabel}\n🕒 ${pick.slotLabel}\n\n` +
    `The tutor will reach you at this time. Reply here if anything changes.`;
}

/** The tutor's answer: "yes", "no" or "" when it is not clear. */
export function tutorReplyIntent(text) {
  const t = String(text || "").toLowerCase();
  if (!t.trim()) return "";
  if (/\b(no|not|can'?t|cannot|busy|another|other time|reschedule|change|unavailable)\b/.test(t)) return "no";
  if (/\b(yes|ok|okay|sure|can|available|confirm|confirmed|done|fine)\b/.test(t)) return "yes";
  return "";
}

const when = (d) => new Date(d).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
});

const studentLine = (record) => {
  const cls = classOrdinal(record.studentClass);
  return `${record.studentName || "the student"}${cls ? ` (${cls})` : ""}`;
};

const notApprovedReason = (name, r) => (r.failureReason === "Template Deleted or Inactive"
  ? `The "${name}" template isn't approved by Meta yet, so it could not be sent. Try again once Odoo shows it as approved.`
  : r.failureReason || "unknown reason");

/* ── Panel 2: send the link ──────────────────────────────────────────────── */

/**
 * Works out (and, unless dryRun, sends) the demo time link to the parent, for
 * the tutor confirmed in step 6. `resend` sends it again: after the tutor
 * asked for another time, or to change a confirmed demo.
 */
export async function sendDemoCalendar(lead, { dryRun = true, resend = false } = {}, deps) {
  const stage = "demo";
  const requirementId = lead?.requirementId || "";
  const blocked = (reason) => ({ stage, ok: false, blocked: true, reason, dryRun });
  if (!lead) return blocked("No enquiry.");
  if (!lead.assignedTutorId && !lead.assignedTutor) {
    return blocked("No tutor is confirmed on this enquiry yet. Confirm the tutor chosen for the demo first (step 6).");
  }
  // The parent's WhatsApp number, or their phone number when they gave no other (utils/tutorNumbers.js)
  const phone = whatsappNumberOfParent(lead);
  if (!phone) return blocked("This parent has no phone number.");

  const d = deps || (await defaultDeps());
  const tutor = await d.findTutor(lead.assignedTutorId);
  const tutorName = tutor?.name || lead.assignedTutor || "";
  if (!tutorName) return blocked("The confirmed tutor could not be found.");

  const ward = lead.wards?.[0] || {};
  const parentName = lead.parentName || "";
  const studentName = ward.studentName || "";
  let record = await d.findRecord(lead._id, tutor?.id || null, tutorName);
  const lastSent = record?.sends?.filter((s) => s.status === "Sent").at(-1);
  const token = record?.token || newToken();
  const link = linkFor(token);
  // "flow": WhatsApp's own calendar, sent from Meta. "link": the Odoo template and the web page.
  const channel = d.channel ? d.channel() : "link";
  const templateName = channel === "flow" ? d.flowTemplate : DEMO_LINK_TEMPLATE;
  const approved = channel === "flow" ? await d.isFlowApproved() : await d.isApproved(DEMO_LINK_TEMPLATE);

  const plan = {
    stage, ok: true, dryRun, requirementId,
    to: phone, parentName, studentName, tutorName, tutorCode: tutor?.tutorCode || "",
    link, channel, templateName, templateApproved: approved,
    sentFrom: channel === "flow" ? "Meta (calendar inside WhatsApp)" : "Odoo (link to the web page)",
    tutorTemplateName: TUTOR_CONFIRM_TEMPLATE, confirmedTemplateName: PARENT_CONFIRMED_TEMPLATE,
    slots: `${twelveHour(FIRST_HOUR)} to ${twelveHour(LAST_HOUR)}, hourly, next ${DEMO_DAYS_AHEAD} days`,
    alreadySentAt: lastSent?.at || null,
    status: record?.status || "",
    pick: record?.pick || null,
    willSend: true, reason: "",
    messagePreview: linkMessage({ parentName, tutorName, studentName }),
  };
  if (!tutor?.phone) plan.warning = `${tutorName} has no WhatsApp number on file, so they cannot be asked to confirm the time the parent picks.`;
  if (record?.status === "confirmed" && !resend) {
    plan.willSend = false;
    plan.reason = `The demo is already confirmed for ${record.pick?.dateLabel}, ${record.pick?.slotLabel}. Press Send again to let the parent pick a new time.`;
  } else if (lastSent && !resend) {
    plan.willSend = false;
    plan.reason = `Already sent ${when(lastSent.at)}. Press Send again to send it once more.`;
  }
  if (dryRun) return { ...plan, sent: false, note: "Dry run — nothing was sent or saved." };
  if (!plan.willSend) return { ...plan, sent: false };

  if (!record) {
    record = await d.createRecord({
      token, leadId: lead._id, requirementId, odooLeadId: lead.odooLeadId || null,
      parentName, parentPhone: phone, studentName, studentClass: ward.classGrade || "",
      tutorId: tutor?.id || null, tutorName, tutorCode: tutor?.tutorCode || "", tutorPhone: tutor?.phone || "",
    });
  }

  const result = channel === "flow"
    ? await d.sendFlow({ phone, parentName: parentName || "Parent", tutorName, studentName: studentName || "your child", token, leadId: lead.odooLeadId || null })
    : await d.send({
      phoneNumber: phone,
      messageBody: linkMessage({ parentName, tutorName, studentName, link }),
      templateName: DEMO_LINK_TEMPLATE,
      templateLang: "en",
      templateVars: { "{{1}}": parentName || "Parent", "{{2}}": tutorName, "{{3}}": studentName || "your child", button_dynamic_url_1: link },
      forceTemplate: true, // always the template with its button, never plain text
    });
  const send = {
    at: new Date(), status: result.success ? "Sent" : "Failed",
    failureReason: result.failureReason || "", whatsappMessageId: String(result.messageId || ""), channel,
  };
  await d.recordSend(record, send);
  if (!result.success) return { ...plan, sent: false, failureReason: notApprovedReason(templateName, result) };

  // A calendar Odoo keeps a record of (demoFlow.recordInOdoo) is already in the lead's history
  if (lead.odooLeadId && !(channel === "flow" && result.messageId)) {
    d.note(lead.odooLeadId, channel === "flow"
      ? `Demo time calendar sent to the parent on WhatsApp, for tutor ${tutorName}. It went from Meta directly, so it is not in Odoo's WhatsApp chat.`
      : `Demo time link sent to the parent on WhatsApp, for tutor ${tutorName}.`).catch(() => {});
  }
  return { ...plan, sent: true, sentAt: send.at };
}

/* ── The parent picked: save it and ask the tutor ────────────────────────── */

export async function onParentPick(record, pick, deps) {
  const d = deps || (await defaultDeps());
  await d.savePick(record, pick);
  if (record.odooLeadId) {
    d.note(record.odooLeadId, `Parent picked the demo time: ${pick.dateLabel}, ${pick.slotLabel} (tutor ${record.tutorName}).`).catch(() => {});
  }
  if (!record.tutorPhone) return d.saveTutorAsk(record, { at: new Date(), status: "Failed", failureReason: "The tutor has no WhatsApp number." });
  if (!d.sendingEnabled()) {
    return d.saveTutorAsk(record, { at: new Date(), status: "Not sent", failureReason: "Sending is switched off on this server (PANEL_SENDING_ENABLED)." });
  }
  const student = studentLine(record);
  const result = await d.send({
    phoneNumber: record.tutorPhone,
    messageBody: tutorAskMessage({ tutorName: record.tutorName, parentName: record.parentName, student, pick }),
    templateName: TUTOR_CONFIRM_TEMPLATE,
    templateLang: "en",
    templateVars: {
      "{{1}}": firstName(record.tutorName) || "Tutor", "{{2}}": record.parentName || "Parent",
      "{{3}}": student, "{{4}}": pick.dateLabel, "{{5}}": pick.slotLabel,
    },
    // The template's buttons are how the answer comes back, so never plain text
    forceTemplate: true,
  });
  return d.saveTutorAsk(record, {
    at: new Date(), status: result.success ? "Sent" : "Failed",
    failureReason: result.success ? "" : notApprovedReason(TUTOR_CONFIRM_TEMPLATE, result),
    messageId: String(result.messageId || ""),
  });
}

/* ── The tutor answered ──────────────────────────────────────────────────── */

export async function handleTutorReply(id, intent, text = "", deps) {
  const d = deps || (await defaultDeps());
  const record = await d.findById(id);
  if (!record || !record.pick) return null;
  const at = new Date();
  if (intent === "no" && record.status === "confirmed") {
    if (record.odooLeadId) {
      d.note(record.odooLeadId, `${record.tutorName} said yes to the demo at ${record.pick.dateLabel}, ${record.pick.slotLabel}, and then "${text || "no"}". The demo stays confirmed; please check with the tutor.`).catch(() => {});
    }
    return { outcome: "kept_yes" };
  }
  if (intent === "no") {
    await d.saveTutorReply(record, { reply: "no", text, at, status: "tutor_busy" });
    if (record.odooLeadId) {
      d.note(record.odooLeadId, `${record.tutorName} cannot take the demo at ${record.pick.dateLabel}, ${record.pick.slotLabel}. Send the parent the demo time link again from Panel 2.`).catch(() => {});
    }
    return { outcome: "tutor_busy" };
  }
  if (intent !== "yes") return { outcome: "unclear" };

  await d.saveTutorReply(record, { reply: "yes", text, at, status: "confirmed" });
  // A test from Panel 2's Testing page has no enquiry to save it on
  if (record.leadId) await d.setEnquiryDemo(record.leadId, record.pick).catch((err) => console.error("[DemoTime] Saving the demo time on the enquiry failed:", err.message));
  if (record.odooLeadId) {
    d.note(record.odooLeadId, `Demo confirmed: ${record.pick.dateLabel}, ${record.pick.slotLabel} with ${record.tutorName}.`).catch(() => {});
  }
  let notice = { at, status: "Not sent", failureReason: "Sending is switched off on this server (PANEL_SENDING_ENABLED)." };
  if (d.sendingEnabled()) {
    const { pick } = record;
    const r = await d.send({
      phoneNumber: record.parentPhone,
      messageBody: parentConfirmedMessage({ parentName: record.parentName, tutorName: record.tutorName, pick }),
      templateName: PARENT_CONFIRMED_TEMPLATE,
      templateLang: "en",
      templateVars: { "{{1}}": record.parentName || "Parent", "{{2}}": record.tutorName, "{{3}}": pick.dateLabel, "{{4}}": pick.slotLabel },
      forceTemplate: true,
    });
    notice = { at, status: r.success ? "Sent" : "Failed", failureReason: r.success ? "" : notApprovedReason(PARENT_CONFIRMED_TEMPLATE, r), whatsappMessageId: String(r.messageId || "") };
  }
  await d.saveParentNotice(record, notice);
  return { outcome: "confirmed", parentNotice: notice.status };
}

/* ── Real MongoDB and Odoo, loaded only when used ────────────────────────── */

export async function defaultDeps() {
  const [{ default: mongoose }, { default: Tutor }, { default: PartialTutor },
    { sendWhatsAppToTutor, validateTemplate, getOdooUid }, { addOdooChatterMessage }, { panelSendingEnabled }, flow] = await Promise.all([
    import("mongoose"), import("../models/Tutor.js"), import("../models/PartialTutor.js"),
    import("./whatsappService.js"), import("./odooService.js"), import("./pipelineStages.js"), import("./demoFlow.js"),
  ]);
  const coll = () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error("database not connected");
    return db.collection("demo_schedules");
  };
  const set = (record, fields, extra = {}) => coll().updateOne({ _id: record._id }, { $set: { ...fields, updatedAt: new Date() }, ...extra });

  return {
    async findTutor(id) {
      if (!id || !mongoose.isValidObjectId(id)) return null;
      const fields = { name: 1, tutorCode: 1, phone: 1, whatsapp: 1 };
      const registered = await Tutor.findById(id, fields).lean();
      const t = registered || await PartialTutor.findById(id, fields).lean();
      if (!t) return null;
      // WhatsApp number first, the phone number only when there is none (utils/tutorNumbers.js).
      const { whatsappNumberOf, whatsappNumberForPartial } = await import("./tutorNumbers.js");
      const phone = registered ? whatsappNumberOf(t) : await whatsappNumberForPartial(t);
      return { id: t._id, name: t.name, tutorCode: t.tutorCode || "", phone };
    },
    findRecord: (leadId, tutorId, tutorName) =>
      coll().find(tutorId ? { leadId, tutorId } : { leadId, tutorName }).sort({ createdAt: -1 }).limit(1).next(),
    findByToken: (token) => coll().findOne({ token }),
    findById: (id) => coll().findOne({ _id: id }),
    async createRecord(row) {
      const doc = { ...row, status: "", sends: [], picks: [], createdAt: new Date(), updatedAt: new Date() };
      const { insertedId } = await coll().insertOne(doc);
      return { ...doc, _id: insertedId };
    },
    recordSend: (record, send) => set(record, send.status === "Sent" ? { lastSentAt: send.at, status: "sent" } : {}, { $push: { sends: send } }),
    markOpened: (record) => (record.openedAt ? null : set(record, { openedAt: new Date() })),
    savePick: (record, pick) => set(record, {
      pick: { ...pick, at: new Date() }, status: "picked", tutorAsk: null, tutorReply: "", tutorRepliedAt: null, parentNotice: null,
    }, { $push: { picks: { ...pick, at: new Date() } } }),
    saveTutorAsk: (record, ask) => set(record, { tutorAsk: ask }),
    saveTutorReply: (record, { reply, text, at, status }) => set(record, { tutorReply: reply, tutorReplyText: text, tutorRepliedAt: at, status }),
    saveParentNotice: (record, notice) => set(record, { parentNotice: notice }),
    setEnquiryDemo: (leadId, pick) => mongoose.connection.db.collection("parentenquiries")
      .updateOne({ _id: leadId }, { $set: { demoDate: pick.date, demoTime: pick.slotLabel } }),
    isApproved: async (name) => validateTemplate(await getOdooUid(), name),
    send: (opts) => sendWhatsAppToTutor(opts),
    channel: () => flow.demoChannel(),
    flowTemplate: flow.DEMO_FLOW_TEMPLATE,
    isFlowApproved: async () => (await flow.flowTemplateStatus().catch(() => "")) === "APPROVED",
    sendFlow: (opts) => flow.sendFlowTemplate(opts),
    sendingEnabled: () => panelSendingEnabled(),
    note: (odooLeadId, text) => addOdooChatterMessage(odooLeadId, text),
  };
}
