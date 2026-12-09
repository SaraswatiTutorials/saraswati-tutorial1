/**
 * Panel 2's "Testing" page: every WhatsApp message of the pipeline, sent to a
 * test parent number and a test tutor number with sample details.
 *
 * Each message is the same Odoo template, filled the same way, as the real
 * step sends. Where a reply does something, the test is set up so it works:
 *   • Re-confirmation: "Yes,Correct" / "Change some details" is recorded and
 *     the automatic reply comes back. No tutor is shortlisted or invited for a
 *     test (autoPipeline.js skips rows marked isTest).
 *   • Top 3: the parent's "Tutor 1/2/3" tap is recorded.
 *   • Demo time: the link opens the real page; the pick goes to the test
 *     tutor, whose "Yes, I can" sends the parent the confirmation.
 *   • Feedback: the link opens the real form, and the answers are kept.
 * Everything is saved under requirement TEST_REQUIREMENT, which is never an
 * enquiry, so it never shows on the board or touches a real parent or tutor.
 *
 * The re-confirmation template reads the class, subjects and area from an
 * Odoo lead, so it uses the test enquiry's lead (an enquiry marked
 * isDemoRecord, or TEST_ODOO_LEAD_ID). The feedback form needs an enquiry to
 * belong to, and uses the same test enquiry.
 */
import crypto from "node:crypto";
import { classOrdinal } from "./classOrdinal.js";

export const TEST_REQUIREMENT = "TEST-SENDS";

export const SAMPLE = {
  studentName: "Aarav", classGrade: "8", curriculum: "CBSE", subjects: ["Maths", "Science"],
  area: "Koramangala", city: "Bangalore", pincode: "560034",
  timing: "5 PM – 7 PM", daysPerWeek: "5 days", hoursPerDay: "1 hour", fees: 6500, plan: "Elite Mentor Plan",
};
const SAMPLE_SESSIONS = "Five (5) Days a week, 1 Hr each"; // the Sessions line of the re-confirmation

/** In the order the pipeline sends them; `step` is the Panel 2 step. */
export const TEST_MESSAGES = [
  { key: "reconfirm", step: 1, label: "Re-confirmation", to: "parent",
    replies: "Tap Yes,Correct or Change some details: the automatic reply comes back. No tutors are invited for a test." },
  { key: "invite", step: 3, label: "Tutor invite", to: "tutor",
    replies: "The reply buttons work, but a test invite is not tracked." },
  { key: "top3", step: 4, label: "Top 3 tutor options", to: "parent",
    replies: "Tap Tutor 1, 2 or 3: the choice shows under Replies below." },
  { key: "selected", step: 5, label: "Tutor selected", to: "tutor", replies: "" },
  { key: "verify", step: 6, label: "Verification & agreement", to: "tutor",
    replies: "Two messages: the login link and the agreement. A new number gets a demo partial tutor, so the login works." },
  { key: "demo", step: 7, label: "Demo time", to: "parent",
    replies: "Open the link and pick a time: the test tutor is asked to confirm, and on Yes, I can the parent gets the confirmation." },
  { key: "feedback", step: 8, label: "Feedback form", to: "parent",
    replies: "Open the link and answer: the answers show under Replies below." },
];

/** A 10-digit Indian mobile number from "+91 90411 57689", "09041157689", … or "". */
export function cleanNumber(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : "";
}

/** The enquiry-shaped object the real message builders read. */
export function sampleLead({ parentName, parentPhone }) {
  return {
    requirementId: TEST_REQUIREMENT, parentName, phone: parentPhone,
    area: SAMPLE.area, city: SAMPLE.city, pincode: SAMPLE.pincode,
    classTimingSlot: SAMPLE.timing, preferredTime: SAMPLE.timing,
    daysPerWeek: SAMPLE.daysPerWeek, hoursPerDay: SAMPLE.hoursPerDay,
    monthlyFees: SAMPLE.fees, planType: "elite",
    wards: [{ studentName: SAMPLE.studentName, classGrade: SAMPLE.classGrade, curriculum: SAMPLE.curriculum, subjectsNeeded: SAMPLE.subjects }],
  };
}

const sampleTutors = (tutorName) => [
  { name: tutorName, tutorCode: "TEST01", experience: "5 years", occupation: "Teacher", distanceKm: 1.8, distanceSource: "road" },
  { name: "Sample Tutor Two", tutorCode: "TEST02", experience: "3 years", occupation: "Engineer", distanceKm: 3.2, distanceSource: "road" },
  { name: "Sample Tutor Three", tutorCode: "TEST03", experience: "8 years", occupation: "Lecturer", distanceKm: 4.5, distanceSource: "road" },
];

const notApproved = (name, r) => (r.failureReason === "Template Deleted or Inactive"
  ? `The "${name}" template isn't approved by Meta yet, so it could not be sent.`
  : r.failureReason || "unknown reason");

/**
 * Works out (and, unless dryRun, sends) one test message.
 * Returns { ok, key, to, phone, templateName, messageBody, … , sent }.
 */
export async function testSend(key, input = {}, deps) {
  const spec = TEST_MESSAGES.find((m) => m.key === key);
  if (!spec) return { ok: false, reason: `Unknown test message "${key}".` };
  const dryRun = input.dryRun !== false;
  const parentPhone = cleanNumber(input.parentPhone);
  const tutorPhone = cleanNumber(input.tutorPhone);
  const parentName = String(input.parentName || "").trim().slice(0, 80) || "Test Parent";
  const tutorName = String(input.tutorName || "").trim().slice(0, 80) || "Test Tutor";
  const phone = spec.to === "parent" ? parentPhone : tutorPhone;
  const blocked = (reason) => ({ ok: false, key, dryRun, reason });
  if (!phone) return blocked(`Enter a valid 10-digit test ${spec.to} number.`);
  if (key === "demo" && !tutorPhone) return blocked("The demo time test also needs the test tutor number: the tutor is asked to confirm the time.");

  const d = deps || (await defaultDeps());
  const lead = sampleLead({ parentName, parentPhone });
  const ward = lead.wards[0];
  const base = { ok: true, key, label: spec.label, step: spec.step, dryRun, to: spec.to, phone, replies: spec.replies };

  // Verification has its own demo sender (two messages, and a demo partial tutor)
  if (key === "verify") {
    const r = await d.verification({ phone: tutorPhone, name: tutorName, dryRun });
    if (r.ok === false) return { ...base, ...r, ok: false };
    const out = {
      ...base, templateName: `${r.templates.profile.name} + ${r.templates.agreement.name}`,
      templateApproved: r.templates.profile.approved && r.templates.agreement.approved,
      messageBody: `${r.messages.profile}\n\n— then —\n\n${r.messages.agreement}`,
      note: r.willCreate ? "A demo partial tutor will be made for this number, so the login link works." : "",
    };
    if (dryRun) return { ...out, sent: false };
    const ok = !!(r.profile?.sent && r.agreement?.sent);
    await d.log({ key, to: spec.to, phone, templateName: out.templateName, status: ok ? "Sent" : "Failed",
      failureReason: ok ? "" : [r.profile?.failureReason, r.agreement?.failureReason].filter(Boolean).join("; ") });
    return { ...out, sent: ok, failureReason: ok ? "" : "One or both messages failed. See Recent test sends." };
  }

  let msg;
  if (key === "reconfirm") {
    const testLead = await d.testLead();
    if (!testLead?.odooLeadId) {
      return blocked("No test enquiry with an Odoo lead was found, and this template reads its details from one. Mark a test enquiry isDemoRecord, or set TEST_ODOO_LEAD_ID.");
    }
    msg = {
      templateName: d.reconfirmTemplate,
      resId: Number(testLead.odooLeadId),
      // Same nine variables as pipelineStages.reconfirmRequirement
      templateVars: {
        "{{1}}": parentName, "{{2}}": `${classOrdinal(SAMPLE.classGrade)} ${SAMPLE.curriculum}`, "{{6}}": SAMPLE.timing,
        "{{7}}": SAMPLE_SESSIONS, "{{8}}": SAMPLE.plan, "{{9}}": String(SAMPLE.fees),
      },
      messageBody: `Hello *${parentName},*\n\nAs discussed over the call, here are your requirement details:\n\n` +
        `• Grade(s): *${classOrdinal(SAMPLE.classGrade)} ${SAMPLE.curriculum}*\n• Subject(s): *${SAMPLE.subjects.join(", ")}*\n\n` +
        `• Location: *${SAMPLE.area}, ${SAMPLE.city}*\n• Class Timing: *${SAMPLE.timing}*\n` +
        `• Sessions: *${SAMPLE_SESSIONS}*\n• Plan: *${SAMPLE.plan}*\n\n` +
        `• Monthly Fees: ₹${SAMPLE.fees}\n\nKindly Re-confirm the details:`,
      note: `Subject, location and tutor gender in the real template come from the test enquiry ${testLead.requirementId}'s Odoo lead (#${testLead.odooLeadId}).`,
      after: (r) => d.insert("parent_reconfirmations", {
        requirementId: TEST_REQUIREMENT, leadId: String(testLead._id), phone, templateName: d.reconfirmTemplate,
        sent: r.success === true, messageId: r.messageId || null, failureReason: r.failureReason || "",
        source: "panel 2 testing", isTest: true, sentAt: new Date(),
      }),
    };
  } else if (key === "invite") {
    const chosen = await d.chooseInvite();
    msg = { templateName: chosen.templateName, templateVars: chosen.buildVars(tutorName, lead, ward), messageBody: d.broadcastMessage(tutorName, lead, ward) };
  } else if (key === "top3") {
    const built = await d.buildOptions(lead, sampleTutors(tutorName));
    msg = {
      templateName: built.templateName, templateVars: built.templateVars, messageBody: built.messageBody,
      note: `${tutorName} is option 1; options 2 and 3 are sample names.`,
      after: (r) => d.insert("tutor_top3", {
        requirementId: TEST_REQUIREMENT, leadId: null, parentName, parentPhone: phone, isTest: true,
        tutors: built.offered.map((t, i) => ({ choice: i + 1, ...t })), templateName: built.templateName,
        messageId: r.messageId || null, sent: r.success === true, failureReason: r.failureReason || "", preparedAt: new Date(),
      }),
    };
  } else if (key === "selected") {
    const templateVars = {
      tutor_name: tutorName, requirement_id: TEST_REQUIREMENT, grade: `Grade ${SAMPLE.classGrade}`,
      subjects: SAMPLE.subjects.join(", "), location: `${SAMPLE.area}, ${SAMPLE.city}`,
    };
    msg = {
      templateName: d.selectionTemplate, templateVars,
      messageBody: `Hello *${tutorName}'s - Demo Selection Update!*\n\nThe parent *(ID - ${TEST_REQUIREMENT})* has selected your profile ` +
        `for the following tuition requirement.\n\nGrade: ${templateVars.grade}\nSubject(s): ${templateVars.subjects}\nLocation: ${templateVars.location}\n\n` +
        `Your selection is confirmed at the shortlisting stage.\n\n*Our coordination team will contact you to confirm the demo schedule.*`,
    };
  } else if (key === "demo") {
    const ds = d.demo;
    const token = ds.newToken();
    const link = ds.linkFor(token);
    // DEMO_TIME_CHANNEL=flow: WhatsApp's own calendar, sent from Meta (utils/demoFlow.js)
    const flow = d.demoFlow && d.demoFlow.demoChannel() === "flow" ? d.demoFlow : null;
    msg = {
      templateName: flow ? flow.DEMO_FLOW_TEMPLATE : ds.DEMO_LINK_TEMPLATE, link,
      templateVars: { "{{1}}": parentName, "{{2}}": tutorName, "{{3}}": SAMPLE.studentName, ...(flow ? {} : { button_dynamic_url_1: link }) },
      messageBody: ds.linkMessage({ parentName, tutorName, studentName: SAMPLE.studentName, link: flow ? "" : link }),
      note: (flow ? "Sent from Meta: the button opens a calendar inside WhatsApp. " : "") +
        `The tutor is asked with ${ds.TUTOR_CONFIRM_TEMPLATE}; the parent is told with ${ds.PARENT_CONFIRMED_TEMPLATE}.`,
      ...(flow ? {
        approved: async () => (await flow.flowTemplateStatus().catch(() => "")) === "APPROVED",
        // On the test enquiry's Odoo lead, so the calendar is in its history and its delivery can be read
        sendWith: async () => flow.sendFlowTemplate({ phone: parentPhone, parentName, tutorName, studentName: SAMPLE.studentName, token,
          leadId: (await d.testLead().catch(() => null))?.odooLeadId || null }),
      } : {}),
      before: () => d.insert("demo_schedules", {
        token, leadId: null, requirementId: TEST_REQUIREMENT, odooLeadId: null, isTest: true,
        parentName, parentPhone, studentName: SAMPLE.studentName, studentClass: SAMPLE.classGrade,
        tutorId: null, tutorName, tutorCode: "", tutorPhone, status: "", sends: [], picks: [], createdAt: new Date(), updatedAt: new Date(),
      }),
      after: (r) => d.update("demo_schedules", { token }, {
        $push: { sends: { at: new Date(), status: r.success ? "Sent" : "Failed", failureReason: r.failureReason || "", whatsappMessageId: String(r.messageId || "") } },
        $set: r.success ? { status: "sent", lastSentAt: new Date() } : {},
      }),
    };
  } else if (key === "feedback") {
    const testLead = await d.testLead();
    if (!testLead) return blocked("No test enquiry was found to hold the feedback. Mark a test enquiry isDemoRecord.");
    const fb = d.feedback;
    const token = fb.newToken();
    const link = fb.linkFor(token);
    msg = {
      templateName: fb.FEEDBACK_TEMPLATE, link,
      templateVars: { "{{1}}": parentName, "{{2}}": tutorName, "{{3}}": SAMPLE.studentName, button_dynamic_url_1: link },
      messageBody: fb.feedbackMessage({ parentName, tutorName, studentName: SAMPLE.studentName, link }),
      before: () => d.createFeedback({
        token, leadId: testLead._id, requirementId: TEST_REQUIREMENT, parentName, parentPhone: phone,
        studentName: SAMPLE.studentName, tutorName, tutorCode: "", tutorSource: "",
      }),
      after: (r) => d.update("tutor_feedbacks", { token }, {
        $push: { sends: { at: new Date(), status: r.success ? "Sent" : "Failed", failureReason: r.failureReason || "", whatsappMessageId: String(r.messageId || ""), usedTemplate: true } },
        $set: r.success ? { lastSentAt: new Date() } : {},
      }),
    };
  }

  const out = {
    ...base, templateName: msg.templateName, templateApproved: msg.approved ? await msg.approved() : await d.isApproved(msg.templateName),
    templateVars: msg.templateVars, messageBody: msg.messageBody, link: msg.link || "", note: msg.note || "",
  };
  if (dryRun) return { ...out, sent: false };

  if (msg.before) await msg.before();
  const result = msg.sendWith ? await msg.sendWith() : await d.send({
    phoneNumber: phone, messageBody: msg.messageBody, templateName: msg.templateName, templateLang: "en",
    templateVars: msg.templateVars, ...(msg.resId ? { resId: msg.resId } : {}),
    forceTemplate: true, // the buttons only exist on the template
  });
  if (msg.after) await msg.after(result);
  await d.log({ key, to: spec.to, phone, templateName: msg.templateName, status: result.success ? "Sent" : "Failed",
    failureReason: result.failureReason || "", whatsappMessageId: String(result.messageId || "") });
  return { ...out, sent: result.success === true, failureReason: result.success ? "" : notApproved(msg.templateName, result) };
}

/** What the page shows around the buttons: the test enquiry, replies, recent sends. */
export async function testOverview(deps) {
  const d = deps || (await defaultDeps());
  const testLead = await d.testLead();
  const [reconfirm, top3, choice, demo, feedback, recent] = await Promise.all([
    d.latest("parent_reconfirmations", { requirementId: TEST_REQUIREMENT }, "sentAt"),
    d.latest("tutor_top3", { requirementId: TEST_REQUIREMENT }, "preparedAt"),
    d.latest("tutor_assignments", { requirementId: TEST_REQUIREMENT }, "resolvedAt"),
    d.latest("demo_schedules", { requirementId: TEST_REQUIREMENT }, "createdAt"),
    d.latest("tutor_feedbacks", { requirementId: TEST_REQUIREMENT }, "createdAt"),
    d.recentLog(15),
  ]);
  // Did each send reach the phone? Odoo's state for each message (sent / delivered / read / error).
  const lastDemoSend = demo ? (demo.sends || []).filter((s) => s.status === "Sent").at(-1) : null;
  const ids = [...recent.map((r) => r.whatsappMessageId), lastDemoSend?.whatsappMessageId].map(Number).filter(Boolean);
  const states = ids.length && d.deliveryStates ? await d.deliveryStates(ids).catch(() => null) : null;
  const deliveryOf = (id) => (states && states.get(Number(id))) || null;
  const withDelivery = (r) => ({ ...r, delivery: deliveryOf(r.whatsappMessageId)?.state || "", deliveryError: deliveryOf(r.whatsappMessageId)?.reason || "" });
  const choiceForTop3 = choice && top3 && choice.offerId && String(choice.offerId) === String(top3._id) ? choice : null;
  return {
    messages: TEST_MESSAGES,
    testLead: testLead ? { requirementId: testLead.requirementId, odooLeadId: testLead.odooLeadId || null } : null,
    sample: SAMPLE,
    replies: {
      reconfirm: reconfirm ? { sentAt: reconfirm.sentAt, sent: reconfirm.sent, reply: reconfirm.reply || "", repliedAt: reconfirm.repliedAt || null,
        autoReply: Object.values(reconfirm.autoReplies || {})[0] || null } : null,
      top3: top3 ? { sentAt: top3.preparedAt, sent: top3.sent, choice: choiceForTop3 ? { choice: choiceForTop3.choice, tutorName: choiceForTop3.tutorName, at: choiceForTop3.resolvedAt } : null } : null,
      demo: demo ? { sentAt: demo.lastSentAt || null, status: demo.status || "",
        delivery: deliveryOf(lastDemoSend?.whatsappMessageId)?.state || "", deliveryError: deliveryOf(lastDemoSend?.whatsappMessageId)?.reason || "", openedAt: demo.openedAt || null, pick: demo.pick || null,
        tutorAsk: demo.tutorAsk || null, tutorReply: demo.tutorReply || "", tutorRepliedAt: demo.tutorRepliedAt || null, parentNotice: demo.parentNotice || null } : null,
      feedback: feedback ? { sentAt: feedback.lastSentAt || null, openedAt: feedback.openedAt || null, submittedAt: feedback.submittedAt || null,
        demoHappened: feedback.demoHappened || "", overall: feedback.overall ?? null, decision: feedback.decision || "", comment: feedback.comment || "" } : null,
    },
    recent: recent.map(withDelivery),
    deliveryKnown: !!states,
  };
}

/** Real MongoDB and Odoo, loaded only when used. */
export async function defaultDeps() {
  const [{ default: mongoose }, wa, stages, options, demoSchedule, tutorFeedback, { demoVerification }, { default: TutorFeedback }] = await Promise.all([
    import("mongoose"), import("./whatsappService.js"), import("./pipelineStages.js"), import("./tutorOptionsMessage.js"),
    import("./demoSchedule.js"), import("./tutorFeedback.js"), import("./demoVerification.js"), import("../models/TutorFeedback.js"),
  ]);
  const demoFlow = await import("./demoFlow.js");
  const db = () => {
    if (!mongoose.connection.db) throw new Error("database not connected");
    return mongoose.connection.db;
  };
  const approvals = new Map();
  return {
    reconfirmTemplate: stages.RECONFIRM_TEMPLATE,
    selectionTemplate: stages.SELECTION_TEMPLATE,
    demo: demoSchedule,
    demoFlow,
    feedback: tutorFeedback,
    async testLead() {
      const byId = Number(process.env.TEST_ODOO_LEAD_ID || 0);
      const q = byId ? { odooLeadId: byId } : { isDemoRecord: true };
      return db().collection("parentenquiries").find(q, { projection: { requirementId: 1, odooLeadId: 1 } })
        .sort({ odooLeadId: -1, createdAt: -1 }).limit(1).next();
    },
    chooseInvite: () => wa.chooseRequirementTemplate(),
    broadcastMessage: (name, lead, ward) => wa.buildBroadcastMessage(name, lead, ward, null),
    async buildOptions(lead, tutors) {
      // Same choice as the real send: the template for this many tutors if
      // approved, else the three-tutor one; the values are built for it.
      const candidates = options.tutorOptionsTemplatesFor(Math.min((tutors || []).length, 3));
      const templateName = candidates.length === 1
        ? candidates[0]
        : (await wa.firstApprovedTemplate(candidates)) || candidates[0];
      return options.buildTutorOptions(lead, tutors, templateName);
    },
    verification: (opts) => demoVerification(opts),
    async isApproved(name) {
      if (!approvals.has(name)) approvals.set(name, wa.validateTemplate(await wa.getOdooUid(), name).catch(() => false));
      return approvals.get(name);
    },
    send: (opts) => wa.sendWhatsAppToTutor(opts),
    insert: (coll, doc) => db().collection(coll).insertOne(doc),
    update: (coll, filter, change) => db().collection(coll).updateOne(filter, change),
    createFeedback: (row) => TutorFeedback.create(row),
    latest: (coll, filter, field) => db().collection(coll).find(filter).sort({ [field]: -1 }).limit(1).next(),
    log: (row) => db().collection("test_sends").insertOne({ ...row, at: new Date() }),
    recentLog: (n) => db().collection("test_sends").find({}).sort({ at: -1 }).limit(n).toArray(),
    // Odoo message id -> { state, reason }
    async deliveryStates(ids) {
      const rows = await wa.callOdooMethod(await wa.getOdooUid(), "whatsapp.message", "search_read",
        [[["id", "in", ids]]], { fields: ["state", "failure_reason"] });
      return new Map(rows.map((r) => [r.id, { state: r.state || "", reason: r.failure_reason || "" }]));
    },
  };
}
