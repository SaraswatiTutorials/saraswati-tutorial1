// Which number a tutor or a parent is messaged on.
//
// A registered tutor gives a phone number and a WhatsApp number, and so does a
// parent (ParentEnquiry.whatsapp, saved only when it differs from the phone).
// For most they are the same; for some they are not. WhatsApp messages go to
// the WhatsApp number, and to the phone number only when no WhatsApp number
// was given.
//
// The short (partial) tutor form asks for one number. Some people typed their
// phone number there and later registered in full with a separate WhatsApp
// number. A message sent to the short-form number then reaches nobody: one
// tutor's invites bounced that way on 23 Nov 2026. So when the same person
// also has a full registration, its WhatsApp number is the one used.
import { phonePattern } from "./loginMatch.js";

const last10 = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };

/** WhatsApp number first, phone number only when there is none. For a tutor or a parent enquiry. */
export const whatsappNumberOf = (person) => String(person?.whatsapp || person?.phone || "").trim();

/**
 * A parent's WhatsApp number as it is saved: the number when it is a different
 * one from their phone, "" when it is blank or the same number. Kept empty for
 * "the same" so that correcting the phone number later corrects both.
 */
export function separateWhatsappNumber(whatsapp, phone) {
  const number = String(whatsapp || "").trim();
  return last10(number) && last10(number) !== last10(phone) ? number : "";
}

async function findTutorsInDb(query) {
  const { default: Tutor } = await import("../models/Tutor.js");
  return Tutor.find(query, { phone: 1, whatsapp: 1, status: 1 }).lean();
}

/**
 * The number to message somebody known only from the short form.
 *
 * @param {{ whatsapp?: string }} partial  the short-form entry
 * @param {{ findTutors?: (query: object) => Promise<Array<{phone?: string, whatsapp?: string, status?: string}>> }} [deps]
 * @returns {Promise<string>} the WhatsApp number of the registered tutor with
 *   the same number, when they gave a different one; otherwise the entry's own.
 */
export async function whatsappNumberForPartial(partial, { findTutors = findTutorsInDb } = {}) {
  const own = String(partial?.whatsapp || "").trim();
  const pattern = phonePattern(own);
  if (!pattern) return own;

  let tutors = [];
  try {
    tutors = (await findTutors({ $or: [{ phone: pattern }, { whatsapp: pattern }] })) || [];
  } catch (err) {
    // The entry's own number is still a number to try; a failed lookup must not stop the send.
    console.warn(`[TutorNumbers] Could not look for a registered tutor with the same number: ${err.message}`);
    return own;
  }

  // Somebody who registered with this number as their WhatsApp number: it is right as it is.
  if (tutors.some((t) => last10(t.whatsapp) === last10(own))) return own;
  const other = tutors.filter((t) => last10(t.whatsapp) && last10(t.phone) === last10(own));
  const best = other.find((t) => t.status === "approved") || other[0];
  return best ? String(best.whatsapp).trim() : own;
}
