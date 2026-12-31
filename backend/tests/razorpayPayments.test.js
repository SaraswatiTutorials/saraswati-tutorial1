// Razorpay's webhook: real HTTP and signatures, in-memory stand-ins for MongoDB and Odoo.
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import express from "express";
const { validSignature, handleEvent, matchByHand } = await import("../utils/razorpayPayments.js");
const flow = await import("../utils/verificationFlow.js");
const { notifyAdminOfPayment } = await import("../utils/adminAlerts.js");
const { default: routes } = await import("../routes/razorpayRoutes.js");

const PHONE = "9811111111";
const event = (over = {}, name = "payment.captured") => ({ event: name, payload: { payment: { entity: {
  id: "pay_1", amount: 50000, currency: "INR", status: "captured", contact: `+91${PHONE}`, email: "a@b.c", method: "upi", created_at: 1798700000, ...over } } } });

function world({ sendingOn = true } = {}) {
  const w = { contacts: [{ _id: "c1", phone: PHONE, name: "Ravi", outcome: "chose_paid", taps: [] }, { _id: "c2", phone: "9822222222", name: "Asha", outcome: "", taps: [] }], payments: [], jobs: [], told: [] };
  const flowDeps = {
    now: () => new Date("2026-12-31T06:00:00Z"), sendingOn: () => sendingOn, kick: () => {}, recentReplies: async () => [],
    findContact: async (id) => w.contacts.find((c) => c._id === id),
    updateContact: async (id, ch) => { const c = w.contacts.find((x) => x._id === id); Object.assign(c, ch.$set || {}); if (ch.$push) c.taps.push(...ch.$push.taps.$each); },
    createJobs: async (jobs) => { const made = jobs.filter((j) => !w.jobs.some((x) => x.key === j.key)); w.jobs.push(...made); return made; },
  };
  w.flowDeps = flowDeps;
  w.deps = {
    now: flowDeps.now, findContact: flowDeps.findContact,
    findPayment: async (id) => w.payments.find((p) => p.paymentId === id) || null,
    findContactByPhone: async (phone) => w.contacts.find((c) => c.phone === phone) || null,
    savePayment: async (p) => { w.payments.push({ ...p }); },
    claimPayment: async (id, contactId) => { const p = w.payments.find((x) => x.paymentId === id && x.status === "unmatched"); if (p) Object.assign(p, { status: "matched", contactId }); return !!p; },
    markPaid: (c, p) => flow.markPaid(c, p, flowDeps),
    tellAdmin: async (p, c) => { if (!w.told.some((t) => t.id === p.paymentId)) w.told.push({ id: p.paymentId, status: p.status, name: c?.name }); },
  };
  return w;
}

test("a ₹500 payment marks the tutor paid and sends one confirmation, however often it comes", async () => {
  const w = world();
  for (let i = 0; i < 3; i += 1) assert.equal((await handleEvent(event(), w.deps)).status, "matched");
  assert.deepEqual([w.contacts[0].outcome, w.contacts[0].paymentId, w.payments.length], ["paid", "pay_1", 1]);
  assert.deepEqual(w.jobs.map((j) => [j.phone, j.template]), [[PHONE, "paid"]]);
});

test("the admin is told once about each payment that is kept", async () => {
  const w = world();
  for (let i = 0; i < 2; i += 1) await handleEvent(event(), w.deps);
  for (let i = 0; i < 2; i += 1) await handleEvent(event({ id: "pay_2", contact: "+919999999999" }), w.deps);
  await handleEvent(event({ id: "pay_3", contact: "+919999999999", amount: 650000 }), w.deps);
  assert.deepEqual(w.told, [{ id: "pay_1", status: "matched", name: "Ravi" }, { id: "pay_2", status: "unmatched", name: undefined }]);
  w.deps.tellAdmin = async () => { throw new Error("Odoo is down"); };
  assert.equal((await handleEvent(event({ id: "pay_4", contact: "+918888888888" }), w.deps)).status, "unmatched");
});

test("the admin's message goes to ADMIN_WHATSAPP with every value filled, in template order", async () => {
  const old = process.env.ADMIN_WHATSAPP;
  const calls = [];
  const send = async (o) => { calls.push(o); return { success: true }; };
  const payment = { paymentId: "pay_1", amount: 50000, currency: "INR", phone: PHONE, paidAt: new Date("2026-12-31T06:00:00Z"), status: "matched" };
  try {
    process.env.ADMIN_WHATSAPP = "919000000000";
    await notifyAdminOfPayment(payment, { name: "Ravi" }, send);
    await notifyAdminOfPayment({ ...payment, status: "unmatched", phone: "" }, null, send);
    delete process.env.ADMIN_WHATSAPP;
    assert.equal((await notifyAdminOfPayment(payment, null, send)).success, false);
  } finally { if (old === undefined) delete process.env.ADMIN_WHATSAPP; else process.env.ADMIN_WHATSAPP = old; }
  assert.deepEqual(calls.map((c) => [c.phoneNumber, c.templateName, c.forceTemplate]), Array(2).fill(["919000000000", "admin_payment_received_alert", true]));
  const v = Object.values(calls[0].templateVars);
  assert.deepEqual([...v.slice(0, 4), v[5]], ["₹500", "Ravi", PHONE, "pay_1", "Tutor marked as paid"]);
  assert.ok(Object.values(calls[1].templateVars).every(Boolean));
});

test("a retry finishes what a crash left half done", async () => {
  const w = world();
  const real = w.deps.markPaid;
  w.deps.markPaid = async () => { throw new Error("database gone"); };
  await assert.rejects(handleEvent(event(), w.deps));
  w.deps.markPaid = real;
  await handleEvent(event(), w.deps);
  assert.deepEqual([w.contacts[0].outcome, w.jobs.length, w.payments.length], ["paid", 1, 1]);
});

test("other amounts, second payments and strangers do not mark anybody paid", async () => {
  const w = world();
  const run = async (o, name) => (await handleEvent(event(o, name), w.deps)).status;
  assert.equal(await run({ id: "a", amount: 100 }), "other_amount");
  assert.equal(await run({ id: "b", amount: 50000, currency: "USD" }), "other_amount");
  assert.equal(await run({ id: "c", amount: 650000, contact: "+919999999999" }), "ignored");
  assert.equal(await run({ id: "d", status: "failed" }, "payment.failed"), "ignored");
  assert.equal(w.contacts[0].outcome, "chose_paid");
  assert.equal(await run({ id: "e" }), "matched");
  assert.equal(await run({ id: "f" }), "paid_twice");
  assert.deepEqual([w.contacts[0].paymentId, w.jobs.length], ["e", 1]);
});

test("a payment from an unknown number is matched by hand, once", async () => {
  const w = world();
  assert.equal((await handleEvent(event({ contact: "+919999999999" }), w.deps)).status, "unmatched");
  assert.equal((await matchByHand({ paymentId: "pay_1", phone: "9733333333" }, w.deps)).ok, false);
  assert.equal((await matchByHand({ paymentId: "pay_1", phone: "98222 22222" }, w.deps)).ok, true);
  assert.equal((await matchByHand({ paymentId: "pay_1", phone: PHONE }, w.deps)).ok, false);
  assert.deepEqual(w.contacts.map((c) => c.outcome), ["chose_paid", "paid"]);
});

test("a tap after paying keeps them paid; with sending off nothing is queued", async () => {
  const w = world({ sendingOn: false });
  await handleEvent(event(), w.deps);
  await flow.recordTap({ contactId: "c1", on: "payment", button: flow.buttonFor("payment", "Payment Done!"), inboundOdooMessageId: 1 }, w.flowDeps);
  assert.deepEqual([w.contacts[0].outcome, w.contacts[0].taps.length, w.jobs.length], ["paid", 1, 0]);
});

test("over HTTP only Razorpay's own signature is accepted", async () => {
  const app = express();
  app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = Buffer.from(buf); } }));
  app.use("/api/razorpay", routes);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const body = JSON.stringify(event({}, "payment.failed"), null, 2);
  const sign = (s) => crypto.createHmac("sha256", s).update(body).digest("hex");
  const post = async (signature) => (await fetch(`http://127.0.0.1:${server.address().port}/api/razorpay/webhook`, {
    method: "POST", body, headers: { "Content-Type": "application/json", ...(signature ? { "X-Razorpay-Signature": signature } : {}) } })).status;
  try {
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    assert.equal(await post(sign("s")), 503);
    process.env.RAZORPAY_WEBHOOK_SECRET = "s";
    assert.equal(await post(sign("s")), 200);
    assert.equal(await post(sign("wrong")), 400);
    assert.equal(await post(""), 400);
  } finally { server.close(); }
  assert.equal(validSignature(Buffer.from(body), "ü".repeat(32), "s"), false);
});
