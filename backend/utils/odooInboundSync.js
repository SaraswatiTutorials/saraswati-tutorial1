/**
 * Incoming WhatsApp messages, read straight from Odoo.
 *
 * Replies used to reach MongoDB through n8n: an Odoo automation rule posted
 * each incoming message to an n8n workflow, which saved it in
 * `inbound_messages`. Both n8n instances were shut down (they answer "No
 * instance here"), so since 3 Nov no reply reached Panel 2. This job does
 * n8n's work from the backend instead.
 *
 * It reads the incoming WhatsApp messages Odoo received since the last one it
 * saw (how often: see startOdooInboundSync), and saves each in `inbound_messages` in the shape n8n used,
 * so everything that reads that collection works as before. Odoo links a
 * button tap to the exact message it answers (`parent_id`), which says what
 * the reply is about:
 *
 *   • an invitation to a tutor ("I'm available", "Interested", …): saved with
 *     route "tutor" and the invitation's Odoo message id. The tutor reply
 *     sweep (tutorReplyScheduler.js) then marks that invitation.
 *   • the parent's options ("Tutor 1/2/3"): the choice is saved in
 *     `tutor_assignments`, which Panel 2 shows at step 6. Nothing is sent and
 *     nobody is assigned: confirming the tutor stays a button in Panel 2.
 *   • the re-confirmation ("Yes,Correct" or a typed YES / "Change some details"): saved on
 *     the `parent_reconfirmations` row Panel 2 shows at step 1. The parent
 *     then gets the matching automatic template once (reconfirmReply.js):
 *     "Auto_Demo Booked Confirmation" or "Auto_Change Requirement Details".
 *     "Yes,Correct" also shortlists and invites the top 10 tutors on its own
 *     (autoPipeline.js). After "Change some details", what the parent writes
 *     next (within 14 days) is added to that row's `changeRequests`, so
 *     Panel 2 shows what they want changed. Yes has priority: "Change some
 *     details" after "Yes,Correct" leaves the answer as Yes, and only
 *     `changeAskedAt` is saved, so what they write next is still kept.
 *   • the tutor answering the demo time the parent picked in the WhatsApp
 *     calendar ("Yes, I can" / "Need another time"): handed to
 *     demoSchedule.js, which confirms the demo or shows the tutor is busy.
 *   • a button of the tutor verification messages ("Yeah! Proceed", "Verify
 *     via Referrals", …): verificationFlow.js sends the message it stands for.
 *   • anything else: saved with route "tutor", "parent" or "human_support"
 *     depending on who the number belongs to, for a person to read.
 *
 * Nothing in this file sends a WhatsApp message itself; the exceptions are
 * the parent's automatic reply (reconfirmReply.js) and the automatic invite
 * after "Yes,Correct" (autoPipeline.js), both under Panel 2's own sending
 * switch (PANEL_SENDING_ENABLED).
 * Each Odoo message is saved once (by its Odoo id and its WhatsApp id), so a
 * re-run, a restart or a revived n8n cannot count a reply twice.
 */
import { odooDate } from "./agreementSync.js";

const IDLE_SECONDS = Number(process.env.ODOO_INBOUND_SYNC_SECONDS || 10);
const BUSY_SECONDS = Math.min(2, IDLE_SECONDS); // somebody is in the middle of tapping buttons
const BUSY_FOR_MS = 15 * 60 * 1000;
const CURSOR_KEY = "odoo_inbound_sync";
const BATCH = 200;
/** A choice or re-confirmation typed without tapping the button is matched to
 * the parent's newest such message within this many days. */
const PARENT_MATCH_DAYS = 14;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };

/** Odoo stores the message as HTML ("<p>I’m available</p>"); the words only. */
export function plainText(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      const k = e.toLowerCase();
      if (ENTITIES[k]) return ENTITIES[k];
      if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16));
      if (k.startsWith("#")) return String.fromCodePoint(Number(k.slice(1)));
      return m;
    })
    .trim();
}

export const last10 = (v) => String(v || "").replace(/\D/g, "").slice(-10);

/** "Tutor 2", "tutor2", "Option 2", "2" → 2. Anything else → null. */
export function parentChoice(text) {
  const m = String(text || "").trim().match(/^(?:tutor|option)?\s*#?\s*([123])\s*[.!]?$/i);
  return m ? Number(m[1]) : null;
}

/** The re-confirmation template's two buttons, however they arrive. */
export function reconfirmAnswer(text) {
  const t = String(text || "").toLowerCase().replace(/[^a-z]/g, "");
  if (t === "yescorrect") return "Yes,Correct";
  if (t === "changesomedetails") return "Change some details";
  return null;
}

/**
 * The template also asks the parent to reply YES (14 Dec 2026): "YES", "Yes
 * please", "yes, all correct 👍". Nothing more than that: "yes but 6 pm" is a
 * change, and "ok" may only mean the message was seen.
 */
export function typedYes(text) {
  const t = String(text || "").toLowerCase().replace(/[^a-z]/g, "");
  return /^(yes+|yeah|yep|yup)(please|its|itis|thisis|thatis|all|is|correct|right|good|fine|perfect|looks|spoton|confirm|confirmed|ok|okay|sir|mam|maam|madam|thankyou|thanks|goahead|proceed)*$/.test(t)
    || /^(i?confirm|confirmed|(all)?correct)$/.test(t);
}

/**
 * Works out what one Odoo message is, and what should be written for it.
 * Pure apart from the lookups in `deps`, so it can be previewed (dryRun).
 */
export async function planMessage(m, deps, now = new Date()) {
  const text = plainText(m.body);
  const phone = String(m.mobile_number || "").trim();
  const num = last10(phone);
  const replyTo = Array.isArray(m.parent_id) ? m.parent_id[0] : (m.parent_id || null);

  const row = {
    msgId: m.msg_uid || "",
    phone,
    last10: num,
    type: text ? "text" : "other",
    text,
    receivedAt: odooDate(m.create_date) || now,
    odooMessageId: m.id,
    source: "odoo_sync",
    status: "processed",
    createdAt: now,
    processedAt: now,
    parentEnquiryId: "",
    requirementId: "",
    route: "human_support",
    senderType: "unknown",
    tutorId: "",
    replyToOdooMessageId: replyTo || null,
  };
  const plan = { row, choice: null, reconfirm: null, changeAsked: null, changeRequest: null, demoReply: null, verification: null, what: "" };
  const asChangeRequest = (reconf) => {
    plan.changeRequest = { id: reconf._id, text, at: row.receivedAt, inboundOdooMessageId: m.id };
    Object.assign(row, { replyAppliedAt: now, replyIntent: "change_details_text", replyOutcome: "change_request_recorded" });
    plan.what = `details the parent wants changed on ${reconf.requirementId}`;
  };

  // Looked up together: each one is a trip to the database, and somebody is waiting
  const [invite, demo, flow] = await Promise.all([
    replyTo ? deps.findInvite(replyTo) : null,
    replyTo && deps.findDemoAsk ? deps.findDemoAsk(replyTo) : null,
    deps.findVerification ? deps.findVerification({ replyTo, last10: num, text }) : null,
  ]);

  // 1. A reply to an invitation: the tutor reply sweep marks it.
  if (invite) {
    Object.assign(row, {
      route: "tutor", senderType: "tutor",
      requirementId: invite.requirementId || "",
      tutorId: invite.tutorId ? String(invite.tutorId) : "",
    });
    plan.what = `invite reply for ${invite.requirementId} (${invite.tutorName || "tutor"})`;
    return plan;
  }

  // 1b. A tutor answering the demo time the parent picked (demoSchedule.js).
  if (demo) {
    const { tutorReplyIntent } = await import("./demoSchedule.js");
    const intent = tutorReplyIntent(text);
    Object.assign(row, {
      route: "tutor", senderType: "tutor",
      requirementId: demo.requirementId || "", parentEnquiryId: demo.leadId ? String(demo.leadId) : "",
      tutorId: demo.tutorId ? String(demo.tutorId) : "",
      replyAppliedAt: now, replyIntent: intent ? `demo_time_${intent}` : "unclear",
      replyOutcome: intent ? "demo_reply_recorded" : "left_for_a_person",
    });
    if (intent) plan.demoReply = { id: demo._id, intent, text };
    plan.what = `tutor ${intent === "yes" ? "accepted" : intent === "no" ? "cannot do" : "answered"} the demo time for ${demo.requirementId}`;
    return plan;
  }

  // 1c. An answer to one of the tutor verification messages (verificationFlow.js).
  if (flow) {
    Object.assign(row, {
      route: "tutor", senderType: "tutor", replyAppliedAt: now,
      replyIntent: flow.button ? `verification_${flow.button.outcome}` : "unclear",
      replyOutcome: flow.button ? "verification_recorded" : "left_for_a_person",
    });
    plan.verification = { ...flow, text, at: row.receivedAt, inboundOdooMessageId: m.id };
    plan.what = flow.button ? `verification: tapped "${flow.button.text}"` : "message about the verification, left for a person";
    return plan;
  }

  // 2. The parent picking from their options.
  const n = parentChoice(text);
  const top3 = await deps.findTop3({ replyTo, last10: num, choiceTyped: n != null, days: PARENT_MATCH_DAYS });
  if (top3) {
    Object.assign(row, {
      route: "parent", senderType: "parent",
      requirementId: top3.requirementId || "", parentEnquiryId: top3.leadId ? String(top3.leadId) : "",
    });
    const tutors = top3.tutors || [];
    const picked = n == null ? null : (tutors.find((t) => Number(t.choice) === n) || tutors[n - 1] || null);
    if (picked) {
      plan.choice = {
        requirementId: top3.requirementId || "",
        leadId: top3.leadId || null,
        enquiryId: top3.leadId || null,
        offerId: top3._id || null,
        offeredAt: top3.preparedAt || null,
        offeredCount: tutors.length,
        text,
        choice: n,
        // A tap, "Tutor 2", or written as a reply to the options. A bare "2" could
        // answer something else, so the automatic run leaves it to a person.
        certain: /tutor|option/i.test(text) || (!!replyTo && String(top3.messageId) === String(replyTo)),
        outcome: "parent_chose",
        willAssign: false,
        assigned: false,
        dryRun: false,
        parentName: top3.parentName || "",
        parentPhone: top3.parentPhone || phone,
        tutorId: picked.tutorId || null,
        tutorCode: picked.tutorCode || null,
        tutorName: picked.name || null,
        tutorScore: picked.score ?? null,
        tutorDistanceKm: picked.distanceKm ?? null,
        offeredTutors: tutors.map((t) => ({ choice: t.choice, name: t.name, tutorCode: t.tutorCode })),
        inboundOdooMessageId: m.id,
        source: "odoo_sync",
        resolvedAt: row.receivedAt,
      };
      Object.assign(row, { replyAppliedAt: now, replyIntent: `tutor_${n}`, replyOutcome: "parent_chose" });
      plan.what = `parent chose option ${n} (${picked.name}) for ${top3.requirementId}`;
    } else {
      Object.assign(row, { replyAppliedAt: now, replyIntent: "unclear", replyOutcome: n == null ? "left_for_a_person" : "no_such_option" });
      plan.what = `parent message on ${top3.requirementId} options, left for a person`;
    }
    return plan;
  }

  // 3. The parent answering the re-confirmation.
  let answer = reconfirmAnswer(text);
  const saysYes = answer == null && typedYes(text);
  let reconf = await deps.findReconfirm({ replyTo, last10: num, answerTyped: answer != null || saysYes, days: PARENT_MATCH_DAYS });
  // A typed yes starts the tutor invitations, so it must be an answer to this:
  // written as a reply to it, or it is unanswered and the last thing we sent them.
  if (reconf && saysYes) {
    const isReply = replyTo && String(reconf.messageId) === String(replyTo);
    const toSomethingOlder = replyTo && Number(replyTo) < Number(reconf.messageId);
    if (isReply || (!toSomethingOlder && !reconf.reply && await deps.nothingSentSince?.({ messageId: reconf.messageId, last10: num }))) answer = "Yes,Correct";
    else reconf = null;
  }
  if (reconf) {
    Object.assign(row, {
      route: "parent", senderType: "parent",
      requirementId: reconf.requirementId || "", parentEnquiryId: reconf.leadId ? String(reconf.leadId) : "",
    });
    if (answer === "Change some details" && reconf.reply === "Yes,Correct") {
      plan.changeAsked = { id: reconf._id, at: row.receivedAt };
      Object.assign(row, { replyAppliedAt: now, replyIntent: "change_details", replyOutcome: "kept_yes" });
      plan.what = `parent tapped "${answer}" after "Yes,Correct" for ${reconf.requirementId}; the Yes stays`;
    } else if (answer) {
      plan.reconfirm = { id: reconf._id, reply: answer, repliedAt: row.receivedAt, inboundOdooMessageId: m.id };
      Object.assign(row, { replyAppliedAt: now, replyIntent: answer === "Yes,Correct" ? "confirmed" : "change_details", replyOutcome: "reconfirm_recorded" });
      plan.what = `parent re-confirmation "${answer}" for ${reconf.requirementId}`;
    } else if (text) {
      // Written in reply to the re-confirmation itself: what they want changed.
      asChangeRequest(reconf);
    } else {
      Object.assign(row, { replyAppliedAt: now, replyIntent: "unclear", replyOutcome: "left_for_a_person" });
      plan.what = `parent message on ${reconf.requirementId} re-confirmation, left for a person`;
    }
    return plan;
  }

  // 3b. Written after tapping "Change some details": what they want changed.
  if (text && num.length === 10) {
    const pending = deps.findChangePending ? await deps.findChangePending({ last10: num, days: PARENT_MATCH_DAYS }) : null;
    if (pending) {
      Object.assign(row, {
        route: "parent", senderType: "parent",
        requirementId: pending.requirementId || "", parentEnquiryId: pending.leadId ? String(pending.leadId) : "",
      });
      asChangeRequest(pending);
      return plan;
    }
  }

  // 4. Anything else: who is it from?
  const who = num.length === 10 ? await deps.whoIs(num) : null;
  if (who?.senderType === "tutor") {
    Object.assign(row, { route: "tutor", senderType: "tutor", tutorId: who.tutorId || "" });
    plan.what = "message from a tutor";
  } else if (who?.senderType === "parent") {
    Object.assign(row, {
      route: "parent", senderType: "parent",
      parentEnquiryId: who.parentEnquiryId || "", requirementId: who.requirementId || "",
      // Nothing reads loose parent messages automatically; a person does.
      replyAppliedAt: now, replyIntent: "unclear", replyOutcome: "left_for_a_person",
    });
    plan.what = "message from a parent";
  } else {
    plan.what = "unknown number, for human support";
  }
  return plan;
}

/**
 * One pass: new Odoo messages → MongoDB. Stops at the first message that
 * fails, so it is retried next time rather than skipped.
 */
export async function syncInboundMessages(deps, { dryRun = false, limit = BATCH } = {}) {
  const d = deps || (await defaultDeps());
  let cursor = await d.getCursor();
  const startedFrom = cursor;
  if (cursor == null) cursor = await d.startCursor();

  const messages = await d.fetchInbound(cursor || 0, limit);
  const out = { ok: true, dryRun, from: cursor || 0, read: messages.length, saved: 0, skipped: 0, verifications: 0, choices: 0, reconfirms: 0, changeRequests: 0, autoRuns: [], autoReplies: [], items: [] };
  let lastDone = cursor || 0;

  for (const m of messages) {
    // Planning only reads, so it starts while we check whether this one is new
    const planning = planMessage(m, d);
    planning.catch(() => {});
    if (await d.alreadySaved(m.id, m.msg_uid)) {
      out.skipped += 1;
      lastDone = m.id;
      continue;
    }
    const plan = await planning;
    out.items.push({ odooMessageId: m.id, text: plan.row.text.slice(0, 60), route: plan.row.route, what: plan.what });
    if (!dryRun) {
      // Before the message is saved as seen, so a restart in between cannot lose the tap.
      // Queues the next verification message at most once per tap.
      if (plan.verification && d.onVerification) {
        try {
          await d.onVerification(plan.verification);
        } catch (err) {
          console.error(`[InboundSync] Verification reply #${m.id} failed:`, err.message);
        }
      }
      await d.saveInbound(plan.row);
      if (plan.choice) await d.saveChoice(plan.choice);
      if (plan.reconfirm) await d.saveReconfirmReply(plan.reconfirm);
      if (plan.changeAsked) await d.saveChangeAsked(plan.changeAsked);
      if (plan.changeRequest) await d.saveChangeRequest(plan.changeRequest);
      await d.setCursor(m.id);
      // The tutor answered the demo time: confirm it, or show they are busy
      if (plan.demoReply && d.onDemoReply) {
        try {
          await d.onDemoReply(plan.demoReply);
        } catch (err) {
          console.error(`[InboundSync] Demo time reply failed for ${plan.row.requirementId}:`, err.message);
        }
      }
      // The parent's automatic reply: "Auto_Demo Booked Confirmation" after
      // "Yes,Correct", "Auto_Change Requirement Details" after "Change some
      // details" (reconfirmReply.js; once per answer)
      if (plan.reconfirm && d.onReconfirmAnswer) {
        try {
          const reply = await d.onReconfirmAnswer(plan.reconfirm);
          if (reply) out.autoReplies.push({ requirementId: plan.row.requirementId, ...reply });
        } catch (err) {
          console.error(`[InboundSync] Automatic reply to the parent failed for ${plan.row.requirementId}:`, err.message);
        }
      }
      // "Yes,Correct": shortlist and invite the top 10 on their own (autoPipeline.js)
      if (plan.reconfirm?.reply === "Yes,Correct" && d.onConfirmed) {
        try {
          const auto = await d.onConfirmed(plan.reconfirm);
          if (auto) out.autoRuns.push({ requirementId: plan.row.requirementId, ...auto });
        } catch (err) {
          console.error(`[InboundSync] Automatic shortlist/invite failed for ${plan.row.requirementId}:`, err.message);
        }
      }
    }
    out.saved += 1;
    if (plan.verification) out.verifications += 1;
    if (plan.choice) out.choices += 1;
    if (plan.reconfirm) out.reconfirms += 1;
    if (plan.changeRequest) out.changeRequests += 1;
    lastDone = m.id;
  }
  // A first run with nothing new still records where it starts from.
  if (!dryRun && startedFrom == null && lastDone === (cursor || 0)) await d.setCursor(lastDone);
  out.to = lastDone;
  return out;
}

let knownCursor = null; // what this server last read or saved, so a check every 2 s does not ask MongoDB each time

/** Real Odoo and MongoDB, loaded only when used. */
export async function defaultDeps() {
  const [{ default: mongoose }, { getOdooUid, callOdooMethod }] = await Promise.all([
    import("mongoose"), import("./whatsappService.js"),
  ]);
  const db = mongoose.connection.db;
  if (!db) throw new Error("database not connected");
  const coll = (n) => db.collection(n);
  const idForms = (id) => [Number(id), String(id)];
  const since = (days) => new Date(Date.now() - days * 86400000);
  const endsWith = (num) => ({ $regex: `${num}$` });

  return {
    async getCursor() {
      if (knownCursor != null) return knownCursor;
      const s = await coll("syncstates").findOne({ key: CURSOR_KEY });
      knownCursor = s && Number.isFinite(s.lastOdooMessageId) ? s.lastOdooMessageId : null;
      return knownCursor;
    },
    async setCursor(id) {
      await coll("syncstates").updateOne(
        { key: CURSOR_KEY },
        { $set: { lastOdooMessageId: id, lastSyncAt: new Date(), status: "idle", lastError: "" } },
        { upsert: true },
      );
      knownCursor = id;
    },
    // First run: carry on from the newest message n8n saved, or from
    // ODOO_INBOUND_START_ID when set.
    async startCursor() {
      if (process.env.ODOO_INBOUND_START_ID) return Number(process.env.ODOO_INBOUND_START_ID);
      const last = await coll("inbound_messages").find({ odooMessageId: { $type: "number" } })
        .sort({ odooMessageId: -1 }).limit(1).next();
      return last?.odooMessageId || 0;
    },
    async fetchInbound(afterId, limit) {
      const uid = await getOdooUid();
      return callOdooMethod(uid, "whatsapp.message", "search_read",
        [[["message_type", "=", "inbound"], ["id", ">", afterId]]],
        { fields: ["id", "mobile_number", "body", "msg_uid", "parent_id", "create_date"], order: "id asc", limit });
    },
    async alreadySaved(odooId, msgUid) {
      const or = [{ odooMessageId: odooId }];
      if (msgUid) or.push({ msgId: msgUid });
      return !!(await coll("inbound_messages").findOne({ $or: or }, { projection: { _id: 1 } }));
    },
    findInvite: (replyTo) => coll("broadcastlogs").findOne(
      { broadcastType: "requirement", whatsappMessageId: { $in: idForms(replyTo) } },
      { projection: { requirementId: 1, tutorId: 1, tutorName: 1 } },
    ),
    async findTop3({ replyTo, last10: num, choiceTyped, days }) {
      if (replyTo) {
        const exact = await coll("tutor_top3").findOne({ sent: true, messageId: { $in: idForms(replyTo) } });
        if (exact) return exact;
      }
      if (!choiceTyped || num.length !== 10) return null;
      return coll("tutor_top3").find({ sent: true, parentPhone: endsWith(num), preparedAt: { $gte: since(days) } })
        .sort({ preparedAt: -1 }).limit(1).next();
    },
    async findReconfirm({ replyTo, last10: num, answerTyped, days }) {
      if (replyTo) {
        const exact = await coll("parent_reconfirmations").findOne({ sent: true, messageId: { $in: idForms(replyTo) } });
        if (exact) return exact;
      }
      if (!answerTyped || num.length !== 10) return null;
      return coll("parent_reconfirmations").find({ sent: true, phone: endsWith(num), sentAt: { $gte: since(days) } })
        .sort({ sentAt: -1 }).limit(1).next();
    },
    // Has anything else gone to this number since the re-confirmation? One that
    // bounced and was sent again is the same template, so the same question.
    async nothingSentSince({ messageId, last10: num }) {
      if (!Number(messageId) || num.length !== 10) return false;
      const sent = await callOdooMethod(await getOdooUid(), "whatsapp.message", "search_read",
        [[["message_type", "=", "outbound"], ["id", ">=", Number(messageId)], ["mobile_number_formatted", "=", `91${num}`]]],
        { fields: ["wa_template_id"], order: "id asc", limit: 50 });
      const template = sent.find((s) => s.id === Number(messageId))?.wa_template_id?.[0];
      return !!template && sent.every((s) => s.wa_template_id?.[0] === template);
    },
    async whoIs(num) {
      const t = await coll("tutors").findOne({ $or: [{ whatsapp: endsWith(num) }, { phone: endsWith(num) }] }, { projection: { _id: 1 } })
        || await coll("partialtutors").findOne({ $or: [{ whatsapp: endsWith(num) }, { phone: endsWith(num) }] }, { projection: { _id: 1 } });
      if (t) return { senderType: "tutor", tutorId: String(t._id) };
      const p = await coll("parentenquiries").find({ $or: [{ whatsapp: endsWith(num) }, { phone: endsWith(num) }] }, { projection: { requirementId: 1 } })
        .sort({ createdAt: -1 }).limit(1).next();
      if (p) return { senderType: "parent", parentEnquiryId: String(p._id), requirementId: p.requirementId || "" };
      return null;
    },
    // The demo time the tutor was asked to confirm (demoSchedule.js)
    findDemoAsk: (replyTo) => coll("demo_schedules").findOne(
      { "tutorAsk.messageId": { $in: idForms(replyTo) } },
      { projection: { requirementId: 1, leadId: 1, tutorId: 1 } },
    ),
    async onDemoReply({ id, intent, text }) {
      const { handleTutorReply } = await import("./demoSchedule.js");
      return handleTutorReply(id, intent, text);
    },
    async findVerification(reply) {
      const { matchReply } = await import("./verificationFlow.js");
      return matchReply(reply);
    },
    async onVerification(reply) {
      const { recordTap } = await import("./verificationFlow.js");
      return recordTap(reply);
    },
    saveInbound: (row) => coll("inbound_messages").insertOne(row),
    saveChoice: (row) => coll("tutor_assignments").insertOne(row),
    saveReconfirmReply: ({ id, reply, repliedAt, inboundOdooMessageId }) => coll("parent_reconfirmations").updateOne(
      { _id: id }, { $set: { reply, repliedAt, replyOdooMessageId: inboundOdooMessageId }, $unset: { changeAskedAt: "" } },
    ),
    // "Change some details" after "Yes,Correct": the answer stays Yes
    saveChangeAsked: ({ id, at }) => coll("parent_reconfirmations").updateOne({ _id: id }, { $set: { changeAskedAt: at } }),
    // The parent's newest re-confirmation where they tapped "Change some details" lately
    findChangePending: ({ last10: num, days }) => coll("parent_reconfirmations")
      .find({ sent: true, phone: endsWith(num), $or: [
        { reply: "Change some details", repliedAt: { $gte: since(days) } },
        { changeAskedAt: { $gte: since(days) } },
      ] })
      .sort({ repliedAt: -1 }).limit(1).next(),
    // Added once per Odoo message, however often the sync runs
    saveChangeRequest: ({ id, text, at, inboundOdooMessageId }) => coll("parent_reconfirmations").updateOne(
      { _id: id, "changeRequests.odooMessageId": { $ne: inboundOdooMessageId } },
      { $push: { changeRequests: { text, at, odooMessageId: inboundOdooMessageId } } },
    ),
    // Parent answered the re-confirmation: send them the matching template
    async onReconfirmAnswer({ id }) {
      const { sendReconfirmReply } = await import("./reconfirmReply.js");
      return sendReconfirmReply(id);
    },
    // Parent tapped "Yes,Correct": shortlist + invite the top 10 automatically
    async onConfirmed({ id }) {
      const { autoShortlistAndInvite } = await import("./autoPipeline.js");
      return autoShortlistAndInvite(id);
    },
  };
}

let running = false;
let again = false; // woken while a check was running: one more straight after
let timer = null;
let tick = null;
let busyUntil = 0;

/** Somebody is likely to tap a button soon (or just did): look every 2 seconds for a while. */
export function expectReplies() {
  const wasIdle = Date.now() > busyUntil;
  busyUntil = Date.now() + BUSY_FOR_MS;
  if (wasIdle && tick && !running) schedule(BUSY_SECONDS * 1000);
}

/**
 * Odoo says a WhatsApp message just came in: look now instead of at the next
 * check. Called by POST /api/whatsapp/incoming, the address for the Odoo
 * automation rule that used to call n8n. It carries no data we use, so anybody
 * calling it can only make us look, and at most twice a second.
 */
export function wakeInboundSync() {
  if (!tick) return false;
  expectReplies();
  if (running) again = true;
  else schedule(0);
  return true;
}

let lastStart = 0;
function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(tick, Math.max(ms, lastStart + 500 - Date.now()));
}

/**
 * Odoo → MongoDB, then the tutor reply sweep straight after. Looks every 10
 * seconds (ODOO_INBOUND_SYNC_SECONDS), every 2 seconds while a verification
 * conversation is going on, and at once when Odoo calls /api/whatsapp/incoming.
 */
export function startOdooInboundSync() {
  if (String(process.env.ODOO_INBOUND_SYNC || "").toLowerCase() === "off") {
    console.log("[InboundSync] Off (ODOO_INBOUND_SYNC=off).");
    return;
  }
  console.log(`[InboundSync] Reading incoming WhatsApp messages from Odoo every ${IDLE_SECONDS}s, every ${BUSY_SECONDS}s while people are answering`);
  tick = async () => {
    if (running) return;
    running = true;
    lastStart = Date.now();
    let failed = false;
    try {
      const r = await syncInboundMessages();
      if (r.saved) {
        console.log(`[InboundSync] Saved ${r.saved} message(s) from Odoo (#${r.from}→#${r.to}); ` +
          `${r.choices} parent choice(s), ${r.reconfirms} re-confirmation(s), ${r.changeRequests} change request(s).`);
        // Verification taps are answered by then, and say nothing about an invitation
        if (r.saved > r.verifications) {
          const { sweepTutorReplies } = await import("./tutorReplyScheduler.js");
          await sweepTutorReplies();
        }
      }
    } catch (err) {
      failed = true;
      console.error("[InboundSync] error:", err.message);
    } finally {
      running = false;
      const busy = Date.now() < busyUntil && !failed; // an Odoo that is down is not asked every 2 s
      schedule(again && !failed ? 0 : (busy ? BUSY_SECONDS : IDLE_SECONDS) * 1000);
      again = false;
    }
  };
  schedule(20 * 1000);
}
