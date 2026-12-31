import mongoose from "mongoose";

/**
 * A person on the "Tutor verification" page (utils/verificationFlow.js):
 * imported from Excel, or a tutor who submitted the full registration form. One row per WhatsApp number, so importing the
 * same list twice never messages anybody twice.
 */
const verificationContactSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true }, // 10 digits
    name: { type: String, default: "" },
    file: { type: String, default: "" }, // the Excel file it came from, or "Full registration form"

    // The first message: new (not sent yet) → queued → sent / failed
    first: { type: String, enum: ["new", "queued", "sent", "failed"], default: "new", index: true },

    // The latest message sent to them
    template: { type: String, default: "" }, // key in TEMPLATES
    sendStatus: { type: String, default: "" }, // Sent / Failed
    failureReason: { type: String, default: "" },
    messageId: { type: String, default: "" }, // Odoo whatsapp.message id
    sentAt: { type: Date, default: null },

    // The latest button they tapped, and everything they tapped
    outcome: { type: String, default: "", index: true }, // key in OUTCOMES
    lastButton: { type: String, default: "" },
    lastButtonAt: { type: Date, default: null },
    taps: [{ _id: false, at: Date, button: String, on: String, next: String }],

    // The ₹500, once Razorpay confirmed it (utils/razorpayPayments.js)
    paidAt: { type: Date, default: null },
    paymentId: { type: String, default: "" },

    // Something they wrote in answer to one of the messages
    lastText: { type: String, default: "" },
    lastTextAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "verification_flow_contacts" }
);

export default mongoose.model("VerificationContact", verificationContactSchema);
