import test from "node:test";
import assert from "node:assert/strict";
import { funnelStats, linkName, liveReviewCount, reviewsGained, visitUpdate } from "../utils/reviewFunnel.js";

const now = Date.parse("2027-01-10T06:00:00Z");
const ids = { visit_id: "visit-0001", visitor_id: "person-0001" };

test("link names are cleaned; an empty one is direct", () => {
  assert.equal(linkName("WhatsApp Jan!"), "whatsapp-jan");
  assert.equal(linkName(""), "direct");
  assert.equal(linkName({ $gt: "" }), "direct");
});

test("bad ids, unknown steps and bots are not saved", () => {
  assert.equal(visitUpdate({ ...ids, step: "hack" }), null);
  assert.equal(visitUpdate({ step: "open", visit_id: { $ne: 1 }, visitor_id: "person-0001" }), null);
  assert.equal(visitUpdate({ ...ids, step: "open" }, "WhatsApp/2.23 A"), null); // link preview
  assert.equal(visitUpdate({ ...ids, step: "open" }, "Googlebot/2.1"), null);
});

test("a step becomes an update, and anything extra is left out", () => {
  const { filter, update } = visitUpdate({ ...ids, step: "google", from: "qr", text: "secret words" }, "Chrome", new Date(now));
  assert.deepEqual(filter, { visit_id: "visit-0001" });
  assert.equal(update.$setOnInsert.from, "qr");
  assert.deepEqual(update.$inc, { googleClicks: 1 });
  assert.ok(!JSON.stringify(update).includes("secret"));
  assert.equal(visitUpdate({ ...ids, step: "open" }).update.$set, undefined); // MongoDB refuses an empty $set
});

const visit = (who, from, extra = {}) => ({ visitor_id: who, from, device: "Mobile", createdAt: new Date(now), ...extra });

test("people are counted once, by link and by day", () => {
  const at = new Date(now);
  const s = funnelStats([
    visit("a", "whatsapp"), visit("a", "whatsapp", { googleAt: at, postedAt: at }), visit("b", "whatsapp"), visit("c", "qr", { googleAt: at, accountAt: at }),
  ], { period: "7d", now });
  assert.deepEqual(s.totals, { opened: 3, clicked: 2, posted: 1, clickRate: 67, changedAccount: 1 });
  assert.deepEqual(s.links[0], { from: "whatsapp", opened: 2, clicked: 1, posted: 1, clickRate: 50 });
  assert.equal(s.daily.length, 7);
  assert.deepEqual(s.daily.at(-1), { date: "2027-01-10", opened: 3, clicked: 2 });
});

test("new reviews: the number now minus the one saved before the period", () => {
  const counts = [{ day: "2027-01-08", count: 112 }, { day: "2026-12-20", count: 100 }, { day: "2027-01-02", count: 105 }];
  const start = new Date("2027-01-03T18:30:00Z"); // 4 January in India
  assert.deepEqual(reviewsGained(counts, null, start, now), { current: { day: "2027-01-08", count: 112 }, since: { day: "2027-01-02", count: 105 }, gained: 7 });
  assert.equal(reviewsGained(counts, 115, start, now).gained, 10);
});

test("new reviews: nothing to compare yet is null, never 0", () => {
  const start = new Date(now);
  assert.equal(reviewsGained([], null, start, now).gained, null);
  assert.equal(reviewsGained([{ day: "2027-01-10", count: 100 }], null, start, now).gained, null);
  assert.equal(reviewsGained([], 100, start, now).gained, null);
});

test("Google is not asked without a key, and a refusal gives null", async () => {
  const fail = () => { throw new Error("should not be called"); };
  assert.equal(await liveReviewCount({ env: {}, fetchImpl: fail }), null);
  const refused = async () => ({ ok: false, status: 403, json: async () => ({ error: { message: "no" } }) });
  const quiet = { error() {} };
  assert.equal(await liveReviewCount({ env: { GOOGLE_PLACES_KEY: "k" }, fetchImpl: refused, now, log: quiet }), null);
  const ok = async () => ({ ok: true, json: async () => ({ userRatingCount: 128, rating: 4.8 }) });
  assert.deepEqual(await liveReviewCount({ env: { GOOGLE_PLACES_KEY: "k" }, fetchImpl: ok, now: now + 6 * 60 * 1000, log: quiet }), { count: 128, rating: 4.8 });
});

test("choosing another account counts as going to Google", () => {
  const at = new Date(now);
  assert.deepEqual(visitUpdate({ ...ids, step: "account" }, "Chrome", at).update.$min, { accountAt: at, googleAt: at });
});
