import mongoose from "mongoose";

// The partial tutor form while it is still being filled in. Saved from the first
// field on, so a tutor who leaves at any point still shows in the admin's
// Partial Forms → Incomplete list. Deleted once they submit (see
// routes/partialTutorRoutes.js), and by itself after 30 days without a change.
const partialTutorDraftSchema = new mongoose.Schema(
  {
    // Made by the browser, so one person's entries stay one draft even before
    // they have typed a number
    draftId: { type: String, required: true, unique: true, trim: true },

    name: { type: String, default: "", trim: true },
    // As far as they got: may be fewer than 10 digits
    whatsapp: { type: String, default: "", trim: true, index: true },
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
      // false: chosen on the map, but they left before pressing "Save location"
      saved: { type: Boolean, default: false },
    },

    consent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Same life as an unfinished full registration (TutorRegistrationDraft)
partialTutorDraftSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.model("PartialTutorDraft", partialTutorDraftSchema);
