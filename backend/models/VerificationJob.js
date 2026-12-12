import mongoose from "mongoose";

/**
 * One message of the tutor verification flow: waiting to go, or sent
 * (utils/verificationFlow.js). `key` is unique, so one button tap, or one
 * press of "Send first message", can never make two messages.
 */
const verificationJobSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: "VerificationContact", required: true, index: true },
    phone: { type: String, required: true },
    template: { type: String, required: true }, // key in TEMPLATES
    kind: { type: String, enum: ["first", "reply", "manual"], required: true },
    priority: { type: Number, default: 1 }, // 0 = someone is waiting for it, 1 = first messages

    button: { type: String, default: "" }, // the tap this answers
    onMessageId: { type: String, default: "" }, // the message that button was on
    tappedAt: { type: Date, default: null },

    status: { type: String, enum: ["queued", "sending", "sent", "failed"], default: "queued" },
    startedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    messageId: { type: String, default: "", index: true }, // Odoo whatsapp.message id
    failureReason: { type: String, default: "" },
  },
  { timestamps: true, collection: "verification_flow_jobs" }
);

verificationJobSchema.index({ status: 1, priority: 1, createdAt: 1 });

export default mongoose.model("VerificationJob", verificationJobSchema);
