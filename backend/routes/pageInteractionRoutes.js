// Page Interaction: the website reports each page visit here, and the admin panel reads the
// totals (Insights → Page Interaction).
import express from "express";
import PageInteraction from "../models/PageInteraction.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { cleanView, overview, pageDetail, periodStart, viewFilter } from "../utils/pageInteractions.js";

const router = express.Router();
const admin = verifyToken(["admin"]);

const failed = (res, what, error) => {
  console.error(`[PageInteraction] ${what}:`, error.message);
  res.status(500).json({ message: "Could not load the page interaction numbers. Please try again." });
};

// Public: one visit to one page. The browser sends the whole visit so far each time.
router.post("/", async (req, res) => {
  const view = cleanView(req.body, req.get("user-agent") || "");
  if (!view) return res.status(204).end();
  const save = () => PageInteraction.updateOne({ view_id: view.view_id, seq: { $lt: view.seq } }, { $set: view }, { upsert: true });
  try {
    await save().catch((error) => {
      if (error.code !== 11000) throw error;
      // Saved already: either by an update sent at the same moment (try once more) or a newer one
      return save().catch((again) => { if (again.code !== 11000) throw again; });
    });
    res.status(204).end();
  } catch (error) {
    console.error("[PageInteraction] Could not save a visit:", error.message);
    res.status(500).json({ message: "Not saved" });
  }
});

const SMALL = "page prevPage visitor_id session_id device source seconds scroll clicks contacts createdAt";
const read = (filter, fields) => PageInteraction.find(filter).select(fields).sort({ createdAt: -1 }).lean();

router.get("/overview", admin, async (req, res) => {
  try {
    const { period } = req.query;
    res.json(await overview(read(viewFilter(req.query), SMALL).cursor(), { start: periodStart(period) }));
  } catch (error) { failed(res, "Overview", error); }
});

router.get("/page", admin, async (req, res) => {
  try {
    const path = typeof req.query.path === "string" ? req.query.path : "";
    if (!path.startsWith("/")) return res.status(400).json({ message: "Choose a page" });
    const filter = viewFilter(req.query);
    const [detail, recent] = await Promise.all([
      pageDetail(
        read({ ...filter, page: path }, `${SMALL} lastSection lastField sections actions`).cursor(),
        read({ ...filter, prevPage: path }, "page createdAt").cursor(),
        { start: periodStart(req.query.period) }
      ),
      read({ ...filter, page: path }, `${SMALL} lastSection sections`).limit(30),
    ]);
    res.json({
      page: path, ...detail,
      recent: recent.map(({ sections, lastSection, visitor_id, _id, ...v }) => ({
        ...v, id: String(_id), lastSection: sections?.find((s) => s.key === lastSection)?.name || "",
      })),
    });
  } catch (error) { failed(res, "Page", error); }
});

// Everything one visitor did in one session, page by page
router.get("/session/:id", admin, async (req, res) => {
  try {
    const views = await PageInteraction.find({ session_id: String(req.params.id) })
      .select("page device source seconds scroll sections actions createdAt").sort({ createdAt: 1 }).limit(100).lean();
    res.json({ views });
  } catch (error) { failed(res, "Session", error); }
});

export default router;
