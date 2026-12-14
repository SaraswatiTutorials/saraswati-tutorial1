/**
 * Panel 2 → Auto (see utils/autoSteps.js). Mounted at /panel2/api/automation.
 *
 * GET  /   the switches, every enquiry being looked after and what is next on it, and what went out
 * POST /   { on: true|false }  or  { step: "top3", enabled: true|false }
 *
 * Nothing here sends a message: the timer in autoSteps.js does, while it is on.
 */
import express from "express";
import { LOCAL_SAFE_MODE } from "../utils/localSafeMode.js";
import { AUTO_STEPS, planFor, isQuiet, QUIET_FROM, QUIET_UNTIL, LATE_HOURS } from "../utils/autoSteps.js";
import { readSettings, saveSettings, loadActive, recentRuns, storeDeps } from "../utils/autoStepsStore.js";
import { autoReconfirmEnabled } from "../utils/autoReconfirm.js";
import { autoReplyEnabled } from "../utils/reconfirmReply.js";
import { autoInviteEnabled } from "../utils/autoPipeline.js";
import { SHORTLIST_SIZE, INVITE_SIZE } from "../utils/pipelineStages.js";

const LABEL = Object.fromEntries(AUTO_STEPS.map((s) => [s.key, s.label]));

/** What the page shows for one enquiry: its group, and one line of text. */
export function describe(plan) {
  if (plan.person) return { group: "person", text: plan.person };
  if (plan.step) return { group: "due", text: LABEL[plan.step], waiting: plan.waiting || "", at: plan.at };
  if (plan.wait) return { group: "waiting", text: `Waiting for ${plan.wait}`, at: plan.at || null };
  return { group: "done", text: plan.done || "" };
}

async function overview(now = new Date()) {
  const settings = await readSettings();
  const d = storeDeps();
  const [states, runs] = await Promise.all([settings.since ? loadActive(settings.since, now) : [], recentRuns()]);
  const enquiries = [];
  for (const state of states) {
    const plan = await planFor(state, settings, d, now);
    enquiries.push({ requirementId: state.lead.requirementId, parentName: state.lead.parentName || "", notes: plan.notes || [], ...describe(plan) });
  }
  const order = { person: 0, due: 1, waiting: 2, done: 3 };
  enquiries.sort((a, b) => order[a.group] - order[b.group] || new Date(a.at || 0) - new Date(b.at || 0));
  return {
    ok: true,
    on: settings.on, since: settings.since,
    sendingEnabled: d.sendingEnabled(),
    quiet: { now: isQuiet(now), from: QUIET_FROM, until: QUIET_UNTIL },
    lateHours: LATE_HOURS,
    // The steps before these run on their own switches, set on the server
    first: [
      { label: "Re-confirmation to a new parent", when: "A new enquiry comes in.", on: autoReconfirmEnabled() },
      { label: "Reply to the parent's answer", when: "The parent taps Yes,Correct or Change some details.", on: autoReplyEnabled() },
      { label: `Shortlist ${SHORTLIST_SIZE} tutors and invite the best ${INVITE_SIZE}`, when: "The parent confirms.", on: autoInviteEnabled() },
    ],
    steps: AUTO_STEPS.map((s) => ({ ...s, on: settings.steps[s.key] !== false })),
    enquiries,
    runs: runs.map((r) => ({ requirementId: r.requirementId, label: LABEL[r.step] || r.step, status: r.status, reason: r.reason || "", detail: r.detail || "", at: r.finishedAt || r.startedAt })),
  };
}

export default function autoStepRoutes(auth) {
  const router = express.Router();
  router.use(auth);

  router.get("/", async (req, res) => {
    try {
      res.json(await overview());
    } catch (err) {
      console.error("[AutoSteps] page:", err.message);
      res.status(500).json({ ok: false, message: `Loading the automatic steps failed: ${err.message}` });
    }
  });

  router.post("/", express.json(), async (req, res) => {
    if (LOCAL_SAFE_MODE) return res.status(403).json({ ok: false, reason: "Local safe mode: this server cannot save anything." });
    try {
      const { on, step, enabled } = req.body || {};
      if (typeof on !== "boolean" && step === undefined) return res.status(400).json({ ok: false, reason: "Nothing to change." });
      const s = await saveSettings({ on, step, enabled });
      console.log(`[AutoSteps] Panel 2: ${typeof on === "boolean" ? `switched ${on ? "ON" : "OFF"}` : `${step} ${enabled ? "on" : "off"}`}`);
      res.json({ ...(await overview()), on: s.on });
    } catch (err) {
      console.error("[AutoSteps] saving:", err.message);
      res.status(400).json({ ok: false, reason: err.message });
    }
  });

  return router;
}
