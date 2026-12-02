import mongoose from "mongoose";

export const PARTIAL_TUTOR_STATUSES = ["new", "contacted", "registered"];

// Short tutor sign-up from the partial form page (name, WhatsApp, location, experience, occupation).
// A visitor who stops here is still a lead: the admin can call them and move them along.
const partialTutorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    whatsapp: { type: String, required: true, trim: true },

    // TUT0001-style ID from the same numbering as fully registered tutors (see
    // utils/tutorCodes.js). Also what they log in to the tutor portal with.
    tutorCode: { type: String, default: "", trim: true },
    // Profile photo, added from the tutor portal after logging in
    photo: { type: String, default: "" },

    experience: { type: String, default: "", trim: true },
    occupation: { type: String, default: "", trim: true },

    location: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      city: { type: String, default: "", trim: true },
      area: { type: String, default: "", trim: true },
      pincode: { type: String, default: "", trim: true },
      placeLabel: { type: String, default: "", trim: true },
      houseDetails: { type: String, default: "", trim: true },
      fullAddress: { type: String, default: "", trim: true },
    },

    // Consent checkbox on the form: the exact wording the tutor agreed to, and when
    consent: {
      accepted: { type: Boolean, default: false },
      text: { type: String, default: "" },
      acceptedAt: { type: Date, default: null },
    },

    status: {
      type: String,
      enum: PARTIAL_TUTOR_STATUSES,
      default: "new",
      index: true,
    },

    // Set when they completed the full registration from the tutor portal:
    // the tutors record they became, and when
    registeredTutorId: { type: mongoose.Schema.Types.ObjectId, ref: "Tutor", default: null },
    registeredAt: { type: Date, default: null },

    // Made by Panel 2's "Demo send" page to show the login + agreement messages
    // on a test number. Never shortlisted for a real enquiry.
    isDemo: { type: Boolean, default: false },

    // Their agreement in Odoo Sign, copied by utils/agreementSync.js (same
    // shape as Tutor.odooAgreement). Only kept while they have not registered.
    odooAgreement: {
      status: { type: String, default: "none" },
      signed: { type: Boolean, default: false },
      signedAt: { type: Date, default: null },
      sentAt: { type: Date, default: null },
      document: { type: String, default: "" },
      signRequestId: { type: Number, default: null },
      syncedAt: { type: Date, default: null },
    },

    // "Agreement signed" WhatsApp confirmation (utils/agreementConfirmation.js).
    // Kept outside odooAgreement so the agreement sync never overwrites it.
    agreementConfirmation: {
      signRequestId: { type: Number, default: null }, // the sign request it was for
      sentAt: { type: Date, default: null },
      attempts: { type: Number, default: 0 },
      lastAttemptAt: { type: Date, default: null },
      lastError: { type: String, default: "" },
      whatsappMessageId: { type: String, default: "" },
    },

    ipAddress: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  { timestamps: true }
);

// No two partial tutors ever share a tutor ID. Entries still waiting for
// theirs (an empty ID) are left out of the rule.
partialTutorSchema.index(
  { tutorCode: 1 },
  { unique: true, partialFilterExpression: { tutorCode: { $gt: "" } } }
);

export default mongoose.model("PartialTutor", partialTutorSchema);
