/**
 * The parent's side of the tutor feedback form (see utils/tutorFeedback.js).
 *
 * GET  /api/tutor-feedback/:token   what the form shows (tutor, child, options)
 * POST /api/tutor-feedback/:token   the answers, once
 *
 * No login: the token in the WhatsApp link is the key, and it is long and
 * random. Only first names and the tutor's public details are returned.
 */
import express from "express";
import mongoose from "mongoose";
import TutorFeedback from "../models/TutorFeedback.js";
import Tutor from "../models/Tutor.js";
import ParentEnquiry from "../models/ParentEnquiry.js";
import { cleanAnswers, publicView, summarise } from "../utils/tutorFeedback.js";
import { reviewCards } from "../utils/reviewCards.js";
import { addOdooChatterMessage } from "../utils/odooService.js";

const router = express.Router();
const TOKEN = /^[A-Za-z0-9_-]{8,40}$/;

// /tutor-feedback/preview: the real form with made-up details, so the team can
// see exactly what parents are asked. Answers sent from it are never saved.
export const PREVIEW_TOKEN = "preview";
const PREVIEW_ABOUT = { subjects: "Maths, Science", grade: "8" };
const PREVIEW_DOC = { parentName: "Priya Sharma", studentName: "Aarav", tutorName: "Ravi Kumar", tutorCode: "TUT0000" };

async function extrasFor(doc) {
  const [tutor, lead] = await Promise.all([
    doc.tutorId && mongoose.isValidObjectId(doc.tutorId) ? Tutor.findById(doc.tutorId, { photo: 1 }).lean() : null,
    ParentEnquiry.findById(doc.leadId, { wards: 1 }).lean(),
  ]);
  const ward = lead?.wards?.[0] || {};
  const subjects = Array.isArray(ward.subjectsNeeded) ? ward.subjectsNeeded.join(", ") : (ward.subjectsNeeded || "");
  return { photo: tutor?.photo || "", subjects, grade: ward.classGrade || "" };
}

router.get("/:token", async (req, res) => {
  try {
    const { token } = req.params;
    if (token === PREVIEW_TOKEN) {
      return res.json({ ...publicView(PREVIEW_DOC, PREVIEW_ABOUT), preview: true });
    }
    if (!TOKEN.test(token)) return res.status(404).json({ message: "This feedback link is not valid." });
    const doc = await TutorFeedback.findOne({ token });
    if (!doc) return res.status(404).json({ message: "This feedback link is not valid." });
    if (!doc.openedAt) {
      doc.openedAt = new Date();
      await doc.save().catch(() => {});
    }
    const extras = await extrasFor(doc);
    // Opened again after answering: the Google review cards are still there
    res.json({ ...publicView(doc, extras), reviewCards: doc.submittedAt ? reviewCards(doc, extras) : [] });
  } catch (err) {
    console.error("[Tutor Feedback] load failed:", err.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.post("/:token", async (req, res) => {
  try {
    const { token } = req.params;
    const { answers, error } = cleanAnswers(req.body || {});
    if (token === PREVIEW_TOKEN) {
      // Checked like a real answer, so the preview shows the same messages, but not saved
      if (error) return res.status(400).json({ message: error });
      return res.json({ ok: true, preview: true, message: "Preview only: nothing was saved.", reviewCards: reviewCards(answers, PREVIEW_ABOUT) });
    }
    if (!TOKEN.test(token)) return res.status(404).json({ message: "This feedback link is not valid." });
    if (error) return res.status(400).json({ message: error });

    // Only a link the parent has not answered takes answers, so a double tap cannot
    // overwrite them. Answers our team filled in for the parent give way to theirs.
    const doc = await TutorFeedback.findOneAndUpdate(
      { token, $or: [{ submittedAt: null }, { enteredBy: "admin" }] },
      { $set: {
        ...answers,
        enteredBy: "",
        submittedAt: new Date(),
        ipAddress: String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim(),
        userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
      } },
      { new: true },
    );
    if (!doc) {
      const exists = await TutorFeedback.exists({ token });
      return exists
        ? res.status(409).json({ message: "Thank you, your feedback for this tutor was already received." })
        : res.status(404).json({ message: "This feedback link is not valid." });
    }

    const lead = await ParentEnquiry.findById(doc.leadId, { odooLeadId: 1 }).lean().catch(() => null);
    if (lead?.odooLeadId) {
      addOdooChatterMessage(lead.odooLeadId, summarise(doc))
        .catch((err) => console.error("[Tutor Feedback] Odoo note failed:", err.message));
    }
    // The feedback is saved: without the class and subject the cards are only a little shorter
    const extras = await extrasFor(doc).catch(() => ({}));
    res.json({ ok: true, message: "Thank you for your feedback!", reviewCards: reviewCards(doc, extras) });
  } catch (err) {
    console.error("[Tutor Feedback] submit failed:", err.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

export default router;
