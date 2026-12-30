// The demo form takes a complete number only: a 9-digit one can't be called back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isParentPhone } from "../utils/parentPhone.js";
import { isParentPhone as onTheForm } from "../../frontend/src/utils/parentPhone.js";

const good = ["9876543210", "98765 43210", "+91 98765-43210", "919876543210", "09876543210", "+971 50 123 4567"];
const bad = ["", null, undefined, "798077510", "98765432101", "1234567890", "+91 98765 4321", "98765abcde", "+12"];

for (const [where, check] of [["server", isParentPhone], ["form", onTheForm]]) {
  test(`${where}: complete numbers are accepted, short and wrong ones are not`, () => {
    for (const number of good) assert.equal(check(number), true, number);
    for (const number of bad) assert.equal(check(number), false, String(number));
  });
}
