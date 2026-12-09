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
    assert.match(r.messageBody, /Grade\(s\): \*3rd CBSE\*/);
  } finally { restore(); }
});

test("re_confirmation_v2: the parent's name, the sessions line, and nine variables at most", async () => {
  const restore = useRecorded([]);
  try {
    const r = await reconfirmRequirement({ ...lead, parentName: " Priya Sharma ", preferredTime: "Evening (5-7 PM)", daysPerWeek: 5, hoursPerDay: 1.5,
      planType: "x-plan", monthlyFees: 4500, wards: [{ classGrade: "8", curriculum: "CBSE" }] }, { dryRun: true });
    assert.deepEqual(r.templateVars, {
      "{{1}}": "Priya Sharma", "{{2}}": "8th CBSE", "{{6}}": "Evening (5-7 PM)",
      "{{7}}": "Five (5) Days a week, 1.5 Hr each", "{{8}}": "x-plan", "{{9}}": "4500",
    });
    assert.match(r.messageBody, /^Hello \*Priya Sharma,\*/);
    assert.match(r.messageBody, /Sessions: \*Five \(5\) Days a week, 1\.5 Hr each\*/);
    // {{3}}–{{5}} come from the Odoo lead; nothing at {{10}} or above
    assert.ok(Object.keys(r.templateVars).every((k) => Number(k.replace(/\D/g, "")) <= 9));
    const noName = await reconfirmRequirement({ ...lead, parentName: "" }, { dryRun: true });
    assert.equal(noName.templateVars["{{1}}"], "Parent");
    assert.equal(noName.templateVars["{{7}}"], "—");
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
