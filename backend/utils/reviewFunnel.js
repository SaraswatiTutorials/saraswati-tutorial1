// Review funnel: checks what the review page sends, and adds it up for the admin (Insights →
// Google Reviews). No database here, so it is easy to test.
import { DAY, DEVICES, dayOf, periodStart } from "./pageInteractions.js";

export const STEPS = ["open", "google", "account", "posted"];
const BOT = /bot\b|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|whatsapp\/|preview/i;
const ID = /^[\w-]{8,80}$/;

/** The name in a link: small letters, numbers and dashes. */
export const linkName = (value) =>
  (typeof value === "string" ? value : "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "direct";

/** One step sent by the page → the MongoDB update, or null when it must not be saved. */
export function visitUpdate(body, userAgent = "", now = new Date()) {
  if (!body || typeof body !== "object" || BOT.test(userAgent)) return null;
  if (![body.visit_id, body.visitor_id].every((id) => typeof id === "string" && ID.test(id))) return null;
  if (!STEPS.includes(body.step)) return null;
  const update = {
    $setOnInsert: {
      visitor_id: body.visitor_id, from: linkName(body.from),
      device: DEVICES.includes(body.device) ? body.device : "Desktop", inApp: body.inApp === true,
    },
  };
  if (body.staff === true) update.$set = { staff: true };
  // $min keeps the first time, even when a later press arrives
  if (body.step === "google") { update.$min = { googleAt: now }; update.$inc = { googleClicks: 1 }; }
  // Google opens the review box after the account is chosen, so this is going to Google too
  if (body.step === "account") update.$min = { accountAt: now, googleAt: now };
  if (body.step === "posted") update.$min = { postedAt: now };
  return { filter: { visit_id: body.visit_id }, update };
}

const rate = (part, all) => (all ? Math.round((part / all) * 100) : 0);

// People, not openings: a person who opens the link three times and presses once is 1 and 1
function people(visits) {
  const who = (list) => new Set(list.map((v) => v.visitor_id)).size;
  const opened = who(visits);
  const clicked = who(visits.filter((v) => v.googleAt));
  const posted = who(visits.filter((v) => v.postedAt));
  return { opened, clicked, posted, clickRate: rate(clicked, opened) };
}

function groups(visits, key, name) {
  const found = new Map();
  for (const v of visits) {
    const k = key(v);
    if (!found.has(k)) found.set(k, []);
    found.get(k).push(v);
  }
  return [...found].map(([k, list]) => ({ [name]: k, ...people(list) })).sort((a, b) => b.opened - a.opened);
}

/**
 * New reviews on Google since the period began. Google does not say who wrote a review or which
 * link they used, so this is the whole profile: the number now minus the number saved before.
 * counts: [{ day, count }]; live: today's number read from Google, or null.
 */
export function reviewsGained(counts, live, start, now = Date.now()) {
  const list = [...counts].sort((a, b) => a.day.localeCompare(b.day));
  const last = list.at(-1);
  const current = Number.isFinite(live) ? { day: dayOf(now), count: live } : last ? { day: last.day, count: last.count } : null;
  const first = dayOf(start);
  const base = list.filter((c) => c.day <= first).at(-1) || list[0];
  if (!current) return { current: null, since: null, gained: null };
  // One number only: nothing to compare it with yet
  if (!base || (!Number.isFinite(live) && base.day === current.day)) return { current, since: null, gained: null };
  return { current, since: { day: base.day, count: base.count }, gained: current.count - base.count };
}

export function funnelStats(visits, { period, counts = [], live = null, now = Date.now() }) {
  const start = periodStart(period, now);
  const byDay = new Map();
  for (let t = start.getTime(); t <= now; t += DAY) byDay.set(dayOf(t), []);
  for (const v of visits) byDay.get(dayOf(v.createdAt))?.push(v);
  return {
    totals: { ...people(visits), changedAccount: new Set(visits.filter((v) => v.accountAt).map((v) => v.visitor_id)).size },
    daily: [...byDay].map(([date, list]) => { const { opened, clicked } = people(list); return { date, opened, clicked }; }),
    links: groups(visits, (v) => v.from, "from"),
    devices: groups(visits, (v) => v.device, "device"),
    google: reviewsGained(counts, live, start, now),
  };
}

export const GOOGLE_PLACE_ID = "ChIJv0JpYGxayakRuMY3NouHYi8"; // Saraswati Tutorials on Google

/**
 * The number of reviews on the profile now, read from Google (Places API). Needs
 * GOOGLE_PLACES_KEY; without it the admin types the number in. Kept in memory for an hour, not
 * saved: Google's terms do not allow keeping its numbers.
 */
let cached = { at: 0, value: null };
export async function liveReviewCount({ env = process.env, fetchImpl = fetch, now = Date.now(), log = console } = {}) {
  const key = String(env.GOOGLE_PLACES_KEY || "").trim();
  if (!key) return null;
  if (now - cached.at < 60 * 60 * 1000) return cached.value;
  let value = null;
  try {
    const res = await fetchImpl(`https://places.googleapis.com/v1/places/${GOOGLE_PLACE_ID}`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount" }, signal: AbortSignal.timeout(6000),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
    if (Number.isFinite(data.userRatingCount)) value = { count: data.userRatingCount, rating: data.rating ?? null };
  } catch (error) {
    log.error("[ReviewFunnel] Could not read the review count from Google:", error.message);
  }
  // After a failure, ask again in 5 minutes
  cached = { at: value ? now : now - 55 * 60 * 1000, value };
  return value;
}
