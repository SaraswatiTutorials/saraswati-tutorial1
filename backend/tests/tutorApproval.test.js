// A tutor teaching an enrolled student is approved by themselves, once. No database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { approveTeachingTutors } from "../utils/tutorApproval.js";

function world(tutors, assigned) {
  const open = (t) => t.status === "pending" && !t.autoApprovedAt;
  return {
    tutorsOfEnrolledStudents: async () => assigned,
    waitingTutors: async (ids) => tutors.filter((t) => ids.includes(t._id) && open(t)),
    approve: async (id) => { const t = tutors.find((x) => x._id === id); if (!open(t)) return false; Object.assign(t, { status: "approved", autoApprovedAt: new Date() }); return true; },
  };
}

test("only a pending tutor whose student is enrolled is approved", async () => {
  const tutors = [
    { _id: "a", tutorCode: "TUT1", status: "pending" }, { _id: "b", tutorCode: "TUT2", status: "pending" },
    { _id: "c", tutorCode: "TUT3", status: "rejected" }, { _id: "d", tutorCode: "TUT4", status: "approved" },
  ];
  assert.deepEqual(await approveTeachingTutors(world(tutors, ["a", "c", "d", "a-partial-tutor"])), ["TUT1"]);
  assert.deepEqual(tutors.map((t) => t.status), ["approved", "pending", "rejected", "approved"]);
});

test("an admin who puts them back to pending has the last word", async () => {
  const tutors = [{ _id: "a", tutorCode: "TUT1", status: "pending" }];
  const deps = world(tutors, ["a"]);
  await approveTeachingTutors(deps);
  tutors[0].status = "pending";
  assert.deepEqual(await approveTeachingTutors(deps), []);
  assert.equal(tutors[0].status, "pending");
});

test("nobody enrolled: the tutors are not even looked up", async () => {
  const deps = { ...world([], []), waitingTutors: async () => { throw new Error("looked up"); } };
  assert.deepEqual(await approveTeachingTutors(deps), []);
});
