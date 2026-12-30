/**
 * "Human interaction" (see utils/humanInteraction.js), for both panels:
 *   Panel 1 (admin dashboard)  /api/human-interaction, admin login
 *   Panel 2                    /panel2/api/human, Panel 2's login
 *
 * GET  /?fresh=1          green slots, files people sent, and people waiting on 4+ messages
 * POST /files             { ids: [Odoo message ids], done: true|false, note? } a person checked them
 * POST /referrals         { key, done: true|false, note? } a late referral is followed up
 * GET  /file/:id          one of those files, to look at
 *
 * Nothing here sends a message, and Odoo is only read.
 */
import express from "express";
import { LOCAL_SAFE_MODE } from "../utils/localSafeMode.js";
import { humanInteraction, markFiles, markReferral, openFile } from "../utils/humanInteraction.js";

const SHOWN_INLINE = ["image/jpeg", "image/png", "image/gif", "application/pdf"];

export default function humanInteractionRoutes(auth, { who = "" } = {}) {
  const router = express.Router();
  router.use(auth);

  const answer = (what, run) => async (req, res) => {
    try {
      await run(req, res);
    } catch (err) {
      console.error(`[Human interaction] ${what} failed:`, err.message);
      res.status(500).json({ ok: false, message: `${what} failed: ${err.message}` });
    }
  };

  router.get("/", answer("Loading", async (req, res) => {
    res.json(await humanInteraction({ fresh: req.query.fresh === "1" }));
  }));

  router.post("/files", express.json(), answer("Saving", async (req, res) => {
    if (LOCAL_SAFE_MODE) return res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save anything." });
    const { ids, done, note } = req.body || {};
    const by = req.user?.name || req.user?.email || req.user?.username || who;
    const r = await markFiles({ ids, done: done !== false, note, by });
    res.status(r.ok ? 200 : 400).json(r);
  }));

  router.post("/referrals", express.json(), answer("Saving", async (req, res) => {
    if (LOCAL_SAFE_MODE) return res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save anything." });
    const { key, done, note } = req.body || {};
    const by = req.user?.name || req.user?.email || req.user?.username || who;
    const r = await markReferral({ key, done: done !== false, note, by });
    res.status(r.ok ? 200 : 400).json(r);
  }));

  router.get("/file/:id", answer("Opening the file", async (req, res) => {
    const file = await openFile(req.params.id);
    if (!file) return res.status(404).json({ ok: false, reason: "This file is not on the list any more." });
    if (file.tooBig) return res.status(413).json({ ok: false, reason: "This file is too big to open here. Open it in Odoo." });
    const name = String(file.name).replace(/[^\w.\- ]+/g, "_");
    // Pictures and PDFs open in the browser; anything else (an SVG or a web page could
    // carry a script) only downloads, as plain bytes
    const inline = SHOWN_INLINE.includes(String(file.mimetype).toLowerCase());
    res.set({
      "Content-Type": inline ? file.mimetype : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${name}"`,
      "X-Content-Type-Options": "nosniff",
      // A PDF or picture only: nothing in it may run on this site
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "private, no-store",
    });
    res.send(file.bytes);
  }));

  return router;
}
