import mongoose from "mongoose";
import { CALL_STATUSES } from "../utils/callFollowUp.js";

const parentEnquiryDraftSchema = new mongoose.Schema(
  {
    emailOrPhone: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    stepReached: {
      type: Number,
      default: 1,
    },
    formData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    geoInfo: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: "",
    },
    visitor_id: {
      type: String,
      default: "",
    },
    session_id: {
      type: String,
      default: "",
    },
    utm_source: {
      type: String,
      default: "",
    },
    utm_medium: {
      type: String,
      default: "",
    },
    utm_campaign: {
      type: String,
      default: "",
    },
    utm_content: {
      type: String,
      default: "",
    },
    utm_term: {
      type: String,
      default: "",
    },
    // When the admin was WhatsApped that this parent left on step 3 (utils/draftAlertScheduler.js)
    draftAlertSentAt: {
      type: Date,
      default: null,
    },
    draftAlertError: {
      type: String,
      default: "",
    },

    // The team's phone follow-up on this half-filled form, set from the admin
    // dashboard (utils/callFollowUp.js). Saved without touching updatedAt, which
    // stays the parent's last activity on the form.
    callStatus: {
      type: String,
      enum: CALL_STATUSES,
      default: "Not Called",
    },
    callStatusAt: { type: Date, default: null },
    callStatusBy: { type: String, default: "" },
    callHistory: {
      type: [
        {
          _id: false,
          status: { type: String, enum: CALL_STATUSES },
          at: Date,
          by: String,
        },
      ],
      default: [],
    },
    adminNotes: { type: String, default: "" },
    adminNotesAt: { type: Date, default: null },
    adminNotesBy: { type: String, default: "" },

    // Set when an admin marks the draft resolved: it then lists under "Resolved"
    // instead of "Incomplete Drafts". Cleared when the parent comes back to the form.
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("ParentEnquiryDraft", parentEnquiryDraftSchema);
