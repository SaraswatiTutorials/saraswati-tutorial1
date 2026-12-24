/**
 * Panel 2's buttons.
 *
 * Panel 2 itself (pipelineBoardRoutes.js) stays a read-only view. This is the
 * one place it is allowed to act, kept in its own file so that promise is easy
 * to check: everything that writes or sends is here, and nothing else is.
 *
 * Mounted alongside Panel 2 at /panel2, so it shares that page's login rather
 * than depending on the admin JWT.
 *
 * POST /panel2/api/stage/:stage
 *   body: { requirementId, dryRun, limit?, tutorId?, force?, resend?, group? }
 *   (group, for "verify" only: "top3" or "invited")
 *
 * POST /panel2/api/feedback   saves feedback for a parent who did not answer; sends nothing
 *   body: { requirementId, feedbackId?, demoHappened, overall, ratings, liked, improve, decision, comment }
 *
 * `dryRun: true` is the safe way to use all of this: the stage does its real
 * work and reports exactly what would be sent, but sends nothing and saves
 * nothing. A real send also needs PANEL_SENDING_ENABLED=true on the server.
 */

import express from "express";
import ParentEnquiry from "../models/ParentEnquiry.js";
import { requireLogin } from "./pipelineBoardRoutes.js";
import { LOCAL_SAFE_MODE } from "../utils/localSafeMode.js";
import {
  reconfirmRequirement,
  shortlistTutors,
  inviteTutors,
  sendTopThree,
  notifySelectedTutor,
  panelSendingEnabled,
  SHORTLIST_SIZE,
  INVITE_SIZE,
} from "../utils/pipelineStages.js";
import { sendVerificationLinks } from "../utils/verificationLinks.js";
import { demoVerification, demoOverview } from "../utils/demoVerification.js";
import { sendFeedbackLink, addFeedbackForParent } from "../utils/tutorFeedback.js";
import { sendDemoCalendar } from "../utils/demoSchedule.js";
import { testSend, testOverview } from "../utils/testSends.js";
import { runningStages, stageKey } from "../utils/stageLock.js";
import verificationFlowRoutes from "./verificationFlowRoutes.js";
import escalationRoutes from "./escalationRoutes.js";
import humanInteractionRoutes from "./humanInteractionRoutes.js";
import autoStepRoutes from "./autoStepRoutes.js";

const router = express.Router();

/** The order they are meant to be pressed in, which the page also renders. */
export const STAGE_LIST = [
  { key: "reconfirm", label: "Send re-confirmation", hint: "Parent confirms the requirement or asks to change it" },
  { key: "shortlist", label: `Shortlist ${SHORTLIST_SIZE} tutors`, hint: "Find and save the best matches" },
  { key: "invite", label: `Invite ${INVITE_SIZE} tutors`, hint: "Ask the top of the shortlist if they are interested" },
  // Step 4 (kind "profile") and step 7 (kind "agreement") are both this stage
  { key: "verify", label: "Full verification / agreement",
    hint: "Step 4: login link to partial tutors among the top 3, before the parent gets the cards. Step 7: agreement to anyone who has not signed" },
  { key: "top3", label: "Send top 3 to parent", hint: "Offer the best of whoever said yes (after step 4 for partial tutors)" },
  { key: "selected", label: "Tell the chosen tutor", hint: "Confirm the parent's pick to that tutor" },
  { key: "demo", label: "Send demo time link", hint: "Parent picks the demo day and time; the tutor confirms it" },
  { key: "feedback", label: "Send feedback link", hint: "After the demo, ask the parent about the confirmed tutor" },
];

/** Shortlisting only saves a record. Every other stage messages someone. */
const SENDS_A_MESSAGE = new Set(["reconfirm", "invite", "top3", "selected", "verify", "demo", "feedback"]);

const MAX_LIMIT = 50;

// A real run for one requirement at a time, so a double press or a second open
// tab cannot send the same message twice while the first is still going.
// The automatic run (utils/autoSteps.js) takes the same locks.
const running = runningStages;

router.get("/api/stage", requireLogin, (req, res) => {
  res.json({
    stages: STAGE_LIST,
    shortlistSize: SHORTLIST_SIZE,
    inviteSize: INVITE_SIZE,
    sendingEnabled: panelSendingEnabled() && !LOCAL_SAFE_MODE,
  });
});

router.post("/api/stage/:stage", requireLogin, async (req, res) => {
  const { stage } = req.params;
  const { requirementId, dryRun = true, limit, tutorId, force = false, resend = false, group = "top3", kind = "" } = req.body || {};

  if (!requirementId) return res.status(400).json({ message: "requirementId is required." });

  // Anything other than an explicit false is treated as a dry run, so a
  // mistyped or missing flag cannot send a real message.
  const isDryRun = dryRun !== false;

  if (!isDryRun) {
    // Local safe mode's request guard only covers /api, and shortlists are
    // written straight to the collection, past its database guard too.
    if (LOCAL_SAFE_MODE) {
      return res.status(403).json({ stage, ok: false, blocked: true, reason: "Local safe mode: this server cannot save or send anything." });
    }
    if (SENDS_A_MESSAGE.has(stage) && !panelSendingEnabled()) {
      return res.status(403).json({
        stage, ok: false, blocked: true,
        reason: "Sending is switched off on this server, so nothing was sent. Set PANEL_SENDING_ENABLED=true to allow it.",
      });
    }
  }

  const lockKey = stageKey(requirementId, stage, stage === "verify" ? String(tutorId || group) : "");
  if (!isDryRun && running.has(lockKey)) {
    return res.status(409).json({ stage, ok: false, blocked: true, reason: "This step is already running for this enquiry." });
  }

  if (!isDryRun) running.add(lockKey);
  try {
    const lead = await ParentEnquiry.findOne({ requirementId: String(requirementId) });
    if (!lead) return res.status(404).json({ message: `No enquiry found for ${requirementId}.` });

    const options = { dryRun: isDryRun, force: force === true, resend: resend === true };
    if (limit != null && Number.isFinite(Number(limit))) {
      options.limit = Math.min(Math.max(1, Math.floor(Number(limit))), MAX_LIMIT);
    }

    let result;
    switch (stage) {
      case "reconfirm":
        result = await reconfirmRequirement(lead, options);
        break;
      case "shortlist":
        result = await shortlistTutors(lead, options);
        break;
      case "invite":
        result = await inviteTutors(lead, options);
        break;
      case "top3":
        result = await sendTopThree(lead, options);
        break;
      case "selected":
        result = await notifySelectedTutor(lead, tutorId, options);
        break;
      case "verify":
        result = await sendVerificationLinks(lead, {
          group: String(group), dryRun: options.dryRun, resend: options.resend,
          tutorId: tutorId ? String(tutorId) : "", kind: kind ? String(kind) : "",
        });
        break;
      case "demo":
        result = await sendDemoCalendar(lead, { dryRun: options.dryRun, resend: options.resend });
        break;
      case "feedback":
        result = await sendFeedbackLink(lead, { dryRun: options.dryRun, resend: options.resend });
        break;
      default:
        return res.status(400).json({ message: `Unknown stage "${stage}".` });
    }

    res.json({ requirementId, ...result });
  } catch (error) {
    console.error(`[Panel 2] Stage "${stage}" failed for ${requirementId}:`, error);
    res.status(500).json({ stage, ok: false, message: error.message });
  } finally {
    if (!isDryRun) running.delete(lockKey);
  }
});

// ── Demo send: the login link + agreement, to a test number ─────────────────
// GET  /panel2/api/demo/verification  templates approved?, last demo sends
// POST /panel2/api/demo/verification  body: { phone, name, dryRun }
// See utils/demoVerification.js. A real send makes a demo partial tutor for a
// new number, so the same switches as every other send apply.
router.post("/api/feedback", requireLogin, async (req, res) => {
  if (LOCAL_SAFE_MODE) return res.status(403).json({ message: "Local safe mode: this server cannot save anything." });
  const { requirementId, ...body } = req.body || {};
  if (!requirementId) return res.status(400).json({ message: "requirementId is required." });
  // The same lock as sending the form, so two presses cannot make two records
  const lockKey = stageKey(String(requirementId), "feedback", "");
  if (running.has(lockKey)) return res.status(409).json({ message: "This step is already running for this enquiry." });
  running.add(lockKey);
  try {
    const lead = await ParentEnquiry.findOne({ requirementId: String(requirementId) });
    const result = await addFeedbackForParent(lead, body);
    res.status(result.ok ? 200 : result.status).json(result);
  } catch (err) {
    console.error("[Panel 2] add feedback failed:", err.message);
    res.status(500).json({ message: "The feedback could not be saved. Please try again." });
  } finally {
    running.delete(lockKey);
  }
});

router.get("/api/demo/verification", requireLogin, async (req, res) => {
  try {
    res.json({ ...(await demoOverview()), sendingEnabled: panelSendingEnabled() && !LOCAL_SAFE_MODE });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

let demoRunning = false;
router.post("/api/demo/verification", requireLogin, async (req, res) => {
  const { phone, name, dryRun = true } = req.body || {};
  const isDryRun = dryRun !== false;
  if (!isDryRun) {
    if (LOCAL_SAFE_MODE) return res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save or send anything." });
    if (!panelSendingEnabled()) {
      return res.status(403).json({ ok: false, reason: "Sending is switched off on this server, so nothing was sent. Set PANEL_SENDING_ENABLED=true to allow it." });
    }
    if (demoRunning) return res.status(409).json({ ok: false, reason: "A demo is already being sent. Try again in a moment." });
  }
  if (!isDryRun) demoRunning = true;
  try {
    const result = await demoVerification({ phone, name, dryRun: isDryRun });
    res.status(result.ok === false && !result.templates ? 400 : 200).json(result);
  } catch (error) {
    console.error("[Panel 2] Demo send failed:", error);
    res.status(500).json({ ok: false, message: error.message });
  } finally {
    if (!isDryRun) demoRunning = false;
  }
});

// ── Testing: every pipeline message, to a test parent and a test tutor number ──
// GET  /panel2/api/testing        templates, replies to the last test sends, recent sends
// POST /panel2/api/testing/:key   body: { parentPhone, parentName, tutorPhone, tutorName, dryRun }
// See utils/testSends.js. A real send obeys the same switches as every other send.
router.get("/api/testing", requireLogin, async (req, res) => {
  try {
    res.json({ ...(await testOverview()), sendingEnabled: panelSendingEnabled() && !LOCAL_SAFE_MODE });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

let testRunning = false;
router.post("/api/testing/:key", requireLogin, async (req, res) => {
  const isDryRun = (req.body || {}).dryRun !== false;
  if (!isDryRun) {
    if (LOCAL_SAFE_MODE) return res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save or send anything." });
    if (!panelSendingEnabled()) {
      return res.status(403).json({ ok: false, reason: "Sending is switched off on this server, so nothing was sent. Set PANEL_SENDING_ENABLED=true to allow it." });
    }
    if (testRunning) return res.status(409).json({ ok: false, reason: "A test message is already being sent. Try again in a moment." });
  }
  if (!isDryRun) testRunning = true;
  try {
    const result = await testSend(String(req.params.key), { ...(req.body || {}), dryRun: isDryRun });
    res.status(result.ok === false ? 400 : 200).json(result);
  } catch (error) {
    console.error("[Panel 2] Test send failed:", error);
    res.status(500).json({ ok: false, message: error.message });
  } finally {
    if (!isDryRun) testRunning = false;
  }
});

// ── Tutor verification: an Excel list, and templates that follow the buttons ──
// /panel2/api/verification-flow/…: see verificationFlowRoutes.js (shared with the admin dashboard).
router.use("/api/verification-flow", verificationFlowRoutes(requireLogin));

// ── WhatsApp: what a person has to look at, and how many of each template went out ──
router.use("/api/whatsapp", escalationRoutes(requireLogin));

// ── Human interaction: chosen tutors (green), files people sent and unanswered messages (red) ──
router.use("/api/human", humanInteractionRoutes(requireLogin, { who: "Panel 2" }));

// ── Auto: the steps that go by themselves, their switches and what is next ──
router.use("/api/automation", autoStepRoutes(requireLogin));

export default router;
