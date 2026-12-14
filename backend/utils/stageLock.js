/**
 * Panel 2 steps being sent right now, as "REQ-00123|top3". Shared by the buttons
 * (panelActionRoutes.js) and the automatic run (autoSteps.js), so a press and
 * the timer can never both send the same step.
 */
export const runningStages = new Set();

export const stageKey = (requirementId, stage, who = "") => `${requirementId}|${stage}${who ? `|${who}` : ""}`;
