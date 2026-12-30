import mongoose from "mongoose";
import { CALL_STATUSES } from "../utils/callFollowUp.js";
import { LEAD_STATUSES, normalizeLeadStatus } from "../utils/leadStatus.js";

const wardSchema = new mongoose.Schema(
  {
    studentName: {
      type: String,
      required: true,
      trim: true,
    },

    schoolName: {
      type: String,
      required: false,
      trim: true,
    },

    classGrade: {
      type: String,
      required: false,
      trim: true,
    },

    curriculum: {
      type: String,
      required: false,
      trim: true,
    },

    subjectsNeeded: {
      type: [String],
      required: false,
      default: [],
    },

    currentPerformance: {
      type: String,
      default: "",
      trim: true,
    },

    specialNeeds: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

// The day 15 / day 24 reminder to the tutor (utils/tutorDayReminders.js), for the assignment of `assignedAt`
const tutorReminderSchema = new mongoose.Schema(
  { assignedAt: Date, at: Date, tries: Number, result: String, reason: String }, // result: sending / sent / failed
  { _id: false }
);

const parentEnquirySchema = new mongoose.Schema(
  {
    parentName: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    // The parent's WhatsApp number, saved only when it is a different number from
    // `phone`. Every WhatsApp message goes here; empty means it goes to `phone`
    // (utils/tutorNumbers.js: whatsappNumberOf).
    whatsapp: {
      type: String,
      default: "",
      trim: true,
    },

    email: {
      type: String,
      required: false,
      trim: true,
      lowercase: true,
    },


    address: {
      type: String,
      required: false,
      trim: true,
    },

    area: {
      type: String,
      default: "",
      trim: true,
    },

    pincode: {
      type: String,
      default: "",
      trim: true,
    },

    city: {
      type: String,
      default: "",
      trim: true,
    },

    latitude: {
      type: Number,
      default: null,
    },

    longitude: {
      type: Number,
      default: null,
    },

    startTime: {
      type: String,
      default: "",
      trim: true,
    },

    endTime: {
      type: String,
      default: "",
      trim: true,
    },

    preferredMode: {
      type: String,
      required: false,
      trim: true,
    },

    preferredGender: {
      type: String,
      required: false,
      trim: true,
    },

    preferredDays: {
      type: [String],
      required: false,
      default: [],
    },

    preferredTime: {
      type: String,
      required: false,
      trim: true,
    },

     classDuration: {
      type: String,
      default: "",
      trim: true,
    },

    classTimingType: {
      type: String,
      default: "",
      trim: true,
    },

    classTimingSlot: {
      type: String,
      default: "",
      trim: true,
    },

    pricingConsent: {
      type: Boolean,
      default: false,
    },

    wards: {
      type: [wardSchema],
      required: false,
      default: [],
    },

    planType: {
      type: String,
      default: "",
      trim: true,
    },

    // Photo of the student, added by the parent in the parent portal
    studentPhoto: {
      type: String,
      default: "",
      trim: true,
    },

    daysPerWeek: {
      type: Number,
      default: null,
    },

    hoursPerDay: {
      type: Number,
      default: null,
    },

    monthlyFees: {
      type: Number,
      default: null,
    },

    siblingDiscount: {
      type: Number,
      default: 0,
    },

    siblingConcessionPercent: {
      type: Number,
      default: 0,
    },

    totalBaseFee: {
      type: Number,
      default: null,
    },

    studentFees: {
      type: [Number],
      default: [],
    },

    finalPrice: {
      type: Number,
      default: null,
    },

    odooLeadId: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    requirementId: {
      type: String,
      default: "",
    },

    websiteStudentId: {
      type: String,
      default: "",
      trim: true,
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

    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "New Lead",
      set: normalizeLeadStatus, // Won -> Enrolled, Lost -> Rejected (utils/leadStatus.js)
    },

    // The "special note" on the admin dashboard (utils/callFollowUp.js).
    adminNotes: {
      type: String,
      default: "",
    },
    adminNotesAt: { type: Date, default: null },
    adminNotesBy: { type: String, default: "" },

    // Phone follow-up, set by the admin from the dashboard (utils/callFollowUp.js).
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

    nextFollowUpDate: {
      type: String,
      default: "",
    },

    assignedTutor: {
      type: String,
      default: "",
    },

    assignedTutorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tutor",
      default: null,
    },

    // When the current tutor was assigned: the monthly billing cycle starts here
    // (utils/billingCycle.js). Set by the save hook below.
    tutorAssignedAt: {
      type: Date,
      default: null,
    },

    // Set when an admin moves the next billing date: the billing month in progress runs from
    // startDate to nextBillingDate ("YYYY-MM-DD"), then monthly from there. A new tutor clears it.
    billingOverride: {
      type: new mongoose.Schema({ startDate: String, nextBillingDate: String }, { _id: false }),
      default: null,
    },

    tutorReminder15: { type: tutorReminderSchema, default: null },
    tutorReminder24: { type: tutorReminderSchema, default: null },

    demoDate: {
      type: String,
      default: "",
    },

    demoTime: {
      type: String,
      default: "",
    },

    feesFinalized: {
      type: Boolean,
      default: false,
    },

    finalFees: {
      type: Number,
      default: null,
    },

    lostReason: {
      type: String,
      default: "",
    },

    totalClasses: {
      type: Number,
      default: null,
    },

    completedClasses: {
      type: Number,
      default: 0,
    },

    currentPackageCycle: {
      type: Number,
      default: 1,
    },

    packageStatus: {
      type: String,
      enum: ["active", "completed"],
      default: "active",
    },

    packageHistory: {
      type: [
        {
          cycle: Number,
          totalClasses: Number,
          completedClasses: Number,
          completedAt: Date,
          // Set when a fully completed cycle auto-starts the next one, until the renewal reminder goes out
          renewalReminderPending: Boolean,
        },
      ],
      default: [],
    },

    packageAlertSentForTotal: {
      type: Number,
      default: 0,
    },

    renewalReminderSentForTotal: {
      type: Number,
      default: 0,
    },

    classSchedule: {
      type: String,
      default: "",
    },

    lastReminderSentDate: {
      type: String,
      default: "",
    },

    // Date ("YYYY-MM-DD", India time) the tutor was last warned about missing two classes in a row
    missWarningSentDate: {
      type: String,
      default: "",
    },

    odooSyncStatus: {
      type: String,
      enum: ["synced", "failed", "pending", "retrying"],
      default: "pending",
    },

    odooSyncError: {
      type: String,
      default: "",
    },

    odooLastSyncAt: {
      type: Date,
      default: null,
    },

    // Admin "delete" archives the enquiry instead of erasing it, so it can be restored
    archived: {
      type: Boolean,
      default: false,
    },

    archivedAt: {
      type: Date,
      default: null,
    },

    archivedBy: {
      type: String,
      default: "",
    },

    // Set when an admin removes the tutor. Also keeps the automatic top-3 message
    // from going to this parent: an admin is now handling the choice of tutor.
    tutorUnassignedAt: {
      type: Date,
      default: null,
    },

    tutorUnassignedFrom: {
      type: String,
      default: "",
    },

    tutorUnassignedBy: {
      type: String,
      default: "",
    },

    // The last time an admin sent this parent the Terms & Conditions template
    // from the admin dashboard, and who sent it.
    termsSentAt: {
      type: Date,
      default: null,
    },

    termsSentBy: {
      type: String,
      default: "",
    },

    // The last "demo assigned" WhatsApp an admin sent by hand from the admin
    // panel (Search Tutor → Assign Demo), per recipient, and who sent it.
    demoNoticeTutorSentAt: {
      type: Date,
      default: null,
    },

    demoNoticeParentSentAt: {
      type: Date,
      default: null,
    },

    demoNoticeSentBy: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Archived enquiries are left out of every query, as if deleted, unless the query
// filters on `archived` itself or sets { includeArchived: true }
export function hideArchived() {
  if (this.getOptions().includeArchived) return;
  if (Object.prototype.hasOwnProperty.call(this.getFilter(), "archived")) return;
  this.where({ archived: { $ne: true } });
}

export function hideArchivedInAggregate() {
  if (this.options?.includeArchived) return;
  const first = this.pipeline()[0];
  if (first?.$match && Object.prototype.hasOwnProperty.call(first.$match, "archived")) return;
  this.pipeline().unshift({ $match: { archived: { $ne: true } } });
}

parentEnquirySchema.pre(
  ["find", "findOne", "countDocuments", "distinct", "findOneAndUpdate", "updateOne", "updateMany"],
  { query: true, document: false },
  hideArchived
);
parentEnquirySchema.pre("aggregate", hideArchivedInAggregate);

// A lead saved before Won/Lost were merged still loads with the old name;
// rename it on its next save so it passes the status list.
parentEnquirySchema.pre("validate", function () {
  const merged = normalizeLeadStatus(this.status);
  if (merged !== this.status) this.status = merged;
});

// A new tutor starts a new billing cycle; removing the tutor ends it
parentEnquirySchema.pre("save", function () {
  if (this.isModified("assignedTutorId")) {
    this.tutorAssignedAt = this.assignedTutorId ? new Date() : null;
    this.billingOverride = null;
  }
});

// Indexing for scalability and performance
parentEnquirySchema.index({ assignedTutor: 1 });
parentEnquirySchema.index({ assignedTutorId: 1 });
parentEnquirySchema.index({ status: 1 });
parentEnquirySchema.index({ createdAt: -1 });

// Synchronized Schema
export default mongoose.model("ParentEnquiry", parentEnquirySchema);