import mongoose from "mongoose";

/**
 * A payment Razorpay told us about (utils/razorpayPayments.js): ₹500 ones, and
 * any other amount paid from the number of somebody on the verification list.
 * `paymentId` is unique, so a webhook that comes twice is one payment.
 */
const razorpayPaymentSchema = new mongoose.Schema(
  {
    paymentId: { type: String, required: true, unique: true }, // pay_…
    amount: { type: Number, required: true }, // paise
    currency: { type: String, default: "INR" },
    phone: { type: String, default: "" }, // 10 digits, as the payer typed it at Razorpay
    email: { type: String, default: "" },
    method: { type: String, default: "" },
    paidAt: { type: Date, default: null },

    // matched: that tutor is marked paid. The others wait for the team.
    status: { type: String, enum: ["matched", "unmatched", "other_amount", "paid_twice"], default: "unmatched", index: true },
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: "VerificationContact", default: null },
    matchedBy: { type: String, default: "" }, // phone / hand
    alertedAt: { type: Date, default: null }, // when the admin was told on WhatsApp
  },
  { timestamps: true, collection: "razorpay_payments" }
);

export default mongoose.model("RazorpayPayment", razorpayPaymentSchema);
