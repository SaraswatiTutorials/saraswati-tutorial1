// The Odoo login is made once and reused; refused logins and errors are not kept.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeOdooUidCache } from "../utils/odooUidCache.js";

test("logs in once and reuses the user ID", async () => {
  let logins = 0;
  const cache = makeOdooUidCache(async () => { logins++; return 2; });
  for (let i = 0; i < 50; i++) assert.equal(await cache.get(), 2);
  assert.equal(logins, 1);
});

test("calls made at the same time share one login", async () => {
  let logins = 0;
  const cache = makeOdooUidCache(async () => { logins++; await new Promise((r) => setTimeout(r, 10)); return 7; });
  const uids = await Promise.all(Array.from({ length: 20 }, () => cache.get()));
  assert.deepEqual(new Set(uids), new Set([7]));
  assert.equal(logins, 1);
});

test("a refused login is passed back and tried again next time", async () => {
  const answers = [false, 0, 2];
  let logins = 0;
  const cache = makeOdooUidCache(async () => answers[logins++]);
  assert.equal(await cache.get(), false);
  assert.equal(await cache.get(), 0);
  assert.equal(await cache.get(), 2);
  assert.equal(await cache.get(), 2);
  assert.equal(logins, 3);
});

test("an error is thrown to the caller and not kept", async () => {
  let logins = 0;
  const cache = makeOdooUidCache(async () => { logins++; if (logins === 1) throw new Error("Odoo connection failed"); return 2; });
  await assert.rejects(cache.get(), /connection failed/);
  assert.equal(await cache.get(), 2);
  assert.equal(logins, 2);
});

test("logs in again once the saved login is older than the limit", async () => {
  let t = 0, logins = 0;
  const cache = makeOdooUidCache(async () => { logins++; return 2; }, { ttlMs: 1000, now: () => t });
  await cache.get();
  t = 999; await cache.get();
  assert.equal(logins, 1);
  t = 1000; await cache.get();
  assert.equal(logins, 2);
});

test("clear() forces a fresh login", async () => {
  let logins = 0;
  const cache = makeOdooUidCache(async () => { logins++; return 2; });
  await cache.get();
  cache.clear();
  await cache.get();
  assert.equal(logins, 2);
});
