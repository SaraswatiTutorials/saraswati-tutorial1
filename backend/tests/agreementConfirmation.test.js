// "Agreement signed" WhatsApp confirmations. WhatsApp and MongoDB are stand-ins in memory.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sendSignedConfirmations, skipReason, signedAgreementPdf, AGREEMENT_SIGNED_TEMPLATE, AGREEMENT_SIGNED_PDF_TEMPLATE,
} from "../utils/agreementConfirmation.js";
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

// ---- The signed PDF as the header of a Document template

function pdfWorld({ approved = [AGREEMENT_SIGNED_TEMPLATE, AGREEMENT_SIGNED_PDF_TEMPLATE], headers = { [AGREEMENT_SIGNED_PDF_TEMPLATE]: "document", [AGREEMENT_SIGNED_TEMPLATE]: "text" }, pdf = 501 } = {}) {
  const f = fake();
  const asked = [];
  f.deps.isApproved = async (name) => approved.includes(name);
  f.deps.headerType = async (name) => headers[name] || "";
  f.deps.signedPdf = async (id, name) => { asked.push({ id, name }); if (pdf instanceof Error) throw pdf; return pdf; };
  return { ...f, asked };
}
const asha = () => [{ person: { _id: "t1", name: "Asha", whatsapp: "9876543210", odooAgreement: signed(1, 412) }, source: "tutor" }];

test("Document template approved: the tutor's own signed PDF is its header", async () => {
  const w = pdfWorld();
  const r = await sendSignedConfirmations(asha(), w.deps, { now: NOW });
  assert.equal(r.sent, 1);
  assert.deepEqual(w.asked, [{ id: 412, name: "Asha" }]);
  assert.equal(w.sends[0].templateName, AGREEMENT_SIGNED_PDF_TEMPLATE);
  assert.equal(w.sends[0].headerAttachmentId, 501);
  assert.equal(w.sends[0].templateVars["{{1}}"], "Asha");
});

test("no signed PDF in Odoo: the text template goes out instead, without a file", async () => {
  const w = pdfWorld({ pdf: null });
  await sendSignedConfirmations(asha(), w.deps, { now: NOW });
  assert.equal(w.sends[0].templateName, AGREEMENT_SIGNED_TEMPLATE);
  assert.equal(w.sends[0].headerAttachmentId, undefined);
});

test("only a Document template approved and no PDF: not sent (never the sample file), counted as an attempt", async () => {
  const w = pdfWorld({ approved: [AGREEMENT_SIGNED_PDF_TEMPLATE], pdf: null });
  const r = await sendSignedConfirmations(asha(), w.deps, { now: NOW });
  assert.equal(r.failed, 1);
  assert.equal(w.sends.length, 0);
  assert.match(w.saves[0].fields.lastError, /signed PDF not found/);
  assert.equal(w.saves[0].fields.attempts, 1);
});

test("Odoo cannot be read for the PDF: not sent now, tried again on the next run", async () => {
  const w = pdfWorld({ pdf: new Error("timeout") });
  const r = await sendSignedConfirmations(asha(), w.deps, { now: NOW });
  assert.equal(r.failed, 1);
  assert.equal(w.sends.length, 0);
  assert.equal(w.saves[0].fields.sentAt, null);
});

test("the existing template changed to a Document header carries the PDF too", async () => {
  const w = pdfWorld({ approved: [AGREEMENT_SIGNED_TEMPLATE], headers: { [AGREEMENT_SIGNED_TEMPLATE]: "document" } });
  await sendSignedConfirmations(asha(), w.deps, { now: NOW });
  assert.equal(w.sends[0].templateName, AGREEMENT_SIGNED_TEMPLATE);
  assert.equal(w.sends[0].headerAttachmentId, 501);
});

test("only the text template approved: sent as before, the PDF is not looked up", async () => {
  const w = pdfWorld({ approved: [AGREEMENT_SIGNED_TEMPLATE] });
  await sendSignedConfirmations(asha(), w.deps, { now: NOW });
  assert.equal(w.sends[0].templateName, AGREEMENT_SIGNED_TEMPLATE);
  assert.equal(w.asked.length, 0);
});

test("signedAgreementPdf copies the signed agreement, not the certificate", async () => {
  const calls = [];
  const call = async (model, method, args, kwargs) => {
    calls.push({ model, method, args, kwargs });
    if (model === "sign.request") return [{ id: 412, state: "signed", completed_document_attachment_ids: [2937, 2936] }];
    if (model === "ir.attachment" && method === "read" && kwargs.fields.includes("name")) {
      return [
        { id: 2937, name: "Certificate of completion - 2026-12-06.pdf", mimetype: "application/pdf" },
        { id: 2936, name: "Tutor Engagement & Institution Policy Agreement .pdf", mimetype: "application/pdf" },
      ];
    }
    if (model === "ir.attachment" && method === "read") return [{ id: args[0][0], datas: "JVBERi0=" }];
    if (method === "create") return 9001;
    throw new Error("unexpected call");
  };
  assert.equal(await signedAgreementPdf(412, "Asha / K", call), 9001);
  assert.deepEqual(calls.find((c) => c.method === "read" && c.kwargs.fields.includes("datas")).args, [[2936]]);
  const made = calls.find((c) => c.method === "create").args[0];
  assert.deepEqual(made, { name: "Tutor Agreement (signed) - Asha K.pdf", datas: "JVBERi0=", mimetype: "application/pdf" });
  // Nothing written to the sign request or its own files
  assert.equal(calls.filter((c) => c.method !== "read" && c.method !== "create").length, 0);
});

test("signedAgreementPdf: nothing for an unsigned request or one without files", async () => {
  assert.equal(await signedAgreementPdf(null, "A", async () => { throw new Error("no call expected"); }), null);
  assert.equal(await signedAgreementPdf(5, "A", async () => [{ id: 5, state: "sent", completed_document_attachment_ids: [1] }]), null);
  assert.equal(await signedAgreementPdf(5, "A", async (m) => (m === "sign.request" ? [{ id: 5, state: "signed", completed_document_attachment_ids: [] }] : [])), null);
});
