import { test } from "node:test";
import assert from "node:assert/strict";
import { sweepBounces, recordTemplateSend, resendOptions, MAX_SENDS, RESEND_AFTER_MS, WATCH_FOR_MS } from "../utils/bounceResend.js";

const T0 = new Date("2026-12-07T10:00:00Z");
const later = (ms) => new Date(T0.getTime() + ms);

// A stand-in for the BounceWatch collection and Odoo.
function world({ odoo = {}, sendResults = [] } = {}) {
  const rows = [];
  const sent = [];
  const relinked = [];
  let nextMsg = 900;
  const apply = (row, change) => {
    Object.assign(row, change.$set || {});
    for (const [k, v] of Object.entries(change.$inc || {})) row[k] += v;
    for (const [k, v] of Object.entries(change.$push || {})) row[k].push(v);
  };
  const deps = {
    now: () => T0,
    enabled: () => true,
    canRecord: () => true,
    create: async (doc) => { const row = { _id: rows.length + 1, state: "watching", sends: 1, ...doc }; rows.push(row); return row; },
    findWatching: async () => rows.filter((r) => r.state === "watching").map((r) => ({ ...r, history: [...r.history] })),
    update: async (id, change) => apply(rows.find((r) => r._id === id), change),
    claim: async (id, sends, change) => {
      const row = rows.find((r) => r._id === id && r.state === "watching" && r.sends === sends);
      if (!row) return false;
      apply(row, change);
      return true;
    },
    readStates: async (ids) => new Map(ids.filter((id) => odoo[id]).map((id) => [id, odoo[id]])),
    send: async (options) => {
      sent.push(options);
      const r = sendResults.shift() || { success: true };
      return r.success ? { success: true, messageId: String(nextMsg++) } : r;
    },
    relink: async (from, to) => { relinked.push([from, to]); },
  };
  return { rows, sent, relinked, deps, odoo };
}

const send = { phoneNumber: "919800000001", templateName: "re_confirmation_v2", templateLang: "en",
  templateVars: { "{{1}}": "Test Parent" }, messageBody: "Hello", messageId: "500" };

test("a sent template is recorded with what is needed to send it again", async () => {
  const w = world();
  await recordTemplateSend(send, w.deps);
  assert.equal(w.rows.length, 1);
  assert.equal(w.rows[0].messageId, "500");
  assert.deepEqual(resendOptions(w.rows[0]), {
    phoneNumber: "919800000001", messageBody: "Hello", templateName: "re_confirmation_v2", templateLang: "en",
    templateVars: { "{{1}}": "Test Parent" }, resId: null, templateId: null, headerImageUrl: null, headerAttachmentId: null,
    forceTemplate: true, watchBounce: false,
  });
});

test("nothing is recorded without a database, or without an Odoo message id", async () => {
  const w = world();
  await recordTemplateSend(send, { ...w.deps, canRecord: () => false });
  await recordTemplateSend({ ...send, messageId: "" }, w.deps);
  assert.equal(w.rows.length, 0);
});

test("delivered: never sent again", async () => {
  const w = world({ odoo: { 500: { state: "read" } } });
  await recordTemplateSend(send, w.deps);
  const r = await sweepBounces(w.deps, later(RESEND_AFTER_MS));
  assert.equal(r.delivered, 1);
  assert.equal(w.sent.length, 0);
  assert.equal(w.rows[0].state, "delivered");
});

test("bounced: sent again, bounced again: sent a third time, bounced again: stops", async () => {
  const w = world({ odoo: { 500: { state: "bounced", reason: "131026 : Message undeliverable" } } });
  await recordTemplateSend(send, w.deps);

  await sweepBounces(w.deps, later(RESEND_AFTER_MS));
  assert.equal(w.sent.length, 1);
  assert.equal(w.rows[0].sends, 2);
  assert.equal(w.rows[0].messageId, "900");
  assert.deepEqual(w.relinked, [["500", "900"]]);

  w.odoo[900] = { state: "bounced", reason: "131049 : healthy ecosystem" };
  await sweepBounces(w.deps, later(2 * RESEND_AFTER_MS));
  assert.equal(w.sent.length, 2);
  assert.equal(w.rows[0].sends, MAX_SENDS);

  w.odoo[901] = { state: "bounced", reason: "131026 : Message undeliverable" };
  const r = await sweepBounces(w.deps, later(3 * RESEND_AFTER_MS));
  assert.equal(r.gaveUp, 1);
  assert.equal(w.sent.length, 2, "no fourth send");
  assert.equal(w.rows[0].state, "gave_up");
  assert.deepEqual(w.rows[0].history.map((h) => h.outcome), ["sent", "bounced", "sent", "bounced", "sent", "bounced"]);

  await sweepBounces(w.deps, later(10 * RESEND_AFTER_MS));
  assert.equal(w.sent.length, 2);
});

test("bounced then delivered on the second send: stops there", async () => {
  const w = world({ odoo: { 500: { state: "bounced" } } });
  await recordTemplateSend(send, w.deps);
  await sweepBounces(w.deps, later(RESEND_AFTER_MS));
  w.odoo[900] = { state: "delivered" };
  await sweepBounces(w.deps, later(2 * RESEND_AFTER_MS));
  assert.equal(w.sent.length, 1);
  assert.equal(w.rows[0].state, "delivered");
});

test("a bounce is not resent straight away", async () => {
  const w = world({ odoo: { 500: { state: "bounced" } } });
  await recordTemplateSend(send, w.deps);
  await sweepBounces(w.deps, later(RESEND_AFTER_MS - 1000));
  assert.equal(w.sent.length, 0);
});

test("Odoo 'Failed' is not a bounce: not resent", async () => {
  const w = world({ odoo: { 500: { state: "error", reason: "131042 : Business eligibility payment issue" } } });
  await recordTemplateSend(send, w.deps);
  await sweepBounces(w.deps, later(RESEND_AFTER_MS));
  assert.equal(w.sent.length, 0);
  assert.equal(w.rows[0].state, "failed");
});

test("a resend that fails still counts towards the three", async () => {
  const w = world({ odoo: { 500: { state: "bounced" } }, sendResults: [{ success: false, failureReason: "Timeout" }, { success: false, failureReason: "Timeout" }] });
  await recordTemplateSend(send, w.deps);
  await sweepBounces(w.deps, later(RESEND_AFTER_MS));
  await sweepBounces(w.deps, later(2 * RESEND_AFTER_MS));
  await sweepBounces(w.deps, later(3 * RESEND_AFTER_MS));
  await sweepBounces(w.deps, later(4 * RESEND_AFTER_MS));
  assert.equal(w.sent.length, 2);
  assert.equal(w.rows[0].state, "gave_up");
});

test("still waiting on WhatsApp after a day: stops watching", async () => {
  const w = world({ odoo: { 500: { state: "sent" } } });
  await recordTemplateSend(send, w.deps);
  await sweepBounces(w.deps, later(WATCH_FOR_MS - 1000));
  assert.equal(w.rows[0].state, "watching");
  await sweepBounces(w.deps, later(WATCH_FOR_MS));
  assert.equal(w.rows[0].state, "expired");
});

test("two passes at once send it only once", async () => {
  const w = world({ odoo: { 500: { state: "bounced" } } });
  await recordTemplateSend(send, w.deps);
  await Promise.all([sweepBounces(w.deps, later(RESEND_AFTER_MS)), sweepBounces(w.deps, later(RESEND_AFTER_MS))]);
  assert.equal(w.sent.length, 1);
});

test("WHATSAPP_BOUNCE_RESEND=off: nothing is checked", async () => {
  const w = world({ odoo: { 500: { state: "bounced" } } });
  await recordTemplateSend(send, w.deps);
  const r = await sweepBounces({ ...w.deps, enabled: () => false }, later(RESEND_AFTER_MS));
  assert.equal(r.checked, 0);
  assert.equal(w.sent.length, 0);
});
