// A WhatsApp template that bounces is sent again by itself, at most three
// sends in all: it is sent, it bounces, it goes again; it bounces again, it
// goes a third time; if that bounces too, the system stops. A message that is
// delivered, or never bounces, is not sent again.
//
// "Bounced" is Odoo's state for a message WhatsApp would not deliver (131026
// "Message undeliverable", 131049 "not delivered to maintain healthy
// ecosystem engagement"). Odoo's "Failed" state (an account or template
// problem, e.g. 131042 payment issue) is not a bounce and is not resent.
//
// Every template sent through sendWhatsAppToTutor is recorded (BounceWatch);
// the sweep below reads each one's state from Odoo every few minutes.
// WHATSAPP_BOUNCE_RESEND=off turns the resending off.

export const MAX_SENDS = 3;
export const RESEND_AFTER_MS = 5 * 60 * 1000; // wait at least this long after a send before sending again
export const WATCH_FOR_MS = 24 * 60 * 60 * 1000; // stop watching a send WhatsApp never answered about
const SWEEP_MINUTES = 3;
const REACHED = new Set(["delivered", "read", "replied"]);
const NOT_A_BOUNCE = new Set(["error", "cancel"]);

export function bounceResendEnabled(env = process.env) {
  return String(env.WHATSAPP_BOUNCE_RESEND || "").toLowerCase() !== "off";
}

/** The sendWhatsAppToTutor options that send the watched message again. */
export function resendOptions(row) {
  return {
    phoneNumber: row.phone,
    messageBody: row.messageBody || "",
    templateName: row.templateName || undefined,
    templateLang: row.templateLang || "en",
    templateVars: row.templateVars || {},
    resId: row.resId ?? null,
    templateId: row.templateId ?? null,
    headerImageUrl: row.headerImageUrl || null,
    headerAttachmentId: row.headerAttachmentId ?? null,
    forceTemplate: true,
    watchBounce: false, // the resend is followed on this same record
  };
}

/**
 * Called after a template is handed to Odoo. Never throws and never holds up
 * the send: when there is no database (tests, local safe mode) nothing is kept.
 */
export async function recordTemplateSend(send, deps) {
  try {
    const d = deps || (await defaultDeps());
    if (!d.canRecord()) return null;
    const messageId = String(send.messageId || "");
    if (!send.phoneNumber || !Number(messageId)) return null;
    return await d.create({
      phone: String(send.phoneNumber),
      templateName: send.templateName || "",
      templateLang: send.templateLang || "en",
      templateId: send.templateId ?? null,
      templateVars: send.templateVars || {},
      resId: send.resId ?? null,
      headerImageUrl: send.headerImageUrl || "",
      headerAttachmentId: send.headerAttachmentId ?? null,
      messageBody: send.messageBody || "",
      messageId,
      lastSentAt: d.now(),
      history: [{ at: d.now(), messageId, outcome: "sent", reason: "" }],
    });
  } catch (err) {
    console.warn("[BounceResend] Could not record a send:", err.message);
    return null;
  }
}

/**
 * One pass over the sends being watched. Returns what it did, for the log
 * and the tests.
 */
export async function sweepBounces(deps, now = new Date()) {
  const d = deps || (await defaultDeps());
  const out = { checked: 0, resent: 0, gaveUp: 0, delivered: 0, failed: 0, expired: 0 };
  if (!d.enabled()) return out;
  const rows = await d.findWatching();
  if (!rows.length) return out;
  const ids = [...new Set(rows.map((r) => Number(r.messageId)).filter((n) => n > 0))];
  const states = await d.readStates(ids); // Map id -> { state, reason }

  for (const row of rows) {
    out.checked++;
    const age = now - new Date(row.lastSentAt);
    const odoo = states.get(Number(row.messageId));
    const state = odoo?.state || "";

    if (REACHED.has(state)) {
      await d.update(row._id, { $set: { state: "delivered" } });
      out.delivered++;
    } else if (state === "bounced") {
      if (row.sends >= MAX_SENDS) {
        await d.update(row._id, {
          $set: { state: "gave_up", lastReason: odoo.reason || "" },
          $push: { history: { at: now, messageId: row.messageId, outcome: "bounced", reason: odoo.reason || "" } },
        });
        out.gaveUp++;
        console.warn(`[BounceResend] "${row.templateName}" to …${lastDigits(row.phone)} bounced ${row.sends} times; not sent again.`);
      } else if (age >= RESEND_AFTER_MS) {
        if (await resend(d, row, odoo, now)) out.resent++;
      }
    } else if (NOT_A_BOUNCE.has(state)) {
      await d.update(row._id, { $set: { state: "failed", lastReason: odoo.reason || "" } });
      out.failed++;
    } else if (age >= WATCH_FOR_MS) {
      await d.update(row._id, { $set: { state: "expired" } });
      out.expired++;
    }
  }
  return out;
}

async function resend(d, row, odoo, now) {
  // Claimed first, so two passes (or two servers) cannot both send it.
  const claimed = await d.claim(row._id, row.sends, {
    $inc: { sends: 1 },
    $set: { lastSentAt: now, lastReason: odoo.reason || "" },
    $push: { history: { at: now, messageId: row.messageId, outcome: "bounced", reason: odoo.reason || "" } },
  });
  if (!claimed) return false;

  const attempt = row.sends + 1;
  let result;
  try {
    result = await d.send(resendOptions(row));
  } catch (err) {
    result = { success: false, failureReason: err.message };
  }

  if (result?.success && result.messageId) {
    const messageId = String(result.messageId);
    await d.update(row._id, {
      $set: { messageId },
      $push: { history: { at: d.now(), messageId, outcome: "sent", reason: "" } },
    });
    await d.relink(row.messageId, messageId).catch((err) =>
      console.warn("[BounceResend] Could not move the message id on its records:", err.message));
    console.log(`[BounceResend] "${row.templateName}" to …${lastDigits(row.phone)} bounced; sent again (send ${attempt} of ${MAX_SENDS}).`);
    return true;
  }
  // The send itself failed. It still counts as one of the three; the old
  // message is still marked bounced, so the next pass tries again if any
  // sends are left, or gives up.
  await d.update(row._id, {
    $push: { history: { at: d.now(), messageId: "", outcome: `send failed: ${result?.failureReason || "unknown"}`, reason: "" } },
  });
  console.warn(`[BounceResend] Resend ${attempt} of "${row.templateName}" to …${lastDigits(row.phone)} failed: ${result?.failureReason || "unknown"}`);
  return false;
}

const lastDigits = (phone) => String(phone || "").replace(/\D/g, "").slice(-4);

async function defaultDeps() {
  const [{ default: mongoose }, { default: BounceWatch }, { LOCAL_SAFE_MODE }, wa] = await Promise.all([
    import("mongoose"), import("../models/BounceWatch.js"), import("./localSafeMode.js"), import("./whatsappService.js"),
  ]);
  const connected = () => mongoose.connection.readyState === 1;
  const relinkModels = async () => Promise.all([
    import("../models/BroadcastLog.js"), import("../models/VerificationSend.js"), import("../models/TutorFeedback.js"),
    import("../models/Tutor.js"), import("../models/PartialTutor.js"),
    import("../models/VerificationJob.js"), import("../models/VerificationContact.js"),
  ]);
  return {
    now: () => new Date(),
    enabled: () => bounceResendEnabled() && !LOCAL_SAFE_MODE && connected(),
    canRecord: () => bounceResendEnabled() && !LOCAL_SAFE_MODE && connected(),
    create: (doc) => BounceWatch.create(doc),
    findWatching: () => BounceWatch.find({ state: "watching" }).sort({ lastSentAt: 1 }).limit(100).lean(),
    update: (id, change) => BounceWatch.updateOne({ _id: id }, change),
    claim: async (id, sends, change) =>
      (await BounceWatch.updateOne({ _id: id, state: "watching", sends }, change)).modifiedCount === 1,
    readStates: async (ids) => {
      const map = new Map();
      if (!ids.length) return map;
      const uid = await wa.getOdooUid();
      // search_read, not read: read fails the whole batch if one message was deleted.
      const rows = await wa.callOdooMethod(uid, "whatsapp.message", "search_read",
        [[["id", "in", ids]]], { fields: ["state", "failure_reason"] });
      for (const r of rows || []) map.set(r.id, { state: r.state || "", reason: r.failure_reason || "" });
      return map;
    },
    send: (options) => wa.sendWhatsAppToTutor(options),
    // Records that keep the Odoo message id follow it to the new send, so
    // Panel 2 shows how the resend went rather than the old bounce.
    relink: async (oldId, newId) => {
      const [bl, vs, tf, tutor, partial, flowJob, flowContact] = (await relinkModels()).map((m) => m.default);
      await Promise.all([
        bl.updateMany({ whatsappMessageId: oldId }, { $set: { whatsappMessageId: newId } }),
        vs.updateMany({ whatsappMessageId: oldId }, { $set: { whatsappMessageId: newId } }),
        tf.updateMany({ whatsappMessageId: oldId }, { $set: { whatsappMessageId: newId } }),
        flowJob.updateMany({ messageId: oldId }, { $set: { messageId: newId } }), // a tap on the new one is still matched
        flowContact.updateMany({ messageId: oldId }, { $set: { messageId: newId } }),
        tutor.updateMany({ "agreementConfirmation.whatsappMessageId": oldId }, { $set: { "agreementConfirmation.whatsappMessageId": newId } }),
        partial.updateMany({ "agreementConfirmation.whatsappMessageId": oldId }, { $set: { "agreementConfirmation.whatsappMessageId": newId } }),
      ]);
    },
  };
}

let running = false;

export function startBounceResendScheduler() {
  if (!bounceResendEnabled()) {
    console.log("[BounceResend] Off (WHATSAPP_BOUNCE_RESEND=off) — bounced templates are not sent again.");
    return;
  }
  console.log(`[BounceResend] Bounced templates are sent again, up to ${MAX_SENDS} sends in all (checked every ${SWEEP_MINUTES} min).`);
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const r = await sweepBounces();
      if (r.resent || r.gaveUp) console.log(`[BounceResend] Checked ${r.checked}: ${r.resent} sent again, ${r.gaveUp} given up.`);
    } catch (err) {
      console.error("[BounceResend] error:", err.message);
    } finally {
      running = false;
    }
  };
  setTimeout(tick, 60 * 1000);
  setInterval(tick, SWEEP_MINUTES * 60 * 1000);
}
