// Panel 2's automatic steps: what goes next, when, and when it is left to a person.
// No database and no WhatsApp: the rules are pure, and the sweep gets stand-ins.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { nextStep, sweepAutoSteps, outcomeOf, isQuiet, afterQuiet, planFor, AUTO_STEPS } from "../utils/autoSteps.js";

const ist = (day, time) => new Date(`2026-12-${day}T${time}:00+05:30`);
const NOON = ist(15, "12:00");
const before = (hours, from = NOON) => new Date(from.getTime() - hours * 3600000);
const lead = (over = {}) => ({ requirementId: "REQ-1", parentName: "Asha", status: "New Lead", ...over });
const tutor = (code, saidYesAt) => ({ tutorId: `id-${code}`, tutorCode: code, name: code, saidYesAt });
const invites = (at, n = 10) => Array.from({ length: n }, () => ({ at, status: "Sent" }));
const state = (over = {}) => ({ lead: lead(), invites: invites(before(8)), ranked: [], notInvited: 10, top3: null, choice: null, demo: null, feedback: null, runs: {}, ...over });
const next = (s, now = NOON, settings = {}) => nextStep(s, settings, now);
const due = (p, now = NOON) => Boolean(p.step) && now >= p.at;

describe("tutor options to the parent", () => {
  const yes = (n, at) => Array.from({ length: n }, (_, i) => tutor(`T${i}`, at));

  test("one yes waits for the 7 hours, then goes", () => {
    const s = (h) => state({ invites: invites(before(h)), ranked: yes(1, before(h - 0.5)) });
    assert.equal(due(next(s(6))), false);
    assert.deepEqual([next(s(7.1)).step, due(next(s(7.1)))], ["top3", true]);
  });

  test("three yeses go after 2 hours", () => {
    const s = (h) => state({ invites: invites(before(h)), ranked: yes(3, before(h - 0.2)) });
    assert.equal(due(next(s(1.5))), false);
    assert.equal(due(next(s(2.1))), true);
  });

  test("a yes that comes a day later is offered straight away, not called late", () => {
    const p = next(state({ invites: invites(before(60)), ranked: yes(1, before(0.1)), notInvited: 0 }));
    assert.deepEqual([p.step, due(p)], ["top3", true]);
  });

  test("already offered: waits for the parent, and asks for a person after a day", () => {
    assert.match(next(state({ top3: { sent: true, at: before(3) } })).wait, /pick a tutor/);
    assert.match(next(state({ top3: { sent: true, at: before(30) } })).person, /has not picked/);
  });
});

describe("nobody said yes", () => {
  test("10 more are invited after 7 hours, once", () => {
    assert.equal(due(next(state({ invites: invites(before(3)) }))), false);
    const p = next(state());
    assert.deepEqual([p.step, due(p)], ["inviteMore", true]);

    const after = { inviteMore: { status: "done", finishedAt: before(1) } };
    const second = state({ invites: [...invites(before(8)), ...invites(before(1))], notInvited: 0, runs: after });
    assert.match(next(second).wait, /say yes/);
    const over = state({ invites: [...invites(before(20)), ...invites(before(8))], notInvited: 0, runs: after });
    assert.match(next(over).person, /20 tutors asked/);
  });

  test("with nobody left on the shortlist a person is asked", () => {
    assert.match(next(state({ notInvited: 0 })).person, /nobody else is on the shortlist/);
  });
});

describe("the parent picks a tutor", () => {
  const offered = { top3: { sent: true, at: before(2) } };
  const choice = (over) => ({ at: before(0.5), text: "Tutor 2", certain: true, tutorId: "id-B", tutorCode: "B", name: "Bela", ...over });

  test("a tap tells that tutor, a few minutes later", () => {
    const p = next(state({ ...offered, choice: choice() }));
    assert.deepEqual([p.step, p.key, due(p)], ["selected", "selected:id-B", true]);
    assert.equal(due(next(state({ ...offered, choice: choice({ at: before(0.01) }) }))), false);
  });

  test("a bare “2” is left for a person", () => {
    assert.match(next(state({ ...offered, choice: choice({ text: "2", certain: false }) })).person, /probably means Bela/);
  });

  test("a pick from before these options does not count", () => {
    assert.match(next(state({ ...offered, choice: choice({ at: before(50) }) })).wait, /pick a tutor/);
  });

  test("picking somebody else after the first was told stops everything", () => {
    const p = next(state({
      ...offered, lead: lead({ assignedTutorId: "id-A", assignedTutor: "Anil" }),
      runs: { "selected:id-A": { status: "done", finishedAt: before(1) } }, choice: choice(),
    }));
    assert.match(p.person, /picked Bela after Anil was told/);
  });
});

describe("once a tutor is confirmed", () => {
  const told = { "selected:id-B": { status: "done", finishedAt: before(0.2) } };
  const signed = { ...told, "agreement:id-B": { status: "done", finishedAt: before(0.1) } };
  const withB = (over) => state({ lead: lead({ assignedTutorId: "id-B", assignedTutor: "Bela" }), top3: { sent: true, at: before(3) }, runs: signed, ...over });
  const pick = { date: "2026-12-15", slot: "09:00", dateLabel: "Tue, 15 Dec 2026", slotLabel: "9:00 AM – 10:00 AM" };
  const demo = (over) => ({ tutorName: "Bela", sends: [{ status: "Sent" }], lastSentAt: before(1), ...over });

  test("the agreement goes, then the demo link", () => {
    assert.equal(next(withB({ runs: told })).step, "agreement");
    assert.equal(next(withB()).step, "demo");
  });

  test("an agreement that cannot be sent is noted, and the parent still gets the demo link", () => {
    const p = next(withB({ runs: { ...told, "agreement:id-B": { status: "stopped", reason: "Template not approved" } } }));
    assert.equal(p.step, "demo");
    assert.deepEqual(p.notes, ["Template not approved"]);
  });

  test("a demo arranged in the admin panel is left alone", () => {
    const p = next(withB({ runs: {}, lead: lead({ assignedTutorId: "id-B", assignedTutor: "Bela", demoDate: "2026-12-20" }) }));
    assert.match(p.done, /admin panel/);
  });

  test("a busy tutor: the parent is asked again, twice at most", () => {
    const busy = (at, runs) => next(withB({ demo: demo({ status: "tutor_busy", tutorRepliedAt: at }), runs: { ...signed, ...runs } }));
    assert.equal(busy(before(0.1), {}).step, "demoAgain");
    const twice = { "demoAgain:1": { status: "done" }, "demoAgain:2": { status: "done" } };
    assert.match(busy(before(0.1), twice).person, /by phone/);
  });

  test("a tutor who does not answer the demo time is for a person after 6 hours", () => {
    const asked = (h) => next(withB({ demo: demo({ status: "picked", pick, tutorAsk: { status: "Sent", at: before(h) } }) }));
    assert.match(asked(2).wait, /tutor to confirm/);
    assert.match(asked(7).person, /has not answered/);
  });

  test("the feedback form goes an hour after the class, once, and not days later", () => {
    const at = (now) => next(withB({ demo: demo({ status: "confirmed", pick, parentNotice: { status: "Sent" } }) }), now);
    assert.equal(due(at(ist(15, "10:30")), ist(15, "10:30")), false);
    assert.deepEqual([at(ist(15, "11:05")).step, due(at(ist(15, "11:05")), ist(15, "11:05"))], ["feedback", true]);
    assert.match(at(ist(18, "12:00")).person, /too long ago/);
    assert.match(next(withB({ demo: demo({ status: "confirmed", pick }), feedback: { sends: [{ status: "Sent" }] } })).done, /with the parent/);
  });
});

describe("what holds a step back", () => {
  test("nothing is due between 9 PM and 8 AM", () => {
    assert.deepEqual([isQuiet(ist(15, "20:59")), isQuiet(ist(15, "21:00")), isQuiet(ist(15, "07:59")), isQuiet(ist(15, "08:00"))], [false, true, true, false]);
    assert.deepEqual(afterQuiet(ist(15, "22:30")), ist(16, "08:00"));
    assert.deepEqual(afterQuiet(ist(15, "03:00")), ist(15, "08:00"));
    assert.deepEqual(afterQuiet(NOON), NOON);
  });

  test("a finished enquiry gets nothing", () => {
    for (const status of ["Rejected", "Lost", "Won", "Enrolled"]) assert.ok(next(state({ lead: lead({ status }) })).done, status);
  });

  test("a tutor removed by an admin stops it", () => {
    assert.match(next(state({ lead: lead({ tutorUnassignedAt: before(1) }) })).person, /removed by an admin/);
  });

  test("a step switched off is left for the button", () => {
    const p = next(state({ ranked: [tutor("A", before(7))] }), NOON, { steps: { top3: false } });
    assert.match(p.person, /switched off here/);
  });

  test("a failed step waits half an hour, and stops after three tries", () => {
    const s = (run) => next(state({ ranked: [tutor("A", before(7))], runs: { top3: run } }));
    assert.equal(due(s({ status: "failed", attempts: 1, finishedAt: before(0.2) })), false);
    assert.equal(due(s({ status: "failed", attempts: 1, finishedAt: before(0.6) })), true);
    assert.match(s({ status: "failed", attempts: 3, reason: "Odoo is down", finishedAt: before(5) }).person, /failed 3 times: Odoo is down/);
  });

  test("a step interrupted half way is never sent again by itself", () => {
    const s = (h) => next(state({ ranked: [tutor("A", before(7))], runs: { top3: { status: "running", startedAt: before(h) } } }));
    assert.ok(s(0.05).wait);
    assert.match(s(1).person, /interrupted/);
  });
});

describe("the sweep", () => {
  const world = (over = {}) => {
    const w = { on: true, runs: {}, ran: [], locked: false, unverified: [], answer: () => ({ sent: true, offeredCount: 1 }), states: [state({ ranked: [tutor("A", before(7))] })], ...over };
    w.deps = {
      settings: async () => ({ on: w.on, since: before(100), steps: {} }),
      sendingEnabled: () => w.sending !== false,
      loadActive: async () => w.states.map((s) => ({ ...s, runs: { ...s.runs, ...w.runs } })),
      unverified: async () => w.unverified,
      lock: () => (w.locked ? null : () => {}),
      claim: async (req, { key }) => { if (w.runs[key] && w.runs[key].status !== "failed") return false; w.runs[key] = { status: "running", attempts: (w.runs[key]?.attempts || 0) + 1, startedAt: NOON }; return true; },
      finish: async (req, key, r) => { Object.assign(w.runs[key], r, { finishedAt: NOON }); },
      run: async (step) => { w.ran.push(step); const r = w.answer(step); if (step === "fullverify") w.unverified = []; return r; },
    };
    return w;
  };

  test("sends what is due, and never the same step again", async () => {
    const w = world();
    assert.equal((await sweepAutoSteps(w.deps, NOON)).sent, 1);
    await sweepAutoSteps(w.deps, NOON);
    assert.deepEqual(w.ran, ["top3"]);
  });

  test("switched off, sending off, or at night: nothing goes", async () => {
    for (const over of [{ on: false }, { sending: false }]) {
      const w = world(over);
      assert.ok((await sweepAutoSteps(w.deps, NOON)).skipped);
      assert.deepEqual(w.ran, []);
    }
    const w = world();
    assert.equal((await sweepAutoSteps(w.deps, ist(15, "22:00"))).skipped, "night");
    assert.deepEqual(w.ran, []);
  });

  test("a button already sending the same step is left to finish", async () => {
    const w = world({ locked: true });
    await sweepAutoSteps(w.deps, NOON);
    assert.deepEqual(w.ran, []);
  });

  test("partial tutors get full verification first, and the parent the options next time", async () => {
    const w = world({ unverified: [{ tutorCode: "A", name: "A", waiting: true }] });
    w.answer = (step) => (step === "fullverify" ? { sent: 1, tutors: [{ profile: { needed: true, willSend: true, sent: true } }] } : { sent: true });
    await sweepAutoSteps(w.deps, NOON);
    assert.deepEqual(w.ran, ["fullverify"]);
    await sweepAutoSteps(w.deps, NOON);
    assert.deepEqual(w.ran, ["fullverify", "top3"]);
  });

  test("verification that cannot be sent shows up for a person", async () => {
    const w = world({ unverified: [{ tutorCode: "A", waiting: true }], runs: { "fullverify:A": { status: "stopped", reason: "No WhatsApp number" } } });
    const [s] = await w.deps.loadActive();
    assert.equal((await planFor(s, { steps: {} }, w.deps, NOON)).person, "No WhatsApp number");
  });

  test("three failures in a row end the run", async () => {
    const many = Array.from({ length: 8 }, (_, i) => state({ lead: lead({ requirementId: `REQ-${i}` }), ranked: [tutor("A", before(7))] }));
    const w = world({ states: many, answer: () => ({ sent: false, failureReason: "Odoo is down" }) });
    w.deps.claim = async () => true;
    w.deps.finish = async () => {};
    const out = await sweepAutoSteps(w.deps, NOON);
    assert.equal(out.failed, 3);
  });

  test("switching it off during a run stops before the next message", async () => {
    const w = world({ states: [state({ ranked: [tutor("A", before(7))] }), state({ lead: lead({ requirementId: "REQ-2" }), ranked: [tutor("A", before(7))] })] });
    w.deps.claim = async () => true;
    w.deps.finish = async () => { w.on = false; };
    await sweepAutoSteps(w.deps, NOON);
    assert.deepEqual(w.ran, ["top3"]);
  });
});

describe("how an answer is recorded", () => {
  test("refused by the step itself: for a person, not retried", () => {
    assert.deepEqual(outcomeOf("top3", { blocked: true, reason: "No phone" }), { status: "stopped", reason: "No phone" });
  });
  test("cards went but the options did not: not retried, or the cards would go twice", () => {
    assert.equal(outcomeOf("top3", { sent: false, cardsSent: 2, failureReason: "x" }).status, "stopped");
    assert.equal(outcomeOf("top3", { sent: false, cardsSent: 0, failureReason: "x" }).status, "failed");
  });
  test("an agreement already signed or just sent needs nothing", () => {
    const row = (agreement) => ({ sent: 0, tutors: [{ agreement }] });
    assert.equal(outcomeOf("agreement", row({ needed: false, willSend: false, reason: "Signed 3 Dec" })).status, "done");
    assert.equal(outcomeOf("agreement", row({ needed: true, willSend: false, reason: "Already sent 14 Dec" })).status, "done");
    assert.equal(outcomeOf("agreement", row({ needed: true, willSend: false, reason: "No WhatsApp number" })).status, "stopped");
    assert.equal(outcomeOf("agreement", { sent: 0, tutors: [{ agreement: { needed: true, willSend: true, sent: false, failureReason: "Odoo" } }] }).status, "failed");
  });
  test("every step has a name and says when it goes", () => {
    for (const s of AUTO_STEPS) assert.ok(s.key && s.label && s.when);
  });
});
