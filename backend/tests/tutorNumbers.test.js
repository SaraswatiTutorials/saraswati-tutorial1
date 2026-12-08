import test from "node:test";
import assert from "node:assert/strict";
import { whatsappNumberOf, whatsappNumberForPartial } from "../utils/tutorNumbers.js";

// What a lookup by number finds: every tutor whose phone or WhatsApp number matches a pattern in the query.
const finder = (tutors) => async (query) => tutors.filter((t) =>
  query.$or.some((cond) => { const [field, re] = Object.entries(cond)[0]; return re.test(String(t[field] || "")); }));

test("a registered tutor is messaged on the WhatsApp number, and on the phone number only when there is none", () => {
  assert.equal(whatsappNumberOf({ phone: "9811111111", whatsapp: "9822222222" }), "9822222222");
  assert.equal(whatsappNumberOf({ phone: "9811111111", whatsapp: "" }), "9811111111");
  assert.equal(whatsappNumberOf({ whatsapp: " 9822222222 " }), "9822222222");
  assert.equal(whatsappNumberOf(null), "");
});

test("a short-form entry nobody else matches keeps its own number", async () => {
  const number = await whatsappNumberForPartial({ whatsapp: "9811111111" }, { findTutors: finder([]) });
  assert.equal(number, "9811111111");
});

test("the short form held the phone number: the full registration's WhatsApp number is used", async () => {
  const tutors = [{ phone: "+91 98111 11111", whatsapp: "9822222222", status: "pending" }];
  const number = await whatsappNumberForPartial({ whatsapp: "9811111111" }, { findTutors: finder(tutors) });
  assert.equal(number, "9822222222");
});

test("the short form already held the WhatsApp number: it stays", async () => {
  const tutors = [{ phone: "9833333333", whatsapp: "9811111111", status: "approved" }];
  const number = await whatsappNumberForPartial({ whatsapp: "9811111111" }, { findTutors: finder(tutors) });
  assert.equal(number, "9811111111");
});

test("a registration with no WhatsApp number of its own changes nothing", async () => {
  const tutors = [{ phone: "9811111111", whatsapp: "", status: "approved" }];
  const number = await whatsappNumberForPartial({ whatsapp: "9811111111" }, { findTutors: finder(tutors) });
  assert.equal(number, "9811111111");
});

test("with two registrations on the phone number, the approved one's WhatsApp number wins", async () => {
  const tutors = [
    { phone: "9811111111", whatsapp: "9844444444", status: "pending" },
    { phone: "9811111111", whatsapp: "9822222222", status: "approved" },
  ];
  const number = await whatsappNumberForPartial({ whatsapp: "9811111111" }, { findTutors: finder(tutors) });
  assert.equal(number, "9822222222");
});

test("a number too short to match, or a failed lookup, falls back to the entry's own number", async () => {
  let asked = false;
  const short = await whatsappNumberForPartial({ whatsapp: "98111" }, { findTutors: async () => { asked = true; return []; } });
  assert.equal(short, "98111");
  assert.equal(asked, false);

  const failed = await whatsappNumberForPartial({ whatsapp: "9811111111" }, { findTutors: async () => { throw new Error("database down"); } });
  assert.equal(failed, "9811111111");
});
