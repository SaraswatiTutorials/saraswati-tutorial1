/**
 * Panel 2 → WhatsApp: "Human escalation" and "WhatsApp templates".
 *
 * Human escalation is one list of everything a person has to look at. It fills
 * itself every 2 minutes from where each thing already is:
 *   bounce    Odoo's WhatsApp messages that bounced or failed. Several bounces of
 *             one template to one number within 2 days are one item. When a later
 *             send of that template reaches them (bounceResend.js tries up to three
 *             times), the item is marked solved by itself.
 *   issue     the website's "report an issue" button (Feedback). Its status is
 *             shared with the admin dashboard's Feedback page, both ways.
 *   feedback  what a parent answered about a tutor after the demo (TutorFeedback).
 *             Low marks, or a parent who wants another tutor, are marked urgent.
 *
 * WhatsApp templates counts, per template, how many messages went out and how
 * they arrived, straight from Odoo.
 *
 * Nothing here sends a message, and Odoo is only read.
 */
import { TEST_REQUIREMENT } from "./testSends.js";

const DAY = 86400000;
const FIRST_LOOK_DAYS = 30; // the first run starts this far back
const LOOK_BACK_DAYS = 3; // later runs, so a server that was down misses nothing
const SAME_BOUNCE_MS = 2 * DAY;
const SWEEP_MINUTES = 2;
const STILL_TRYING_MS = 15 * 60 * 1000; // bounceResend.js sends again for about this long before it gives up
const REACHED = ["delivered", "read", "replied"];
export const PAGE_SIZE = 50;

export const STATUSES = ["open", "working", "done"];
// The admin dashboard's words for the same thing (models/Feedback.js)
const FROM_FEEDBACK = { new: "open", "in-progress": "working", resolved: "done", "wont-fix": "done" };
const TO_FEEDBACK = { open: "new", working: "in-progress", done: "resolved" };

const CATEGORY = {
  form: "Form problem", upload: "Upload problem", location: "Location problem", error: "Error on page",
  fees: "Fees / pricing", suggestion: "Suggestion", other: "Other",
};
const DECISION = { continue: "Wants to continue", another: "Wants a different tutor", unsure: "Not sure yet" };

/** WhatsApp's reason in plain words, and what a person can do about it. */
export function explainBounce({ reason = "", type = "", state = "" } = {}) {
  const code = /\b(13\d{4})\b/.exec(reason)?.[1] || "";
  const known = {
    131026: "WhatsApp could not deliver to this number. It may not be on WhatsApp, or it blocked you. Call them, or ask for another WhatsApp number.",
    131049: "WhatsApp held this message back because the person gets many business messages. The number is fine: call them, or ask them to write to you first.",
    131047: "More than 24 hours since they last wrote, so WhatsApp only allows a template. Send a template instead.",
    131042: "There is a payment problem on the WhatsApp account, so messages are not going out. Check billing in Meta.",
    130472: "WhatsApp left this number out as part of one of its own tests. Call them.",
  }[code];
  if (known) return { code, text: known };
  if (type === "phone_invalid") return { code: "", text: "This is not a valid mobile number. Ask for the right one." };
  if (type === "template") return { code: "", text: "Meta has stopped this template because of its quality rating. Use another template." };
  return { code, text: reason || (state === "bounced" ? "WhatsApp did not deliver it and gave no reason." : "It was not sent, and no reason was given.") };
}

export const phoneKey = (v) => {
  const digits = String(v || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
};

const LATER_REACHED = (t) => REACHED.includes(t.state);

/**
 * "Was it sent again, and did that reach them?" for one bounce.
 * `watch` is bounceResend.js's record of the message, when it follows it.
 * again: how many more times it went · reached: "yes", "no", "waiting" (not known yet),
 * "later" (this one did not, but a later message of the same template did)
 */
export function resendStory(e, watch) {
  const tries = [...(e.tries || [])].sort((a, b) => a.id - b.id);
  const arrived = tries.find(LATER_REACHED);
  const missed = tries.filter((t) => !LATER_REACHED(t));
  const last = Number(watch?.messageId) || 0;
  const story = (again, reached, why = "") => ({ again, reached, why, tries });
  if (arrived) {
    return watch && last === arrived.id ? story(tries.length - 1, "yes") : story(missed.length - 1, "later");
  }
  const onItsWay = last && !e.messageIds.includes(last);
  if (onItsWay) {
    return story(missed.length, "waiting", watch.state === "expired" ? "WhatsApp gave no answer within a day: the phone may be off." : "Waiting for WhatsApp to say if it arrived.");
  }
  if (watch?.state === "watching") return story(missed.length - 1, "no", `It bounced. The system sends it again by itself in a few minutes (try ${watch.sends + 1} of 3).`);
  if (watch?.state === "gave_up") return story(missed.length - 1, "no", `The system stopped after ${watch.sends} tries.`);
  if (missed.length > 1) return story(missed.length - 1, "no");
  if (missed[0]?.state === "error") return story(0, "no", "It failed before it went out. The system only sends bounced messages again.");
  if (!e.template) return story(0, "no", "The system only sends templates again, not chat messages.");
  return story(0, "no", "The system does not follow this one: it was sent by Odoo itself, or before automatic resending started.");
}

/* ── Filling the list ────────────────────────────────────────────────────── */

async function syncBounces(d, since, out) {
  const messages = await d.problemMessages(since);
  if (messages.length) {
    const known = new Set(await d.knownMessageIds(messages.map((m) => m.id)));
    const templates = await d.templateNames();
    for (const m of messages) {
      if (known.has(m.id)) continue;
      const phone = phoneKey(m.number);
      const at = new Date(m.at);
      const template = templates.get(m.templateId) || "";
      const why = explainBounce(m);
      const same = phone ? await d.openBounce(phone, m.templateId || null, new Date(at - SAME_BOUNCE_MS)) : null;
      if (same) {
        await d.update(same._id, { $addToSet: { messageIds: m.id, tries: { id: m.id, at, state: m.state } }, $max: { at }, $set: { detail: why.text, code: why.code } });
        out.bounced += 1;
        continue;
      }
      const person = phone ? await d.whoIs(phone) : null;
      const team = /^admin_/.test(template);
      out.added += await d.add({
        key: `bounce:${m.id}`, kind: "bounce", at, phone: phone || String(m.number || "").slice(0, 30),
        name: person?.name || "", who: team ? "team" : person?.who || "", requirementId: person?.requirementId || "",
        title: `${m.state === "bounced" ? "Bounced" : "Not sent"}: ${template || "a chat message"}`,
        detail: why.text, code: why.code, template, templateId: m.templateId || null, messageIds: [m.id], tries: [{ id: m.id, at, state: m.state }],
      });
    }
  }

  // Did a later send of the same template reach them?
  const waiting = (await d.openBounces()).filter((e) => phoneKey(e.phone) && e.messageIds.length);
  if (!waiting.length) return;
  const last = (e) => Math.max(...e.messageIds);
  const reached = await d.reachedMessages([...new Set(waiting.map((e) => e.phone))], Math.min(...waiting.map(last)));
  reached.sort((a, b) => a.id - b.id);
  for (const e of waiting) {
    const m = reached.find((x) => x.id > last(e) && phoneKey(x.number) === e.phone && (x.templateId || null) === (e.templateId || null));
    if (!m) continue;
    await d.update(e._id, { $addToSet: { tries: { id: m.id, at: new Date(m.at), state: m.state } } });
    await setStatus(d, e, "done", { by: "auto", note: "A later message reached them." });
    out.solved += 1;
  }
}

async function syncIssues(d, out) {
  const open = await d.openIssues();
  const listed = await d.byKeys(open.map((f) => `issue:${f._id}`));
  for (const f of open) {
    const status = FROM_FEEDBACK[f.status || "new"];
    const mine = listed.get(`issue:${f._id}`);
    if (mine) {
      if (mine.status !== status) await setStatus(d, mine, status, { by: "admin dashboard" });
      continue;
    }
    out.added += await d.add({
      key: `issue:${f._id}`, kind: "issue", at: new Date(f.createdAt), status,
      name: f.name || "", phone: phoneKey(f.phone) || f.phone || "", who: f.source === "tutor-registration" ? "tutor" : "parent",
      title: `${CATEGORY[f.category] || "Issue"} on the ${f.source === "tutor-registration" ? "tutor registration" : "parent enquiry"} form`,
      detail: f.message || "", urgent: f.category === "error", note: f.adminNote || "",
    });
  }
  // Closed on the admin dashboard meanwhile
  const stillListed = await d.openOfKind("issue");
  const openIds = new Set(open.map((f) => `issue:${f._id}`));
  for (const e of stillListed) if (!openIds.has(e.key)) await setStatus(d, e, "done", { by: "admin dashboard" });
}

// The team's entry and the parent's own later answer are listed separately
const feedbackKey = (f) => `feedback:${f._id}${f.enteredBy ? ":team" : ""}`;

export function feedbackItem(f) {
  const happened = f.demoHappened === "yes";
  const low = happened && f.overall != null && f.overall <= 2;
  const improve = (f.improve || []).length ? `Could improve: ${f.improve.join(", ")}.` : "";
  return {
    key: feedbackKey(f), kind: "feedback", at: new Date(f.submittedAt), who: "parent",
    name: f.parentName || "", phone: phoneKey(f.parentPhone) || f.parentPhone || "", requirementId: f.requirementId || "",
    title: happened ? `${f.overall ?? "–"}/5 for ${f.tutorName || "the tutor"}${f.decision ? ` · ${DECISION[f.decision] || f.decision}` : ""}`
      : `Says the demo with ${f.tutorName || "the tutor"} has not happened yet`,
    detail: [f.enteredBy ? "Added by our team for the parent." : "", f.comment ? `"${f.comment}"` : "", improve].filter(Boolean).join(" "),
    urgent: !happened || low || f.decision === "another",
  };
}

async function syncFeedback(d, since, out) {
  const rows = (await d.answeredFeedback(since)).filter((f) => f.requirementId !== TEST_REQUIREMENT);
  const listed = await d.byKeys(rows.map(feedbackKey));
  for (const f of rows) if (!listed.has(feedbackKey(f))) out.added += await d.add(feedbackItem(f));
}

/** One pass. A source that cannot be read does not hold up the others. */
export async function syncEscalations(deps) {
  const d = deps || (await defaultDeps());
  const now = d.now();
  const out = { added: 0, bounced: 0, solved: 0, errors: [] };
  const state = (await d.state()) || {};
  const done = {};
  const from = (last) => (last ? new Date(Math.min(now - LOOK_BACK_DAYS * DAY, new Date(last) - DAY)) : new Date(now - FIRST_LOOK_DAYS * DAY));
  for (const [source, run] of [
    ["bounces", () => syncBounces(d, from(state.bounces), out)],
    ["issues", () => syncIssues(d, out)],
    ["feedback", () => syncFeedback(d, from(state.feedback), out)],
  ]) {
    try {
      await run();
      done[source] = now;
    } catch (err) {
      out.errors.push(`${source}: ${err.message}`);
    }
  }
  await d.saveState({ ...done, error: out.errors.join(" · ") });
  return out;
}

/* ── What the page does ──────────────────────────────────────────────────── */

async function setStatus(d, e, status, { by = "team", note } = {}) {
  const at = d.now();
  await d.update(e._id, {
    $set: { status, statusAt: at, solvedBy: status === "done" ? (by === "auto" ? "auto" : "team") : "", ...(note !== undefined && by !== "auto" ? { note } : {}) },
    $push: { history: { $each: [{ at, status, note: note || "", by }], $slice: -50 } },
  });
}

/** A person moves an item on and/or saves a note. Returns { ok, reason? }. */
export async function updateEscalation(id, { status, note } = {}, deps) {
  const d = deps || (await defaultDeps());
  if (status === undefined && note === undefined) return { ok: false, reason: "Nothing to change." };
  if (status !== undefined && !STATUSES.includes(status)) return { ok: false, reason: "Unknown status." };
  const e = await d.find(id);
  if (!e) return { ok: false, reason: "This item is not on the list any more." };
  const next = status ?? e.status;
  const text = note === undefined ? undefined : String(note).trim().slice(0, 1000);
  // The admin dashboard's Feedback page is the same issue: changed there first, or the next pass would undo this
  if (e.kind === "issue") await d.updateIssue(e.key.slice("issue:".length), TO_FEEDBACK[next], text);
  await setStatus(d, e, next, { note: text });
  return { ok: true };
}

const onDays = ({ from, to } = {}) => (from ? { at: { $gte: from, ...(to ? { $lt: to } : {}) } } : {});
const NOT_DONE = { status: { $in: ["open", "working"] } };
export const FILTERS = {
  open: NOT_DONE, urgent: { ...NOT_DONE, urgent: true },
  bounce: { ...NOT_DONE, kind: "bounce" }, issue: { ...NOT_DONE, kind: "issue" }, feedback: { ...NOT_DONE, kind: "feedback" },
  done: { status: "done" },
  bounces: { kind: "bounce" }, // solved ones too: "who were these?" from the templates page
};

/**
 * The days chosen on the page, in India: "today", "yesterday", "7" or "30" (days,
 * today included), one date ("2026-12-06"), or "all". Anything else is today.
 */
export function dayRange(period, now = new Date()) {
  if (period === "all") return {};
  if (period === "7" || period === "30") return { from: periodStart(Number(period), now) };
  const today = periodStart(1, now);
  if (period === "yesterday") return { from: new Date(today - DAY), to: today };
  const picked = /^\d{4}-\d{2}-\d{2}$/.test(period) ? new Date(`${period}T00:00:00+05:30`) : null;
  return picked && !Number.isNaN(picked.getTime()) ? { from: picked, to: new Date(picked.getTime() + DAY) } : { from: today };
}

export async function listEscalations({ filter = "open", q = "", page = 0, period = "today" } = {}, deps) {
  const d = deps || (await defaultDeps());
  const range = dayRange(String(period), d.now());
  const [counts, all, list, state, undelivered] = await Promise.all([
    d.counts(range), range.from ? d.counts({}) : null, d.list({ filter, q, page, range }), d.state(),
    d.undelivered(new Date(d.now() - STILL_TRYING_MS)),
  ]);
  const watches = await d.watches(list.rows.filter((e) => e.kind === "bounce").flatMap((e) => e.messageIds));
  const watchOf = (e) => watches.find((w) => w.history.some((h) => e.messageIds.includes(Number(h.messageId))));
  return {
    // openAll and undelivered are for every day: the menu badge and the bar at the top of
    // Panel 2 must not lose an unsolved item at midnight
    openAll: (all || counts).open, undelivered,
    counts, otherDays: all ? all.open - counts.open : 0, period, filter, q, page: list.page, pages: list.pages, total: list.total, checkedAt: state?.updatedAt || null, error: state?.error || "",
    items: list.rows.map((e) => ({
      id: String(e._id), kind: e.kind, name: e.name, phone: e.phone, who: e.who, requirementId: e.requirementId, title: e.title, detail: e.detail,
      urgent: e.urgent, at: e.at, status: e.status, statusAt: e.statusAt, solvedBy: e.solvedBy, note: e.note, code: e.code,
      ...(e.kind === "bounce" ? { resend: resendStory(e, watchOf(e)) } : {}),
    })),
  };
}

/* ── Template counts ─────────────────────────────────────────────────────── */

/** Odoo's rows (one per template and state) as one row per template. */
export function templateTable(groups, templates, bounces = []) {
  const rows = new Map();
  const row = (id) => {
    if (!rows.has(id)) {
      const t = templates.find((x) => x.id === id);
      rows.set(id, { id, name: t?.template_name || t?.name || (id ? `Deleted template #${id}` : ""), label: t?.name || "", type: t?.template_type || "", status: t?.status || "",
        total: 0, waiting: 0, sent: 0, delivered: 0, read: 0, replied: 0, bounced: 0, failed: 0, lastAt: null });
    }
    return rows.get(id);
  };
  const column = { outgoing: "waiting", error: "failed" };
  for (const g of groups) {
    if (g.state === "cancel") continue; // never went out
    const r = row(g.templateId || 0);
    const key = column[g.state] || g.state;
    if (!(key in r)) continue;
    r[key] += g.count;
    r.total += g.count;
    if (g.lastAt && (!r.lastAt || new Date(g.lastAt) > new Date(r.lastAt))) r.lastAt = g.lastAt;
  }
  // Of the people it bounced for: how many a later one reached
  for (const b of bounces) if (rows.has(b.templateId || 0)) rows.get(b.templateId || 0).after = { reached: b.reached, not: b.not };
  // "Read" includes the ones they answered, "reached" everything that arrived
  const list = [...rows.values()].map((r) => ({ ...r, reached: r.delivered + r.read + r.replied, read: r.read + r.replied })).sort((a, b) => b.total - a.total);
  const used = new Set(rows.keys());
  const sum = (key) => list.reduce((n, r) => n + r[key], 0);
  return {
    templates: list.filter((r) => r.id), chat: list.find((r) => !r.id) || null,
    unused: templates.filter((t) => t.active && t.status === "approved" && !used.has(t.id)).map((t) => t.template_name || t.name).sort(),
    totals: Object.fromEntries(["total", "reached", "read", "replied", "bounced", "failed"].map((k) => [k, sum(k)])),
    after: { reached: list.reduce((n, r) => n + (r.after?.reached || 0), 0), not: list.reduce((n, r) => n + (r.after?.not || 0), 0) },
  };
}

export const PERIODS = [1, 7, 30, 0]; // days; 1 = today (in India), 0 = everything
const IST = 5.5 * 3600000;
export function periodStart(days, now = new Date()) {
  if (!days) return null;
  const midnight = Math.floor((now.getTime() + IST) / DAY) * DAY - IST;
  return new Date(midnight - (days - 1) * DAY);
}

const countsCache = new Map(); // days → { at, data }
export async function templateCounts({ days = 7, fresh = false } = {}, deps) {
  const period = PERIODS.includes(Number(days)) ? Number(days) : 7;
  const had = deps ? null : countsCache.get(period);
  if (had && !fresh && Date.now() - had.at < 60000) return had.data;
  const d = deps || (await defaultDeps());
  const from = periodStart(period, d.now());
  const [groups, templates, bounces] = await Promise.all([d.messageGroups(from), d.allTemplates(), d.bounceOutcomes(from)]);
  const data = { days: period, readAt: d.now(), ...templateTable(groups, templates, bounces) };
  if (!deps) countsCache.set(period, { at: Date.now(), data });
  return data;
}

/* ── Real MongoDB and Odoo, loaded only when used ────────────────────────── */

export async function defaultDeps() {
  const [{ default: mongoose }, { default: Escalation }, { default: Feedback }, { default: TutorFeedback }, { default: BounceWatch }, wa] = await Promise.all([
    import("mongoose"), import("../models/Escalation.js"), import("../models/Feedback.js"), import("../models/TutorFeedback.js"),
    import("../models/BounceWatch.js"), import("./whatsappService.js"),
  ]);
  const coll = (n) => mongoose.connection.db.collection(n);
  const STATE = { key: "whatsapp_escalations" };
  const odoo = async (model, method, args, kwargs) => wa.callOdooMethod(await wa.getOdooUid(), model, method, args, kwargs);
  const FIELDS = ["mobile_number", "mobile_number_formatted", "state", "failure_reason", "failure_type", "create_date", "wa_template_id"];
  const message = (m) => ({
    id: m.id, number: m.mobile_number_formatted || m.mobile_number || "", state: m.state, reason: m.failure_reason || "", type: m.failure_type || "",
    at: `${String(m.create_date).slice(0, 19).replace(" ", "T")}Z`, templateId: m.wa_template_id ? m.wa_template_id[0] : null,
  });
  return {
    now: () => new Date(),
    state: () => coll("syncstates").findOne(STATE),
    saveState: (set) => coll("syncstates").updateOne(STATE, { $set: { ...set, updatedAt: new Date() } }, { upsert: true }),

    problemMessages: async (since) => (await odoo("whatsapp.message", "search_read",
      [[["message_type", "=", "outbound"], ["state", "in", ["bounced", "error"]], ["create_date", ">=", wa.toOdooDatetime(since)]]],
      { fields: FIELDS, order: "id asc", limit: 1000 })).map(message),
    reachedMessages: async (phones, afterId) => (await odoo("whatsapp.message", "search_read",
      [[["message_type", "=", "outbound"], ["state", "in", REACHED], ["id", ">", afterId], ["mobile_number_formatted", "in", phones.map((p) => `91${p}`)]]],
      { fields: FIELDS, order: "id desc", limit: 2000 })).map(message),
    templateNames: async () => new Map((await odoo("whatsapp.template", "search_read", [[["active", "in", [true, false]]]], { fields: ["name", "template_name"] }))
      .map((t) => [t.id, t.template_name || t.name])),
    allTemplates: () => odoo("whatsapp.template", "search_read", [[["active", "in", [true, false]]]], { fields: ["name", "template_name", "status", "template_type", "active"] }),
    messageGroups: async (from) => (await odoo("whatsapp.message", "formatted_read_group",
      [[["message_type", "=", "outbound"], ...(from ? [["create_date", ">=", wa.toOdooDatetime(from)]] : [])]],
      { groupby: ["wa_template_id", "state"], aggregates: ["__count", "create_date:max"] }))
      .map((g) => ({ templateId: g.wa_template_id ? g.wa_template_id[0] : 0, state: g.state, count: g.__count,
        lastAt: g["create_date:max"] ? `${String(g["create_date:max"]).slice(0, 19).replace(" ", "T")}Z` : null })),

    knownMessageIds: (ids) => Escalation.distinct("messageIds", { messageIds: { $in: ids } }),
    openBounce: (phone, templateId, since) => Escalation.findOne({ kind: "bounce", status: { $in: ["open", "working"] }, phone, templateId, at: { $gte: since } }).sort({ at: -1 }).lean(),
    openBounces: () => Escalation.find({ kind: "bounce", status: { $in: ["open", "working"] } }).lean(),
    openOfKind: (kind) => Escalation.find({ kind, status: { $in: ["open", "working"] } }).lean(),
    byKeys: async (keys) => new Map((await Escalation.find({ key: { $in: keys } }).lean()).map((e) => [e.key, e])),
    find: (id) => Escalation.findById(id).lean(),
    add: async (row) => {
      try {
        await Escalation.create(row);
        return 1;
      } catch (err) {
        if (err.code === 11000) return 0; // already there
        throw err;
      }
    },
    update: (id, change) => Escalation.updateOne({ _id: id }, change),

    openIssues: () => Feedback.find({ status: { $nin: ["resolved", "wont-fix"] } }, { ipAddress: 0, userAgent: 0 }).sort({ createdAt: -1 }).limit(1000).lean(),
    async updateIssue(id, status, note) {
      const f = await Feedback.findById(id);
      if (!f) return;
      // "Won't fix" is closed too: saving a note on it here must not turn it into "resolved"
      if (FROM_FEEDBACK[f.status || "new"] !== FROM_FEEDBACK[status]) f.status = status;
      if (note !== undefined) f.adminNote = note;
      f.statusUpdatedAt = new Date();
      f.statusUpdatedBy = "Panel 2";
      f.statusHistory.push({ status: f.status || "new", note: note ?? "", by: "Panel 2", at: f.statusUpdatedAt });
      await f.save();
    },
    answeredFeedback: (since) => TutorFeedback.find({ submittedAt: { $gte: since } }, { ipAddress: 0, userAgent: 0 }).lean(),

    async whoIs(phone) {
      const number = { $regex: `${phone}$` };
      const any = { $or: [{ whatsapp: number }, { phone: number }] };
      const [tutor, partial, parent] = await Promise.all([
        coll("tutors").findOne(any, { projection: { name: 1 } }), coll("partialtutors").findOne(any, { projection: { name: 1 } }),
        coll("parentenquiries").find(any, { projection: { parentName: 1, requirementId: 1 } }).sort({ createdAt: -1 }).limit(1).next(),
      ]);
      if (tutor || partial) return { name: (tutor || partial).name || "", who: "tutor" };
      return parent ? { name: parent.parentName || "", who: "parent", requirementId: parent.requirementId || "" } : null;
    },
    watches: async (ids) => (ids.length ? BounceWatch.find({ "history.messageId": { $in: ids.map(String) } }, { messageId: 1, sends: 1, state: 1, "history.messageId": 1 }).lean() : []),
    bounceOutcomes: async (from) => (await Escalation.aggregate([
      { $match: { kind: "bounce", "tries.state": "bounced", ...(from ? { at: { $gte: from } } : {}) } },
      { $group: { _id: "$templateId", all: { $sum: 1 }, reached: { $sum: { $cond: [{ $gt: [{ $size: { $setIntersection: [{ $ifNull: ["$tries.state", []] }, REACHED] } }, 0] }, 1, 0] } } } },
    ])).map((g) => ({ templateId: g._id, reached: g.reached, not: g.all - g.reached })),

    // Bounced, and nobody has picked it up: how many, and the newest few
    async undelivered(before) {
      const query = { kind: "bounce", status: "open", at: { $lt: before } };
      const [count, newest] = await Promise.all([
        Escalation.countDocuments(query), Escalation.find(query, { name: 1, phone: 1, who: 1, template: 1, at: 1 }).sort({ at: -1 }).limit(3).lean(),
      ]);
      return { count, newest: newest.map((e) => ({ name: e.name, phone: e.phone, who: e.who, template: e.template, at: e.at })) };
    },
    async counts(range) {
      const keys = Object.keys(FILTERS);
      const n = await Promise.all(keys.map((k) => Escalation.countDocuments({ ...FILTERS[k], ...onDays(range) })));
      return Object.fromEntries(keys.map((k, i) => [k, n[i]]));
    },
    async list({ filter, q, page, range }) {
      const query = { ...(Object.hasOwn(FILTERS, filter) ? FILTERS[filter] : FILTERS.open), ...onDays(range) };
      const words = String(q || "").trim().slice(0, 60);
      if (words) {
        const text = { $regex: words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
        const digits = words.replace(/\D/g, "").slice(-10);
        query.$or = [{ name: text }, { requirementId: text }, { title: text }, ...(digits.length >= 4 ? [{ phone: { $regex: digits } }] : [])];
      }
      const total = await Escalation.countDocuments(query);
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const at = Math.min(Math.max(0, Math.floor(Number(page)) || 0), pages - 1);
      const order = filter === "done" ? { statusAt: -1 } : filter === "bounces" ? { at: -1, _id: -1 } : { urgent: -1, at: -1, _id: -1 };
      return { rows: await Escalation.find(query).sort(order).skip(at * PAGE_SIZE).limit(PAGE_SIZE).lean(), total, page: at, pages };
    },
  };
}

let running = null;
/** One pass now, shared by everybody who asks while it is going. */
export function refreshEscalations() {
  running ||= syncEscalations().finally(() => { running = null; });
  return running;
}

export function startEscalationSync() {
  console.log(`[Escalation] Bounces, issues and feedback are collected for Panel 2 every ${SWEEP_MINUTES} min`);
  const tick = () => refreshEscalations()
    .then((r) => {
      if (r.added || r.solved) console.log(`[Escalation] ${r.added} new, ${r.solved} solved by a later message.`);
      if (r.errors.length) console.warn("[Escalation]", r.errors.join(" · "));
    })
    .catch((err) => console.error("[Escalation] error:", err.message));
  setTimeout(tick, 45 * 1000);
  setInterval(tick, SWEEP_MINUTES * 60 * 1000);
}
