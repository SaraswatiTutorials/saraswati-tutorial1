import mongoose from "mongoose";

// One WhatsApp template send that is watched for a bounce, with what is
// needed to send it again (utils/bounceResend.js).
const bounceWatchSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true },
    templateName: { type: String, default: "" },
    templateLang: { type: String, default: "en" },
    templateId: { type: Number, default: null },
    templateVars: { type: mongoose.Schema.Types.Mixed, default: {} },
    resId: { type: Number, default: null },
    headerImageUrl: { type: String, default: "" },
    headerAttachmentId: { type: Number, default: null }, // a document header, e.g. a signed agreement PDF
    messageBody: { type: String, default: "" },

    // watching: the latest send has not settled yet
    // delivered: it reached the phone (delivered, read or replied)
    // gave_up: it bounced on every one of the allowed sends
    // failed: Odoo marked it Failed, not Bounced, so it is not resent
    // expired: no answer from WhatsApp within a day
    state: {
      type: String,
      enum: ["watching", "delivered", "gave_up", "failed", "expired"],
      default: "watching",
    },
    sends: { type: Number, default: 1 }, // how many times it has been sent, the first included
    messageId: { type: String, default: "" }, // Odoo whatsapp.message id of the latest send
    lastSentAt: { type: Date, default: Date.now },
    lastReason: { type: String, default: "" }, // the latest bounce reason from WhatsApp
    history: [
      {
        _id: false,
        at: Date,
        messageId: String,
        outcome: String, // "sent", "bounced", "send failed: …"
        reason: String,
      },
    ],
  },
  { timestamps: true }
);

bounceWatchSchema.index({ state: 1, lastSentAt: 1 });
bounceWatchSchema.index({ "history.messageId": 1 }); // "was this bounce sent again?" (utils/escalations.js)

export default mongoose.model("BounceWatch", bounceWatchSchema);
