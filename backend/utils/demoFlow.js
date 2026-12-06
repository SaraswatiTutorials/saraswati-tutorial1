/**
 * Demo time inside WhatsApp: a WhatsApp Flow with a calendar (CalendarPicker)
 * and an hourly time list, so the parent picks without leaving the chat.
 *
 * Odoo 19's templates have no Flow button (only url, phone_number and
 * quick_reply), so this one message goes straight from Meta's Cloud API on the
 * same WhatsApp number. Everything after the pick still goes through Odoo:
 * the tutor's "can you take it?" and the parent's "confirmed" are Odoo
 * templates (utils/demoSchedule.js).
 *
 *   1. sendFlowTemplate(): Meta template DEMO_FLOW_TEMPLATE, whose
 *      "Pick demo time" button opens the Flow. Its flow_token is the
 *      demo_schedules row's token, the same one the web page uses.
 *   2. Meta calls our endpoint (routes/demoFlowRoutes.js, POST /api/demo-flow)
 *      to fill the calendar (INIT) and again when the parent taps Confirm
 *      (data_exchange). handleFlowAction() checks the pick, saves it and asks
 *      the tutor through Odoo, then shows the "thank you" screen.
 *   3. Meta encrypts every call to the endpoint: decryptRequest() and
 *      encryptResponse() use our private key, META_FLOW_PRIVATE_KEY, whose
 *      public half is uploaded to Meta by scripts/setupDemoFlow.js.
 *
 * Server environment (the first three are the ones metaHealth.js reads too):
 *   META_WHATSAPP_TOKEN    system-user token: whatsapp_business_messaging and
 *                          whatsapp_business_management
 *   META_WABA_ID           WhatsApp Business Account id
 *   META_PHONE_NUMBER_ID   the number Odoo sends from
 *   META_FLOW_PRIVATE_KEY  the endpoint's RSA private key (PEM, or PEM in base64)
 *   META_FLOW_PRIVATE_KEY_PASSPHRASE  optional
 *   META_APP_SECRET        optional: checks Meta's signature on each call
 *   DEMO_TIME_CHANNEL      "flow" to send the calendar; anything else keeps the
 *                          Odoo link template (the web page)
 */
import crypto from "node:crypto";
import { calendarDays, checkPick, DEMO_SLOTS, MIN_NOTICE_HOURS, linkMessage } from "./demoSchedule.js";

export const DEMO_FLOW_TEMPLATE = process.env.WHATSAPP_DEMO_FLOW_TEMPLATE || "demo_time_calendar";
export const FLOW_NAME = "Demo time calendar";
export const FIRST_SCREEN = "DEMO_TIME";
export const DONE_SCREEN = "DONE";
export const ENDPOINT_PATH = "/api/demo-flow";
export const BACKEND_URL = String(process.env.BACKEND_PUBLIC_URL || "https://saraswati-backend-1i4z.onrender.com").replace(/\/+$/, "");

const GRAPH = "https://graph.facebook.com";
const TIMEOUT_MS = 15000;

export const flowEnv = () => ({
  token: String(process.env.META_WHATSAPP_TOKEN || process.env.META_ACCESS_TOKEN || "").trim(),
  wabaId: String(process.env.META_WABA_ID || "").trim(),
  phoneId: String(process.env.META_PHONE_NUMBER_ID || "").trim(),
  version: String(process.env.META_GRAPH_VERSION || "v23.0").trim(),
  privateKey: String(process.env.META_FLOW_PRIVATE_KEY || "").trim(),
  passphrase: String(process.env.META_FLOW_PRIVATE_KEY_PASSPHRASE || ""),
  appSecret: String(process.env.META_APP_SECRET || "").trim(),
  channel: String(process.env.DEMO_TIME_CHANNEL || "").trim().toLowerCase(),
});

/** What is still missing before the calendar can be sent ([] when ready). */
export function flowMissing(e = flowEnv()) {
  const missing = [];
  if (!e.token) missing.push("META_WHATSAPP_TOKEN");
  if (!e.wabaId) missing.push("META_WABA_ID");
  if (!e.phoneId) missing.push("META_PHONE_NUMBER_ID");
  if (!e.privateKey) missing.push("META_FLOW_PRIVATE_KEY");
  return missing;
}

/** "flow" once switched on and set up; otherwise "link" (the Odoo template and web page). */
export function demoChannel(e = flowEnv()) {
  return e.channel === "flow" && flowMissing(e).length === 0 ? "flow" : "link";
}

/* ── The Flow itself ─────────────────────────────────────────────────────── */

/** The Flow JSON uploaded to Meta. Its screens are filled by the endpoint. */
export function flowJson() {
  return {
    version: "7.0",
    data_api_version: "3.0",
    routing_model: { [FIRST_SCREEN]: [DONE_SCREEN], [DONE_SCREEN]: [] },
    screens: [
      {
        id: FIRST_SCREEN,
        title: "Pick demo time",
        data: {
          intro: { type: "string", __example__: "Choose a day and a time for Aarav's demo class with Ravi Kumar." },
          min_date: { type: "string", __example__: "2026-12-05" },
          max_date: { type: "string", __example__: "2026-12-19" },
          unavailable_dates: { type: "array", items: { type: "string" }, __example__: [] },
          slots: {
            type: "array",
            items: { type: "object", properties: { id: { type: "string" }, title: { type: "string" } } },
            __example__: [{ id: "17:00", title: "5:00 PM – 6:00 PM" }],
          },
          hint: { type: "string", __example__: "Demo classes are one hour, between 7 AM and 9 PM." },
          has_error: { type: "boolean", __example__: false },
          error_text: { type: "string", __example__: "That time is too soon." },
        },
        layout: {
          type: "SingleColumnLayout",
          children: [
            { type: "TextBody", text: "${data.intro}" },
            {
              type: "CalendarPicker", name: "date", label: "Day", mode: "single", required: true,
              "min-date": "${data.min_date}", "max-date": "${data.max_date}", "unavailable-dates": "${data.unavailable_dates}",
            },
            { type: "Dropdown", name: "slot", label: "Time", required: true, "data-source": "${data.slots}" },
            { type: "TextCaption", text: "${data.hint}" },
            { type: "TextBody", text: "${data.error_text}", "font-weight": "bold", visible: "${data.has_error}" },
            {
              type: "Footer", label: "Confirm",
              "on-click-action": { name: "data_exchange", payload: { date: "${form.date}", slot: "${form.slot}" } },
            },
          ],
        },
      },
      {
        id: DONE_SCREEN,
        title: "Demo time",
        terminal: true,
        success: true,
        data: {
          heading: { type: "string", __example__: "Thank you!" },
          details: { type: "string", __example__: "We have asked Ravi Kumar to confirm Sat, 12 Dec 2026, 5:00 PM – 6:00 PM." },
        },
        layout: {
          type: "SingleColumnLayout",
          children: [
            { type: "TextHeading", text: "${data.heading}" },
            { type: "TextBody", text: "${data.details}" },
            { type: "Footer", label: "Done", "on-click-action": { name: "complete", payload: {} } },
          ],
        },
      },
    ],
  };
}

const firstName = (name) => String(name || "").trim().split(/\s+/)[0] || "";

/** The first screen's data for one demo_schedules row. */
export function pickScreen(record, now = new Date(), error = "") {
  const days = calendarDays(now);
  const student = record.studentName || "your child";
  return {
    screen: FIRST_SCREEN,
    data: {
      intro: `Choose a day and a time for ${student}'s demo class${record.tutorName ? ` with ${record.tutorName}` : ""}.`,
      min_date: days[0]?.date || "",
      max_date: days.at(-1)?.date || "",
      unavailable_dates: [],
      slots: DEMO_SLOTS.map((s) => ({ id: s.id, title: s.title })),
      hint: `Demo classes are one hour, between 7 AM and 9 PM. A demo today needs at least ${MIN_NOTICE_HOURS} hours' notice.`,
      has_error: !!error,
      error_text: error || " ",
    },
  };
}

const doneScreen = (heading, details) => ({ screen: DONE_SCREEN, data: { heading, details } });

/**
 * One decrypted call from Meta → the reply to encrypt (or { status } for an
 * HTTP error, e.g. 427 for a flow_token we do not know).
 * deps: findByToken(token), onParentPick(record, pick), now()
 */
export async function handleFlowAction(req, deps) {
  const { action, screen, data = {}, flow_token: token } = req || {};
  if (action === "ping") return { data: { status: "active" } };
  if (data && data.error) {
    console.warn("[DemoFlow] WhatsApp reported a Flow error:", data.error, data.error_message || "");
    return { data: { acknowledged: true } };
  }
  const now = deps.now ? deps.now() : new Date();
  const record = token && token !== "preview" ? await deps.findByToken(String(token)) : null;
  if (!record) {
    if (token === "preview" || !token) return pickScreen({ studentName: "Aarav", tutorName: "Ravi Kumar" }, now);
    return { status: 427 };
  }
  if (record.status === "confirmed") {
    return doneScreen("Already confirmed", `Your demo is already confirmed for ${record.pick?.dateLabel}, ${record.pick?.slotLabel}. To change it, please reply to us here on WhatsApp.`);
  }
  if (action === "INIT" || action === "BACK") {
    Promise.resolve(deps.markOpened?.(record)).catch(() => {});
    return pickScreen(record, now);
  }
  if (action === "data_exchange" && (screen === FIRST_SCREEN || !screen)) {
    const { pick, error } = checkPick({ date: data.date, slot: data.slot }, now);
    if (error) return pickScreen(record, now, error);
    await deps.onParentPick(record, pick);
    return doneScreen("Thank you!",
      `You picked ${pick.dateLabel}, ${pick.slotLabel}. We have asked ${record.tutorName || "the tutor"} to confirm, and we will let you know here on WhatsApp${firstName(record.parentName) ? `, ${firstName(record.parentName)}` : ""}.`);
  }
  return pickScreen(record, now);
}

/* ── Encryption (Meta's Flow endpoint scheme) ────────────────────────────── */

/** META_FLOW_PRIVATE_KEY as a PEM: pasted with real or "\n" line breaks, or base64 of the PEM. */
export function privateKeyPem(raw = flowEnv().privateKey) {
  const v = String(raw || "").trim();
  if (!v) return "";
  if (v.includes("BEGIN")) return v.replace(/\\n/g, "\n");
  return Buffer.from(v, "base64").toString("utf8");
}

export function publicKeyPem(pem = privateKeyPem(), passphrase = flowEnv().passphrase) {
  const key = crypto.createPrivateKey({ key: pem, passphrase: passphrase || undefined });
  return crypto.createPublicKey(key).export({ type: "spki", format: "pem" }).toString();
}

export class FlowDecryptError extends Error {}

/** Returns { request, aesKey, iv }. Throws FlowDecryptError (reply 421 so Meta refetches our key). */
export function decryptRequest(body, pem = privateKeyPem(), passphrase = flowEnv().passphrase) {
  const { encrypted_aes_key: encKey, encrypted_flow_data: encData, initial_vector: ivB64 } = body || {};
  if (!encKey || !encData || !ivB64) throw new FlowDecryptError("not an encrypted Flow request");
  let aesKey;
  try {
    aesKey = crypto.privateDecrypt({
      key: crypto.createPrivateKey({ key: pem, passphrase: passphrase || undefined }),
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256",
    }, Buffer.from(encKey, "base64"));
  } catch (err) {
    throw new FlowDecryptError(`could not decrypt the AES key: ${err.message}`);
  }
  const data = Buffer.from(encData, "base64");
  const iv = Buffer.from(ivB64, "base64");
  const TAG = 16;
  try {
    const decipher = crypto.createDecipheriv("aes-128-gcm", aesKey, iv);
    decipher.setAuthTag(data.subarray(-TAG));
    const json = Buffer.concat([decipher.update(data.subarray(0, -TAG)), decipher.final()]).toString("utf8");
    return { request: JSON.parse(json), aesKey, iv };
  } catch (err) {
    throw new FlowDecryptError(`could not decrypt the Flow data: ${err.message}`);
  }
}

export function encryptResponse(response, aesKey, iv) {
  const flipped = Buffer.from(iv.map((b) => ~b & 0xff));
  const cipher = crypto.createCipheriv("aes-128-gcm", aesKey, flipped);
  return Buffer.concat([cipher.update(JSON.stringify(response), "utf8"), cipher.final(), cipher.getAuthTag()]).toString("base64");
}

/** Meta signs each call with the app secret. True when no secret is set (not checked). */
export function signatureOk(rawBody, header, appSecret = flowEnv().appSecret) {
  if (!appSecret) return true;
  if (!rawBody || !header) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(header));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ── Graph API ───────────────────────────────────────────────────────────── */

export async function graph(method, path, { body, form, query, fetchImpl = fetch } = {}) {
  const e = flowEnv();
  if (!e.token) throw new Error("META_WHATSAPP_TOKEN is not set");
  const url = new URL(`${GRAPH}/${e.version}/${path.replace(/^\/+/, "")}`);
  for (const [k, v] of Object.entries(query || {})) url.searchParams.set(k, v);
  const headers = { Authorization: `Bearer ${e.token}` };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { method, headers, body: payload, signal: ctrl.signal });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const err = json.error || {};
      const detail = err.error_user_msg || err.error_data?.details || err.message || `HTTP ${res.status}`;
      const e2 = new Error(detail);
      e2.code = err.code; e2.status = res.status;
      throw e2;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

/** 10-digit Indian numbers get 91 in front; Meta wants digits only. */
export function metaNumber(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d;
}

/** The Meta template's status ("APPROVED", "PENDING", …) or "" when it does not exist. */
export async function flowTemplateStatus(deps = {}) {
  const e = flowEnv();
  const r = await graph("GET", `${e.wabaId}/message_templates`, {
    query: { name: DEMO_FLOW_TEMPLATE, fields: "name,status,language" }, fetchImpl: deps.fetchImpl,
  });
  const t = (r.data || []).find((x) => x.name === DEMO_FLOW_TEMPLATE);
  return t ? t.status : "";
}

/** The template body, with {{1}} parent, {{2}} tutor, {{3}} student, like the Odoo link template. */
export const flowTemplateBody = () => linkMessage({ parentName: "{{1}}", tutorName: "{{2}}", studentName: "{{3}}" });

/** Sends the calendar. Returns { success, messageId, failureReason } like the Odoo sender. */
// Odoo's WhatsApp account (the same one whatsappService.js sends from)
const ODOO_WA_ACCOUNT_ID = Number(process.env.ODOO_WA_ACCOUNT_ID || 2);

const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** WhatsApp text (*bold*, line breaks) as the HTML Odoo keeps message bodies in. */
export const waHtml = (text) => "<p>" + escHtml(text).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>") + "</p>";

/**
 * Meta sends the delivered / read / failed receipts for every message of this
 * number to Odoo's webhook, and Odoo drops a receipt it has no message for. So
 * a calendar sent from here gets an Odoo record with Meta's message id
 * (msg_uid), state "sent": Odoo then keeps its receipts like any other
 * message, and Panel 2 reads the state from there. "sent" is never sent again
 * (Odoo's queue only sends "outgoing"). With `leadId` the text also shows in
 * the lead's history. Returns the Odoo message id.
 */
export async function recordInOdoo({ wamid, phone, text, leadId }, deps = {}) {
  const { getOdooUid, callOdooMethod } = deps.odoo || (await import("./whatsappService.js"));
  const uid = await getOdooUid();
  const mailId = await callOdooMethod(uid, "mail.message", "create", [{
    body: waHtml(text), message_type: "whatsapp_message", ...(leadId ? { model: "crm.lead", res_id: Number(leadId) } : {}),
  }]);
  return callOdooMethod(uid, "whatsapp.message", "create", [{
    mobile_number: "+" + metaNumber(phone), mail_message_id: mailId, message_type: "outbound",
    state: "sent", msg_uid: wamid, wa_account_id: ODOO_WA_ACCOUNT_ID,
  }]);
}

/**
 * Sends the calendar template from Meta. messageId is the Odoo record made by
 * recordInOdoo (so delivery can be read like every other send), wamid is
 * Meta's own id. A failed Odoo record does not fail the send: the parent has
 * the message, only its delivery state will be unknown.
 */
export async function sendFlowTemplate({ phone, parentName, tutorName, studentName, token, leadId }, deps = {}) {
  const e = flowEnv();
  let wamid = "";
  try {
    const r = await graph("POST", `${e.phoneId}/messages`, {
      fetchImpl: deps.fetchImpl,
      body: {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: metaNumber(phone),
        type: "template",
        template: {
          name: DEMO_FLOW_TEMPLATE,
          language: { code: "en" },
          components: [
            { type: "body", parameters: [parentName || "Parent", tutorName || "your tutor", studentName || "your child"].map((text) => ({ type: "text", text })) },
            { type: "button", sub_type: "flow", index: "0", parameters: [{ type: "action", action: { flow_token: token } }] },
          ],
        },
      },
    });
    wamid = r.messages?.[0]?.id || "";
  } catch (err) {
    return { success: false, messageId: "", via: "meta", failureReason: `Meta: ${err.message}` };
  }
  let messageId = "";
  if (wamid) {
    try {
      messageId = await (deps.record || recordInOdoo)({
        wamid, phone, leadId, text: linkMessage({ parentName: parentName || "Parent", tutorName: tutorName || "your tutor", studentName: studentName || "your child" }),
      });
    } catch (err) {
      console.warn(`[DemoFlow] Sent, but Odoo could not keep a record of it, so its delivery will not show: ${err.message}`);
    }
  }
  return { success: true, messageId, wamid, via: "meta" };
}
