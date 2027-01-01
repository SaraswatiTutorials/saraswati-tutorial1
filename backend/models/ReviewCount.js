import mongoose from "mongoose";

// How many reviews the Google profile had on a day, typed in by the admin. The newest one on or
// before the start of a period is what "new reviews" is counted from.
const reviewCountSchema = new mongoose.Schema(
  {
    day: { type: String, required: true, unique: true }, // 2027-01-31, Indian time
    count: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("ReviewCount", reviewCountSchema);
