// The agreement that goes by itself after full verification. Everything outside is
// in memory; no Odoo call or WhatsApp message can happen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { agreementAfterFullForm, fullFormTemplate, RETRY_AFTER_MINUTES } from "../utils/agreementAfterFullForm.js";
import { sendVerificationLinks, AGREEMENT_TEMPLATE, AGREEMENT_LINK, FULL_FORM_AGREEMENT_TEMPLATE } from "../utils/verificationLinks.js";

const tutor = { _id: "t1", name: "Asha" };
const sentOk = { ok: true, sent: 1, tutors: [{ agreement: { willSend: true, sent: true } }] };
const world = (answers = [sentOk], over = {}) => {
  const w = { calls: [], waits: [] };
  w.deps = {
    env: {}, sendingOn: () => true, wait: async (ms) => { w.waits.push(ms / 60000); }, sentRecently: async () => false,
    send: async (id) => { w.calls.push(id); const a = answers[w.calls.length - 1]; if (a instanceof Error) throw a; return a; },
    ...over,
  };
  return w;
};

test("full verification sends the agreement, from the shared agreement, with the Panel 2 record", async () => {
  const sent = [];
  const recorded = [];
  const linkDeps = {
    resolvePerson: async () => ({ id: "t1", source: "tutor", name: "Asha", phone: "9000000001", tutorCode: "TUT0001", fullyVerified: true }),
    readSigners: async () => ({ items: [], requests: [], partners: [] }),
    isApproved: async () => true, recentSends: async () => [],
    send: async (o) => { sent.push(o); return { success: true, messageId: "1", usedTemplate: true }; },
    record: async (r) => { recorded.push(r); },
  };
  const w = world([], { send: (tutorId) => sendVerificationLinks(null, { tutorId, kind: "agreement", once: true, dryRun: false, agreementTemplate: FULL_FORM_AGREEMENT_TEMPLATE }, linkDeps) });
  assert.deepEqual(await agreementAfterFullForm(tutor, w.deps), { sent: true });
  assert.deepEqual(sent.map((s) => [s.phoneNumber, s.templateName]), [["9000000001", "tutor_agreement4"]]);
  assert.deepEqual(sent[0].templateVars, { "{{1}}": "Asha", button_dynamic_url_1: AGREEMENT_LINK });
  assert.equal(sent[0].resId, 418);
  assert.deepEqual(recorded.map((r) => [r.personId, r.kind, r.status]), [["t1", "agreement", "Sent"]]);
});

test("tutor_agreement4 goes only when the tutor's own name can be put in it", async () => {
  const v = (name, field_type, line_type = "body") => ({ name, field_type, line_type });
  const pick = (t) => fullFormTemplate(async () => t);
  assert.equal(await pick({ vars: [v("{{1}}", "free_text"), v("{{1}}", "field", "button")] }), FULL_FORM_AGREEMENT_TEMPLATE);
  for (const t of [null, { vars: [] }, { vars: [v("{{1}}", "field")] }, { vars: [v("{{1}}", "free_text"), v("{{2}}", "free_text")] }]) {
    assert.equal(await pick(t), AGREEMENT_TEMPLATE);
  }
});

test("a double click sends it once", async () => {
  const w = world();
  const results = await Promise.all([agreementAfterFullForm(tutor, w.deps), agreementAfterFullForm(tutor, w.deps)]);
  assert.deepEqual(results.map((r) => r.sent), [true, false]);
  assert.equal(w.calls.length, 1);
});

test("somebody who signed, or got it as a partial tutor today, is not asked again", async () => {
  const signed = world([{ ok: true, sent: 0, tutors: [{ agreement: { needed: false, willSend: false, reason: "Signed" } }] }]);
  assert.deepEqual(await agreementAfterFullForm(tutor, signed.deps), { sent: false, why: "Signed" });
  assert.deepEqual([signed.calls.length, signed.waits], [1, []]);

  const recent = world([sentOk], { sentRecently: async (id) => id === "p1" });
  assert.equal((await agreementAfterFullForm({ ...tutor, fromPartialTutorId: "p1" }, recent.deps)).sent, false);
  assert.equal(recent.calls.length, 0);
});

test("Odoo down or a failed send is tried again, three times at most", async () => {
  const down = { ok: false, blocked: true, reason: "Could not check Odoo Sign" };
  const back = world([down, new Error("timeout"), sentOk]);
  assert.equal((await agreementAfterFullForm(tutor, back.deps)).sent, true);
  assert.deepEqual(back.waits, RETRY_AFTER_MINUTES);

  const failed = { ok: true, sent: 0, tutors: [{ agreement: { willSend: true, sent: false, failureReason: "Invalid Number" } }] };
  const never = world([failed, failed, failed]);
  assert.deepEqual(await agreementAfterFullForm(tutor, never.deps), { sent: false, why: "Invalid Number" });
  assert.equal(never.calls.length, 3);
});

test("nothing goes with sending off, or when it is switched off", async () => {
  for (const over of [{ sendingOn: () => false }, { env: { AUTO_AGREEMENT_ON_FULL_FORM: "off" } }]) {
    const w = world([sentOk], over);
    assert.equal((await agreementAfterFullForm(tutor, w.deps)).sent, false);
    assert.equal(w.calls.length, 0);
  }
});
