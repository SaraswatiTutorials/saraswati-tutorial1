// Billing cycle: from the day the tutor is assigned to the same day next month.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addMonths, billingCycleOf, cardForTutor } from "../../utils/billingCycle.js";

const lead = { assignedTutorId: "t1", tutorAssignedAt: new Date("2026-12-24T10:00:00+05:30") };
const log = (date, status = "Done") => ({ date, status });

test("assigned on 24 Dec: billing is 24 Jan, and only that month's classes count", () => {
  const logs = [log("2026-12-23"), log("2026-12-24"), log("2027-01-05"), log("2027-01-10", "Missed"), log("2027-01-23"), log("2027-01-24")];
  assert.deepEqual(billingCycleOf(lead, logs, "2027-01-23"), {
    startDate: "2026-12-24", nextBillingDate: "2027-01-24", done: 3, missed: 1, previous: null,
  });
  const next = billingCycleOf(lead, logs, "2027-01-24");
  assert.deepEqual([next.startDate, next.nextBillingDate, next.done], ["2027-01-24", "2027-02-24", 1]);
  assert.equal(next.previous.done, 3);
});

test("the assign date is the India date, even just after midnight", () => {
  const late = { ...lead, tutorAssignedAt: new Date("2026-12-24T00:30:00+05:30") };
  assert.equal(billingCycleOf(late, [], "2026-12-24").startDate, "2026-12-24");
});

test("the 31st uses the last day of a short month and then returns to the 31st", () => {
  assert.deepEqual([1, 2, 3].map((n) => addMonths("2027-01-31", n)), ["2027-02-28", "2027-03-31", "2027-04-30"]);
});

test("no saved assign date: the first class starts it; no classes or no tutor: none", () => {
  assert.equal(billingCycleOf({ assignedTutorId: "t1" }, [log("2026-12-09"), log("2026-12-07")], "2026-12-24").nextBillingDate, "2027-01-07");
  assert.equal(billingCycleOf({ assignedTutorId: "t1" }, [], "2026-12-24"), null);
  assert.equal(billingCycleOf({ assignedTutorId: null }, [log("2026-12-07")], "2026-12-24"), null);
});

test("a tutor's card has the billing dates but no class counts", () => {
  const card = cardForTutor({
    studentName: "A", totalClasses: 12, completedClasses: 11, remainingClasses: 1, missedClasses: 2, packageHistory: [{}],
    cycles: [{ cycleNumber: 1, totalScheduled: 12, completedCount: 11, remainingCount: 1, missedCount: 2 }],
    billingCycle: billingCycleOf(lead, [log("2026-12-24")], "2026-12-25"),
  });
  assert.deepEqual(card, {
    studentName: "A", missedClasses: 2, cycles: [{ cycleNumber: 1, missedCount: 2 }],
    billingCycle: { startDate: "2026-12-24", nextBillingDate: "2027-01-24" },
  });
});

test("saving a new tutor on an enquiry saves the assign date; other saves leave it alone", async () => {
  const { default: ParentEnquiry } = await import("../../models/ParentEnquiry.js");
  const { default: mongoose } = await import("mongoose");
  // The real save(), with only the database write faked
  ParentEnquiry.collection.updateOne = async () => ({ acknowledged: true, matchedCount: 1, modifiedCount: 1 });
  ParentEnquiry.collection.findOne = async () => ({ _id: 1 });
  const runSaveHooks = (doc) => doc.save({ validateBeforeSave: false });
  const doc = ParentEnquiry.hydrate({ _id: new mongoose.Types.ObjectId(), assignedTutorId: null });
  await runSaveHooks(doc);
  assert.ok(!doc.tutorAssignedAt);

  const id = new mongoose.Types.ObjectId();
  doc.assignedTutorId = id;
  await runSaveHooks(doc);
  assert.ok(doc.tutorAssignedAt instanceof Date);

  const old = new Date("2026-01-01");
  const same = ParentEnquiry.hydrate({ _id: new mongoose.Types.ObjectId(), assignedTutorId: id, tutorAssignedAt: old });
  same.assignedTutorId = new mongoose.Types.ObjectId(String(id));
  await runSaveHooks(same);
  assert.equal(same.tutorAssignedAt.getTime(), old.getTime());

  same.assignedTutorId = null;
  await runSaveHooks(same);
  assert.equal(same.tutorAssignedAt, null);
});
