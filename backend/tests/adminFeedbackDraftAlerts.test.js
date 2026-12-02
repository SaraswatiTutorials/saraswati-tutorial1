// Admin WhatsApp alerts for feedback issues and for parents who left the form on step 3.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFeedbackAlert, buildDraftAlert, notifyAdminOfFeedback, notifyAdminOfAbandonedDraft } from "../utils/adminAlerts.js";
import { alertAbandonedDrafts } from "../utils/draftAlertScheduler.js";

const quiet = { log() {}, warn() {}, error() {} };

test("feedback alert values are in {{1}}–{{6}} order, single-line", () => {
  const { templateVars } = buildFeedbackAlert({
    source: "parent-enquiry", category: "upload", name: "Sunita", phone: "9876543210", step: 2,
    message: "Photo upload\nkeeps failing\n\nplease help",
  });
  assert.deepEqual(Object.values(templateVars), [
    "Parent enquiry form", "Upload problem", "Sunita", "9876543210", "Step 2", "Photo upload keeps failing please help",
  ]);
});

test("feedback with no name or phone still fills every slot", () => {
  const v = Object.values(buildFeedbackAlert({ source: "tutor-registration", category: "other", message: "x" }).templateVars);
  assert.equal(v.length, 6);
  assert.ok(v.every((x) => x && !/\n/.test(x)));
});

test("feedback alert goes to 7980775104 as the approved template", async () => {
  delete process.env.FEEDBACK_ALERT_WHATSAPP;
  const calls = [];
  await notifyAdminOfFeedback({ source: "parent-enquiry", category: "form", message: "Stuck" }, async (o) => { calls.push(o); return { success: true }; });
  assert.equal(calls[0].phoneNumber, "917980775104");
  assert.equal(calls[0].templateName, "admin_feedback_issue_alert");
  assert.equal(calls[0].forceTemplate, true);
});

const draft = {
  _id: "d1", emailOrPhone: "9876543210", stepReached: 3, updatedAt: new Date("2026-12-02T10:00:00Z"),
  formData: {
    parentName: "Rahul Mehta", phone: "9876543210", area: "Whitefield", pincode: "560066",
    preferredMode: "Home Tuition", planType: "Monthly", monthlyFees: 6000,
    wards: [{ studentName: "Anya", classGrade: "7", curriculum: "CBSE", subjectsNeeded: ["Maths"] }],
  },
};

test("draft alert (v2) starts with the step the parent left on", () => {
  const v = Object.values(buildDraftAlert({ ...draft, stepReached: 2 }).templateVars);
  assert.equal(v.length, 6);
  assert.equal(v[0], "Step 2 of 3 - Student Details");
  assert.equal(v[1], "Rahul Mehta");
  assert.ok(!v.some((x) => /Home Tuition|month/.test(x)), "no mode / plan in v2");
});

test("draft alert (v1, no step) has parent, phone, student, location, plan, last active", () => {
  const v = Object.values(buildDraftAlert(draft, { withStep: false }).templateVars);
  assert.deepEqual(v.slice(0, 5), ["Rahul Mehta", "9876543210", "Anya (Class 7, CBSE: Maths)", "Whitefield, 560066", "Home Tuition, Monthly, ₹6000/month"]);
  assert.match(v[5], /2 Dec/);
});

test("draft alert goes to ADMIN_WHATSAPP", async () => {
  process.env.ADMIN_WHATSAPP = "918904457689";
  const calls = [];
  await notifyAdminOfAbandonedDraft(draft, async (o) => { calls.push(o); return { success: true }; });
  assert.equal(calls[0].phoneNumber, "918904457689");
  assert.equal(calls[0].templateName, "admin_parent_draft_alert_v2");
  assert.equal(Object.keys(calls[0].templateVars).length, 6);
  calls.length = 0;
  await notifyAdminOfAbandonedDraft(draft, async (o) => { calls.push(o); return { success: true }; }, "admin_parent_draft_alert");
  assert.equal(Object.keys(calls[0].templateVars).length, 6);
});

function fakeDeps({ drafts, submitted = [], ok = true, template = { name: "admin_parent_draft_alert_v2", minStep: 1 } }) {
  const marks = [], notified = [], queries = [];
  return {
    marks, notified, queries,
    deps: {
      log: quiet,
      chooseTemplate: async () => template,
      findDrafts: async (q) => { queries.push(q); return drafts; },
      hasRecentEnquiry: async (phone) => submitted.includes(phone),
      mark: async (id, f) => { marks.push({ id, ...f }); },
      notify: async (d) => { notified.push(d._id); return ok ? { success: true } : { success: false, failureReason: "Template Deleted or Inactive" }; },
    },
  };
}

test("scheduler: with v2 any step counts; with only v1, step 3 only; with neither, nothing", async () => {
  const v2 = fakeDeps({ drafts: [] });
  await alertAbandonedDrafts(v2.deps);
  assert.equal(v2.queries[0].minStep, 1);
  const v1 = fakeDeps({ drafts: [], template: { name: "admin_parent_draft_alert", minStep: 3 } });
  await alertAbandonedDrafts(v1.deps);
  assert.equal(v1.queries[0].minStep, 3);
  const none = fakeDeps({ drafts: [draft], template: null });
  assert.equal((await alertAbandonedDrafts(none.deps)).sent, 0);
  assert.equal(none.notified.length, 0);
});

test("scheduler: asks for drafts idle 30+ min, alerts and marks each once", async () => {
  const now = new Date("2026-12-02T12:00:00Z").getTime();
  const f = fakeDeps({ drafts: [draft, { ...draft, _id: "d2", emailOrPhone: "9000000002", formData: { phone: "9000000002" } }], submitted: ["9000000002"] });
  const r = await alertAbandonedDrafts(f.deps, now);
  assert.equal(f.queries[0].idleBefore.getTime(), now - 30 * 60 * 1000);
  // never earlier than when the alert was switched on, so old drafts are not sent
  assert.equal(f.queries[0].activeAfter.toISOString(), "2026-12-02T17:30:00.000Z");
  assert.deepEqual(r, { found: 2, sent: 1, skipped: 1, failed: 0 });
  assert.deepEqual(f.notified, ["d1"]);
  assert.ok(f.marks.find((m) => m.id === "d1").draftAlertSentAt);
  assert.match(f.marks.find((m) => m.id === "d2").draftAlertError, /already submitted/);
});

test("scheduler: a failed send is not marked as sent, so it retries", async () => {
  const f = fakeDeps({ drafts: [draft], ok: false });
  const r = await alertAbandonedDrafts(f.deps);
  assert.equal(r.failed, 1);
  assert.equal(f.marks[0].draftAlertSentAt, undefined);
  assert.equal(f.marks[0].draftAlertError, "Template Deleted or Inactive");
});
