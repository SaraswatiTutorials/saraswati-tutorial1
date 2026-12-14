/**
 * A tutor taking a student's regular classes is approved by themselves: their
 * student is Enrolled, so the team has already checked and chosen them. Until
 * then their profile waited on "pending" and left them out of the shortlists.
 *
 * Run every minute by reminderScheduler.js rather than at each place a tutor can
 * be assigned (dashboard, Panel 2, a stage change, a partial tutor finishing
 * their profile), so none of them can be missed.
 *
 * Once per tutor: an admin who puts them back to pending afterwards has the last
 * word. A rejected tutor is never approved here, and a partial tutor has no full
 * profile to approve yet. Approved tutors show on the website. Nobody is messaged.
 */
export async function approveTeachingTutors(deps) {
  const d = deps || (await defaultDeps());
  const ids = await d.tutorsOfEnrolledStudents();
  const approved = [];
  for (const tutor of ids.length ? await d.waitingTutors(ids) : []) {
    if (await d.approve(tutor._id)) approved.push(tutor.tutorCode || String(tutor._id));
  }
  if (approved.length) console.log(`[Tutor Approval] Approved, as their student is enrolled: ${approved.join(", ")}`);
  return approved;
}

async function defaultDeps() {
  const [{ default: Tutor }, { default: ParentEnquiry }] = await Promise.all([
    import("../models/Tutor.js"), import("../models/ParentEnquiry.js"),
  ]);
  const waiting = { status: "pending", autoApprovedAt: null };
  return {
    tutorsOfEnrolledStudents: async () => (await ParentEnquiry.distinct("assignedTutorId", { status: { $in: ["Enrolled", "Won"] } })).filter(Boolean),
    waitingTutors: (ids) => Tutor.find({ _id: { $in: ids }, ...waiting }, { tutorCode: 1 }).lean(),
    approve: async (id) => (await Tutor.updateOne({ _id: id, ...waiting }, { $set: { status: "approved", autoApprovedAt: new Date() } })).modifiedCount === 1,
  };
}
