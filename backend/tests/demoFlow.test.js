// The demo time calendar inside WhatsApp (a Flow sent from Meta). Meta is
// played by this file: it encrypts requests the way Meta does and reads the
// encrypted replies. Nothing leaves this process.
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import express from "express";
import * as flow from "../utils/demoFlow.js";
import * as demoSchedule from "../utils/demoSchedule.js";
import { demoFlowRouter } from "../routes/demoFlowRoutes.js";

const NOW = new Date("2026-12-05T04:30:00Z"); // 10:00 AM in India
const { privateKey: PEM } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

/** What Meta sends: an AES key wrapped with our public key, and the request in AES-GCM. */
function metaEncrypt(request, pem = PEM) {
  const aesKey = crypto.randomBytes(16);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-128-gcm", aesKey, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(request), "utf8"), cipher.final(), cipher.getAuthTag()]);
  const encKey = crypto.publicEncrypt({ key: flow.publicKeyPem(pem, ""), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, aesKey);
  return { body: { encrypted_aes_key: encKey.toString("base64"), encrypted_flow_data: data.toString("base64"), initial_vector: iv.toString("base64") }, aesKey, iv };
}

/** How Meta reads our reply: AES-GCM with the IV's bits flipped. */
function metaDecrypt(b64, aesKey, iv) {
  const buf = Buffer.from(b64, "base64");
  const decipher = crypto.createDecipheriv("aes-128-gcm", aesKey, Buffer.from(iv.map((b) => ~b & 0xff)));
  decipher.setAuthTag(buf.subarray(-16));
  return JSON.parse(Buffer.concat([decipher.update(buf.subarray(0, -16)), decipher.final()]).toString("utf8"));
}

const RECORD = { _id: "d1", token: "tok-abcdefgh", parentName: "Priya Sharma", studentName: "Aarav", tutorName: "Ravi Kumar", status: "sent" };

function flowDeps(record = RECORD) {
  const picks = [];
  return { picks, deps: { now: () => NOW, findByToken: async (t) => (t === record.token ? record : null), markOpened: async () => {}, onParentPick: async (r, p) => { picks.push({ r, p }); } } };
}

test("the Flow has a calendar and a time list, and Confirm sends both to the endpoint", () => {
  const j = flow.flowJson();
  assert.equal(j.data_api_version, "3.0");
  const first = j.screens.find((s) => s.id === flow.FIRST_SCREEN);
  const cal = first.layout.children.find((c) => c.type === "CalendarPicker");
  assert.equal(cal.name, "date");
  assert.equal(cal.mode, "single");
  assert.equal(cal["min-date"], "${data.min_date}");
  assert.ok(first.layout.children.find((c) => c.type === "Dropdown" && c.name === "slot"));
  const footer = first.layout.children.find((c) => c.type === "Footer");
  assert.deepEqual(footer["on-click-action"], { name: "data_exchange", payload: { date: "${form.date}", slot: "${form.slot}" } });
  const done = j.screens.find((s) => s.id === flow.DONE_SCREEN);
  assert.equal(done.terminal, true);
  assert.deepEqual(j.routing_model, { DEMO_TIME: ["DONE"], DONE: [] });
  // every ${data.x} the screens use is declared
  for (const s of j.screens) {
    for (const m of JSON.stringify(s.layout).matchAll(/\$\{data\.(\w+)\}/g)) assert.ok(s.data[m[1]], `${s.id} uses ${m[1]}`);
  }
});

test("opening the calendar: the next 14 days and hourly times 7 AM to 9 PM", async () => {
  const { deps } = flowDeps();
  const r = await flow.handleFlowAction({ action: "INIT", flow_token: RECORD.token }, deps);
  assert.equal(r.screen, "DEMO_TIME");
  assert.equal(r.data.min_date, "2026-12-05");
  assert.equal(r.data.max_date, "2026-12-19");
  assert.equal(r.data.slots.length, 14);
  assert.deepEqual(r.data.slots[0], { id: "07:00", title: "7:00 AM – 8:00 AM" });
  assert.equal(r.data.has_error, false);
  assert.match(r.data.intro, /Aarav's demo class with Ravi Kumar/);
});

test("today drops out of the calendar once no time is left", async () => {
  const { deps } = flowDeps();
  const late = new Date("2026-12-05T15:00:00Z"); // 8:30 PM in India
  const r = await flow.handleFlowAction({ action: "INIT", flow_token: RECORD.token }, { ...deps, now: () => late });
  assert.equal(r.data.min_date, "2026-12-06");
});

test("Confirm with a good pick: saved, the tutor is asked, and the parent sees thank you", async () => {
  const { deps, picks } = flowDeps();
  const r = await flow.handleFlowAction({ action: "data_exchange", screen: "DEMO_TIME", flow_token: RECORD.token, data: { date: "2026-12-12", slot: "17:00" } }, deps);
  assert.equal(r.screen, "DONE");
  assert.equal(r.data.heading, "Thank you!");
  assert.match(r.data.details, /Sat, 12 Dec 2026, 5:00 PM – 6:00 PM/);
  assert.equal(picks.length, 1);
  assert.equal(picks[0].p.slot, "17:00");
});

test("Confirm with a time too soon: the same screen, with the reason", async () => {
  const { deps, picks } = flowDeps();
  const r = await flow.handleFlowAction({ action: "data_exchange", screen: "DEMO_TIME", flow_token: RECORD.token, data: { date: "2026-12-05", slot: "11:00" } }, deps);
  assert.equal(r.screen, "DEMO_TIME");
  assert.equal(r.data.has_error, true);
  assert.match(r.data.error_text, /too soon/);
  assert.equal(picks.length, 0);
});

test("a confirmed demo is not changed from the calendar", async () => {
  const { deps, picks } = flowDeps({ ...RECORD, status: "confirmed", pick: { dateLabel: "Sat, 12 Dec 2026", slotLabel: "5:00 PM – 6:00 PM" } });
  const r = await flow.handleFlowAction({ action: "data_exchange", screen: "DEMO_TIME", flow_token: RECORD.token, data: { date: "2026-12-13", slot: "17:00" } }, deps);
  assert.equal(r.screen, "DONE");
  assert.match(r.data.details, /already confirmed for Sat, 12 Dec 2026/);
  assert.equal(picks.length, 0);
});

test("health check, error notices and unknown tokens", async () => {
  const { deps } = flowDeps();
  assert.deepEqual(await flow.handleFlowAction({ action: "ping" }, deps), { data: { status: "active" } });
  assert.deepEqual(await flow.handleFlowAction({ action: "data_exchange", data: { error: "x" }, flow_token: RECORD.token }, deps), { data: { acknowledged: true } });
  assert.deepEqual(await flow.handleFlowAction({ action: "INIT", flow_token: "nope-nope-nope" }, deps), { status: 427 });
  assert.equal((await flow.handleFlowAction({ action: "INIT", flow_token: "preview" }, deps)).screen, "DEMO_TIME");
});

test("encryption: our reply is readable the way Meta reads it", () => {
  const { body, aesKey, iv } = metaEncrypt({ action: "ping", version: "3.0" });
  const d = flow.decryptRequest(body, PEM);
  assert.deepEqual(d.request, { action: "ping", version: "3.0" });
  assert.deepEqual(metaDecrypt(flow.encryptResponse({ data: { status: "active" } }, d.aesKey, d.iv), aesKey, iv), { data: { status: "active" } });
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } }).privateKey;
  assert.throws(() => flow.decryptRequest(body, other), flow.FlowDecryptError);
});

test("the key can be pasted as PEM, with \\n, or as base64", () => {
  assert.equal(flow.privateKeyPem(PEM), PEM.trim());
  assert.equal(flow.privateKeyPem(PEM.trim().replace(/\n/g, "\\n")), PEM.trim());
  assert.equal(flow.privateKeyPem(Buffer.from(PEM).toString("base64")), PEM);
});

test("the endpoint over HTTP: ping, a pick, a wrong key (421) and a bad signature (432)", async () => {
  const { deps, picks } = flowDeps();
  const app = express();
  app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = Buffer.from(buf); } }));
  app.use("/api/demo-flow", demoFlowRouter({ getDeps: async () => deps, key: () => PEM, now: () => NOW }));
  const server = app.listen(0);
  const port = server.address().port;
  const post = (body, headers = {}) => fetch(`http://127.0.0.1:${port}/api/demo-flow`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  try {
    let m = metaEncrypt({ action: "ping", version: "3.0" });
    let res = await post(m.body);
    assert.equal(res.status, 200);
    assert.deepEqual(metaDecrypt(await res.text(), m.aesKey, m.iv), { data: { status: "active" } });

    m = metaEncrypt({ action: "data_exchange", screen: "DEMO_TIME", flow_token: RECORD.token, data: { date: "2026-12-12", slot: "17:00" }, version: "3.0" });
    res = await post(m.body);
    assert.equal(metaDecrypt(await res.text(), m.aesKey, m.iv).screen, "DONE");
    assert.equal(picks.length, 1);

    const otherPem = crypto.generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } }).privateKey;
    res = await post(metaEncrypt({ action: "ping" }, otherPem).body);
    assert.equal(res.status, 421);

    process.env.META_APP_SECRET = "s3cret";
    try {
      m = metaEncrypt({ action: "ping" });
      assert.equal((await post(m.body, { "X-Hub-Signature-256": "sha256=00" })).status, 432);
      const raw = JSON.stringify(m.body);
      const sig = "sha256=" + crypto.createHmac("sha256", "s3cret").update(raw).digest("hex");
      assert.equal((await post(m.body, { "X-Hub-Signature-256": sig })).status, 200);
    } finally {
      delete process.env.META_APP_SECRET;
    }
  } finally {
    server.close();
  }
});

test("the calendar is only used once switched on and fully set up", () => {
  const ready = { token: "t", wabaId: "w", phoneId: "p", privateKey: "k", channel: "flow" };
  assert.equal(flow.demoChannel(ready), "flow");
  assert.equal(flow.demoChannel({ ...ready, channel: "" }), "link");
  assert.equal(flow.demoChannel({ ...ready, privateKey: "" }), "link");
  assert.deepEqual(flow.flowMissing({ ...ready, token: "", phoneId: "" }), ["META_WHATSAPP_TOKEN", "META_PHONE_NUMBER_ID"]);
});

test("sending from Meta: the template, the names, and the token on the Flow button", async () => {
  const saved = { ...process.env };
  Object.assign(process.env, { META_WHATSAPP_TOKEN: "tkn", META_PHONE_NUMBER_ID: "555", META_GRAPH_VERSION: "v23.0" });
  try {
    let call;
    const fetchImpl = async (url, opts) => { call = { url: String(url), opts }; return { ok: true, status: 200, json: async () => ({ messages: [{ id: "wamid.1" }] }) }; };
    const recorded = [];
    const record = async (o) => { recorded.push(o); return 4800; };
    const r = await flow.sendFlowTemplate({ phone: "98111 11111", parentName: "Priya", tutorName: "Ravi Kumar", studentName: "Aarav", token: "tok-abcdefgh", leadId: 962 }, { fetchImpl, record });
    // messageId is Odoo's record, so its delivery is read like every other send
    assert.deepEqual(r, { success: true, messageId: 4800, wamid: "wamid.1", via: "meta" });
    assert.equal(recorded[0].wamid, "wamid.1");
    assert.equal(recorded[0].leadId, 962);
    assert.match(recorded[0].text, /^Hello \*Priya\*,/);
    assert.equal(call.url, "https://graph.facebook.com/v23.0/555/messages");
    assert.equal(call.opts.headers.Authorization, "Bearer tkn");
    const body = JSON.parse(call.opts.body);
    assert.equal(body.to, "919811111111");
    assert.equal(body.template.name, flow.DEMO_FLOW_TEMPLATE);
    assert.deepEqual(body.template.components[0].parameters.map((p) => p.text), ["Priya", "Ravi Kumar", "Aarav"]);
    assert.deepEqual(body.template.components[1], { type: "button", sub_type: "flow", index: "0", parameters: [{ type: "action", action: { flow_token: "tok-abcdefgh" } }] });

    const bad = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "Template name does not exist in the translation" } }) });
    const f = await flow.sendFlowTemplate({ phone: "9811111111", token: "x" }, { fetchImpl: bad, record });
    assert.equal(f.success, false);
    assert.match(f.failureReason, /^Meta: Template name does not exist/);
    assert.equal(recorded.length, 1, "nothing is recorded for a send Meta refused");

    // Odoo down: the parent still has the message, so the send still counts
    const down = await flow.sendFlowTemplate({ phone: "9811111111", token: "x" }, { fetchImpl, record: async () => { throw new Error("Odoo timeout"); } });
    assert.deepEqual(down, { success: true, messageId: "", wamid: "wamid.1", via: "meta" });
  } finally {
    process.env = saved;
  }
});

test("the Odoo record: Meta's id, state sent (never queued), the text, on the lead", async () => {
  const calls = [];
  const odoo = {
    getOdooUid: async () => 7,
    callOdooMethod: async (uid, model, method, args) => { calls.push({ model, method, vals: args[0] }); return model === "mail.message" ? 17200 : 4801; },
  };
  const id = await flow.recordInOdoo({ wamid: "wamid.X", phone: "98111 11111", leadId: 962, text: "Hello *Priya* <3,\nline two" }, { odoo });
  assert.equal(id, 4801);
  assert.deepEqual(calls[0].vals, { body: "<p>Hello <b>Priya</b> &lt;3,<br>line two</p>", message_type: "whatsapp_message", model: "crm.lead", res_id: 962 });
  assert.deepEqual(calls[1].vals, { mobile_number: "+919811111111", mail_message_id: 17200, message_type: "outbound", state: "sent", msg_uid: "wamid.X", wa_account_id: 2 });
  // A test send without a lead: the text is kept, on no record
  calls.length = 0;
  await flow.recordInOdoo({ wamid: "wamid.Y", phone: "9811111111", text: "Hi" }, { odoo });
  assert.equal("model" in calls[0].vals, false);
});

test("Panel 2 step 7 with the calendar switched on sends from Meta, not Odoo", async () => {
  const sent = { odoo: [], meta: [] };
  let created;
  const deps = {
    findTutor: async () => ({ id: "t1", name: "Ravi Kumar", tutorCode: "T1", phone: "9822222222" }),
    findRecord: async () => null,
    isApproved: async () => { throw new Error("must not ask Odoo"); },
    channel: () => "flow",
    flowTemplate: "demo_time_calendar",
    isFlowApproved: async () => true,
    createRecord: async (row) => (created = { ...row, _id: "d9" }),
    recordSend: async () => {},
    send: async (o) => { sent.odoo.push(o); return { success: true }; },
    sendFlow: async (o) => { sent.meta.push(o); return { success: true, messageId: "wamid.9" }; },
    note: async () => {},
  };
  const lead = { _id: "L1", requirementId: "REQ-1", odooLeadId: 5, assignedTutorId: "t1", phone: "9811111111", parentName: "Priya Sharma", wards: [{ studentName: "Aarav", classGrade: "8" }] };
  const plan = await demoSchedule.sendDemoCalendar(lead, { dryRun: true }, deps);
  assert.equal(plan.channel, "flow");
  assert.equal(plan.templateName, "demo_time_calendar");
  assert.match(plan.sentFrom, /Meta/);
  const r = await demoSchedule.sendDemoCalendar(lead, { dryRun: false }, deps);
  assert.equal(r.sent, true);
  assert.equal(sent.odoo.length, 0);
  // leadId: the calendar shows in the Odoo lead's history, and its delivery in Panel 2
  assert.deepEqual(sent.meta[0], { phone: "9811111111", parentName: "Priya Sharma", tutorName: "Ravi Kumar", studentName: "Aarav", token: created.token, leadId: 5 });
});
