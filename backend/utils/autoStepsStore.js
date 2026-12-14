/**
 * The automatic steps' hands (autoSteps.js decides, this reads and does):
 * MongoDB for what has happened on each enquiry, and Panel 2's own step
 * functions for the sending.
 *
 *   panel2_settings    { _id: "automation", on, since, steps: { top3: false, … } }
 *   panel2_auto_steps  one row per step sent: { _id: "REQ-00123|top3", status, … }
 */
import mongoose from "mongoose";
import ParentEnquiry from "../models/ParentEnquiry.js";
import { LOCAL_SAFE_MODE } from "./localSafeMode.js";
import { runningStages, stageKey } from "./stageLock.js";
import { rankInterested } from "./topThreeScheduler.js";
import { AUTO_BY } from "./autoPipeline.js";
import * as stages from "./pipelineStages.js";
import { AUTO_STEPS } from "./autoSteps.js";

const SETTINGS = "panel2_settings";
const RUNS = "panel2_auto_steps";
const LOOK_BACK_DAYS = 45;

const coll = (name) => {
  const db = mongoose.connection.db;
  if (!db) throw new Error("database not connected");
  return db.collection(name);
};

/* ── The switches ────────────────────────────────────────────────────────── */

export async function readSettings() {
  const s = await coll(SETTINGS).findOne({ _id: "automation" });
  return { on: s?.on === true, since: s?.since || null, steps: s?.steps || {}, updatedAt: s?.updatedAt || null };
}

/**
 * `since` is when it was first switched on. It stays through a pause, so the
 * enquiries it was looking after are picked up again; the two-day limit in
 * autoSteps.js keeps old steps from going out late.
 */
export async function saveSettings({ on, step, enabled } = {}, now = new Date()) {
  const set = { updatedAt: now };
  if (typeof on === "boolean") {
    set.on = on;
    if (on && !(await readSettings()).since) set.since = now;
  }
  if (step !== undefined) {
    if (!AUTO_STEPS.some((s) => s.key === step) || typeof enabled !== "boolean") throw new Error("Unknown step.");
    set[`steps.${step}`] = enabled;
  }
  await coll(SETTINGS).updateOne({ _id: "automation" }, { $set: set }, { upsert: true });
  return readSettings();
}

/* ── What has happened on each enquiry ───────────────────────────────────── */

const str = (v) => (v ? String(v) : "");
const groupBy = (rows, key) => {
  const map = new Map();
  for (const r of rows) map.set(key(r), [...(map.get(key(r)) || []), r]);
  return map;
};
const newest = (rows, at) => (rows || []).reduce((a, b) => (!a || new Date(at(b)) > new Date(at(a)) ? b : a), null);

/** Every enquiry whose tutors were first invited since `since`, oldest first. */
export async function loadActive(since, now = new Date()) {
  const from = new Date(Math.max(new Date(since || now).getTime(), now.getTime() - LOOK_BACK_DAYS * 86400000));
  const started = await coll("broadcastlogs").aggregate([
    { $match: { broadcastType: "requirement", requirementId: { $nin: [null, ""] } } },
    { $group: { _id: "$requirementId", first: { $min: "$time" } } },
    { $match: { first: { $gte: from } } },
    { $sort: { first: 1 } },
  ]).toArray();
  const ids = started.map((s) => s._id);
  if (!ids.length) return [];

  const inIds = { requirementId: { $in: ids } };
  const leads = await ParentEnquiry.find({ ...inIds, isDemoRecord: { $ne: true } }, {
    requirementId: 1, parentName: 1, status: 1, assignedTutor: 1, assignedTutorId: 1, tutorUnassignedAt: 1, demoDate: 1,
  }).lean();
  const leadIds = leads.map((l) => l._id);
  const [logs, shortlists, offers, choices, demos, feedbacks, runs] = await Promise.all([
    coll("broadcastlogs").find({ ...inIds, broadcastType: "requirement" },
      { projection: { requirementId: 1, tutorId: 1, tutorCode: 1, status: 1, responseStatus: 1, respondedAt: 1, time: 1 } }).toArray(),
    coll("tutor_shortlists").find({ ...inIds, "tutors.0": { $exists: true } }).toArray(),
    coll("tutor_top3").find({ ...inIds, sent: true }, { projection: { requirementId: 1, preparedAt: 1 } }).toArray(),
    coll("tutor_assignments").find({ ...inIds, outcome: "parent_chose", choice: { $ne: null }, dryRun: { $ne: true } }).toArray(),
    coll("demo_schedules").find({ leadId: { $in: leadIds } }).toArray(),
    coll("tutor_feedbacks").find({ leadId: { $in: leadIds } }).toArray(),
    coll(RUNS).find(inIds).toArray(),
  ]);
  const by = {
    logs: groupBy(logs, (r) => r.requirementId), shortlists: groupBy(shortlists, (r) => r.requirementId),
    offers: groupBy(offers, (r) => r.requirementId), choices: groupBy(choices, (r) => r.requirementId),
    demos: groupBy(demos, (r) => str(r.leadId)), feedbacks: groupBy(feedbacks, (r) => str(r.leadId)),
    runs: groupBy(runs, (r) => r.requirementId),
  };
  const order = new Map(ids.map((id, i) => [id, i]));

  return leads.sort((a, b) => order.get(a.requirementId) - order.get(b.requirementId)).map((lead) => {
    const id = lead.requirementId;
    const theirLogs = by.logs.get(id) || [];
    const shortlist = newest(by.shortlists.get(id), (s) => s.matchedAt);
    const logOf = (t) => theirLogs.filter((l) => (t.tutorCode && l.tutorCode === t.tutorCode) || (t.tutorId && str(l.tutorId) === str(t.tutorId)));
    const offer = newest(by.offers.get(id), (o) => o.preparedAt);
    const choice = newest(by.choices.get(id), (c) => c.resolvedAt);
    // Only what belongs to the tutor confirmed now: an earlier one's demo says nothing about theirs
    const theirs = (r) => (lead.assignedTutorId ? str(r.tutorId) === str(lead.assignedTutorId) : r.tutorName === lead.assignedTutor);
    return {
      lead,
      invites: theirLogs.map((l) => ({ at: l.time, status: l.status })),
      ranked: rankInterested(shortlist?.tutors || [], theirLogs)
        .map((t) => ({ ...t, saidYesAt: newest(logOf(t).filter((l) => l.respondedAt), (l) => l.respondedAt)?.respondedAt || null })),
      notInvited: (shortlist?.tutors || []).filter((t) => !logOf(t).some((l) => l.status !== "Failed")).length,
      top3: offer ? { sent: true, at: offer.preparedAt } : null,
      choice: choice && {
        at: choice.resolvedAt, text: choice.text || "", certain: choice.certain === true,
        tutorId: str(choice.tutorId), tutorCode: choice.tutorCode || "", name: choice.tutorName || "",
      },
      assignedAt: newest(theirLogs.filter((l) => l.responseStatus === "Assigned" && l.respondedAt), (l) => l.respondedAt)?.respondedAt || null,
      demo: newest((by.demos.get(str(lead._id)) || []).filter(theirs), (r) => r.createdAt),
      feedback: newest((by.feedbacks.get(str(lead._id)) || []).filter(theirs), (r) => r.createdAt),
      runs: Object.fromEntries((by.runs.get(id) || []).map((r) => [r.key, r])),
    };
  });
}

/** The last steps that were sent (or not), for the page. */
export const recentRuns = (limit = 40) => coll(RUNS).find({}).sort({ startedAt: -1 }).limit(limit).toArray();

/* ── Sending ─────────────────────────────────────────────────────────────── */

const no = (reason) => ({ blocked: true, reason });

/** The same functions as Panel 2's buttons, for one step. */
async function run(step, { lead: { requirementId }, choice }) {
  const lead = await ParentEnquiry.findOne({ requirementId });
  if (!lead) return no("The enquiry no longer exists.");
  switch (step) {
    case "inviteMore": return stages.inviteTutors(lead, { limit: stages.INVITE_SIZE, adminName: AUTO_BY });
    case "top3": return stages.sendTopThree(lead, { source: "automatic" });
    case "selected": return stages.notifySelectedTutor(lead, choice.tutorId || choice.tutorCode);
    case "fullverify":
    case "agreement": {
      const { sendVerificationLinks } = await import("./verificationLinks.js");
      if (step === "fullverify") return sendVerificationLinks(lead, { group: "top3", kind: "profile", dryRun: false });
      if (!lead.assignedTutorId) return no("The confirmed tutor is only a name on this enquiry, so the agreement could not be sent.");
      return sendVerificationLinks(lead, { tutorId: String(lead.assignedTutorId), kind: "agreement", once: true, dryRun: false });
    }
    case "demo":
    case "demoAgain": {
      const { sendDemoCalendar } = await import("./demoSchedule.js");
      return sendDemoCalendar(lead, { dryRun: false, resend: step === "demoAgain" });
    }
    case "feedback": {
      const { sendFeedbackLink } = await import("./tutorFeedback.js");
      return sendFeedbackLink(lead, { dryRun: false });
    }
    default: return no(`Unknown step "${step}".`);
  }
}

/** The button each step stands for, so both use the same lock. */
const BUTTON = { inviteMore: "invite", fullverify: "verify", agreement: "verify", demoAgain: "demo" };

export function storeDeps() {
  return {
    settings: readSettings,
    sendingEnabled: () => stages.panelSendingEnabled() && !LOCAL_SAFE_MODE,
    loadActive,
    /** Partial tutors about to be offered who have not been sent full verification. */
    unverified: async ({ lead, ranked }) =>
      (await stages.fullVerificationOf(ranked.slice(0, 3), lead.requirementId)).filter((v) => v.waiting),
    /** Takes the step's lock, or null when a button is sending it. Answers how to let go. */
    lock(requirementId, step, state) {
      const who = step === "fullverify" ? "top3" : step === "agreement" ? str(state.lead.assignedTutorId) : "";
      const key = stageKey(requirementId, BUTTON[step] || step, who);
      if (runningStages.has(key)) return null;
      runningStages.add(key);
      return () => runningStages.delete(key);
    },
    /** True for the one caller allowed to send this step now. */
    async claim(requirementId, { step, key }, now) {
      const _id = `${requirementId}|${key}`;
      try {
        await coll(RUNS).insertOne({ _id, requirementId, step, key, status: "running", attempts: 1, reason: "", startedAt: now });
        return true;
      } catch (err) {
        if (err?.code !== 11000) throw err;
        const r = await coll(RUNS).updateOne({ _id, status: "failed" }, { $set: { status: "running", startedAt: now }, $inc: { attempts: 1 } });
        return r.modifiedCount === 1;
      }
    },
    finish: (requirementId, key, { status, reason = "", detail = "" }) =>
      coll(RUNS).updateOne({ _id: `${requirementId}|${key}` }, { $set: { status, reason, detail, finishedAt: new Date() } }),
    run,
  };
}
