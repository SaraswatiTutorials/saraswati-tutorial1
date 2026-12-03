/**
 * metaHealth.js — WhatsApp straight from Meta (the WhatsApp Business Platform),
 * for Panel 2. Odoo sends our messages, but only Meta knows whether the number
 * may send at all, why it is limited or blocked, the number's quality rating
 * and daily limit, each template's status, and how many messages it delivered.
 *
 * Only reads (GET) from the Graph API. Needs, in the server's environment:
 *   META_WHATSAPP_TOKEN    a system-user access token with the
 *                          whatsapp_business_management permission
 *   META_WABA_ID           the WhatsApp Business Account id
 *   META_PHONE_NUMBER_ID   optional: only this number (otherwise every number
 *                          on the account)
 *   META_GRAPH_VERSION     optional, default v23.0
 * The token is sent as a header and never returned or logged.
 */

const GRAPH = "https://graph.facebook.com";
const TIMEOUT_MS = 10000;

const env = () => ({
  token: String(process.env.META_WHATSAPP_TOKEN || process.env.META_ACCESS_TOKEN || "").trim(),
  wabaId: String(process.env.META_WABA_ID || "").trim(),
  phoneId: String(process.env.META_PHONE_NUMBER_ID || "").trim(),
  version: String(process.env.META_GRAPH_VERSION || "v23.0").trim(),
});

export const metaConfigured = () => {
  const e = env();
  return !!(e.token && e.wabaId);
};

class GraphError extends Error {
  constructor(message, { code, subcode, status } = {}) {
    super(message);
    this.code = code;
    this.subcode = subcode;
    this.status = status;
  }
}

/** One Graph API GET. `fetchImpl` is for the tests. */
async function graph(path, params = {}, { fetchImpl = fetch } = {}) {
  const e = env();
  const url = new URL(`${GRAPH}/${e.version}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  let res;
  try {
    res = await fetchImpl(url, { headers: { Authorization: `Bearer ${e.token}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    throw new GraphError(err.name === "TimeoutError" ? "Meta did not answer within 10 seconds." : `Could not reach Meta: ${err.message}`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const er = body.error || {};
    throw new GraphError(er.error_user_msg || er.message || `Meta answered HTTP ${res.status}.`, {
      code: er.code, subcode: er.error_subcode, status: res.status,
    });
  }
  return body;
}

/** Plain words for what went wrong asking Meta. */
function explain(err) {
  if (err.code === 190) return "Meta refused the access token: it has expired, was revoked, or is wrong. Make a new one and update META_WHATSAPP_TOKEN.";
  if (err.code === 10 || err.code === 200 || err.code === 3) return `The token is missing a permission (it needs whatsapp_business_management): ${err.message}`;
  if (err.code === 100) return `Meta does not recognise an id; check META_WABA_ID and META_PHONE_NUMBER_ID. (${err.message})`;
  if (err.code === 4 || err.code === 80008 || err.code === 613) return "Meta is limiting how often this token may ask; try again in a few minutes.";
  return err.message;
}

const LIMIT_TIER = {
  TIER_50: 50, TIER_250: 250, TIER_1K: 1000, TIER_2K: 2000, TIER_10K: 10000, TIER_100K: 100000, TIER_UNLIMITED: null,
};
export const limitLabel = (tier) => {
  if (!tier) return "";
  if (tier === "TIER_UNLIMITED") return "Unlimited";
  const n = LIMIT_TIER[tier];
  return n ? `${n.toLocaleString("en-IN")} people a day` : tier;
};

/** health_status → { canSend, issues: [{ where, code, text, fix }] } */
function readHealth(h) {
  if (!h) return { canSend: "", issues: [] };
  const issues = [];
  for (const ent of h.entities || []) {
    for (const er of ent.errors || []) {
      issues.push({
        where: String(ent.entity_type || "").replace(/_/g, " ").toLowerCase(),
        canSend: ent.can_send_message || "",
        code: er.error_code ?? null,
        text: er.error_description || "",
        fix: er.possible_solution || "",
      });
    }
  }
  return { canSend: h.can_send_message || "", issues };
}

const PHONE_FIELDS = [
  "id", "display_phone_number", "verified_name", "status", "quality_rating", "name_status",
  "messaging_limit_tier", "throughput", "code_verification_status", "platform_type", "health_status",
].join(",");

async function readPhones(e, opts) {
  if (e.phoneId) return [await graph(e.phoneId, { fields: PHONE_FIELDS }, opts)];
  const body = await graph(`${e.wabaId}/phone_numbers`, { fields: PHONE_FIELDS, limit: "25" }, opts);
  return body.data || [];
}

async function readTemplates(e, opts) {
  const out = [];
  let after = "";
  for (let page = 0; page < 5; page++) {
    const params = { fields: "name,status,category,language,quality_score,rejected_reason", limit: "100" };
    if (after) params.after = after;
    const body = await graph(`${e.wabaId}/message_templates`, params, opts);
    out.push(...(body.data || []));
    after = body.paging?.next ? body.paging?.cursors?.after : "";
    if (!after) break;
  }
  return out;
}

/** Messages Meta counted as sent and delivered, per day or half hour, for the period. */
async function readAnalytics(e, hours, opts, now) {
  const end = Math.floor(now / 1000);
  const start = end - hours * 3600;
  const granularity = hours <= 48 ? "HALF_HOUR" : "DAY";
  const body = await graph(e.wabaId, { fields: `analytics.start(${start}).end(${end}).granularity(${granularity})` }, opts);
  const points = body.analytics?.data_points || [];
  const sent = points.reduce((n, p) => n + (p.sent || 0), 0);
  const delivered = points.reduce((n, p) => n + (p.delivered || 0), 0);
  return {
    granularity,
    sent,
    delivered,
    points: points.map((p) => ({ start: new Date(p.start * 1000).toISOString(), sent: p.sent || 0, delivered: p.delivered || 0 })),
  };
}

const settle = (p) => p.then((value) => ({ value }), (error) => ({ error }));

/**
 * Everything the Panel 2 "WhatsApp (Meta)" page shows.
 * { status: "ok" | "warn" | "bad" | "unknown", problems, warnings, setup?, account, phones, templates, messages, checkedAt }
 */
export async function buildMetaHealth({ hours = 24, fetchImpl, now = Date.now() } = {}) {
  const e = env();
  const checkedAt = new Date(now).toISOString();
  if (!e.token || !e.wabaId) {
    return {
      status: "unknown", problems: [], warnings: [], checkedAt, hours,
      setup: { missing: [!e.token && "META_WHATSAPP_TOKEN", !e.wabaId && "META_WABA_ID"].filter(Boolean) },
    };
  }

  const opts = fetchImpl ? { fetchImpl } : {};
  const [account, phones, templates, messages] = await Promise.all([
    settle(graph(e.wabaId, { fields: "id,name,account_review_status,health_status" }, opts)),
    settle(readPhones(e, opts)),
    settle(readTemplates(e, opts)),
    settle(readAnalytics(e, hours, opts, now)),
  ]);

  const problems = [];
  const warnings = [];

  // A token or id problem fails every call the same way: say it once.
  const firstError = [account, phones, templates, messages].find((r) => r.error)?.error;
  if (firstError && [account, phones].every((r) => r.error)) {
    return { status: "bad", problems: [explain(firstError)], warnings: [], checkedAt, hours, error: explain(firstError) };
  }

  let acc = null;
  if (account.error) warnings.push(`Could not read the WhatsApp account: ${explain(account.error)}`);
  else {
    const h = readHealth(account.value.health_status);
    acc = { id: account.value.id, name: account.value.name || "", review: account.value.account_review_status || "", ...h };
    if (acc.review === "REJECTED") problems.push("Meta rejected the WhatsApp Business Account review.");
    else if (acc.review === "PENDING") warnings.push("Meta is still reviewing the WhatsApp Business Account.");
  }

  let phoneList = [];
  if (phones.error) problems.push(`Could not read the phone number from Meta: ${explain(phones.error)}`);
  else {
    phoneList = phones.value.map((p) => {
      const h = readHealth(p.health_status);
      return {
        id: p.id,
        number: p.display_phone_number || "",
        name: p.verified_name || "",
        status: p.status || "",
        quality: p.quality_rating || "",
        nameStatus: p.name_status || "",
        limitTier: p.messaging_limit_tier || "",
        limit: limitLabel(p.messaging_limit_tier),
        throughput: p.throughput?.level || "",
        platform: p.platform_type || "",
        ...h,
      };
    });
    if (!phoneList.length) problems.push("Meta lists no phone number on this WhatsApp account.");
    for (const p of phoneList) {
      const who = p.number || p.id;
      if (p.canSend === "BLOCKED") problems.push(`${who} cannot send WhatsApp messages: Meta has blocked it.`);
      else if (p.canSend === "LIMITED") warnings.push(`${who} can send, with limits set by Meta.`);
      if (p.status && !["CONNECTED", "MIGRATED"].includes(p.status)) problems.push(`${who} is ${p.status.toLowerCase()} in Meta, not connected.`);
      if (p.quality === "RED") problems.push(`${who} has a low quality rating: people are blocking or reporting its messages. Meta may lower its limit.`);
      else if (p.quality === "YELLOW") warnings.push(`${who} has a medium quality rating: some people are blocking or reporting its messages.`);
    }
  }
  if (acc?.canSend === "BLOCKED") problems.push("Meta has blocked sending for the whole WhatsApp account.");
  else if (acc?.canSend === "LIMITED") warnings.push("Meta has limited sending for the WhatsApp account.");

  let templateList = [];
  if (templates.error) warnings.push(`Could not read the templates from Meta: ${explain(templates.error)}`);
  else {
    templateList = templates.value.map((t) => ({
      name: t.name, language: t.language || "", category: t.category || "", status: t.status || "",
      quality: t.quality_score?.score || "", reason: t.rejected_reason && t.rejected_reason !== "NONE" ? t.rejected_reason : "",
    })).sort((a, b) => a.name.localeCompare(b.name));
    const paused = templateList.filter((t) => ["PAUSED", "DISABLED"].includes(t.status));
    if (paused.length) problems.push(`Meta has paused or disabled ${paused.length === 1 ? "a template" : paused.length + " templates"}: ${paused.map((t) => t.name).join(", ")}. Messages using ${paused.length === 1 ? "it" : "them"} do not go out.`);
    const rejected = templateList.filter((t) => t.status === "REJECTED");
    if (rejected.length) warnings.push(`${rejected.length === 1 ? "A template was" : rejected.length + " templates were"} rejected: ${rejected.map((t) => t.name).join(", ")}.`);
  }

  let msg = null;
  if (messages.error) warnings.push(`Could not read the message counts from Meta: ${explain(messages.error)}`);
  else {
    msg = messages.value;
    const rate = msg.sent ? msg.delivered / msg.sent : null;
    msg.deliveredRate = rate;
    if (msg.sent >= 10 && rate < 0.6) problems.push(`Only ${Math.round(rate * 100)}% of the messages sent were delivered, by Meta's count.`);
    else if (msg.sent >= 10 && rate < 0.85) warnings.push(`${Math.round(rate * 100)}% of the messages sent were delivered, by Meta's count.`);
  }

  return {
    status: problems.length ? "bad" : warnings.length ? "warn" : "ok",
    problems, warnings, checkedAt, hours,
    graphVersion: e.version,
    account: acc, phones: phoneList, templates: templateList, messages: msg,
  };
}
