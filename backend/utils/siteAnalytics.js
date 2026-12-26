// Admin panel → Insights → Analytics. Turns the raw visitor log (AnalyticsLog) into visits,
// and visits into the numbers on the dashboard. No database here, so it is easy to test.
//
// The log is not clean, so it is cleaned here, for old records too:
//  - a page view was often saved twice (the second one has no browser): joined into one
//  - a WhatsApp or call click was often saved twice: counted once
//  - logins, dashboards and private links are not the website: left out
//  - our own team (a browser that opened the admin panel): left out
//  - robots (one page from outside India, gone within 3 seconds, no click): left out
import { DAY, PERIODS, PRIVATE, dayOf, pathOf, periodStart, sourceOf } from "./pageInteractions.js";

const IST = 5.5 * 60 * 60 * 1000;
const STAFF = /^\/(admin|blog-login)/;
const TWIN = 15 * 1000; // two records of one page view
const DOUBLE_CLICK = 1500;
const LONGEST = 30 * 60; // a tab left open for hours is not reading time
export const ENGAGED_SECONDS = 10;
const CONTACT = new Set(["whatsapp_click", "call_click"]);
const SENT = new Set(["form_submitted", "database_saved_success"]);
// Things a visitor does. The rest of the log is written by the page itself.
const DONE_BY_VISITOR = new Set([...CONTACT, "book_demo", "become_tutor", "explore_plan", "choose_plan", "click_plan"]);

const known = (value, unknown) => (value && value !== unknown ? value : "");
const median = (list) => {
  if (!list.length) return 0;
  const s = [...list].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
};
const rate = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

/** Log records of any order → visits, oldest first, each marked `robot` or `staff` where it is one. */
export function visitsFrom(logs) {
  const visits = new Map();
  const staff = new Set();
  const twins = [];
  for (const log of [...logs].sort((a, b) => a.createdAt - b.createdAt)) {
    const page = pathOf(log.page_visited);
    if (STAFF.test(page)) staff.add(log.visitor_id);
    if (!log.session_id || log.session_id === "unknown" || !page || PRIVATE.test(page)) continue;
    if (!visits.has(log.session_id)) {
      visits.set(log.session_id, { id: log.session_id, visitor: log.visitor_id, start: log.createdAt, end: log.createdAt, pages: [], events: [],
        source: "", city: "", region: "", country: "", device: "", browser: "", os: "", ip: "" });
    }
    const v = visits.get(log.session_id);
    v.end = log.createdAt;
    v.city ||= known(log.city, "Unknown City");
    v.region ||= known(log.region, "Unknown State");
    v.country ||= known(log.country, "Unknown Country");
    v.ip ||= log.ipAddress || "";
    const nameless = log.browser === "Unknown Browser" && log.os === "Unknown OS";
    if (!nameless) {
      v.source ||= sourceOf(log.source);
      v.device ||= log.device || "";
      v.browser ||= known(log.browser, "Unknown Browser");
      v.os ||= known(log.os, "Unknown OS");
    }

    if (log.action !== "page_view") {
      const last = v.events.findLast((e) => e.action === log.action);
      if (!last || log.createdAt - last.at > DOUBLE_CLICK) v.events.push({ action: log.action, at: log.createdAt, page, plan: DONE_BY_VISITOR.has(log.action) && !CONTACT.has(log.action) ? log.plan_clicked || "" : "" });
      continue;
    }
    const view = { page, at: log.createdAt, seconds: Math.min(LONGEST, log.time_spent || 0), scroll: Math.min(100, log.scroll_depth || 0) };
    if (nameless) { twins.push([v, view]); continue; }
    const last = v.pages.at(-1);
    if (last?.page === page && view.at - last.at < 2000) join(last, view);
    else v.pages.push(view);
  }
  for (const [v, view] of twins) {
    const twin = v.pages.find((p) => p.page === view.page && Math.abs(p.at - view.at) < TWIN);
    if (twin) join(twin, view);
    else v.pages.push(view);
  }

  return [...visits.values()].filter((v) => v.pages.length).map((v) => {
    v.pages.sort((a, b) => a.at - b.at);
    const seconds = v.pages.reduce((sum, p) => sum + p.seconds, 0);
    const did = v.events.filter((e) => DONE_BY_VISITOR.has(e.action));
    const sent = v.events.some((e) => SENT.has(e.action));
    const contacts = v.events.filter((e) => CONTACT.has(e.action)).length;
    const still = v.pages.length === 1 && seconds < 3 && !did.length && !sent;
    return {
      ...v, source: v.source || "Direct Visit", device: v.device || "Unknown", seconds, contacts, sent,
      openedForm: sent || v.pages.some((p) => p.page === "/parent-enquiry"),
      engaged: sent || did.length > 0 || v.pages.length > 1 || seconds >= ENGAGED_SECONDS,
      staff: staff.has(v.visitor),
      robot: still && Boolean(v.country) && v.country !== "India",
    };
  });
}
function join(into, view) {
  into.seconds = Math.max(into.seconds, view.seconds);
  into.scroll = Math.max(into.scroll, view.scroll);
}

/** The period asked for, and the same length of time just before it (up to the same hour). */
export function ranges(period, now = Date.now()) {
  const start = periodStart(period, now).getTime();
  const length = (Object.hasOwn(PERIODS, period) ? PERIODS[period] : 7) * DAY;
  return { start, end: now, before: { start: start - length, end: now - length }, hourly: period === "today" };
}

function numbers(visits, enquiries) {
  return {
    visitors: new Set(visits.map((v) => v.visitor)).size,
    visits: visits.length,
    engaged: rate(visits.filter((v) => v.engaged).length, visits.length),
    // The middle visit, so a few very long ones do not change it. Visits whose time is not known are left out.
    seconds: median(visits.filter((v) => v.seconds > 0).map((v) => v.seconds)),
    contacts: visits.filter((v) => v.contacts).length,
    enquiries: enquiries.length,
  };
}

const bucketOf = (at, hourly) => (hourly ? new Date(new Date(at).getTime() + IST).getUTCHours() : dayOf(at));

function series(visits, enquiries, { start, end, before, hourly }) {
  const group = (list, time) => list.reduce((map, x) => {
    const key = bucketOf(time(x), hourly);
    return map.set(key, [...(map.get(key) || []), x]);
  }, new Map());
  const inside = (r) => (t) => t >= r.start && t <= r.end;
  const parts = [{ start, end }, before].map((r) => [
    group(visits.filter((v) => inside(r)(+v.start)), (v) => v.start),
    group(enquiries.filter((e) => inside(r)(+e.createdAt)), (e) => e.createdAt),
  ]);
  const step = hourly ? 60 * 60 * 1000 : DAY;
  const points = [];
  for (let t = start; t <= end; t += step) {
    const back = t - (start - before.start);
    const at = ([v, e], time) => numbers(v.get(bucketOf(time, hourly)) || [], e.get(bucketOf(time, hourly)) || []);
    points.push({ at: new Date(t).toISOString(), now: at(parts[0], t), before: at(parts[1], back) });
  }
  return points;
}

const tally = (visits, nameOf) => {
  const rows = new Map();
  for (const v of visits) {
    const name = nameOf(v) || "Not known";
    const row = rows.get(name) || { name, visits: 0, engaged: 0, contacts: 0, enquiries: 0 };
    row.visits += 1;
    row.engaged += v.engaged ? 1 : 0;
    row.contacts += v.contacts ? 1 : 0;
    row.enquiries += v.sent ? 1 : 0;
    rows.set(name, row);
  }
  return [...rows.values()].map((r) => ({ ...r, engaged: rate(r.engaged, r.visits) })).sort((a, b) => b.visits - a.visits);
};

function topPages(visits) {
  const rows = new Map();
  for (const v of visits) {
    v.pages.forEach((p, i) => {
      const row = rows.get(p.page) || { page: p.page, views: 0, visitors: new Set(), times: [], scrolls: [], entries: 0, exits: 0 };
      row.views += 1;
      row.visitors.add(v.visitor);
      if (p.seconds) { row.times.push(p.seconds); row.scrolls.push(p.scroll); }
      if (i === 0) row.entries += 1;
      if (i === v.pages.length - 1) row.exits += 1;
      rows.set(p.page, row);
    });
  }
  return [...rows.values()].map((r) => ({
    page: r.page, views: r.views, visitors: r.visitors.size, seconds: median(r.times), scroll: median(r.scrolls), entries: r.entries, exitRate: rate(r.exits, r.views),
  })).sort((a, b) => b.views - a.views).slice(0, 100);
}

const PLANS = [["foundation", "Foundation"], ["advance", "Advance Growth"], ["elite", "Elite Mentor"]];

/**
 * The Overview tab.
 * logs, enquiries: of the period and the one before. drafts: unfinished enquiry forms.
 * seenBefore: ids of visitors who also came before the period.
 */
export function dashboard({ logs, enquiries, drafts, seenBefore, range, now = Date.now() }) {
  const all = visitsFrom(logs);
  const people = all.filter((v) => !v.robot && !v.staff);
  const inRange = (r) => (at) => +at >= r.start && +at <= r.end;
  const visits = people.filter((v) => inRange(range)(v.start));
  const current = enquiries.filter((e) => inRange(range)(e.createdAt));

  // How far each visit got: 1 opened the form, 2 parent details, 3 student details, 4 sent.
  // A later step includes the ones before it, so the numbers can only go down.
  const draftStep = new Map(drafts.filter((d) => d.session_id).map((d) => [d.session_id, d.stepReached || 1]));
  const level = (v) => (v.sent ? 4 : v.openedForm || draftStep.has(v.id) ? Math.min(3, Math.max(1, draftStep.get(v.id) || 1)) : 0);
  const reached = visits.map(level);
  const funnel = ["Visited the website", "Opened the enquiry form", "Filled parent details", "Filled student details", "Sent the enquiry"]
    .map((label, n) => ({ label, count: reached.filter((l) => l >= n).length }));

  const visitors = new Set(visits.map((v) => v.visitor));
  const returning = [...visitors].filter((id) => seenBefore.has(id)).length;
  const live = new Set(people.filter((v) => now - v.end < 5 * 60 * 1000).map((v) => v.visitor)).size;
  const chose = (key) => visits.filter((v) => v.events.some((e) => e.action === "choose_plan" && e.plan.toLowerCase().includes(key))).length;
  const outside = all.filter((v) => inRange(range)(v.start));

  return {
    now: numbers(visits, current),
    before: numbers(people.filter((v) => inRange(range.before)(v.start)), enquiries.filter((e) => inRange(range.before)(e.createdAt))),
    hourly: range.hourly,
    series: series(people, enquiries, range),
    live,
    newVisitors: visitors.size - returning, returningVisitors: returning,
    pageViews: visits.reduce((sum, v) => sum + v.pages.length, 0),
    funnel,
    sources: tally(visits, (v) => v.source),
    cities: tally(visits, (v) => v.city).slice(0, 12),
    devices: tally(visits, (v) => v.device),
    browsers: tally(visits, (v) => v.browser),
    systems: tally(visits, (v) => v.os),
    pages: topPages(visits),
    plans: PLANS.map(([key, name]) => ({ name, chosen: chose(key), enquiries: current.filter((e) => String(e.planType || "").toLowerCase().includes(key)).length })),
    leftOut: { robots: outside.filter((v) => v.robot && !v.staff).length, own: outside.filter((v) => v.staff).length },
  };
}

export const SHOW = {
  enquiry: (v) => v.sent, contact: (v) => v.contacts > 0, form: (v) => v.openedForm && !v.sent, engaged: (v) => v.engaged,
};

/** The Visitors tab: the newest visits of the period. */
export function visitList({ logs, range, show, limit = 100 }) {
  const visits = visitsFrom(logs).filter((v) => !v.robot && !v.staff && +v.start >= range.start && +v.start <= range.end);
  const list = SHOW[show] ? visits.filter(SHOW[show]) : visits;
  return {
    total: list.length,
    counts: Object.fromEntries([["all", visits.length], ...Object.entries(SHOW).map(([key, test]) => [key, visits.filter(test).length])]),
    visits: list.reverse().slice(0, limit).map(({ events, ...v }) => ({
      ...v, events: events.filter((e) => DONE_BY_VISITOR.has(e.action) || e.action === "database_saved_success" || e.action === "form_submitted")
        .filter((e, _, own) => e.action !== "form_submitted" || !own.some((o) => o.action === "database_saved_success")),
    })),
  };
}
