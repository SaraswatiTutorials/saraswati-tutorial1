// Panel 2's tutor verification: the Excel list, and which template each button
// sends. MongoDB and Odoo are in-memory stand-ins; nothing leaves this process.
import { test } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import * as flow from "../utils/verificationFlow.js";
import { contactsFromFile, contactsFromRows, FileError } from "../utils/excelContacts.js";
import { planMessage } from "../utils/odooInboundSync.js";

const PHONE = "9811111111";

/** A small world with one person (or the given ones) on the list. */
function world({ people = [{ _id: "c1", phone: PHONE, name: "Ravi", first: "new" }], sendingOn = true, reply = () => ({ success: true }) } = {}) {
  const w = { contacts: people.map((p) => ({ sendStatus: "", outcome: "", taps: [], ...p })), jobs: [], sent: [], stopReason: "", clock: new Date("2026-12-12T06:00:00Z") };
  const contact = (id) => w.contacts.find((c) => c._id === id) || null;
  const waiting = (j) => j.status === "queued" || j.status === "sending";
  w.deps = {
    now: () => new Date(w.clock), wait: async () => {}, kick: () => {}, sendingOn: () => sendingOn,
    send: async (o) => { const r = reply(o, w); if (r.success) { w.sent.push(o); return { ...r, messageId: 500 + w.sent.length }; } return r; },
    findJobByMessage: async (id) => w.jobs.find((j) => j.messageId === id) || null,
    findContact: async (id) => contact(id),
    findMessagedContact: async (phone, since) => w.contacts.find((c) => c.phone === phone && c.sentAt >= since) || null,
    updateContact: async (id, change) => { Object.assign(contact(id), change.$set); if (change.$push) contact(id).taps.push(...change.$push.taps.$each); },
    updateJob: async (id, set) => Object.assign(w.jobs.find((j) => j._id === id), set),
    recentReplies: async (id) => w.jobs.filter((j) => j.contactId === id && j.kind === "reply"),
    hasWaitingJob: async (id) => w.jobs.some((j) => j.contactId === id && waiting(j)),
    createJobs: async (jobs) => { for (const j of jobs) if (!w.jobs.some((x) => x.key === j.key)) w.jobs.push({ _id: `j${w.jobs.length}`, status: "queued", messageId: "", ...j }); },
    claimJob: async () => { const j = w.jobs.filter((x) => x.status === "queued").sort((a, b) => a.priority - b.priority)[0]; if (j) j.status = "sending"; return j || null; },
    failStale: async () => {},
    knownPhones: async (phones) => w.contacts.filter((c) => phones.includes(c.phone)).map((c) => c.phone),
    addContacts: async (rows) => { rows.forEach((r) => w.contacts.push({ _id: `n${w.contacts.length}`, first: "new", sendStatus: "", taps: [], ...r })); return rows.length; },
    newContacts: async (limit) => w.contacts.filter((c) => c.first === "new").slice(0, limit || undefined),
    markQueued: async (ids) => w.contacts.forEach((c) => { if (ids.includes(c._id) && c.first === "new") c.first = "queued"; }),
    dropQueuedFirst: async () => {
      const drop = w.jobs.filter((j) => j.status === "queued" && j.kind === "first");
      w.jobs = w.jobs.filter((j) => !drop.includes(j));
      drop.forEach((j) => { contact(j.contactId).first = "new"; });
      return drop.length;
    },
    setStopReason: async (r) => { w.stopReason = r; },
  };
  let inboundId = 9000;
  /** Taps a button on the message with this id, and returns the templates sent because of it. */
  w.tap = async (replyTo, text, { last10 = PHONE, later = 5 * 60000 } = {}) => {
    w.clock = new Date(w.clock.getTime() + later);
    const before = w.sent.length;
    const m = await flow.matchReply({ replyTo, last10, text }, w.deps);
    if (m) await flow.recordTap({ ...m, text, at: new Date(w.clock), inboundOdooMessageId: ++inboundId }, w.deps);
    await flow.runQueue(w.deps);
    return w.sent.slice(before).map((s) => s.templateName);
  };
  return w;
}
const started = async (options) => { const w = world(options); await flow.queueFirst({}, w.deps); await flow.runQueue(w.deps); return w; };

test("the first message goes once, with the person's name", async () => {
  const w = world({ people: [{ _id: "a", phone: PHONE, name: "Ravi", first: "new" }, { _id: "b", phone: "9822222222", name: "", first: "new" }] });
  assert.equal((await flow.queueFirst({}, w.deps)).queued, 2);
  assert.equal((await flow.queueFirst({}, w.deps)).queued, 0);
  await flow.runQueue(w.deps);
  assert.deepEqual(w.sent.map((s) => [s.templateName, s.templateVars["{{1}}"], s.forceTemplate]), [["utility_verification", "Ravi", true], ["utility_verification", "Tutor", true]]);
  assert.equal((await flow.queueFirst({}, w.deps)).queued, 0);
});

test("every button sends its own template", async () => {
  const cases = [
    ["first", "Yeah! Proceed", ["verification_2"]], ["first", "No", []],
    ["options", "Option 1st (Paid)", ["verification_4th"]], ["options", "Verify via Referrals", ["verification_referral_3"]],
    ["referral", "Switch to ₹500 Option", ["verification_4th"]], ["referral", "I’ll Complete", []],
    ["payment", "Payment Done!", []], ["payment", "Verify Via Referrals!", ["verification_referral_3"]],
  ];
  for (const [on, text, expected] of cases) {
    const w = world({ people: [{ _id: "c1", phone: PHONE, name: "Ravi", first: "sent" }] });
    w.jobs.push({ _id: "old", key: "old", contactId: "c1", template: on, kind: "manual", status: "sent", messageId: "77" });
    assert.deepEqual(await w.tap(77, text), expected, `${on}: ${text}`);
    assert.equal(w.contacts[0].lastButton.length > 0, true);
  }
});

test("going back sends the earlier template again, as often as they like", async () => {
  const w = await started();
  assert.deepEqual(await w.tap(501, "Yeah! Proceed"), ["verification_2"]);
  assert.deepEqual(await w.tap(502, "Verify via Referrals"), ["verification_referral_3"]);
  assert.deepEqual(await w.tap(503, "Switch to ₹500 Option"), ["verification_4th"]);
  // Quickly back and forth: each is a new message's button, so none is taken for a double tap
  assert.deepEqual(await w.tap(504, "Verify Via Referrals!", { later: 5000 }), ["verification_referral_3"]);
  assert.deepEqual(await w.tap(505, "Switch to ₹500 Option", { later: 5000 }), ["verification_4th"]);
  assert.deepEqual(await w.tap(502, "Option 1st (Paid)", { later: 5000 }), ["verification_4th"]);
  assert.equal(w.contacts[0].outcome, "chose_paid");
  assert.equal(w.contacts[0].taps.length, 6);
});

test("a double tap is answered once, the same button later is answered again", async () => {
  const w = await started();
  assert.equal((await w.tap(501, "Yeah! Proceed")).length, 1);
  assert.equal((await w.tap(501, "Yeah! Proceed", { later: 3000 })).length, 0);
  assert.equal((await w.tap(501, "Yeah! Proceed", { later: 120000 })).length, 1);
});

test("the same incoming message is never answered twice", async () => {
  const w = await started();
  const tap = { contactId: "c1", on: "first", onMessageId: "501", button: flow.buttonFor("first", "Yeah! Proceed"), text: "Yeah! Proceed", at: new Date(w.clock), inboundOdooMessageId: 1 };
  await flow.recordTap(tap, w.deps); await flow.recordTap(tap, w.deps);
  await flow.runQueue(w.deps);
  assert.equal(w.sent.length, 2);
});

test("a phone that keeps tapping by itself is stopped", async () => {
  const w = await started();
  let sent = 0;
  for (let i = 0; i < 25; i += 1) sent += (await w.tap(501, "Yeah! Proceed")).length;
  assert.equal(sent, 15);
  assert.match(w.contacts[0].failureReason, /taps in a day/);
});

test("ordinary text is kept for a person and sends nothing", async () => {
  const w = await started();
  assert.deepEqual(await w.tap(501, "sir what is this"), []);
  assert.equal(w.contacts[0].lastText, "sir what is this");
});

test("without Odoo's link only a clear button from somebody on the list counts", async () => {
  const w = await started();
  assert.equal(await flow.matchReply({ replyTo: null, last10: PHONE, text: "No" }, w.deps), null);
  assert.equal(await flow.matchReply({ replyTo: null, last10: "9899999999", text: "Yeah! Proceed" }, w.deps), null);
  assert.equal(await flow.matchReply({ replyTo: 1, last10: PHONE, text: "Interested" }, w.deps), null);
  assert.deepEqual(await w.tap(null, "Verify via Referrals"), ["verification_referral_3"]);
});

test("a tap while sending is off is shown as failed, not lost", async () => {
  const w = await started();
  w.deps.sendingOn = () => false;
  assert.deepEqual(await w.tap(501, "Yeah! Proceed"), []);
  assert.equal(w.contacts[0].outcome, "proceed");
  assert.match(w.contacts[0].failureReason, /switched off/);
});

test("answers to taps go before first messages", async () => {
  const w = await started();
  w.contacts.push({ _id: "b", phone: "9822222222", name: "B", first: "new", taps: [] });
  await flow.queueFirst({}, w.deps);
  assert.deepEqual(await w.tap(501, "Yeah! Proceed"), ["verification_2", "utility_verification"]);
});

test("stops after five failures in a row; wrong numbers do not count", async () => {
  const people = Array.from({ length: 9 }, (_, i) => ({ _id: `p${i}`, phone: `981111111${i}`, name: `P${i}`, first: "new" }));
  const w = await started({ people, reply: () => ({ success: false, failureReason: "Server Error" }) });
  assert.equal(w.contacts.filter((c) => c.first === "failed").length, 5);
  assert.equal(w.contacts.filter((c) => c.first === "new").length, 4);
  assert.match(w.stopReason, /Server Error/);
  const v = await started({ people: people.map((p) => ({ ...p })), reply: () => ({ success: false, failureReason: "Invalid Number" }) });
  assert.equal(v.contacts.filter((c) => c.first === "failed").length, 9);
  assert.equal(v.stopReason, "");
});

test("sending by hand: one at a time, only known messages", async () => {
  const w = await started();
  assert.equal((await flow.sendOne({ contactId: "c1", template: "constructor" }, w.deps)).ok, false);
  assert.equal((await flow.sendOne({ contactId: "c1", template: "payment" }, w.deps)).ok, true);
  assert.equal((await flow.sendOne({ contactId: "c1", template: "payment" }, w.deps)).ok, false);
});

test("importing twice adds nobody twice, and a check adds nobody", async () => {
  const w = world();
  const list = contactsFromRows([{ row: 1, cells: ["Name", "Phone Number"] }, { row: 2, cells: ["Ravi", PHONE] }, { row: 3, cells: ["Asha", "+91 98222 22222"] }]);
  assert.deepEqual((({ fresh, already, added }) => ({ fresh, already, added }))(await flow.importContacts(list, { preview: true }, w.deps)), { fresh: 1, already: 1, added: 0 });
  assert.equal((await flow.importContacts(list, { preview: false }, w.deps)).added, 1);
  assert.equal((await flow.importContacts(list, { preview: false }, w.deps)).added, 0);
});

/* ── Reading files ───────────────────────────────────────────────────────── */

test("CSV: any column order, heading words, repeats and bad numbers", () => {
  const r = contactsFromFile(Buffer.from('\uFEFFS.No,Mobile No.,Tutor Name\n1,9811111111,"Kumar, Ravi"\n2,12345,Bad\n3,+91-9811111111,Again\n4,9822222222,Asha\n'));
  assert.deepEqual(r.contacts.map((c) => [c.name, c.phone]), [["Kumar, Ravi", PHONE], ["Asha", "9822222222"]]);
  assert.equal(r.repeated, 1);
  assert.equal(r.problems.length, 1);
});

test("a Name heading is trusted, whatever is under it", () => {
  assert.equal(contactsFromFile(Buffer.from("name,phone\nP0,9811111111\n")).contacts[0].name, "P0");
});

test("a broken or wrong file says so instead of crashing", () => {
  for (const b of [Buffer.alloc(0), Buffer.from("PK\x03\x04 not really a zip"), Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.from("hello\nworld\n"), zlib.deflateRawSync("x")]) {
    assert.throws(() => contactsFromFile(b), (e) => e instanceof FileError && e.message.length > 10);
  }
});

/* ── The reply reader hands taps over ────────────────────────────────────── */

const inboundDeps = (over) => new Proxy(over, { get: (t, k) => (k in t ? t[k] : async () => null), has: () => true });
const MESSAGE = { id: 42, mobile_number: "+919811111111", body: "<p>Yeah! Proceed</p>", parent_id: [501, "x"], create_date: "2026-12-12 06:00:00" };

test("the reply reader recognises a verification tap and keeps other schedulers off it", async () => {
  const asked = [];
  const plan = await planMessage(MESSAGE, inboundDeps({ findVerification: async (q) => { asked.push(q); return { contactId: "c1", on: "first", onMessageId: "501", button: flow.buttonFor("first", q.text) }; } }));
  assert.deepEqual(asked, [{ replyTo: 501, last10: PHONE, text: "Yeah! Proceed" }]);
  assert.equal(plan.verification.inboundOdooMessageId, 42);
  assert.equal(plan.row.route, "tutor");
  assert.ok(plan.row.replyAppliedAt);
  assert.equal(plan.row.replyOutcome, "verification_recorded");
});
