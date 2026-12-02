// "Agreement signed" WhatsApp confirmations. WhatsApp and MongoDB are stand-ins in memory.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sendSignedConfirmations, skipReason, AGREEMENT_SIGNED_TEMPLATE } from "../utils/agreementConfirmation.js";
import { syncTutorAgreements } from "../utils/agreementSync.js";

const NOW = new Date("2026-12-02T10:00:00Z").getTime();
const hoursAgo = (h) => new Date(NOW - h * 3600 * 1000);
const signed = (h, id = 10) => ({ status: "signed", signed: true, signedAt: hoursAgo(h), signRequestId: id });
const quiet = { log() {}, warn() {}, error() {} };

function fake({ approved = true, ok = true } = {}) {
  const sends = [], saves = [];
  return {
    sends, saves,
    deps: {
      log: quiet,
      isApproved: async () => approved,
      send: async (o) => { sends.push(o); return ok ? { success: true, messageId: "77" } : { success: false, failureReason: "Invalid Number" }; },
      save: async (source, id, fields) => { saves.push({ source, id, fields }); },
    },
  };
}

test("who gets a confirmation", () => {
  const p = (extra) => ({ _id: "x", phone: "9000000001", ...extra });
  assert.equal(skipReason(p({ odooAgreement: signed(1) }), NOW), "");
  assert.equal(skipReason(p({ odooAgreement: { status: "sent" } }), NOW), "not signed");
  assert.equal(skipReason(p({ odooAgreement: signed(24 * 30) }), NOW), "signed too long ago");
  assert.equal(skipReason(p({ odooAgreement: signed(1), agreementConfirmation: { signRequestId: 10, sentAt: hoursAgo(0.5) } }), NOW), "already confirmed");
  // a new agreement (different sign request) is confirmed again
  assert.equal(skipReason(p({ odooAgreement: signed(1, 11), agreementConfirmation: { signRequestId: 10, sentAt: hoursAgo(5) } }), NOW), "");
  assert.equal(skipReason(p({ odooAgreement: signed(1), agreementConfirmation: { signRequestId: 10, attempts: 3 } }), NOW), "too many failed attempts");
  assert.equal(skipReason({ _id: "x", odooAgreement: signed(1) }, NOW), "no WhatsApp number");
});

test("sends the template with name and date, and records it", async () => {
  const f = fake();
  const r = await sendSignedConfirmations([
    { person: { _id: "t1", name: "Asha", whatsapp: "9876543210", tutorCode: "TUT01", odooAgreement: signed(1) }, source: "tutor" },
    { person: { _id: "t2", name: "Old", phone: "9000000002", odooAgreement: signed(500) }, source: "tutor" },
  ], f.deps, { now: NOW });
  assert.deepEqual(r, { eligible: 1, sent: 1, failed: 0 });
  assert.equal(f.sends[0].templateName, AGREEMENT_SIGNED_TEMPLATE);
  assert.equal(f.sends[0].phoneNumber, "9876543210");
  assert.equal(f.sends[0].forceTemplate, true);
  assert.equal(f.sends[0].templateVars["{{1}}"], "Asha");
  assert.match(f.sends[0].templateVars["{{2}}"], /2026/);
  assert.equal(f.saves[0].fields.signRequestId, 10);
  assert.ok(f.saves[0].fields.sentAt);
});

test("template not approved: nothing sent or recorded, so it goes out once approved", async () => {
  const f = fake({ approved: false });
  const r = await sendSignedConfirmations([{ person: { _id: "t1", phone: "9000000001", odooAgreement: signed(1) }, source: "tutor" }], f.deps, { now: NOW });
  assert.equal(r.skipped, "template not approved");
  assert.equal(f.sends.length + f.saves.length, 0);
});

test("a failed send is counted as an attempt", async () => {
  const f = fake({ ok: false });
  await sendSignedConfirmations([{ person: { _id: "p1", phone: "9000000001", odooAgreement: signed(1), agreementConfirmation: { signRequestId: 10, attempts: 1 } }, source: "partial" }], f.deps, { now: NOW });
  assert.equal(f.saves[0].source, "partial");
  assert.equal(f.saves[0].fields.attempts, 2);
  assert.equal(f.saves[0].fields.sentAt, null);
  assert.equal(f.saves[0].fields.lastError, "Invalid Number");
});

test("the agreement sync hands signed tutors to the confirmation step", async () => {
  const seen = [];
  const data = {
    "sign.request": [{ id: 10, reference: "Tutor Agreement", create_date: "2026-12-01 05:00:00" }],
    "res.partner": [{ id: 100, email: "a@x.com" }],
    "sign.request.item": [{ id: 1, sign_request_id: [10, "Tutor Agreement"], partner_id: [100, "A"], state: "completed", signing_date: "2026-12-02 05:00:00" }],
  };
  const r = await syncTutorAgreements({
    log: quiet,
    readOdoo: async (model, domain) => { const rows = data[model] || []; const ids = domain.find((c) => c[0] === "id")?.[2]; return ids ? rows.filter((x) => ids.includes(x.id)) : rows; },
    findTutors: async () => [{ _id: "t1", name: "A", email: "a@x.com", phone: "9000000001" }, { _id: "t2", email: "b@x.com" }],
    writeAgreements: async () => {},
    setState: async () => {},
    confirm: async (people) => { seen.push(...people); return { sent: people.length }; },
  });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].person._id, "t1");
  assert.equal(seen[0].person.odooAgreement.status, "signed");
  assert.equal(seen[0].source, "tutor");
  assert.deepEqual(r.confirmations, { sent: 1 });
});

test("a confirmation error does not fail the sync", async () => {
  const r = await syncTutorAgreements({
    log: quiet, readOdoo: async () => [], findTutors: async () => [], writeAgreements: async () => {}, setState: async () => {},
    confirm: async () => { throw new Error("Odoo down"); },
  });
  assert.equal(r.confirmations.error, "Odoo down");
});
