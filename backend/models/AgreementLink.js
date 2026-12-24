import mongoose from "mongoose";

/**
 * AgreementLink — an admin's decision about a signed agreement in Odoo Sign
 * that matched no tutor by email or phone (the shared link lets a tutor type
 * any email). Either whose it is, or that it is not a tutor's (personId null).
 * Read by utils/agreementSync.js on every run, so the decision is permanent.
 */
const agreementLinkSchema = new mongoose.Schema(
  {
    signRequestId: { type: Number, required: true, unique: true },
    personId: { type: mongoose.Schema.Types.ObjectId, default: null },
    source: { type: String, enum: ["tutor", "partial", ""], default: "" },
    tutorCode: { type: String, default: "", trim: true },
    by: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export default mongoose.model("AgreementLink", agreementLinkSchema);
