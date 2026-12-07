/**
 * The re-confirmation goes to every NEW enquiry by itself.
 *
 * The owner's rule (30 Nov 2026): only three things are automatic —
 *   1. the re-confirmation to a new enquiry (this file),
 *   2. shortlisting the top 20 and
 *   3. inviting the top 10, both after the parent taps "Yes,Correct"
 *      (autoPipeline.js).
 * Everything else is sent from Panel 2 by a person.
 *
 * As soon as a new enquiry has synced to Odoo, sendNowForNewEnquiry sends it
 * (parentEnquiryRoutes.js calls it), so the parent has it within seconds of
 * the form. Every few minutes a sweep also looks for enquiries that are new
 * and ready — the safety net for any the instant send missed — and sends each one the Re-Confirmation template (re_confirmation_v2) through
 * the same function as Panel 2's step 1 button (reconfirmRequirement), so the
 * message, the record and the once-per-enquiry rule are identical.
 *
 * An enquiry is sent to when all of these hold:
 *  • it was created after AUTO_RECONFIRM_SINCE (default 30 Nov 2026) and in
 *    the last LOOKBACK_HOURS — older enquiries are never messaged out of the
 *    blue;
 *  • it has a phone number and has synced to Odoo (the template reads most of
 *    its details from the Odoo lead; without it the parent would be shown
 *    another lead's details);
 *  • it is not a demo record, has no tutor confirmed, and no tutor has been
 *    invited for it yet (a person got further already);
 *  • no re-confirmation has gone to it yet (reconfirmRequirement refuses a
 *    second one anyway), and fewer than MAX_ATTEMPTS failed tries, the last
 *    at least RETRY_MINUTES ago.
 * Only when Panel 2 sending is on (PANEL_SENDING_ENABLED=true).
 * AUTO_RECONFIRM=off switches it off. Never in local safe mode (server.js
 * starts no background jobs there).
 */

export const AUTO_RECONFIRM_SOURCE = "automatic: new enquiry";
const DEFAULT_SINCE = "2026-11-30T00:00:00Z";
const LOOKBACK_HOURS = Number(process.env.AUTO_RECONFIRM_LOOKBACK_HOURS || 48);
const MAX_ATTEMPTS = 3;
const RETRY_MINUTES = 30;
const SWEEP_MINUTES = Number(process.env.AUTO_RECONFIRM_MINUTES || 5);

export function autoReconfirmEnabled(env = process.env) {
  return String(env.AUTO_RECONFIRM || "on").toLowerCase() !== "off";
}

/** Oldest creation time an enquiry may have and still get it automatically. */
export function earliestCreated(now = new Date(), env = process.env) {
  const since = new Date(env.AUTO_RECONFIRM_SINCE || DEFAULT_SINCE);
  const lookback = new Date(now.getTime() - LOOKBACK_HOURS * 3600000);
  return Number.isNaN(since.getTime()) || since < lookback ? lookback : since;
}

/** Why this enquiry should not get it now, or "" when it should. */
export function skipReason(lead, attempts = [], invited = false, now = new Date()) {
  if (!lead?.phone) return "no phone number";
  if (!lead?.requirementId) return "no requirement ID";
  if (!lead?.odooLeadId) return "not synced to Odoo yet";
  if (lead?.isDemoRecord) return "demo record";
  if (lead?.assignedTutor) return "a tutor is already confirmed";
  if (invited) return "tutors were already invited";
  if (attempts.some((a) => a.sent === true)) return "already re-confirmed";
  const failed = attempts.filter((a) => a.sent !== true);
  if (failed.length >= MAX_ATTEMPTS) return `failed ${failed.length} times; send it from Panel 2`;
  const lastFail = failed.map((a) => new Date(a.sentAt || 0).getTime()).sort((a, b) => b - a)[0];
  if (lastFail && now.getTime() - lastFail < RETRY_MINUTES * 60000) return "failed recently; will try again";
  return "";
}

/**
 * Enquiries being sent to right now. reconfirmRequirement checks for an
 * earlier send and records its own only after WhatsApp answers, so the
 * instant send (sendNowForNewEnquiry) and a sweep reaching the same enquiry
 * at the same moment could both pass that check. Both go through sendOne,
 * which lets only one of them in.
 */
const inFlight = new Set();

/** Checks one enquiry and sends if it is due: "sent", "failed" or the skip reason. */
async function sendOne(lead, d, now) {
  const id = lead.requirementId;
  if (id && inFlight.has(id)) return "already being sent";
  if (id) inFlight.add(id);
  try {
    const [attempts, invited] = await Promise.all([d.attempts(id), d.invited(id)]);
    const why = skipReason(lead, attempts, invited, now);
    if (why) return why;
    const r = await d.reconfirm(lead);
    if (r.sent) {
      console.log(`[AutoReconfirm] ${id}: re-confirmation sent to the parent.`);
      return "sent";
    }
    console.warn(`[AutoReconfirm] ${id}: not sent — ${r.reason || r.failureReason || "unknown reason"}`);
    return "failed";
  } finally {
    if (id) inFlight.delete(id);
  }
}

/** One sweep. `deps` is injectable for tests. */
export async function sweepNewEnquiries(deps, now = new Date()) {
  const d = deps || (await defaultDeps());
  if (!autoReconfirmEnabled(d.env)) return { skipped: "AUTO_RECONFIRM is off" };
  if (!d.sendingEnabled()) return { skipped: "Panel 2 sending is off (PANEL_SENDING_ENABLED)" };

  const leads = await d.newEnquiries(earliestCreated(now, d.env));
  const out = { checked: leads.length, sent: 0, failed: 0, skipped: [] };
  for (const lead of leads) {
    const r = await sendOne(lead, d, now);
    if (r === "sent") out.sent += 1;
    else if (r === "failed") out.failed += 1;
    else out.skipped.push({ requirementId: lead.requirementId, why: r });
  }
  return out;
}

/**
 * Sends the re-confirmation to one enquiry straight away — called the moment
 * it has synced to Odoo, so the parent gets it seconds after the form instead
 * of waiting up to SWEEP_MINUTES for the next sweep. Same rules as the sweep;
 * the sweep stays as the safety net for anything this misses.
 */
export async function sendNowForNewEnquiry(leadId, deps, now = new Date()) {
  const d = deps || (await defaultDeps());
  if (!autoReconfirmEnabled(d.env)) return "AUTO_RECONFIRM is off";
  if (!d.sendingEnabled()) return "Panel 2 sending is off (PANEL_SENDING_ENABLED)";
  const lead = await d.findLead(leadId);
  if (!lead) return "enquiry not found";
  if (new Date(lead.createdAt) < earliestCreated(now, d.env)) return "too old to send automatically";
  return sendOne(lead, d, now);
}

async function defaultDeps() {
  const [{ default: mongoose }, { default: ParentEnquiry }, stages, { LOCAL_SAFE_MODE }] = await Promise.all([
    import("mongoose"), import("../models/ParentEnquiry.js"), import("./pipelineStages.js"), import("./localSafeMode.js"),
  ]);
  const db = mongoose.connection.db;
  if (!db) throw new Error("database not connected");
  return {
    env: process.env,
    sendingEnabled: () => stages.panelSendingEnabled() && !LOCAL_SAFE_MODE,
    newEnquiries: (since) => ParentEnquiry.find({ createdAt: { $gte: since } }).sort({ createdAt: 1 }).limit(50),
    findLead: (id) => ParentEnquiry.findById(id),
    attempts: (requirementId) => db.collection("parent_reconfirmations")
      .find({ requirementId }, { projection: { sent: 1, sentAt: 1 } }).toArray(),
    invited: async (requirementId) => !!(await db.collection("broadcastlogs").findOne(
      { requirementId, broadcastType: "requirement" }, { projection: { _id: 1 } })),
    reconfirm: (lead) => stages.reconfirmRequirement(lead, { dryRun: false, source: AUTO_RECONFIRM_SOURCE }),
  };
}

let running = false;

export function startAutoReconfirmScheduler() {
  if (!autoReconfirmEnabled()) {
    console.log("[AutoReconfirm] Off (AUTO_RECONFIRM=off) — re-confirmations are sent from Panel 2.");
    return;
  }
  console.log(`[AutoReconfirm] New enquiries get the re-confirmation automatically (checked every ${SWEEP_MINUTES} min).`);
  const tick = async () => {
    if (running) return;
    running = true;
    try { await sweepNewEnquiries(); } catch (err) { console.error("[AutoReconfirm] error:", err.message); }
    finally { running = false; }
  };
  setTimeout(tick, 45 * 1000);
  setInterval(tick, SWEEP_MINUTES * 60 * 1000);
}
