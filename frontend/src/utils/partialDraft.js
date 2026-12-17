// The partial tutor form while it is being filled in: what is kept on this device
// (so a tutor who comes back carries on) and what the admin's "Incomplete" list gets.
import { API_BASE } from "../config";

const KEY = "partialTutorDraft";
const KEEP_FOR = 30 * 24 * 60 * 60 * 1000; // the server forgets a draft after 30 days too

/** A name for this form that nobody can guess: it is the only key to the saved draft. */
export function newDraftId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** What this device kept from last time: { draftId, form, pending }, or null. */
export function readSavedForm() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved?.draftId || !saved.form || Date.now() - saved.savedAt > KEEP_FOR) return null;
    return saved;
  } catch {
    return null;
  }
}

/** Consent is left out: it is ticked afresh each time. */
export function keepForm(draftId, { consent: _consent, ...form }, pending) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ draftId, form, pending, savedAt: Date.now() }));
  } catch {
    // Private mode or full storage: the draft still reaches the server
  }
}

export function forgetForm() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept
  }
}

/** The answers so far. `pending` is a spot chosen on the map but not saved yet. */
export function draftOf(form, pending) {
  return {
    name: form.name.trim(),
    whatsapp: form.whatsapp,
    experience: form.experience,
    occupation: form.occupation,
    location: form.location ? { ...form.location, saved: true } : pending ? { ...pending, saved: false } : null,
    consent: form.consent,
  };
}

export const isBlank = (draft) =>
  !draft.name && !draft.whatsapp && !draft.experience && !draft.occupation && !draft.consent &&
  draft.location?.latitude == null && !draft.location?.houseDetails;

/** Never throws; answers whether it was saved. `keepalive` lets it finish while the page closes. */
export async function sendDraft(draftId, draft, { keepalive = false } = {}) {
  try {
    const res = await fetch(`${API_BASE}/partial-tutors/draft`, {
      method: "POST",
      keepalive,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId, ...draft }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// The tutor sign-in page hands the number it was given to this form, when that number has
// no account. It goes through this tab's sessionStorage, not the page address, so it never
// reaches analytics or ad tools.
const SIGN_UP_PHONE = "partialSignUpPhone";

/** Called when "Sign up" is clicked: phone is 10 digits, or "" for none. */
export function handOverPhone(phone) {
  try {
    if (phone) sessionStorage.setItem(SIGN_UP_PHONE, phone);
    else sessionStorage.removeItem(SIGN_UP_PHONE);
  } catch {
    // The tutor types the number on the form instead
  }
}

/** The number handed over, or "". */
export function handedOverPhone() {
  try {
    return sessionStorage.getItem(SIGN_UP_PHONE) || "";
  } catch {
    return "";
  }
}

export const forgetHandedOverPhone = () => handOverPhone("");
