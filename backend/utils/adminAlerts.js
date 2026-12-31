// WhatsApp alerts to the admin's own number (ADMIN_WHATSAPP in .env).
// Sent through the same Odoo WhatsApp account as tutor messages.
//
//   notifyAdminOfNewEnquiry     a parent submitted the enquiry form → ADMIN_WHATSAPP
//   notifyAdminOfFeedback       someone reported an issue with the feedback button
//                               → FEEDBACK_ALERT_WHATSAPP (default 917980775104)
//   notifyAdminOfAbandonedDraft a parent left the enquiry form on step 1, 2 or 3 without
//                               submitting → ADMIN_WHATSAPP (sent by utils/draftAlertScheduler.js)
//   notifyAdminOfPayment        Razorpay confirmed a payment (utils/razorpayPayments.js) → ADMIN_WHATSAPP
//
// The Odoo templates: scripts/createAdminAlertTemplates.js

import { sendWhatsAppToTutor } from "./whatsappService.js";

const NEW_ENQUIRY_TEMPLATE_NAME = process.env.WHATSAPP_ADMIN_ENQUIRY_TEMPLATE_NAME || "admin_new_enquiry_alert";

// WhatsApp template values can't be empty or contain line breaks/tabs
function templateValue(value) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text || "N/A";
}

// "Aarav (Class 8, CBSE: Maths, Science); Diya (Class 5, ICSE: English)"
function describeStudents(lead) {
  const wards = Array.isArray(lead.wards) && lead.wards.length > 0 ? lead.wards : [lead];
  return wards
    .map((w) => {
      const subjects = Array.isArray(w.subjectsNeeded) ? w.subjectsNeeded.join(", ") : w.subjectsNeeded || "";
      const details = [w.classGrade ? `Class ${w.classGrade}` : "", w.curriculum || ""].filter(Boolean).join(", ");
      const info = [details, subjects].filter(Boolean).join(": ");
      return `${w.studentName || "Student"}${info ? ` (${info})` : ""}`;
    })
    .join("; ");
}

// The location the parent typed in the form (address, area, pincode). The city
// guessed from their internet connection (geoInfo) is often wrong, so it is
// only used when the form has no location, and marked as detected.
function describeLocation(lead) {
  const parts = [];
  for (const part of [lead.address, lead.area, lead.pincode]) {
    const text = String(part ?? "").trim();
    if (text && !parts.some((p) => p.toLowerCase().includes(text.toLowerCase()))) parts.push(text);
  }
  if (parts.length) return parts.join(", ");
  return lead.geoInfo?.city ? `${lead.geoInfo.city} (detected)` : "";
}

// Template values in order: {{1}} Req ID, {{2}} parent, {{3}} phone, {{4}} students, {{5}} location, {{6}} mode
export function buildNewEnquiryAlert(lead) {
  const location = describeLocation(lead);
  const values = {
    requirement_id: templateValue(lead.requirementId),
    parent_name: templateValue(lead.parentName),
    phone: templateValue(lead.phone),
    students: templateValue(describeStudents(lead)),
    location: templateValue(location),
    mode: templateValue(lead.preferredMode),
  };

  const messageBody = `New parent enquiry received on the website.

Requirement ID: ${values.requirement_id}
Parent: ${values.parent_name}
Phone: ${values.phone}
Student: ${values.students}
Location: ${values.location}
Mode: ${values.mode}

Please follow up with the parent at the earliest.

Saraswati Tutorials`;

  return { messageBody, templateVars: values };
}

export async function notifyAdminOfNewEnquiry(lead) {
  const adminNumber = process.env.ADMIN_WHATSAPP || "";
  if (!adminNumber) {
    console.warn(`[Admin Alert] ADMIN_WHATSAPP is not set. Skipping new enquiry alert for ${lead.requirementId}.`);
    return;
  }

  const { messageBody, templateVars } = buildNewEnquiryAlert(lead);
  const result = await sendWhatsAppToTutor({
    phoneNumber: adminNumber,
    messageBody,
    templateName: NEW_ENQUIRY_TEMPLATE_NAME,
    templateVars,
    // Always the approved template, even inside the 24-hour chat window, so the
    // wording edited in Odoo is what the admin receives (not messageBody above).
    forceTemplate: true,
  });

  if (result.success) {
    console.log(`[Admin Alert] New enquiry ${lead.requirementId} sent to admin WhatsApp.`);
  } else {
    console.warn(`[Admin Alert] New enquiry ${lead.requirementId} could not be sent: ${result.failureReason}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Feedback / issue reports (models/Feedback.js)
// ─────────────────────────────────────────────────────────────────────────────

const FEEDBACK_TEMPLATE_NAME = process.env.WHATSAPP_FEEDBACK_ALERT_TEMPLATE_NAME || "admin_feedback_issue_alert";
// v2 says which step the parent left on, so it is used for every step. v1 says
// "step 3" in its wording, so until v2 is approved only step-3 drafts are sent with it.
export const DRAFT_TEMPLATE_V2 = process.env.WHATSAPP_DRAFT_ALERT_TEMPLATE_NAME || "admin_parent_draft_alert_v2";
export const DRAFT_TEMPLATE_V1 = "admin_parent_draft_alert";

export const FORM_STEPS = { 1: "Parent Details", 2: "Student Details", 3: "Tutor Preferences & Plan" };
export function stepLabel(step) {
  const n = Math.min(Math.max(Number(step) || 1, 1), 3);
  return `Step ${n} of 3 - ${FORM_STEPS[n]}`;
}

const FORM_LABELS = { "parent-enquiry": "Parent enquiry form", "tutor-registration": "Tutor registration form" };
const CATEGORY_LABELS = {
  form: "Form problem", upload: "Upload problem", location: "Location problem", error: "Error on page",
  fees: "Fees / pricing", suggestion: "Suggestion", other: "Other",
};

// WhatsApp caps a template value at 1024 characters; keep the issue well under it
const clipText = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const istTime = (d) => new Date(d || Date.now()).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
});

// Template values in order: {{1}} form, {{2}} issue type, {{3}} name, {{4}} phone, {{5}} step, {{6}} issue
export function buildFeedbackAlert(fb) {
  const values = {
    form: templateValue(FORM_LABELS[fb.source] || fb.source),
    category: templateValue(CATEGORY_LABELS[fb.category] || fb.category),
    name: templateValue(fb.name),
    phone: templateValue(fb.phone),
    step: templateValue(fb.step ? `Step ${fb.step}` : ""),
    issue: templateValue(clipText(String(fb.message || "").replace(/\s+/g, " ").trim(), 700)),
  };

  const messageBody = `New issue reported on the website.

Form: ${values.form}
Issue type: ${values.category}
Name: ${values.name}
Phone: ${values.phone}
Step: ${values.step}

Issue: ${values.issue}

Please check it in the admin panel (Feedback).

Saraswati Tutorials`;

  return { messageBody, templateVars: values };
}

export function feedbackAlertNumber() {
  return process.env.FEEDBACK_ALERT_WHATSAPP || "917980775104";
}

export async function notifyAdminOfFeedback(fb, send = sendWhatsAppToTutor) {
  const adminNumber = feedbackAlertNumber();
  const { messageBody, templateVars } = buildFeedbackAlert(fb);
  const result = await send({
    phoneNumber: adminNumber,
    messageBody,
    templateName: FEEDBACK_TEMPLATE_NAME,
    templateVars,
    forceTemplate: true,
  });
  if (result.success) console.log(`[Admin Alert] Feedback ${fb._id || ""} sent to ${adminNumber}.`);
  else console.warn(`[Admin Alert] Feedback ${fb._id || ""} could not be sent: ${result.failureReason}`);
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Parent left the enquiry form on step 3 (models/ParentEnquiryDraft.js)
// ─────────────────────────────────────────────────────────────────────────────

// Template values in order (v2): {{1}} step left on, {{2}} parent, {{3}} phone,
// {{4}} students, {{5}} location, {{6}} last active. No mode / plan: a parent
// who left on step 1 or 2 has not chosen one.
// v1 (step 3 only) has no step but does have mode / plan: {{1}} parent, {{2}} phone,
// {{3}} students, {{4}} location, {{5}} mode / plan, {{6}} last active.
export function buildDraftAlert(draft, { withStep = true } = {}) {
  const f = draft.formData || {};
  const plan = [f.preferredMode, f.planType, f.monthlyFees ? `₹${f.monthlyFees}/month` : ""].filter(Boolean).join(", ");
  const values = {
    ...(withStep ? { step: templateValue(stepLabel(draft.stepReached)) } : {}),
    parent_name: templateValue(f.parentName),
    phone: templateValue(f.phone || draft.emailOrPhone),
    students: templateValue(clipText(describeStudents(f), 400)),
    location: templateValue(clipText(describeLocation({ ...f, geoInfo: draft.geoInfo }), 200)),
    ...(withStep ? {} : { plan: templateValue(plan) }),
    last_active: templateValue(istTime(draft.updatedAt)),
  };

  const messageBody = `A parent started the enquiry form but left without submitting.

Left on: ${stepLabel(draft.stepReached)}
Parent: ${values.parent_name}
Phone: ${values.phone}
Student: ${values.students}
Location: ${values.location}
Last active: ${values.last_active}

Please call the parent and help them complete the enquiry.

Saraswati Tutorials`;

  return { messageBody, templateVars: values };
}

export async function notifyAdminOfAbandonedDraft(draft, send = sendWhatsAppToTutor, templateName = DRAFT_TEMPLATE_V2) {
  const adminNumber = process.env.ADMIN_WHATSAPP || "";
  if (!adminNumber) {
    console.warn("[Admin Alert] ADMIN_WHATSAPP is not set. Skipping incomplete-form alert.");
    return { success: false, failureReason: "ADMIN_WHATSAPP not set" };
  }
  const { messageBody, templateVars } = buildDraftAlert(draft, { withStep: templateName !== DRAFT_TEMPLATE_V1 });
  const result = await send({
    phoneNumber: adminNumber,
    messageBody,
    templateName,
    templateVars,
    forceTemplate: true,
  });
  if (result.success) console.log(`[Admin Alert] Incomplete form (${draft.emailOrPhone}) sent to admin WhatsApp.`);
  else console.warn(`[Admin Alert] Incomplete form (${draft.emailOrPhone}) could not be sent: ${result.failureReason}`);
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// A payment came in (utils/razorpayPayments.js)
// ─────────────────────────────────────────────────────────────────────────────

const PAYMENT_TEMPLATE_NAME = process.env.WHATSAPP_ADMIN_PAYMENT_TEMPLATE_NAME || "admin_payment_received_alert";
const PAYMENT_RESULTS = {
  matched: "Tutor marked as paid",
  unmatched: "Number not on the verification list, please match it",
  other_amount: "Not the ₹500 fee, please check it",
  paid_twice: "This tutor had already paid, please check it",
};

// Template values in order: {{1}} amount, {{2}} name, {{3}} phone, {{4}} payment ID, {{5}} time, {{6}} result
export function buildPaymentAlert(payment, contact) {
  const amount = (payment.amount / 100).toLocaleString("en-IN");
  const values = {
    amount: templateValue(payment.currency && payment.currency !== "INR" ? `${payment.currency} ${amount}` : `₹${amount}`),
    name: templateValue(contact?.name || "Not known"),
    phone: templateValue(payment.phone),
    payment_id: templateValue(payment.paymentId),
    paid_at: templateValue(istTime(payment.paidAt)),
    result: templateValue(PAYMENT_RESULTS[payment.status] || payment.status),
  };
  const messageBody = `Payment received on Razorpay: ${values.amount} from ${values.name} (${values.phone}), ${values.payment_id}, ${values.paid_at}. ${values.result}.`;
  return { messageBody, templateVars: values };
}

export async function notifyAdminOfPayment(payment, contact, send = sendWhatsAppToTutor) {
  const adminNumber = process.env.ADMIN_WHATSAPP || "";
  if (!adminNumber) {
    console.warn("[Admin Alert] ADMIN_WHATSAPP is not set. Skipping payment alert.");
    return { success: false, failureReason: "ADMIN_WHATSAPP not set" };
  }
  const { messageBody, templateVars } = buildPaymentAlert(payment, contact);
  const result = await send({ phoneNumber: adminNumber, messageBody, templateName: PAYMENT_TEMPLATE_NAME, templateVars, forceTemplate: true });
  if (result.success) console.log(`[Admin Alert] Payment ${payment.paymentId} sent to admin WhatsApp.`);
  else console.warn(`[Admin Alert] Payment ${payment.paymentId} could not be sent: ${result.failureReason}`);
  return result;
}
