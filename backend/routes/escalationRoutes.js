/**
 * Panel 2 → WhatsApp (see utils/escalations.js). Mounted at /panel2/api/whatsapp.
 *
 * GET  /escalations?filter&q&page&period   the list a person works through
 * POST /escalations/refresh         look for new ones now
 * POST /escalations/:id             { status?, note? }
 * GET  /templates?days&fresh        how many of each template went out, and how they arrived
 *
 * Nothing here sends a WhatsApp message.
 */
import express from "express";
import mongoose from "mongoose";
import { LOCAL_SAFE_MODE } from "../utils/localSafeMode.js";
import { listEscalations, updateEscalation, refreshEscalations, templateCounts } from "../utils/escalations.js";

export default function escalationRoutes(auth) {
  const router = express.Router();
  router.use(auth);

  const answer = (what, run) => async (req, res) => {
    try {
      await run(req, res);
    } catch (err) {
      console.error(`[Escalation] ${what} failed:`, err.message);
      res.status(500).json({ ok: false, message: `${what} failed: ${err.message}` });
    }
  };
  const writes = (req, res, next) => (LOCAL_SAFE_MODE
    ? res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save anything." }) : next());

  router.get("/escalations", answer("Loading the list", async (req, res) => {
    const { filter, q, page, period } = req.query;
    res.json(await listEscalations({ filter: String(filter || "open"), q: String(q || ""), page: Number(page) || 0, period: String(period || "today") }));
  }));

  router.post("/escalations/refresh", writes, answer("Looking for new items", async (req, res) => {
    const r = await refreshEscalations();
    res.json({ ok: !r.errors.length, ...r, reason: r.errors.length ? `Could not read everything. ${r.errors.join(" · ")}` : undefined });
  }));

  router.post("/escalations/:id", writes, express.json(), answer("Saving", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ ok: false, reason: "Unknown item." });
    const { status, note } = req.body || {};
    const r = await updateEscalation(req.params.id, { status, note });
    res.status(r.ok ? 200 : 400).json(r);
  }));

  router.get("/templates", answer("Counting the templates", async (req, res) => {
    res.json(await templateCounts({ days: Number(req.query.days), fresh: req.query.fresh === "1" }));
  }));

  return router;
}
