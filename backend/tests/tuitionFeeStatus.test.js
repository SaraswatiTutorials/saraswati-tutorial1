// A month's tuition fee is payable only once all its classes are marked Done.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tuitionFeeStatus } from "../utils/packageCycle.js";

const month = (n, done, total = 12) => ({
  cycleNumber: n, totalScheduled: total, completedCount: done,
  logs: [...Array.from({ length: done }, (_, i) => ({ status: "Done", date: `2026-1${n}-${String(i + 1).padStart(2, "0")}` })), { status: "Missed", date: `2026-1${n}-28` }],
});

test("a month in progress is not payable, and says how many classes are left", () => {
  assert.deepEqual(tuitionFeeStatus([month(1, 11)], 1), { current: { month: 1, total: 12, done: 11, left: 1, completedOn: "" }, payable: null });
});

test("the month just completed is payable, while the next is in progress", () => {
  const fee = tuitionFeeStatus([month(1, 12), month(2, 3)], 2);
  assert.deepEqual([fee.payable.month, fee.payable.total, fee.payable.completedOn], [1, 12, "2026-11-12"]);
  assert.deepEqual([fee.current.month, fee.current.left], [2, 9]);
});

test("a month that was closed with classes still left is not payable", () => {
  assert.equal(tuitionFeeStatus([month(1, 8), month(2, 0)], 2).payable, null);
});

test("extra classes do not count past the total, and no months means nothing to show", () => {
  assert.deepEqual([tuitionFeeStatus([month(1, 13)], 1).payable.done, tuitionFeeStatus([month(1, 13)], 1).current.left], [12, 0]);
  assert.deepEqual(tuitionFeeStatus([], 1), { current: null, payable: null });
});
