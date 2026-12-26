// Page Interaction: what the website sends is checked, saved once per visit and added up.
// The database is a stand-in: nothing leaves this process.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";

const saved = new Map();
let clashes = 0;
const matches = (doc, filter) => Object.entries(filter).every(([k, want]) => {
  if (want?.$gte) return doc[k] >= want.$gte;
  if (typeof want === "object" && "$ne" in want) return doc[k] !== want.$ne;
  return doc[k] === want;
});
const duplicate = () => Object.assign(new Error("duplicate key"), { code: 11000 });
mock.module(new URL("../models/PageInteraction.js", import.meta.url).href, { defaultExport: {
  // As MongoDB does it: no match + upsert = insert, which the unique view_id refuses
  updateOne: async ({ view_id, seq }, { $set }) => {
    if (clashes > 0) { clashes -= 1; throw duplicate(); }
    const old = saved.get(view_id);
    if (old && !(old.seq < seq.$lt)) throw duplicate();
    saved.set(view_id, { _id: view_id, createdAt: old?.createdAt || new Date(), ...$set });
  },
  find: (filter) => {
    let rows = [...saved.values()].filter((d) => matches(d, filter));
    const q = { select: () => q, lean: () => q, sort: (by) => { rows.sort((a, b) => (a.createdAt - b.createdAt) * by.createdAt); return q; },
      limit: (n) => { rows = rows.slice(0, n); return q; }, cursor: () => rows, then: (ok, no) => Promise.resolve(rows).then(ok, no) };
    return q;
  },
} });
const { default: router } = await import("../routes/pageInteractionRoutes.js");
const { cleanView, periodStart, viewFilter } = await import("../utils/pageInteractions.js");

const visit = (over = {}) => ({
  view_id: "p_view0001", seq: 1, visitor_id: "v_visitor1", session_id: "s_session1", page: "/", device: "Mobile", source: "Google Search",
  seconds: 30, scroll: 60,
  sections: [
    { key: "home", name: "Welcome", order: 0, seen: true, seconds: 20, clicks: 0 },
    { key: "plans", name: "Plans", order: 1, seen: true, seconds: 10, clicks: 2 },
    { key: "faqs", name: "Questions", order: 2, seen: false, seconds: 0, clicks: 0 },
  ],
  actions: [{ section: "plans", label: "Book a free demo", kind: "link", to: "/parent-enquiry", count: 1 }, { section: "plans", label: "WhatsApp", kind: "whatsapp", to: "wa.me", count: 1 }],
  ...over,
});

test("a visit is cleaned: private pages, robots and bad ids are refused, personal details hidden", () => {
  for (const page of ["/admin-dashboard", "/teacher/login", "/parent/portal", "/demo-time/secret", "/tutor-feedback/secret", "not-a-path", ""]) {
    assert.equal(cleanView(visit({ page })), null, page);
  }
  assert.equal(cleanView(visit(), "Mozilla/5.0 (compatible; Googlebot/2.1)"), null);
  for (const bad of [null, "text", {}, visit({ view_id: { $gt: "" } }), visit({ session_id: "x" })]) assert.equal(cleanView(bad), null);

  const v = cleanView(visit({
    page: "/parent-enquiry/?phone=9876543210", seconds: 1e9, scroll: -4, device: "Fridge", source: { $gt: "" },
    actions: [
      { section: "a", label: "Call +91 98765 43210 or me@example.com", kind: "button", count: 2 },
      { section: "a", label: "x", kind: "typed-text" },
      { section: "a", label: "Phone", kind: "field", count: 3 },
    ],
  }));
  assert.equal(v.page, "/parent-enquiry");
  assert.deepEqual([v.seconds, v.scroll, v.device, v.source], [7200, 0, "Desktop", "Direct Visit"]);
  assert.equal(v.actions.length, 2);
  assert.doesNotMatch(JSON.stringify(v), /98765|example\.com/);
  assert.equal(v.clicks, 2, "opening a form box is not a click");
  assert.equal(v.lastSection, "plans", "the lowest section seen, not the lowest on the page");
});

test("one source has one name", () => {
  const names = ["Direct", "Direct Visit", "google", "Google Search", "ig", "fb", "Other Referral Websites", "Referral", "newspaper"].map((source) => cleanView(visit({ source })).source);
  assert.deepEqual(names, ["Direct Visit", "Direct Visit", "Google", "Google", "Instagram", "Facebook", "Other websites", "Other websites", "newspaper"]);
});

test("periods are whole days in India", () => {
  const now = Date.parse("2026-12-26T20:00:00Z"); // 27 Dec, 1:30 am in India
  assert.equal(periodStart("today", now).toISOString(), "2026-12-26T18:30:00.000Z");
  assert.equal(periodStart("7d", now).toISOString(), "2026-12-20T18:30:00.000Z");
  assert.equal(periodStart("constructor", now).getTime(), periodStart("7d", now).getTime());
  assert.deepEqual(viewFilter({ staff: "1", device: "x" }, now), { createdAt: { $gte: periodStart("7d", now) } });
});

test("visits are saved once and added up section by section", async (t) => {
  const server = express().use(express.json()).use("/api", router).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const send = async (body) => (await fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).status;
  const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET || "secretkey");
  const get = async (path, auth = token) => {
    const res = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${auth}` } });
    return { status: res.status, body: await res.json() };
  };

  assert.equal((await get("/overview", "wrong")).status, 401);
  assert.equal((await get("/overview", jwt.sign({ role: "tutor" }, process.env.JWT_SECRET || "secretkey"))).status, 403);
  assert.equal((await get("/overview")).body.totals.views, 0);

  clashes = 1; // two updates at the same moment: tried once more
  assert.equal(await send(visit({ seq: 2 })), 204);
  assert.equal(await send(visit({ seq: 1, seconds: 5 })), 204); // arrives late
  assert.equal(saved.size, 1);
  assert.equal(saved.get("p_view0001").seconds, 30, "an older update does not replace a newer one");

  await send(visit({ view_id: "p_view0002", page: "/parent-enquiry", prevPage: "/", seconds: 50, sections: [], lastField: "Phone",
    actions: [{ section: "", label: "Name", kind: "field", count: 2 }, { section: "", label: "Phone", kind: "field", count: 1 }] }));
  await send(visit({ view_id: "p_view0003", visitor_id: "v_visitor2", session_id: "s_session2", seconds: 10, scroll: 100, actions: [],
    sections: [{ key: "home", name: "Welcome", order: 0, seen: true, seconds: 10, clicks: 0 }] }));
  await send(visit({ view_id: "p_view0004", visitor_id: "v_office01", session_id: "s_office01", staff: true }));

  const all = (await get("/overview?period=7d")).body;
  assert.equal(all.totals.views, 3);
  assert.equal(all.totals.visitors, 2);
  assert.equal(all.totals.pagesPerSession, 1.5);
  assert.equal(all.daily.length, 7);
  assert.equal(all.daily.at(-1).count, 3);
  const home = all.pages.find((p) => p.page === "/");
  assert.deepEqual([home.views, home.avgSeconds, home.avgScroll, home.clicks, home.contactRate, home.leftRate], [2, 20, 80, 2, 50, 50]);
  assert.equal((await get("/overview?staff=1")).body.totals.views, 4);

  const page = (await get("/page?path=/&period=7d")).body;
  assert.deepEqual(page.sections.map((s) => [s.name, s.reachRate, s.avgSeconds, s.clicks, s.stopRate]),
    [["Welcome", 100, 15, 0, 50], ["Plans", 50, 10, 2, 50], ["Questions", 0, 0, 0, 0]]);
  assert.deepEqual(page.actions[0], { section: "Plans", label: "Book a free demo", kind: "link", to: "/parent-enquiry", count: 1, visits: 1 });
  assert.deepEqual(page.nextPages, [{ name: "/parent-enquiry", count: 1 }]);
  assert.deepEqual(page.scroll.map((s) => s.rate), [100, 100, 50, 50]);
  assert.equal(page.recent.length, 2);
  assert.equal(page.recent.some((r) => "visitor_id" in r), false);

  const form = (await get("/page?path=/parent-enquiry")).body;
  assert.deepEqual(form.fields, [{ label: "Name", visits: 1, rate: 100, last: 0 }, { label: "Phone", visits: 1, rate: 100, last: 1 }]);
  assert.equal((await get("/page?path=x")).status, 400);

  assert.deepEqual((await get("/session/s_session1")).body.views.map((v) => v.page), ["/", "/parent-enquiry"]);
});
