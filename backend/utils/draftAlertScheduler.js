/**
 * draftAlertScheduler.js — tells the admin on WhatsApp when a parent started
 * the enquiry form and left without submitting, and on which step (1, 2 or 3).
 *
 * The form auto-saves to ParentEnquiryDraft while the parent types, and the
 * draft is deleted when they submit. Every DRAFT_ALERT_CHECK_MIN minutes
 * (default 10) this looks for drafts that:
 *   - reached at least DRAFT_ALERT_MIN_STEP (default 1, i.e. any step; a draft
 *     only exists once the parent has typed a full phone number on step 1),
 *   - have not been touched for DRAFT_ALERT_IDLE_MIN minutes (default 30),
 *     so a parent still filling it in is not reported,
 *   - were last touched within DRAFT_ALERT_MAX_AGE_HOURS (default 48), so
 *     old drafts are not all sent the first time this runs, and
 *   - have not been alerted yet (draftAlertSentAt), and
 *   - were active after DRAFT_ALERT_SINCE (default 2 Dec 2026, 11 pm IST, when
 *     this alert was switched on), so drafts left before then are never sent.
 * A phone that already has a submitted enquiry from the last few days is
 * skipped. Each draft is alerted at most once.
 *
 * The template is admin_parent_draft_alert_v2 (says the step). Until Meta has
 * approved it, the older admin_parent_draft_alert is used, for step-3 drafts only
 * (its wording says step 3); step 1–2 drafts then wait for v2.
 *
 * DRAFT_ALERT_ENABLED=false turns it off.
 */

const CHECK_MIN = Number(process.env.DRAFT_ALERT_CHECK_MIN || 10);
const IDLE_MIN = Number(process.env.DRAFT_ALERT_IDLE_MIN || 30);
const MAX_AGE_HOURS = Number(process.env.DRAFT_ALERT_MAX_AGE_HOURS || 48);
const MIN_STEP = Number(process.env.DRAFT_ALERT_MIN_STEP || 1);
const ENABLED = process.env.DRAFT_ALERT_ENABLED !== "false";
const MAX_PER_RUN = 20;
// Drafts last touched before this are old and never alerted
export const ALERT_SINCE = new Date(process.env.DRAFT_ALERT_SINCE || "2026-12-02T17:30:00Z");

const last10 = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };

/** One pass. `deps` are the outside world; see defaultDeps. */
export async function alertAbandonedDrafts(deps, now = Date.now()) {
  const d = deps || (await defaultDeps());
  const template = await d.chooseTemplate();
  if (!template) {
    d.log.warn("[DraftAlert] No approved incomplete-form template in Odoo; nothing sent.");
    return { found: 0, sent: 0, skipped: 0, failed: 0 };
  }
  const drafts = await d.findDrafts({
    minStep: Math.max(MIN_STEP, template.minStep),
    idleBefore: new Date(now - IDLE_MIN * 60 * 1000),
    activeAfter: new Date(Math.max(now - MAX_AGE_HOURS * 3600 * 1000, ALERT_SINCE.getTime())),
    limit: MAX_PER_RUN,
  });
  let sent = 0, skipped = 0, failed = 0;
  for (const draft of drafts) {
    const phone = last10(draft.formData?.phone || draft.emailOrPhone);
    if (phone && (await d.hasRecentEnquiry(phone, new Date(now - MAX_AGE_HOURS * 3600 * 1000)))) {
      await d.mark(draft._id, { draftAlertSentAt: new Date(now), draftAlertError: "skipped: enquiry already submitted" });
      skipped++;
      continue;
    }
    let result;
    try {
      result = await d.notify(draft, template.name);
    } catch (err) {
      result = { success: false, failureReason: err.message };
    }
    if (result.success) {
      await d.mark(draft._id, { draftAlertSentAt: new Date(now), draftAlertError: "" });
      sent++;
    } else {
      // Not marked, so it is tried again next pass (until it is older than MAX_AGE_HOURS)
      await d.mark(draft._id, { draftAlertError: result.failureReason || "send failed" });
      failed++;
    }
  }
  if (drafts.length) d.log.log(`[DraftAlert] ${sent} sent, ${skipped} already submitted, ${failed} failed.`);
  return { found: drafts.length, sent, skipped, failed };
}

async function defaultDeps() {
  const [
    { default: ParentEnquiryDraft }, { default: ParentEnquiry },
    { notifyAdminOfAbandonedDraft, DRAFT_TEMPLATE_V1, DRAFT_TEMPLATE_V2 }, { validateTemplate, getOdooUid },
  ] = await Promise.all([
    import("../models/ParentEnquiryDraft.js"), import("../models/ParentEnquiry.js"), import("./adminAlerts.js"),
    import("./whatsappService.js"),
  ]);
  return {
    async chooseTemplate() {
      const uid = await getOdooUid();
      if (await validateTemplate(uid, DRAFT_TEMPLATE_V2)) return { name: DRAFT_TEMPLATE_V2, minStep: 1 };
      if (await validateTemplate(uid, DRAFT_TEMPLATE_V1)) return { name: DRAFT_TEMPLATE_V1, minStep: 3 };
      return null;
    },
    findDrafts: ({ minStep, idleBefore, activeAfter, limit }) => ParentEnquiryDraft.find({
      stepReached: { $gte: minStep },
      updatedAt: { $lte: idleBefore, $gte: activeAfter },
      $or: [{ draftAlertSentAt: null }, { draftAlertSentAt: { $exists: false } }],
    }).sort({ updatedAt: 1 }).limit(limit).lean(),
    hasRecentEnquiry: async (phone, since) => !!(await ParentEnquiry.exists({
      phone: { $regex: `${phone}$` }, createdAt: { $gte: since },
    })),
    // Not a form change, so updatedAt (when the parent was last active) is left alone
    mark: (id, fields) => ParentEnquiryDraft.updateOne({ _id: id }, { $set: fields }, { timestamps: false }),
    notify: (draft, templateName) => notifyAdminOfAbandonedDraft(draft, undefined, templateName),
    log: console,
  };
}

let running = false;
export function startDraftAlertScheduler() {
  if (!ENABLED) {
    console.log("[DraftAlert] Off (DRAFT_ALERT_ENABLED=false).");
    return;
  }
  console.log(`[DraftAlert] Admin is WhatsApped about parents who leave the enquiry form (any step from ${MIN_STEP}, idle ${IDLE_MIN} min), checked every ${CHECK_MIN} min`);
  const run = async () => {
    if (running) return;
    running = true;
    try { await alertAbandonedDrafts(); } catch (err) { console.error("[DraftAlert] Failed:", err.message); } finally { running = false; }
  };
  setTimeout(run, 90_000);
  setInterval(run, CHECK_MIN * 60 * 1000);
}
