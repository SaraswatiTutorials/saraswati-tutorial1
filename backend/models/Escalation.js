import mongoose from "mongoose";

/**
 * One thing a person has to look at, on Panel 2's WhatsApp → Human escalation
 * page (utils/escalations.js fills it):
 *   bounce    a WhatsApp message that did not reach somebody
 *   issue     a problem reported with the website's feedback button
 *   feedback  a parent's answers about a tutor after the demo
 * `key` is what it is about, so the same thing is never listed twice.
 */
const escalationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // "bounce:<odoo id>", "issue:<id>", "feedback:<id>"
    kind: { type: String, enum: ["bounce", "issue", "feedback"], required: true },

    name: { type: String, default: "" },
    phone: { type: String, default: "" }, // 10 digits when it is a mobile number
    who: { type: String, default: "" }, // "parent", "tutor", "team" or "" (nobody we know)
    requirementId: { type: String, default: "" },

    title: { type: String, default: "" },
    detail: { type: String, default: "" },
    urgent: { type: Boolean, default: false },
    at: { type: Date, required: true }, // when it happened (a bounce: the latest one)

    // Bounces: every message of the same template to the same number that did not arrive
    template: { type: String, default: "" },
    templateId: { type: Number, default: null },
    code: { type: String, default: "" }, // WhatsApp's error number
    messageIds: { type: [Number], default: [] }, // Odoo whatsapp.message ids
    tries: [{ _id: false, id: Number, at: Date, state: String }], // each of them, and the later one that arrived

    status: { type: String, enum: ["open", "working", "done"], default: "open" },
    statusAt: { type: Date, default: null },
    solvedBy: { type: String, default: "" }, // "team", or "auto" when a later message reached them
    note: { type: String, default: "" },
    history: [{ _id: false, at: Date, status: String, note: String, by: String }],
  },
  { timestamps: true, collection: "whatsapp_escalations" }
);

escalationSchema.index({ status: 1, kind: 1, at: -1 });
escalationSchema.index({ messageIds: 1 });

export default mongoose.model("Escalation", escalationSchema);
