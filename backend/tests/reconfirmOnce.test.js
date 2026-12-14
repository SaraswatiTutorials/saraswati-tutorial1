// The parent re-confirmation goes once per enquiry. MongoDB is a stand-in.
import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { reconfirmRequirement } from "../utils/pipelineStages.js";

function useRecorded(rows) {
  const fake = {
    collection: () => ({
      find: (q) => {
        let out = rows.filter((r) => r.requirementId === q.requirementId && r.sent === q.sent);
        const c = { sort: () => c, limit: (n) => { out = out.slice(0, n); return c; }, next: async () => out[0] || null };
        return c;
      },
    }),
  };
  const before = Object.getOwnPropertyDescriptor(mongoose.connection, "db");
  Object.defineProperty(mongoose.connection, "db", { value: fake, configurable: true, writable: true });
  return () => (before ? Object.defineProperty(mongoose.connection, "db", before) : delete mongoose.connection.db);
}

const lead = { _id: "l1", phone: "9876543210", requirementId: "REQ-1", odooLeadId: 55, wards: [{ classGrade: "5" }] };

test("after one re-confirmation has gone out, it is refused — even when asked to resend", async () => {
  const restore = useRecorded([{ requirementId: "REQ-1", sent: true, sentAt: new Date("2026-11-20T10:00:00Z") }]);
  try {
    for (const options of [{ dryRun: true }, { dryRun: false }, { dryRun: false, resend: true }]) {
      const r = await reconfirmRequirement(lead, options);
      assert.equal(r.ok, false, JSON.stringify(options));
      assert.match(r.reason, /once per enquiry/);
    }
  } finally { restore(); }
});

test("a failed attempt does not count: it can be tried again (preview shown)", async () => {
  const restore = useRecorded([{ requirementId: "REQ-1", sent: false, failureReason: "Odoo down" }]);
  try {
    const r = await reconfirmRequirement(lead, { dryRun: true });
    assert.equal(r.ok, true);
    assert.deepEqual(r.buttons, ["Yes,Correct", "Change some details"]);
  } finally { restore(); }
});

test("an enquiry never re-confirmed can be sent (preview shown)", async () => {
  const restore = useRecorded([]);
  try {
    const r = await reconfirmRequirement(lead, { dryRun: true });
    assert.equal(r.ok, true);
    assert.equal(r.templateName, "re_confirmation_v2");
  } finally { restore(); }
});

test("the re-confirmation shows the class as an ordinal with the board ({{2}})", async () => {
  const restore = useRecorded([]);
  try {
    const r = await reconfirmRequirement({ ...lead, wards: [{ classGrade: "3", curriculum: "CBSE" }] }, { dryRun: true });
    assert.equal(r.templateVars["{{2}}"], "3rd CBSE");
    assert.match(r.messageBody, /Grade\(s\): 3rd CBSE\*/);
  } finally { restore(); }
});

test("re_confirmation_v2 (14 Dec 2026 wording): all ten values, each on its own line", async () => {
  const restore = useRecorded([]);
  try {
    const r = await reconfirmRequirement({ ...lead, parentName: " Priya Sharma ", area: "Bellandur", city: "Bangalore", preferredGender: "Female",
      classTimingSlot: "4:30 PM – 6:00 PM", preferredTime: "5 Days • 1.5 Hr (ADVANCE)", daysPerWeek: 5, hoursPerDay: 1.5, planType: "advance", monthlyFees: 4500,
      wards: [{ studentName: "Aarav ", classGrade: "8", curriculum: "CBSE", subjectsNeeded: ["Mathematics", "Science"] }] }, { dryRun: true });
    assert.deepEqual(r.templateVars, {
      "{{1}}": "Priya Sharma", "{{2}}": "8th CBSE", "{{3}}": "Mathematics, Science", "{{4}}": "Bellandur, Bangalore", "{{5}}": "Female",
      "{{6}}": "4:30 PM – 6:00 PM", // the class time, not the plan summary
      "{{7}}": "Five (5) Days a week, 1.5 Hr each", "{{8}}": "Advance Growth Plan", "{{9}}": "4500", "{{10}}": "Aarav",
    });
    assert.match(r.messageBody, /^Hi \*Mr\.\/Ms\. Priya Sharma!\*, Thanks for sharing \*Aarav's\* tutor preferences/);
    assert.match(r.messageBody, /Class Timing: 4:30 PM – 6:00 PM\*/);
    assert.match(r.messageBody, /Reply \*YES\*/);
  } finally { restore(); }
});

test("two children on one enquiry: both names, classes and all their subjects", async () => {
  const restore = useRecorded([]);
  try {
    const { templateVars: v } = await reconfirmRequirement({ ...lead, wards: [
      { studentName: "Aarav", classGrade: "8", curriculum: "CBSE", subjectsNeeded: ["Mathematics"] },
      { studentName: "Diya", classGrade: "5", curriculum: "ICSE", subjectsNeeded: ["Mathematics", "English"] }] }, { dryRun: true });
    assert.deepEqual([v["{{10}}"], v["{{2}}"], v["{{3}}"]], ["Aarav & Diya", "8th CBSE, 5th ICSE", "Mathematics, English"]);
  } finally { restore(); }
});

test("nothing is sent blank when the enquiry is missing details", async () => {
  const restore = useRecorded([]);
  try {
    const { templateVars: v } = await reconfirmRequirement({ ...lead, parentName: "", wards: [], preferredTime: "3 Days • 1 Hr (ELITE)" }, { dryRun: true });
    assert.equal(Object.keys(v).length, 10);
    assert.deepEqual([v["{{1}}"], v["{{6}}"], v["{{7}}"], v["{{10}}"]], ["Parent", "—", "—", "your child"]);
    assert.ok(Object.values(v).every((x) => x && x.trim()));
  } finally { restore(); }
});

import { sessionsLine } from "../utils/pipelineStages.js";

test("the Sessions line writes the days in words", () => {
  assert.equal(sessionsLine(5, 1.5), "Five (5) Days a week, 1.5 Hr each");
  assert.equal(sessionsLine("3", 1), "Three (3) Days a week, 1 Hr each");
  assert.equal(sessionsLine(1, 2), "One (1) Day a week, 2 Hr each");
  assert.equal(sessionsLine(7, 0), "Seven (7) Days a week");
  assert.equal(sessionsLine(0, 0), "—");
});
