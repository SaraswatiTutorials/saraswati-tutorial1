// Admin panel → Insights → Page Interaction. Checks what the website sends about a page
// visit, and adds the visits up for the admin. No database here, so it is easy to test.

export const ACTION_KINDS = ["whatsapp", "call", "email", "link", "button", "field"];
export const DEVICES = ["Mobile", "Tablet", "Desktop"];
export const PERIODS = { today: 1, "7d": 7, "30d": 30, "90d": 90 };
const MAX_SECTIONS = 40;
const MAX_ACTIONS = 80;
export const DAY = 24 * 60 * 60 * 1000;
const IST = 5.5 * 60 * 60 * 1000;

// Logins, dashboards and one-time links are never recorded (same list as the website's)
export const PRIVATE = /^\/(admin|teacher|parent\/|parent-dashboard|blog-login|tutor-feedback|demo-time|payment|join-community)/;
const BOT = /bot\b|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|preview/i;
const ID = /^[\w-]{6,80}$/;

// Emails and long numbers are hidden, in case one ever appears in a button or a heading
const text = (value, max) =>
  (typeof value === "string" ? value : "")
    .replace(/\S+@\S+/g, "•••").replace(/\+?\d(?:[\s-]?\d){5,}/g, "•••").replace(/\s+/g, " ").trim().slice(0, max);
const number = (value, max) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};
// Small letters: /Partial-verification and /partial-verification open the same page
export const pathOf = (value) => {
  const path = (typeof value === "string" ? value : "").split(/[?#]/)[0].slice(0, 200).toLowerCase();
  return path.startsWith("/") ? path.replace(/\/+$/, "") || "/" : "";
};

// The browser names one source in two ways ("Direct", "Direct Visit") and passes ad tags on as
// they are ("ig", "fb"): one name for each here
const SOURCES = [
  [/^(direct|none$)/i, "Direct Visit"], [/google|gmb|adwords/i, "Google"], [/whatsapp|^wa$/i, "WhatsApp"],
  [/instagram|^ig$/i, "Instagram"], [/facebook|^fb$|^meta$/i, "Facebook"], [/youtube|^yt$/i, "YouTube"],
  [/chatgpt|openai/i, "ChatGPT"], [/referral/i, "Other websites"],
];
export const sourceOf = (value) => {
  const source = text(value, 40);
  return source ? SOURCES.find(([like]) => like.test(source))?.[1] || source : "Direct Visit";
};

/** One visit as sent by the browser → the record to save, or null when it must not be saved. */
export function cleanView(body, userAgent = "") {
  if (!body || typeof body !== "object" || BOT.test(userAgent)) return null;
  const page = pathOf(body.page);
  if (![body.view_id, body.visitor_id, body.session_id].every((id) => typeof id === "string" && ID.test(id))) return null;
  if (!page || PRIVATE.test(page)) return null;

  const sections = (Array.isArray(body.sections) ? body.sections : []).slice(0, MAX_SECTIONS)
    .map((s) => ({
      key: text(s?.key, 60), name: text(s?.name, 80), order: number(s?.order, 200),
      seen: s?.seen === true, seconds: number(s?.seconds, 7200), clicks: number(s?.clicks, 1000),
    }))
    .filter((s) => s.key);
  const actions = (Array.isArray(body.actions) ? body.actions : []).slice(0, MAX_ACTIONS)
    .filter((a) => ACTION_KINDS.includes(a?.kind))
    .map((a) => ({
      section: text(a.section, 60), label: text(a.label, 60) || "No name", kind: a.kind,
      to: String(a.to || "").startsWith("/") ? pathOf(a.to) : text(a.to, 80), count: number(a.count, 1000) || 1,
    }));
  const clicked = actions.filter((a) => a.kind !== "field");
  const total = (list) => list.reduce((sum, a) => sum + a.count, 0);
  // Steps of a form stand in the same place: the later step wins
  const lowest = sections.filter((s) => s.seen).reduce((low, s) => (!low || s.order >= low.order ? s : low), null);

  return {
    view_id: body.view_id, seq: number(body.seq, 1e6), visitor_id: body.visitor_id, session_id: body.session_id,
    page, prevPage: pathOf(body.prevPage),
    device: DEVICES.includes(body.device) ? body.device : "Desktop",
    source: sourceOf(body.source),
    staff: body.staff === true,
    seconds: number(body.seconds, 7200), scroll: number(body.scroll, 100),
    clicks: total(clicked), contacts: total(clicked.filter((a) => a.kind === "whatsapp" || a.kind === "call")),
    lastSection: lowest?.key || "", lastField: text(body.lastField, 60), sections, actions,
  };
}

/** Start of the period: whole days in Indian time, today included. */
export function periodStart(period, now = Date.now()) {
  const days = Object.hasOwn(PERIODS, period) ? PERIODS[period] : 7;
  const midnight = Math.floor((now + IST) / DAY) * DAY - IST;
  return new Date(midnight - (days - 1) * DAY);
}
export const dayOf = (date) => new Date(new Date(date).getTime() + IST).toISOString().slice(0, 10);

export function viewFilter(query = {}, now = Date.now()) {
  const filter = { createdAt: { $gte: periodStart(query.period, now) } };
  if (DEVICES.includes(query.device)) filter.device = query.device;
  if (typeof query.source === "string" && query.source) filter.source = query.source.slice(0, 40);
  if (query.staff !== "1") filter.staff = { $ne: true };
  return filter;
}

const percent = (part, whole) => (whole ? Math.min(100, Math.round((part / whole) * 100)) : 0);
const average = (sum, count) => (count ? Math.round(sum / count) : 0);
const bump = (map, key, by = 1) => map.set(key, (map.get(key) || 0) + by);
const ranked = (map) => [...map].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

function daysFrom(start, now) {
  const days = new Map();
  for (let t = start.getTime(); t <= now; t += DAY) days.set(dayOf(t), 0);
  return days;
}

function totals() {
  return { views: 0, visitors: new Set(), seconds: 0, scroll: 0, clicks: 0, contacts: 0, withClick: 0, contacted: 0, next: 0 };
}
function count(t, v) {
  t.views += 1;
  t.visitors.add(v.visitor_id);
  t.seconds += v.seconds || 0;
  t.scroll += v.scroll || 0;
  t.clicks += v.clicks || 0;
  t.contacts += v.contacts || 0;
  if (v.clicks) t.withClick += 1;
  if (v.contacts) t.contacted += 1;
}
const finish = (t) => ({
  views: t.views, visitors: t.visitors.size, avgSeconds: average(t.seconds, t.views), avgScroll: average(t.scroll, t.views),
  clicks: t.clicks, contacts: t.contacts, clickRate: percent(t.withClick, t.views), contactRate: percent(t.contacted, t.views),
});

/** All pages together. views: any iterable (also a database cursor) of saved visits. */
export async function overview(views, { start, now = Date.now() }) {
  const all = totals();
  const pages = new Map();
  const next = new Map();
  const days = daysFrom(start, now);
  const devices = new Map();
  const sources = new Map();
  const sessions = new Set();
  for await (const v of views) {
    count(all, v);
    if (!pages.has(v.page)) pages.set(v.page, totals());
    count(pages.get(v.page), v);
    if (v.prevPage) bump(next, v.prevPage);
    bump(days, dayOf(v.createdAt));
    bump(devices, v.device);
    bump(sources, v.source);
    sessions.add(v.session_id);
  }
  return {
    totals: { ...finish(all), sessions: sessions.size, pagesPerSession: sessions.size ? Math.round((all.views / sessions.size) * 10) / 10 : 0 },
    daily: [...days].map(([date, count]) => ({ date, count })),
    devices: ranked(devices),
    sources: ranked(sources),
    pages: [...pages].map(([page, t]) => ({ page, ...finish(t), leftRate: 100 - percent(next.get(page) || 0, t.views) }))
      .sort((a, b) => b.views - a.views).slice(0, 200),
  };
}

/**
 * One page, section by section. views: its visits, newest first (so the newest name of a
 * section is shown). nextViews: visits whose previous page was this one.
 */
export async function pageDetail(views, nextViews, { start, now = Date.now() }) {
  const all = totals();
  const sections = new Map();
  const stopped = new Map();
  const actions = new Map();
  const fields = new Map();
  const lastFields = new Map();
  const next = new Map();
  const days = daysFrom(start, now);
  const scrolled = [25, 50, 75, 100].map((depth) => ({ depth, count: 0 }));

  for await (const v of views) {
    count(all, v);
    bump(days, dayOf(v.createdAt));
    for (const s of scrolled) if ((v.scroll || 0) >= (s.depth === 100 ? 98 : s.depth)) s.count += 1;
    if (v.lastSection) bump(stopped, v.lastSection);
    if (v.lastField) bump(lastFields, v.lastField);
    for (const s of v.sections || []) {
      if (!sections.has(s.key)) sections.set(s.key, { key: s.key, name: s.name || s.key, orders: 0, present: 0, reached: 0, seconds: 0, clicks: 0, clickedBy: 0 });
      const row = sections.get(s.key);
      row.orders += s.order || 0;
      row.present += 1;
      if (s.seen) row.reached += 1;
      row.seconds += s.seconds || 0;
      row.clicks += s.clicks || 0;
      if (s.clicks) row.clickedBy += 1;
    }
    const opened = new Set();
    for (const a of v.actions || []) {
      if (a.kind === "field") {
        if (!fields.has(a.label)) fields.set(a.label, 0);
        if (!opened.has(a.label)) fields.set(a.label, fields.get(a.label) + 1);
        opened.add(a.label);
        continue;
      }
      const id = JSON.stringify([a.section, a.label, a.kind, a.to]);
      if (!actions.has(id)) actions.set(id, { section: a.section, label: a.label, kind: a.kind, to: a.to || "", count: 0, visits: 0 });
      actions.get(id).count += a.count || 1;
      actions.get(id).visits += 1;
    }
  }
  let continued = 0;
  for await (const v of nextViews) { bump(next, v.page); continued += 1; }

  const name = (key) => sections.get(key)?.name || "Rest of the page";
  return {
    totals: { ...finish(all), leftRate: 100 - percent(continued, all.views) },
    daily: [...days].map(([date, count]) => ({ date, count })),
    scroll: scrolled.map((s) => ({ depth: s.depth, rate: percent(s.count, all.views) })),
    sections: [...sections.values()].sort((a, b) => a.orders / a.present - b.orders / b.present || b.reached - a.reached).map((s) => ({
      key: s.key, name: s.name, reached: s.reached, reachRate: percent(s.reached, all.views),
      avgSeconds: average(s.seconds, s.reached), clicks: s.clicks, clickRate: percent(s.clickedBy, s.reached),
      stopped: stopped.get(s.key) || 0, stopRate: percent(stopped.get(s.key) || 0, all.views),
    })),
    actions: [...actions.values()].sort((a, b) => b.count - a.count).slice(0, 50).map((a) => ({ ...a, section: name(a.section) })),
    fields: [...fields].map(([label, visits]) => ({ label, visits, rate: percent(visits, all.views), last: lastFields.get(label) || 0 }))
      .sort((a, b) => b.visits - a.visits).slice(0, 40),
    nextPages: ranked(next).slice(0, 10),
  };
}
