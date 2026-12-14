/**
 * Panel 2's later steps, sent by themselves (14 Dec 2026).
 *
 * The first three were automatic already: the re-confirmation (autoReconfirm.js),
 * and the shortlist and invitations after "Yes,Correct" (autoPipeline.js). This
 * takes an enquiry on from there, through the same functions as the buttons:
 *
 *   inviteMore  nobody said yes in time       → the next 10 on the shortlist, once
 *   fullverify  a partial tutor is in the top 3 → login link, before the parent hears
 *   top3        enough tutors said yes        → their options to the parent
 *   selected    the parent picked a tutor     → tell that tutor
 *   agreement   that tutor has not signed     → the agreement
 *   demo        the tutor was told            → the parent picks the demo time
 *   demoAgain   the tutor cannot at that time → the parent picks again, twice at most
 *   feedback    the demo is over              → the feedback form to the parent
 *
 * nextStep() only decides, from what is in the database; nothing it needs is kept
 * in memory, so a person pressing a button at any point simply moves the enquiry
 * on. sweepAutoSteps() carries it out: every 2 minutes, one step per enquiry.
 *
 * Safety:
 *  • OFF until somebody switches it on in Panel 2 → Auto, and each step has its
 *    own switch. Switching off stops it before the next message.
 *  • only enquiries whose tutors were first invited after it was switched on
 *  • only with Panel 2 sending on (PANEL_SENDING_ENABLED), never in local safe mode
 *  • each step is claimed in `panel2_auto_steps` before it is sent, so it goes
 *    once, also across restarts. One interrupted half way is left for a person.
 *  • nothing between 9 PM and 8 AM, and nothing more than 2 days late
 *  • a step that fails is tried 3 times; three failures in a row end the run
 *  • whatever is not clear-cut is listed for a person, with the reason
 */
const HOUR = 3600000;
const MIN = 60000;
const IST = 330 * MIN;

/** Hours tutors get to answer, as the old top-three timer used. */
export const WAIT_HOURS = Number(process.env.TOP3_WAIT_HOURS || 7);
/** With this many yeses there is a full set of options, so the wait is shorter. */
export const FULL_SET = 3;
export const FULL_SET_HOURS = 2;
/** The parent's last tap counts: a moment to change their mind. */
export const SETTLE_MINUTES = 3;
export const FEEDBACK_HOURS_AFTER = 1;
export const LATE_HOURS = 48;
export const QUIET_FROM = 21;
export const QUIET_UNTIL = 8;
const PARENT_HOURS = 24; // the parent has not answered for this long: somebody should call
const TUTOR_HOURS = 6;   // the same for a tutor asked about the demo time
const MAX_ATTEMPTS = 3;
const RETRY_MINUTES = 30;
const STUCK_MINUTES = 10;
const MAX_DEMO_AGAIN = 2;
const SWEEP_MINUTES = 2;
const MAX_PER_SWEEP = 15;

export const AUTO_STEPS = [
  { key: "inviteMore", label: "Invite 10 more tutors", when: `No tutor said yes within ${WAIT_HOURS} hours. Goes once per enquiry.` },
  { key: "fullverify", label: "Full verification to partial tutors", when: "A partial tutor is among the tutors about to be offered to the parent." },
  { key: "top3", label: "Tutor options to the parent", when: `${FULL_SET} tutors said yes and ${FULL_SET_HOURS} hours have passed, or at least one said yes and ${WAIT_HOURS} hours have passed.` },
  { key: "selected", label: "Tell the chosen tutor", when: "The parent taps Tutor 1, 2 or 3." },
  { key: "agreement", label: "Agreement to the chosen tutor", when: "The tutor was told, and has not signed yet." },
  { key: "demo", label: "Demo time link to the parent", when: "The chosen tutor was told." },
  { key: "demoAgain", label: "Ask the parent for another time", when: `The tutor taps “Need another time”. ${MAX_DEMO_AGAIN} times at most.` },
  { key: "feedback", label: "Feedback form to the parent", when: `${FEEDBACK_HOURS_AFTER} hour after the demo class ends.` },
];
const LABEL = Object.fromEntries(AUTO_STEPS.map((s) => [s.key, s.label]));

/** An enquiry in one of these is finished, whatever is still open on it. */
const CLOSED = new Set(["Rejected", "Lost", "Won", "Enrolled"]);

const ms = (d) => (d ? new Date(d).getTime() : 0);
const idOf = (v) => (v ? String(v) : "");

/** 9 PM to 8 AM in India. */
export function isQuiet(now) {
  const hour = new Date(now.getTime() + IST).getUTCHours();
  return hour >= QUIET_FROM || hour < QUIET_UNTIL;
}

/** `at`, or 8 AM if that is in the night. */
export function afterQuiet(at) {
  if (!isQuiet(at)) return at;
  const local = new Date(at.getTime() + IST);
  if (local.getUTCHours() >= QUIET_FROM) local.setUTCDate(local.getUTCDate() + 1);
  local.setUTCHours(QUIET_UNTIL, 0, 0, 0);
  return new Date(local.getTime() - IST);
}

const when = (d) => new Date(d).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
});
const people = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Is this step to be sent now? `due` is when it became right to send, and `who`
 * tells two runs of the same step apart (another tutor, another demo time).
 * `run`: { status, attempts, reason, startedAt, finishedAt } from an earlier try.
 */
export function dueStep({ runs = {}, steps = {} }, step, who, due, now) {
  const key = who ? `${step}:${who}` : step;
  const run = runs[key];
  const name = `“${LABEL[step]}”`;

  if (run?.status === "running") {
    return now - ms(run.startedAt) > STUCK_MINUTES * MIN
      ? { person: `${name} was interrupted while sending. Check whether it went out before sending it again.` }
      : { wait: "the message being sent now", at: null };
  }
  if (run?.status === "stopped" || run?.status === "done") {
    return { person: run.reason || `${name} ran, but the enquiry has not moved on.` };
  }
  if (steps[step] === false) {
    return now < due ? { wait: `${name}, which is switched off here`, at: due }
      : { person: `${name} is switched off here, so send it from Panel 2.` };
  }
  let at = due;
  if (run?.status === "failed") {
    if (run.attempts >= MAX_ATTEMPTS) return { person: `${name} failed ${run.attempts} times: ${run.reason || "unknown reason"}` };
    at = new Date(Math.max(ms(due), ms(run.finishedAt) + RETRY_MINUTES * MIN));
  } else if (now - ms(due) > LATE_HOURS * HOUR) {
    return { person: `${name} was due on ${when(due)}. That is too long ago to send by itself.` };
  }
  return { step, key, at: afterQuiet(new Date(ms(at))) };
}

/**
 * What should happen next on one enquiry. One of:
 *   { step, key, at }   send this once `at` has come (`waiting`: for what, until then)
 *   { wait, at }        nothing to send yet; `wait` says what for
 *   { person }          somebody has to look, and why
 *   { done }            nothing more to send
 * `notes` are problems that do not hold the enquiry up.
 *
 * state: { lead, invites, ranked, notInvited, top3, choice, assignedAt, demo, feedback, runs }
 */
export function nextStep(state, { steps = {} } = {}, now = new Date()) {
  const { lead, runs = {} } = state;
  const notes = [];
  const send = (step, who, due) => dueStep({ runs, steps }, step, who, new Date(due), now);
  if (!lead) return { done: "The enquiry no longer exists.", notes };
  if (CLOSED.has(lead.status)) return { done: `The enquiry is ${lead.status}.`, notes };
  const plan = idOf(lead.assignedTutorId) || lead.assignedTutor
    ? withTutor(state, { steps, now, send, notes })
    : findingTutor(state, { now, send });
  return { ...plan, notes };
}

/** Up to the moment the chosen tutor is told. */
function findingTutor({ lead, invites = [], ranked = [], notInvited = 0, top3, choice, runs = {} }, { now, send }) {
  if (lead.tutorUnassignedAt) return { person: "The tutor was removed by an admin, who is handling this one." };

  if (!top3?.sent) {
    const asked = invites.filter((i) => i.status !== "Failed");
    if (!asked.length) return { person: "No invitation reached a tutor." };
    const last = Math.max(...asked.map((i) => ms(i.at)));
    const closes = last + (ranked.length >= FULL_SET ? FULL_SET_HOURS : WAIT_HOURS) * HOUR;

    if (ranked.length) {
      // A yes that comes after the wait was over is offered straight away
      const firstYes = Math.min(...ranked.map((t) => ms(t.saidYesAt) || last));
      return { waiting: `${people(ranked.length, "tutor")} said yes`, ...send("top3", "", Math.max(closes, firstYes)) };
    }
    const more = runs.inviteMore;
    if (more ? more.status !== "done" : notInvited > 0) return { waiting: "No tutor has said yes yet", ...send("inviteMore", "", closes) };
    if (now < closes) return { wait: "a tutor to say yes", at: new Date(closes) };
    return { person: `No tutor has said yes. ${people(asked.length, "tutor")} asked${notInvited ? "" : ", and nobody else is on the shortlist"}.` };
  }

  if (!choice || ms(choice.at) < ms(top3.at)) {
    return now - ms(top3.at) > PARENT_HOURS * HOUR
      ? { person: `The parent has not picked a tutor since ${when(top3.at)}.` }
      : { wait: "the parent to pick a tutor", at: null };
  }
  if (!choice.certain) {
    return { person: `The parent wrote “${choice.text}”, which probably means ${choice.name || "one of the tutors"}. Check with them, then press step 6.` };
  }
  return send("selected", tutorKey(choice), ms(choice.at) + SETTLE_MINUTES * MIN);
}

const tutorKey = (choice) => idOf(choice.tutorId) || choice.tutorCode || "";

/** From there to the feedback form. */
function withTutor({ lead, top3, choice, assignedAt, demo, feedback, runs = {} }, { steps, now, send, notes }) {
  const assigned = idOf(lead.assignedTutorId) || lead.assignedTutor;
  const [toldKey, told] = Object.entries(runs).filter(([k, r]) => k.startsWith("selected:") && r.status === "done")
    .sort((a, b) => ms(b[1].finishedAt) - ms(a[1].finishedAt))[0] || [];
  if (told && choice && ms(choice.at) > ms(told.finishedAt) && toldKey !== `selected:${tutorKey(choice)}`) {
    return { person: `The parent picked ${choice.name || "another tutor"} after ${lead.assignedTutor || "the first one"} was told. Sort out which of them it is.` };
  }
  // The admin panel's "Assign Demo" fixes the date there and tells both people itself
  if (lead.demoDate && !demo) return { done: `The demo was arranged in the admin panel, for ${lead.demoDate}.` };

  const since = ms(told?.finishedAt) || ms(assignedAt) || ms(choice?.at) || ms(top3?.at) || now.getTime();

  // The agreement never holds up the parent: a problem with it is only noted
  if (steps.agreement !== false && runs[`agreement:${assigned}`]?.status !== "done") {
    const agreement = send("agreement", assigned, since);
    if (!agreement.person) return agreement;
    notes.push(agreement.person);
  }

  if (!demo?.sends?.some((s) => s.status === "Sent")) return send("demo", assigned, since);

  const picked = demo.pick ? `${demo.pick.dateLabel}, ${demo.pick.slotLabel}` : "";
  const tutor = demo.tutorName || "The tutor";
  if (demo.status === "tutor_busy") {
    const answer = String(ms(demo.tutorRepliedAt));
    const earlier = Object.keys(runs).filter((k) => k.startsWith("demoAgain:") && k !== `demoAgain:${answer}`).length;
    if (earlier >= MAX_DEMO_AGAIN) return { person: `${tutor} could not take any of the ${earlier + 1} times the parent picked. Arrange the demo by phone.` };
    return send("demoAgain", answer, ms(demo.tutorRepliedAt));
  }
  if (demo.status === "sent") {
    return now - ms(demo.lastSentAt) > PARENT_HOURS * HOUR
      ? { person: `The parent has not picked a demo time since ${when(demo.lastSentAt)}.` }
      : { wait: "the parent to pick a demo time", at: null };
  }
  if (demo.status === "picked") {
    if (demo.tutorAsk?.status !== "Sent") {
      return { person: `The parent picked ${picked}, but the tutor could not be asked: ${demo.tutorAsk?.failureReason || "unknown reason"}` };
    }
    return now - ms(demo.tutorAsk.at) > TUTOR_HOURS * HOUR
      ? { person: `${tutor} has not answered about the demo on ${picked}.` }
      : { wait: "the tutor to confirm the demo time", at: null };
  }
  if (demo.status !== "confirmed" || !demo.pick) return { person: "The demo time is not clear." };
  if (demo.parentNotice && demo.parentNotice.status !== "Sent") {
    notes.push(`The parent was not told that the demo is confirmed: ${demo.parentNotice.failureReason || "unknown reason"}`);
  }

  if (feedback?.submittedAt) return { done: "The parent gave feedback. What comes next is for a person." };
  if (feedback?.sends?.some((s) => s.status === "Sent")) return { done: "The feedback form is with the parent." };
  const ends = ms(`${demo.pick.date}T${demo.pick.slot}:00+05:30`) + HOUR;
  return { waiting: `Demo on ${picked}`, ...send("feedback", assigned, ends + FEEDBACK_HOURS_AFTER * HOUR) };
}

/* ── Doing it ────────────────────────────────────────────────────────────── */

/** What a stage function answered → how the step is recorded. */
export function outcomeOf(step, r) {
  const reason = r?.failureReason || r?.reason || "";
  if (!r) return { status: "failed", reason: "No answer." };
  if (r.blocked) return { status: "stopped", reason: reason || "It could not be sent." };
  if (step === "inviteMore") {
    return r.sent ? { status: "done", detail: `${people(r.sent, "tutor")} invited` } : { status: "stopped", reason: "Nobody else on the shortlist could be invited." };
  }
  if (step === "fullverify" || step === "agreement") {
    const part = step === "agreement" ? "agreement" : "profile";
    const rows = (r.tutors || []).map((t) => t[part]).filter(Boolean);
    if (r.sent) return { status: "done", detail: "Sent" };
    const failed = rows.find((x) => x.willSend && !x.sent);
    if (failed) return { status: "failed", reason: failed.failureReason || "unknown reason" };
    const stuck = rows.find((x) => x.needed && !/^Already sent/.test(x.reason || ""));
    return stuck ? { status: "stopped", reason: stuck.reason } : { status: "done", detail: rows[0]?.reason || "Nothing needed" };
  }
  if (r.sent) return { status: "done", detail: r.tutorName || (r.offeredCount ? people(r.offeredCount, "option") : "Sent") };
  if (r.willSend === false) return { status: "done", detail: r.reason || "Already sent" };
  // Some option cards are on the parent's phone already; another try would repeat them
  if (step === "top3" && r.cardsSent) {
    return { status: "stopped", reason: `The tutor cards reached the parent, but the message to choose between them did not: ${reason || "unknown reason"}` };
  }
  return { status: "failed", reason: reason || "unknown reason" };
}

/** nextStep, with the rule that partial tutors get their message before the parent gets their card. */
export async function planFor(state, settings, d, now = new Date()) {
  const plan = nextStep(state, settings, now);
  if (plan.step !== "top3") return plan;
  const waiting = await d.unverified(state);
  if (!waiting.length) return plan;
  const who = waiting.map((w) => w.tutorCode || w.name).sort().join("+");
  return { waiting: plan.waiting, notes: plan.notes, ...dueStep({ runs: state.runs, steps: settings.steps }, "fullverify", who, plan.at, now) };
}

/** One pass over the enquiries under way. `deps` is injectable for tests. */
export async function sweepAutoSteps(deps, now = new Date()) {
  const d = deps || (await defaultDeps());
  const settings = await d.settings();
  if (!settings.on) return { skipped: "switched off" };
  if (!d.sendingEnabled()) return { skipped: "Panel 2 sending is off (PANEL_SENDING_ENABLED)" };

  if (isQuiet(now)) return { skipped: "night" };

  const states = await d.loadActive(settings.since, now);
  const out = { checked: states.length, sent: 0, failed: 0, stopped: 0, steps: [] };
  let inARow = 0;

  for (const state of states) {
    if (out.sent + out.failed >= MAX_PER_SWEEP || inARow >= 3) break;
    const plan = await planFor(state, settings, d, now);
    if (!plan.step || now < plan.at) continue;

    // Switched off, or done by hand, while this pass was going on
    if (!(await d.settings()).on) break;
    const requirementId = state.lead.requirementId;
    const free = d.lock(requirementId, plan.step, state);
    if (!free) continue;
    try {
      if (!(await d.claim(requirementId, plan, now))) continue;
      let result;
      try {
        result = outcomeOf(plan.step, await d.run(plan.step, state));
      } catch (err) {
        console.error(`[AutoSteps] ${requirementId} ${plan.step}:`, err.message);
        result = { status: "failed", reason: err.message };
      }
      await d.finish(requirementId, plan.key, result);
      out[result.status === "done" ? "sent" : result.status] += 1;
      out.steps.push({ requirementId, step: plan.step, ...result });
      inARow = result.status === "failed" ? inARow + 1 : 0;
      console.log(`[AutoSteps] ${requirementId}: ${plan.step} ${result.status}${result.reason ? ` (${result.reason})` : ""}`);
    } finally {
      free();
    }
  }
  return out;
}

let sweeping = false;

export function startAutoSteps() {
  console.log(`[AutoSteps] Panel 2's later steps are looked at every ${SWEEP_MINUTES} min; they go by themselves only while switched on in Panel 2 → Auto.`);
  const tick = async () => {
    if (sweeping) return;
    sweeping = true;
    try { await sweepAutoSteps(); } catch (err) { console.error("[AutoSteps] error:", err.message); } finally { sweeping = false; }
  };
  setTimeout(tick, 60 * 1000);
  setInterval(tick, SWEEP_MINUTES * MIN);
}

async function defaultDeps() {
  const { storeDeps } = await import("./autoStepsStore.js");
  return storeDeps();
}
