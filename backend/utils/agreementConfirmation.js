/**
 * agreementConfirmation.js — "Agreement signed" WhatsApp confirmation to tutors.
 *
 * However the agreement went out (an Odoo Sign template sent from Odoo, or the
 * "Send agreement" button in the admin panel), the signing ends up in Odoo
 * Sign. utils/agreementSync.js reads Odoo Sign every AGREEMENT_SYNC_INTERVAL_MIN
 * minutes; after each run it calls sendSignedConfirmations() with the tutors
 * and partial tutors it looked at, and this module sends the approved Odoo
 * WhatsApp template AGREEMENT_SIGNED_TEMPLATE (default
 * "tutor_agreement_signed") to everyone who:
 *
 *   - has a signed agreement (odooAgreement.status === "signed"),
 *   - signed within the last CONFIRM_MAX_AGE_HOURS (default 72) — so tutors
 *     who signed long ago do not all get a message the first time this runs,
 *   - has not been sent a confirmation for this sign request yet
 *     (agreementConfirmation.signRequestId), and
 *   - has not failed CONFIRM_MAX_ATTEMPTS (default 3) times for it.
 *
 * Each attempt is written to the person's agreementConfirmation field (top
 * level, so the sync rewriting odooAgreement never wipes it).
 *
 * Template: created in Odoo by scripts/createAgreementConfirmationTemplate.js.
 * Set AGREEMENT_CONFIRMATION_ENABLED=false to turn the automatic sends off.
 */

export const AGREEMENT_SIGNED_TEMPLATE = process.env.WHATSAPP_AGREEMENT_SIGNED_TEMPLATE || "tutor_agreement_signed";
export const CONFIRM_MAX_AGE_HOURS = Number(process.env.AGREEMENT_CONFIRM_MAX_AGE_HOURS || 72);
export const CONFIRM_MAX_ATTEMPTS = Number(process.env.AGREEMENT_CONFIRM_MAX_ATTEMPTS || 3);
export const CONFIRMATION_ENABLED = process.env.AGREEMENT_CONFIRMATION_ENABLED !== "false";

/** Tutor Portal login; the tutor ID (or number) is added to the end and fills the box. */
export const PORTAL_LOGIN_URL = process.env.TUTOR_PORTAL_LOGIN_URL || "https://saraswatitutorial.com/teacher/login?id=";

const last10 = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };

export function signedOn(date) {
  return new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

export function portalLinkFor(person) {
  return PORTAL_LOGIN_URL + encodeURIComponent(person.tutorCode || last10(person.phone || person.whatsapp));
}

/** Plain-text version (used only in the logs / dry runs; sends always use the template). */
export function confirmationMessage(name, signedAt, link) {
  return `Hello *${name}*,\n\n` +
    `Thank you! Your *Tutor Engagement Agreement* with Saraswati Tutorials has been *signed successfully* on ${signedOn(signedAt)}. ✅\n\n` +
    `You are now eligible to receive:\n• Parent contact details\n• Exact assignment location\n• Demo/class timing updates\n\n` +
    `Our team will contact you with the next steps. Tutor Portal: ${link}`;
}

/** Why this person should not get a confirmation now ("" = send). */
export function skipReason(person, now = Date.now()) {
  const a = person.odooAgreement || {};
  if (a.status !== "signed") return "not signed";
  if (!a.signedAt) return "no signing date";
  if (now - new Date(a.signedAt).getTime() > CONFIRM_MAX_AGE_HOURS * 3600 * 1000) return "signed too long ago";
  const c = person.agreementConfirmation || {};
  const sameRequest = (c.signRequestId ?? null) === (a.signRequestId ?? null);
  if (sameRequest && c.sentAt) return "already confirmed";
  if (sameRequest && (c.attempts || 0) >= CONFIRM_MAX_ATTEMPTS) return "too many failed attempts";
  if (!(person.whatsapp || person.phone)) return "no WhatsApp number";
  return "";
}

/**
 * Sends the confirmation to every eligible person.
 * @param {Array<{person:object, source:"tutor"|"partial"}>} people  with their *new* odooAgreement
 * @param {object} [deps]  { isApproved(name), send(opts), save(source, id, fields), log }
 * @returns {Promise<{eligible:number, sent:number, failed:number, skipped?:string}>}
 */
export async function sendSignedConfirmations(people, deps, { now = Date.now(), force = false } = {}) {
  if (!CONFIRMATION_ENABLED && !force) return { eligible: 0, sent: 0, failed: 0, skipped: "disabled" };
  const due = people.filter(({ person }) => !skipReason(person, now) || (force && person.odooAgreement?.status === "signed"));
  if (!due.length) return { eligible: 0, sent: 0, failed: 0 };

  const d = deps || (await defaultDeps());
  if (!(await d.isApproved(AGREEMENT_SIGNED_TEMPLATE))) {
    d.log.warn(`[AgreementConfirm] ${due.length} tutor(s) signed, but template "${AGREEMENT_SIGNED_TEMPLATE}" is not approved in Odoo yet — nothing sent.`);
    return { eligible: due.length, sent: 0, failed: 0, skipped: "template not approved" };
  }

  let sent = 0, failed = 0;
  for (const { person: p, source } of due) {
    const a = p.odooAgreement;
    const name = p.name || "Tutor";
    const link = portalLinkFor(p);
    let result;
    try {
      result = await d.send({
        // WhatsApp number first. A short-form entry holds one number, so the WhatsApp number
        // of the same person's full registration is used when there is one (utils/tutorNumbers.js).
        phoneNumber: d.numberFor ? await d.numberFor(p, source) : p.whatsapp || p.phone,
        messageBody: confirmationMessage(name, a.signedAt, link),
        templateName: AGREEMENT_SIGNED_TEMPLATE,
        templateLang: "en",
        // {{1}} tutor name, {{2}} when it was signed
        templateVars: { "{{1}}": name, "{{2}}": signedOn(a.signedAt) },
        forceTemplate: true,
      });
    } catch (err) {
      result = { success: false, failureReason: err.message };
    }
    const prev = p.agreementConfirmation || {};
    const attempts = ((prev.signRequestId ?? null) === (a.signRequestId ?? null) ? prev.attempts || 0 : 0) + 1;
    await d.save(source, p._id, {
      signRequestId: a.signRequestId ?? null,
      sentAt: result.success ? new Date(now) : null,
      attempts,
      lastAttemptAt: new Date(now),
      lastError: result.success ? "" : result.failureReason || "send failed",
      whatsappMessageId: result.messageId || "",
    });
    if (result.success) sent++; else failed++;
    d.log.log(`[AgreementConfirm] ${result.success ? "Sent" : "FAILED"} to ${name} (${source}${p.tutorCode ? " " + p.tutorCode : ""})${result.success ? "" : ": " + result.failureReason}`);
  }
  return { eligible: due.length, sent, failed };
}

async function defaultDeps() {
  const [{ default: Tutor }, { default: PartialTutor }, { sendWhatsAppToTutor, validateTemplate, getOdooUid }, { whatsappNumberOf, whatsappNumberForPartial }] = await Promise.all([
    import("../models/Tutor.js"), import("../models/PartialTutor.js"), import("./whatsappService.js"), import("./tutorNumbers.js"),
  ]);
  return {
    numberFor: (p, source) => (source === "partial" ? whatsappNumberForPartial(p) : whatsappNumberOf(p)),
    isApproved: async (name) => validateTemplate(await getOdooUid(), name),
    send: (opts) => sendWhatsAppToTutor(opts),
    save: (source, id, fields) => (source === "partial" ? PartialTutor : Tutor)
      .updateOne({ _id: id }, { $set: { agreementConfirmation: fields } }, { timestamps: false }),
    log: console,
  };
}
