// Unfinished tutor registrations are kept 150 days, also in a database whose
// index was made when it was 30. The collection is a stand-in in memory.
import { test } from "node:test";
import assert from "node:assert/strict";
import TutorRegistrationDraft from "../models/TutorRegistrationDraft.js";
import { syncDraftExpiry } from "../utils/draftExpiry.js";

const DAY = 24 * 60 * 60;
function fake(indexes, commandError) {
  const did = [];
  return { did, collectionName: "tutorregistrationdrafts",
    indexes: async () => { if (indexes instanceof Error) throw indexes; return indexes; },
    dropIndex: async (name) => { did.push(["drop", name]); },
    createIndex: async (key, o) => { did.push(["create", o.expireAfterSeconds]); },
    db: { command: async (c) => { if (commandError) throw commandError; did.push(["collMod", c.collMod, c.index.expireAfterSeconds]); } } };
}
const ttl = (days) => [{ name: "_id_", key: { _id: 1 } }, { name: "updatedAt_1", key: { updatedAt: 1 }, expireAfterSeconds: days * DAY }];
const failure = (code) => Object.assign(new Error("no"), { code });

test("the model keeps drafts for 150 days", () => {
  const [, options] = TutorRegistrationDraft.schema.indexes().find(([key]) => key.updatedAt);
  assert.equal(options.expireAfterSeconds, 150 * DAY);
});

test("a 30-day index becomes 150 days, once", async () => {
  const c = fake(ttl(30));
  assert.equal(await syncDraftExpiry(c), "updated");
  assert.deepEqual(c.did, [["collMod", "tutorregistrationdrafts", 150 * DAY]]);
  const done = fake(ttl(150));
  assert.equal(await syncDraftExpiry(done), "unchanged");
  assert.deepEqual(done.did, []);
});

test("without permission to change it, the index is made again; other errors are not hidden", async () => {
  const c = fake(ttl(30), failure(13));
  assert.equal(await syncDraftExpiry(c), "updated");
  assert.deepEqual(c.did, [["drop", "updatedAt_1"], ["create", 150 * DAY]]);
  const down = fake(ttl(30), failure(6));
  await assert.rejects(syncDraftExpiry(down));
  assert.deepEqual(down.did, []);
});

test("a new database is left to Mongoose", async () => {
  assert.equal(await syncDraftExpiry(fake(failure(26))), "missing");
});
