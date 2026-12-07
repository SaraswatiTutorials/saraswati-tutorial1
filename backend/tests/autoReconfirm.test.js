// New enquiries get the re-confirmation by themselves, once each.
// MongoDB and WhatsApp are stand-ins in memory.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sweepNewEnquiries, sendNowForNewEnquiry, skipReason, earliestCreated, AUTO_RECONFIRM_SOURCE } from "../utils/autoReconfirm.js";

const NOW = new Date("2026-11-30T12:00:00Z");
const ready = (id, extra = {}) => ({ requirementId: id, phone: "9876543210", odooLeadId: 501, createdAt: new Date("2026-11-30T10:00:00Z"), ...extra });

function world({ leads = [], attempts = {}, invited = [], sending = true, env = {}, result = { sent: true } } = {}) {
  const sent = [];
  return {
    sent,
    deps: {
      env,
      sendingEnabled: () => sending,
      newEnquiries: async (since) => leads.filter((l) => l.createdAt >= since),
      findLead: async (id) => leads.find((l) => l.requirementId === id) || null,
      attempts: async (id) => attempts[id] || [],
      invited: async (id) => invited.includes(id),
      reconfirm: async (lead) => { sent.push(lead.requirementId); return result; },
    },
  };
}

test("a new enquiry that has synced to Odoo gets the re-confirmation", async () => {
  const w = world({ leads: [ready("REQ-1")] });
  const r = await sweepNewEnquiries(w.deps, NOW);
  assert.equal(r.sent, 1);
  assert.deepEqual(w.sent, ["REQ-1"]);
});

test("never twice: an enquiry already re-confirmed (by hand or automatically) is skipped", async () => {
  const w = world({ leads: [ready("REQ-1")], attempts: { "REQ-1": [{ sent: true, sentAt: NOW }] } });
  await sweepNewEnquiries(w.deps, NOW);
  assert.deepEqual(w.sent, []);
});

test("not synced to Odoo yet, demo, tutor confirmed or tutors already invited: skipped", async () => {
  const w = world({
    leads: [ready("A", { odooLeadId: null }), ready("B", { isDemoRecord: true }), ready("C", { assignedTutor: "X" }), ready("D"), ready("E", { phone: "" })],
    invited: ["D"],
  });
  const r = await sweepNewEnquiries(w.deps, NOW);
  assert.deepEqual(w.sent, []);
  assert.equal(r.skipped.length, 5);
});

test("old enquiries are never messaged: only those since the start date and the last 48 hours", async () => {
  assert.equal(earliestCreated(NOW, {}).toISOString(), "2026-11-30T00:00:00.000Z");
  assert.equal(earliestCreated(new Date("2026-12-10T12:00:00Z"), {}).toISOString(), "2026-12-08T12:00:00.000Z");
  const w = world({ leads: [ready("OLD", { createdAt: new Date("2026-11-29T23:00:00Z") }), ready("NEW")] });
  await sweepNewEnquiries(w.deps, NOW);
  assert.deepEqual(w.sent, ["NEW"]);
});

test("a failed try is retried after 30 minutes, and given up after 3", () => {
  const fail = (min) => ({ sent: false, sentAt: new Date(NOW.getTime() - min * 60000) });
  assert.match(skipReason(ready("R"), [fail(10)], false, NOW), /recently/);
  assert.equal(skipReason(ready("R"), [fail(40)], false, NOW), "");
  assert.match(skipReason(ready("R"), [fail(200), fail(150), fail(100)], false, NOW), /Panel 2/);
});

test("nothing goes when Panel 2 sending is off or AUTO_RECONFIRM=off", async () => {
  const off = world({ leads: [ready("REQ-1")], sending: false });
  assert.match((await sweepNewEnquiries(off.deps, NOW)).skipped, /sending is off/);
  const disabled = world({ leads: [ready("REQ-1")], env: { AUTO_RECONFIRM: "off" } });
  assert.match((await sweepNewEnquiries(disabled.deps, NOW)).skipped, /off/);
  assert.deepEqual([...off.sent, ...disabled.sent], []);
});

test("sent the moment the enquiry syncs, not at the next sweep", async () => {
  const w = world({ leads: [ready("REQ-1")] });
  assert.equal(await sendNowForNewEnquiry("REQ-1", w.deps, NOW), "sent");
  assert.deepEqual(w.sent, ["REQ-1"]);
});

test("the instant send keeps the sweep's rules", async () => {
  const w = world({
    leads: [ready("A", { odooLeadId: null }), ready("B"), ready("OLD", { createdAt: new Date("2026-11-29T23:00:00Z") })],
    attempts: { B: [{ sent: true, sentAt: NOW }] },
  });
  assert.match(await sendNowForNewEnquiry("A", w.deps, NOW), /Odoo/);
  assert.match(await sendNowForNewEnquiry("B", w.deps, NOW), /already/);
  assert.match(await sendNowForNewEnquiry("OLD", w.deps, NOW), /too old/);
  assert.match(await sendNowForNewEnquiry("NOPE", w.deps, NOW), /not found/);
  const off = world({ leads: [ready("REQ-1")], sending: false });
  assert.match(await sendNowForNewEnquiry("REQ-1", off.deps, NOW), /sending is off/);
  assert.deepEqual([...w.sent, ...off.sent], []);
});

test("the instant send and a sweep at the same moment send once, not twice", async () => {
  const w = world({ leads: [ready("REQ-1")] });
  let release;
  const gate = new Promise((r) => { release = r; });
  const slowReconfirm = w.deps.reconfirm;
  w.deps.reconfirm = async (lead) => { await gate; return slowReconfirm(lead); };
  const instant = sendNowForNewEnquiry("REQ-1", w.deps, NOW);
  await new Promise((r) => setImmediate(r));
  const sweep = sweepNewEnquiries(w.deps, NOW);
  await new Promise((r) => setImmediate(r));
  release();
  const [a, s] = await Promise.all([instant, sweep]);
  assert.equal(a, "sent");
  assert.equal(s.sent, 0);
  assert.deepEqual(w.sent, ["REQ-1"]);
});

test("the automatic send is marked as automatic", () => {
  assert.match(AUTO_RECONFIRM_SOURCE, /^automatic/);
});
