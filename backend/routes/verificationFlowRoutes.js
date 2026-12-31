/**
 * Tutor verification: an Excel list, and WhatsApp templates that follow the
 * buttons people tap (utils/verificationFlow.js). The same routes serve two
 * pages, each behind its own login; both work on the same list:
 *   admin dashboard  /api/verification-flow          verifyToken(["admin"])
 *   Panel 2          /panel2/api/verification-flow   requireLogin
 *
 * GET  /               the messages, counts and list (?filter=&q=&page=)
 * POST /import         the file itself as the body (?name=&save=1); without save it is only checked
 * POST /person         body: { name, phone }: one person, without a file
 * POST /start          first message to everybody who has not had it; body: { limit? }
 * POST /stop           take what has not gone yet out of the queue
 * POST /send           one message to one person; body: { contactId, template }
 * POST /match-payment  whose Razorpay payment it was; body: { paymentId, phone }
 * POST /remove-unsent  take people who were never messaged off the list
 */
import express from "express";
import { LOCAL_SAFE_MODE } from "../utils/localSafeMode.js";
import { panelSendingEnabled } from "../utils/pipelineStages.js";
import { cleanNumber } from "../utils/testSends.js";
import { contactsFromFile, tidyName, FileError } from "../utils/excelContacts.js";
import * as flow from "../utils/verificationFlow.js";
import { matchByHand, paymentsToCheck } from "../utils/razorpayPayments.js";

const answer = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (error) {
    if (error instanceof FileError) return res.status(400).json({ ok: false, reason: error.message });
    console.error("[VerificationFlow] request failed:", error);
    res.status(500).json({ ok: false, message: error.message });
  }
};
const canSave = (req, res, next) => (LOCAL_SAFE_MODE
  ? res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save or send anything." }) : next());
const canSend = (req, res, next) => (panelSendingEnabled() ? next()
  : res.status(403).json({ ok: false, reason: "Sending is switched off on this server, so nothing was sent. Set PANEL_SENDING_ENABLED=true to allow it." }));

/** The routes behind a login check. */
export default function verificationFlowRoutes(loginCheck) {
  const router = express.Router();
  router.use(loginCheck);

  router.get("/", answer(async (req, res) => {
    const { filter, q, page } = req.query;
    const [overview, payments] = await Promise.all([
      flow.flowOverview({ filter: String(filter || "all"), q: String(q || ""), page }), paymentsToCheck(),
    ]);
    res.json({ ...overview, payments });
  }));

  router.post("/import", express.raw({ type: () => true, limit: "5mb" }), answer(async (req, res) => {
    const preview = req.query.save !== "1";
    if (!preview && LOCAL_SAFE_MODE) return canSave(req, res);
    res.json({ ok: true, ...(await flow.importContacts(contactsFromFile(req.body), { file: String(req.query.name || ""), preview })) });
  }));

  router.post("/person", canSave, answer(async (req, res) => {
    const { name, phone } = req.body || {};
    const number = cleanNumber(phone);
    if (!number) return res.status(400).json({ ok: false, reason: "Enter a valid 10-digit WhatsApp number." });
    const found = { contacts: [{ name: tidyName(name), phone: number }], problems: [], repeated: 0 };
    res.json({ ok: true, ...(await flow.importContacts(found, { file: "Added by hand", preview: false })) });
  }));

  router.post("/start", canSave, canSend, answer(async (req, res) => {
    const limit = Math.max(0, Math.floor(Number((req.body || {}).limit) || 0));
    res.json({ ok: true, ...(await flow.queueFirst({ limit })) });
  }));

  router.post("/stop", canSave, answer(async (req, res) => {
    res.json({ ok: true, ...(await flow.stopFirst("")) });
  }));

  router.post("/send", canSave, canSend, answer(async (req, res) => {
    const { contactId, template } = req.body || {};
    if (!/^[0-9a-f]{24}$/i.test(String(contactId || ""))) return res.status(400).json({ ok: false, reason: "Unknown person." });
    const r = await flow.sendOne({ contactId: String(contactId), template: String(template || "") });
    res.status(r.ok ? 200 : 400).json(r);
  }));

  router.post("/match-payment", canSave, answer(async (req, res) => {
    const r = await matchByHand(req.body || {});
    res.status(r.ok ? 200 : 400).json(r);
  }));

  router.post("/remove-unsent", canSave, answer(async (req, res) => {
    res.json({ ok: true, removed: await (await flow.defaultDeps()).removeUnsent() });
  }));

  return router;
}
