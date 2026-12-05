/**
 * The WhatsApp Flow endpoint for the demo time calendar (utils/demoFlow.js).
 *
 * POST /api/demo-flow   Meta calls this, encrypted, when the parent opens the
 *                       calendar (INIT), taps Confirm (data_exchange), and
 *                       for its health checks (ping).
 *
 * Replies are encrypted text. HTTP codes Meta understands:
 *   421  we could not decrypt: Meta fetches our public key again
 *   427  unknown flow_token: the parent sees that the calendar has expired
 *   432  the signature (META_APP_SECRET) did not match
 */
import express from "express";
import {
  decryptRequest, encryptResponse, handleFlowAction, signatureOk, FlowDecryptError, privateKeyPem,
} from "../utils/demoFlow.js";
import { onParentPick, defaultDeps } from "../utils/demoSchedule.js";

let depsPromise = null;
const realDeps = async () => {
  const d = await (depsPromise ||= defaultDeps());
  return {
    findByToken: (t) => d.findByToken(t),
    markOpened: (r) => d.markOpened(r),
    onParentPick: (record, pick) => onParentPick(record, pick, d),
  };
};

/** Built as a function so the tests can hand in their own key and stand-ins. */
export function demoFlowRouter({ getDeps = realDeps, key = () => privateKeyPem(), now = () => new Date() } = {}) {
  const router = express.Router();

  router.post("/", async (req, res) => {
    if (!signatureOk(req.rawBody, req.get("x-hub-signature-256"))) return res.status(432).end();
    const pem = key();
    if (!pem) {
      console.error("[DemoFlow] META_FLOW_PRIVATE_KEY is not set, so the calendar cannot be answered.");
      return res.status(500).end();
    }
    let decrypted;
    try {
      decrypted = decryptRequest(req.body, pem);
    } catch (err) {
      if (err instanceof FlowDecryptError) {
        console.warn("[DemoFlow]", err.message);
        return res.status(421).end();
      }
      console.error("[DemoFlow] decrypt failed:", err.message);
      return res.status(500).end();
    }
    try {
      const d = await getDeps();
      const reply = await handleFlowAction(decrypted.request, { ...d, now });
      if (reply.status) return res.status(reply.status).end();
      res.type("text/plain").send(encryptResponse(reply, decrypted.aesKey, decrypted.iv));
    } catch (err) {
      console.error("[DemoFlow] request failed:", err.message);
      res.status(500).end();
    }
  });

  return router;
}

export default demoFlowRouter();
