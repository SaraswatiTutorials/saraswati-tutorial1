/**
 * Panel 2's verification messages, in two steps:
 *   step 4 "Full verification" (kind "profile"): partial tutors among the top 3
 *          get the login link BEFORE the parent is sent their profile cards
 *          (step 5 waits for it, see fullVerificationStatus);
 *   step 7 "Agreement" (kind "agreement"): after the parent's pick is confirmed.
 *
 * For a group of tutors on an enquiry — the top 3 offered to the parent, or
 * everyone invited (up to 10) — each tutor is checked for two things:
 *
 *   1. Full verification. A partial tutor (short sign-up form, never completed
 *      the full registration) gets the PROFILE template: a button that opens
 *      the Tutor Portal login with their tutor ID filled in. They sign in with
 *      their mobile number and fill in "Full verification".
 *   2. Signed agreement. Anyone without a signed agreement in Odoo Sign gets
 *      the AGREEMENT template: a button that opens the agreement to sign.
 *
 * Missing both: both messages, login link first. Missing one: that one.
 * Neither: nothing. The agreement is checked live in Odoo Sign when the step
 * runs, so a tutor who signed a minute ago is not asked again.
 *
 * The same message is not sent to the same tutor twice within RECENT_HOURS
 * (any enquiry), unless `resend` is set. Every send is recorded in
 * VerificationSend, which the board shows per tutor.
 *
 * One tutor: pass `tutorId` (a tutor or partial tutor id, or a tutor ID like
 * TUT0218) to send only to them — the "Send again" buttons. That always
 * resends, and `kind` ("agreement" or "profile") limits it to one message.
 * No enquiry is needed then. The automatic run (autoSteps.js) adds `once`,
 * which keeps the RECENT_HOURS rule for that one tutor.
 */

import { agreementsByTutor } from "./agreementSync.js";

export const PROFILE_TEMPLATE = process.env.WHATSAPP_PROFILE_LINK_TEMPLATE || "tutor_full_verification";
export const AGREEMENT_TEMPLATE = process.env.WHATSAPP_AGREEMENT_LINK_TEMPLATE || "tutor_agreement4";

/** The shared Odoo Sign link for the Tutor Engagement agreement (sign request 418, with the Aadhaar photo).
 * tutor_agreement4's button is Static and holds this same link in Odoo: change both together. */
export const AGREEMENT_LINK = process.env.TUTOR_AGREEMENT_SIGN_LINK ||
  "https://odoo.saraswatitutorial.com/sign/document/mail/418/e535eff6-76d2-47c3-af1f-2a9e1413cf43";

/**
 * The agreement message that goes by itself after full verification
 * (agreementAfterFullForm.js). In Odoo it applies to Signature Request, so it is
 * sent from the shared agreement's own request: on any other one, a button filled
 * by Odoo would open somebody else's document.
 */
export const FULL_FORM_AGREEMENT_TEMPLATE = process.env.WHATSAPP_FULL_FORM_AGREEMENT_TEMPLATE || "tutor_agreement4";
export const AGREEMENT_REQUEST_ID = Number(/\/mail\/(\d+)\//.exec(AGREEMENT_LINK)?.[1]) || null;

/** Tutor Portal login; the tutor ID (or number) is added to the end and fills the box. */
export const PORTAL_LOGIN_URL = process.env.TUTOR_PORTAL_LOGIN_URL || "https://saraswatitutorial.com/teacher/login?id=";

export const RECENT_HOURS = Number(process.env.VERIFICATION_RESEND_HOURS || 24);
export const GROUPS = { top3: "Top 3 tutors", invited: "Invited tutors", single: "One tutor" };
export const KINDS = ["profile", "agreement"];

const last10 = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };

export function loginLinkFor(person) {
  return PORTAL_LOGIN_URL + encodeURIComponent(person.tutorCode || last10(person.phone));
}

// Sent as plain text instead of the template when the tutor wrote to us in
// the last 24 hours (WhatsApp's rule), so the link is in the text itself.
export function profileMessage(name, link) {
  return `Hello *${name}*,\n\n` +
    `*Your profile has been shortlisted for a Saraswati Tutorials tuition requirement.*\n\n` +
    `To move ahead, please complete your *Full Verification* on the Tutor Portal:\n` +
    `1. Open ${link}\n2. Sign in with your *registered mobile number*\n` +
    `3. Open *Full verification* and fill in all your details and documents\n\n` +
    `_Only fully verified tutors receive parent contact details and demo confirmations._`;
}

export function agreementMessage(name, link) {
  return `Hello *${name}*,\n\n` +
    `*Your tutor profile has been matched with a Saraswati Tutorials tuition requirement.*\n\n` +
    `A *one-time Tutor Engagement Agreement* must be signed before we can share the assignment with you.\n\n` +
    `Sign it here: ${link}\n\n` +
    `_Please use the same name and mobile number you registered with._`;
}

const when = (d) => new Date(d).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
});

/**
 * Works out, sends (unless dryRun) and records the messages for one group.
 * `deps` are the outside world; see defaultDeps for the real ones.
 */
export async function sendVerificationLinks(lead, { group = "top3", dryRun = true, resend = false, tutorId = "", kind = "", forceAll = false, once = false, agreementTemplate = AGREEMENT_TEMPLATE } = {}, deps) {
  const stage = "verify";
  const requirementId = lead?.requirementId || "";
  const blocked = (reason) => ({ stage, ok: false, blocked: true, reason, dryRun });
  if (tutorId) { group = "single"; resend = !once; }
  if (!GROUPS[group]) return blocked(`Unknown group "${group}".`);
  if (kind && !KINDS.includes(kind)) return blocked(`Unknown message "${kind}".`);
  if (!requirementId && group !== "single") return blocked("This enquiry has no requirement ID.");

  const d = deps || (await defaultDeps());

  const members = group === "single"
    ? [{ tutorId: String(tutorId), tutorCode: String(tutorId), name: String(tutorId) }]
    : await d.groupMembers(lead, group);
  if (!members.length) {
    return blocked(group === "top3"
      ? "No tutor has said yes yet, so there is no top 3 to check."
      : "No tutor has been invited for this enquiry yet.");
  }

  // The same person can be reached two ways (partial form and the record they became)
  const people = [];
  const missing = [];
  for (const m of members) {
    const p = await d.resolvePerson(m);
    if (!p) { missing.push(m.name || m.tutorCode || "(unknown)"); continue; }
    if (!people.some((x) => x.id === p.id)) people.push(p);
  }
  if (!people.length) return blocked("None of these tutors could be found in the database.");

  // Only the agreement needs Odoo Sign: the full-verification step works without it
  let signed = new Map();
  if (kind !== "profile") {
    let signers;
    try {
      signers = await d.readSigners();
    } catch (err) {
      return blocked(`Could not check Odoo Sign, so nothing was sent: ${err.message}`);
    }
    signed = agreementsByTutor({
      ...signers,
      tutors: people.map((p) => ({ _id: p.id, phone: p.phone, whatsapp: p.whatsapp, email: p.email, odooAgreement: p.odooAgreement })),
    });
  }

  const approved = {
    profile: await d.isApproved(PROFILE_TEMPLATE),
    agreement: await d.isApproved(agreementTemplate),
  };
  const recent = await d.recentSends(people.map((p) => p.id), requirementId, RECENT_HOURS);

  const plan = people.map((p) => {
    const agreement = signed.get(p.id) || { status: "none" };
    const decide = (k, needed, doneReason) => {
      if (!needed) return { needed: false, willSend: false, reason: doneReason };
      if (kind && kind !== k) return { needed: true, willSend: false, reason: "Not asked for this time" };
      if (!p.phone) return { needed: true, willSend: false, reason: "No WhatsApp number" };
      if (!approved[k]) {
        return { needed: true, willSend: false,
          reason: `Template ${k === "profile" ? PROFILE_TEMPLATE : agreementTemplate} is not approved in Odoo yet` };
      }
      const prev = !resend && recent.find((r) => r.personId === p.id && r.kind === k);
      if (prev) return { needed: true, willSend: false, reason: `Already sent ${when(prev.at)}` };
      return { needed: true, willSend: true, reason: "" };
    };
    // forceAll (the demo page): both messages go whatever the tutor has done
    const profile = decide("profile", forceAll || !p.fullyVerified, "Fully verified");
    const agree = decide("agreement", forceAll || agreement.status !== "signed",
      `Signed${agreement.signedAt ? " " + when(agreement.signedAt) : ""}`);
    const gets = [profile.willSend && "login link", agree.willSend && "agreement"].filter(Boolean);
    return {
      person: p,
      row: {
        name: p.name,
        tutorCode: p.tutorCode,
        source: p.source,
        fullyVerified: p.fullyVerified,
        agreementStatus: agreement.status,
        agreementSignedAt: agreement.signedAt || null,
        profile, agreement: agree,
        gets: gets.length ? gets.join(" + ") : "nothing",
      },
    };
  });

  const summary = {
    stage, ok: true, dryRun, requirementId, group, groupLabel: GROUPS[group], kind: kind || "",
    templates: {
      profile: { name: PROFILE_TEMPLATE, approved: approved.profile },
      agreement: { name: agreementTemplate, approved: approved.agreement },
    },
    agreementLink: AGREEMENT_LINK,
    notFound: missing,
    profileCount: plan.filter((x) => x.row.profile.willSend).length,
    agreementCount: plan.filter((x) => x.row.agreement.willSend).length,
  };
  summary.willSend = summary.profileCount + summary.agreementCount;

  if (dryRun) {
    return { ...summary, sent: 0, tutors: plan.map((x) => x.row), note: "Dry run — nothing was sent or saved." };
  }

  const tutors = [];
  for (const { person: p, row } of plan) {
    const out = { ...row };
    for (const kind of ["profile", "agreement"]) {
      if (!row[kind].willSend) continue;
      const link = kind === "profile" ? loginLinkFor(p) : AGREEMENT_LINK;
      const templateName = kind === "profile" ? PROFILE_TEMPLATE : agreementTemplate;
      const fromRequest = kind === "agreement" && templateName === FULL_FORM_AGREEMENT_TEMPLATE;
      const result = await d.send({
        phoneNumber: p.phone,
        messageBody: kind === "profile" ? profileMessage(p.name, link) : agreementMessage(p.name, link),
        templateName,
        templateLang: "en",
        // "{{1}}" by name: the send is refused if Odoo would fill it with something else
        templateVars: { [fromRequest ? "{{1}}" : "tutor_name"]: p.name || "Tutor", button_dynamic_url_1: link },
        ...(fromRequest && { resId: AGREEMENT_REQUEST_ID }),
        // Always the approved template with its button, never the plain-text
        // version (which WhatsApp allows within 24 hours of the tutor writing).
        forceTemplate: true,
      });
      await d.record({
        requirementId, leadId: lead?._id || null, group,
        personId: p.id, tutorSource: p.source, tutorName: p.name, tutorCode: p.tutorCode, phone: p.phone,
        kind, templateName, link,
        status: result.success ? "Sent" : "Failed",
        failureReason: result.failureReason || "",
        whatsappMessageId: result.messageId || "",
        usedTemplate: result.usedTemplate === true,
      });
      out[kind] = { ...row[kind], sent: result.success === true, failureReason: result.failureReason || "" };
    }
    tutors.push(out);
  }
  const sends = tutors.flatMap((t) => [t.profile, t.agreement]).filter((k) => k.willSend);
  return { ...summary, sent: sends.filter((k) => k.sent).length, failed: sends.filter((k) => !k.sent).length, tutors };
}

/**
 * Step 4 comes before step 5: a partial tutor about to be offered to the
 * parent is sent the full-verification message before the parent gets their
 * profile card. For each partial tutor in `offered`, whether it has gone out:
 *
 *   offered  tutors about to be (or already) offered: { name, tutorCode, tutorId, isPartial }
 *   lookup   (tutor) => their partial form record { _id, registeredTutorId }, or null
 *   sends    full-verification messages: { personId, tutorCode, requirementId, kind, status, createdAt }
 *
 * It counts as sent when it went out ("Sent") for this enquiry, or for any
 * enquiry in the last RECENT_HOURS — the rule step 4 uses to not send it
 * twice, so pressing step 4 always clears what this waits for. A partial tutor
 * who has since registered in full needs nothing, and one whose record is gone
 * cannot be sent anything, so neither is waited for.
 */
export function fullVerificationStatus(offered, { requirementId = "", sends = [], lookup = () => null, now = new Date(), hours = RECENT_HOURS } = {}) {
  const since = now.getTime() - hours * 3600 * 1000;
  return (offered || []).filter((t) => t && t.isPartial === true).map((t) => {
    const record = lookup(t) || null;
    const ids = new Set([t.tutorId, record?._id, record?.registeredTutorId].filter(Boolean).map(String));
    const sentAt = sends
      .filter((s) => s.status === "Sent" && (s.kind || "profile") === "profile")
      .filter((s) => ids.has(String(s.personId)) || (t.tutorCode && s.tutorCode === t.tutorCode))
      .filter((s) => (requirementId && s.requirementId === requirementId) || new Date(s.createdAt).getTime() >= since)
      .map((s) => new Date(s.createdAt))
      .sort((a, b) => b - a)[0] || null;
    const registered = Boolean(record?.registeredTutorId);
    return {
      name: t.name || t.tutorCode || "",
      tutorCode: t.tutorCode || "",
      found: Boolean(record),
      registered,
      sentAt,
      waiting: Boolean(record) && !registered && !sentAt,
    };
  });
}

/** Real MongoDB and Odoo, loaded only when the step runs. */
async function defaultDeps() {
  const [
    { default: mongoose }, { default: Tutor }, { default: PartialTutor }, { default: BroadcastLog },
    { default: VerificationSend }, { rankInterested }, { makeOdooReader, readOdooSigners, loadAgreementLinks },
    { sendWhatsAppToTutor, validateTemplate, getOdooUid }, { whatsappNumberForPartial },
  ] = await Promise.all([
    import("mongoose"), import("../models/Tutor.js"), import("../models/PartialTutor.js"), import("../models/BroadcastLog.js"),
    import("../models/VerificationSend.js"), import("./topThreeScheduler.js"), import("./agreementSync.js"),
    import("./whatsappService.js"), import("./tutorNumbers.js"),
  ]);
  const db = () => mongoose.connection.db;
  const asPerson = (t, partial) => (t
    ? { id: String(t._id), source: "tutor", name: t.name || partial?.name || "", phone: t.whatsapp || t.phone || partial?.whatsapp || "",
        whatsapp: t.whatsapp || "", email: t.email || "", tutorCode: t.tutorCode || partial?.tutorCode || "", fullyVerified: true, odooAgreement: t.odooAgreement }
    : { id: String(partial._id), source: "partial", name: partial.name || "", phone: partial.whatsapp || "",
        whatsapp: partial.whatsapp || "", email: "", tutorCode: partial.tutorCode || "", fullyVerified: false, odooAgreement: partial.odooAgreement });

  return {
    async groupMembers(lead, group) {
      const requirementId = lead.requirementId;
      if (group === "invited") {
        const logs = await BroadcastLog.find(
          { requirementId, broadcastType: "requirement", status: { $ne: "Failed" } },
          { tutorId: 1, tutorCode: 1, tutorName: 1, tutorSource: 1 },
        ).sort({ createdAt: 1 }).lean();
        const seen = new Set();
        return logs.filter((l) => { const k = String(l.tutorId || l.tutorCode); if (seen.has(k)) return false; seen.add(k); return true; })
          .map((l) => ({ tutorId: l.tutorId ? String(l.tutorId) : "", tutorCode: l.tutorCode || "", name: l.tutorName || "" }));
      }
      // Top 3: the three offered to the parent; before that, the best three who said yes
      const sentTop3 = await db().collection("tutor_top3").find({ requirementId, sent: true }).sort({ preparedAt: -1 }).limit(1).next();
      if (sentTop3?.tutors?.length) {
        return sentTop3.tutors.map((t) => ({ tutorId: t.tutorId ? String(t.tutorId) : "", tutorCode: t.tutorCode || "", name: t.name || "" }));
      }
      const shortlist = await db().collection("tutor_shortlists")
        .find({ requirementId, "tutors.0": { $exists: true } }).sort({ matchedAt: -1 }).limit(1).next();
      const logs = await db().collection("broadcastlogs").find({ requirementId, broadcastType: "requirement" }).toArray();
      return rankInterested(shortlist?.tutors || [], logs).slice(0, 3)
        .map((t) => ({ tutorId: t.tutorId ? String(t.tutorId) : "", tutorCode: t.tutorCode || "", name: t.name || "" }));
    },

    async resolvePerson({ tutorId, tutorCode }) {
      const valid = tutorId && mongoose.isValidObjectId(tutorId);
      // An invite log can point at either list (a partial tutor who registered
      // is logged under the tutor record they became), so both are tried.
      let t = valid ? await Tutor.findById(tutorId).lean() : null;
      let p = !t && valid ? await PartialTutor.findById(tutorId).lean() : null;
      if (!t && !p && tutorCode) {
        t = (await Tutor.findOne({ tutorCode, status: "approved" }).lean()) || (await Tutor.findOne({ tutorCode }).lean());
        if (!t) p = await PartialTutor.findOne({ tutorCode }).lean();
      }
      if (p?.registeredTutorId) t = (await Tutor.findById(p.registeredTutorId).lean()) || null;
      if (t) return asPerson(t, p);
      if (!p) return null;
      // Known only from the short form, which holds one number: if they also
      // registered in full with a separate WhatsApp number, that one is used.
      const person = asPerson(null, p);
      const number = await whatsappNumberForPartial(p);
      return { ...person, phone: number, whatsapp: number };
    },

    readSigners: async () => ({ ...(await readOdooSigners(await makeOdooReader())), links: await loadAgreementLinks() }),

    async isApproved(name) {
      const uid = await getOdooUid();
      return validateTemplate(uid, name);
    },

    async recentSends(personIds, requirementId, hours) {
      const since = new Date(Date.now() - hours * 3600 * 1000);
      const rows = await VerificationSend.find({
        personId: { $in: personIds }, status: "Sent",
        $or: [{ requirementId }, { createdAt: { $gte: since } }],
      }, { personId: 1, kind: 1, createdAt: 1 }).sort({ createdAt: -1 }).lean();
      return rows.map((r) => ({ personId: String(r.personId), kind: r.kind, at: r.createdAt }));
    },

    send: (opts) => sendWhatsAppToTutor(opts),
    record: (row) => VerificationSend.create(row),
  };
}
