// The stages a parent lead can be in, in pipeline order. The admin
// dashboard's list (frontend/src/pages/AdminDashboard.jsx) must match.
//
// "Won" and "Lost" meant the same as "Enrolled" and "Rejected", so they were
// merged into those (7 Dec 2026). A lead still saved as Won or Lost, or a
// request that sends one, is read as Enrolled or Rejected.
export const LEAD_STATUSES = [
  "New Lead",
  "Lead Posted",
  "Fees Finalized",
  "Demo Scheduled",
  "Demo Cancelled",
  "Feedback Pending",
  "Enrolled",
  "Rejected",
];

export const MERGED_STATUSES = { Won: "Enrolled", Lost: "Rejected" };

export function normalizeLeadStatus(status) {
  return MERGED_STATUSES[status] || status;
}

export const LOST_REASON_MAX = 2000;

/**
 * A lead is only marked Rejected with a note saying why (its lostReason).
 * `body` is the dashboard's request, `current` the lead as saved.
 * Returns { lostReason } to save (undefined: leave it), or { error }.
 */
export function rejectionCheck(body = {}, current = {}) {
  const typed = body.lostReason === undefined || body.lostReason === null ? undefined : String(body.lostReason).trim().slice(0, LOST_REASON_MAX);
  const rejecting = normalizeLeadStatus(body.status) === "Rejected";
  const alreadyRejected = normalizeLeadStatus(current.status) === "Rejected";
  if (rejecting && !alreadyRejected && !typed && !String(current.lostReason || "").trim()) {
    return { error: "Write why this lead is lost before marking it Rejected." };
  }
  return { lostReason: typed };
}
