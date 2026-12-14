// Starting fees quoted on the SEO pages, worked out by the same fee engine as the
// Plans section, so the pages never drift from the real prices.
import { PLAN_IDS, getAvailableOptions } from "../pricing/feeEngine.js";

const HOME = "Home Tuition / In-Person";
const ONLINE = "Online / One-to-One Tuition";

// Lowest monthly fee over every plan and schedule for one student, or null.
export function feeFrom(classGrade, curriculum = "CBSE", online = false) {
  const prices = PLAN_IDS.flatMap((planId) =>
    getAvailableOptions(planId, [{ classGrade, curriculum }], online ? ONLINE : HOME).map((option) => option.price)
  ).filter((price) => typeof price === "number" && price > 0);
  return prices.length ? Math.min(...prices) : null;
}

export const rupees = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;
