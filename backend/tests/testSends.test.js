// Panel 2's Testing page: every pipeline message to a test parent / test tutor
// number. Odoo and MongoDB are in-memory stand-ins; nothing leaves this process.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as ts from "../utils/testSends.js";
import * as demoSchedule from "../utils/demoSchedule.js";
import * as tutorFeedback from "../utils/tutorFeedback.js";
import { autoShortlistAndInvite } from "../utils/autoPipeline.js";

const INPUT = { parentPhone: "+91 98111 11111", parentName: "Test Parent", tutorPhone: "98222 22222", tutorName: "Test Tutor" };

function world({ testLead = { _id: "lead-demo", requirementId: "REQ-DEMO-01", odooLeadId: 962 }, sendOk = true } = {}) {
  const log = { sent: [], inserts: [], updates: [], feedbacks: [], logs: [] };
  const deps = {
    reconfirmTemplate: "re_confirmation_v2",
    selectionTemplate: "demo_confirmation_tutor",
    demo: demoSchedule,
    feedback: tutorFeedback,
    testLead: async () => testLead,
    chooseInvite: async () => ({ templateName: "tutor_broadcast_v7", buildVars: (name, lead, ward) => ({ free_text_1: name, free_text_3: ward.classGrade, req: lead.requirementId }) }),
    broadcastMessage: (name) => `Invite for ${name}`,
    buildOptions: async (lead, tutors) => ({ templateName: "tutor_options_for_parent", templateVars: { "{{5}}": tutors[0].name }, messageBody: "Options", offered: tutors }),
    verification: async ({ phone, name, dryRun }) => ({
      ok: true, phone, name, willCreate: true,
      templates: { profile: { name: "tutor_profile_login", approved: true }, agreement: { name: "tutor_agreement4", approved: true } },
      messages: { profile: "Login link", agreement: "Agreement" },
      ...(dryRun ? {} : { profile: { sent: true }, agreement: { sent: true } }),
    }),
    isApproved: async () => true,
    send: async (o) => { log.sent.push(o); return sendOk ? { success: true, messageId: 700 + log.sent.length } : { success: false, failureReason: "Template Deleted or Inactive" }; },
    insert: async (coll, doc) => { log.inserts.push({ coll, doc }); },
    update: async (coll, filter, change) => { log.updates.push({ coll, filter, change }); },
    createFeedback: async (row) => { log.feedbacks.push(row); },
    latest: async () => null,
    log: async (row) => { log.logs.push(row); },
    recentLog: async () => [],
  };
  return { deps, log };
}

test("needs a valid number for whoever gets the message", async () => {
  const w = world();
  assert.match((await ts.testSend("reconfirm", { ...INPUT, parentPhone: "123" }, w.deps)).reason, /test parent number/);
  assert.match((await ts.testSend("invite", { ...INPUT, tutorPhone: "" }, w.deps)).reason, /test tutor number/);
  assert.match((await ts.testSend("demo", { ...INPUT, tutorPhone: "" }, w.deps)).reason, /test tutor number/);
  assert.match((await ts.testSend("nope", INPUT, w.deps)).reason, /Unknown/);
});

test("a preview sends and saves nothing", async () => {
  const w = world();
  for (const m of ts.TEST_MESSAGES) {
    const r = await ts.testSend(m.key, INPUT, w.deps);
    assert.equal(r.ok, true, m.key);
    assert.equal(r.sent, false);
    assert.ok(r.messageBody, m.key);
    assert.equal(r.phone, m.to === "parent" ? "9811111111" : "9822222222");
  }
  assert.equal(w.log.sent.length + w.log.inserts.length + w.log.feedbacks.length + w.log.logs.length, 0);
});

test("re-confirmation: the test enquiry's Odoo lead, and a row marked isTest", async () => {
  const w = world();
  const r = await ts.testSend("reconfirm", { ...INPUT, dryRun: false }, w.deps);
  assert.equal(r.sent, true);
  assert.equal(w.log.sent[0].resId, 962);
  assert.equal(w.log.sent[0].phoneNumber, "9811111111");
  assert.equal(w.log.sent[0].forceTemplate, true);
  // The same ten values as a real one (reconfirmMessage.js), for the sample student
  const vars = w.log.sent[0].templateVars;
  assert.equal(Object.keys(vars).length, 10);
  assert.equal(vars["{{1}}"], "Test Parent");
  assert.equal(vars["{{7}}"], "Five (5) Days a week, 1 Hr each");
  assert.equal(vars["{{10}}"], "Aarav");
  assert.match(w.log.sent[0].messageBody, /^Hi \*Mr\.\/Ms\. Test Parent!\*/);
  const row = w.log.inserts[0];
  assert.equal(row.coll, "parent_reconfirmations");
  assert.equal(row.doc.requirementId, "TEST-SENDS");
  assert.equal(row.doc.isTest, true);
  assert.equal(row.doc.messageId, 701);
  assert.equal(w.log.logs[0].status, "Sent");
});

test("re-confirmation without a test Odoo lead is refused", async () => {
  const w = world({ testLead: null });
  assert.match((await ts.testSend("reconfirm", INPUT, w.deps)).reason, /No test enquiry/);
});

test("a test 'Yes,Correct' never shortlists or invites", async () => {
  const deps = {
    env: { AUTO_INVITE_ON_CONFIRM: "on" },
    findReconfirmation: async () => ({ _id: "r1", reply: "Yes,Correct", isTest: true, requirementId: "TEST-SENDS" }),
    claim: async () => { throw new Error("must not claim"); },
  };
  const r = await autoShortlistAndInvite("r1", deps);
  assert.equal(r.ran, false);
  assert.equal(r.reason, "test send");
});

test("invite and selected go to the tutor number with the real templates", async () => {
  const w = world();
  await ts.testSend("invite", { ...INPUT, dryRun: false }, w.deps);
  await ts.testSend("selected", { ...INPUT, dryRun: false }, w.deps);
  assert.equal(w.log.sent[0].templateName, "tutor_broadcast_v7");
  assert.deepEqual(w.log.sent[0].templateVars, { free_text_1: "Test Tutor", free_text_3: "8", req: "TEST-SENDS" });
  assert.equal(w.log.sent[1].templateName, "demo_confirmation_tutor");
  assert.equal(w.log.sent[1].templateVars.requirement_id, "TEST-SENDS");
  assert.ok(w.log.sent.every((s) => s.phoneNumber === "9822222222"));
});

test("top 3: the test tutor is option 1, and the offer is saved so a tap is recorded", async () => {
  const w = world();
  await ts.testSend("top3", { ...INPUT, dryRun: false }, w.deps);
  assert.equal(w.log.sent[0].templateVars["{{5}}"], "Test Tutor");
  const row = w.log.inserts[0];
  assert.equal(row.coll, "tutor_top3");
  assert.equal(row.doc.isTest, true);
  assert.equal(row.doc.messageId, 701);
  assert.equal(row.doc.tutors[0].choice, 1);
});

test("demo time: a test record with both numbers, made before the link goes out", async () => {
  const w = world();
  const r = await ts.testSend("demo", { ...INPUT, dryRun: false }, w.deps);
  const rec = w.log.inserts[0];
  assert.equal(rec.coll, "demo_schedules");
  assert.equal(rec.doc.isTest, true);
  assert.equal(rec.doc.leadId, null);
  assert.equal(rec.doc.tutorPhone, "9822222222");
  assert.equal(rec.doc.parentPhone, "9811111111");
  assert.equal(w.log.sent[0].templateName, "demo_time_request");
  assert.equal(w.log.sent[0].templateVars.button_dynamic_url_1, demoSchedule.linkFor(rec.doc.token));
  assert.equal(r.link, demoSchedule.linkFor(rec.doc.token));
  assert.equal(w.log.updates[0].change.$set.status, "sent");
});

test("a test demo confirmed by the tutor saves nothing on any enquiry", async () => {
  const pick = demoSchedule.checkPick({ date: "2026-12-12", slot: "17:00" }, new Date("2026-12-05T04:30:00Z")).pick;
  const record = { _id: "d1", leadId: null, pick, parentName: "Test Parent", parentPhone: "9811111111", tutorName: "Test Tutor" };
  let enquiryWrites = 0;
  const sent = [];
  const deps = {
    findById: async () => record, saveTutorReply: async () => {}, saveParentNotice: async () => {},
    setEnquiryDemo: async () => { enquiryWrites += 1; }, sendingEnabled: () => true,
    send: async (o) => { sent.push(o); return { success: true, messageId: 1 }; }, note: async () => {},
  };
  assert.equal((await demoSchedule.handleTutorReply("d1", "yes", "Yes, I can", deps)).outcome, "confirmed");
  assert.equal(enquiryWrites, 0);
  assert.equal(sent[0].templateName, "demo_time_confirmed");
  assert.equal(sent[0].phoneNumber, "9811111111");
});

test("feedback: a real form link on the test enquiry", async () => {
  const w = world();
  const r = await ts.testSend("feedback", { ...INPUT, dryRun: false }, w.deps);
  const fb = w.log.feedbacks[0];
  assert.equal(fb.leadId, "lead-demo");
  assert.equal(fb.requirementId, "TEST-SENDS");
  assert.equal(r.link, tutorFeedback.linkFor(fb.token));
  assert.equal(w.log.sent[0].templateVars.button_dynamic_url_1, r.link);
});

test("verification goes through the demo sender and is logged", async () => {
  const w = world();
  const r = await ts.testSend("verify", { ...INPUT, dryRun: false }, w.deps);
  assert.equal(r.sent, true);
  assert.equal(w.log.logs[0].key, "verify");
  assert.equal(w.log.logs[0].phone, "9822222222");
});

test("a template Meta has not approved is explained", async () => {
  const w = world({ sendOk: false });
  const r = await ts.testSend("selected", { ...INPUT, dryRun: false }, w.deps);
  assert.equal(r.sent, false);
  assert.match(r.failureReason, /isn't approved by Meta yet/);
  assert.equal(w.log.logs[0].status, "Failed");
});

test("recent sends say whether each one reached the phone, from Odoo's state", async () => {
  const w = world();
  w.deps.recentLog = async () => [
    { key: "demo", status: "Sent", whatsappMessageId: "4801" },
    { key: "demo", status: "Sent", whatsappMessageId: "wamid.OLD" }, // a calendar sent before Odoo kept a record of it
    { key: "selected", status: "Sent", whatsappMessageId: "4802" },
  ];
  w.deps.latest = async (coll) => (coll === "demo_schedules" ? { status: "sent", lastSentAt: new Date(), sends: [{ status: "Sent", whatsappMessageId: "4801" }] } : null);
  let asked;
  w.deps.deliveryStates = async (ids) => { asked = ids; return new Map([[4801, { state: "read", reason: "" }], [4802, { state: "error", reason: "131026 : Message undeliverable" }]]); };
  const o = await ts.testOverview(w.deps);
  assert.deepEqual(asked.sort(), [4801, 4801, 4802].sort());
  assert.deepEqual(o.recent.map((r) => r.delivery), ["read", "", "error"]);
  assert.equal(o.recent[2].deliveryError, "131026 : Message undeliverable");
  assert.equal(o.replies.demo.delivery, "read");

  // Odoo down: the page still loads, delivery just unknown
  w.deps.deliveryStates = async () => { throw new Error("Odoo down"); };
  const down = await ts.testOverview(w.deps);
  assert.equal(down.deliveryKnown, false);
  assert.equal(down.recent[0].delivery, "");
});
