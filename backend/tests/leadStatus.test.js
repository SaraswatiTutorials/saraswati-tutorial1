import { test } from "node:test";
import assert from "node:assert/strict";
import ParentEnquiry from "../models/ParentEnquiry.js";
import { LEAD_STATUSES, normalizeLeadStatus } from "../utils/leadStatus.js";

test("the lead stages: Lead Posted added, Won and Lost gone", () => {
  assert.deepEqual(LEAD_STATUSES, [
    "New Lead", "Lead Posted", "Fees Finalized", "Demo Scheduled", "Demo Cancelled",
    "Feedback Pending", "Enrolled", "Rejected",
  ]);
});

test("Won is read as Enrolled and Lost as Rejected", () => {
  assert.equal(normalizeLeadStatus("Won"), "Enrolled");
  assert.equal(normalizeLeadStatus("Lost"), "Rejected");
  assert.equal(normalizeLeadStatus("Lead Posted"), "Lead Posted");
});

test("the lead model accepts Lead Posted and turns Won/Lost into Enrolled/Rejected", async () => {
  const lead = new ParentEnquiry({ status: "Won" });
  assert.equal(lead.status, "Enrolled");
  lead.status = "Lost";
  assert.equal(lead.status, "Rejected");
  lead.status = "Lead Posted";
  assert.equal(lead.validateSync()?.errors?.status, undefined);
  lead.status = "Something Else";
  assert.ok(lead.validateSync()?.errors?.status);
});

test("a lead loaded with the old Won is renamed before it is checked", async () => {
  const lead = ParentEnquiry.hydrate({ _id: "64b000000000000000000001", status: "Won" });
  assert.equal(lead.status, "Won");
  await lead.validate().catch(() => {}); // other required fields may be missing; status must not be the problem
  assert.equal(lead.status, "Enrolled");
});
