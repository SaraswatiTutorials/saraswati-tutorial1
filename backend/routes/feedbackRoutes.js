import express from "express";
import mongoose from "mongoose";
import Feedback, { FEEDBACK_SOURCES, FEEDBACK_CATEGORIES, FEEDBACK_STATUSES } from "../models/Feedback.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { notifyAdminOfFeedback } from "../utils/adminAlerts.js";

const router = express.Router();

const MAX_MESSAGE_LENGTH = 2000;
const MAX_NOTE_LENGTH = 1000;

const clip = (value, max) => String(value ?? "").trim().slice(0, max);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/feedback
// Sent from the feedback button on the parent enquiry and tutor registration forms
// when a visitor reports an issue they are facing. Public endpoint — no auth required.
// ─────────────────────────────────────────────────────────────────────────────
router.post("/", async (req, res) => {
  try {
    const { source, category, message, name, phone, step } = req.body || {};

    if (!FEEDBACK_SOURCES.includes(source)) {
      return res.status(400).json({ success: false, message: "Invalid feedback source." });
    }

    if (!FEEDBACK_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: "Please choose what the issue is about." });
    }

    const text = String(message ?? "").trim();
    if (!text) {
      return res.status(400).json({ success: false, message: "Please describe the issue." });
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Feedback must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
      });
    }

    const record = await Feedback.create({
      source,
      category,
      message: text,
      name: clip(name, 100),
      phone: clip(phone, 20),
      step: Number.isInteger(Number(step)) ? Number(step) : 0,
      ipAddress: req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "",
      userAgent: req.headers["user-agent"] || "",
    });

    // WhatsApp the issue to the admin; never holds up or fails the visitor's request
    notifyAdminOfFeedback(record).catch((err) => console.error("[Feedback] Admin alert failed:", err.message));

    return res.status(201).json({ success: true, message: "Thank you for your feedback.", id: record._id });
  } catch (err) {
    console.error("[Feedback] Save error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/feedback  (Admin only)
// Feedback records, newest first, with per-form totals. ?source= filters the list.
// ─────────────────────────────────────────────────────────────────────────────
router.get("/", verifyToken(["admin"]), async (req, res) => {
  try {
    const { source, limit = 500 } = req.query;

    const filter = FEEDBACK_SOURCES.includes(source) ? { source } : {};

    // Records saved before statuses existed have none; they are "new".
    const statusOf = { $ifNull: ["$status", "new"] };
    const [records, totals, byStatus] = await Promise.all([
      Feedback.find(filter, { ipAddress: 0, userAgent: 0 }).sort({ createdAt: -1 }).limit(Number(limit) || 500).lean(),
      Feedback.aggregate([{ $group: { _id: "$source", count: { $sum: 1 } } }]),
      // Per status, within the chosen form
      Feedback.aggregate([{ $match: filter }, { $group: { _id: statusOf, count: { $sum: 1 } } }]),
    ]);

    const counts = Object.fromEntries(FEEDBACK_SOURCES.map((s) => [s, 0]));
    for (const { _id, count } of totals) counts[_id] = count;

    const statusCounts = Object.fromEntries(FEEDBACK_STATUSES.map((s) => [s, 0]));
    for (const { _id, count } of byStatus) statusCounts[_id] = (statusCounts[_id] || 0) + count;

    // Not resolved and not closed, across both forms: the sidebar badge
    const open = await Feedback.countDocuments({ status: { $nin: ["resolved", "wont-fix"] } });

    return res.json({
      success: true,
      total: Object.values(counts).reduce((sum, n) => sum + n, 0),
      counts,
      statusCounts,
      open,
      records: records.map((r) => ({ ...r, status: r.status || "new" })),
    });
  } catch (err) {
    console.error("[Feedback] Fetch error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/feedback/:id  (Admin only)
// Moves an issue to another stage and/or saves a note.
// Body: { status?: "new" | "in-progress" | "resolved" | "wont-fix", note?: string }
// ─────────────────────────────────────────────────────────────────────────────
router.patch("/:id", verifyToken(["admin"]), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid feedback id." });
    }
    const { status, note } = req.body || {};
    if (status !== undefined && !FEEDBACK_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: `status must be one of ${FEEDBACK_STATUSES.join(", ")}` });
    }
    if (status === undefined && note === undefined) {
      return res.status(400).json({ success: false, message: "Nothing to update." });
    }

    const record = await Feedback.findById(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: "Feedback not found." });

    const by = String(req.user?.email || req.user?.username || req.user?.id || "admin");
    const text = note === undefined ? undefined : clip(note, MAX_NOTE_LENGTH);
    if (status !== undefined) record.status = status;
    if (text !== undefined) record.adminNote = text;
    record.statusUpdatedAt = new Date();
    record.statusUpdatedBy = by;
    record.statusHistory.push({ status: record.status || "new", note: text ?? "", by, at: record.statusUpdatedAt });
    await record.save();

    const { ipAddress, userAgent, ...safe } = record.toObject();
    return res.json({ success: true, record: safe });
  } catch (err) {
    console.error("[Feedback] Update error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

export default router;
