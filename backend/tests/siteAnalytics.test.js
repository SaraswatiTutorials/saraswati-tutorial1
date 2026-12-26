// Analytics dashboard: how the raw visitor log becomes visits and numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dashboard, ranges, visitList, visitsFrom } from "../utils/siteAnalytics.js";

const NOW = Date.parse("2026-12-26T10:00:00Z"); // 3:30 pm in India
const ago = (minutes, seconds = 0) => new Date(NOW - minutes * 60000 + seconds * 1000);
const log = (session, createdAt, over = {}) => ({
  visitor_id: `v_${session}`, session_id: session, city: "Bengaluru", region: "Karnataka", country: "India", source: "Direct", page_visited: "/",
  device: "Mobile", browser: "Chrome", os: "Android", action: "page_view", time_spent: 0, scroll_depth: 0, plan_clicked: "", createdAt, ...over,
});
const nameless = { browser: "Unknown Browser", os: "Unknown OS", device: "Desktop", source: "Direct Visit" };

test("one page view saved twice is one view, with the time kept on either record", () => {
  const [v] = visitsFrom([
    log("a", ago(30), { ...nameless, time_spent: 42, scroll_depth: 80 }), // saved first, without a browser
    log("a", ago(30, 1), { source: "Google" }),
    log("a", ago(30, 2), { source: "Google" }), // the same page again a second later
    log("a", ago(20), { page_visited: "/Plans-and-fees/", time_spent: 5 * 3600 }),
  ]);
  assert.deepEqual(v.pages.map((p) => [p.page, p.seconds, p.scroll]), [["/", 42, 80], ["/plans-and-fees", 1800, 0]]);
  assert.deepEqual([v.source, v.device, v.seconds], ["Google", "Mobile", 1842]);
});

test("a click saved twice counts once; two real clicks count twice", () => {
  const click = (at) => log("a", at, { action: "whatsapp_click", plan_clicked: "https://wa.me/1" });
  const [v] = visitsFrom([log("a", ago(30)), click(ago(29)), click(new Date(+ago(29) + 40)), click(ago(20))]);
  assert.equal(v.contacts, 2);
});

test("robots, our own team and private pages are left out, real visitors stay", () => {
  const usa = { country: "United States", city: "Prineville" };
  const all = visitsFrom([
    log("robot", ago(50), usa),
    log("abroad", ago(50), { ...usa, time_spent: 25 }),
    log("quick", ago(50)), // in India, left at once: a real visitor
    log("team", ago(50)), log("team", ago(49), { page_visited: "/admin" }),
    log("tutor", ago(50), { page_visited: "/teacher/dashboard" }),
  ]);
  assert.deepEqual(all.map((v) => [v.id, v.robot, v.staff]), [["robot", true, false], ["abroad", false, false], ["quick", false, false], ["team", false, true]]);
});

test("the dashboard: numbers, the period before, the funnel and what was left out", () => {
  const range = ranges("7d", NOW);
  assert.equal(range.start - range.before.start, 7 * 864e5);
  assert.equal(range.end - range.before.end, 7 * 864e5);
  const form = { page_visited: "/parent-enquiry" };
  const logs = [
    log("sent", ago(300), { source: "Google Search", time_spent: 60 }), log("sent", ago(299), { ...form, time_spent: 40 }),
    log("sent", ago(298), { ...form, action: "form_submitted" }), log("sent", ago(298, 2), { ...form, ...nameless, action: "database_saved_success" }),
    log("student", ago(200), { ...form, time_spent: 20 }),
    log("opened", ago(200), form),
    log("looked", ago(3), { action: "page_view", time_spent: 4 }),
    log("robot", ago(100), { country: "United States" }),
    log("old", new Date(range.before.start + 3600e3), { time_spent: 30 }),
  ];
  const d = dashboard({
    logs, range, now: NOW, seenBefore: new Set(["v_opened"]), drafts: [{ session_id: "student", stepReached: 3 }],
    enquiries: [{ createdAt: ago(298), planType: "Elite Mentor" }],
  });
  assert.deepEqual(d.now, { visitors: 4, visits: 4, engaged: 50, seconds: 20, contacts: 0, enquiries: 1 });
  assert.deepEqual([d.before.visitors, d.before.enquiries], [1, 0]);
  assert.deepEqual(d.funnel.map((f) => f.count), [4, 3, 2, 2, 1]);
  assert.deepEqual([d.live, d.newVisitors, d.returningVisitors, d.pageViews], [1, 3, 1, 5]);
  assert.deepEqual(d.sources.map((s) => [s.name, s.visits, s.enquiries]), [["Direct Visit", 3, 0], ["Google", 1, 1]]);
  assert.deepEqual(d.leftOut, { robots: 1, own: 0 });
  assert.equal(d.plans.find((p) => p.name === "Elite Mentor").enquiries, 1);
  assert.equal(d.series.length, 7);
  assert.equal(d.series.at(-1).now.visitors, 4);
  assert.equal(d.series.reduce((sum, p) => sum + p.before.visitors, 0), 1);
  const page = d.pages.find((p) => p.page === "/parent-enquiry");
  assert.deepEqual([page.views, page.seconds, page.entries, page.exitRate], [3, 30, 2, 100]);
});

test("today is shown by the hour, next to yesterday up to the same time", () => {
  const range = ranges("today", NOW);
  const d = dashboard({ range, now: NOW, seenBefore: new Set(), drafts: [], enquiries: [], logs: [
    log("now", ago(1)), log("early", new Date(NOW - 864e5 - 60000)), log("later", new Date(NOW - 864e5 + 3600e3)),
  ] });
  assert.equal(d.series.length, 16); // midnight to 3 pm
  assert.equal(d.now.visitors, 1);
  assert.equal(d.before.visitors, 1, "yesterday after this hour is not compared");
});

test("nothing recorded yet gives zeros, not errors", () => {
  const d = dashboard({ logs: [], enquiries: [], drafts: [], seenBefore: new Set(), range: ranges("30d", NOW), now: NOW });
  assert.deepEqual(d.now, { visitors: 0, visits: 0, engaged: 0, seconds: 0, contacts: 0, enquiries: 0 });
  assert.equal(d.series.length, 30);
});

test("the visitor list is newest first and can be narrowed down", () => {
  const range = ranges("7d", NOW);
  const logs = [log("one", ago(60)), log("two", ago(30)), log("two", ago(29), { action: "call_click" }),
    log("three", ago(10), { page_visited: "/parent-enquiry" }), log("three", ago(9), { action: "form_submitted" }), log("three", ago(9, 1), { action: "database_saved_success" })];
  const all = visitList({ logs, range });
  assert.deepEqual(all.visits.map((v) => v.id), ["three", "two", "one"]);
  assert.deepEqual(all.counts, { all: 3, enquiry: 1, contact: 1, form: 0, engaged: 2 });
  assert.deepEqual(all.visits[0].events.map((e) => e.action), ["database_saved_success"]);
  assert.deepEqual(visitList({ logs, range, show: "contact" }).visits.map((v) => v.id), ["two"]);
});
