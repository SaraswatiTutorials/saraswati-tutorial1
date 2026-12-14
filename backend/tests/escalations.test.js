// Panel 2 → WhatsApp: the human escalation list and the template counts.
// Everything is in memory; nothing can leave the test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dayRange, explainBounce, feedbackItem, resendStory, listEscalations, periodStart, syncEscalations, templateTable, updateEscalation } from "../utils/escalations.js";

const NOW = new Date("2026-12-12T10:00:00Z");
const ago = (h) => new Date(NOW - h * 3600000).toISOString();
const isOpen = (e) => e.status !== "done";

function world({ messages = [], issues = [], feedback = [] } = {}) {
  const rows = [];
  const w = { rows, messages, issues, feedback, saved: {}, broken: false };
  w.deps = {
    now: () => NOW,
    state: async () => w.saved, saveState: async (s) => { w.saved = { ...w.saved, ...s }; },
    problemMessages: async () => { if (w.broken) throw new Error("Odoo is down"); return messages.filter((m) => ["bounced", "error"].includes(m.state)); },
    reachedMessages: async (phones, after) => messages.filter((m) => ["delivered", "read", "replied"].includes(m.state) && m.id > after && phones.includes(m.number.slice(-10))),
    templateNames: async () => new Map([[1, "tutor_broadcast_v7"], [2, "re_confirmation_v2"], [3, "admin_new_enquiry_alert"]]),
    knownMessageIds: async (ids) => rows.flatMap((r) => r.messageIds || []).filter((id) => ids.includes(id)),
    openBounce: async (phone, templateId, since) => rows.find((r) => r.kind === "bounce" && isOpen(r) && r.phone === phone && r.templateId === templateId && r.at >= since) || null,
    openBounces: async () => rows.filter((r) => r.kind === "bounce" && isOpen(r)),
    openOfKind: async (k) => rows.filter((r) => r.kind === k && isOpen(r)),
    byKeys: async (keys) => new Map(rows.filter((r) => keys.includes(r.key)).map((r) => [r.key, r])),
    find: async (id) => rows.find((r) => r._id === id) || null,
    add: async (r) => { rows.push({ _id: `e${rows.length + 1}`, status: "open", messageIds: [], history: [], note: "", ...r }); return 1; },
    update: async (id, c) => {
      const r = rows.find((x) => x._id === id);
      Object.assign(r, c.$set);
      if (c.$addToSet?.messageIds) r.messageIds.push(c.$addToSet.messageIds);
      if (c.$addToSet?.tries) r.tries.push(c.$addToSet.tries);
      if (c.$max && c.$max.at > r.at) r.at = c.$max.at;
      if (c.$push) r.history.push(...c.$push.history.$each);
    },
    openIssues: async () => issues.filter((f) => !["resolved", "wont-fix"].includes(f.status)),
    updateIssue: async (id, status, note) => { const f = issues.find((x) => x._id === id); f.status = status; if (note !== undefined) f.adminNote = note; },
    answeredFeedback: async () => feedback,
    whoIs: async (phone) => (phone === "9811111111" ? { name: "Asha", who: "tutor" } : null),
    undelivered: async (before) => { const r = rows.filter((x) => x.kind === "bounce" && x.status === "open" && x.at < before); return { count: r.length, newest: r }; },
    watches: async () => w.watches || [],
    counts: async ({ from, to }) => ({ open: rows.filter((r) => isOpen(r) && (!from || r.at >= from) && (!to || r.at < to)).length }), list: async () => ({ rows, total: rows.length, page: 0, pages: 1 }),
  };
  return w;
}
const msg = (id, state, templateId = 1, extra = {}) => ({ id, state, templateId, number: "919811111111", reason: "131026 : Message undeliverable", type: "", at: ago(5), ...extra });

test("a bounced message is listed once, with who it was for and what to do", async () => {
  const w = world({ messages: [msg(10, "bounced"), msg(5, "read")] });
  assert.equal((await syncEscalations(w.deps)).added, 1);
  await syncEscalations(w.deps);
  assert.equal(w.rows.length, 1);
  const [e] = w.rows;
  assert.equal(e.name, "Asha");
  assert.equal(e.who, "tutor");
  assert.equal(e.status, "open", "a message that arrived before the bounce does not solve it");
  assert.match(e.title, /Bounced: tutor_broadcast_v7/);
  assert.match(e.detail, /not be on WhatsApp/);
});

test("the automatic resends of one message stay one item; another template is another", async () => {
  const w = world({ messages: [msg(10, "bounced"), msg(11, "bounced"), msg(12, "bounced"), msg(13, "bounced", 2)] });
  await syncEscalations(w.deps);
  assert.deepEqual(w.rows.map((r) => r.messageIds), [[10, 11, 12], [13]]);
  w.watches = [{ messageId: "12", sends: 3, state: "gave_up", history: [{ messageId: "10" }, { messageId: "11" }, { messageId: "12" }] }];
  const { items } = await listEscalations({}, w.deps);
  assert.deepEqual(items.map((i) => [i.resend.again, i.resend.reached]), [[2, "no"], [0, "no"]]);
  assert.match(items[0].resend.why, /stopped after 3 tries/);
  assert.match(items[1].resend.why, /does not follow this one/);
});

test("a bounce says if it was sent again and if that reached them", async () => {
  const w = world({ messages: [msg(10, "bounced"), msg(20, "read", 1, { at: ago(4) })] });
  await syncEscalations(w.deps);
  const [e] = w.rows;
  const watch = (messageId, state, sends = 2) => ({ messageId: String(messageId), state, sends, history: [{ messageId: "10" }] });
  assert.deepEqual(e.tries.map((t) => t.state), ["bounced", "read"]);
  assert.deepEqual([resendStory(e, watch(20, "delivered")).again, resendStory(e, watch(20, "delivered")).reached], [1, "yes"]);
  assert.deepEqual([resendStory(e, null).again, resendStory(e, null).reached], [0, "later"], "another message of the same template is not called a resend");

  const only = { template: "t", messageIds: [10], tries: [e.tries[0]] };
  const soon = resendStory(only, watch(10, "watching", 1));
  assert.deepEqual([soon.again, soon.reached], [0, "no"]);
  assert.match(soon.why, /try 2 of 3/);
  assert.deepEqual([resendStory(only, watch(11, "watching")).again, resendStory(only, watch(11, "watching")).reached], [1, "waiting"]);
  assert.match(resendStory({ ...only, template: "" }, null).why, /only sends templates again/);
  assert.match(resendStory({ ...only, tries: [{ id: 10, state: "error" }] }, null).why, /failed before it went out/);
});

test("a later message that arrives solves it by itself, only for the same template and person", async () => {
  const w = world({ messages: [msg(10, "bounced"), msg(11, "bounced", 2), msg(12, "bounced", 1, { number: "919822222222" }), msg(20, "delivered")] });
  const r = await syncEscalations(w.deps);
  assert.equal(r.solved, 1);
  assert.deepEqual(w.rows.map((x) => [x.status, x.solvedBy || ""]), [["done", "auto"], ["open", ""], ["open", ""]]);
});

test("a number WhatsApp cannot use is listed with that reason", async () => {
  const w = world({ messages: [msg(10, "error", null, { number: "Test", reason: "", type: "phone_invalid" })] });
  await syncEscalations(w.deps);
  assert.equal(w.rows[0].phone, "Test");
  assert.equal(w.rows[0].title, "Not sent: a chat message");
  assert.match(w.rows[0].detail, /not a valid mobile number/);
});

test("a website issue keeps one status here and on the admin dashboard", async () => {
  const issue = { _id: "f1", source: "tutor-registration", category: "upload", message: "Photo does not upload", name: "Ravi", phone: "+91 98333 33333", status: "new", createdAt: ago(2) };
  const w = world({ issues: [issue] });
  await syncEscalations(w.deps);
  const [e] = w.rows;
  assert.equal(e.phone, "9833333333");
  assert.equal(e.title, "Upload problem on the tutor registration form");

  assert.equal((await updateEscalation(e._id, { status: "working", note: "Called him" }, w.deps)).ok, true);
  assert.deepEqual([issue.status, issue.adminNote, e.status, e.note], ["in-progress", "Called him", "working", "Called him"]);
  issue.status = "resolved"; // on the dashboard
  await syncEscalations(w.deps);
  assert.equal(e.status, "done");
  assert.equal(e.note, "Called him", "closing it there keeps the note");
  issue.status = "new";
  await syncEscalations(w.deps);
  assert.equal(e.status, "open");
});

test("parent feedback is listed, unhappy parents as urgent, test sends not at all", async () => {
  const f = { _id: "t1", submittedAt: ago(1), demoHappened: "yes", overall: 5, decision: "continue", comment: "Very good", improve: [], tutorName: "Ravi", parentName: "Meena", parentPhone: "9844444444", requirementId: "REQ-1" };
  const w = world({ feedback: [f, { ...f, _id: "t2", requirementId: "TEST-SENDS" }] });
  await syncEscalations(w.deps);
  assert.equal(w.rows.length, 1);
  assert.equal(w.rows[0].title, "5/5 for Ravi · Wants to continue");
  assert.equal(w.rows[0].urgent, false);
  assert.equal(feedbackItem({ ...f, overall: 2 }).urgent, true);
  assert.equal(feedbackItem({ ...f, decision: "another" }).urgent, true);
  assert.match(feedbackItem({ ...f, demoHappened: "no", overall: null }).title, /has not happened yet/);
});

test("when Odoo is down the other two still come in, and bounces are read from the old point later", async () => {
  const w = world({ issues: [{ _id: "f1", source: "parent-enquiry", category: "other", message: "x", createdAt: ago(1) }] });
  w.broken = true;
  const r = await syncEscalations(w.deps);
  assert.equal(r.added, 1);
  assert.match(r.errors[0], /Odoo is down/);
  assert.equal(w.saved.bounces, undefined);
  assert.ok(w.saved.issues);
});

test("a person can solve, reopen and write a note, and nothing else", async () => {
  const w = world({ messages: [msg(10, "bounced")] });
  await syncEscalations(w.deps);
  const [e] = w.rows;
  await updateEscalation(e._id, { status: "done", note: "New number added" }, w.deps);
  await syncEscalations(w.deps);
  assert.deepEqual([e.status, e.solvedBy, e.note, w.rows.length], ["done", "team", "New number added", 1]);
  await updateEscalation(e._id, { status: "open" }, w.deps);
  assert.deepEqual([e.status, e.solvedBy, e.note], ["open", "", "New number added"]);
  assert.equal((await updateEscalation(e._id, { status: "deleted" }, w.deps)).ok, false);
  assert.equal((await updateEscalation("nope", { status: "done" }, w.deps)).ok, false);
  assert.equal((await updateEscalation(e._id, {}, w.deps)).ok, false);
});

test("templates are counted by how they arrived", () => {
  const t = templateTable([
    { templateId: 1, state: "read", count: 5, lastAt: ago(3) }, { templateId: 1, state: "replied", count: 2, lastAt: ago(1) },
    { templateId: 1, state: "delivered", count: 1 }, { templateId: 1, state: "bounced", count: 2 }, { templateId: 1, state: "cancel", count: 9 },
    { templateId: 2, state: "error", count: 1 }, { templateId: 0, state: "sent", count: 4 }, { templateId: 99, state: "sent", count: 1 },
  ], [{ id: 1, template_name: "a", active: true, status: "approved" }, { id: 2, template_name: "b", active: true, status: "approved" }, { id: 3, template_name: "c", active: true, status: "approved" }], [{ templateId: 1, reached: 1, not: 1 }]);
  assert.deepEqual([t.templates[0].after, t.after], [{ reached: 1, not: 1 }, { reached: 1, not: 1 }]);
  const a = t.templates[0];
  assert.deepEqual([a.name, a.total, a.reached, a.read, a.replied, a.bounced, a.lastAt], ["a", 10, 8, 7, 2, 2, ago(1)]);
  assert.equal(t.chat.total, 4);
  assert.ok(t.templates.some((x) => x.name === "Deleted template #99"));
  assert.deepEqual(t.unused, ["c"]);
  assert.deepEqual([t.totals.total, t.totals.bounced, t.totals.failed], [16, 2, 1]);
});

test("the list is shown by day, today unless another is chosen", async () => {
  const days = (p) => { const r = dayRange(p, NOW); return [r.from?.toISOString(), r.to?.toISOString()]; };
  assert.deepEqual(days("today"), ["2026-12-11T18:30:00.000Z", undefined]);
  assert.deepEqual(days("yesterday"), ["2026-12-10T18:30:00.000Z", "2026-12-11T18:30:00.000Z"]);
  assert.deepEqual(days("7"), ["2026-12-05T18:30:00.000Z", undefined]);
  assert.deepEqual(days("2026-12-06"), ["2026-12-05T18:30:00.000Z", "2026-12-06T18:30:00.000Z"]);
  assert.deepEqual(days("all"), [undefined, undefined]);
  assert.deepEqual(days("2026-99-99"), days("today"));

  const w = world({ messages: [msg(10, "bounced"), msg(11, "bounced", 2, { at: ago(24 * 6) })] });
  await syncEscalations(w.deps);
  const today = await listEscalations({}, w.deps);
  assert.deepEqual([today.counts.open, today.otherDays], [1, 1]);
  assert.deepEqual([(await listEscalations({ period: "2026-12-06" }, w.deps)).counts.open, (await listEscalations({ period: "all" }, w.deps)).otherDays], [1, 0]);
});

test("an unsolved bounce from another day still counts in the menu badge and the bar on every page", async () => {
  const w = world({ messages: [msg(10, "bounced", 1, { at: ago(30) }), msg(11, "bounced", 2, { at: new Date(NOW - 5 * 60000).toISOString() })] });
  await syncEscalations(w.deps);
  const r = await listEscalations({}, w.deps);
  assert.equal(r.openAll, 2);
  assert.deepEqual([r.undelivered.count, r.undelivered.newest[0].template], [1, "tutor_broadcast_v7"], "one still being sent again is not shouted about yet");
  await updateEscalation(w.rows[0]._id, { status: "working" }, w.deps);
  const after = await listEscalations({}, w.deps);
  assert.deepEqual([after.undelivered.count, after.openAll], [0, 2], "picked up: the bar goes, the item stays open");
});

test("today starts at midnight in India", () => {
  assert.equal(periodStart(1, new Date("2026-12-12T20:00:00Z")).toISOString(), "2026-12-12T18:30:00.000Z");
  assert.equal(periodStart(7, new Date("2026-12-12T10:00:00Z")).toISOString(), "2026-12-05T18:30:00.000Z");
  assert.equal(periodStart(0), null);
});

test("WhatsApp's reasons are put in plain words", () => {
  assert.match(explainBounce({ reason: "131049 : healthy ecosystem" }).text, /The number is fine/);
  assert.equal(explainBounce({ reason: "Something new" }).text, "Something new");
});
