/**
 * draftAlertScheduler.js — tells the admin on WhatsApp when a parent reached
 * step 3 (the last step) of the enquiry form and left without submitting.
 *
 * The form auto-saves to ParentEnquiryDraft while the parent types, and the
 * draft is deleted when they submit. Every DRAFT_ALERT_CHECK_MIN minutes
 * (default 10) this looks for drafts that:
 *   - reached step 3 (stepReached >= DRAFT_ALERT_MIN_STEP, default 3),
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
 * DRAFT_ALERT_ENABLED=false turns it off.
 */

const CHECK_MIN = Number(process.env.DRAFT_ALERT_CHECK_MIN || 10);
const IDLE_MIN = Number(process.env.DRAFT_ALERT_IDLE_MIN || 30);
const MAX_AGE_HOURS = Number(process.env.DRAFT_ALERT_MAX_AGE_HOURS || 48);
const MIN_STEP = Number(process.env.DRAFT_ALERT_MIN_STEP || 3);
const ENABLED = process.env.DRAFT_ALERT_ENABLED !== "false";
const MAX_PER_RUN = 20;
// Drafts last touched before this are old and never alerted
export const ALERT_SINCE = new Date(process.env.DRAFT_ALERT_SINCE || "2026-12-02T17:30:00Z");

const last10 = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };

/** One pass. `deps` are the outside world; see defaultDeps. */
export async function alertAbandonedDrafts(deps, now = Date.now()) {
  const d = deps || (await defaultDeps());
  const drafts = await d.findDrafts({
    minStep: MIN_STEP,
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
      result = await d.notify(draft);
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
  const [{ default: ParentEnquiryDraft }, { default: ParentEnquiry }, { notifyAdminOfAbandonedDraft }] = await Promise.all([
    import("../models/ParentEnquiryDraft.js"), import("../models/ParentEnquiry.js"), import("./adminAlerts.js"),
  ]);
  return {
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
    notify: (draft) => notifyAdminOfAbandonedDraft(draft),
    log: console,
  };
}

let running = false;
export function startDraftAlertScheduler() {
  if (!ENABLED) {
    console.log("[DraftAlert] Off (DRAFT_ALERT_ENABLED=false).");
    return;
  }
  console.log(`[DraftAlert] Admin is WhatsApped about parents who leave the form on step ${MIN_STEP}+ (idle ${IDLE_MIN} min), checked every ${CHECK_MIN} min`);
  const run = async () => {
    if (running) return;
    running = true;
    try { await alertAbandonedDrafts(); } catch (err) { console.error("[DraftAlert] Failed:", err.message); } finally { running = false; }
  };
  setTimeout(run, 90_000);
  setInterval(run, CHECK_MIN * 60 * 1000);
}
