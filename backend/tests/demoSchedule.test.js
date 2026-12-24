// Demo scheduling (Panel 2 step 7): an Odoo template with a link, a page where
// the parent picks the day and time, the tutor confirming through Odoo.
// MongoDB and Odoo are in-memory stand-ins; nothing leaves this process.
import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import * as ds from "../utils/demoSchedule.js";
import { demoTimeRouter } from "../routes/demoTimeRoutes.js";
import { planMessage } from "../utils/odooInboundSync.js";

// 5 Dec 2026, 10:00 AM in India
const NOW = new Date("2026-12-05T04:30:00Z");

test("hourly one-hour slots from 7 AM to 9 PM", () => {
  assert.equal(ds.DEMO_SLOTS.length, 14);
  assert.deepEqual(ds.DEMO_SLOTS[0], { id: "07:00", title: "7:00 AM – 8:00 AM" });
  assert.deepEqual(ds.DEMO_SLOTS.at(-1), { id: "20:00", title: "8:00 PM – 9:00 PM" });
  assert.equal(ds.slotLabel("12:00"), "12:00 PM – 1:00 PM");
});

test("the days run two weeks from today, in India's time", () => {
  assert.deepEqual(ds.dateWindow(NOW), { minDate: "2026-12-05", maxDate: "2026-12-19" });
  assert.equal(ds.istToday(new Date("2026-12-05T23:00:00Z")), "2026-12-06");
  assert.equal(ds.dateLabel("2026-12-12"), "Sat, 12 Dec 2026");
  const days = ds.calendarDays(NOW);
  assert.equal(days.length, 15);
  // Today at 10 AM: noon is the first time with two hours' notice
  assert.deepEqual(days[0], { date: "2026-12-05", weekday: "Sat", day: 5, month: "Dec", today: true, slots: days[0].slots });
  assert.equal(days[0].slots[0], "12:00");
  assert.equal(days[1].slots.length, 14);
  // Late in the evening, today is left out
  assert.equal(ds.calendarDays(new Date("2026-12-05T14:30:00Z"))[0].date, "2026-12-06");
});

test("checkPick accepts a good pick and explains a bad one", () => {
  const ok = ds.checkPick({ date: "2026-12-12", slot: "17:00" }, NOW);
  assert.deepEqual(ok.pick, { date: "2026-12-12", slot: "17:00", dateLabel: "Sat, 12 Dec 2026", slotLabel: "5:00 PM – 6:00 PM" });
  assert.match(ds.checkPick({ slot: "17:00" }, NOW).error, /pick a date/);
  assert.match(ds.checkPick({ date: "2026-12-25", slot: "17:00" }, NOW).error, /between/);
  assert.match(ds.checkPick({ date: "2026-12-12", slot: "06:00" }, NOW).error, /pick a time/);
  assert.match(ds.checkPick({ date: "2026-12-05", slot: "11:00" }, NOW).error, /too soon/);
  assert.ok(ds.checkPick({ date: "2026-12-05", slot: "13:00" }, NOW).pick);
});

test("tutor answers are read as yes / no", () => {
  assert.equal(ds.tutorReplyIntent("Yes, I can"), "yes");
  assert.equal(ds.tutorReplyIntent("Need another time"), "no");
  assert.equal(ds.tutorReplyIntent("ok"), "yes");
  assert.equal(ds.tutorReplyIntent("I can't, busy"), "no");
  assert.equal(ds.tutorReplyIntent("🙂"), "");
});

/* ── The stand-ins ── */

const RECORD = {
  _id: "d1", token: "tok123456789", requirementId: "REQ-00500", leadId: "lead1", odooLeadId: 77,
  parentName: "Priya Sharma", parentPhone: "9811111111", studentName: "Aarav", studentClass: "8",
  tutorName: "Ravi Kumar", tutorPhone: "9822222222",
};
const LEAD = {
  _id: "lead1", requirementId: "REQ-00500", phone: "9811111111", parentName: "Priya Sharma", odooLeadId: 77,
  assignedTutor: "Ravi Kumar", assignedTutorId: "t1", wards: [{ studentName: "Aarav", classGrade: "8" }],
};

function world({ record = null, sendOk = true, sending = true, approved = true } = {}) {
  const log = { created: [], sends: [], notes: [], sent: [], asks: [], replies: [], notices: [], enquiry: [], picks: [] };
  let rec = record;
  const deps = {
    findTutor: async () => ({ id: "t1", name: "Ravi Kumar", tutorCode: "TUT0218", phone: "9822222222" }),
    findRecord: async () => rec,
    findById: async () => rec,
    findByToken: async (t) => (rec && rec.token === t ? rec : null),
    createRecord: async (row) => { rec = { ...row, _id: "d1", sends: [] }; log.created.push(row); return rec; },
    recordSend: async (r, s) => { r.sends.push(s); log.sends.push(s); },
    markOpened: async (r) => { r.openedAt = new Date(); },
    savePick: async (r, p) => { r.pick = p; r.status = "picked"; log.picks.push(p); },
    saveTutorAsk: async (r, a) => { r.tutorAsk = a; log.asks.push(a); },
    saveTutorReply: async (r, x) => { Object.assign(r, { status: x.status, tutorReply: x.reply }); log.replies.push(x); },
    saveParentNotice: async (r, n) => { log.notices.push(n); },
    setEnquiryDemo: async (id, p) => { log.enquiry.push({ id, p }); },
    isApproved: async () => approved,
    send: async (o) => { log.sent.push(o); return sendOk ? { success: true, messageId: 900 + log.sent.length, usedTemplate: true } : { success: false, failureReason: "Template Deleted or Inactive" }; },
    sendingEnabled: () => sending,
    note: async (id, t) => { log.notes.push(t); },
  };
  return { deps, log, get rec() { return rec; } };
}

/* ── Panel 2: sending the link ── */

test("needs a confirmed tutor and a phone", async () => {
  const w = world();
  assert.match((await ds.sendDemoCalendar({ ...LEAD, assignedTutor: "", assignedTutorId: null }, {}, w.deps)).reason, /step 6/);
  assert.match((await ds.sendDemoCalendar({ ...LEAD, phone: "" }, {}, w.deps)).reason, /no phone/);
});

test("dry run shows the message and the link, saves nothing", async () => {
  const w = world();
  const r = await ds.sendDemoCalendar(LEAD, { dryRun: true }, w.deps);
  assert.equal(r.ok, true);
  assert.equal(r.willSend, true);
  assert.equal(r.templateName, "demo_time_request");
  assert.match(r.link, /^https:\/\/saraswatitutorial\.com\/demo-time\/[\w-]{16}$/);
  assert.match(r.messagePreview, /Tutor \*Ravi Kumar\* is ready for \*Aarav\*'s demo class/);
  assert.equal(w.log.created.length + w.log.sent.length, 0);
});

test("a real send goes through Odoo: template, values and link button", async () => {
  const w = world();
  const r = await ds.sendDemoCalendar(LEAD, { dryRun: false }, w.deps);
  assert.equal(r.sent, true);
  const sent = w.log.sent[0];
  assert.equal(sent.templateName, "demo_time_request");
  assert.equal(sent.forceTemplate, true);
  assert.deepEqual(sent.templateVars, {
    "{{1}}": "Priya Sharma", "{{2}}": "Ravi Kumar", "{{3}}": "Aarav",
    button_dynamic_url_1: ds.linkFor(w.log.created[0].token),
  });
  assert.equal(w.log.sends[0].whatsappMessageId, "901");
  const again = await ds.sendDemoCalendar(LEAD, { dryRun: false }, w.deps);
  assert.equal(again.willSend, false);
  assert.match(again.reason, /Already sent/);
  assert.equal((await ds.sendDemoCalendar(LEAD, { dryRun: false, resend: true }, w.deps)).sent, true);
});

test("a template Meta has not approved yet is explained", async () => {
  const w = world({ sendOk: false, approved: false });
  assert.equal((await ds.sendDemoCalendar(LEAD, { dryRun: true }, w.deps)).templateApproved, false);
  const r = await ds.sendDemoCalendar(LEAD, { dryRun: false }, w.deps);
  assert.equal(r.sent, false);
  assert.match(r.failureReason, /isn't approved by Meta yet/);
});

/* ── The page ── */

async function call(app, method, path, body) {
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}
const appFor = (w) => express().use(express.json()).use("/api/demo-time", demoTimeRouter({ getDeps: async () => w.deps, now: () => NOW }));

test("the page loads with first names, the days and the times", async () => {
  const w = world({ record: { ...RECORD } });
  const r = await call(appFor(w), "GET", "/api/demo-time/tok123456789");
  assert.equal(r.status, 200);
  assert.equal(r.body.parentName, "Priya");
  assert.equal(r.body.studentClass, "8th");
  assert.equal(r.body.days.length, 15);
  assert.equal(r.body.slots.length, 14);
  assert.equal(JSON.stringify(r.body).includes("9811111111"), false);
  assert.ok(w.rec.openedAt);
  assert.equal((await call(appFor(w), "GET", "/api/demo-time/unknown-token-1")).status, 404);
  assert.equal((await call(appFor(w), "GET", "/api/demo-time/preview")).body.preview, true);
});

test("picking a time saves it and asks the tutor, class as 8th", async () => {
  const w = world({ record: { ...RECORD } });
  const bad = await call(appFor(w), "POST", "/api/demo-time/tok123456789", { date: "2026-12-12" });
  assert.equal(bad.status, 400);
  const r = await call(appFor(w), "POST", "/api/demo-time/tok123456789", { date: "2026-12-12", slot: "17:00" });
  assert.equal(r.status, 200);
  assert.equal(r.body.pick.slotLabel, "5:00 PM – 6:00 PM");
  const ask = w.log.sent[0];
  assert.equal(ask.templateName, "demo_time_tutor_confirm");
  assert.equal(ask.phoneNumber, "9822222222");
  assert.deepEqual(ask.templateVars, { "{{1}}": "Ravi", "{{2}}": "Priya Sharma", "{{3}}": "Aarav (8th)", "{{4}}": "Sat, 12 Dec 2026", "{{5}}": "5:00 PM – 6:00 PM" });
  assert.equal(w.rec.tutorAsk.messageId, "901");
});

test("a confirmed demo cannot be changed from the page; the preview saves nothing", async () => {
  const w = world({ record: { ...RECORD, status: "confirmed", pick: { dateLabel: "Sat, 12 Dec 2026", slotLabel: "5:00 PM – 6:00 PM" } } });
  const r = await call(appFor(w), "POST", "/api/demo-time/tok123456789", { date: "2026-12-13", slot: "17:00" });
  assert.equal(r.status, 409);
  assert.match(r.body.message, /already confirmed/);
  const p = await call(appFor(w), "POST", "/api/demo-time/preview", { date: "2026-12-13", slot: "17:00" });
  assert.equal(p.body.preview, true);
  assert.equal(w.log.picks.length + w.log.sent.length, 0);
});

test("with sending switched off, the tutor is not asked", async () => {
  const w = world({ sending: false });
  await ds.onParentPick({ ...RECORD }, ds.checkPick({ date: "2026-12-12", slot: "17:00" }, NOW).pick, w.deps);
  assert.equal(w.log.sent.length, 0);
  assert.equal(w.log.asks[0].status, "Not sent");
});

/* ── The tutor answers ── */

test("tutor yes: demo saved on the enquiry and the parent told by template", async () => {
  const pick = ds.checkPick({ date: "2026-12-12", slot: "17:00" }, NOW).pick;
  const w = world({ record: { ...RECORD, pick } });
  const r = await ds.handleTutorReply("d1", "yes", "Yes, I can", w.deps);
  assert.equal(r.outcome, "confirmed");
  assert.deepEqual(w.log.enquiry[0], { id: "lead1", p: pick });
  const told = w.log.sent[0];
  assert.equal(told.templateName, "demo_time_confirmed");
  assert.equal(told.phoneNumber, "9811111111");
  assert.deepEqual(told.templateVars, { "{{1}}": "Priya Sharma", "{{2}}": "Ravi Kumar", "{{3}}": "Sat, 12 Dec 2026", "{{4}}": "5:00 PM – 6:00 PM" });
  assert.equal(w.log.notices[0].status, "Sent");
});

test("tutor no: marked busy, nothing sent to the parent", async () => {
  const pick = ds.checkPick({ date: "2026-12-12", slot: "17:00" }, NOW).pick;
  const w = world({ record: { ...RECORD, pick } });
  assert.equal((await ds.handleTutorReply("d1", "no", "Need another time", w.deps)).outcome, "tutor_busy");
  assert.equal(w.log.replies[0].status, "tutor_busy");
  assert.equal(w.log.sent.length, 0);
  assert.equal(w.log.enquiry.length, 0);
});

test("Yes has priority on the demo time, in either order", async () => {
  const pick = ds.checkPick({ date: "2026-12-12", slot: "17:00" }, NOW).pick;
  const a = world({ record: { ...RECORD, pick, odooLeadId: 7 } });
  await ds.handleTutorReply("d1", "yes", "Yes, I can", a.deps);
  assert.equal((await ds.handleTutorReply("d1", "no", "Need another time", a.deps)).outcome, "kept_yes");
  assert.equal(a.rec.status, "confirmed");
  assert.match(a.log.notes.at(-1), /stays confirmed/);
  const b = world({ record: { ...RECORD, pick } });
  await ds.handleTutorReply("d1", "no", "Need another time", b.deps);
  assert.equal((await ds.handleTutorReply("d1", "yes", "Yes, I can", b.deps)).outcome, "confirmed");
  assert.equal(b.rec.status, "confirmed");
});

test("the inbound sync hands a tutor's tap on the demo time to demoSchedule", async () => {
  const deps = {
    findInvite: async () => null,
    findDemoAsk: async (id) => (id === 901 ? { _id: "d1", requirementId: "REQ-00500", leadId: "lead1", tutorId: "t1" } : null),
  };
  const plan = await planMessage({ id: 5, body: "<p>Yes, I can</p>", mobile_number: "+91 98222 22222", parent_id: [901, "x"], create_date: "2026-12-05 06:00:00" }, deps, NOW);
  assert.deepEqual(plan.demoReply, { id: "d1", intent: "yes", text: "Yes, I can" });
  assert.equal(plan.row.route, "tutor");
  assert.equal(plan.row.requirementId, "REQ-00500");
});
