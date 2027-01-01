import test from "node:test";
import assert from "node:assert/strict";
import { findFloods, fileKind, groupFiles, slotState, slotOrder, slotGroup, dayLabel, timeLabel, tutorCard, parentCard, humanInteraction, markFiles, markReferral, referralStart, lateReferrals, readAll } from "../utils/humanInteraction.js";

const at = (min) => new Date(Date.UTC(2026, 11, 20, 10, min));
const msg = (id, phone, dir, min, text = "") => ({ id, phone, dir, at: at(min), text });

test("4 messages in a row with nothing from us is a flood; 3 is not", () => {
  const floods = findFloods([
    msg(1, "9000000001", "in", 1, "a"), msg(2, "9000000001", "in", 2, "b"), msg(3, "9000000001", "in", 3, "c"), msg(4, "9000000001", "in", 4, "d"),
    msg(5, "9000000002", "in", 1), msg(6, "9000000002", "in", 2), msg(7, "9000000002", "in", 3),
  ]);
  assert.equal(floods.length, 1);
  assert.equal(floods[0].phone, "9000000001");
  assert.equal(floods[0].count, 4);
  assert.deepEqual(floods[0].texts, ["b", "c", "d"]); // the newest three
});

test("the count keeps going up until we write, and starts again after", () => {
  const before = [1, 2, 3, 4, 5, 6].map((i) => msg(i, "9000000001", "in", i));
  assert.equal(findFloods(before)[0].count, 6);
  assert.deepEqual(findFloods([...before, msg(7, "9000000001", "out", 7)]), []);
  const again = [...before, msg(7, "9000000001", "out", 7), ...[8, 9, 10, 11].map((i) => msg(i, "9000000001", "in", i))];
  assert.equal(findFloods(again)[0].count, 4);
});

test("messages are ordered by id, whatever order they come in", () => {
  const rows = [msg(5, "9000000001", "out", 5), msg(1, "9000000001", "in", 1), msg(2, "9000000001", "in", 2), msg(3, "9000000001", "in", 3), msg(4, "9000000001", "in", 4)];
  assert.deepEqual(findFloods(rows), []);
});

test("screenshots and PDFs are files; voice notes, videos, stickers and web pages are not", () => {
  assert.equal(fileKind("image/jpeg"), "image");
  assert.equal(fileKind("image/png"), "image");
  assert.equal(fileKind("application/pdf"), "pdf");
  assert.equal(fileKind("", "fees.PDF"), "pdf");
  assert.equal(fileKind("application/vnd.openxmlformats-officedocument.wordprocessingml.document"), "document");
  assert.equal(fileKind("image/webp"), null);
  assert.equal(fileKind("audio/ogg"), null);
  assert.equal(fileKind("video/mp4"), null);
  assert.equal(fileKind("text/html"), null);
});

test("files are one row per person, checked ones apart", () => {
  const f = (id) => [{ id, name: `${id}.jpg`, mimetype: "image/jpeg", kind: "image" }];
  const rows = groupFiles([
    { id: 1, phone: "9000000001", at: at(1), files: f(11) },
    { id: 2, phone: "9000000001", at: at(5), files: f(12) },
    { id: 3, phone: "9000000002", at: at(3), files: f(13) },
    { id: 4, phone: "9000000002", at: at(4), files: [] },
  ], new Map([[3, { doneAt: at(9), doneBy: "Panel 2", note: "Fee receipt" }]]));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].phone, "9000000001");
  assert.equal(rows[0].done, false);
  assert.deepEqual(rows[0].messages.map((m) => m.id), [2, 1]); // newest first
  assert.equal(rows[1].done, true);
  assert.equal(rows[1].note, "Fee receipt");
});

test("the slot says where the demo is, with the day and time on their own", () => {
  const now = new Date("2026-12-23T06:00:00Z");
  assert.equal(slotState({ status: "Fees Finalized" }, null, now).label, "No demo time yet");
  assert.equal(slotState({ status: "Demo Scheduled" }, null, now).label, "Demo booked, no time");
  const picked = slotState({}, { status: "picked", pick: { date: "2026-12-24", dateLabel: "Thu, 24 Dec", slotLabel: "5:00 PM – 6:00 PM" } }, now);
  assert.deepEqual([picked.key, picked.day, picked.time], ["picked", "Thu, 24 Dec", "5:00 PM – 6:00 PM"]);
  const saved = slotState({ demoDate: "2026-07-23", demoTime: "17:00" }, null, now);
  assert.deepEqual([saved.key, saved.day, saved.time], ["confirmed", "Thu, 23 Jul", "5:00 PM"]);
  assert.equal(slotState({ demoDate: "2025-07-23", demoTime: "4 PM" }, null, now).day, "Wed, 23 Jul 2025");
  assert.equal(slotState({ demoDate: "2026-12-26", demoTime: "4 PM" }, null, now).time, "4 PM");
});

test("dates and times read like people write them", () => {
  assert.equal(dayLabel("2026-12-25", new Date("2026-12-23T06:00:00Z")), "Fri, 25 Dec");
  assert.equal(dayLabel("next week"), "next week");
  assert.equal(timeLabel("09:30"), "9:30 AM");
  assert.equal(timeLabel("12:00"), "12:00 PM");
  assert.equal(timeLabel("00:15"), "12:15 AM");
});

test("slots are grouped: upcoming, no demo time, past", () => {
  const now = new Date("2026-12-23T20:00:00Z"); // 24 Dec early morning in India
  const g = (date) => slotGroup({ state: { date } }, now);
  assert.deepEqual([g("2026-12-24"), g("2026-12-23"), g(""), g("2027-01-02")], ["upcoming", "past", "nodate", "upcoming"]);
});

test("tutor and parent cards carry the numbers and main details", () => {
  const t = tutorCard({ name: "Asha", tutorCode: "TUT0009", phone: "9000000003", whatsapp: "9000000003", area: "Whitefield", city: "Bangalore", status: "approved", odooAgreement: { status: "signed" } });
  assert.equal(t.phone, "9000000003");
  assert.equal(t.whatsapp, ""); // same number, shown once
  assert.equal(t.area, "Whitefield, Bangalore");
  assert.equal(t.agreementSigned, true);
  const p = tutorCard({ name: "Ravi", whatsapp: "9000000004", location: { area: "HSR", city: "Bangalore" } });
  assert.equal(p.status, "partial");
  assert.equal(p.phone, "9000000004");
  assert.equal(tutorCard(null, { name: "Kiran" }).found, false);

  const parent = parentCard({ parentName: "Meena", phone: "9000000005", whatsapp: "919000000006", wards: [{ studentName: "Anya", classGrade: "7", curriculum: "CBSE", subjectsNeeded: ["Maths", "Science"] }] });
  assert.equal(parent.whatsapp, "919000000006");
  assert.deepEqual(parent.students, [{ name: "Anya", grade: "7", board: "CBSE", subjects: "Maths, Science" }]);
});

function fakeDeps(over = {}) {
  const saved = [];
  return {
    saved,
    now: () => at(30),
    chosenLeads: async () => [{ _id: "L1", parentName: "Meena", phone: "9000000005", status: "Demo Scheduled", assignedTutorId: "T1", assignedTutor: "Asha" }],
    recentChoices: async () => [],
    leadsByIds: async () => [],
    demosFor: async () => [],
    tutorRecord: async () => ({ name: "Asha", tutorCode: "TUT0009", phone: "9000000003", status: "approved" }),
    inbound: async () => [
      ...[1, 2, 3, 4].map((i) => ({ id: i, phone: "9000000003", number: "919000000003", at: at(i), text: `hi ${i}`, mailId: null })),
      { id: 5, phone: "9000000005", number: "919000000005", at: at(5), text: "", mailId: 50 },
    ],
    outbound: async () => [],
    attachments: async () => new Map([[50, [{ id: 500, name: "receipt.pdf", mimetype: "application/pdf", size: 1000 }]]]),
    people: async (phones) => new Map(phones.map((p) => [p, p === "9000000003" ? { who: "tutor", name: "Asha", code: "TUT0009" } : { who: "parent", name: "Meena" }])),
    checked: async () => new Map(),
    referralContacts: async () => [],
    handled: async () => new Map(),
    setHandled: async (...args) => { saved.push(args); },
    setChecked: async (...args) => { saved.push(args); },
    ...over,
  };
}

test("the page gets slots, files and floods, with who each person is", async () => {
  const r = await humanInteraction({}, fakeDeps());
  assert.deepEqual(r.counts, { referrals: 0, slots: 1, files: 1, checked: 0, floods: 1 });
  assert.equal(r.slots[0].tutor.name, "Asha");
  assert.equal(r.floods[0].person.who, "tutor");
  assert.equal(r.files[0].person.name, "Meena");
  assert.equal(r.files[0].messages[0].files[0].kind, "pdf");
  assert.equal(r.error, "");
});

test("an Odoo without message links still counts messages, and says files could not be read", async () => {
  const d = fakeDeps({ inbound: async (since, withMail) => { if (withMail) throw new Error("Invalid field mail_message_id"); return []; } });
  const r = await humanInteraction({}, d);
  assert.match(r.error, /Files from Odoo/);
  assert.equal(r.counts.slots, 1);
});

test("Odoo down: the green slots still show", async () => {
  const r = await humanInteraction({}, fakeDeps({ inbound: async () => { throw new Error("timeout"); } }));
  assert.equal(r.counts.slots, 1);
  assert.match(r.error, /WhatsApp from Odoo: timeout/);
});

test("marking files checked keeps only real message ids", async () => {
  const d = fakeDeps();
  assert.equal((await markFiles({ ids: [] }, d)).ok, false);
  const r = await markFiles({ ids: [5, "5", "x", -1, 7], done: true, note: " seen ", by: "Panel 2" }, d);
  assert.deepEqual(r, { ok: true, count: 2 });
  assert.deepEqual(d.saved[0], [[5, 7], true, "seen", "Panel 2"]);
});

test("slots: upcoming demos first, then picks with no date, then past demos", () => {
  const slot = (id, date, chosenAt = "2026-12-01") => ({ id, state: { date }, chosenAt });
  const rows = [slot("past-old", "2026-07-23"), slot("none-old", "", "2026-12-01"), slot("soon", "2026-12-24"), slot("later", "2026-12-30"),
    slot("past-new", "2026-12-20"), slot("none-new", "", "2026-12-22"), slot("today", "2026-12-23")];
  const order = rows.sort(slotOrder(new Date("2026-12-23T06:00:00Z"))).map((s) => s.id);
  assert.deepEqual(order, ["today", "soon", "later", "none-new", "none-old", "past-new", "past-old"]);
});

/* ── Chose referrals, no screenshot in 24 hours ──────────────────────────── */

const H = 3600000;
const NOW = new Date("2026-12-20T10:30:00Z");
const ago = (h) => new Date(NOW - h * H);
const tapped = (h, button, on = "options") => ({ at: ago(h), button, on });
const CID = "64b000000000000000000001";
const chose = (h, over = {}) => ({ _id: CID, phone: "9000000003", name: "Asha", outcome: "chose_referral", taps: [tapped(h, "Verify via Referrals")], ...over });
const sent = (h, kind, text = "") => ({ phone: "9000000003", at: ago(h), text, files: kind ? [{ kind }] : [] });
const late = (c, m = []) => lateReferrals([c], m, { now: NOW, since: ago(720) });

test("referrals: listed from 24 hours after the tap, not before", () => {
  assert.equal(late(chose(23.9)).length, 0);
  assert.equal(late(chose(24)).length, 1);
  assert.equal(late(chose(721)).length, 0, "older than the messages that were read");
});

test("referrals: a picture or PDF after the tap takes them off, also a late one", () => {
  assert.equal(late(chose(30), [sent(20, "image")]).length, 0);
  assert.equal(late(chose(30), [sent(20, "pdf")]).length, 0);
  assert.equal(late(chose(30), [sent(1, "image")]).length, 0);
  assert.equal(late(chose(30), [sent(31, "image")]).length, 1, "sent before they chose referrals");
  assert.equal(late(chose(30), [{ ...sent(20, "image"), phone: "9000000009" }]).length, 1, "somebody else's picture");
  assert.deepEqual(late(chose(30), [sent(29.9, null, "Verify via Referrals"), sent(20, null, "I will send tomorrow")])[0].texts, ["I will send tomorrow"]);
});

test("referrals: tapping again does not restart the 24 hours, paying in between does", () => {
  assert.deepEqual(referralStart(chose(30, { taps: [tapped(30, "Verify via Referrals"), tapped(2, "Verify via Referrals")] })), ago(30));
  assert.deepEqual(referralStart(chose(0, { outcome: "will_complete", taps: [tapped(30, "Verify via Referrals"), tapped(29, "I’ll Complete", "referral")] })), ago(30));
  assert.deepEqual(referralStart(chose(0, { taps: [tapped(50, "Verify via Referrals"), tapped(40, "Switch to ₹500 Option", "referral"), tapped(5, "Verify Via Referrals!", "payment")] })), ago(5));
  assert.equal(referralStart(chose(30, { outcome: "chose_paid" })), null);
  assert.equal(referralStart(chose(30, { outcome: "payment_done" })), null);
});

test("referrals: on the page until marked done; nobody is listed when files cannot be read", async () => {
  const over = { now: () => NOW, referralContacts: async () => [chose(30)] };
  const open = await humanInteraction({}, fakeDeps(over));
  assert.equal(open.counts.referrals, 1);
  assert.equal(open.referrals[0].person.code, "TUT0009");
  const key = open.referrals[0].key;
  const done = await humanInteraction({}, fakeDeps({ ...over, handled: async () => new Map([[key, { doneAt: NOW, note: "Called" }]]) }));
  assert.deepEqual([done.counts.referrals, done.referrals[0].done, done.referrals[0].note], [0, true, "Called"]);
  const blind = await humanInteraction({}, fakeDeps({ ...over, attachments: async () => { throw new Error("no access"); } }));
  assert.equal(blind.counts.referrals, 0);
  assert.match(blind.error, /Files from Odoo/);

  const d = fakeDeps();
  assert.deepEqual(await markReferral({ key, note: " Called ", by: "Panel 1" }, d), { ok: true });
  assert.deepEqual(d.saved[0], [key, true, "Called", "Panel 1"]);
  assert.equal((await markReferral({ key: "file:5" }, d)).ok, false);
});

/* ── Nobody waits for Odoo once there is an answer ───────────────────────── */

test("an old answer is given at once and read again behind it; a failed read waits a minute", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1e12 });
  t.mock.method(console, "error", () => {});
  const tick = () => new Promise((r) => setImmediate(r));
  let reads = 0, finish;
  const load = () => { reads += 1; return new Promise((ok, no) => { finish = { ok, no }; }); };

  const first = Promise.all([readAll({}, null, load), readAll({}, null, load)]); // two panels at once: one read
  finish.ok({ n: 1 });
  assert.deepEqual(await first, [{ n: 1 }, { n: 1 }]);
  assert.equal(reads, 1);

  t.mock.timers.tick(2 * 60000);
  await readAll({}, null, load);
  assert.equal(reads, 1); // still new enough

  t.mock.timers.tick(60000);
  assert.deepEqual(await readAll({}, null, load), { n: 1 }); // does not wait for the new read
  await readAll({}, null, load);
  assert.equal(reads, 2);
  finish.no(new Error("Odoo down"));
  await tick();
  assert.deepEqual(await readAll({}, null, load), { n: 1 }); // the old answer stays
  assert.equal(reads, 2);

  t.mock.timers.tick(60000);
  await readAll({}, null, load);
  assert.equal(reads, 3);
  finish.ok({ n: 2 });
  await tick();
  assert.deepEqual(await readAll({}, null, load), { n: 2 });

  const asked = readAll({ fresh: true }, null, load); // "Check now" does wait
  finish.ok({ n: 3 });
  assert.deepEqual(await asked, { n: 3 });
});
