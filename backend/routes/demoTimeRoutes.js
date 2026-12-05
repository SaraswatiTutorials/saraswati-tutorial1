/**
 * The parent's side of demo scheduling (see utils/demoSchedule.js).
 *
 * GET  /api/demo-time/:token   the days and times to choose from, and any pick so far
 * POST /api/demo-time/:token   body { date: "YYYY-MM-DD", slot: "17:00" }
 *
 * No login: the token in the WhatsApp link is the key, and it is long and
 * random. Only first names are returned, never phone numbers.
 */
import express from "express";
import { checkPick, publicView, onParentPick, defaultDeps } from "../utils/demoSchedule.js";

const TOKEN = /^[A-Za-z0-9_-]{8,40}$/;
export const PREVIEW_TOKEN = "preview";
const PREVIEW_RECORD = { parentName: "Priya Sharma", studentName: "Aarav", studentClass: "8", tutorName: "Ravi Kumar" };
const NOT_VALID = "This demo link is not valid.";

let depsPromise = null;
const realDeps = () => (depsPromise ||= defaultDeps());

/** Built as a function so the tests can hand in their own stand-ins. */
export function demoTimeRouter({ getDeps = realDeps, now = () => new Date() } = {}) {
  const router = express.Router();

  router.get("/:token", async (req, res) => {
    try {
      const { token } = req.params;
      if (token === PREVIEW_TOKEN) return res.json({ ...publicView(PREVIEW_RECORD, now()), preview: true });
      if (!TOKEN.test(token)) return res.status(404).json({ message: NOT_VALID });
      const d = await getDeps();
      const record = await d.findByToken(token);
      if (!record) return res.status(404).json({ message: NOT_VALID });
      Promise.resolve(d.markOpened(record)).catch(() => {});
      res.json(publicView(record, now()));
    } catch (err) {
      console.error("[DemoTime] load failed:", err.message);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  });

  router.post("/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const { pick, error } = checkPick(req.body || {}, now());
      if (token === PREVIEW_TOKEN) {
        if (error) return res.status(400).json({ message: error });
        return res.json({ ok: true, preview: true, pick, message: "Preview only: nothing was saved." });
      }
      if (!TOKEN.test(token)) return res.status(404).json({ message: NOT_VALID });
      if (error) return res.status(400).json({ message: error });
      const d = await getDeps();
      const record = await d.findByToken(token);
      if (!record) return res.status(404).json({ message: NOT_VALID });
      if (record.status === "confirmed") {
        return res.status(409).json({
          message: `Your demo is already confirmed for ${record.pick?.dateLabel}, ${record.pick?.slotLabel}. To change it, please reply to us on WhatsApp.`,
        });
      }
      await onParentPick(record, pick, d);
      res.json({ ok: true, pick, message: "Thank you! We will confirm this time with the tutor and let you know on WhatsApp." });
    } catch (err) {
      console.error("[DemoTime] pick failed:", err.message);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  });

  return router;
}

export default demoTimeRouter();
