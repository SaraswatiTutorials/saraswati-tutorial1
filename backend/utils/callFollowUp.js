/**
 * The admin's phone follow-up on a parent lead: did the call happen, and a
 * special note about the parent. Set from the lead's row and its "Call &
 * Special Note" card on the admin dashboard (PATCH /parent-enquiries/:id/call).
 *
 * The special note is the lead's existing `adminNotes` field. Nothing here
 * messages the parent or touches Odoo — it is the team's own record.
 */

export const CALL_STATUSES = [
  "Not Called",
  "Call Done",
  "Not Picked Up",
  "Call Back Later",
  "Switched Off",
  "Wrong Number",
];

export const NOTE_MAX_LENGTH = 2000;

/** How many past call updates a lead keeps. */
export const CALL_HISTORY_LIMIT = 20;

/**
 * Checks the request body and turns it into a MongoDB update.
 * Only `callStatus` and `adminNotes` are read; anything else is ignored.
 * Returns { update } or { error }.
 */
export function parseCallUpdate(body = {}, by = "", now = new Date()) {
  const set = {};
  let push;

  if (body.callStatus !== undefined) {
    if (!CALL_STATUSES.includes(body.callStatus)) {
      return { error: `Call status must be one of: ${CALL_STATUSES.join(", ")}.` };
    }
    set.callStatus = body.callStatus;
    set.callStatusAt = now;
    set.callStatusBy = by;
    push = {
      callHistory: { $each: [{ status: body.callStatus, at: now, by }], $slice: -CALL_HISTORY_LIMIT },
    };
  }

  if (body.adminNotes !== undefined) {
    if (typeof body.adminNotes !== "string") return { error: "The note must be text." };
    const note = body.adminNotes.trim();
    if (note.length > NOTE_MAX_LENGTH) {
      return { error: `The note is too long (${note.length} characters; ${NOTE_MAX_LENGTH} at most).` };
    }
    set.adminNotes = note;
    set.adminNotesAt = now;
    set.adminNotesBy = by;
  }

  if (Object.keys(set).length === 0) return { error: "There are no changes to save." };
  return { update: push ? { $set: set, $push: push } : { $set: set } };
}
