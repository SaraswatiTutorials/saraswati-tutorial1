/**
 * Panel 2's "Tutor verification" page: an Excel list gets the first WhatsApp
 * template on one click, and after that every button a person taps sends the
 * template that button stands for. A tutor who submits the full registration
 * form gets the first template by itself (firstAfterFullForm).
 *
 *   1 first     utility_verification      Yeah! Proceed → 2 · No → nothing
 *   2 options   verification_2            Option 1st (Paid) → 4 · Verify via Referrals → 3
 *   3 referral  verification_referral_3   Switch to ₹500 Option → 4 · I'll Complete → nothing
 *   4 payment   verification_4th          Payment Done! → nothing · Verify Via Referrals! → 3
 *                                         (Pay ₹500 opens Razorpay; WhatsApp does not report it,
 *                                         Razorpay does: razorpayPayments.js → 5)
 *   5 paid      tutor_payment_received    sent when the ₹500 arrived
 *
 * People can go back and forth as often as they like: each tap sends the
 * message again, also when they had it before, and also from an old message.
 *
 * How a tap gets here: odooInboundSync.js reads new WhatsApp messages from
 * Odoo, every 2 seconds while people are answering. Odoo says which message a tap answers; when that is one
 * of ours (verification_flow_jobs.messageId), recordTap() queues the next one.
 *
 * First messages go through one queue (VerificationJob), one every 2 seconds,
 * so a long list does not flood Odoo or WhatsApp. The answer to a tap does not
 * wait for that queue, and neither does the first message after the full form:
 * they are sent straight away (sendNow), a few at a time; past that they wait in
 * the queue, ahead of the list. A job is claimed before it is
 * sent and never put back, so a restart can lose a message but not repeat it.
 *
 * Real sending needs PANEL_SENDING_ENABLED=true, like the rest of Panel 2.
 */
import { panelSendingEnabled } from "./pipelineStages.js";
import { LOCAL_SAFE_MODE } from "./localSafeMode.js";
import { cleanNumber } from "./testSends.js";
import { tidyName } from "./excelContacts.js";

/** The flow itself. `next` is the template a button sends; "" sends nothing. */
export const TEMPLATES = {
  first: {
    step: 1, name: process.env.VERIFY_FLOW_TEMPLATE_1 || "utility_verification", label: "Verification check", usesName: true,
    buttons: [
      { text: "Yeah! Proceed", next: "options", outcome: "proceed" },
      { text: "No", next: "", outcome: "said_no" },
    ],
  },
  options: {
    step: 2, name: process.env.VERIFY_FLOW_TEMPLATE_2 || "verification_2", label: "Choose an option", usesName: false,
    buttons: [
      { text: "Option 1st (Paid)", next: "payment", outcome: "chose_paid" },
      { text: "Verify via Referrals", next: "referral", outcome: "chose_referral" },
    ],
  },
  referral: {
    step: 3, name: process.env.VERIFY_FLOW_TEMPLATE_3 || "verification_referral_3", label: "Referral steps", usesName: true,
    buttons: [
      { text: "Switch to ₹500 Option", next: "payment", outcome: "chose_paid" },
      { text: "I'll Complete", next: "", outcome: "will_complete" },
    ],
  },
  payment: {
    step: 4, name: process.env.VERIFY_FLOW_TEMPLATE_4 || "verification_4th", label: "Pay ₹500", usesName: false,
    buttons: [
      { text: "Payment Done!", next: "", outcome: "payment_done" },
      { text: "Verify Via Referrals!", next: "referral", outcome: "chose_referral" },
    ],
  },
  paid: { step: 5, name: process.env.VERIFY_FLOW_TEMPLATE_PAID || "tutor_payment_received", label: "Payment confirmation", usesName: true, buttons: [] },
};

/** The latest thing a person chose, as the page words it. `todo`: the team has something to check. */
export const OUTCOMES = {
  proceed: { label: "Wants to proceed" },
  chose_paid: { label: "Chose ₹500" },
  chose_referral: { label: "Chose referrals" },
  will_complete: { label: "Will complete referrals", todo: true },
  payment_done: { label: "Says payment is done", todo: true },
  said_no: { label: "Said No" },
  paid: { label: "Paid ₹500" }, // not a button: Razorpay confirmed it (markPaid)
};

const GAP_MS = Math.max(1, Number(process.env.VERIFY_FLOW_GAP_SECONDS || 2)) * 1000; // from the start of one to the start of the next
const SENDS_AT_ONCE = 4; // messages somebody is waiting for, next to the queue
const MATCH_DAYS = 30; // a tap Odoo could not link to its message
const DOUBLE_TAP_MS = 60 * 1000;
const MAX_REPLIES_A_DAY = 15; // a phone that keeps tapping by itself
const STALE_MS = 10 * 60 * 1000; // "sending" for this long: the server stopped half way
const LATE_MS = 12 * 60 * 60 * 1000; // an answer this late would only confuse
const FAILS_TO_STOP = 5; // first messages failing in a row

export const FULL_FORM = "Full registration form"; // where a person came from, instead of a file name

const letters = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** The button a person tapped. `templateKey`: the message it was on, when known. */
export function buttonFor(templateKey, text) {
  const t = letters(text);
  if (!t) return null;
  if (templateKey) return (TEMPLATES[templateKey]?.buttons || []).find((b) => letters(b.text) === t) || null;
  // Which message is not known: "No" could be about anything, so it is not guessed
  return t === "no" ? null : Object.values(TEMPLATES).flatMap((x) => x.buttons).find((b) => letters(b.text) === t) || null;
}

export const flowSendingOn = () => panelSendingEnabled() && !LOCAL_SAFE_MODE;

/* ── A reply comes in (called by odooInboundSync.js) ─────────────────────── */

/**
 * Is this incoming message about the verification flow?
 * Returns null, or { contactId, on, onMessageId, button }: `on` is the message it answers
 * ("" when Odoo did not say), `button` is null when they wrote something else.
 */
export async function matchReply({ replyTo, last10, text }, deps) {
  const d = deps || (await defaultDeps());
  if (replyTo) {
    const job = await d.findJobByMessage(String(replyTo));
    if (job) return { contactId: job.contactId, on: job.template, onMessageId: String(replyTo), button: buttonFor(job.template, text) };
  }
  const button = buttonFor("", text);
  if (!button || String(last10 || "").length !== 10) return null;
  const contact = await d.findMessagedContact(last10, new Date(d.now() - MATCH_DAYS * 86400000));
  return contact ? { contactId: contact._id, on: "", onMessageId: "", button } : null;
}

/**
 * Saves what the person tapped (or wrote) and queues the template their button
 * stands for. Safe to call twice for the same Odoo message.
 */
export async function recordTap({ contactId, on, onMessageId = "", button, text, at, inboundOdooMessageId }, deps) {
  const d = deps || (await defaultDeps());
  const tappedAt = at || d.now();
  if (!button) {
    if (text) await d.updateContact(contactId, { $set: { lastText: String(text).slice(0, 500), lastTextAt: tappedAt } });
    return { queued: false, why: "not a button" };
  }
  const [contact, recent] = await Promise.all([
    d.findContact(contactId), button.next ? d.recentReplies(contactId, new Date(d.now() - 86400000)) : [],
  ]);
  if (!contact) return { queued: false, why: "not on the list any more" };

  const key = `reply:${inboundOdooMessageId}`;
  if (button.next) {
    if (recent.some((j) => j.key === key)) return { queued: false, why: "already handled" };
    // The same button on the same message twice in a moment is one tap. Coming
    // back to a message from another one is not: that is answered every time.
    const twice = recent.some((j) => j.template === button.next && j.onMessageId === onMessageId && Math.abs(new Date(j.tappedAt) - tappedAt) < DOUBLE_TAP_MS);
    const blocked = recent.length >= MAX_REPLIES_A_DAY ? `More than ${MAX_REPLIES_A_DAY} taps in a day, so this was not answered automatically.`
      : !d.sendingOn() ? "Sending was switched off on the server when they tapped." : "";
    if (!twice) {
      const job = { key, contactId, phone: contact.phone, template: button.next, kind: "reply", priority: 0, button: button.text, onMessageId, tappedAt };
      if (blocked) await d.createJobs([{ ...job, status: "failed", failureReason: blocked }]);
      else await sendSoon(job, contact, d);
      if (blocked) await d.updateContact(contactId, { $set: { template: button.next, sendStatus: "Failed", failureReason: blocked, messageId: "", sentAt: null } });
    }
  }
  // Yes has priority: a "No" after any other answer is kept in the taps only, and so is anything after they paid
  const keepYes = !!contact.paidAt || button.outcome === "said_no" && !!contact.outcome && contact.outcome !== "said_no";
  await d.updateContact(contactId, {
    ...(keepYes ? {} : { $set: { outcome: button.outcome, lastButton: button.text, lastButtonAt: tappedAt } }),
    $push: { taps: { $each: [{ at: tappedAt, button: button.text, on: on || "", next: button.next }], $slice: -50 } },
  });
  return { queued: !!button.next, template: button.next };
}

/**
 * Razorpay confirmed this person's ₹500 (razorpayPayments.js). Marks them paid
 * and sends the confirmation, once per person however often it is called.
 */
export async function markPaid(contact, { paymentId, paidAt }, deps) {
  const d = deps || (await defaultDeps());
  await d.updateContact(contact._id, { $set: { outcome: "paid", paidAt, paymentId } });
  if (!d.sendingOn()) return { queued: false };
  await sendSoon({ key: `paid:${contact._id}`, contactId: contact._id, phone: contact.phone, template: "paid", kind: "reply", priority: 0, tappedAt: d.now() }, contact, d);
  return { queued: true };
}

/** One message somebody is waiting for: sent straight away, or first in the queue when too many are going. */
async function sendSoon(job, contact, d) {
  const now = !!d.sendNow?.hasRoom();
  const made = await d.createJobs([now ? { ...job, status: "sending", startedAt: d.now() } : job]);
  if (job.template === "first") await d.markQueued([contact._id]);
  if (!now) d.kick();
  // Only when this call made the job: the same tap or form, seen twice, is sent once
  else if (made?.length) d.sendNow(made[0], contact);
}

/* ── The queue ───────────────────────────────────────────────────────────── */

async function sendJob(job, d, person) {
  const contact = person || await d.findContact(job.contactId);
  const t = TEMPLATES[job.template];
  let result;
  if (!contact) result = { success: false, failureReason: "Removed from the list before it was sent." };
  else {
    try {
      const name = contact.name || "Tutor";
      result = await d.send({
        phoneNumber: contact.phone, templateName: t.name, templateLang: "en",
        templateVars: t.usesName ? { "{{1}}": name } : {},
        messageBody: `${t.label} (${t.name}) for ${name}`,
        forceTemplate: true, // the buttons only exist on the template
        reuseTemplate: true, // does not read the template from Odoo again for every message
      });
    } catch (err) {
      result = { success: false, failureReason: err.message };
    }
  }
  const ok = result?.success === true;
  const messageId = ok ? String(result.messageId || "") : "";
  const failureReason = ok ? "" : result?.failureReason === "Template Deleted or Inactive"
    ? `The template "${t.name}" is not approved in Odoo.` : result?.failureReason || "Unknown reason";
  const sentAt = d.now();
  await Promise.all([
    d.updateJob(job._id, { status: ok ? "sent" : "failed", messageId, failureReason, sentAt: ok ? sentAt : null }),
    contact && d.updateContact(contact._id, { $set: {
      template: job.template, sendStatus: ok ? "Sent" : "Failed", failureReason, messageId, sentAt: ok ? sentAt : null,
      ...(job.kind === "first" ? { first: ok ? "sent" : "failed" } : {}),
    } }),
  ]);
  if (ok) d.expectReplies?.();
  return { ok, failureReason };
}

/** Sends everything waiting, one at a time. Returns { sent, failed, stopped }. */
export async function runQueue(deps) {
  const d = deps || (await defaultDeps());
  const out = { sent: 0, failed: 0, stopped: "" };
  await d.failStale(new Date(d.now() - STALE_MS), new Date(d.now() - LATE_MS));
  let failsInARow = 0;
  while (d.sendingOn()) {
    const began = d.now();
    const job = await d.claimJob();
    if (!job) break;
    const r = await sendJob(job, d);
    out[r.ok ? "sent" : "failed"] += 1;
    if (r.ok) failsInARow = 0;
    // One wrong number says nothing about the next; anything else might
    else if (job.kind === "first" && r.failureReason !== "Invalid Number") failsInARow += 1;
    if (failsInARow >= FAILS_TO_STOP) {
      out.stopped = `Stopped after ${FAILS_TO_STOP} messages failed in a row: ${r.failureReason}`;
      await stopFirst(out.stopped, d);
      failsInARow = 0;
    }
    await d.wait(Math.max(200, GAP_MS - (d.now() - began)));
  }
  return out;
}

let running = false;
let again = false; // something was added while the queue was finishing
/** Starts the queue if it is not already going. Never throws. */
export async function kickQueue() {
  again = true;
  if (running) return;
  running = true;
  try {
    while (again) {
      again = false;
      const r = await runQueue();
      if (r.sent || r.failed) console.log(`[VerificationFlow] ${r.sent} sent, ${r.failed} failed.${r.stopped ? ` ${r.stopped}` : ""}`);
    }
  } catch (err) {
    console.error("[VerificationFlow] queue error:", err.message);
  } finally {
    running = false;
  }
}

/**
 * Sends one message straight away, next to the queue (the answer to a tap, the
 * first message after the full form, or one sent by hand). hasRoom() says
 * whether one more fits; when not, the caller leaves it to the queue.
 */
export function makeSendNow(getDeps, max = SENDS_AT_ONCE) {
  let going = 0;
  const sendNow = async (job, contact) => {
    going += 1;
    try {
      const d = await getDeps();
      const r = await sendJob(job, d, contact);
      const since = new Date(job.tappedAt || job.startedAt);
      console.log(`[VerificationFlow] ${TEMPLATES[job.template].name} ${r.ok ? `sent in ${((d.now() - since) / 1000).toFixed(1)}s` : `failed: ${r.failureReason}`}`);
    } catch (err) {
      console.error("[VerificationFlow] Sending failed:", err.message); // failStale marks it failed
    } finally {
      going -= 1;
    }
  };
  sendNow.hasRoom = () => going < max;
  return sendNow;
}
const sendNow = makeSendNow(() => defaultDeps());

/** Reads the templates from Odoo ahead of time, so the next tap does not wait for that. */
async function warmTemplates() {
  if (!flowSendingOn()) return;
  const { knownTemplate } = await import("./whatsappService.js");
  for (const t of Object.values(TEMPLATES)) await knownTemplate(t.name, { maxAgeMs: 15 * 60 * 1000 }).catch(() => null);
}

export function startVerificationFlow() {
  console.log("[VerificationFlow] Queue starting — checked every 15s");
  setTimeout(warmTemplates, 25 * 1000);
  setInterval(warmTemplates, 20 * 60 * 1000);
  setInterval(kickQueue, 15 * 1000);
}

/* ── What the page's buttons do ──────────────────────────────────────────── */

/** Adds the people in a file. `preview` only says what would be added. */
export async function importContacts({ contacts, problems, repeated, columns }, { file = "", preview = true } = {}, deps) {
  const d = deps || (await defaultDeps());
  const known = new Set(await d.knownPhones(contacts.map((c) => c.phone)));
  const fresh = contacts.filter((c) => !known.has(c.phone));
  const added = preview ? 0 : await d.addContacts(fresh.map((c) => ({ phone: c.phone, name: c.name, file: String(file).slice(0, 120) })));
  return {
    preview, added, fresh: fresh.length, already: known.size, repeated, noName: fresh.filter((c) => !c.name).length,
    columns, sample: fresh.slice(0, 5), problems: problems.slice(0, 50), problemCount: problems.length,
  };
}

/** Queues the first message for everybody who has not had it (oldest first). */
export async function queueFirst({ limit = 0 } = {}, deps) {
  const d = deps || (await defaultDeps());
  const people = await d.newContacts(limit);
  await d.setStopReason("");
  // The key is the person, so pressing twice cannot queue them twice
  await d.createJobs(people.map((c) => ({ key: `first:${c._id}`, contactId: c._id, phone: c.phone, template: "first", kind: "first", priority: 1 })));
  await d.markQueued(people.map((c) => c._id));
  d.kick();
  return { queued: people.length };
}

const SAME_FORM_MS = 2 * 60 * 1000;
/**
 * A tutor just submitted the full registration form: puts them on the list and
 * queues the first message. Called by registerTutor() in tutorRegistration.js.
 *
 * Once per registration: somebody who had it before from an Excel list, or who
 * was deleted and registers again, gets it again. With sending off they are
 * only added, as "Not sent yet".
 */
export async function firstAfterFullForm({ _id, name, phone, whatsapp } = {}, deps) {
  const number = cleanNumber(whatsapp) || cleanNumber(phone);
  if (!number) return { queued: false, why: "no valid mobile number" };
  const d = deps || (await defaultDeps());
  let contact = await d.findContactByPhone(number);
  if (!contact) {
    await d.addContacts([{ phone: number, name: tidyName(name), file: FULL_FORM }]);
    contact = await d.findContactByPhone(number);
  } else if (!contact.name && tidyName(name)) {
    await d.updateContact(contact._id, { $set: { name: tidyName(name) } });
    contact = { ...contact, name: tidyName(name) };
  }
  if (!contact) return { queued: false, why: "could not be added to the list" };
  if (contact.first === "queued") return { queued: false, why: "first message already queued" };
  // Somebody who had it before (from an Excel list, or who registers again after being
  // deleted) gets it again: only a saved registration comes here. Not for a double click.
  if (contact.first === "sent" && contact.template === "first" && d.now() - new Date(contact.sentAt || 0) < SAME_FORM_MS) {
    return { queued: false, why: "first message sent a moment ago" };
  }
  if (!d.sendingOn()) return { queued: false, why: "sending is switched off" };
  await sendSoon({
    // The same key as queueFirst(), so a press of "Send" meanwhile cannot send it twice
    key: contact.first === "new" ? `first:${contact._id}` : `form:${_id}`,
    contactId: contact._id, phone: number, template: "first", kind: "first", priority: 0,
  }, contact, d);
  return { queued: true };
}

/** Takes first messages that have not gone yet out of the queue again. */
export async function stopFirst(reason, deps) {
  const d = deps || (await defaultDeps());
  const stopped = await d.dropQueuedFirst();
  await d.setStopReason(reason || "");
  return { stopped };
}

/** One message to one person, chosen by hand ("Send again"). */
export async function sendOne({ contactId, template }, deps) {
  const d = deps || (await defaultDeps());
  if (!Object.hasOwn(TEMPLATES, template)) return { ok: false, reason: "Unknown message." };
  const contact = await d.findContact(contactId);
  if (!contact) return { ok: false, reason: "This person is not on the list any more." };
  if (await d.hasWaitingJob(contact._id)) return { ok: false, reason: "A message to this person is already on its way." };
  await sendSoon({
    key: `manual:${contact._id}:${Math.floor(d.now() / 10000)}`, contactId: contact._id, phone: contact.phone, template,
    // A first message sent by hand counts as their first message
    kind: template === "first" ? "first" : "manual", priority: 0,
  }, contact, d);
  return { ok: true };
}

/** Everything the page shows. */
export async function flowOverview({ filter = "all", q = "", page = 0 } = {}, deps) {
  const d = deps || (await defaultDeps());
  const [counts, list, queue, stopReason, templates] = await Promise.all([
    d.counts(), d.listContacts({ filter, q, page }), d.queueCounts(), d.stopReason(), d.templates().catch(() => null),
  ]);
  const ids = list.rows.map((c) => Number(c.messageId)).filter(Boolean);
  const states = ids.length ? await d.deliveryStates(ids).catch(() => null) : null;
  return {
    sendingEnabled: d.sendingOn(),
    templates: Object.entries(TEMPLATES).map(([key, t]) => {
      const live = templates?.find((x) => x.name === t.name);
      const odd = live ? live.buttons.filter((b) => !buttonFor(key, b)) : [];
      const gone = live ? t.buttons.filter((b) => !live.buttons.some((x) => letters(x) === letters(b.text))).map((b) => b.text) : [];
      return {
        key, step: t.step, name: t.name, label: t.label, buttons: t.buttons.map((b) => ({ text: b.text, next: b.next, outcome: b.outcome })),
        status: templates ? live?.status || "missing" : "", body: live?.body || "",
        // Somebody changed a button in Odoo: a tap on it would send nothing
        buttonProblem: odd.length || gone.length ? `Buttons were changed in Odoo (${[...odd, ...gone].join(", ")}), so taps on them will not be answered.` : "",
      };
    }),
    outcomes: OUTCOMES, counts, queue, stopReason, filter, q, page: list.page, pages: list.pages, total: list.total,
    contacts: list.rows.map((c) => {
      const s = states?.get(Number(c.messageId));
      return {
        id: String(c._id), name: c.name, phone: c.phone, file: c.file, first: c.first, template: c.template, sendStatus: c.sendStatus,
        failureReason: c.failureReason, sentAt: c.sentAt, delivery: s?.state || "", deliveryError: s?.reason || "",
        outcome: c.outcome, lastButton: c.lastButton, lastButtonAt: c.lastButtonAt, lastText: c.lastText, lastTextAt: c.lastTextAt, paidAt: c.paidAt || null, paymentId: c.paymentId || "", taps: c.taps || [],
      };
    }),
  };
}

/* ── Real MongoDB and Odoo, loaded only when used ────────────────────────── */

export const PAGE_SIZE = 50;
const TODO = Object.keys(OUTCOMES).filter((k) => OUTCOMES[k].todo);
/** The page's filters, as database queries. */
export const FILTERS = {
  all: {}, new: { first: "new" }, queued: { first: "queued" }, waiting: { first: "sent", outcome: "" },
  todo: { outcome: { $in: TODO } }, paid: { outcome: { $in: ["chose_paid", "payment_done", "paid"] } }, received: { outcome: "paid" },
  referral: { outcome: { $in: ["chose_referral", "will_complete"] } }, no: { outcome: "said_no" }, failed: { sendStatus: "Failed" },
};

let templateCache = { at: 0, rows: null };

export async function defaultDeps() {
  const [{ default: mongoose }, { default: Contact }, { default: Job }, wa, inbound] = await Promise.all([
    import("mongoose"), import("../models/VerificationContact.js"), import("../models/VerificationJob.js"), import("./whatsappService.js"),
    import("./odooInboundSync.js"),
  ]);
  const states = () => mongoose.connection.db.collection("syncstates");
  const STATE = { key: "verification_flow" };
  const ignoreDuplicates = (err) => {
    if (err.code !== 11000) throw err;
    return err.insertedDocs || err.result?.insertedDocs || [];
  };
  return {
    now: () => new Date(),
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    kick: () => { kickQueue(); },
    sendingOn: flowSendingOn,
    sendNow,
    expectReplies: inbound.expectReplies,
    send: (options) => wa.sendWhatsAppToTutor(options),

    findJobByMessage: (id) => Job.findOne({ messageId: id }).lean(),
    findContact: (id) => Contact.findById(id).lean(),
    findContactByPhone: (phone) => Contact.findOne({ phone }).lean(),
    findMessagedContact: (phone, since) => Contact.findOne({ phone, sentAt: { $gte: since } }).lean(),
    updateContact: (id, change) => Contact.updateOne({ _id: id }, change),
    updateJob: (id, set) => Job.updateOne({ _id: id }, { $set: set }),
    recentReplies: (contactId, since) => Job.find({ contactId, kind: "reply", createdAt: { $gte: since } }, { key: 1, template: 1, onMessageId: 1, tappedAt: 1 }).lean(),
    hasWaitingJob: (contactId) => Job.exists({ contactId, status: { $in: ["queued", "sending"] } }),
    // ordered: false carries on past a key that is already there
    createJobs: async (jobs) => (jobs.length ? Job.insertMany(jobs, { ordered: false }).catch(ignoreDuplicates) : []), // the ones it made
    claimJob: () => Job.findOneAndUpdate({ status: "queued" }, { $set: { status: "sending", startedAt: new Date() } },
      { sort: { priority: 1, createdAt: 1 }, new: true }).lean(),
    async failStale(startedBefore, tappedBefore) {
      const fail = async (filter, failureReason) => {
        for (const j of await Job.find(filter).limit(200).lean()) {
          const r = await Job.updateOne({ _id: j._id, status: j.status }, { $set: { status: "failed", failureReason } });
          if (r.modifiedCount) {
            await Contact.updateOne({ _id: j.contactId }, { $set: { template: j.template, sendStatus: "Failed", failureReason, messageId: "", sentAt: null,
              ...(j.kind === "first" ? { first: "failed" } : {}) } });
          }
        }
      };
      await fail({ status: "sending", startedAt: { $lt: startedBefore } }, "The server restarted while sending this, so it may or may not have gone. Check in Odoo before sending again.");
      await fail({ status: "queued", kind: "reply", createdAt: { $lt: tappedBefore } }, "This answer waited too long, so it was not sent.");
    },

    async knownPhones(phones) { return (await Contact.find({ phone: { $in: phones } }, { phone: 1 }).lean()).map((c) => c.phone); },
    async addContacts(rows) {
      if (!rows.length) return 0;
      const before = await Contact.countDocuments({ phone: { $in: rows.map((r) => r.phone) } });
      await Contact.insertMany(rows, { ordered: false }).catch(ignoreDuplicates);
      return (await Contact.countDocuments({ phone: { $in: rows.map((r) => r.phone) } })) - before;
    },
    newContacts: (limit) => Contact.find({ first: "new" }, { phone: 1 }).sort({ createdAt: 1, _id: 1 }).limit(limit || 0).lean(),
    markQueued: (ids) => Contact.updateMany({ _id: { $in: ids }, first: "new" }, { $set: { first: "queued" } }),
    async dropQueuedFirst() {
      let n = 0;
      // One by one, so a message the queue picks up meanwhile is left alone
      for (;;) {
        const job = await Job.findOneAndDelete({ status: "queued", kind: "first" }).lean();
        if (!job) return n;
        await Contact.updateOne({ _id: job.contactId, first: "queued" }, { $set: { first: "new" } });
        n += 1;
      }
    },
    setStopReason: (reason) => states().updateOne(STATE, { $set: { stopReason: reason, updatedAt: new Date() } }, { upsert: true }),
    async stopReason() { return (await states().findOne(STATE))?.stopReason || ""; },

    async counts() {
      const keys = Object.keys(FILTERS);
      const n = await Promise.all(keys.map((k) => Contact.countDocuments(FILTERS[k])));
      return Object.fromEntries(keys.map((k, i) => [k, n[i]]));
    },
    async queueCounts() {
      const [first, replies] = await Promise.all([
        Job.countDocuments({ status: { $in: ["queued", "sending"] }, kind: "first" }),
        Job.countDocuments({ status: { $in: ["queued", "sending"] }, kind: { $ne: "first" } }),
      ]);
      return { first, replies, gapSeconds: GAP_MS / 1000 };
    },
    async listContacts({ filter, q, page }) {
      const query = { ...(Object.hasOwn(FILTERS, filter) ? FILTERS[filter] : {}) };
      const words = String(q || "").trim().slice(0, 60);
      if (words) {
        const safe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const digits = words.replace(/\D/g, "").slice(-10);
        query.$or = [{ name: { $regex: safe(words), $options: "i" } }, ...(digits.length >= 3 ? [{ phone: { $regex: digits } }] : [])];
      }
      const total = await Contact.countDocuments(query);
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const at = Math.min(Math.max(0, Math.floor(Number(page)) || 0), pages - 1);
      // Whoever did something last is at the top
      const rows = await Contact.find(query).sort({ updatedAt: -1, _id: -1 }).skip(at * PAGE_SIZE).limit(PAGE_SIZE).lean();
      return { rows, total, page: at, pages };
    },
    async removeUnsent() { return (await Contact.deleteMany({ first: "new", sendStatus: "" })).deletedCount; },

    async templates() {
      if (templateCache.rows && Date.now() - templateCache.at < 5 * 60 * 1000) return templateCache.rows;
      const uid = await wa.getOdooUid();
      const names = Object.values(TEMPLATES).map((t) => t.name);
      const found = await wa.callOdooMethod(uid, "whatsapp.template", "search_read", [[["template_name", "in", names]]],
        { fields: ["template_name", "status", "body", "button_ids"] });
      const buttons = await wa.callOdooMethod(uid, "whatsapp.template.button", "search_read",
        [[["id", "in", found.flatMap((t) => t.button_ids)], ["button_type", "=", "quick_reply"]]], { fields: ["name"] });
      const label = new Map(buttons.map((b) => [b.id, b.name]));
      const rows = names.map((name) => {
        const all = found.filter((t) => t.template_name === name);
        const t = all.find((x) => x.status === "approved") || all[0];
        return t && { name, status: t.status, body: t.body || "", buttons: t.button_ids.map((id) => label.get(id)).filter(Boolean) };
      }).filter(Boolean);
      templateCache = { at: Date.now(), rows };
      return rows;
    },
    async deliveryStates(ids) {
      const rows = await wa.callOdooMethod(await wa.getOdooUid(), "whatsapp.message", "search_read",
        [[["id", "in", ids]]], { fields: ["state", "failure_reason"] });
      return new Map(rows.map((r) => [r.id, { state: r.state || "", reason: r.failure_reason || "" }]));
    },
  };
}
