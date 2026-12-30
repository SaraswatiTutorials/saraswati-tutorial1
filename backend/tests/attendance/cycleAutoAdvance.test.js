// Automatic package cycles (a cycle ends only when all its classes are marked):
// POST /api/attendance/mark and the daily rollover, with every model and external service mocked. No MongoDB
// connection, Odoo call or real WhatsApp message can happen.
import { test, describe, mock, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

const modulePath = (rel) => new URL(`../../${rel}`, import.meta.url).href;

// ── In-memory stores ──────────────────────────────────────────────
let logs = [];
let leads = new Map();
let whatsappSent = [];

const matches = (doc, q) =>
  Object.entries(q).every(([key, cond]) => {
    if (key === "$or") return cond.some((sub) => matches(doc, sub));
    const value = key.split(".").reduce((v, part) => v?.[part], doc);
    if (cond && typeof cond === "object" && !Array.isArray(cond)) {
      if ("$exists" in cond) return cond.$exists ? value !== undefined : value === undefined;
      if ("$nin" in cond) return !cond.$nin.includes(value);
      if ("$in" in cond) return cond.$in.includes(value);
      if ("$gt" in cond) return value != null && value > cond.$gt;
      if ("$ne" in cond) return value !== cond.$ne;
    }
    return cond === null ? value == null : String(value) === String(cond);
  });

class Query {
  constructor(rows, single) { this.rows = rows; this.single = single; }
  sort() { this.rows = [...this.rows].sort((a, b) => a.date.localeCompare(b.date)); return this; }
  select() { return this; }
  lean() { return this; }
  then(resolve, reject) { return Promise.resolve(this.single ? this.rows[0] || null : this.rows).then(resolve, reject); }
}

let nextId = 1;
class FakeAttendance {
  constructor(doc) { Object.assign(this, doc); this._id = `att-${nextId++}`; }
  async save() { if (!logs.includes(this)) logs.push(this); return this; }
  static find(q) { return new Query(logs.filter((l) => matches(l, q)), false); }
  static findOne(q) { return new Query(logs.filter((l) => matches(l, q)), true); }
  static async exists(q) { return logs.some((l) => matches(l, q)) ? { _id: 1 } : null; }
  static async aggregate() { return []; }
  static async countDocuments(q) { return logs.filter((l) => matches(l, q)).length; }
  static async findById(id) { return logs.find((l) => l._id === id) || null; }
  static async findByIdAndDelete(id) { logs = logs.filter((l) => l._id !== id); }
}

class FakeParentEnquiry {
  static async findById(id) { return leads.get(String(id)) || null; }
  static find(q) { return new Query([...leads.values()].filter((l) => matches(l, q)), false); }
}

const tutor = { _id: "tutor-1", name: "Tutor One" };
const noop = async () => null;

before(() => {
  mock.module(modulePath("models/Attendance.js"), { defaultExport: FakeAttendance });
  mock.module(modulePath("models/ParentEnquiry.js"), { defaultExport: FakeParentEnquiry });
  mock.module(modulePath("models/Tutor.js"), { defaultExport: { findById: async () => tutor } });
  mock.module(modulePath("models/BroadcastLog.js"), { defaultExport: class {} });
  mock.module(modulePath("utils/odooService.js"), {
    namedExports: {
      updateLead: noop, syncAttendanceLogToOdoo: noop, syncLeadAttendanceSummaryToOdoo: noop,
      deleteOdooAttendanceLog: noop,
    },
  });
  mock.module(modulePath("utils/whatsappService.js"), {
    namedExports: {
      sendWhatsAppToTutor: async (opts) => { whatsappSent.push(opts); return { success: true }; },
    },
  });
  mock.module(modulePath("utils/broadcastService.js"), {
    namedExports: { broadcastService: {}, RETRYABLE_FAILURE_REASONS: [] },
  });
  mock.module(modulePath("utils/syncService.js"), { namedExports: { startSyncScheduler: noop } });
  mock.module(modulePath("middleware/authMiddleware.js"), {
    namedExports: { verifyToken: () => (req, res, next) => next() },
  });
  globalThis.fetch = async () => { throw new Error("Network access is disabled in tests"); };
});

// ── Helpers ───────────────────────────────────────────────────────
const fmt = (d) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const daysAgo = (n) => fmt(new Date(Date.now() - n * 86400000));

function makeLead(overrides = {}) {
  const lead = {
    _id: "lead-1",
    parentName: "Parent",
    phone: "9999999999",
    wards: [{ studentName: "Student" }],
    assignedTutorId: "tutor-1",
    status: "Enrolled",
    totalClasses: 12,
    completedClasses: 0,
    currentPackageCycle: 1,
    packageStatus: "active",
    packageHistory: [],
    packageAlertSentForTotal: 0,
    renewalReminderSentForTotal: 0,
    async save() { return this; },
    ...overrides,
  };
  leads.set(lead._id, lead);
  return lead;
}

// `count` logs on consecutive days from `startDate`
function addLogs(startDate, count, { cycle = 1, status = "Done" } = {}) {
  const start = new Date(`${startDate}T00:00:00Z`);
  for (let i = 0; i < count; i++) {
    const d = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    logs.push(new FakeAttendance({ parentEnquiryId: "lead-1", date: d, status, packageCycle: cycle }));
  }
}

let markHandler;
async function mark(date, status = "Done") {
  if (!markHandler) {
    const { default: router } = await import(modulePath("routes/attendanceRoutes.js"));
    const layer = router.stack.find((l) => l.route?.path === "/mark");
    markHandler = layer.route.stack[layer.route.stack.length - 1].handle;
  }
  const res = {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.payload = data; return this; },
  };
  const body = { parentEnquiryId: "lead-1", tutorId: "tutor-1", status, date, topicsCovered: "Algebra", missedReason: "Sick" };
  await markHandler({ body, headers: {} }, res);
  return res;
}

// Admin routes on /log/:logId
async function adminLog(method, logId, body = {}) {
  const { default: router } = await import(modulePath("routes/attendanceRoutes.js"));
  const layer = router.stack.find((l) => l.route?.path === "/log/:logId" && l.route.methods[method]);
  const handle = layer.route.stack[layer.route.stack.length - 1].handle;
  const res = {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.payload = data; return this; },
  };
  await handle({ params: { logId }, body, headers: {} }, res);
  return res;
}

async function adminAlerts() {
  const { default: router } = await import(modulePath("routes/attendanceRoutes.js"));
  const layer = router.stack.find((l) => l.route?.path === "/admin-alerts");
  let payload;
  await layer.route.stack.at(-1).handle({}, { status() { return this; }, json(data) { payload = data; } });
  return payload.alerts;
}

test("the admin is told a fee is payable from the billing date, with that month's class count", async () => {
  const assigned = (days) => new Date(Date.now() - days * 86400000);
  makeLead({ _id: "billed", requirementId: "REQ-1", tutorAssignedAt: assigned(35) });
  makeLead({ _id: "notyet", requirementId: "REQ-2", tutorAssignedAt: assigned(10) });
  makeLead({ _id: "noclasses", requirementId: "REQ-3", tutorAssignedAt: assigned(35) });
  for (const [id, days] of [["billed", 34], ["billed", 20], ["billed", 0], ["notyet", 5]]) {
    logs.push(new FakeAttendance({ parentEnquiryId: id, date: daysAgo(days), status: "Done", packageCycle: 1 }));
  }
  const alerts = await adminAlerts();
  assert.equal(alerts.length, 1);
  assert.match(alerts[0].id, /^payment-billed-\d{4}-\d{2}-\d{2}$/);
  assert.match(alerts[0].message, /REQ-1.*became payable on .*2 classes were done/);
});

let scheduler;
async function runRenewalReminderCheck() {
  scheduler ??= await import(modulePath("utils/reminderScheduler.js"));
  await scheduler.checkParentRenewalReminders();
}

beforeEach(() => {
  logs = [];
  leads = new Map();
  whatsappSent = [];
});

// ── Tests ─────────────────────────────────────────────────────────
describe("Cycle ends when all classes are done", () => {
  test("marking the 12th class starts Cycle 2", async () => {
    const lead = makeLead();
    addLogs(daysAgo(11), 11); // 11 done, month still running

    const res = await mark(fmt(new Date()));

    assert.equal(res.statusCode, 200);
    assert.equal(lead.currentPackageCycle, 2);
    assert.equal(lead.completedClasses, 0);
    assert.equal(lead.packageStatus, "active");
    assert.deepEqual(
      lead.packageHistory.map(({ cycle, totalClasses, completedClasses }) => ({ cycle, totalClasses, completedClasses })),
      [{ cycle: 1, totalClasses: 12, completedClasses: 12 }]
    );
    assert.equal(logs.at(-1).packageCycle, 1, "the 12th class belongs to Cycle 1");
    assert.equal(res.payload.message, "Attendance recorded successfully. Month 1 is now completed (12/12 classes)!");
    assert.equal(res.payload.updatedStudentCard.currentPackageCycle, 2);
    assert.equal(whatsappSent.length, 0, "marking attendance sends no WhatsApp itself");
  });

  test("the existing renewal reminder still goes out once for the completed cycle", async () => {
    const lead = makeLead();
    addLogs(daysAgo(11), 11);
    await mark(fmt(new Date()));

    await runRenewalReminderCheck();
    await runRenewalReminderCheck();

    assert.equal(whatsappSent.length, 1);
    assert.match(whatsappSent[0].messageBody, /All 12 classes of Month 1 for Student are complete \(12\/12\)/);
    assert.match(whatsappSent[0].messageBody, /tuition fee for Month 1 is now payable/);
    // Never without a template name: that would go out as the tuition-job invite
    assert.equal(whatsappSent[0].templateName, "parent_tuition_fee_due");
    assert.deepEqual(Object.values(whatsappSent[0].templateVars), ["Parent", "Student", "1", "12"]);
    assert.equal(lead.packageHistory[0].renewalReminderPending, false);
  });

  test("the next class after that is class 1 of Cycle 2", async () => {
    const lead = makeLead();
    addLogs(daysAgo(12), 11);
    await mark(daysAgo(1));
    const res = await mark(fmt(new Date()));

    assert.equal(lead.currentPackageCycle, 2);
    assert.equal(logs.at(-1).packageCycle, 2);
    assert.equal(res.payload.session.sessionNumber, 1);
    assert.equal(res.payload.package.completedClasses, 1);
  });

  test("a cycle already at 12/12 from before auto-advance doesn't get a 13th class", async () => {
    const lead = makeLead({ completedClasses: 12, packageStatus: "completed", renewalReminderSentForTotal: 12 });
    addLogs(daysAgo(14), 12);

    await mark(fmt(new Date()));
    await runRenewalReminderCheck();

    assert.equal(lead.currentPackageCycle, 2);
    assert.equal(logs.at(-1).packageCycle, 2);
    assert.equal(whatsappSent.length, 0, "the parent was already reminded for Cycle 1");
  });
});

describe("A cycle stays open until all its classes are marked", () => {
  test("a class more than a month after the first one still counts in Cycle 1", async () => {
    const lead = makeLead();
    addLogs("2026-01-05", 8);

    const res = await mark("2026-02-10");
    await runRenewalReminderCheck();

    assert.equal(lead.currentPackageCycle, 1);
    assert.equal(lead.packageHistory.length, 0, "nothing was closed");
    assert.equal(logs.at(-1).packageCycle, 1);
    assert.equal(res.payload.session.sessionNumber, 9);
    assert.equal(res.payload.package.completedClasses, 9);
    assert.equal(res.payload.message, "Attendance recorded successfully.");
    assert.equal(whatsappSent.length, 0, "no renewal reminder before the cycle is full");
  });

  test("the last class starts Cycle 2, however late it is marked", async () => {
    const lead = makeLead();
    addLogs("2026-01-05", 11);

    const res = await mark("2026-03-20");

    assert.equal(lead.currentPackageCycle, 2);
    assert.equal(lead.packageHistory[0].completedClasses, 12);
    assert.equal(logs.at(-1).packageCycle, 1);
    assert.equal(res.payload.message, "Attendance recorded successfully. Month 1 is now completed (12/12 classes)!");
  });

  test("editing an existing class doesn't change the cycle", async () => {
    const lead = makeLead();
    addLogs("2026-01-05", 8);

    await mark("2026-01-06", "Missed");

    assert.equal(lead.currentPackageCycle, 1);
    assert.equal(logs.length, 8);
  });
});

// Until 8 Dec 2026 a cycle also ended one month after its first class, so older
// students have earlier cycles that were closed with classes left
describe("Classes marked late for a month that was closed with classes left", () => {
  // Month 1 (5 Jan – 4 Feb) closed at `done`/12; Cycle 2 began on 10 Feb
  function closedShort(done) {
    const lead = makeLead({
      currentPackageCycle: 2,
      completedClasses: 1,
      packageHistory: [{ cycle: 1, totalClasses: 12, completedClasses: done }],
    });
    addLogs("2026-01-05", done, { cycle: 1 });
    addLogs("2026-02-10", 1, { cycle: 2 });
    return lead;
  }

  test("a class dated inside that month counts toward it", async () => {
    const lead = closedShort(8);

    const res = await mark("2026-01-20");

    assert.equal(res.statusCode, 200);
    assert.equal(logs.at(-1).packageCycle, 1);
    assert.equal(res.payload.session.sessionNumber, 9);
    assert.equal(lead.currentPackageCycle, 2);
    assert.equal(lead.completedClasses, 1, "Cycle 2's count is unchanged");
    assert.equal(lead.packageHistory[0].completedClasses, 9);
    assert.equal(res.payload.message, "Attendance recorded successfully. Counted in Month 1 (9/12 classes).");
  });

  test("a class dated after that month goes into the current cycle", async () => {
    const lead = closedShort(8);

    const res = await mark("2026-02-06");

    assert.equal(logs.at(-1).packageCycle, 2);
    assert.equal(res.payload.session.sessionNumber, 2);
    assert.equal(lead.completedClasses, 2);
    assert.equal(lead.packageHistory[0].completedClasses, 8, "Month 1's count is unchanged");
  });

  test("filling an earlier month to 12/12 doesn't start another cycle", async () => {
    const lead = closedShort(11);

    await mark("2026-01-20");

    assert.equal(lead.currentPackageCycle, 2);
    assert.equal(lead.packageHistory.length, 1);
    assert.equal(lead.packageHistory[0].completedClasses, 12);
  });

  test("re-marking an old record saved without a cycle keeps it in Cycle 1", async () => {
    const lead = makeLead({ currentPackageCycle: 2, packageHistory: [{ cycle: 1, totalClasses: 12, completedClasses: 5 }] });
    addLogs("2026-01-05", 5, { cycle: undefined });
    addLogs("2026-02-10", 1, { cycle: 2 });

    await mark("2026-01-06", "Missed");

    assert.equal(logs[1].packageCycle, 1);
    assert.equal(lead.packageHistory[0].completedClasses, 4);
    assert.equal(lead.completedClasses, 1, "Cycle 2's count is unchanged");
  });

  test("an earlier month that is already full doesn't take more classes", async () => {
    const lead = makeLead({ currentPackageCycle: 2, packageHistory: [{ cycle: 1, totalClasses: 12, completedClasses: 12 }] });
    addLogs("2026-01-01", 12, { cycle: 1 });
    addLogs("2026-01-20", 1, { cycle: 2 });

    await mark("2026-01-15");

    assert.equal(logs.at(-1).packageCycle, 2);
    assert.equal(lead.currentPackageCycle, 2);
  });
});

describe("Admin changes to a class in an ended month", () => {
  function endedMonth() {
    const lead = makeLead({
      currentPackageCycle: 2,
      packageHistory: [{ cycle: 1, totalClasses: 12, completedClasses: 8 }],
    });
    addLogs("2026-01-05", 8, { cycle: 1 });
    addLogs("2026-02-10", 1, { cycle: 2 });
    return lead;
  }

  test("changing a class to Missed lowers that month's count", async () => {
    const lead = endedMonth();
    const res = await adminLog("put", logs[0]._id, { status: "Missed", missedReason: "Student Unavailable" });

    assert.equal(res.statusCode, 200);
    assert.equal(lead.packageHistory[0].completedClasses, 7);
    assert.equal(lead.completedClasses, 0, "the current month is untouched");
  });

  test("deleting a class lowers that month's count", async () => {
    const lead = endedMonth();
    const res = await adminLog("delete", logs[0]._id);

    assert.equal(res.statusCode, 200);
    assert.equal(lead.packageHistory[0].completedClasses, 7);
  });

  test("deleting a class in Month 1 still counts records saved without a cycle", async () => {
    const lead = makeLead({ completedClasses: 5 });
    addLogs("2026-01-05", 5, { cycle: undefined });

    await adminLog("delete", logs[0]._id);

    assert.equal(lead.completedClasses, 4);
  });

  test("a future date is rejected", async () => {
    endedMonth();
    const res = await adminLog("put", logs[0]._id, { date: daysAgo(-1) });

    assert.equal(res.statusCode, 400);
    assert.equal(logs[0].date, "2026-01-05");
  });
});

describe("Class date checks", () => {
  test("a future date is rejected", async () => {
    makeLead();
    const res = await mark(daysAgo(-1));

    assert.equal(res.statusCode, 400);
    assert.equal(res.payload.message, "Attendance can't be marked for a future date.");
    assert.equal(logs.length, 0);
  });

  test("a date in another format is rejected", async () => {
    makeLead();
    const res = await mark("20/01/2026");

    assert.equal(res.statusCode, 400);
    assert.equal(logs.length, 0);
  });
});

describe("Daily rollover", () => {
  // The check runs once a day, so both students are checked in the same run
  test("moves on only a student whose classes are all marked, never one whose month has passed", async () => {
    const { checkMonthlyCycleRollover } = await import(modulePath("utils/reminderScheduler.js"));
    const waiting = makeLead();
    addLogs("2026-01-05", 6); // 6/12, first class long ago
    const full = makeLead({ _id: "lead-2" });
    for (let day = 1; day <= 12; day++) {
      logs.push(new FakeAttendance({
        parentEnquiryId: "lead-2", date: `2026-01-${String(day).padStart(2, "0")}`, status: "Done", packageCycle: 1,
      }));
    }

    await checkMonthlyCycleRollover();

    assert.equal(waiting.currentPackageCycle, 1);
    assert.equal(waiting.packageHistory.length, 0);
    assert.equal(full.currentPackageCycle, 2);
    assert.equal(full.packageHistory[0].completedClasses, 12);
    assert.equal(whatsappSent.length, 0);
  });
});

describe("Cycle dates shown to tutors, parents and admins", () => {
  test("a finished cycle shows its first and last class, an open one has no end date", async () => {
    const { computeCycleBreakdown } = await import(modulePath("routes/attendanceRoutes.js"));
    const lead = makeLead({
      currentPackageCycle: 2,
      packageHistory: [{ cycle: 1, totalClasses: 12, completedClasses: 12 }],
    });
    addLogs("2026-01-05", 12, { cycle: 1 });
    addLogs("2026-03-01", 3, { cycle: 2 });

    const [first, second] = computeCycleBreakdown(lead, logs);

    assert.equal(first.dateRangeDisplay, "Jan 5 – Jan 16");
    assert.equal(second.startDate, "2026-03-01");
    assert.equal(second.endDate, "");
    assert.equal(second.dateRangeDisplay, "From Mar 1");
    assert.equal(second.status, "Active");
  });

  test("a cycle with no class yet has no dates", async () => {
    const { computeCycleBreakdown } = await import(modulePath("routes/attendanceRoutes.js"));
    const lead = makeLead({
      currentPackageCycle: 2,
      packageHistory: [{ cycle: 1, totalClasses: 12, completedClasses: 12 }],
    });
    addLogs("2026-01-05", 12, { cycle: 1 });

    const [, second] = computeCycleBreakdown(lead, logs);

    assert.equal(second.startDate, "");
    assert.equal(second.dateRangeDisplay, "");
  });
});

/* ── The admin changes the month or the billing date by hand ── */

async function updateTuition(id, body) {
  const { default: router } = await import(modulePath("routes/attendanceRoutes.js"));
  const layer = router.stack.find((l) => l.route?.path === "/update-tuition/:id");
  const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(d) { this.payload = d; return this; } };
  await layer.route.stack.at(-1).handle({ params: { id }, body }, res);
  return res;
}
const addDone = (id, count, cycle) => {
  for (let i = 0; i < count; i++) logs.push(new FakeAttendance({ parentEnquiryId: id, date: daysAgo(40 - i - cycle * 10), status: "Done", packageCycle: cycle }));
};

test("the admin moves a student to Month 2 early, and back again", async () => {
  const lead = makeLead({ _id: "hand", totalClasses: 12 });
  addDone("hand", 5, 1);
  let res = await updateTuition("hand", { cycle: 2, totalClasses: 8, completedClasses: 5 });
  assert.equal(res.statusCode, 200);
  assert.deepEqual([lead.currentPackageCycle, lead.totalClasses, lead.completedClasses], [2, 8, 0]);
  assert.equal(lead.packageHistory.length, 1);
  assert.equal(lead.packageHistory[0].renewalReminderPending, false);

  res = await updateTuition("hand", { cycle: 1, totalClasses: 8, completedClasses: 0 });
  assert.equal(res.statusCode, 200);
  assert.deepEqual([lead.currentPackageCycle, lead.totalClasses, lead.completedClasses, lead.packageHistory.length], [1, 12, 5, 0]);
  assert.equal(whatsappSent.length, 0);
});

test("a full month can't be opened again, and months can't be skipped", async () => {
  const lead = makeLead({ _id: "full", totalClasses: 4, currentPackageCycle: 2, packageHistory: [{ cycle: 1, totalClasses: 4, completedClasses: 4 }] });
  addDone("full", 4, 1);
  assert.equal((await updateTuition("full", { cycle: 1 })).statusCode, 400);
  assert.equal((await updateTuition("full", { cycle: 4 })).statusCode, 400);
  assert.equal(lead.currentPackageCycle, 2);
});

test("saving the other details leaves the month and the billing date alone", async () => {
  const lead = makeLead({ _id: "same", totalClasses: 12 });
  assert.equal((await updateTuition("same", { cycle: 1, classDuration: "1 hour" })).statusCode, 200);
  assert.deepEqual([lead.currentPackageCycle, lead.classDuration, lead.billingOverride], [1, "1 hour", undefined]);
});

test("the billing date is saved from the same form; a past one is refused", async () => {
  const lead = makeLead({ _id: "bill", assignedTutorId: "tutor-1", tutorAssignedAt: new Date(Date.now() - 3 * 86400000) });
  assert.equal((await updateTuition("bill", { cycle: 2, nextBillingDate: daysAgo(2) })).statusCode, 400);
  assert.equal(lead.currentPackageCycle || 1, 1);
  const res = await updateTuition("bill", { nextBillingDate: daysAgo(-10) });
  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.studentCard.billingCycle.nextBillingDate, daysAgo(-10));
});
