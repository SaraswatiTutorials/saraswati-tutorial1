/**
 * WhatsApp Service — Saraswati Tutorials
 *
 * Sends WhatsApp messages to tutors via the existing Odoo WhatsApp Business Account.
 * Uses Odoo's JSON-RPC API to dispatch messages.
 *
 * Logic:
 *   - If the tutor has an active WhatsApp conversation within 24 hours → free-form text
 *   - If outside 24-hour window → approved template message
 *   - Retry up to MAX_RETRIES times for temporary failures
 *   - Permanent failures are NOT retried (invalid number, template missing, policy)
 *
 * Environment variables required:
 *   ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_PASSWORD
 *   WHATSAPP_TEMPLATE_NAME  (approved Meta template name, e.g. "tutor_broadcast_v1")
 *   WHATSAPP_TEMPLATE_LANG  (e.g. "en")
 */

import dotenv from "dotenv";
import fetch from "node-fetch";
import { watchOdooCall } from "./odooCallLog.js";
import { classOrdinal } from "./classOrdinal.js";
import { makeOdooUidCache } from "./odooUidCache.js";

dotenv.config();

const ODOO_URL = process.env.ODOO_URL;
const DB = process.env.ODOO_DB;
const USERNAME = process.env.ODOO_USERNAME;
const PASSWORD = process.env.ODOO_PASSWORD;
const TEMPLATE_NAME = process.env.WHATSAPP_TEMPLATE_NAME || "tutor_broadcast_v1";
const TEMPLATE_LANG = process.env.WHATSAPP_TEMPLATE_LANG || "en";

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

// Errors that should NOT be retried
const PERMANENT_FAILURE_PATTERNS = [
  "values to meta in the wrong order", // a template Odoo would scramble (the byPlaceholder check below)
  "invalid number",
  "invalid phone",
  "number does not exist",
  "template missing",
  "template not found",
  "template not approved",
  "policy rejection",
  "policy_enforcement",
  "meta policy",
  "body missing",
  "message body missing",
  "authentication failed",
  "access denied",
  "permission denied",
  "account disabled",
  "number blocked",
];

/**
 * Determine if an error message indicates a permanent (non-retryable) failure
 */
export function isPermanentFailure(errorMessage) {
  if (!errorMessage) return false;
  const msg = String(errorMessage).toLowerCase();
  return PERMANENT_FAILURE_PATTERNS.some(pattern => msg.includes(pattern));
}

/**
 * Classify a failure reason into a human-readable label
 */
export function classifyFailureReason(errorMessage) {
  if (!errorMessage) return "Unknown Error";
  const msg = String(errorMessage).toLowerCase();
  // Our own refusal: the whole sentence says what to change
  if (msg.includes("values to meta in the wrong order")) return String(errorMessage);
  
  if (msg.includes("invalid number") || msg.includes("invalid phone") || msg.includes("number does not exist")) {
    return "Invalid Number";
  }
  if (msg.includes("template missing") || msg.includes("template not found") || msg.includes("template not approved") || msg.includes("template deleted or inactive")) {
    return "Template Missing";
  }
  if (msg.includes("policy") || msg.includes("enforcement")) {
    return "Meta Policy Rejection";
  }
  if (msg.includes("body missing") || msg.includes("message body")) {
    return "Message Body Missing";
  }
  if (msg.includes("authentication") || msg.includes("access denied") || msg.includes("permission denied")) {
    return "Authentication Failed";
  }
  if (msg.includes("rate limit") || msg.includes("too many")) {
    return "Rate Limited";
  }
  if (msg.includes("timeout") || msg.includes("timed out")) {
    return "Timeout";
  }
  if (msg.includes("network") || msg.includes("connection") || msg.includes("econnrefused")) {
    return "Network Error";
  }
  if (msg.includes("500") || msg.includes("server error") || msg.includes("internal error")) {
    return "Server Error";
  }
  if (msg.includes("blocked")) {
    return "Number Blocked";
  }
  return "Unknown Error";
}

function getSanitizedOdooEnv() {
  const sanitize = (val) => (val || "").trim().replace(/^['"]|['"]$/g, "");
  const baseUrl = sanitize(process.env.ODOO_URL).replace(/\/+$/, "");
  const db = sanitize(process.env.ODOO_DB);
  const username = sanitize(process.env.ODOO_USERNAME);
  const password = sanitize(process.env.ODOO_PASSWORD);
  return { baseUrl, db, username, password, jsonrpcUrl: `${baseUrl}/jsonrpc` };
}

/**
 * Execute a JSON-RPC request to Odoo. Each call is noted (kind, time taken,
 * worked or not) for the Panel 2 Odoo health check; the result or error is
 * passed back unchanged.
 */
async function executeOdooJsonRpc(service, method, args) {
  return watchOdooCall("whatsapp", service, method, args, () => executeOdooJsonRpcUnwatched(service, method, args));
}

/**
 * Execute a JSON-RPC request to Odoo with full diagnostic logging on non-JSON / HTML / redirect responses.
 */
async function executeOdooJsonRpcUnwatched(service, method, args) {
  const { jsonrpcUrl } = getSanitizedOdooEnv();

  const payload = {
    jsonrpc: "2.0",
    method: "call",
    params: { service, method, args },
    id: Math.floor(Math.random() * 10000),
  };

  let res;
  try {
    res = await fetch(jsonrpcUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (netErr) {
    console.error(`[OdooRPC Network Error] Failed to connect to "${jsonrpcUrl}":`, netErr.message);
    throw new Error(`Odoo connection failed (${jsonrpcUrl}): ${netErr.message}`);
  }

  const responseText = await res.text();
  let data;

  try {
    data = JSON.parse(responseText);
  } catch (parseErr) {
    const statusCode = res.status;
    const finalUrl = res.url;
    const contentType = res.headers.get("content-type") || "unknown";
    const bodySnippet = responseText.substring(0, 300);

    console.error(`[OdooRPC Error] Non-JSON response received from Odoo:`);
    console.error(`  - Target JSON-RPC URL: ${jsonrpcUrl}`);
    console.error(`  - HTTP Status Code: ${statusCode}`);
    console.error(`  - Final Response URL (after redirects): ${finalUrl}`);
    console.error(`  - Content-Type: ${contentType}`);
    console.error(`  - First 300 chars of response body:\n${bodySnippet}`);

    throw new Error(
      `Odoo JSON-RPC endpoint returned invalid JSON (HTTP ${statusCode} at ${finalUrl}): ${bodySnippet.replace(/\s+/g, " ").trim()}`
    );
  }

  if (data.error) {
    const errMsg = data.error?.data?.message || data.error?.message || "Odoo Error";
    console.error(`[OdooRPC Error] Odoo error response (HTTP ${res.status}, URL ${res.url}): ${errMsg}`);
    throw new Error(errMsg);
  }

  return data.result;
}

// One Odoo login, reused by every caller (see odooUidCache.js).
const odooUidCache = makeOdooUidCache(() => {
  const { db, username, password } = getSanitizedOdooEnv();
  return executeOdooJsonRpc("common", "authenticate", [db, username, password, {}]);
});

/**
 * Return the Odoo UID, logging in only when there is none yet
 */
export async function getOdooUid() {
  const { db, username } = getSanitizedOdooEnv();

  const uid = await odooUidCache.get();

  if (typeof uid !== "number" || uid <= 0) {
    console.error(`[OdooRPC Auth Failed] Authentication returned non-positive UID (${uid}) for user "${username}" on DB "${db}". Check credentials.`);
    throw new Error("Odoo authentication failed — check ODOO_USERNAME / ODOO_PASSWORD credentials");
  }

  return uid;
}

/**
 * Execute an Odoo model method via JSON-RPC
 */
export async function callOdooMethod(uid, model, method, args, kwargs = {}) {
  const { db, password } = getSanitizedOdooEnv();

  return await executeOdooJsonRpc("object", "execute_kw", [
    db,
    uid,
    password,
    model,
    method,
    args,
    kwargs,
  ]);
}

/**
 * Check if a tutor's WhatsApp number has an active conversation within 24 hours.
 * Returns the discuss channel ID if found, null otherwise.
 */
// Odoo datetime fields take UTC as "YYYY-MM-DD HH:MM:SS" (no "T", no timezone)
export function toOdooDatetime(date) {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

async function findActiveConversation(uid, phoneNumber) {
  try {
    const cleanPhone = String(phoneNumber || "").replace(/\D/g, "").slice(-10);
    if (!cleanPhone) return null;

    const cutoffDate = toOdooDatetime(new Date(Date.now() - 24 * 60 * 60 * 1000));

    // Search for WhatsApp discuss channels linked to this phone number
    const channels = await callOdooMethod(
      uid,
      "discuss.channel",
      "search_read",
      [[
        ["channel_type", "=", "whatsapp"],
        ["write_date", ">=", cutoffDate],
        "|",
        ["whatsapp_number", "like", cleanPhone],
        ["name", "like", cleanPhone],
      ]],
      { fields: ["id", "name", "whatsapp_number", "write_date"], limit: 1 }
    );

    if (!channels || channels.length === 0) return null;

    // A channel counts as active when WE last touched it, and our own
    // outbound messages update it. Meta only opens the free-text window when
    // the CUSTOMER writes to us, so ask that question directly. Without this,
    // every send after the first picks free text and Meta rejects it.
    const inbound = await callOdooMethod(
      uid,
      "whatsapp.message",
      "search_count",
      [[
        ["mobile_number", "like", cleanPhone],
        ["message_type", "=", "inbound"],
        ["create_date", ">=", cutoffDate],
      ]]
    );
    if (!inbound) {
      console.log(`[WhatsApp] No inbound message from ${cleanPhone} in 24h - using a template`);
      return null;
    }

    return channels[0].id;
  } catch (err) {
    console.warn("[WhatsApp] Could not check active conversation:", err.message);
    return null;
  }
}

/**
 * Verify template existence and approval status in Odoo.
 * Returns true if template exists and is approved, false otherwise.
 */
/**
 * A value for one {{n}} of a template. Never empty: when a value is empty,
 * Odoo silently sends the template's SAMPLE value in its place — that is how
 * a tutor was told of a demo on "Sat, 1 Nov 2026 at 5:00 PM", a date nobody
 * chose. A dash says plainly that the value is missing.
 */
export const EMPTY_TEMPLATE_VALUE = "—";
export function templateValue(val) {
  const s = val == null ? "" : String(val).trim();
  return s || EMPTY_TEMPLATE_VALUE;
}

/**
 * Odoo search for a template by the name the code uses. It matches the
 * display Name OR the Template Name (Meta's name), because staff rename the
 * display Name in Odoo: on 4 Nov 2026 "tutor_selected_v1" became
 * "demo_confirmation_tutor" and the selection message could no longer be
 * found. Approved first, so a draft copy with the same Name never wins.
 */
export function templateLookupDomain(templateName) {
  return ["|", ["name", "=", templateName], ["template_name", "=", templateName]];
}

export async function validateTemplate(uid, templateIdentifier) {
  try {
    let domain;
    if (typeof templateIdentifier === "number") {
      domain = [["id", "=", templateIdentifier]];
    } else {
      domain = templateLookupDomain(templateIdentifier);
    }
    const found = await callOdooMethod(
      uid,
      "whatsapp.template",
      "search_read",
      [domain],
      { fields: ["id", "status"], limit: 10 }
    );
    // Any approved match will do; otherwise report the first match's status.
    const templates = found && found.length
      ? [found.find((t) => t.status === "approved") || found[0]]
      : found;
    if (!templates || templates.length === 0) {
      console.warn(`[WhatsApp Validation] Template "${templateIdentifier}" does not exist in Odoo.`);
      return false;
    }
    const status = templates[0].status;
    if (status !== "approved") {
      console.warn(`[WhatsApp Validation] Template "${templateIdentifier}" status is "${status}", not approved.`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[WhatsApp Validation] Error validating template "${templateIdentifier}":`, err.message);
    return false;
  }
}

/**
 * Send a free-form WhatsApp message via an existing Odoo conversation channel.
 * Only valid within the 24-hour service window.
 */
async function sendFreeformMessage(uid, channelId, messageBody) {
  const result = await callOdooMethod(
    uid,
    "discuss.channel",
    "message_post",
    [[channelId]],
    {
      body: messageBody,
      message_type: "whatsapp_message",
    }
  );
  return result;
}

/**
 * Register a picture with Odoo so a template whose header is an image can send it.
 * Returns the ir.attachment id that the WhatsApp composer expects.
 */
async function createHeaderAttachment(uid, imageUrl) {
  // A photo link that never answers must not hold up the send: after 15
  // seconds this fails, and the tutor card is retried with the logo.
  const res = await fetch(imageUrl, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) {
    throw new Error(`header image unreachable: ${imageUrl} returned ${res.status}`);
  }
  const mimetype = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
  if (!mimetype.startsWith("image/")) {
    throw new Error(`header image is not a picture: ${imageUrl} is ${mimetype}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  const name = `wa-header-${Date.now()}.${mimetype.split("/")[1]}`;

  const attachmentId = await callOdooMethod(uid, "ir.attachment", "create", [
    {
      name,
      datas: buffer.toString("base64"),
      mimetype,
    },
  ]);

  console.log(`[WhatsApp] Header image stored as attachment ${attachmentId} (${name})`);
  return attachmentId;
}

/**
 * Send a WhatsApp template message via Odoo.
 * Used when outside the 24-hour service window.
 * @param {number} uid - Authenticated Odoo UID
 * @param {string} phoneNumber - Tutor WhatsApp number
 * @param {string} templateName - Odoo WhatsApp template name
 * @param {string} templateLang - Template language code
 * @param {Object} templateVars - Variables for template (button_dynamic_url_1, free_text_N)
 * @param {number|null} resId - Specific record ID to use for res_model (e.g. sign.request ID)
 * @param {string|null} headerImageUrl - Picture for templates whose header is an image
 * @param {number|null} headerAttachmentId - A file already in Odoo (ir.attachment) for a
 *   template whose header is a document, e.g. the tutor's signed agreement PDF
 */
async function sendTemplateMessage(uid, phoneNumber, templateName, templateLang, templateVars, resId = null, overrideTemplateId = null, headerImageUrl = null, headerAttachmentId = null, known = null) {
  // Look up the approved WhatsApp template in Odoo (with model info)
  let templateId, templateModel;

  if (known) {
    templateId = known.id;
    templateModel = known.model;
  } else if (overrideTemplateId) {
    // Direct lookup by ID — the admin explicitly chose this template
    const templates = await callOdooMethod(
      uid,
      "whatsapp.template",
      "read",
      [[overrideTemplateId]],
      { fields: ["id", "name", "body", "model"] }
    );
    if (!templates || templates.length === 0) {
      throw new Error(`template missing: WhatsApp template ID "${overrideTemplateId}" not found in Odoo`);
    }
    templateId = templates[0].id;
    templateModel = templates[0].model || "res.partner";
  } else {
    const templates = await callOdooMethod(
      uid,
      "whatsapp.template",
      "search_read",
      [[...templateLookupDomain(templateName), ["status", "=", "approved"]]],
      { fields: ["id", "name", "body", "model"], limit: 1 }
    );

    if (!templates || templates.length === 0) {
      throw new Error(`template missing: WhatsApp template "${templateName}" not found or not approved in Odoo`);
    }
    templateId = templates[0].id;
    templateModel = templates[0].model || "res.partner";
  }

  // Determine the res_model and res_ids to use
  let composerResModel = templateModel;
  let composerResId = resId || known?.resId;

  if (!composerResId) {
    // If no specific record ID given, get any valid record ID for the model
    try {
      const recordIds = await callOdooMethod(uid, composerResModel, "search", [[]], { limit: 1 });
      composerResId = recordIds?.[0] || 1;
    } catch (err) {
      // Fallback to res.partner if model lookup fails
      composerResModel = "res.partner";
      const partnerIds = await callOdooMethod(uid, "res.partner", "search", [[]], { limit: 1 });
      composerResId = partnerIds?.[0] || 1;
    }
  }

  console.log(`[WhatsApp] Template model: "${composerResModel}", resId: ${composerResId}`);

  // Map template variables to free_text_1, free_text_2, etc.
  const composerPayload = {
    res_model: composerResModel,
    res_ids: JSON.stringify([composerResId]),
    wa_template_id: templateId,
    phone: phoneNumber,
    batch_mode: false,
  };

  if (templateVars) {
    if (templateVars.button_dynamic_url_1) {
      composerPayload.button_dynamic_url_1 = String(templateVars.button_dynamic_url_1);
    }
    if (templateVars.button_dynamic_url_2) {
      composerPayload.button_dynamic_url_2 = String(templateVars.button_dynamic_url_2);
    }

    const entries = Object.entries(templateVars)
      .filter(([key]) => key !== "button_dynamic_url_1" && key !== "button_dynamic_url_2");

    // A template that mixes Odoo `field` variables with free-text ones cannot
    // be filled by position: Odoo numbers free_text_1..N among the free-text
    // variables alone, so on Re-Confirmation the body's {{6}} is the second
    // free-text slot, not the sixth. Naming the placeholders instead — the
    // caller passes { "{{6}}": ... } — asks Odoo which slot each one is.
    const byPlaceholder = entries.length > 0 && entries.every(([key]) => /^\{\{\d+\}\}$/.test(key));

    if (byPlaceholder) {
      let vars = known?.vars;
      if (!vars) {
        const [tpl] = await callOdooMethod(uid, "whatsapp.template", "read",
          [[templateId]], { fields: ["variable_ids"] });
        vars = await callOdooMethod(uid, "whatsapp.template.variable", "read",
          [tpl?.variable_ids || []], { fields: ["name", "field_type", "line_type"] });
      }
      // Numbered in placeholder order ({{1}}, {{2}} … {{10}}). Odoo lists the
      // variables sorted as text, so {{10}} comes first; counting along that
      // list put every value of a ten-variable template one line out
      // (checked against Odoo's own preview on 25 Nov 2026).
      const num = (v) => Number(/\d+/.exec(v.name)?.[0] || 0);
      // When Odoo sends, it walks the variables in that text order ({{10}},
      // {{11}}, {{1}}, {{2}} …) and hands Meta the values in that order, while
      // Meta fills {{1}}, {{2}} … by position. All free text still lines up
      // (free_text_n is handed out along the same walk), but once Odoo fields
      // are mixed in, every value lands on another line: re_confirmation_copy
      // reached a parent's phone that way on 5 Dec 2026. Refuse to send it.
      const body = vars.filter((v) => v.line_type === "body");
      if (body.some((v) => num(v) >= 10) && body.some((v) => v.field_type !== "free_text")) {
        throw new Error(`"${templateName}" has ${body.length} variables and some are filled from Odoo fields. ` +
          "Odoo sends such a template's values to Meta in the wrong order, so it was not sent. Keep it to 9 variables, or make them all free text.");
      }
      const slots = new Map(
        vars.filter((v) => v.line_type === "body" && v.field_type === "free_text")
          .sort((a, b) => num(a) - num(b))
          .map((v, idx) => [v.name, idx + 1]),
      );
      for (const [placeholder, val] of entries) {
        const slot = slots.get(placeholder);
        if (!slot) {
          throw new Error(`template variable ${placeholder} is not a free-text variable on "${templateName}"`);
        }
        composerPayload[`free_text_${slot}`] = templateValue(val);
      }
    } else {
      entries.map(([, val]) => val).forEach((val, idx) => {
        if (idx < 10) {
          composerPayload[`free_text_${idx + 1}`] = templateValue(val);
        }
      });
    }
  }

  // A template declaring an image header must be given one on every send.
  // The picture is registered with Odoo first; the composer takes its id.
  if (headerImageUrl) {
    composerPayload.attachment_id = await createHeaderAttachment(uid, headerImageUrl);
  } else if (headerAttachmentId) {
    // Without it a document-header template would carry the sample file it was approved with
    composerPayload.attachment_id = Number(headerAttachmentId);
  }

  console.log(`[WhatsApp] Creating composer for template "${templateName}"`);
  const composerId = await callOdooMethod(
    uid,
    "whatsapp.composer",
    "create",
    [composerPayload]
  );

  console.log(`[WhatsApp] Sending composer message ID: ${composerId}`);
  const msgIds = await callOdooMethod(
    uid,
    "whatsapp.composer",
    "action_send_whatsapp_template",
    [[composerId]]
  );

  return msgIds?.[0] || composerId;
}

// What a send needs to know about a template, by name: { at, id, model, resId, vars }
const knownTemplates = new Map();
const KNOWN_FOR_MS = 30 * 60 * 1000;

/**
 * An approved template's details, read from Odoo once and then remembered for
 * half an hour, so a send that should be quick (`reuseTemplate`) makes two
 * calls to Odoo instead of seven. Null when it is missing or not approved.
 * A failed send forgets the template, so the next try reads it again.
 */
export async function knownTemplate(templateName, { maxAgeMs = KNOWN_FOR_MS } = {}) {
  const had = knownTemplates.get(templateName);
  if (had && Date.now() - had.at < maxAgeMs) return had;
  const uid = await getOdooUid();
  const [t] = await callOdooMethod(uid, "whatsapp.template", "search_read",
    [[...templateLookupDomain(templateName), ["status", "=", "approved"]]], { fields: ["id", "model", "variable_ids"], limit: 1 });
  if (!t) {
    knownTemplates.delete(templateName);
    return null;
  }
  const model = t.model || "res.partner";
  const [records, vars] = await Promise.all([
    callOdooMethod(uid, model, "search", [[]], { limit: 1 }),
    t.variable_ids?.length
      ? callOdooMethod(uid, "whatsapp.template.variable", "read", [t.variable_ids], { fields: ["name", "field_type", "line_type"] }) : [],
  ]);
  const info = { at: Date.now(), id: t.id, model, resId: records?.[0] || 1, vars };
  knownTemplates.set(templateName, info);
  return info;
}

/**
 * Send a direct outbound free-form WhatsApp message using Odoo outbox.
 * Fallback when approved templates are not configured in Odoo.
 */
async function sendDirectOutboundMessage(uid, phoneNumber, messageBody) {
  const payload = {
    mobile_number: phoneNumber,
    body: messageBody,
    message_type: "outbound",
    state: "outgoing",
    wa_account_id: 2, // Saraswati Tutorials Account ID
  };

  console.log(`[WhatsApp] Creating direct outbound message for ${phoneNumber}`);
  const recordId = await callOdooMethod(
    uid,
    "whatsapp.message",
    "create",
    [payload]
  );
  
  // In Odoo 18/19, we rely on Odoo's internal cron to process and send outgoing messages automatically.
  console.log(`[WhatsApp] Direct message created in Odoo outbox. Odoo cron will process and deliver it.`);
  return recordId;
}

/**
 * Main function: Send a WhatsApp message to a tutor.
 *
 * @param {Object} options
 * @param {string} options.phoneNumber - Tutor's WhatsApp number
 * @param {string} options.messageBody - The full message text to send
 * @param {Object} [options.templateVars] - Key-value pairs for template variables (if template used)
 * @param {boolean} [options.forceTemplate] - Force template even if within 24h window
 *
 * @returns {Promise<{
 *   success: boolean,
 *   messageId: string|null,
 *   usedTemplate: boolean,
 *   channelId: number|null,
 *   failureReason: string,
 *   retryCount: number,
 * }>}
 */
export async function sendWhatsAppToTutor(options) {
  const {
    phoneNumber,
    messageBody,
    templateVars = {},
    forceTemplate = false,
    templateName = TEMPLATE_NAME,
    templateLang = TEMPLATE_LANG,
    resId = null, // Optional: specific record ID for the template model (e.g. sign.request ID)
    templateId = null, // Optional: direct Odoo template ID override (admin picker)
    headerImageUrl = null, // Optional: picture for a template whose header is an image
    headerAttachmentId = null, // Optional: Odoo attachment (a PDF) for a template whose header is a document
    reuseTemplate = false, // quicker: template details remembered from an earlier send (knownTemplate)
    watchBounce = true, // a sent template is resent if it bounces (utils/bounceResend.js)
  } = options;

  let lastError = null;
  let retryCount = 0;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      retryCount = attempt;
      console.log(`[WhatsApp] Retry attempt ${attempt}/${MAX_RETRIES} for ${phoneNumber}`);
      await new Promise(r => setTimeout(r, RETRY_DELAY_MS * attempt));
    }

    try {
      const uid = await getOdooUid();

      // Check if within 24-hour active conversation window
      let channelId = null;
      let usedTemplate = false;
      let messageId = null;

      if (!forceTemplate) {
        channelId = await findActiveConversation(uid, phoneNumber);
      }

      if (channelId && !forceTemplate) {
        // Within 24h window — send free-form message
        console.log(`[WhatsApp] Sending free-form message to channel ${channelId} for ${phoneNumber}`);
        messageId = await sendFreeformMessage(uid, channelId, messageBody);
        usedTemplate = false;
      } else {
        // Outside 24h window — use approved template
        const targetTemplate = templateId || templateName;
        const known = reuseTemplate && !templateId ? await knownTemplate(templateName) : null;
        const isApproved = reuseTemplate && !templateId ? !!known : await validateTemplate(uid, targetTemplate);
        if (!isApproved) {
          const reason = "Template Deleted or Inactive";
          console.error(`[WhatsApp] Validation failed for template "${targetTemplate}". Reason: ${reason}`);
          return {
            success: false,
            messageId: null,
            usedTemplate: false,
            channelId: null,
            failureReason: reason,
            retryCount,
          };
        }

        console.log(`[WhatsApp] Sending template "${templateName}" to ${phoneNumber}`);
        messageId = await sendTemplateMessage(uid, phoneNumber, templateName, templateLang, templateVars, resId, templateId || null, headerImageUrl, headerAttachmentId, known);
        usedTemplate = true;
      }

      console.log(`[WhatsApp] Message sent successfully to ${phoneNumber}. Message ID: ${messageId}`);
      
      // Trigger the queue processing immediately so it delivers to WhatsApp instantly!
      // (The template has already gone by then; a quick send does not wait for this.)
      const queueRun = triggerWhatsAppQueue();
      if (!reuseTemplate) await queueRun;

      // Watched, so that if WhatsApp bounces it, it is sent again (up to three sends).
      if (usedTemplate && watchBounce) {
        import("./bounceResend.js")
          .then((m) => m.recordTemplateSend({
            phoneNumber, messageBody, templateName, templateLang, templateVars,
            resId, templateId, headerImageUrl, headerAttachmentId, messageId,
          }))
          .catch((err) => console.warn("[WhatsApp] Bounce watch not recorded:", err.message));
      }

      return {
        success: true,
        messageId: String(messageId),
        usedTemplate,
        channelId,
        failureReason: "",
        retryCount,
      };

    } catch (err) {
      lastError = err;
      knownTemplates.delete(templateName);
      const reason = classifyFailureReason(err.message);
      console.error(`[WhatsApp] Attempt ${attempt + 1} failed for ${phoneNumber}: ${reason} — ${err.message}`);

      // Do not retry permanent failures
      if (isPermanentFailure(err.message)) {
        console.warn(`[WhatsApp] Permanent failure detected. Not retrying.`);
        break;
      }
    }
  }

  // All attempts exhausted
  const failureReason = classifyFailureReason(lastError?.message || "");
  console.error(`[WhatsApp] All attempts failed for ${phoneNumber}. Reason: ${failureReason}`);
  return {
    success: false,
    messageId: null,
    usedTemplate: false,
    channelId: null,
    failureReason,
    retryCount,
  };
}

/**
 * Build a privacy-safe broadcast message for a tutor.
 *
 * NEVER includes: Parent Name, Phone, Email, Exact Address, Map Link
 * ALWAYS includes: Grade, Board, Subjects, Mode, Timing, Area, City, Pincode, Budget, Req ID
 */
export function buildBroadcastMessage(tutorName, lead, ward, distanceTier) {
  const grade = classOrdinal(ward?.classGrade) || "N/A";
  const board = ward?.curriculum || "N/A";
  const subjects = Array.isArray(ward?.subjectsNeeded)
    ? ward.subjectsNeeded.join(", ")
    : (ward?.subjectsNeeded || "N/A");
  // "Preferred Time" means the hour of the class, which is classTimingSlot
  // ("6:00 PM – 7:00 PM") or "Flexible". preferredTime is a plan summary —
  // enquiryDetails builds it as "3 Days • 1 Hr (ELITE)" whenever a plan is
  // set — so it reads oddly in that slot and is only a fallback for the older
  // enquiries that have no slot recorded.
  const timing = lead.classTimingSlot || lead.preferredTime || "N/A";
  // Classes per week is daysPerWeek. Nothing has ever written sessionsPerWeek
  // or frequency: of 378 enquiries, 0 have either, so this value went out as
  // "N/A" on every invite ever sent. daysPerWeek is set on 247 of them.
  const sessionsPerWeek = lead.daysPerWeek || lead.sessionsPerWeek || lead.frequency || "N/A";
  const area = lead.area || "N/A";
  const city = lead.city || lead.geoInfo?.city || "N/A";
  const pincode = lead.pincode || "";
  const locationStr = [area, city, pincode].filter(Boolean).join(", ");
  const distance = distanceTier && distanceTier !== "Unknown" ? ` (${distanceTier})` : "";
  const budget = lead.monthlyFees ? `₹${lead.monthlyFees}/month` : "Negotiable";
  const reqId = lead.requirementId || "N/A";

  return `Hello *${tutorName}* 👋

A parent in your nearby area is looking for a home tutor. Based on your profile, you are one of our *best matches* for this requirement!

📋 *Requirement Details:*
• Grade: *${grade}*
• Board: *${board}*
• Subjects: *${subjects}*
• Location: *${locationStr}${distance}*
• Preferred Timing: *${timing}*
• Sessions/Week: *${sessionsPerWeek}*
• Expected Fees: *${budget}*
• Req ID: *${reqId}*

⚠️ _Parent contact details will be shared only after you are selected and assigned._

Are you *available* for this tuition assignment?

👉 Reply *AVAILABLE* to accept
👉 Reply *NOT AVAILABLE* if you cannot take it`;
}

/**
 * Template variables for the tutor invite, template `tutor_broadcast_v4`.
 * Numbered in the order they appear in the message:
 *
 *   {{1}} = Tutor name
 *   {{2}} = Monthly fee
 *   {{3}} = Grade with board, "Class 8 (CBSE)"
 *   {{4}} = Subjects
 *   {{5}} = Location (area, city, pincode)
 *   {{6}} = Preferred time
 *   {{7}} = Classes per week
 *   {{8}} = Reference (requirement) ID
 *   {{9}} = Parent name
 *
 * ("Shortlisting closes by EOD" is fixed text in the template.)
 * Odoo's sender has only ten free-text slots (free_text_1..10), so a
 * template can never take more than ten of these.
 *
 * v3 also had nine variables, but in a different order: senders get the
 * right template and builder together from chooseRequirementTemplate().
 */
export function buildRequirementTemplateVars(tutorName, lead, ward) {
  // "8th (CBSE)", "1st (ICSE)": the class as an ordinal, as parents and tutors say it.
  const grade = classOrdinal(ward?.classGrade) || "N/A";
  const board = ward?.curriculum || "";
  const subjects = Array.isArray(ward?.subjectsNeeded)
    ? ward.subjectsNeeded.join(", ")
    : (ward?.subjectsNeeded || "N/A");
  // "Preferred Time" means the hour of the class, which is classTimingSlot
  // ("6:00 PM – 7:00 PM") or "Flexible". preferredTime is a plan summary —
  // enquiryDetails builds it as "3 Days • 1 Hr (ELITE)" whenever a plan is
  // set — so it reads oddly in that slot and is only a fallback for the older
  // enquiries that have no slot recorded.
  const timing = lead.classTimingSlot || lead.preferredTime || "N/A";
  // Classes per week is daysPerWeek. Nothing has ever written sessionsPerWeek
  // or frequency: of 378 enquiries, 0 have either, so this value went out as
  // "N/A" on every invite ever sent. daysPerWeek is set on 247 of them.
  const sessionsPerWeek = lead.daysPerWeek || lead.sessionsPerWeek || lead.frequency || "N/A";
  const area = lead.area || "";
  const city = lead.city || lead.geoInfo?.city || "";
  const pincode = lead.pincode || "";
  const locationStr = [area, city, pincode].filter(Boolean).join(", ") || "N/A";
  const budget = lead.monthlyFees ? `₹${lead.monthlyFees}/month` : "Negotiable";
  const reqId = lead.requirementId || "N/A";

  return {
    free_text_1: tutorName || "Tutor",
    free_text_2: budget,
    free_text_3: board ? `${grade} (${board})` : grade,
    free_text_4: subjects,
    free_text_5: locationStr,
    free_text_6: timing,
    free_text_7: String(sessionsPerWeek),
    free_text_8: reqId,
    free_text_9: lead.parentName || "N/A",
  };
}

// The teaching-style chips on the parent form ("What type of tutor do you want?")
const TEACHING_STYLES = ["Patient", "Strict", "Friendly", "Experienced", "Exam focused", "Good with young kids"];

/**
 * What the parent picked under "What type of tutor do you want?", for {{10}}
 * of tutor_broadcast_v7 ("Optional but strong: {{10}}"), written like the
 * template's sample value: the language first, then the teaching style.
 *   "Malayalam Speaking, Friendly"
 *
 * The form saves the picks and the parent's own note as one line in
 * ward.specialNeeds ("Kannada speaking, Patient, Friendly, <note>"). Only the
 * picks are sent: the note is typed freely and has held phone numbers and
 * details about the child, and this invite goes to many tutors before one is
 * chosen. Nothing picked gives "No preference" (Meta rejects empty values).
 */
export function tutorPreferenceText(ward) {
  const languages = [];
  const styles = [];
  for (const item of String(ward?.specialNeeds || "").split(",").map((s) => s.trim())) {
    const language = /^([a-z]+) speaking$/i.exec(item)?.[1];
    if (language) {
      const name = language[0].toUpperCase() + language.slice(1).toLowerCase();
      if (!languages.includes(name)) languages.push(name);
      continue;
    }
    const style = TEACHING_STYLES.find((s) => s.toLowerCase() === item.toLowerCase());
    if (style && !styles.includes(style)) styles.push(style);
  }
  return [...languages.map((name) => `${name} Speaking`), ...styles].join(", ") || "No preference";
}

/**
 * tutor_broadcast_v7: the nine values of v6 / v4 ({{1}}–{{9}}, same order)
 * plus {{10}}, the parent's language and teaching-style picks. All ten are
 * free text, so free_text_10 lands on {{10}}.
 */
export function buildRequirementTemplateVarsV7(tutorName, lead, ward) {
  return { ...buildRequirementTemplateVars(tutorName, lead, ward), free_text_10: tutorPreferenceText(ward) };
}

/**
 * Template variables for the previous invite template, `tutor_requirement_v3`:
 *   {{1}} tutor name, {{2}} grade, {{3}} board, {{4}} subjects,
 *   {{5}} location, {{6}} timing, {{7}} sessions/week, {{8}} fees, {{9}} req ID
 * Kept so invites keep going out on v3 while v4 waits for Meta's approval.
 */
export function buildRequirementTemplateVarsV3(tutorName, lead, ward) {
  const grade = ward?.classGrade ? `Class ${ward.classGrade}` : "N/A";
  const board = ward?.curriculum || "N/A";
  const subjects = Array.isArray(ward?.subjectsNeeded)
    ? ward.subjectsNeeded.join(", ")
    : (ward?.subjectsNeeded || "N/A");
  // "Preferred Time" means the hour of the class, which is classTimingSlot
  // ("6:00 PM – 7:00 PM") or "Flexible". preferredTime is a plan summary —
  // enquiryDetails builds it as "3 Days • 1 Hr (ELITE)" whenever a plan is
  // set — so it reads oddly in that slot and is only a fallback for the older
  // enquiries that have no slot recorded.
  const timing = lead.classTimingSlot || lead.preferredTime || "N/A";
  // Classes per week is daysPerWeek. Nothing has ever written sessionsPerWeek
  // or frequency: of 378 enquiries, 0 have either, so this value went out as
  // "N/A" on every invite ever sent. daysPerWeek is set on 247 of them.
  const sessionsPerWeek = lead.daysPerWeek || lead.sessionsPerWeek || lead.frequency || "N/A";
  const area = lead.area || "";
  const city = lead.city || lead.geoInfo?.city || "";
  const pincode = lead.pincode || "";
  const locationStr = [area, city, pincode].filter(Boolean).join(", ") || "N/A";
  const budget = lead.monthlyFees ? `₹${lead.monthlyFees}/month` : "Negotiable";
  const reqId = lead.requirementId || "N/A";

  return {
    free_text_1: tutorName,
    free_text_2: grade,
    free_text_3: board,
    free_text_4: subjects,
    free_text_5: locationStr,
    free_text_6: timing,
    free_text_7: String(sessionsPerWeek),
    free_text_8: budget,
    free_text_9: reqId,
  };
}

export const REQUIREMENT_TEMPLATE_LEGACY = "tutor_requirement_v3";
const TEMPLATE_CHECK_TTL_MS = 5 * 60 * 1000;
let requirementChoice = null; // { at, value }

const firstApprovedCache = new Map(); // names.join("|") -> { at, name }

/**
 * The first of `names` that Odoo shows approved, re-checked every five
 * minutes. For a template being replaced by a new one with the SAME
 * variables: the new one is used as soon as Meta approves it, the old one
 * until then. If none is approved, the first name is returned and the send
 * reports why it failed. `isApproved` is injectable for tests.
 */
export async function firstApprovedTemplate(names, { isApproved, now = Date.now() } = {}) {
  const key = names.join("|");
  const hit = firstApprovedCache.get(key);
  if (!isApproved && hit && now - hit.at < TEMPLATE_CHECK_TTL_MS) return hit.name;
  let chosen = names[0];
  for (const name of names) {
    let ok = false;
    try {
      ok = isApproved ? await isApproved(name) : await validateTemplate(await getOdooUid(), name);
    } catch (err) {
      console.error(`[WhatsApp] Could not check template "${name}":`, err.message);
    }
    if (ok) { chosen = name; break; }
  }
  if (chosen !== names[0]) console.warn(`[WhatsApp] "${names[0]}" is not approved yet; using "${chosen}".`);
  if (!isApproved) firstApprovedCache.set(key, { at: now, name: chosen });
  return chosen;
}

/**
 * Invite templates, newest first. v6 and v4 share the nine-variable order
 * built by buildRequirementTemplateVars; v7 has the same nine plus {{10}}
 * (V7 builder); v3 has its own (V3 builder).
 *   tutor_broadcast_v7  display "tutor_broadcast_V7": a copy of v6 in the
 *                       Utility category (v6 is Marketing; an approved
 *                       template's category cannot be changed). Approved
 *                       23 Nov 2026; on 8 Dec 2026 the line "Optional but
 *                       strong: {{10}}" was added in Odoo and it went back to
 *                       Meta for approval. Used whenever Meta shows it approved.
 *   tutor_broadcast_v6  display "tutor_broadcast_V6", approved 4 Nov 2026,
 *                       buttons "I'm available" / "I'll pass this time"
 *   tutor_broadcast_v4  buttons "Interested" / "Not Interested"
 *   tutor_requirement_v3 (archived 4 Nov 2026)
 */
export const REQUIREMENT_TEMPLATES = ["tutor_broadcast_v7", "tutor_broadcast_v6", "tutor_broadcast_v4", REQUIREMENT_TEMPLATE_LEGACY];
export const REQUIREMENT_TEMPLATE_NEW = REQUIREMENT_TEMPLATES[0];

/**
 * Which invite template to send, and the matching variable builder.
 *
 * The first approved template of: WHATSAPP_REQUIREMENT_TEMPLATE_NAME (if
 * set), then v6, v4, v3. Whichever is used comes with ITS variable order, so
 * invites keep going whichever template is pending or archived, and even if
 * the env var still names an old one. Re-checked every five minutes. If none
 * is approved the first is returned and the send reports why it failed.
 *
 * `isApproved` is injectable so the choice can be tested without Odoo.
 */
export async function chooseRequirementTemplate({ isApproved, now = Date.now() } = {}) {
  const pinned = process.env.WHATSAPP_REQUIREMENT_TEMPLATE_NAME || "";
  const candidates = [...new Set([pinned, ...REQUIREMENT_TEMPLATES].filter(Boolean))];
  const preferred = candidates[0];
  const option = (name) => ({
    templateName: name,
    buildVars:
      name === REQUIREMENT_TEMPLATE_LEGACY ? buildRequirementTemplateVarsV3
        : name === "tutor_broadcast_v7" ? buildRequirementTemplateVarsV7
          : buildRequirementTemplateVars,
  });

  if (!isApproved && requirementChoice && requirementChoice.name === preferred &&
      now - requirementChoice.at < TEMPLATE_CHECK_TTL_MS) {
    return requirementChoice.value;
  }

  const check = async (name) => {
    try {
      return isApproved ? await isApproved(name) : await validateTemplate(await getOdooUid(), name);
    } catch (err) {
      console.error(`[WhatsApp] Could not check template "${name}":`, err.message);
      return false;
    }
  };

  let value = null;
  for (const name of candidates) {
    if (await check(name)) { value = option(name); break; }
  }
  if (!value) {
    console.error(`[WhatsApp] None of ${candidates.join(", ")} is approved; invites will fail.`);
    value = option(preferred);
  } else if (value.templateName !== preferred) {
    console.warn(`[WhatsApp] "${preferred}" is not approved; sending invites with "${value.templateName}".`);
  }
  if (!isApproved) requirementChoice = { name: preferred, at: now, value };
  return value;
}

/**
 * Build a fixed onboarding message for new tutors.
 * This is a one-time authorization/onboarding message matching Odoo Template ID 72.
 */
export function buildOnboardingMessage(tutorName) {
  return `Thank you for showing interest in a Saraswati Tutorials assignment.

To maintain verified and professional tutor allocation, all demo/class requests are processed through our *One-Time Tutor Authorisation System.*

✅ After authorisation, you will receive:
• Parent contact details;
• Exact Parent’s location (Society,Wing&Flat No.);
• Demo timings updates
For present & future interested opportunities from Us.

_____

Our verification team will review and proceed accordingly.`;
}

/**
 * Build a parent-details message sent to tutor after assignment.
 * Contains the full parent contact info — only sent post-assignment.
 */
export function buildAssignmentMessage(tutorName, lead, ward, demoDate, demoTime) {
  const grade = ward?.classGrade ? `Class ${ward.classGrade}` : "N/A";
  const board = ward?.curriculum || "N/A";
  const subjects = Array.isArray(ward?.subjectsNeeded)
    ? ward.subjectsNeeded.join(", ")
    : (ward?.subjectsNeeded || "N/A");
  const reqId = lead.requirementId || "N/A";
  const studentName = ward?.studentName || "N/A";
  const parentName = lead.parentName || "N/A";
  const parentPhone = lead.phone || "N/A";
  const fullAddress = lead.address || "N/A";
  const area = lead.area || "";
  const city = lead.city || lead.geoInfo?.city || "";
  const pincode = lead.pincode || "";
  const demoInfo = demoDate
    ? `\n📅 *Demo Date:* ${demoDate}${demoTime ? ` at ${demoTime}` : ""}`
    : "";

  let locationStr = [fullAddress, area, city, pincode].filter(Boolean).join(", ");

  return `🎉 *Congratulations ${tutorName}!*

You have been assigned a new student. Here are the complete parent details:

*📋 Requirement ID:* ${reqId}

*Student Details:*
• Student Name: ${studentName}
• Grade: ${grade}
• Board: ${board}
• Subjects: ${subjects}

*Parent Details:*
• Name: ${parentName}
• Phone: ${parentPhone}
• Address: ${locationStr}${demoInfo}

Please contact the parent at the earliest to schedule the demo class.

_Please maintain professionalism at all times._

— Saraswati Tutorials`;
}

/**
 * Force Odoo to run the WhatsApp queue cron job immediately.
 * This ensures messages are sent to tutors' phones instantly instead of waiting up to 1 hour.
 */
export async function triggerWhatsAppQueue() {
  try {
    const uid = await getOdooUid();
    // Cron job ID for WhatsApp queue is 19
    const cronId = 19;
    console.log(`[WhatsApp] Triggering Odoo cron ID ${cronId} to process queue immediately...`);
    const success = await callOdooMethod(uid, "ir.cron", "method_direct_trigger", [[cronId]]);
    console.log(`[WhatsApp] Odoo cron run result: ${success}`);
    return success;
  } catch (err) {
    console.warn(`[WhatsApp] Failed to trigger Odoo queue cron: ${err.message}`);
    return false;
  }
}

