// The call status and special note an admin sets on a parent lead.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCallUpdate, CALL_STATUSES, CALL_HISTORY_LIMIT, NOTE_MAX_LENGTH } from "../utils/callFollowUp.js";

const NOW = new Date("2026-12-07T10:00:00Z");

test("a call status is saved with who set it and when, and added to the history", () => {
  const { update, error } = parseCallUpdate({ callStatus: "Not Picked Up" }, "admin@example.com", NOW);
  assert.equal(error, undefined);
  assert.deepEqual(update.$set, { callStatus: "Not Picked Up", callStatusAt: NOW, callStatusBy: "admin@example.com" });
  assert.deepEqual(update.$push.callHistory.$each, [{ status: "Not Picked Up", at: NOW, by: "admin@example.com" }]);
  assert.equal(update.$push.callHistory.$slice, -CALL_HISTORY_LIMIT);
});

test("every listed call status is accepted; anything else is refused", () => {
  for (const s of CALL_STATUSES) assert.ok(parseCallUpdate({ callStatus: s }).update, s);
  assert.match(parseCallUpdate({ callStatus: "Maybe" }).error, /Call status must be one of/);
  assert.match(parseCallUpdate({ callStatus: "" }).error, /Call status must be one of/);
});

test("the special note is trimmed and stamped, and may be cleared", () => {
  const { update } = parseCallUpdate({ adminNotes: "  Call after 6 pm, father decides  " }, "a@b.c", NOW);
  assert.deepEqual(update, { $set: { adminNotes: "Call after 6 pm, father decides", adminNotesAt: NOW, adminNotesBy: "a@b.c" } });
  assert.equal(parseCallUpdate({ adminNotes: "" }).update.$set.adminNotes, "");
});

test("a note that is not text, or too long, is refused", () => {
  assert.match(parseCallUpdate({ adminNotes: { $gt: "" } }).error, /text/);
  assert.match(parseCallUpdate({ adminNotes: "x".repeat(NOTE_MAX_LENGTH + 1) }).error, /too long/);
  assert.ok(parseCallUpdate({ adminNotes: "x".repeat(NOTE_MAX_LENGTH) }).update);
});

test("status and note can be saved together", () => {
  const { update } = parseCallUpdate({ callStatus: "Call Done", adminNotes: "Wants a female tutor" }, "a", NOW);
  assert.equal(update.$set.callStatus, "Call Done");
  assert.equal(update.$set.adminNotes, "Wants a female tutor");
  assert.ok(update.$push);
});

test("nothing to save, or only other fields, is refused — other fields never get through", () => {
  assert.match(parseCallUpdate({}).error, /no changes/);
  assert.match(parseCallUpdate({ status: "Won", assignedTutor: "X" }).error, /no changes/);
  const { update } = parseCallUpdate({ callStatus: "Call Done", status: "Won", phone: "1" }, "a", NOW);
  assert.deepEqual(Object.keys(update.$set).sort(), ["callStatus", "callStatusAt", "callStatusBy"]);
});
