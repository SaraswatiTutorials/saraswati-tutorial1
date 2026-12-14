// The automatic steps' records: a step can be claimed once, and the switch remembers
// when it was first turned on. MongoDB is replaced with a small in-memory stand-in.
import { test, describe, mock, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

let data = {};
const matches = (row, q) => Object.entries(q).every(([k, v]) => row[k] === v);
const setPath = (row, path, value) => {
  const keys = path.split(".");
  const last = keys.pop();
  let at = row;
  for (const k of keys) at = at[k] ||= {};
  at[last] = value;
};
const collection = (name) => {
  const rows = (data[name] ||= []);
  return {
    findOne: async (q) => rows.find((r) => matches(r, q)) || null,
    async insertOne(row) {
      if (rows.some((r) => r._id === row._id)) throw Object.assign(new Error("duplicate"), { code: 11000 });
      rows.push({ ...row });
    },
    async updateOne(q, { $set = {}, $inc = {} }, { upsert } = {}) {
      let row = rows.find((r) => matches(r, q));
      if (!row && upsert) rows.push((row = { ...q }));
      if (!row) return { modifiedCount: 0 };
      for (const [k, v] of Object.entries($set)) setPath(row, k, v);
      for (const [k, v] of Object.entries($inc)) row[k] = (row[k] || 0) + v;
      return { modifiedCount: 1 };
    },
  };
};

let store;
before(async () => {
  mock.module("mongoose", { defaultExport: { connection: { get db() { return { collection }; } } } });
  const at = (rel) => new URL(`../${rel}`, import.meta.url).href;
  mock.module(at("models/ParentEnquiry.js"), { defaultExport: {} });
  mock.module(at("utils/pipelineStages.js"), { namedExports: { INVITE_SIZE: 10, SHORTLIST_SIZE: 20, panelSendingEnabled: () => true, fullVerificationOf: async () => [] } });
  mock.module(at("utils/topThreeScheduler.js"), { namedExports: { rankInterested: () => [] } });
  store = await import(at("utils/autoStepsStore.js"));
});
beforeEach(() => { data = {}; });

const NOW = new Date("2026-12-15T06:30:00Z");
const later = (min) => new Date(NOW.getTime() + min * 60000);

describe("claiming a step", () => {
  const plan = { step: "top3", key: "top3" };

  test("only the first caller gets it", async () => {
    const d = store.storeDeps();
    assert.equal(await d.claim("REQ-1", plan, NOW), true);
    assert.equal(await d.claim("REQ-1", plan, NOW), false);
    assert.equal(await d.claim("REQ-2", plan, NOW), true);
  });

  test("a step that went out or was stopped is never given again; a failed one is, counting the tries", async () => {
    const d = store.storeDeps();
    await d.claim("REQ-1", plan, NOW);
    for (const status of ["done", "stopped"]) {
      await d.finish("REQ-1", "top3", { status });
      assert.equal(await d.claim("REQ-1", plan, later(40)), false, status);
    }
    await d.finish("REQ-1", "top3", { status: "failed", reason: "Odoo is down" });
    assert.equal(await d.claim("REQ-1", plan, later(40)), true);
    assert.equal(data.panel2_auto_steps[0].attempts, 2);
  });

  test("the lock is the same one as the button's", async () => {
    const { runningStages, stageKey } = await import("../utils/stageLock.js");
    const d = store.storeDeps();
    const state = { lead: { assignedTutorId: "T9" } };
    runningStages.add(stageKey("REQ-1", "verify", "T9"));
    assert.equal(d.lock("REQ-1", "agreement", state), null);
    runningStages.clear();
    const free = d.lock("REQ-1", "demoAgain", state);
    assert.ok(runningStages.has("REQ-1|demo"));
    free();
    assert.equal(runningStages.size, 0);
  });
});

describe("the switch", () => {
  test("off until switched on, and it remembers when that first was", async () => {
    assert.deepEqual([(await store.readSettings()).on, (await store.readSettings()).since], [false, null]);
    await store.saveSettings({ on: true }, NOW);
    await store.saveSettings({ on: false }, later(60));
    const s = await store.saveSettings({ on: true }, later(120));
    assert.deepEqual([s.on, s.since], [true, NOW]);
  });

  test("one step can be switched off; an unknown one is refused", async () => {
    const s = await store.saveSettings({ step: "demoAgain", enabled: false }, NOW);
    assert.deepEqual([s.on, s.steps], [false, { demoAgain: false }]);
    await assert.rejects(store.saveSettings({ step: "everything", enabled: true }, NOW), /Unknown step/);
  });
});
