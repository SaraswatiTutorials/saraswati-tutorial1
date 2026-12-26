import mongoose from "mongoose";

// One visit to one page of the website: which sections were on screen, for how long, and
// what was clicked. Sent by frontend/src/utils/pageInteraction.js. What people type is never sent.
export const KEEP_DAYS = 180;

const pageInteractionSchema = new mongoose.Schema(
  {
    view_id: { type: String, required: true, unique: true },
    // Counts up with every update of the same visit, so a late, older update is ignored
    seq: { type: Number, default: 0 },
    visitor_id: { type: String, required: true },
    session_id: { type: String, required: true },
    page: { type: String, required: true },
    prevPage: { type: String, default: "" }, // the page before this one, in the same session
    device: { type: String, default: "Desktop" },
    source: { type: String, default: "Direct Visit" },
    staff: { type: Boolean, default: false }, // a browser that is signed in to the admin panel
    seconds: { type: Number, default: 0 }, // time the page was open and in use
    scroll: { type: Number, default: 0 }, // deepest point, 0 to 100
    clicks: { type: Number, default: 0 },
    contacts: { type: Number, default: 0 }, // clicks on WhatsApp or call
    lastSection: { type: String, default: "" }, // the lowest section reached (its key)
    lastField: { type: String, default: "" }, // the last form box opened (its name only)
    sections: [{ _id: false, key: String, name: String, order: Number, seen: Boolean, seconds: Number, clicks: Number }],
    actions: [{ _id: false, section: String, label: String, kind: String, to: String, count: Number }],
  },
  { timestamps: true }
);

pageInteractionSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_DAYS * 24 * 60 * 60 });
pageInteractionSchema.index({ page: 1, createdAt: -1 });
pageInteractionSchema.index({ prevPage: 1, createdAt: -1 });
pageInteractionSchema.index({ session_id: 1, createdAt: 1 });

export default mongoose.model("PageInteraction", pageInteractionSchema);
