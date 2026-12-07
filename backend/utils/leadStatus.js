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
