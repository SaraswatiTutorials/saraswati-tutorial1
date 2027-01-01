import mongoose from "mongoose";

// One opening of the review page (/review, /r/<name>): which link brought the person, and how
// far they came. Sent by frontend/src/utils/reviewFunnel.js.
export const KEEP_DAYS = 400;

const reviewVisitSchema = new mongoose.Schema(
  {
    visit_id: { type: String, required: true, unique: true },
    visitor_id: { type: String, required: true },
    from: { type: String, default: "direct" }, // the name in the link: /r/whatsapp → whatsapp
    device: { type: String, default: "Desktop" },
    inApp: { type: Boolean, default: false }, // opened inside Instagram, Facebook...
    staff: { type: Boolean, default: false }, // a browser that is signed in to the admin panel
    googleAt: Date, // first press of the Google button
    googleClicks: { type: Number, default: 0 },
    accountAt: Date, // asked to choose another Google account
    postedAt: Date, // says the review is posted (their word, Google does not confirm it)
  },
  { timestamps: true }
);

reviewVisitSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_DAYS * 24 * 60 * 60 });

export default mongoose.model("ReviewVisit", reviewVisitSchema);
