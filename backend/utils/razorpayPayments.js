/**
 * Razorpay tells us about payments (webhook, event payment.captured), and a
 * tutor on the verification list who paid the ₹500 is marked paid.
 *
 * Everybody pays on the same razorpay.me page, so the phone number typed there
 * is the only thing that says who paid. A ₹500 payment from a number that is
 * not on the list waits on the Tutor Verification page, to be matched by hand.
 * Parents pay on that page too: other amounts from unknown numbers are not kept.
 * The admin gets one WhatsApp about every payment that is kept.
 *
 * Every step can run twice: Razorpay repeats a webhook until it gets a 2xx.
 */
import crypto from "node:crypto";
import { cleanNumber } from "./testSends.js";
import { markPaid } from "./verificationFlow.js";
import { notifyAdminOfPayment } from "./adminAlerts.js";

export const FEE_PAISE = Math.round(Number(process.env.VERIFY_FEE_RUPEES || 500) * 100);
const SHOWN_DAYS = 60;

/** Is this body really from Razorpay? `raw`: the exact bytes that came in. */
export function validSignature(raw, signature, secret) {
  if (!raw || !signature || !secret) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(String(signature));
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

/** One webhook, already checked. Returns { status }: what became of it. */
export async function handleEvent(body, deps) {
  const p = body?.event === "payment.captured" ? body.payload?.payment?.entity : null;
  if (!p?.id || p.status !== "captured") return { status: "ignored" };
  const d = deps || (await defaultDeps());

  const known = await d.findPayment(p.id);
  const phone = cleanNumber(p.contact);
  const contact = known ? await d.findContact(known.contactId) : phone ? await d.findContactByPhone(phone) : null;
  // Not awaited: Razorpay should not wait for Odoo
  const tell = (payment) => { d.tellAdmin(payment, contact).catch((err) => console.error("[Razorpay] Admin alert failed:", err.message)); };
  if (known && known.status !== "matched") { tell(known); return { status: known.status }; }
  const isFee = p.amount === FEE_PAISE && p.currency === "INR";
  if (!contact && !isFee) return { status: "ignored" };

  const status = !contact ? "unmatched" : !isFee ? "other_amount"
    : contact.paymentId && contact.paymentId !== p.id ? "paid_twice" : "matched";
  const payment = {
    paymentId: p.id, amount: p.amount, currency: p.currency, phone, email: p.email || "", method: p.method || "",
    paidAt: p.created_at ? new Date(p.created_at * 1000) : d.now(),
    status, contactId: contact?._id || null, matchedBy: contact ? "phone" : "",
  };
  if (!known) await d.savePayment(payment);
  // Also for a payment seen before: the server may have stopped between the two
  if (status === "matched") await d.markPaid(contact, payment);
  tell(payment);
  return { status };
}

/** The team says whose payment it was. */
export async function matchByHand({ paymentId, phone }, deps) {
  const d = deps || (await defaultDeps());
  const number = cleanNumber(phone);
  if (!number) return { ok: false, reason: "Enter the tutor's valid 10-digit WhatsApp number." };
  const payment = await d.findPayment(String(paymentId || ""));
  if (!payment || payment.status !== "unmatched") return { ok: false, reason: "This payment is not waiting to be matched any more." };
  const contact = await d.findContactByPhone(number);
  if (!contact) return { ok: false, reason: "This number is not on the verification list. Add the person first." };
  if (contact.paymentId) return { ok: false, reason: `${contact.name || number} is already marked paid (${contact.paymentId}).` };
  if (!(await d.claimPayment(payment.paymentId, contact._id))) return { ok: false, reason: "Somebody else just matched this payment." };
  await d.markPaid(contact, payment);
  return { ok: true, name: contact.name || number };
}

/** Payments the team has to look at, for the page. */
export async function paymentsToCheck(deps) {
  const d = deps || (await defaultDeps());
  return (await d.openPayments(new Date(d.now() - SHOWN_DAYS * 86400000))).map((p) => ({
    paymentId: p.paymentId, rupees: p.amount / 100, currency: p.currency, phone: p.phone, email: p.email, paidAt: p.paidAt, status: p.status,
  }));
}

async function defaultDeps() {
  const [{ default: Payment }, { default: Contact }] = await Promise.all([
    import("../models/RazorpayPayment.js"), import("../models/VerificationContact.js"),
  ]);
  return {
    now: () => new Date(),
    findPayment: (paymentId) => Payment.findOne({ paymentId }).lean(),
    findContact: (id) => Contact.findById(id).lean(),
    findContactByPhone: (phone) => Contact.findOne({ phone }).lean(),
    savePayment: (row) => Payment.updateOne({ paymentId: row.paymentId }, { $setOnInsert: row }, { upsert: true }),
    claimPayment: async (paymentId, contactId) => (await Payment.updateOne({ paymentId, status: "unmatched" },
      { $set: { status: "matched", contactId, matchedBy: "hand" } })).modifiedCount === 1,
    markPaid,
    tellAdmin: async (payment, contact) => {
      const now = await Payment.updateOne({ paymentId: payment.paymentId, alertedAt: null }, { $set: { alertedAt: new Date() } });
      if (now.modifiedCount === 1) await notifyAdminOfPayment(payment, contact); // once, however often the webhook comes
    },
    openPayments: (since) => Payment.find({ status: { $ne: "matched" }, paidAt: { $gte: since } }).sort({ paidAt: -1 }).limit(50).lean(),
  };
}
