/**
 * agreementSync.js — copies each tutor's Odoo Sign agreement into MongoDB.
 *
 * Every AGREEMENT_SYNC_INTERVAL_MIN minutes (default 30) it reads every Odoo
 * Sign signer (sign.request.item) with its document, finds the tutor by email
 * or by the last 10 digits of a phone number, and writes the result to
 * Tutor.odooAgreement — and to PartialTutor.odooAgreement for partial tutors
 * who have not completed the full registration yet. Then "how many tutors have signed" is one MongoDB count.
 *
 * Odoo is only read (search_read / fields_get). In MongoDB only odooAgreement
 * is written, and only on tutors whose agreement changed. onboardingCompleted
 * is never touched.
 *
 * One tutor, several agreements: signed beats waiting beats refused beats
 * cancelled; between two of the same kind the newest one is kept.
 *
 * Once signed, always signed: a tutor who later changes their email or number,
 * or whose document is deleted in Odoo, stays signed. Only Odoo saying that
 * same agreement was refused or cancelled undoes it.
 *
 * The shared signing link lets a tutor type any email, so some signatures match
 * nobody. unmatchedAgreements() lists those for the Signed Agreements page, and
 * an admin's choice (models/AgreementLink.js) is used on every later run.
 *
 * After each run, tutors who have just signed get the "Agreement signed"
 * WhatsApp confirmation (utils/agreementConfirmation.js).
 */

const SYNC_KEY = "odoo_agreement_sync";
const SYNC_INTERVAL_MIN = Number(process.env.AGREEMENT_SYNC_INTERVAL_MIN || 30);

const ITEM_FIELDS = ["id", "sign_request_id", "partner_id", "signer_email", "sms_number", "state", "signing_date", "create_date"];
const REQUEST_FIELDS = ["id", "reference", "template_id", "state", "create_date", "completion_date"];
const PARTNER_FIELDS = ["id", "name", "email", "phone", "mobile"];

const last10 = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };
const mail = (v) => String(v || "").trim().toLowerCase();
const m2oId = (v) => (Array.isArray(v) ? v[0] : null);
const m2oName = (v) => (Array.isArray(v) ? v[1] || "" : "");

/** Odoo datetimes are UTC "YYYY-MM-DD HH:MM:SS" (dates "YYYY-MM-DD"). */
export function odooDate(v) {
  if (!v || typeof v !== "string") return null;
  const d = new Date(v.length <= 10 ? `${v}T00:00:00Z` : `${v.replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Odoo signer state → our status. */
export function statusOf(state) {
  if (state === "completed") return "signed";
  if (state === "refused") return "refused";
  if (state === "canceled" || state === "cancelled") return "cancelled";
  return "sent"; // "sent", "shared", or anything else still open
}

const RANK = { signed: 4, sent: 3, refused: 2, cancelled: 1, none: 0 };
const dateOf = (a) => (a.status === "signed" ? a.signedAt : a.sentAt)?.getTime() || 0;

/** True when `a` should replace `b` as the tutor's agreement. */
function better(a, b) {
  if (!b) return true;
  if (RANK[a.status] !== RANK[b.status]) return RANK[a.status] > RANK[b.status];
  return dateOf(a) > dateOf(b);
}

/** (signer) => the people whose email or phone is the signer's. */
function matcher({ partners, people }) {
  const partnerById = new Map(partners.map((p) => [p.id, p]));
  const byNumber = new Map();
  const byEmail = new Map();
  const add = (map, key, t) => { if (!key) return; if (!map.has(key)) map.set(key, []); map.get(key).push(t); };
  for (const t of people) {
    for (const n of new Set([last10(t.phone), last10(t.whatsapp)])) add(byNumber, n, t);
    add(byEmail, mail(t.email), t);
  }
  return (it) => {
    const partner = partnerById.get(m2oId(it.partner_id)) || {};
    const email = mail(it.signer_email || partner.email);
    const numbers = [last10(it.sms_number), last10(partner.mobile), last10(partner.phone)].filter(Boolean);
    return new Set([...numbers.flatMap((n) => byNumber.get(n) || []), ...(email ? byEmail.get(email) || [] : [])]);
  };
}

/**
 * Works out each tutor's agreement from the Odoo rows. `links` (signRequestId →
 * person ids) are the admin's choices, used instead of matching. A tutor's own
 * stored odooAgreement, when given, is kept if it was signed.
 * @returns {Map<string, object>} tutor _id → { status, signed, signedAt, sentAt, document, signRequestId }
 *   (tutors with no agreement in Odoo are not in the map)
 */
export function agreementsByTutor({ items, requests, partners, tutors, links = new Map() }) {
  const reqById = new Map(requests.map((r) => [r.id, r]));
  const match = matcher({ partners, people: tutors });

  const result = new Map();
  const undone = new Set(); // sign requests Odoo says were refused or cancelled
  for (const it of items) {
    const req = reqById.get(m2oId(it.sign_request_id)) || {};
    const status = statusOf(it.state);
    if (status === "refused" || status === "cancelled") undone.add(m2oId(it.sign_request_id));

    const linked = links.get(m2oId(it.sign_request_id));
    const matched = linked?.size ? tutors.filter((t) => linked.has(String(t._id))) : match(it);

    const agreement = {
      status,
      signed: status === "signed",
      signedAt: status === "signed" ? odooDate(it.signing_date) || odooDate(req.completion_date) : null,
      sentAt: odooDate(req.create_date) || odooDate(it.create_date),
      document: req.reference || m2oName(req.template_id) || m2oName(it.sign_request_id) || "",
      signRequestId: m2oId(it.sign_request_id),
    };
    for (const t of matched) {
      const id = String(t._id);
      if (better(agreement, result.get(id))) result.set(id, agreement);
    }
  }

  for (const t of tutors) {
    const kept = t.odooAgreement;
    const id = String(t._id);
    if (kept?.status !== "signed" || undone.has(kept.signRequestId) || result.get(id)?.status === "signed") continue;
    result.set(id, {
      status: "signed", signed: true, signedAt: kept.signedAt || null, sentAt: kept.sentAt || null,
      document: kept.document || "", signRequestId: kept.signRequestId ?? null,
    });
  }
  return result;
}

const plainName = (v) => String(v || "").toLowerCase().replace(/[^\p{L}\p{M}]+/gu, " ").trim();

/**
 * Signed agreements that belong to nobody we know: no email or phone match and
 * no admin decision yet. Newest first, with people of the same full name as
 * suggestions only (a name is not proof, so nothing is linked by name).
 */
export function unmatchedAgreements({ items, requests, partners, people, links = new Map() }) {
  const reqById = new Map(requests.map((r) => [r.id, r]));
  const partnerById = new Map(partners.map((p) => [p.id, p]));
  const match = matcher({ partners, people });
  const stored = new Set(people.filter((p) => p.odooAgreement?.status === "signed").map((p) => p.odooAgreement.signRequestId));
  return items
    .filter((it) => {
      const id = m2oId(it.sign_request_id);
      return statusOf(it.state) === "signed" && !links.has(id) && !stored.has(id) && !match(it).size;
    })
    .map((it) => {
      const req = reqById.get(m2oId(it.sign_request_id)) || {};
      const partner = partnerById.get(m2oId(it.partner_id)) || {};
      const name = partner.name || m2oName(it.partner_id);
      const key = plainName(name);
      return {
        signRequestId: m2oId(it.sign_request_id),
        name,
        email: it.signer_email || partner.email || "",
        phone: it.sms_number || partner.mobile || partner.phone || "",
        signedAt: odooDate(it.signing_date) || odooDate(req.completion_date),
        document: req.reference || m2oName(req.template_id) || "",
        suggestions: (key ? people.filter((p) => plainName(p.name) === key) : [])
          .slice(0, 5).map((p) => ({ personId: String(p._id), name: p.name || "", tutorCode: p.tutorCode || "", phone: p.phone || p.whatsapp || "" })),
      };
    })
    .sort((a, b) => (b.signedAt?.getTime() || 0) - (a.signedAt?.getTime() || 0));
}

/**
 * The admin's choices: signRequestId → the person ids it belongs to (empty: not
 * a tutor's). A partial tutor who has since registered counts as both records.
 */
export async function loadAgreementLinks() {
  const [{ default: AgreementLink }, { default: PartialTutor }] = await Promise.all([
    import("../models/AgreementLink.js"), import("../models/PartialTutor.js"),
  ]);
  const rows = await AgreementLink.find({}).lean();
  const partials = await PartialTutor.find(
    { _id: { $in: rows.filter((r) => r.source === "partial").map((r) => r.personId) }, registeredTutorId: { $ne: null } },
    { registeredTutorId: 1 },
  ).lean();
  const became = new Map(partials.map((p) => [String(p._id), String(p.registeredTutorId)]));
  return new Map(rows.map((r) => {
    const id = r.personId ? String(r.personId) : "";
    return [r.signRequestId, new Set([id, became.get(id)].filter(Boolean))];
  }));
}

const NONE = { status: "none", signed: false, signedAt: null, sentAt: null, document: "", signRequestId: null };
const time = (d) => (d ? new Date(d).getTime() : null);
function same(a = {}, b) {
  return (a.status || "none") === b.status && !!a.signed === b.signed &&
    time(a.signedAt) === time(b.signedAt) && time(a.sentAt) === time(b.sentAt) &&
    (a.document || "") === b.document && (a.signRequestId ?? null) === b.signRequestId;
}

/**
 * A read-only Odoo reader: asks only for the fields this Odoo has, since they
 * differ between Odoo versions.
 */
export async function makeOdooReader() {
  const { callOdooMethod, getOdooUid } = await import("./whatsappService.js");
  let uid = null;
  return async (model, domain, wanted) => {
    uid ||= await getOdooUid();
    const have = await callOdooMethod(uid, model, "fields_get", [], { attributes: ["type"] });
    const fields = wanted.filter((f) => have[f]);
    return callOdooMethod(uid, model, "search_read", [domain], { fields, context: { active_test: false } });
  };
}

/** Every Odoo Sign signer, with the documents and contacts they belong to. */
export async function readOdooSigners(readOdoo) {
  const items = (await readOdoo("sign.request.item", [], ITEM_FIELDS)) || [];
  const reqIds = [...new Set(items.map((i) => m2oId(i.sign_request_id)).filter(Boolean))];
  const partnerIds = [...new Set(items.map((i) => m2oId(i.partner_id)).filter(Boolean))];
  const requests = reqIds.length ? await readOdoo("sign.request", [["id", "in", reqIds]], REQUEST_FIELDS) : [];
  const partners = partnerIds.length ? await readOdoo("res.partner", [["id", "in", partnerIds]], PARTNER_FIELDS) : [];
  return { items, requests, partners };
}

/** Real MongoDB and Odoo. Loaded only when the sync runs, so tests stay in memory. */
async function defaultDeps() {
  const [{ default: Tutor }, { default: PartialTutor }, { default: SyncState }] = await Promise.all([
    import("../models/Tutor.js"), import("../models/PartialTutor.js"), import("../models/SyncState.js"),
  ]);
  return {
    readOdoo: await makeOdooReader(),
    loadLinks: loadAgreementLinks,
    findTutors: () => Tutor.find({}, { name: 1, tutorCode: 1, phone: 1, whatsapp: 1, email: 1, odooAgreement: 1, agreementConfirmation: 1 }).lean(),
    // Not a profile change, so updatedAt is left alone
    writeAgreements: (ops) => (ops.length ? Tutor.bulkWrite(ops, { ordered: false, timestamps: false }) : null),
    // Partial tutors who completed the registration are covered by their tutor record
    findPartials: () => PartialTutor.find({ registeredTutorId: null }, { name: 1, tutorCode: 1, whatsapp: 1, odooAgreement: 1, agreementConfirmation: 1 }).lean(),
    writePartialAgreements: (ops) => (ops.length ? PartialTutor.bulkWrite(ops, { ordered: false, timestamps: false }) : null),
    setState: (fields) => SyncState.findOneAndUpdate({ key: SYNC_KEY }, fields, { upsert: true }),
    // "Agreement signed" WhatsApp to tutors who have just signed
    confirm: async (people) => (await import("./agreementConfirmation.js")).sendSignedConfirmations(people),
    log: console,
  };
}

let running = false;

/**
 * One sync run.
 * @returns {Promise<{signed:number, sent:number, changed:number, tutors:number, signers:number}>}
 */
export async function syncTutorAgreements(deps) {
  if (running) return { skipped: true };
  running = true;
  const d = deps || (await defaultDeps());
  try {
    await d.setState({ status: "running" });

    const { items, requests, partners } = await readOdooSigners(d.readOdoo);
    const links = d.loadLinks ? await d.loadLinks() : new Map();
    const now = new Date();
    /** The writes for one list of people, and how many signed / are waiting. */
    const latest = []; // everyone with their agreement as it is now, for the confirmations
    const plan = (people, source) => {
      const found = agreementsByTutor({ items, requests, partners, tutors: people, links });
      const ops = [];
      let signed = 0, sent = 0;
      for (const t of people) {
        // Odoo sent back no signers at all: keep what we have rather than wipe it
        const next = found.get(String(t._id)) || (items.length ? NONE : null);
        if (!next) continue;
        if (next.status === "signed") latest.push({ person: { ...t, odooAgreement: next }, source });
        if (next.status === "signed") signed++;
        if (next.status === "sent") sent++;
        if (same(t.odooAgreement, next)) continue;
        ops.push({ updateOne: { filter: { _id: t._id }, update: { $set: { odooAgreement: { ...next, syncedAt: now } } } } });
      }
      return { ops, signed, sent };
    };

    const tutors = await d.findTutors();
    const t = plan(tutors, "tutor");
    await d.writeAgreements(t.ops);

    const partials = d.findPartials ? await d.findPartials() : [];
    const p = plan(partials, "partial");
    if (d.writePartialAgreements) await d.writePartialAgreements(p.ops);

    const signed = t.signed, sent = t.sent;
    await d.setState({ status: "idle", lastSyncAt: now, lastSyncCount: signed, lastError: "" });
    const summary = {
      signed, sent, changed: t.ops.length + p.ops.length, tutors: tutors.length, signers: items.length,
      partialSigned: p.signed, partialSent: p.sent, partials: partials.length,
    };
    if (d.confirm) {
      // A failed confirmation must not fail the sync; it is retried next run
      try {
        summary.confirmations = await d.confirm(latest);
      } catch (err) {
        d.log.error?.(`[AgreementSync] Confirmations failed: ${err.message}`);
        summary.confirmations = { error: err.message };
      }
    }
    d.log.log(`[AgreementSync] ${signed} tutor(s) and ${p.signed} partial tutor(s) signed, ${sent + p.sent} waiting; ${summary.changed} updated (${items.length} Odoo signers).`);
    return summary;
  } catch (err) {
    await d.setState({ status: "error", lastError: err.message }).catch(() => {});
    throw err;
  } finally {
    running = false;
  }
}

/**
 * A tutor's agreement as the Signed Agreements page shows it. Odoo only knows a
 * shared link was sent once the tutor opens it and types their name, so the
 * WhatsApp we sent (`whatsappAt`) makes it "sent" until they sign.
 */
export function shownAgreement(stored, whatsappAt) {
  const a = { ...NONE, ...(stored || {}) };
  if (!whatsappAt || a.status === "signed") return a;
  if (a.sentAt && new Date(a.sentAt) >= new Date(whatsappAt)) return a;
  return { ...a, status: "sent", signed: false, sentAt: new Date(whatsappAt), document: a.status === "sent" ? a.document : "Sent on WhatsApp" };
}

/**
 * Tutors and partial tutors (not registered yet) with the agreement to show.
 * `sends` are the agreements that went out from Panel 2: { personId, createdAt }.
 * One sent to a partial tutor who has since registered counts for their tutor record.
 */
export function withShownAgreements({ tutors, partials, sends }) {
  const became = new Map(partials.filter((p) => p.registeredTutorId).map((p) => [String(p._id), String(p.registeredTutorId)]));
  const sentAt = new Map();
  const note = (id, at) => { if (at && !(new Date(sentAt.get(id) || 0) >= new Date(at))) sentAt.set(id, at); };
  for (const s of sends) note(became.get(String(s.personId)) || String(s.personId), s.createdAt);
  for (const t of tutors) note(String(t._id), t.onboardingMessageSentAt);
  const show = (p) => ({ ...p, odooAgreement: shownAgreement(p.odooAgreement, sentAt.get(String(p._id))) });
  return { tutors: tutors.map(show), partials: partials.filter((p) => !p.registeredTutorId).map(show) };
}

/** The same, read from MongoDB. */
export async function readShownAgreements() {
  const [{ default: Tutor }, { default: PartialTutor }, { default: VerificationSend }] = await Promise.all([
    import("../models/Tutor.js"), import("../models/PartialTutor.js"), import("../models/VerificationSend.js"),
  ]);
  const [tutors, partials, sends] = await Promise.all([
    Tutor.find({}, { name: 1, tutorCode: 1, phone: 1, email: 1, status: 1, onboardingCompleted: 1, onboardingMessageSentAt: 1, odooAgreement: 1 }).lean(),
    PartialTutor.find({}, { name: 1, tutorCode: 1, whatsapp: 1, odooAgreement: 1, registeredTutorId: 1 }).lean(),
    VerificationSend.find({ kind: "agreement", status: "Sent" }, { personId: 1, createdAt: 1 }).lean(),
  ]);
  return withShownAgreements({ tutors, partials, sends });
}

/**
 * Count per agreement status, plus when the last sync ran. byStatus covers
 * registered tutors and partial tutors who have not registered yet together;
 * tutors / partials split them.
 */
export async function agreementSummary() {
  const { default: SyncState } = await import("../models/SyncState.js");
  const [shown, state] = await Promise.all([readShownAgreements(), SyncState.findOne({ key: SYNC_KEY }).lean()]);
  const count = (people) => {
    const c = { signed: 0, sent: 0, refused: 0, cancelled: 0, none: 0 };
    for (const p of people) c[p.odooAgreement.status] = (c[p.odooAgreement.status] || 0) + 1;
    return c;
  };
  const tutors = count(shown.tutors);
  const partials = count(shown.partials);
  const byStatus = Object.fromEntries(Object.keys({ ...tutors, ...partials }).map((k) => [k, (tutors[k] || 0) + (partials[k] || 0)]));
  const total = (c) => Object.values(c).reduce((a, b) => a + b, 0);
  return {
    totalTutors: total(tutors),
    totalPartials: total(partials),
    signed: tutors.signed,
    partialSigned: partials.signed,
    byStatus,
    tutors,
    partials,
    lastSyncAt: state?.lastSyncAt || null,
    syncStatus: state?.status || "never run",
    lastError: state?.lastError || "",
  };
}

export function startAgreementSyncScheduler() {
  console.log(`[AgreementSync] Copying Odoo Sign agreements to tutors every ${SYNC_INTERVAL_MIN} min`);
  const run = () => syncTutorAgreements().catch((err) => console.error("[AgreementSync] Failed:", err.message));
  setTimeout(run, 60_000); // a minute after start-up, after the tutor sync has begun
  setInterval(run, SYNC_INTERVAL_MIN * 60 * 1000);
}
