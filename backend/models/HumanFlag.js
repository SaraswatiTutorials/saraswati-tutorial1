import mongoose from "mongoose";

/**
 * A file somebody sent us on WhatsApp (a screenshot, a PDF) that a person has
 * looked at, for the "Human interaction" pages of Panel 1 and Panel 2
 * (utils/humanInteraction.js). Only the checked ones are stored: a file with
 * no row here is still red.
 */
const humanFlagSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // "file:<Odoo whatsapp.message id>"
    phone: { type: String, default: "" },
    doneAt: { type: Date, default: null },
    doneBy: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  { timestamps: true, collection: "human_flags" }
);

export default mongoose.model("HumanFlag", humanFlagSchema);
