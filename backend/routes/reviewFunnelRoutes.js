// Review funnel: the review page reports each step here; the admin panel reads the totals
// (Insights → Google Reviews).
import express from "express";
import ReviewVisit from "../models/ReviewVisit.js";
import ReviewCount from "../models/ReviewCount.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { PERIODS, dayOf, periodStart } from "../utils/pageInteractions.js";
import { funnelStats, liveReviewCount, visitUpdate } from "../utils/reviewFunnel.js";

const router = express.Router();
const admin = verifyToken(["admin"]);

// Public: one step on the review page
router.post("/visit", async (req, res) => {
  const visit = visitUpdate(req.body, req.get("user-agent") || "");
  if (!visit) return res.status(204).end();
  const save = () => ReviewVisit.updateOne(visit.filter, visit.update, { upsert: true });
  try {
    // Two steps at the same moment can both try to create the visit: the second try updates it
    await save().catch((error) => { if (error.code !== 11000) throw error; return save(); });
    res.status(204).end();
  } catch (error) {
    console.error("[ReviewFunnel] Could not save a step:", error.message);
    res.status(500).json({ message: "Not saved" });
  }
});

router.get("/stats", admin, async (req, res) => {
  try {
    const period = Object.hasOwn(PERIODS, req.query.period) ? req.query.period : "30d";
    const [visits, counts, live] = await Promise.all([
      ReviewVisit.find({ createdAt: { $gte: periodStart(period) }, staff: { $ne: true } })
        .select("visitor_id from device googleAt accountAt postedAt createdAt").lean(),
      ReviewCount.find().select("day count").sort({ day: -1 }).limit(400).lean(),
      liveReviewCount(),
    ]);
    res.json({
      ...funnelStats(visits, { period, counts, live: live?.count ?? null }),
      live, counts: counts.slice(0, 10).map(({ day, count }) => ({ day, count })),
    });
  } catch (error) {
    console.error("[ReviewFunnel] Stats:", error.message);
    res.status(500).json({ message: "Could not load the review numbers. Please try again." });
  }
});

// Today's number of Google reviews, typed in by the admin. Saving again on the same day corrects it.
router.post("/count", admin, async (req, res) => {
  const count = req.body?.count;
  if (!Number.isInteger(count) || count < 0 || count > 1e6) {
    return res.status(400).json({ message: "Type the number of reviews, for example 128." });
  }
  try {
    await ReviewCount.updateOne({ day: dayOf(new Date()) }, { $set: { count } }, { upsert: true });
    res.json({ ok: true });
  } catch (error) {
    console.error("[ReviewFunnel] Count:", error.message);
    res.status(500).json({ message: "Could not save the number. Please try again." });
  }
});

export default router;
