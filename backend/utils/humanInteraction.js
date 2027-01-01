/**
 * "Human interaction": what a person on the team should look at, shown on
 * Panel 1 (admin dashboard) and Panel 2, each as its own menu.
 *
 *   slots   GREEN  The parent chose a tutor (or a tutor is assigned) and the
 *                  enquiry is still before enrolment: the parent's and the
 *                  tutor's name, number and main details side by side, with
 *                  the demo time when there is one.
 *   files   RED    A tutor or a parent sent us a file on WhatsApp: a screenshot,
 *                  a photo or a PDF. Stays red until a person marks it checked.
 *   floods  RED    Somebody wrote FLOOD_AT or more messages in a row and we have
 *                  sent them nothing since. The count goes up with every new
 *                  message, and the row goes away by itself once we write back.
 *   referrals RED  A tutor tapped "Verify via Referrals" and has sent no
 *                  screenshot (picture or PDF) in the REFERRAL_WAIT_HOURS after it.
 *                  Goes away when the screenshot comes, when they switch to paying,
 *                  or into "Done" when a person marks it.
 *
 * Messages are read from Odoo (whatsapp.message), which holds both what came in
 * and what we sent, including replies typed by hand in Odoo. Odoo is only read.
 * Saved here (HumanFlag): which files a person has checked, and which referral
 * follow-ups are done.
 */
import { buttonFor } from "./verificationFlow.js";

export const FLOOD_AT = 4; // "more than 3 messages"
export const LOOK_BACK_DAYS = 30;
export const REFERRAL_WAIT_HOURS = 24;
// Reading 30 days of messages takes Odoo a while, so nobody waits for it: the page
// gets the last answer at once, and one older than this is read again behind it
const CACHE_MS = 3 * 60 * 1000;
const RETRY_MS = 60 * 1000; // after a read that could not get everything
const MAX_INBOUND = 5000;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
// Before enrolment: after it, the tutor is teaching and the slot is filled
const ACTIVE_UNTIL = ["Enrolled", "Won", "Closed", "Rejected", "Lost"];

export const last10 = (v) => {
  const digits = String(v || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
};
// Odoo stores times in UTC without a zone ("2026-12-03 13:56:55").
const odooTime = (s) => (s ? new Date(`${String(s).slice(0, 19).replace(" ", "T")}Z`) : null);

/* ── Pure parts (tested in tests/humanInteraction.test.js) ───────────────── */

/**
 * People whose latest messages are FLOOD_AT or more in a row from them, with
 * nothing from us after. `messages`: [{ id, phone, dir: "in" | "out", at, text }].
 */
export function findFloods(messages, at = FLOOD_AT) {
  const byPhone = new Map();
  for (const m of [...messages].sort((a, b) => a.id - b.id)) {
    if (!m.phone) continue;
    const run = byPhone.get(m.phone) || { phone: m.phone, count: 0, firstAt: null, lastAt: null, texts: [], lastOutAt: null };
    if (m.dir === "out") Object.assign(run, { count: 0, firstAt: null, lastAt: null, texts: [], lastOutAt: m.at });
    else {
      run.count += 1;
      run.firstAt ||= m.at;
      run.lastAt = m.at;
      run.texts.push(m.text || "");
    }
    byPhone.set(m.phone, run);
  }
  return [...byPhone.values()]
    .filter((r) => r.count >= at)
    .map((r) => ({ ...r, texts: r.texts.slice(-3) }))
    .sort((a, b) => b.count - a.count || b.lastAt - a.lastAt);
}

/** What kind of file it is, or null for what is not a document (voice notes, videos, stickers). */
export function fileKind(mimetype = "", name = "") {
  const t = String(mimetype).toLowerCase();
  if (t === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  if (t === "image/webp") return null; // WhatsApp stickers
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("audio/") || t.startsWith("video/")) return null;
  if (t.startsWith("application/") || t === "text/plain" || t === "text/csv") return "document";
  return null;
}

/**
 * One row per person who sent files, newest first. `messages`: inbound
 * [{ id, phone, at, text, files: [{ id, name, mimetype, kind, size }] }];
 * `done`: Map of message id → { doneAt, doneBy, note }.
 */
export function groupFiles(messages, done = new Map()) {
  const rows = new Map();
  for (const m of messages) {
    if (!m.files?.length) continue;
    const checked = done.get(m.id) || null;
    const key = `${m.phone || m.number}|${checked ? "done" : "open"}`;
    const row = rows.get(key) || { phone: m.phone, number: m.number || m.phone, done: !!checked, doneAt: null, doneBy: "", note: "", messages: [], lastAt: null };
    row.messages.push({ id: m.id, at: m.at, text: m.text || "", files: m.files });
    if (!row.lastAt || m.at > row.lastAt) row.lastAt = m.at;
    if (checked && (!row.doneAt || checked.doneAt > row.doneAt)) Object.assign(row, { doneAt: checked.doneAt, doneBy: checked.doneBy || "", note: checked.note || "" });
    rows.set(key, row);
  }
  for (const r of rows.values()) r.messages.sort((a, b) => b.at - a.at);
  return [...rows.values()].sort((a, b) => b.lastAt - a.lastAt);
}

/**
 * When a person's present referral choice began: tapping the button again does
 * not start the 24 hours again, but paying in between does. Null when they are
 * not on the referral way now. `contact`: a verification_flow_contacts row.
 */
export function referralStart(contact) {
  if (!["chose_referral", "will_complete"].includes(contact?.outcome)) return null;
  let start = null;
  for (const t of [...(contact.taps || [])].sort((a, b) => new Date(a.at) - new Date(b.at))) {
    const outcome = buttonFor(t.on, t.button)?.outcome;
    if (outcome === "chose_referral" || outcome === "will_complete") start ||= t.at;
    else if (outcome && outcome !== "said_no") start = null;
  }
  start ||= contact.lastButtonAt;
  return start ? new Date(start) : null;
}

/**
 * Tutors who chose referrals 24 hours ago or more and have sent no picture or PDF
 * since, longest wait first. `messages`: inbound [{ phone, at, text, files: [{ kind }] }].
 * Older than `since` is left out: their messages were not read.
 */
export function lateReferrals(contacts, messages, { now = new Date(), since = new Date(0) } = {}) {
  const byPhone = new Map();
  for (const m of messages) if (m.phone) byPhone.set(m.phone, [...(byPhone.get(m.phone) || []), m]);
  return contacts.flatMap((c) => {
    const start = referralStart(c);
    if (!start || start < since || now - start < REFERRAL_WAIT_HOURS * 3600000) return [];
    const after = (byPhone.get(c.phone) || []).filter((m) => m.at >= start).sort((a, b) => a.at - b.at);
    if (after.some((m) => (m.files || []).some((f) => f.kind === "image" || f.kind === "pdf"))) return [];
    return [{
      key: `referral:${c._id}:${start.getTime()}`, phone: c.phone, name: c.name || "", chosenAt: start,
      willComplete: c.outcome === "will_complete",
      sendFailed: c.template === "referral" && c.sendStatus === "Failed" ? c.failureReason || "Not sent" : "",
      texts: after.map((m) => m.text).filter((t) => t && !buttonFor("", t)).slice(-2),
    }];
  }).sort((a, b) => a.chosenAt - b.chosenAt);
}

const list = (v) => (Array.isArray(v) ? v.filter(Boolean).join(", ") : String(v || ""));

/** The parent's side of a green slot. */
export function parentCard(lead) {
  return {
    name: lead.parentName || "", phone: lead.phone || "", whatsapp: lead.whatsapp && last10(lead.whatsapp) !== last10(lead.phone) ? lead.whatsapp : "",
    requirementId: lead.requirementId || "", status: lead.status || "",
    area: [lead.area, lead.city].filter(Boolean).join(", "), pincode: lead.pincode || "", address: lead.address || "",
    mode: lead.preferredMode || "", tutorGender: lead.preferredGender || "",
    students: (lead.wards || []).map((w) => ({
      name: w.studentName || "", grade: w.classGrade || "", board: w.curriculum || "", subjects: list(w.subjectsNeeded),
    })),
    plan: lead.planType || "", fee: lead.monthlyFees ?? null,
    schedule: [lead.daysPerWeek ? `${lead.daysPerWeek} days a week` : "", lead.hoursPerDay ? `${lead.hoursPerDay} hr a day` : ""].filter(Boolean).join(", "),
    timing: lead.classTimingSlot || lead.preferredTime || "",
    note: lead.adminNotes || "",
  };
}

/** The tutor's side of a green slot. `doc` is their tutors or partialtutors record, when found. */
export function tutorCard(doc, fallback = {}) {
  // Only a partial tutor (short sign-up form) has `location` as an object
  const partial = !!doc && !!doc.location && typeof doc.location === "object";
  return {
    name: doc?.name || fallback.name || "", code: doc?.tutorCode || fallback.code || "",
    phone: doc?.phone || doc?.whatsapp || fallback.phone || "", whatsapp: doc?.whatsapp && last10(doc.whatsapp) !== last10(doc.phone) ? doc.whatsapp : "",
    gender: doc?.gender || "", area: partial ? [doc.location?.area, doc.location?.city].filter(Boolean).join(", ") : [doc?.area, doc?.city].filter(Boolean).join(", "),
    qualification: doc?.qualification || "", experience: doc?.experience || "", occupation: doc?.occupation || "",
    mode: doc?.mode || "", status: partial ? "partial" : doc?.status || "",
    agreementSigned: doc?.odooAgreement?.status === "signed",
    found: !!doc,
  };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const todayIST = (now = new Date()) => new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10);

/** "2026-07-23" → "Thu, 23 Jul" (with the year when it is not this year). Anything else as it is. */
export function dayLabel(ymd, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ""));
  if (!m) return String(ymd || "");
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return `${DAYS[d.getUTCDay()]}, ${+m[3]} ${MONTHS[+m[2] - 1]}${m[1] === todayIST(now).slice(0, 4) ? "" : ` ${m[1]}`}`;
}
/** "17:00" → "5:00 PM"; "5 pm" and other wordings stay as they are. */
export function timeLabel(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "").trim());
  if (!m) return String(t || "").trim();
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/**
 * Where the slot is, for the page: key, a short label, and the demo day and time
 * as separate lines (`day` "Thu, 23 Jul", `time` "4:00 PM – 5:00 PM"; empty when not set).
 */
export function slotState(lead, demo, now = new Date()) {
  const pick = demo?.pick || null;
  const fromPick = () => ({ date: pick.date || "", day: pick.date ? dayLabel(pick.date, now) : pick.dateLabel || "", time: pick.slotLabel || "" });
  if (demo?.status === "confirmed" || (lead.demoDate && lead.demoTime)) {
    const when = pick ? fromPick() : { date: lead.demoDate || "", day: dayLabel(lead.demoDate, now), time: timeLabel(lead.demoTime) };
    return { key: "confirmed", label: "Demo confirmed", ...when };
  }
  if (pick) {
    const busy = demo.status === "tutor_busy";
    return { key: busy ? "busy" : "picked", label: busy ? "Tutor wants another time" : "Tutor to confirm", ...fromPick() };
  }
  return { key: "chosen", label: lead.status === "Demo Scheduled" ? "Demo booked, no time" : "No demo time yet", date: "", day: "", time: "" };
}

/** "upcoming" (a demo today or later), "nodate" (no demo time yet) or "past" (the demo day has gone). */
export function slotGroup(slot, now = new Date()) {
  const date = /^\d{4}-\d{2}-\d{2}/.test(slot.state?.date || "") ? slot.state.date.slice(0, 10) : "";
  return !date ? "nodate" : date >= todayIST(now) ? "upcoming" : "past";
}

/* ── Reading it all ──────────────────────────────────────────────────────── */

async function eachLimited(items, n, run) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await run(items[k]);
    }
  }));
  return out;
}

async function readSlots(d) {
  const [leads, choices] = await Promise.all([d.chosenLeads(), d.recentChoices()]);
  const byId = new Map(leads.map((l) => [String(l._id), l]));
  // A parent's pick that is not on the enquiry yet still fills a slot
  const choiceFor = new Map();
  for (const c of choices) if (c.leadId) choiceFor.set(String(c.leadId), c); // newest last wins
  const missing = [...choiceFor.keys()].filter((id) => !byId.has(id));
  for (const l of missing.length ? await d.leadsByIds(missing) : []) byId.set(String(l._id), l);

  const rows = [...byId.values()].filter((l) => !l.archived && l.isDemoRecord !== true && !ACTIVE_UNTIL.includes(l.status));
  const demos = await d.demosFor(rows.map((l) => l._id));
  const demoOf = new Map();
  for (const x of demos) demoOf.set(String(x.leadId), x); // oldest first, so the newest stays

  const tutors = await eachLimited(rows, 8, (l) => {
    const c = choiceFor.get(String(l._id));
    return d.tutorRecord(l.assignedTutorId || c?.tutorId || null, c?.tutorCode || "", l.assignedTutor || c?.tutorName || "");
  });
  return rows.map((l, i) => {
    const c = choiceFor.get(String(l._id));
    const demo = demoOf.get(String(l._id)) || null;
    return {
      id: String(l._id),
      state: slotState(l, demo, d.now()),
      chosenAt: c?.resolvedAt || l.updatedAt || null,
      choice: c?.choice ?? null,
      parent: parentCard(l),
      tutor: tutorCard(tutors[i], { name: l.assignedTutor || c?.tutorName || demo?.tutorName || "", code: c?.tutorCode || "" }),
    };
  }).map((slot) => ({ ...slot, group: slotGroup(slot, d.now()) })).sort(slotOrder(d.now()));
}

/**
 * Upcoming demos first (soonest first), then the newest picks with no demo date
 * yet, then demos whose date has passed (latest first).
 */
export function slotOrder(now = new Date()) {
  const rank = { upcoming: 0, nodate: 1, past: 2 };
  const group = (s) => slotGroup(s, now);
  const date = (s) => s.state.date.slice(0, 10);
  const picked = (s) => new Date(s.chosenAt || 0).getTime();
  return (a, b) => rank[group(a)] - rank[group(b)]
    || (group(a) === "upcoming" ? date(a).localeCompare(date(b)) : group(a) === "past" ? date(b).localeCompare(date(a)) : 0)
    || picked(b) - picked(a);
}

async function readMessages(d, since) {
  let inbound, filesError = "";
  try {
    inbound = await d.inbound(since, true);
  } catch (err) {
    // An Odoo that does not have the field: the counts still work without files
    filesError = err.message;
    inbound = await d.inbound(since, false);
  }
  const numbers = [...new Set(inbound.map((m) => m.number).filter(Boolean))];
  const firstId = inbound.length ? Math.min(...inbound.map((m) => m.id)) : 0;
  const outbound = numbers.length ? await d.outbound(numbers, firstId) : [];

  let files = new Map();
  const mailIds = inbound.map((m) => m.mailId).filter(Boolean);
  if (mailIds.length && !filesError) {
    try {
      files = await d.attachments(mailIds);
    } catch (err) {
      filesError = err.message;
    }
  }
  return { inbound, outbound, files, filesError };
}

async function build(d) {
  const now = d.now();
  const since = new Date(now - LOOK_BACK_DAYS * 864e5);
  const errors = [];
  const [slots, msgs, chose] = await Promise.all([
    readSlots(d).catch((err) => { errors.push(`Slots: ${err.message}`); return []; }),
    readMessages(d, since).catch((err) => { errors.push(`WhatsApp from Odoo: ${err.message}`); return null; }),
    d.referralContacts().catch((err) => { errors.push(`Referrals: ${err.message}`); return []; }),
  ]);
  if (msgs?.filesError) errors.push(`Files from Odoo: ${msgs.filesError}`);

  const floods = msgs ? findFloods([
    ...msgs.inbound.map((m) => ({ id: m.id, phone: m.phone, dir: "in", at: m.at, text: m.text })),
    ...msgs.outbound.map((m) => ({ id: m.id, phone: m.phone, dir: "out", at: m.at })),
  ]) : [];
  const allInbound = msgs ? msgs.inbound.map((m) => ({
    id: m.id, phone: m.phone, number: m.number, at: m.at, text: m.text,
    files: (msgs.files.get(m.mailId) || []).map((f) => ({ ...f, kind: fileKind(f.mimetype, f.name) })).filter((f) => f.kind),
  })) : [];
  const withFiles = allInbound.filter((m) => m.files.length);
  // Without the files nobody can say who sent no screenshot, so nobody is accused of it
  const referrals = msgs && !msgs.filesError ? lateReferrals(chose, allInbound, { now, since }) : [];

  // Who each number is, all numbers together
  const phones = [...new Set([...floods.map((f) => f.phone), ...withFiles.map((m) => m.phone), ...referrals.map((r) => r.phone)].filter(Boolean))];
  const people = phones.length ? await d.people(phones).catch((err) => { errors.push(`Names: ${err.message}`); return new Map(); }) : new Map();

  return {
    readAt: now, lookBackDays: LOOK_BACK_DAYS, floodAt: FLOOD_AT, error: errors.join(" · "),
    slots,
    floods: floods.map((f) => ({ ...f, person: people.get(f.phone) || null })),
    referrals: referrals.map((r) => {
      const p = people.get(r.phone);
      return { ...r, person: p ? { ...p, name: p.name || r.name } : { who: "tutor", name: r.name, code: "" } };
    }),
    fileMessages: withFiles.map((m) => ({ ...m, person: people.get(m.phone) || null })),
  };
}

let cache = null; // { at, data }
let running = null;
let triedAt = 0;
const readNow = (load) => {
  if (!running) triedAt = Date.now();
  running ||= load().then((data) => { cache = { at: Date.now(), data }; return data; }).finally(() => { running = null; });
  return running;
};
/** The last answer at once, however old (an old one is read again behind it); waits only for the first one or for `fresh`. */
export async function readAll({ fresh = false } = {}, deps, load = () => defaultDeps().then(build)) {
  if (deps) return build(deps);
  if (fresh || !cache) return readNow(load);
  // triedAt: a read that failed is not tried again at once
  if (Date.now() - cache.at >= (cache.data.error ? RETRY_MS : CACHE_MS) && Date.now() - triedAt >= RETRY_MS) {
    readNow(load).catch((err) => console.error("[Human interaction] Reading again failed:", err.message));
  }
  return cache.data;
}

/** Everything the page shows. Checked files are read fresh each time, so a tick shows at once. */
export async function humanInteraction({ fresh = false } = {}, deps) {
  const d = deps || (await defaultDeps());
  const data = await readAll({ fresh }, deps);
  const ids = data.fileMessages.map((m) => m.id);
  const [done, handled] = await Promise.all([d.checked(ids), d.handled(data.referrals.map((r) => r.key))]);
  const referrals = data.referrals.map((r) => {
    const h = handled.get(r.key);
    return { ...r, done: !!h, doneAt: h?.doneAt || null, doneBy: h?.doneBy || "", note: h?.note || "" };
  });
  const groups = groupFiles(data.fileMessages, done).map((g) => ({ ...g, person: data.fileMessages.find((m) => m.phone === g.phone)?.person || null }));
  const files = groups.filter((g) => !g.done);
  return {
    // A newer answer is on its way: the page asks again in a few seconds
    refreshing: !deps && !!running,
    readAt: data.readAt, lookBackDays: data.lookBackDays, floodAt: data.floodAt, referralHours: REFERRAL_WAIT_HOURS, error: data.error,
    counts: { referrals: referrals.filter((r) => !r.done).length, slots: data.slots.length, files: files.length, checked: groups.length - files.length, floods: data.floods.length },
    slots: data.slots, floods: data.floods, referrals, files, checked: groups.filter((g) => g.done).slice(0, 100),
  };
}

/** A person ticks a person's files as checked (or opens them again). */
export async function markFiles({ ids, done = true, note = "", by = "" }, deps) {
  const d = deps || (await defaultDeps());
  const clean = [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 500);
  if (!clean.length) return { ok: false, reason: "No files given." };
  await d.setChecked(clean, done, String(note || "").trim().slice(0, 1000), String(by || "").slice(0, 80));
  return { ok: true, count: clean.length };
}

/** A person marks a referral follow-up as done (or opens it again). */
export async function markReferral({ key, done = true, note = "", by = "" }, deps) {
  if (!/^referral:[a-f0-9]{24}:\d{10,16}$/.test(String(key || ""))) return { ok: false, reason: "Unknown row." };
  const d = deps || (await defaultDeps());
  await d.setHandled(String(key), done, String(note || "").trim().slice(0, 1000), String(by || "").slice(0, 80));
  return { ok: true };
}

/** The file itself, for the "Open" button. Only a file that is on the list can be opened. */
export async function openFile(attachmentId, deps) {
  const d = deps || (await defaultDeps());
  const id = Number(attachmentId);
  const listed = (data) => data.fileMessages.some((m) => m.files.some((f) => f.id === id));
  // The list the page was drawn from is enough, however old: reading 30 days of
  // messages again first made the picture wait for nothing
  const known = (!deps && cache && listed(cache.data)) || listed(await readAll({}, deps));
  if (!known) return null;
  return d.fileContent(id);
}

/* ── Real MongoDB and Odoo, loaded only when used ────────────────────────── */

export async function defaultDeps() {
  const [{ default: mongoose }, { default: HumanFlag }, wa, { bodyToText }] = await Promise.all([
    import("mongoose"), import("../models/HumanFlag.js"), import("./whatsappService.js"), import("./odooChat.js"),
  ]);
  const coll = (n) => mongoose.connection.db.collection(n);
  const odoo = async (model, method, args, kwargs) => wa.callOdooMethod(await wa.getOdooUid(), model, method, args, kwargs);
  const oid = (v) => {
    try { return v && mongoose.isValidObjectId(String(v)) ? new mongoose.Types.ObjectId(String(v)) : null; } catch { return null; }
  };
  const LEAD = {
    parentName: 1, phone: 1, whatsapp: 1, requirementId: 1, status: 1, area: 1, city: 1, pincode: 1, address: 1,
    preferredMode: 1, preferredGender: 1, wards: 1, planType: 1, monthlyFees: 1, daysPerWeek: 1, hoursPerDay: 1,
    classTimingSlot: 1, preferredTime: 1, adminNotes: 1, assignedTutor: 1, assignedTutorId: 1, demoDate: 1, demoTime: 1,
    archived: 1, isDemoRecord: 1, updatedAt: 1, createdAt: 1,
  };
  const TUTOR = {
    name: 1, tutorCode: 1, phone: 1, whatsapp: 1, gender: 1, area: 1, city: 1, qualification: 1, experience: 1,
    occupation: 1, mode: 1, status: 1, odooAgreement: 1,
  };
  const PARTIAL = { name: 1, tutorCode: 1, whatsapp: 1, experience: 1, occupation: 1, location: 1, odooAgreement: 1, registeredTutorId: 1 };
  const inboundRow = (m) => ({
    id: m.id, number: m.mobile_number_formatted || m.mobile_number || "", phone: last10(m.mobile_number_formatted || m.mobile_number),
    at: odooTime(m.create_date), text: bodyToText(m.body).slice(0, 300), mailId: Array.isArray(m.mail_message_id) ? m.mail_message_id[0] : null,
  });

  return {
    now: () => new Date(),

    chosenLeads: () => coll("parentenquiries").find({
      status: { $nin: ACTIVE_UNTIL }, archived: { $ne: true }, isDemoRecord: { $ne: true },
      $or: [{ assignedTutorId: { $ne: null } }, { assignedTutor: { $nin: ["", null] } }],
    }, { projection: LEAD }).limit(500).toArray(),
    recentChoices: () => coll("tutor_assignments").find(
      { resolvedAt: { $gte: new Date(Date.now() - 60 * 864e5) }, tutorName: { $nin: ["", null] } },
      { projection: { leadId: 1, tutorId: 1, tutorCode: 1, tutorName: 1, choice: 1, resolvedAt: 1 } },
    ).sort({ resolvedAt: 1 }).limit(1000).toArray(),
    leadsByIds: (ids) => coll("parentenquiries").find({ _id: { $in: ids.map(oid).filter(Boolean) } }, { projection: LEAD }).toArray(),
    demosFor: (ids) => coll("demo_schedules").find({ leadId: { $in: [...ids, ...ids.map(String)] } },
      { projection: { leadId: 1, tutorName: 1, status: 1, pick: 1, createdAt: 1 } }).sort({ createdAt: 1 }).toArray(),
    async tutorRecord(id, code, name) {
      const _id = oid(id);
      if (_id) {
        const t = await coll("tutors").findOne({ _id }, { projection: TUTOR });
        if (t) return t;
        const p = await coll("partialtutors").findOne({ _id }, { projection: PARTIAL });
        if (p?.registeredTutorId) return (await coll("tutors").findOne({ _id: p.registeredTutorId }, { projection: TUTOR })) || p;
        if (p) return p;
      }
      if (code) return (await coll("tutors").findOne({ tutorCode: code }, { projection: TUTOR })) || coll("partialtutors").findOne({ tutorCode: code }, { projection: PARTIAL });
      if (name) return coll("tutors").findOne({ name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } }, { projection: TUTOR });
      return null;
    },

    referralContacts: () => coll("verification_flow_contacts").find(
      { outcome: { $in: ["chose_referral", "will_complete"] } },
      { projection: { phone: 1, name: 1, outcome: 1, taps: 1, lastButtonAt: 1, template: 1, sendStatus: 1, failureReason: 1 } },
    ).toArray(),

    // Newest first, so past the limit it is the oldest messages that are left out
    inbound: async (since, withMail) => (await odoo("whatsapp.message", "search_read",
      [[["message_type", "=", "inbound"], ["create_date", ">=", wa.toOdooDatetime(since)]]],
      { fields: ["id", "mobile_number", "mobile_number_formatted", "create_date", "body", ...(withMail ? ["mail_message_id"] : [])], order: "id desc", limit: MAX_INBOUND })).map(inboundRow),
    // Anything we sent them that went out (failed sends never reached them)
    outbound: async (numbers, fromId) => {
      const rows = [];
      for (let i = 0; i < numbers.length; i += 200) {
        rows.push(...await odoo("whatsapp.message", "search_read",
          [[["message_type", "=", "outbound"], ["id", ">=", fromId], ["state", "not in", ["error", "cancel", "bounced"]], ["mobile_number_formatted", "in", numbers.slice(i, i + 200)]]],
          { fields: ["id", "mobile_number_formatted", "create_date"], order: "id asc", limit: 20000 }));
      }
      return rows.map((m) => ({ id: m.id, phone: last10(m.mobile_number_formatted), at: odooTime(m.create_date) }));
    },
    // mail.message id → its files
    async attachments(mailIds) {
      const out = new Map();
      for (let i = 0; i < mailIds.length; i += 500) {
        const mails = await odoo("mail.message", "search_read", [[["id", "in", mailIds.slice(i, i + 500)], ["attachment_ids", "!=", false]]], { fields: ["attachment_ids"] });
        const attIds = mails.flatMap((m) => m.attachment_ids || []);
        if (!attIds.length) continue;
        const atts = new Map((await odoo("ir.attachment", "read", [attIds], { fields: ["name", "mimetype", "file_size"] })).map((a) => [a.id, a]));
        for (const m of mails) {
          out.set(m.id, (m.attachment_ids || []).map((id) => atts.get(id)).filter(Boolean)
            .map((a) => ({ id: a.id, name: a.name || "file", mimetype: a.mimetype || "", size: a.file_size || 0 })));
        }
      }
      return out;
    },
    async fileContent(id) {
      const [a] = await odoo("ir.attachment", "read", [[id]], { fields: ["name", "mimetype", "file_size", "datas"] });
      if (!a || !a.datas) return null;
      if (a.file_size > MAX_FILE_BYTES) return { tooBig: true, name: a.name };
      return { name: a.name || "file", mimetype: a.mimetype || "application/octet-stream", bytes: Buffer.from(a.datas, "base64") };
    },

    // last 10 digits → who it is, a tutor before a parent. Each collection is read once for
    // all numbers: looking up every number by its last digits read all of them each time.
    async people(phones) {
      const wanted = new Set(phones);
      const read = async (name, fields, who, sort) => {
        const found = new Map();
        for await (const doc of coll(name).find({}, { projection: fields }).sort(sort)) {
          for (const p of [last10(doc.whatsapp), last10(doc.phone)]) if (wanted.has(p) && !found.has(p)) found.set(p, who(doc));
        }
        return found;
      };
      const tutor = (t) => ({ who: "tutor", name: t.name || "", code: t.tutorCode || "" });
      const [tutors, partials, parents] = await Promise.all([
        read("tutors", { name: 1, tutorCode: 1, phone: 1, whatsapp: 1 }, tutor, { _id: 1 }),
        read("partialtutors", { name: 1, tutorCode: 1, whatsapp: 1 }, tutor, { _id: 1 }),
        // Newest enquiry first
        read("parentenquiries", { parentName: 1, requirementId: 1, status: 1, phone: 1, whatsapp: 1 },
          (e) => ({ who: "parent", name: e.parentName || "", requirementId: e.requirementId || "", status: e.status || "" }), { createdAt: -1 }),
      ]);
      return new Map([...parents, ...partials, ...tutors]); // later wins
    },

    async checked(ids) {
      const rows = ids.length ? await HumanFlag.find({ key: { $in: ids.map((id) => `file:${id}`) }, doneAt: { $ne: null } }).lean() : [];
      return new Map(rows.map((r) => [Number(r.key.slice(5)), r]));
    },
    async handled(keys) {
      const rows = keys.length ? await HumanFlag.find({ key: { $in: keys }, doneAt: { $ne: null } }).lean() : [];
      return new Map(rows.map((r) => [r.key, r]));
    },
    async setHandled(key, done, note, by) {
      if (!done) return HumanFlag.deleteOne({ key });
      return HumanFlag.updateOne({ key }, { $set: { doneAt: new Date(), doneBy: by, note } }, { upsert: true });
    },
    async setChecked(ids, done, note, by) {
      if (!done) return HumanFlag.deleteMany({ key: { $in: ids.map((id) => `file:${id}`) } });
      const at = new Date();
      return HumanFlag.bulkWrite(ids.map((id) => ({
        updateOne: { filter: { key: `file:${id}` }, update: { $set: { doneAt: at, doneBy: by, note } }, upsert: true },
      })));
    },
  };
}
