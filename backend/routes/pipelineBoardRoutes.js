/**
 * Panel 2 — the tutor pipeline, read side.
 *
 * Shows, for each parent enquiry: who was shortlisted, who was invited, who
 * answered Interested, which three went to the parent, and who the parent
 * chose. It polls, so a tutor replying an hour from now appears on its own.
 * The buttons that act on an enquiry are in panelActionRoutes.js.
 *
 * Deliberately self-contained:
 *   - mounted at /panel2, nothing under /api is touched
 *   - every query is a read; the one exception is the MongoDB health check's
 *     write test, which writes one record to its own collection
 *     (panel2_health_checks), reads it back and removes it
 *   - the Odoo health check only reads from Odoo too (odooHealth.js refuses
 *     any call that is not a read)
 *   - its own login, so it does not depend on the admin JWT
 *
 * Credentials come from PANEL2_USER / PANEL2_PASSWORD when set, otherwise the
 * defaults below. Set them in the environment to change the login.
 */

import express from "express";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { WAIT_HOURS, rankInterested } from "../utils/topThreeScheduler.js";
import { getOdooUid, callOdooMethod } from "../utils/whatsappService.js";
import { panelSendingEnabled } from "../utils/pipelineStages.js";
import { LOCAL_SAFE_MODE } from "../utils/localSafeMode.js";
import { buildDataHealth, MAX_HOURS } from "../utils/dataHealth.js";
import { buildMongoHealth } from "../utils/mongoHealth.js";
import { buildOdooHealth } from "../utils/odooHealth.js";
import { buildMetaHealth } from "../utils/metaHealth.js";
import { readChat, phoneKey } from "../utils/odooChat.js";
import { AUTO_BY, AUTO_SHORTLIST_SOURCE } from "../utils/autoPipeline.js";
import { readSettings } from "../utils/autoStepsStore.js";
import { whatsappNumberOf } from "../utils/tutorNumbers.js";
import { fullVerificationStatus, RECENT_HOURS } from "../utils/verificationLinks.js";

// What WhatsApp actually did with each message, read from Odoo. Our own logs
// only record that a message was handed to Odoo; Meta can still refuse it,
// and the board must not call that "sent". Cached briefly because the page
// polls.
const DELIVERY_TTL_MS = 60 * 1000;
const deliveryCache = new Map();
const optionsCache = new Map();

// Everything the board reads off a broadcast log. Left out: `message`, which
// holds the whole WhatsApp body and is never rendered — on a normal window it
// is more than a third of what this endpoint would otherwise pull out of Mongo.
const BROADCAST_FIELDS = {
  requirementId: 1, tutorId: 1, tutorName: 1, tutorCode: 1, tutorPhone: 1,
  status: 1, responseStatus: 1, respondedAt: 1, time: 1, createdAt: 1,
  failureReason: 1, whatsappMessageId: 1, distanceKm: 1, distanceSource: 1, broadcastType: 1,
  tutorSource: 1,
};

// How long the board waits for Odoo before it goes out without the delivery
// states it has not got yet (they are marked "Checking…" and the page asks
// again a few seconds later, by when the lookups below have filled the caches).
const ODOO_WAIT_MS = Number(process.env.PANEL2_ODOO_WAIT_MS || 2500);
// Options lookups are one Odoo call per parent; this many run at a time.
const OPTIONS_LOOKUPS_AT_ONCE = 6;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref?.());

// Odoo's login answer (the uid) does not change, so it is asked for once and
// reused for a while, instead of logging in again before every lookup.
const UID_TTL_MS = 10 * 60 * 1000;
let uidHeld = null; // { at, promise }
function odooUid() {
  if (uidHeld && Date.now() - uidHeld.at < UID_TTL_MS) return uidHeld.promise;
  const promise = getOdooUid();
  uidHeld = { at: Date.now(), promise };
  promise.catch(() => { if (uidHeld?.promise === promise) uidHeld = null; });
  return promise;
}

// Lookups already on their way to Odoo, so a load that comes in while one is
// still running waits for it rather than asking Odoo the same thing again.
const deliveryInflight = new Map(); // Odoo message id -> promise
const optionsInflight = new Map();  // optionsKey -> promise

/**
 * Fills deliveryCache for these Odoo message ids (the ones not fresh in it).
 * Never throws: sets status.failed when Odoo could not be asked, so the page
 * can say delivery is unknown rather than let every row look as if it went through.
 */
async function readDeliveryStates(ids, status) {
  const now = Date.now();
  const waits = new Set();
  const stale = [];
  for (const id of ids) {
    const hit = deliveryCache.get(id);
    if (hit && now - hit.at <= DELIVERY_TTL_MS) continue;
    if (deliveryInflight.has(id)) waits.add(deliveryInflight.get(id));
    else stale.push(id);
  }
  if (stale.length) {
    const job = (async () => {
      const uid = await odooUid();
      // search_read rather than read: read fails the whole batch if a single
      // message has since been deleted in Odoo.
      const rows = await callOdooMethod(uid, "whatsapp.message", "search_read",
        [[["id", "in", stale]]], { fields: ["state", "failure_reason"] });
      const at = Date.now();
      for (const r of rows) deliveryCache.set(r.id, { state: r.state || "", reason: r.failure_reason || "", at });
    })()
      .catch((err) => { console.error("Panel 2 delivery lookup failed:", err.message); throw err; })
      .finally(() => { for (const id of stale) deliveryInflight.delete(id); });
    for (const id of stale) deliveryInflight.set(id, job);
    waits.add(job);
  }
  const settled = await Promise.allSettled(waits);
  if (settled.some((s) => s.status === "rejected")) status.failed = true;
}

// The top-three record may not hold the Odoo message id, so the options
// message sent to that parent at about the time it was prepared is looked up.
const optionsKey = (phone, preparedAt) => {
  const last10 = String(phone || "").replace(/\D/g, "").slice(-10);
  if (last10.length !== 10 || !preparedAt) return null;
  return `${last10}|${new Date(preparedAt).getTime()}`;
};

/** Fills optionsCache[key] with { value: { state, reason } | null }. Never throws; see readDeliveryStates. */
async function findOptionsDelivery(key, status) {
  const held = optionsCache.get(key);
  if (held && Date.now() - held.at < DELIVERY_TTL_MS) return;
  if (!optionsInflight.has(key)) {
    const [last10, preparedMs] = key.split("|");
    const job = (async () => {
      const from = new Date(Number(preparedMs) - 5 * 60000).toISOString().slice(0, 19).replace("T", " ");
      const uid = await odooUid();
      const rows = await callOdooMethod(uid, "whatsapp.message", "search_read",
        [[["mobile_number", "like", last10], ["message_type", "!=", "inbound"], ["create_date", ">=", from]]],
        { fields: ["state", "failure_reason", "wa_template_id"], order: "id asc", limit: 10 });
      const hit = rows.find((r) => String(r.wa_template_id?.[1] || "").startsWith("Tutor Options"));
      optionsCache.set(key, { value: hit ? { state: hit.state || "", reason: hit.failure_reason || "" } : null, at: Date.now() });
    })()
      .catch((err) => { console.error("Panel 2 options lookup failed:", err.message); throw err; })
      .finally(() => optionsInflight.delete(key));
    optionsInflight.set(key, job);
  }
  try {
    await optionsInflight.get(key);
  } catch {
    status.failed = true;
  }
}

/** Runs fn over items, at most `limit` at a time. */
async function eachLimited(items, limit, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await fn(items[next++]);
  }));
}

const router = express.Router();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE = path.join(HERE, "..", "views", "panel2.html");

const PANEL_USER = process.env.PANEL2_USER || "admin2";
const PANEL_PASSWORD = process.env.PANEL2_PASSWORD || "saraswati2026";
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

// Tokens are signed rather than stored, so a restart does not log anyone out.
const SIGNING_KEY = process.env.PANEL2_SECRET || PANEL_PASSWORD + "|panel2";

function makeToken(user) {
  const expires = Date.now() + TOKEN_TTL_MS;
  const body = `${user}.${expires}`;
  const sig = crypto.createHmac("sha256", SIGNING_KEY).update(body).digest("hex");
  return Buffer.from(`${body}.${sig}`).toString("base64");
}

function validToken(token) {
  try {
    const [user, expires, sig] = Buffer.from(String(token), "base64")
      .toString("utf8")
      .split(".");
    if (!user || !expires || !sig) return false;
    if (Number(expires) < Date.now()) return false;
    const expected = crypto
      .createHmac("sha256", SIGNING_KEY)
      .update(`${user}.${expires}`)
      .digest("hex");
    // Length check first: timingSafeEqual throws on a mismatch.
    return sig.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function requireLogin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!validToken(token)) return res.status(401).json({ message: "Please sign in." });
  next();
}

// The page itself. It asks for the login before it fetches anything.
router.get("/", (req, res) => res.sendFile(PAGE));

// The login photo and logo. The frontend's copies live on another host, so the page carries its own.
router.use("/assets", express.static(path.join(HERE, "..", "views", "panel2-assets"), { maxAge: "7d" }));

router.post("/api/login", (req, res) => {
  const { user, password } = req.body || {};
  if (user !== PANEL_USER || password !== PANEL_PASSWORD) {
    return res.status(401).json({ message: "Wrong id or password." });
  }
  res.json({ token: makeToken(user), user });
});

/**
 * The period the page asked for, as { from, to } (either may be null).
 *   "hours:N"            the last N hours
 *   "range:<from>~<to>"  a chosen date and time range (ISO timestamps; either side may be empty)
 *   "all"                no window
 *   missing / "today20"  from 8pm today, which is where the live run began
 */
function periodWindow(since = "today20") {
  since = String(since);
  if (since === "all") return { from: null, to: null };
  if (since.startsWith("hours:")) {
    const hours = Number(since.slice(6));
    if (!(hours > 0)) return { error: "hours must be a positive number" };
    return { from: new Date(Date.now() - hours * 60 * 60 * 1000), to: null };
  }
  if (since.startsWith("range:")) {
    const [a, b] = since.slice(6).split("~");
    const from = a ? new Date(a) : null;
    const to = b ? new Date(b) : null;
    if ((from && isNaN(from)) || (to && isNaN(to))) return { error: "The date range is not valid." };
    if (from && to && from > to) return { error: "The start of the range is after its end." };
    return { from, to };
  }
  const from = new Date();
  from.setHours(20, 0, 0, 0);
  if (from > new Date()) from.setDate(from.getDate() - 1); // before 8pm: use last night
  return { from, to: null };
}

// Default view: real enquiries only. The test records exist to rehearse
// the flow and would otherwise crowd out what is actually happening.
function scopeMatch(scope = "real") {
  return scope === "test" ? { isDemoRecord: true }
    : scope === "all" ? {}
    : { isDemoRecord: { $ne: true } };
}

// Bars on the "Enquiries received" chart are counted in India time.
const IST_OFFSET_MS = 330 * 60 * 1000;
const pad2 = (n) => String(n).padStart(2, "0");

/** The key Mongo's $dateToString gives a moment, worked out here too, so empty bars can be filled in. */
function bucketKey(ms, unit) {
  const d = new Date(ms + IST_OFFSET_MS);
  const day = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
  if (unit === "month") return day;
  if (unit === "day") return `${day}-${pad2(d.getUTCDate())}`;
  return `${day}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}`;
}

/** Start of the India-time hour / day / month that holds `ms`, and the start of the next one. */
function bucketStart(ms, unit) {
  const d = new Date(ms + IST_OFFSET_MS);
  if (unit === "hour") d.setUTCMinutes(0, 0, 0);
  else d.setUTCHours(0, 0, 0, 0);
  if (unit === "month") d.setUTCDate(1);
  return d.getTime() - IST_OFFSET_MS;
}
function nextBucket(ms, unit) {
  const d = new Date(ms + IST_OFFSET_MS);
  if (unit === "hour") d.setUTCHours(d.getUTCHours() + 1);
  else if (unit === "day") d.setUTCDate(d.getUTCDate() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return d.getTime() - IST_OFFSET_MS;
}

/**
 * The "Enquiries received" chart: how many enquiries arrived in each hour, day
 * or month of the chosen period. Counted in the database, so unlike the board
 * it is not limited to the newest 100.
 */
router.get("/api/enquiry-chart", requireLogin, async (req, res) => {
  try {
    const db = mongoose.connection.db;
    if (!db) return res.status(503).json({ message: "Database not connected yet." });

    const win = periodWindow(req.query.since);
    if (win.error) return res.status(400).json({ message: win.error });
    const match = scopeMatch(req.query.scope);
    const enquiries = db.collection("parentenquiries");

    const to = win.to || new Date();
    let from = win.from;
    if (!from) {
      // No start: begin at the oldest enquiry in scope.
      const first = await enquiries.find({ ...match, createdAt: { $type: "date", $lte: to } }, { projection: { createdAt: 1 } })
        .sort({ createdAt: 1 }).limit(1).next();
      from = first?.createdAt || new Date(to.getTime() - 13 * 24 * 60 * 60 * 1000);
    }
    match.createdAt = { $gte: from, $lte: to };

    // Hourly bars up to two days, daily up to two months, monthly beyond that.
    const span = to - from;
    const unit = span <= 48 * 60 * 60 * 1000 ? "hour" : span <= 62 * 24 * 60 * 60 * 1000 ? "day" : "month";
    const format = { hour: "%Y-%m-%dT%H", day: "%Y-%m-%d", month: "%Y-%m" }[unit];

    const rows = await enquiries.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format, date: "$createdAt", timezone: "+05:30" } }, n: { $sum: 1 } } },
    ]).toArray();
    const counts = new Map(rows.map((r) => [r._id, r.n]));

    const buckets = [];
    for (let t = bucketStart(from.getTime(), unit); t <= to.getTime() && buckets.length < 400; t = nextBucket(t, unit)) {
      const key = bucketKey(t, unit);
      buckets.push({ start: new Date(t).toISOString(), count: counts.get(key) || 0 });
    }

    res.json({
      unit,
      from: from.toISOString(),
      to: to.toISOString(),
      total: rows.reduce((n, r) => n + r.n, 0),
      buckets,
    });
  } catch (error) {
    console.error("Panel 2 enquiry chart error:", error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * One enquiry's whole journey, assembled from the collections the live
 * workflows already write to. Nothing here is computed or guessed.
 */
router.get("/api/board", requireLogin, async (req, res) => {
  try {
    const db = mongoose.connection.db;
    if (!db) return res.status(503).json({ message: "Database not connected yet." });

    const limit = Math.min(Number(req.query.limit) || 25, 100);

    const match = scopeMatch(req.query.scope);

    const win = periodWindow(req.query.since);
    if (win.error) return res.status(400).json({ message: win.error });
    if (win.from || win.to) {
      match.createdAt = {};
      if (win.from) match.createdAt.$gte = win.from;
      if (win.to) match.createdAt.$lte = win.to;
    }

    const leads = await db
      .collection("parentenquiries")
      .find(match, {
        projection: {
          requirementId: 1, parentName: 1, phone: 1, whatsapp: 1, area: 1, city: 1,
          status: 1, createdAt: 1, assignedTutor: 1, assignedTutorId: 1, tutorUnassignedAt: 1,
          latitude: 1, longitude: 1, pincode: 1,
          wards: 1, isDemoRecord: 1, odooLeadId: 1,
        },
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    const ids = leads.map((l) => l.requirementId).filter(Boolean);

    const [logs, shortlists, top3s, assignments, reconfirmations, verificationSends, feedbacks, demoSchedules, recentProfileSends] = await Promise.all([
      db.collection("broadcastlogs")
        .find({ requirementId: { $in: ids } }, { projection: BROADCAST_FIELDS }).toArray(),

      // Only the newest shortlist per requirement is ever read (see `last`
      // below), but the matching workflow wrote a fresh row every half hour
      // for weeks: 320,000 of them, all for these same few requirements.
      // Reading them all took half a minute and was the whole of this page's
      // load time. The newest per requirement is picked in the database
      // instead, which the requirementId + matchedAt index already serves.
      db.collection("tutor_shortlists").aggregate([
        // A run that found nobody must not hide the real list it came after.
        { $match: { requirementId: { $in: ids }, "tutors.0": { $exists: true } } },
        { $sort: { requirementId: 1, matchedAt: 1 } },
        { $group: { _id: "$requirementId", doc: { $last: "$$ROOT" } } },
      ], { allowDiskUse: true }).toArray().then((rows) => rows.map((r) => r.doc)),

      // These two stay whole: the board counts the failed top-three attempts,
      // so it needs every row, and there are only a handful of each.
      db.collection("tutor_top3").find({ requirementId: { $in: ids } }).sort({ preparedAt: 1 }).toArray(),
      db.collection("tutor_assignments").find({ requirementId: { $in: ids } }).sort({ resolvedAt: 1 }).toArray(),
      db.collection("parent_reconfirmations").find({ requirementId: { $in: ids } }).sort({ sentAt: 1 }).toArray(),
      // Login links and agreement links from the "Verification & agreement" step
      db.collection("tutor_verification_sends").find({ requirementId: { $in: ids } }).sort({ createdAt: 1 }).toArray(),
      // Step 8: the parent's feedback on each tutor sent for a demo
      db.collection("tutor_feedbacks").find({ requirementId: { $in: ids } }, {
        projection: { token: 0, ipAddress: 0, userAgent: 0, parentPhone: 0 },
      }).sort({ createdAt: 1 }).toArray(),
      // Step 7: the demo day and time the parent picked from the WhatsApp link
      db.collection("demo_schedules").find({ requirementId: { $in: ids } }, {
        projection: { token: 0, parentPhone: 0, tutorPhone: 0 },
      }).sort({ createdAt: 1 }).toArray(),
      // Step 4: a full-verification message sent for any enquiry this recently
      // is not sent again, so it counts for these enquiries too
      db.collection("tutor_verification_sends").find(
        { kind: "profile", status: "Sent", createdAt: { $gte: new Date(Date.now() - RECENT_HOURS * 3600 * 1000) } },
        { projection: { personId: 1, tutorCode: 1, requirementId: 1, kind: 1, status: 1, createdAt: 1 } },
      ).toArray(),
    ]);

    // Delivery states come from Odoo, which can be slow. Every lookup starts now,
    // together, while the tutor records are read below; the board then waits for
    // them at most ODOO_WAIT_MS.
    // The latest top-three message that went out, per enquiry (rows are oldest first).
    const top3Out = new Map();
    for (const t of top3s) if (t.sent) top3Out.set(t.requirementId, t);
    const messageIds = [...new Set([
      ...logs.map((l) => Number(l.whatsappMessageId)),
      ...reconfirmations.map((r) => Number(r.messageId)),
      ...verificationSends.map((v) => Number(v.whatsappMessageId)),
      ...[...top3Out.values()].map((t) => Number(t.messageId)),
      // Step 7: the demo time message (a calendar sent from Meta has an Odoo record too, see demoFlow.recordInOdoo)
      ...demoSchedules.flatMap((d) => (d.sends || []).map((x) => Number(x.whatsappMessageId))),
    ].filter(Boolean))];
    const optionKeys = [...new Set(leads.map((lead) => {
      const t3 = top3Out.get(lead.requirementId);
      return t3 && !t3.messageId ? optionsKey(t3.parentPhone || whatsappNumberOf(lead), t3.preparedAt) : null;
    }).filter(Boolean))];
    const odooStatus = { failed: false };
    const odooWork = Promise.all([
      readDeliveryStates(messageIds, odooStatus),
      // Once Odoo has failed, the remaining lookups would only fail too
      eachLimited(optionKeys, OPTIONS_LOOKUPS_AT_ONCE, (key) => (odooStatus.failed ? null : findOptionsDelivery(key, odooStatus))),
    ]);

    // Broadcast logs record who was messaged, not what they are like, so the
    // tutors' own records supply experience and occupation for the table.
    const codes = [...new Set([
      ...logs.map((l) => l.tutorCode),
      ...top3s.flatMap((t) => (t.tutors || []).map((x) => x.tutorCode)),
      ...verificationSends.map((v) => v.tutorCode),
    ].filter(Boolean))];
    const personIds = [...new Set([...logs.map((l) => l.tutorId), ...verificationSends.map((v) => v.personId)]
      .filter((id) => id && mongoose.isValidObjectId(id)).map(String))].map((id) => new mongoose.Types.ObjectId(id));
    const byCodeOrId = { $or: [{ tutorCode: { $in: codes } }, { _id: { $in: personIds } }] };
    const [tutorDocs, partialDocs] = codes.length || personIds.length
      ? await Promise.all([
          db.collection("tutors").find(byCodeOrId,
            { projection: { tutorCode: 1, experience: 1, occupation: 1, area: 1, city: 1, status: 1, odooAgreement: 1 } }).toArray(),
          db.collection("partialtutors").find(byCodeOrId,
            { projection: { tutorCode: 1, registeredTutorId: 1, odooAgreement: 1 } }).toArray(),
        ])
      : [[], []];
    const tutorByCode = new Map(tutorDocs.filter((t) => t.tutorCode).map((t) => [t.tutorCode, t]));
    const tutorById = new Map(tutorDocs.map((t) => [String(t._id), t]));
    const partialByCode = new Map(partialDocs.filter((p) => p.tutorCode).map((p) => [p.tutorCode, p]));
    const partialById = new Map(partialDocs.map((p) => [String(p._id), p]));

    // Past ODOO_WAIT_MS the board goes out with the delivery states already known;
    // the lookups carry on and fill the caches for the page's next load.
    const odooDone = await Promise.race([odooWork.then(() => true), wait(ODOO_WAIT_MS).then(() => false)]);
    const delivery = new Map(messageIds.map((id) => [id, deliveryCache.get(id) || null]));

    // Has this tutor done full verification, and signed the agreement in Odoo
    // Sign? From the copies the agreement sync keeps (utils/agreementSync.js).
    // A partial tutor who completed the registration counts as their tutor record.
    const checksFor = (id, code) => {
      const p = partialById.get(String(id || "")) || (code ? partialByCode.get(code) : null);
      const t = tutorById.get(String(id || "")) || (p?.registeredTutorId ? tutorById.get(String(p.registeredTutorId)) : null)
        || (code ? tutorByCode.get(code) : null);
      const holder = t || p;
      if (!holder) return { verified: null, agreement: "", agreementAt: null };
      const a = holder.odooAgreement || {};
      return {
        verified: !!t,
        agreement: a.status || "none",
        agreementAt: a.status === "signed" ? a.signedAt || null : a.sentAt || null,
        personId: String(holder._id),
      };
    };

    const byReq = (rows) => {
      const m = new Map();
      for (const r of rows) {
        if (!m.has(r.requirementId)) m.set(r.requirementId, []);
        m.get(r.requirementId).push(r);
      }
      return m;
    };
    const logsBy = byReq(logs);
    const shortBy = byReq(shortlists);
    const topBy = byReq(top3s);
    const assignBy = byReq(assignments);
    const reconfirmBy = byReq(reconfirmations);
    const verifyBy = byReq(verificationSends);
    const feedbackBy = byReq(feedbacks);
    const demoBy = byReq(demoSchedules);
    // The newest demo time link per enquiry (one per confirmed tutor; a new tutor gets a new one)
    const demoFor = (requirementId) => {
      const d = (demoBy.get(requirementId) || []).at(-1);
      if (!d) return null;
      const last = (d.sends || []).at(-1) || null;
      const lastSent = (d.sends || []).filter((x) => x.status === "Sent").at(-1);
      const reached = lastSent ? delivery.get(Number(lastSent.whatsappMessageId)) : null;
      return {
        tutorName: d.tutorName || "", status: d.status || "", openedAt: d.openedAt || null,
        delivery: reached?.state || "", deliveryError: reached?.reason || "",
        sentAt: d.lastSentAt || null, lastStatus: last?.status || "", lastFailure: last?.failureReason || "",
        // "flow": the calendar inside WhatsApp, sent from Meta; "link": the web page, sent from Odoo
        channel: last?.channel || "link",
        pick: d.pick ? { date: d.pick.date, dateLabel: d.pick.dateLabel, slotLabel: d.pick.slotLabel, at: d.pick.at || null } : null,
        picks: (d.picks || []).length,
        tutorAsk: d.tutorAsk ? { at: d.tutorAsk.at, status: d.tutorAsk.status, failureReason: d.tutorAsk.failureReason || "" } : null,
        tutorReply: d.tutorReply || "", tutorRepliedAt: d.tutorRepliedAt || null,
        parentNotice: d.parentNotice ? { at: d.parentNotice.at, status: d.parentNotice.status, failureReason: d.parentNotice.failureReason || "" } : null,
      };
    };
    const feedbackFor = (requirementId) => (feedbackBy.get(requirementId) || []).map((f) => {
      const last = (f.sends || []).at(-1) || null;
      return {
        id: String(f._id), enteredBy: f.enteredBy || "",
        tutorName: f.tutorName || "", tutorCode: f.tutorCode || "",
        sentAt: f.lastSentAt || null, lastStatus: last?.status || "", lastFailure: last?.failureReason || "",
        openedAt: f.openedAt || null, submittedAt: f.submittedAt || null,
        demoHappened: f.demoHappened || "", overall: f.overall ?? null, ratings: f.ratings || {},
        liked: f.liked || [], improve: f.improve || [], decision: f.decision || "", comment: f.comment || "",
      };
    });

    // One line per tutor: what each was sent, newest attempt of each kind
    const verificationFor = (requirementId) => {
      const people = new Map();
      for (const v of verifyBy.get(requirementId) || []) {
        const key = String(v.personId);
        const row = people.get(key) || {
          ...checksFor(v.personId, v.tutorCode), personId: key,
          name: v.tutorName || "", code: v.tutorCode || "", source: v.tutorSource || "tutor", profile: null, agreementSend: null,
        };
        row[v.kind === "agreement" ? "agreementSend" : "profile"] = {
          status: v.status, at: v.createdAt, group: v.group || "", failureReason: v.failureReason || "",
          delivery: delivery.get(Number(v.whatsappMessageId))?.state || "",
          deliveryError: delivery.get(Number(v.whatsappMessageId))?.reason || "",
        };
        people.set(key, row);
      }
      return [...people.values()];
    };
    // Step 4, for the partial tutors among those offered (or about to be)
    const fullVerificationFor = (requirementId, offered) => {
      const rows = fullVerificationStatus(offered, {
        requirementId,
        sends: [...(verifyBy.get(requirementId) || []), ...recentProfileSends],
        lookup: (t) => partialById.get(String(t.tutorId || "")) || (t.tutorCode ? partialByCode.get(t.tutorCode) : null) || null,
      });
      return {
        tutors: rows.map(({ name, tutorCode, found, registered, sentAt, waiting }) => ({ name, code: tutorCode, found, registered, sentAt, waiting })),
        waiting: rows.filter((r) => r.waiting).map((r) => r.name),
      };
    };
    const last = (arr) => (arr && arr.length ? arr[arr.length - 1] : null);
    // A failed attempt is recorded too, so prefer the attempt that went out.
    const sentTop3 = (id) => [...(topBy.get(id) || [])].reverse().find((r) => r.sent) || last(topBy.get(id));

    const top3Delivery = new Map();
    for (const lead of leads) {
      const t3 = sentTop3(lead.requirementId);
      if (t3?.sent) {
        top3Delivery.set(lead.requirementId, t3.messageId
          ? delivery.get(Number(t3.messageId)) || null
          : optionsCache.get(optionsKey(t3.parentPhone || whatsappNumberOf(lead), t3.preparedAt))?.value || null);
      }
    }

    const board = leads.map((lead) => {
      const ward = lead.wards?.[0] || {};
      const myLogs = (logsBy.get(lead.requirementId) || [])
        .filter((l) => l.broadcastType !== "onboarding");
      const shortlist = last(shortBy.get(lead.requirementId));
      const top3 = sentTop3(lead.requirementId);
      const assignment = last(assignBy.get(lead.requirementId));
      const reconfirmRows = reconfirmBy.get(lead.requirementId) || [];
      const reconfirm = [...reconfirmRows].reverse().find((r) => r.sent) || last(reconfirmRows);

      // A tutor invited more than once has a log row per attempt. Keep only
      // the most recent, so the board counts tutors rather than attempts.
      const latestPerTutor = new Map();
      for (const l of myLogs) {
        const key = l.tutorCode || l.tutorId?.toString() || `${l.tutorName}|${l.tutorPhone}`;
        const when = new Date(l.respondedAt || l.time || l.createdAt || 0).getTime();
        const held = latestPerTutor.get(key);
        if (!held || when >= held.when) latestPerTutor.set(key, { when, log: l });
      }

      const invited = [...latestPerTutor.values()].map(({ log: l }) => {
        const t = tutorByCode.get(l.tutorCode) || {};
        return {
          ...checksFor(l.tutorId, l.tutorCode),
          name: l.tutorName || "",
          code: l.tutorCode || "",
          // "partial" when this person came off the partial tutor form; they
          // are invited like anyone else.
          source: l.tutorSource || "tutor",
          phone: l.tutorPhone || "",
          experience: t.experience || "",
          occupation: t.occupation || "",
          area: [t.area, t.city].filter(Boolean).join(", "),
          distanceKm: l.distanceKm ?? null,
          distanceSource: l.distanceSource || "",
          sendStatus: l.status || "",
          reply: l.responseStatus || "No Response",
          repliedAt: l.respondedAt || null,
          sentAt: l.time || l.createdAt || null,
          // Sent by the automatic run after the parent said "Yes,Correct"
          auto: l.adminName === AUTO_BY,
          failureReason: l.failureReason || "",
          delivery: delivery.get(Number(l.whatsappMessageId))?.state || "",
          deliveryError: delivery.get(Number(l.whatsappMessageId))?.reason || "",
        };
      }).sort((a, b) => {
        // Interested first, so the useful ones are at the top.
        const rank = (r) => (r === "Interested" ? 0 : r === "Assigned" ? 1 : r === "Not Interested" ? 3 : 2);
        return rank(a.reply) - rank(b.reply) || a.name.localeCompare(b.name);
      });

      const interested = invited.filter((t) => t.reply === "Interested" || t.reply === "Assigned");

      // Timings, so the board can say what is happening rather than leave
      // the reader to infer it from counts alone.
      const inviteTimes = invited.map((t) => t.sentAt).filter(Boolean).map((d) => new Date(d));
      const firstInviteAt = inviteTimes.length ? new Date(Math.min(...inviteTimes)) : null;
      const windowClosesAt = firstInviteAt
        ? new Date(firstInviteAt.getTime() + WAIT_HOURS * 3600000) : null;
      const minutesLeft = windowClosesAt
        ? Math.round((windowClosesAt - Date.now()) / 60000) : null;

      // The shortlist and the invitations can come from different runs, so
      // say so rather than letting the two counts look contradictory.
      const shortlistAfterInvites = shortlist?.matchedAt && firstInviteAt
        && new Date(shortlist.matchedAt) > firstInviteAt;

      // Refused by WhatsApp, or failed before it ever reached Odoo.
      const notDelivered = (t) => t.delivery === "error" || t.delivery === "bounced"
        || (!t.delivery && t.sendStatus === "Failed");

      // The top three are ranked off the newest shortlist, so a tutor who said
      // yes but is not on it cannot be offered. Worked out here so the page
      // never offers a button that is bound to be refused.
      const ranked = rankInterested(shortlist?.tutors || [],
        myLogs.filter((l) => l.broadcastType === "requirement"));
      const canSendTop3 = ranked.length > 0;
      // Who step 4 is about: the tutors the parent was sent, or else the best
      // three who said yes (the ones step 5 would send)
      const fullVerification = fullVerificationFor(lead.requirementId,
        top3?.sent ? top3.tutors || [] : ranked.slice(0, 3));

      // Nothing moves on its own: each stage names what staff can press next.
      const stage =
        lead.assignedTutor ? "chosen"
        : top3?.sent ? "top3_sent"
        : !invited.length ? (shortlist ? "shortlisted" : "new")
        : invited.every(notDelivered) ? "undelivered"
        : minutesLeft > 0 ? "waiting"
        : interested.length ? (canSendTop3 ? "due" : "manual")
        : "no_replies";

      return {
        requirementId: lead.requirementId || "",
        stage,
        canSendTop3,
        hasOdooLead: !!lead.odooLeadId,
        assignedTutor: lead.assignedTutor || "",
        reconfirm: reconfirm
          ? {
              at: reconfirm.sentAt || null,
              sent: reconfirm.sent === true,
              failureReason: reconfirm.failureReason || "",
              automatic: String(reconfirm.source || "").startsWith("automatic"),
              // "Yes,Correct" / "Change some details", from the Odoo inbound sync
              reply: reconfirm.reply || "",
              repliedAt: reconfirm.repliedAt || null,
              // The parent's automatic reply template (reconfirmReply.js):
              // demoBooked after "Yes,Correct", changeDetails after "Change some details"
              autoReplies: Object.fromEntries(Object.entries(reconfirm.autoReplies || {}).map(([k, v]) => [k, {
                status: v?.status || "",
                label: v?.label || "",
                templateName: v?.templateName || "",
                at: v?.at || v?.startedAt || null,
                reason: v?.reason || "",
              }])),
              // Automatic shortlist + top-10 invite after "Yes,Correct" (autoPipeline.js)
              autoRun: reconfirm.autoRun
                ? {
                    status: reconfirm.autoRun.status || "",
                    at: reconfirm.autoRun.finishedAt || reconfirm.autoRun.startedAt || null,
                    shortlisted: reconfirm.autoRun.shortlisted || 0,
                    shortlistReused: !!reconfirm.autoRun.shortlistReused,
                    invited: reconfirm.autoRun.invited || 0,
                    inviteFailed: reconfirm.autoRun.inviteFailed || 0,
                    reason: reconfirm.autoRun.reason || "",
                  }
                : null,
              // Tapped "Change some details" after "Yes,Correct" (the Yes stays)
              changeAskedAt: reconfirm.changeAskedAt || null,
              // What the parent wrote after "Change some details", oldest first
              changeRequests: (reconfirm.changeRequests || [])
                .map((c) => ({ text: c.text || "", at: c.at || null }))
                .sort((a, b) => new Date(a.at || 0) - new Date(b.at || 0)),
              delivery: delivery.get(Number(reconfirm.messageId))?.state || "",
              deliveryError: delivery.get(Number(reconfirm.messageId))?.reason || "",
            }
          : null,
        // Distance needs both ends. When the enquiry carries no location at
        // all, every distance on this card is blank for that reason alone.
        parentLocation: {
          hasCoordinates: lead.latitude != null && lead.latitude !== ""
            && lead.longitude != null && lead.longitude !== "",
          hasArea: !!(lead.area || "").trim(),
          hasPincode: !!(lead.pincode || "").trim(),
        },
        firstInviteAt,
        windowClosesAt,
        minutesLeft,
        waitHours: WAIT_HOURS,
        shortlistAfterInvites: !!shortlistAfterInvites,
        parentName: lead.parentName || "",
        phone: lead.phone || "",
        // Set only when the parent's WhatsApp number is a different number from their phone
        whatsapp: lead.whatsapp || "",
        area: [lead.area, lead.city].filter(Boolean).join(", "),
        grade: ward.classGrade ? `Grade ${ward.classGrade}` : "",
        subjects: Array.isArray(ward.subjectsNeeded)
          ? ward.subjectsNeeded.join(", ")
          : (ward.subjectsNeeded || ""),
        status: lead.status || "",
        createdAt: lead.createdAt || null,
        isDemo: lead.isDemoRecord === true,

        shortlisted: shortlist
          ? {
              count: shortlist.tutorCount ?? (shortlist.tutors || []).length,
              consideredCount: shortlist.candidatesConsidered ?? null,
              partialCount: shortlist.partialCount ?? null,
              radiusKm: shortlist.radiusKm ?? null,
              distanceMode: shortlist.distanceMode || "",
              at: shortlist.matchedAt || null,
              // Made by the automatic run after the parent said "Yes,Correct"
              auto: shortlist.source === AUTO_SHORTLIST_SOURCE,
              tutors: (shortlist.tutors || []).map((t) => ({
                rank: t.rank, name: t.name, code: t.tutorCode, score: t.score,
                distanceKm: t.distanceKm, distanceSource: t.distanceSource || "", experience: t.experience || "",
                occupation: t.occupation || "", reason: t.reason || "",
                // Came off the short sign-up form rather than a registration,
                // so the board can say so instead of showing a blank code.
                isPartial: t.isPartial === true, phone: t.phone || "",
              })),
            }
          : null,

        invited,
        counts: {
          invited: invited.length,
          autoInvited: invited.filter((t) => t.auto).length,
          interested: interested.length,
          notInterested: invited.filter((t) => t.reply === "Not Interested").length,
          waiting: invited.filter((t) => t.reply === "No Response").length,
          delivered: invited.filter((t) => ["delivered", "read", "replied"].includes(t.delivery)).length,
          undelivered: invited.filter(notDelivered).length,
        },

        top3: top3
          ? {
              at: top3.preparedAt || null,
              sent: top3.sent === true,
              outcome: top3.outcome || "",
              failureReason: top3.failureReason || "",
              templateName: top3.templateName || "",
              delivery: top3Delivery.get(lead.requirementId)?.state || "",
              deliveryError: top3Delivery.get(lead.requirementId)?.reason || "",
              tutors: (top3.tutors || []).map((t) => ({
                ...checksFor(t.tutorId, t.tutorCode),
                choice: t.choice, name: t.name, code: t.tutorCode, score: t.score,
                distanceKm: t.distanceKm, distanceSource: t.distanceSource || "", experience: t.experience || "",
                occupation: t.occupation || "", area: [t.area, t.city].filter(Boolean).join(", "),
                isPartial: t.isPartial === true,
              })),
            }
          : null,

        verification: verificationFor(lead.requirementId),
        fullVerification,
        feedback: feedbackFor(lead.requirementId),
        demo: demoFor(lead.requirementId),

        chosen: lead.assignedTutor
          ? { name: lead.assignedTutor, code: assignment?.tutorCode || "", at: assignment?.resolvedAt || null, choice: assignment?.choice ?? null }
          : (assignment?.tutorName ? { name: assignment.tutorName, code: assignment.tutorCode || "", at: assignment.resolvedAt, choice: assignment.choice } : null),
      };
    });

    // Every enquiry is shown, including ones nobody has been invited for: with
    // the pipeline run by hand, those are the ones waiting for someone to press
    // the first button. ?onlyActive=true narrows it to enquiries already invited.
    const onlyActive = req.query.onlyActive === "true";
    const shown = onlyActive ? board.filter((b) => b.counts.invited > 0) : board;

    // The most common refusal, so the page can name a systemic problem once
    // instead of leaving it scattered across every row.
    const refusals = {};
    for (const b of shown) {
      for (const t of b.invited) if (t.deliveryError) refusals[t.deliveryError] = (refusals[t.deliveryError] || 0) + 1;
      if (b.top3?.deliveryError) refusals[b.top3.deliveryError] = (refusals[b.top3.deliveryError] || 0) + 1;
    }
    const worst = Object.entries(refusals).sort((a, b) => b[1] - a[1])[0];

    res.json({
      deliveryProblem: worst ? { reason: worst[0], count: worst[1] } : null,
      deliveryUnavailable: odooStatus.failed,
      // Odoo had not answered in time: the page shows "Checking…" and asks again shortly.
      deliveryPending: !odooDone && !odooStatus.failed,
      generatedAt: new Date().toISOString(),
      count: shown.length,
      hidden: board.length - shown.length,
      // The newest `limit` are shown, so the page can say when there are more.
      capped: leads.length === limit,
      limit,
      sendingEnabled: panelSendingEnabled() && !LOCAL_SAFE_MODE,
      // The two automatic triggers, read from the same settings the server acts
      // on, so the page reports the mode this server is really in.
      automatic: {
        invites: String(process.env.PIPELINE_AUTO_BROADCAST || "").toLowerCase() === "true",
        topThree: String(process.env.TOP3_AUTO_SEND || "").toLowerCase() === "true",
        // Panel 2 → Auto
        steps: await readSettings().then((s) => s.on, () => false),
      },
      board: shown,
    });
  } catch (error) {
    console.error("Panel 2 board error:", error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * Data checks: is new data reaching the database, and is it complete?
 * Read only, like the board. Kept for a few seconds per period because the
 * page asks on every refresh and the answer does not change that quickly.
 */
const HEALTH_TTL_MS = 15 * 1000;
const DATA_HEALTH_TTL_MS = 60 * 1000; // the heaviest one: it reads every phone number to find doubles
const healthCache = new Map();

router.get("/api/data-health", requireLogin, async (req, res) => {
  try {
    const db = mongoose.connection.db;
    if (!db || mongoose.connection.readyState !== 1) {
      return res.json({
        generatedAt: new Date().toISOString(),
        database: { connected: false, pingMs: null, name: "" },
        summary: null,
        sources: [],
      });
    }
    // Clamped here too, so the cache can only ever hold one entry per real period.
    const hours = Math.min(Math.max(Math.round(Number(req.query.hours) || 24), 1), MAX_HOURS);
    const held = healthCache.get(hours);
    if (held && Date.now() - held.at < DATA_HEALTH_TTL_MS && req.query.fresh !== "1") return res.json(held.value);

    const value = await buildDataHealth(db, { hours });
    healthCache.set(hours, { at: Date.now(), value });
    res.json(value);
  } catch (error) {
    console.error("Panel 2 data checks error:", error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * Health check modules. Each answers whether one part of the system is
 * working; MongoDB is the first. Same login as the board.
 */
const mongoHealthCache = new Map();

async function mongoHealth(req, { forceWriteTest = false } = {}) {
  const hours = Math.min(Math.max(Math.round(Number(req.query.hours) || 24), 1), MAX_HOURS);
  const conn = mongoose.connection;
  if (!conn.db) {
    return {
      generatedAt: new Date().toISOString(), hours, status: "bad",
      problems: ["The server has no database connection."], warnings: [],
      connection: { state: "disconnected", connected: false, pingMs: null, database: "", host: "", serverVersion: "", error: "" },
      writeTest: null, storage: { error: "" }, errors: null, collections: [], listError: "",
    };
  }
  let client = null;
  try { client = conn.getClient(); } catch { /* not connected yet */ }
  return buildMongoHealth(conn.db, { hours, safeMode: LOCAL_SAFE_MODE, forceWriteTest, client, readyState: conn.readyState });
}

router.get("/api/health/mongodb", requireLogin, async (req, res) => {
  try {
    const key = String(req.query.hours || 24);
    const held = mongoHealthCache.get(key);
    if (held && Date.now() - held.at < HEALTH_TTL_MS && req.query.fresh !== "1") return res.json(held.value);
    const value = await mongoHealth(req);
    if (mongoHealthCache.size > 10) mongoHealthCache.clear();
    mongoHealthCache.set(key, { at: Date.now(), value });
    res.json(value);
  } catch (error) {
    console.error("Panel 2 MongoDB health error:", error);
    res.status(500).json({ message: error.message });
  }
});

// "Test again": writes, reads back and removes one test record right now.
router.post("/api/health/mongodb/write-test", requireLogin, async (req, res) => {
  try {
    mongoHealthCache.clear();
    res.json(await mongoHealth(req, { forceWriteTest: true }));
  } catch (error) {
    console.error("Panel 2 MongoDB write test error:", error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * Odoo: can it be reached, does the login work, are the WhatsApp templates
 * approved, are messages going out, and did each send to Odoo work. Only
 * reads from Odoo. Asking Odoo again is limited inside odooHealth.js.
 */
const odooHealthCache = new Map();

router.get("/api/health/odoo", requireLogin, async (req, res) => {
  try {
    const hours = Math.min(Math.max(Math.round(Number(req.query.hours) || 24), 1), MAX_HOURS);
    const fresh = req.query.fresh === "1";
    const held = odooHealthCache.get(hours);
    if (held && Date.now() - held.at < HEALTH_TTL_MS && !fresh) return res.json(held.value);
    const conn = mongoose.connection;
    const db = conn.db && conn.readyState === 1 ? conn.db : null;
    const value = await buildOdooHealth(db, { hours, force: fresh });
    if (odooHealthCache.size > 10) odooHealthCache.clear();
    odooHealthCache.set(hours, { at: Date.now(), value });
    res.json(value);
  } catch (error) {
    console.error("Panel 2 Odoo health error:", error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * WhatsApp straight from Meta: may the number send, why not, quality rating,
 * daily limit, template status, and Meta's own sent/delivered counts. Only
 * reads from Meta. "Check again" asks Meta at most every 30 seconds.
 */
const metaHealthCache = new Map();
const META_FRESH_MIN_MS = 30 * 1000;

// The Chats page: one parent's real WhatsApp messages, read from Odoo when
// that chat is opened. Kept briefly so the page's refresh does not ask again.
const chatCache = new Map();    // last 10 digits -> { at, messages }
const chatInflight = new Map(); // last 10 digits -> promise
const CHAT_TTL_MS = 15 * 1000;

router.get("/api/chat", requireLogin, async (req, res) => {
  const key = phoneKey(req.query.phone);
  if (!key) return res.status(400).json({ message: "This enquiry has no phone number to look up." });
  const held = chatCache.get(key);
  if (held && Date.now() - held.at < CHAT_TTL_MS) return res.json({ messages: held.messages, checkedAt: held.at });
  try {
    if (!chatInflight.has(key)) {
      chatInflight.set(key, (async () => readChat(key, { uid: await odooUid(), call: callOdooMethod }))()
        .finally(() => chatInflight.delete(key)));
    }
    const messages = await chatInflight.get(key);
    chatCache.set(key, { at: Date.now(), messages });
    if (chatCache.size > 300) chatCache.delete(chatCache.keys().next().value);
    res.json({ messages, checkedAt: Date.now() });
  } catch (err) {
    console.error("Panel 2 chat lookup failed:", err.message);
    res.status(502).json({ message: "Odoo could not be reached, so the WhatsApp messages could not be loaded." });
  }
});

router.get("/api/health/meta", requireLogin, async (req, res) => {
  try {
    const hours = Math.min(Math.max(Math.round(Number(req.query.hours) || 24), 1), MAX_HOURS);
    const held = metaHealthCache.get(hours);
    const age = held ? Date.now() - held.at : Infinity;
    const fresh = req.query.fresh === "1" && age > META_FRESH_MIN_MS;
    if (held && age < HEALTH_TTL_MS * 4 && !fresh) return res.json(held.value);
    const value = await buildMetaHealth({ hours });
    if (metaHealthCache.size > 10) metaHealthCache.clear();
    metaHealthCache.set(hours, { at: Date.now(), value });
    res.json(value);
  } catch (error) {
    console.error("Panel 2 Meta health error:", error.message);
    res.status(500).json({ message: error.message });
  }
});

export default router;
