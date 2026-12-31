/**
 * POST /api/razorpay/webhook: Razorpay tells us a payment came in
 * (utils/razorpayPayments.js). No login: the signature, made with
 * RAZORPAY_WEBHOOK_SECRET, proves it is from Razorpay.
 */
import express from "express";
import { validSignature, handleEvent } from "../utils/razorpayPayments.js";

const router = express.Router();

router.post("/webhook", async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[Razorpay] RAZORPAY_WEBHOOK_SECRET is not set, so a webhook was turned away.");
    return res.status(503).json({ ok: false });
  }
  if (!validSignature(req.rawBody, req.get("x-razorpay-signature"), secret)) {
    console.warn("[Razorpay] A webhook with a wrong signature was turned away.");
    return res.status(400).json({ ok: false });
  }
  try {
    const { status } = await handleEvent(req.body);
    console.log(`[Razorpay] ${req.body?.event}: ${status}`);
    res.json({ ok: true });
  } catch (err) {
    console.error("[Razorpay] webhook failed, Razorpay will send it again:", err.message);
    res.status(500).json({ ok: false });
  }
});

export default router;
