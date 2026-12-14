// Unfinished partial tutor forms: what is kept of them, and how the admin sees it.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { cleanPartialDraft, draftFields, stoppedAt, onePerPerson, incompleteForms } from "../utils/partialTutorDraft.js";

const ID = "draft-aaaaaaaaaaaaaaaa";
const at = (minutes) => new Date(Date.UTC(2026, 11, 14, 6, minutes));
const pin = { latitude: 12.9352, longitude: 77.6245, placeLabel: "Koramangala, Bengaluru", pincode: "560034" };
const draft = (fields) => ({ _id: ID, name: "", whatsapp: "", experience: "", occupation: "", location: {}, consent: false, createdAt: at(0), updatedAt: at(1), ...fields });

describe("what is saved", () => {
  test("a half-typed number is kept as typed, and text is clipped", () => {
    const { value } = cleanPartialDraft({ draftId: ID, name: ` ${"a".repeat(300)} `, whatsapp: "+98 765" });
    assert.equal(value.whatsapp, "98765");
    assert.equal(value.name.length, 100);
  });

  test("only the form's own choices are kept, never an object", () => {
    const { value } = cleanPartialDraft({ draftId: ID, name: { $gt: "" }, experience: "forever", occupation: ["Student"], whatsapp: "9", location: "x" });
    assert.deepEqual([value.name, value.experience, value.occupation], ["", "", ""]);
    assert.equal(value.location.latitude, null);
  });

  test("a location needs both coordinates, and is 'saved' only when the form says so", () => {
    const clean = (location) => cleanPartialDraft({ draftId: ID, name: "Priya", location }).value.location;
    assert.equal(clean({ ...pin, longitude: null }).latitude, null);
    assert.equal(clean({ ...pin, latitude: 400 }).latitude, null);
    assert.equal(clean(pin).saved, false);
    assert.equal(clean({ ...pin, saved: true }).saved, true);
  });

  test("a form with nothing in it is not a draft", () => {
    assert.equal(cleanPartialDraft({ draftId: ID, location: { city: "Bangalore" } }).empty, true);
  });
});

describe("where they stopped", () => {
  const full = {
    name: "Priya Rao", whatsapp: "9876543210", experience: "3 year", occupation: "Student",
    location: { ...pin, houseDetails: "Flat 4B", saved: true }, consent: true,
  };
  const stop = (fields) => stoppedAt(draftFields(draft(fields)));

  test("it is the first question not completed", () => {
    assert.equal(stop({}), "Full name");
    assert.equal(stop({ name: "Priya Rao", whatsapp: "98765" }), "WhatsApp number");
    assert.equal(stop({ ...full, location: {} }), "Location");
    assert.equal(stop({ ...full, consent: false }), "Consent");
    assert.equal(stop(full), "Filled in everything, but did not press Submit");
  });

  test("a half-done answer says what is missing", () => {
    const note = (key, fields) => draftFields(draft(fields)).find((f) => f.key === key).note;
    assert.equal(note("whatsapp", { whatsapp: "98765" }), "Only 5 of 10 digits typed");
    assert.equal(note("location", { location: pin }), "Chosen on the map, but not saved by the tutor");
    assert.equal(note("location", { location: { houseDetails: "Flat 4B" } }), "No place chosen on the map");
    assert.equal(note("location", full), "");
  });
});

describe("one row per person", () => {
  test("the same number is one person: the newest answers, gaps filled from the older", () => {
    const rows = onePerPerson([
      draft({ _id: "old", name: "Priya", whatsapp: "9876543210", occupation: "Student", createdAt: at(0), updatedAt: at(5) }),
      draft({ _id: "new", name: "Priya Rao", whatsapp: "9876543210", experience: "3 year", createdAt: at(8), updatedAt: at(9) }),
    ]);
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0]._id, rows[0].name, rows[0].experience, rows[0].occupation], ["new", "Priya Rao", "3 year", "Student"]);
    assert.deepEqual(rows[0].createdAt, at(0));
  });

  test("people without a full number are never joined together", () => {
    assert.equal(onePerPerson([draft({ whatsapp: "98765" }), draft({ whatsapp: "98765" }), draft({})]).length, 3);
  });
});

describe("people who are already tutors", () => {
  const began = draft({ name: "Priya Rao", whatsapp: "9876543210", createdAt: at(10), updatedAt: at(12) });

  test("somebody who signed up after starting this form is left out", () => {
    assert.equal(incompleteForms([began], [{ phone: "+91 98765 43210", createdAt: at(20) }]).length, 0);
  });

  test("somebody who already had an account stays, marked with their tutor ID", () => {
    const [row] = incompleteForms([began], [{ whatsapp: "9876543210", tutorCode: "TUT0300", createdAt: at(1) }]);
    assert.equal(row.alreadyTutor, true);
    assert.equal(row.tutorCode, "TUT0300");
  });

  test("somebody else's account changes nothing", () => {
    const [row] = incompleteForms([began], [{ phone: "9000000001", createdAt: at(20) }, { phone: "", createdAt: at(20) }]);
    assert.equal(row.alreadyTutor, false);
  });
});
