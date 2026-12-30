// The day 15 and day 24 reminders to an assigned tutor. Everything is a stand-in; no message can go out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkTutorDayReminders, daysSince, dueReminder } from "../utils/tutorDayReminders.js";
import ParentEnquiry from "../models/ParentEnquiry.js";

const ASSIGNED = new Date("2027-01-01T06:00:00Z");
const lead = (over = {}) => ({ _id: "L1", status: "Enrolled", assignedTutorId: "T1", tutorAssignedAt: ASSIGNED, wards: [{ studentName: "Anya" }], ...over });

function world(leads, { reply = () => ({ success: true }), minutes = 11 * 60, hasClass = false } = {}) {
  const w = { sent: [], clock: new Date("2027-01-16T05:30:00Z"), minutes };
  w.deps = {
    now: () => new Date(w.clock), today: () => w.clock.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), minutes: () => w.minutes,
    leads: async () => leads, hasClass: async () => hasClass,
    tutor: async () => ({ name: " Asha ", phone: "9000000001", whatsapp: "9000000002" }),
    send: async (o) => { w.sent.push(o); return reply(o); },
    claim: async (l, f, s) => { l[f] = s; return true; }, save: async (l, f, s) => { l[f] = s; },
  };
  w.run = async (date) => { if (date) w.clock = new Date(date); return checkTutorDayReminders(w.deps); };
  return w;
}

test("days are counted by the date in India", () => {
  assert.equal(daysSince(ASSIGNED, "2027-01-16"), 15);
  assert.equal(daysSince(new Date("2027-01-01T20:00:00Z"), "2027-01-16"), 14); // already 2 Jan in India
});

test("day 15 and day 24 go once each, with the tutor's and the student's name", async () => {
  const w = world([lead()]);
  for (let day = 1; day <= 60; day += 1) for (const hour of ["05", "07"]) await w.run(new Date(Date.UTC(2027, 0, day, Number(hour), 30)));
  assert.deepEqual(w.sent.map((s) => s.templateName), ["tutor_attendance_reminder_15_days", "tutor_billing_reminder_24_days"]);
  assert.deepEqual(w.sent[0].templateVars, { "{{1}}": "Asha", "{{2}}": "Anya" });
  assert.equal(w.sent[0].phoneNumber, "9000000002");
  assert.equal(w.sent[0].forceTemplate, true);
});

test("not at night, not for ended or old students, not before classes started", async () => {
  for (const minutes of [9 * 60 + 59, 19 * 60]) { const w = world([lead()], { minutes }); await w.run(); assert.equal(w.sent.length, 0); }
  for (const over of [{ status: "Rejected" }, { status: "Demo Cancelled" }, { assignedTutorId: null }, { tutorAssignedAt: null }, { status: "Demo Scheduled" },
    { tutorAssignedAt: new Date("2026-12-28T06:00:00Z") }, { tutorAssignedAt: new Date("2026-10-01T06:00:00Z") }]) {
    const w = world([lead(over)]); await w.run(); assert.equal(w.sent.length, 0, JSON.stringify(over));
  }
  const started = world([lead({ status: "Demo Scheduled" })], { hasClass: true });
  await started.run();
  assert.equal(started.sent.length, 1);
});

test("a new tutor starts again", () => {
  const old = { assignedAt: new Date("2026-12-01T06:00:00Z"), at: new Date("2026-12-16T06:00:00Z"), tries: 1, result: "sent" };
  assert.equal(dueReminder(lead({ tutorReminder15: old }), "2027-01-16").day, 15);
  assert.equal(dueReminder(lead({ tutorReminder15: { ...old, assignedAt: ASSIGNED } }), "2027-01-16"), null);
  assert.equal(dueReminder(lead({ tutorReminder15: { ...old, assignedAt: ASSIGNED, result: "sending" } }), "2027-01-16"), null);
});

test("a template that is not approved yet is tried hourly, and goes once approved", async () => {
  let approved = false;
  const w = world([lead()], { reply: () => (approved ? { success: true } : { success: false, failureReason: "Template Deleted or Inactive" }) });
  for (const h of ["04:30", "04:31", "05:31", "06:31", "07:31", "08:31"]) await w.run(`2027-01-16T${h}:00Z`);
  assert.equal(w.sent.length, 5);
  approved = true;
  await w.run("2027-01-17T05:30:00Z");
  await w.run("2027-01-17T07:30:00Z");
  assert.equal(w.sent.length, 6);
});

test("other failures stop after three tries, and one problem does not stop the next student", async () => {
  const w = world([lead()], { reply: () => ({ success: false, failureReason: "Timeout" }) });
  for (const h of ["04", "05", "06", "07", "08"]) await w.run(`2027-01-16T${h}:30:00Z`);
  assert.equal(w.sent.length, 3);
  const two = world([lead({ _id: "bad" }), lead({ _id: "L2" })]);
  const claim = two.deps.claim;
  two.deps.claim = async (l, f, s) => { if (l._id === "bad") throw new Error("database"); return claim(l, f, s); };
  assert.deepEqual(await two.run(), { sent: 1, failed: 0 });
});

test("taken by another server: nothing is sent; off switch works", async () => {
  const w = world([lead()]);
  w.deps.claim = async () => false;
  await w.run();
  assert.equal(w.sent.length, 0);
  process.env.TUTOR_DAY_REMINDERS = "off";
  const off = world([lead()]);
  await off.run();
  delete process.env.TUTOR_DAY_REMINDERS;
  assert.equal(off.sent.length, 0);
});

test("the enquiry has a place to save both", () => {
  const doc = new ParentEnquiry({ parentName: "A", phone: "1", tutorReminder15: { assignedAt: ASSIGNED, at: ASSIGNED, tries: 1, result: "sent", reason: "" } });
  assert.equal(doc.tutorReminder15.result, "sent");
  assert.equal(doc.tutorReminder24, null);
});
