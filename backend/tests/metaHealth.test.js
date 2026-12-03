// Panel 2's "WhatsApp (Meta)" page, with Meta's Graph API replaced by a fake.
// Nothing here reaches Meta.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { buildMetaHealth, limitLabel } from "../utils/metaHealth.js";

const NOW = Date.parse("2026-12-03T12:00:00Z");

beforeEach(() => {
  process.env.META_WHATSAPP_TOKEN = "test-token";
  process.env.META_WABA_ID = "111";
  delete process.env.META_PHONE_NUMBER_ID;
  delete process.env.META_ACCESS_TOKEN;
});

const healthyPhone = {
  id: "222", display_phone_number: "+91 79807 75104", verified_name: "Saraswati Tutorials",
  status: "CONNECTED", quality_rating: "GREEN", name_status: "APPROVED", messaging_limit_tier: "TIER_1K",
  throughput: { level: "STANDARD" }, platform_type: "CLOUD_API",
  health_status: { can_send_message: "AVAILABLE", entities: [{ entity_type: "PHONE_NUMBER", id: "222", can_send_message: "AVAILABLE" }] },
};

/** A fake Graph API: answers by path, records what was asked. */
function fakeMeta({ phones = [healthyPhone], templates = [{ name: "tutor_options", status: "APPROVED", language: "en", category: "UTILITY" }],
  points = [{ start: 1, sent: 40, delivered: 39 }], error } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), auth: init.headers.Authorization });
    const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (error) return json(400, { error });
    const path = url.pathname.split("/").slice(2).join("/");
    const fields = url.searchParams.get("fields") || "";
    if (path === "111/phone_numbers") return json(200, { data: phones });
    if (path === "111/message_templates") return json(200, { data: templates, paging: {} });
    if (path === "111" && fields.startsWith("analytics")) return json(200, { analytics: { data_points: points } });
    if (path === "111") return json(200, { id: "111", name: "Saraswati", account_review_status: "APPROVED", health_status: { can_send_message: "AVAILABLE", entities: [] } });
    if (path === "222") return json(200, phones[0]);
    return json(404, { error: { message: "Unknown path " + path, code: 100 } });
  };
  return { fetchImpl, calls };
}

test("not set up: says which settings are missing and asks Meta nothing", async () => {
  delete process.env.META_WHATSAPP_TOKEN;
  const { fetchImpl, calls } = fakeMeta();
  const d = await buildMetaHealth({ fetchImpl, now: NOW });
  assert.equal(d.status, "unknown");
  assert.deepEqual(d.setup.missing, ["META_WHATSAPP_TOKEN"]);
  assert.equal(calls.length, 0);
});

test("healthy number: ok, with Meta's counts, and the token only ever in the header", async () => {
  const { fetchImpl, calls } = fakeMeta();
  const d = await buildMetaHealth({ hours: 24, fetchImpl, now: NOW });
  assert.equal(d.status, "ok", JSON.stringify(d.problems.concat(d.warnings)));
  assert.equal(d.phones[0].canSend, "AVAILABLE");
  assert.equal(d.phones[0].limit, "1,000 people a day");
  assert.equal(d.messages.sent, 40);
  assert.equal(d.messages.delivered, 39);
  assert.equal(d.messages.granularity, "HALF_HOUR");
  assert.ok(calls.every((c) => c.auth === "Bearer test-token" && !c.url.includes("test-token")));
  assert.ok(!JSON.stringify(d).includes("test-token"));
  const analytics = calls.find((c) => c.url.includes("analytics"));
  assert.match(decodeURIComponent(analytics.url), new RegExp(`start\\(${NOW / 1000 - 86400}\\)\\.end\\(${NOW / 1000}\\)`));
});

test("blocked number: a problem, with Meta's own reason and fix passed on", async () => {
  const blocked = {
    ...healthyPhone, quality_rating: "RED",
    health_status: {
      can_send_message: "BLOCKED",
      entities: [{ entity_type: "PHONE_NUMBER", id: "222", can_send_message: "BLOCKED", errors: [
        { error_code: 141006, error_description: "There is an error with the payment method.", possible_solution: "Add a valid payment method in WhatsApp Manager." },
      ] }],
    },
  };
  const d = await buildMetaHealth({ fetchImpl: fakeMeta({ phones: [blocked] }).fetchImpl, now: NOW });
  assert.equal(d.status, "bad");
  assert.ok(d.problems.some((p) => p.includes("cannot send") && p.includes("blocked")));
  assert.ok(d.problems.some((p) => p.includes("low quality rating")));
  assert.deepEqual(d.phones[0].issues[0], {
    where: "phone number", canSend: "BLOCKED", code: 141006,
    text: "There is an error with the payment method.", fix: "Add a valid payment method in WhatsApp Manager.",
  });
});

test("paused template is a problem; rejected is a warning with its reason", async () => {
  const d = await buildMetaHealth({
    fetchImpl: fakeMeta({ templates: [
      { name: "tutor_options", status: "PAUSED", language: "en", quality_score: { score: "RED" } },
      { name: "old_promo", status: "REJECTED", language: "en", rejected_reason: "PROMOTIONAL" },
      { name: "agreement_signed", status: "APPROVED", language: "en", rejected_reason: "NONE" },
    ] }).fetchImpl,
    now: NOW,
  });
  assert.equal(d.status, "bad");
  assert.ok(d.problems.some((p) => p.includes("tutor_options")));
  assert.ok(d.warnings.some((w) => w.includes("old_promo")));
  assert.equal(d.templates.find((t) => t.name === "old_promo").reason, "PROMOTIONAL");
  assert.equal(d.templates.find((t) => t.name === "agreement_signed").reason, "");
});

test("few messages delivered is flagged; a handful of sends is not judged", async () => {
  const low = await buildMetaHealth({ fetchImpl: fakeMeta({ points: [{ start: 1, sent: 50, delivered: 20 }] }).fetchImpl, now: NOW });
  assert.equal(low.status, "bad");
  assert.ok(low.problems.some((p) => p.includes("40%")));
  const few = await buildMetaHealth({ fetchImpl: fakeMeta({ points: [{ start: 1, sent: 4, delivered: 1 }] }).fetchImpl, now: NOW });
  assert.equal(few.status, "ok");
});

test("an expired token is explained once, in plain words", async () => {
  const d = await buildMetaHealth({
    fetchImpl: fakeMeta({ error: { message: "Error validating access token: Session has expired", code: 190 } }).fetchImpl,
    now: NOW,
  });
  assert.equal(d.status, "bad");
  assert.equal(d.problems.length, 1);
  assert.match(d.problems[0], /expired, was revoked, or is wrong/);
});

test("one phone number id set: only that number is asked for; long periods count by day", async () => {
  process.env.META_PHONE_NUMBER_ID = "222";
  const { fetchImpl, calls } = fakeMeta();
  const d = await buildMetaHealth({ hours: 168, fetchImpl, now: NOW });
  assert.equal(d.phones.length, 1);
  assert.ok(calls.some((c) => new URL(c.url).pathname.endsWith("/222")));
  assert.ok(!calls.some((c) => c.url.includes("phone_numbers")));
  assert.equal(d.messages.granularity, "DAY");
});

test("daily limit labels", () => {
  assert.equal(limitLabel("TIER_250"), "250 people a day");
  assert.equal(limitLabel("TIER_UNLIMITED"), "Unlimited");
  assert.equal(limitLabel(""), "");
});
