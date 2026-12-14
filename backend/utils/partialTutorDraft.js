// Unfinished partial tutor forms: what is saved while a tutor types, and how the
// admin sees it. Kept apart from the route so it can be tested without a database.
import { EXPERIENCE_OPTIONS, OCCUPATION_OPTIONS } from "./partialTutorValidation.js";

const DRAFT_ID = /^[A-Za-z0-9_-]{16,64}$/;

const clip = (value, max) =>
  (typeof value === "string" || typeof value === "number" ? String(value) : "").trim().slice(0, max);

const coordinate = (value, limit) => {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
};

const isNumber = (whatsapp) => /^\d{10}$/.test(whatsapp || "");

/**
 * What the form sent, cleaned. Nothing is required: a half-typed name is saved.
 * Returns { draftId, value }, { draftId, empty: true } when nothing is filled in,
 * or { error }.
 */
export function cleanPartialDraft(body = {}) {
  const draftId = clip(body?.draftId, 80);
  if (!DRAFT_ID.test(draftId)) return { error: "Invalid draft id" };

  const loc = body.location && typeof body.location === "object" ? body.location : {};
  const latitude = coordinate(loc.latitude, 90);
  const longitude = coordinate(loc.longitude, 180);
  const pinned = latitude != null && longitude != null;

  const value = {
    name: clip(body.name, 100),
    whatsapp: clip(body.whatsapp, 20).replace(/\D/g, "").slice(0, 10),
    experience: EXPERIENCE_OPTIONS.includes(body.experience) ? body.experience : "",
    occupation: OCCUPATION_OPTIONS.includes(body.occupation) ? body.occupation : "",
    location: {
      latitude: pinned ? latitude : null,
      longitude: pinned ? longitude : null,
      city: clip(loc.city, 50),
      area: clip(loc.area, 100),
      pincode: clip(loc.pincode, 10),
      placeLabel: clip(loc.placeLabel, 200),
      houseDetails: clip(loc.houseDetails, 200),
      fullAddress: clip(loc.fullAddress, 400),
      saved: pinned && loc.saved === true,
    },
    consent: body.consent === true,
  };

  const empty =
    !value.name && !value.whatsapp && !value.experience && !value.occupation &&
    !pinned && !value.location.houseDetails && !value.consent;
  return empty ? { draftId, empty: true } : { draftId, value };
}

const hasLocation = (loc) => loc?.latitude != null && loc?.longitude != null;

/** The form's questions in order, with what was entered and whether it is complete. */
export function draftFields(draft = {}) {
  const loc = draft.location || {};
  const place = loc.placeLabel || [loc.area, loc.city].filter(Boolean).join(", ");
  const digits = (draft.whatsapp || "").length;
  const locationNote = hasLocation(loc)
    ? loc.saved
      ? (loc.houseDetails || "").length >= 3 ? "" : "House details missing"
      : "Chosen on the map, but not saved by the tutor"
    : loc.houseDetails ? "No place chosen on the map" : "";

  return [
    { key: "name", label: "Full name", value: draft.name || "", complete: (draft.name || "").length >= 3, note: "" },
    {
      key: "whatsapp", label: "WhatsApp number", value: draft.whatsapp || "", complete: isNumber(draft.whatsapp),
      note: digits > 0 && digits < 10 ? `Only ${digits} of 10 digits typed` : "",
    },
    { key: "experience", label: "Teaching experience", value: draft.experience || "", complete: Boolean(draft.experience), note: "" },
    { key: "occupation", label: "Current occupation", value: draft.occupation || "", complete: Boolean(draft.occupation), note: "" },
    {
      key: "location", label: "Location",
      value: [loc.houseDetails, place, loc.pincode && `PIN ${loc.pincode}`].filter(Boolean).join(", "),
      complete: hasLocation(loc) && loc.saved === true && (loc.houseDetails || "").length >= 3,
      note: locationNote,
    },
    { key: "consent", label: "Consent", value: draft.consent ? "Ticked" : "", complete: draft.consent === true, note: "" },
  ];
}

/** "Stopped at": the first question they had not completed. */
export function stoppedAt(fields) {
  const next = fields.find((f) => !f.complete);
  return next ? next.label : "Filled in everything, but did not press Submit";
}

// The newest entry, with anything it lacks taken from the same person's older one
function fillGaps(newest, older) {
  const merged = { ...newest, createdAt: older.createdAt < newest.createdAt ? older.createdAt : newest.createdAt };
  for (const key of ["name", "experience", "occupation"]) if (!merged[key]) merged[key] = older[key];
  if (!hasLocation(merged.location) && hasLocation(older.location)) merged.location = older.location;
  return merged;
}

/**
 * One row per person, newest first. The same number started on a phone and then on
 * a laptop is one person; a draft without a full number can't be matched, so it
 * stays on its own.
 */
export function onePerPerson(drafts) {
  const rows = [];
  const byNumber = new Map();
  for (const draft of [...drafts].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))) {
    const at = isNumber(draft.whatsapp) ? byNumber.get(draft.whatsapp) : undefined;
    if (at !== undefined) {
      rows[at] = fillGaps(rows[at], draft);
      continue;
    }
    if (isNumber(draft.whatsapp)) byNumber.set(draft.whatsapp, rows.length);
    rows.push(draft);
  }
  return rows;
}

const last10 = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
};

/**
 * The admin's list. `accounts` are the tutors and partial sign-ups we have
 * ({ tutorCode, phone, whatsapp, createdAt }). Somebody whose account was made after
 * they began this form has finished signing up, so they are left out. Somebody who
 * already had one stays, marked with it.
 */
export function incompleteForms(drafts, accounts = []) {
  const accountsByNumber = new Map();
  for (const account of accounts) {
    for (const number of new Set([last10(account.phone), last10(account.whatsapp)])) {
      if (number) accountsByNumber.set(number, [...(accountsByNumber.get(number) || []), account]);
    }
  }

  return onePerPerson(drafts).flatMap((draft) => {
    const theirs = isNumber(draft.whatsapp) ? accountsByNumber.get(draft.whatsapp) || [] : [];
    if (theirs.some((a) => new Date(a.createdAt) >= new Date(draft.createdAt))) return [];
    const fields = draftFields(draft);
    const steps = fields.filter((f) => f.key !== "consent");
    return [{
      _id: draft._id,
      name: draft.name || "",
      whatsapp: draft.whatsapp || "",
      location: draft.location || {},
      fields,
      completed: steps.filter((f) => f.complete).length,
      total: steps.length,
      stoppedAt: stoppedAt(fields),
      alreadyTutor: theirs.length > 0,
      tutorCode: theirs.map((a) => a.tutorCode).find(Boolean) || "",
      startedAt: draft.createdAt,
      updatedAt: draft.updatedAt,
    }];
  });
}
