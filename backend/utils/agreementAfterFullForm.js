/**
 * A tutor who submits full verification gets the agreement on WhatsApp by itself:
 * the same message as Panel 2's "Agreement" step (verificationLinks.js), recorded
 * in the same place, so the board and the Signed Agreements page show it.
 * Called by registerTutor() in tutorRegistration.js, for the website's form and
 * for a partial tutor completing theirs in the Tutor Portal.
 *
 *  • never to somebody who has signed, or was sent it in the last 24 hours
 *  • only with Panel 2 sending on (PANEL_SENDING_ENABLED), never in local safe mode
 *  • when Odoo can't be reached, or the send fails, it is tried twice more. After
 *    that the tutor stays under "Never sent" on the Signed Agreements page
 *  • AUTO_AGREEMENT_ON_FULL_FORM=off switches it off
 */
import { sendVerificationLinks, RECENT_HOURS } from "./verificationLinks.js";

export const RETRY_AFTER_MINUTES = [5, 30];

export const autoAgreementEnabled = (env = process.env) =>
  String(env.AUTO_AGREEMENT_ON_FULL_FORM || "on").toLowerCase() !== "off";

const running = new Set(); // a double click on Submit sends it once

export async function agreementAfterFullForm(tutor, deps) {
  const id = String(tutor?._id || "");
  if (!id) return { sent: false, why: "no tutor" };
  const d = deps || (await defaultDeps());
  if (!autoAgreementEnabled(d.env)) return { sent: false, why: "AUTO_AGREEMENT_ON_FULL_FORM is off" };
  if (!d.sendingOn()) return { sent: false, why: "Panel 2 sending is switched off" };
  if (running.has(id)) return { sent: false, why: "already on its way" };

  running.add(id);
  try {
    // Sent a moment ago while they were still a partial tutor (recorded under that id)
    if (tutor.fromPartialTutorId && (await d.sentRecently(String(tutor.fromPartialTutorId)))) {
      return { sent: false, why: `sent in the last ${RECENT_HOURS} hours` };
    }
    let why = "";
    for (const minutes of [0, ...RETRY_AFTER_MINUTES]) {
      if (minutes) await d.wait(minutes * 60000);
      try {
        const r = await d.send(id);
        if (r.sent) return { sent: true };
        const row = r.tutors?.[0]?.agreement;
        // Signed, sent already, no number or template not approved: trying again changes nothing
        if (r.ok !== false && row && !row.willSend) return { sent: false, why: row.reason };
        why = r.reason || row?.failureReason || "not sent";
      } catch (err) {
        why = err.message;
      }
    }
    return { sent: false, why };
  } finally {
    running.delete(id);
  }
}

async function defaultDeps() {
  const [{ panelSendingEnabled }, { LOCAL_SAFE_MODE }] = await Promise.all([
    import("./pipelineStages.js"), import("./localSafeMode.js"),
  ]);
  return {
    env: process.env,
    sendingOn: () => panelSendingEnabled() && !LOCAL_SAFE_MODE,
    wait: (ms) => new Promise((resolve) => { setTimeout(resolve, ms).unref?.(); }),
    sentRecently: async (personId) => {
      const { default: VerificationSend } = await import("../models/VerificationSend.js");
      return Boolean(await VerificationSend.exists({
        personId, kind: "agreement", status: "Sent", createdAt: { $gte: new Date(Date.now() - RECENT_HOURS * 3600000) },
      }));
    },
    // `once` keeps the 24-hour rule
    send: (tutorId) => sendVerificationLinks(null, { tutorId, kind: "agreement", once: true, dryRun: false }),
  };
}
