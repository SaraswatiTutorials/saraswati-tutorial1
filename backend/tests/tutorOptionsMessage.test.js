import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTutorOptions, tutorOptionsTemplatesFor, optionSlots, tutorOptionsText } from "../utils/tutorOptionsMessage.js";

const lead = {
  parentName: "Test Parent",
  wards: [{ studentName: "Aarav", classGrade: "8", subjectsNeeded: ["Maths", "Science"] }],
};
const tutors = [
  { name: "Tutor A", experience: "6 yrs", distanceKm: 2 },
  { name: "Tutor B", experience: "5 yrs", distanceKm: 3 },
  { name: "Tutor C", experience: "", distanceKm: 6.5 },
];

test("parent options fill tutor_options_for_parent's seven slots in order", () => {
  const { templateVars, templateName } = buildTutorOptions(lead, tutors);
  assert.equal(templateName, "tutor_options_for_parent_working");
  assert.deepEqual(Object.values(templateVars), [
    "Test Parent",                    // {{1}}
    "Aarav",                          // {{2}} student's name
    "Grade 8",                        // {{3}}
    "Maths, Science",                 // {{4}}
    "Tutor A - 6 yrs exp - 2 km away", // {{5}}
    "Tutor B - 5 yrs exp - 3 km away", // {{6}}
    "Tutor C - 6.5 km away",          // {{7}}
  ]);
});

test("2 to 4 years is shown to parents as 4.5 years; anything else as stored; the tutor is not changed", async () => {
  const { displayExperience, buildTutorCard, TUTOR_CARD_TEMPLATES } = await import("../utils/tutorOptionsMessage.js");
  for (const v of ["2 year", "3 year", "4 year", "2 years", "3yrs", "2.5 years", "3+ years", "4", 3]) {
    assert.equal(displayExperience(v), "4.5 years", String(v));
  }
  for (const v of ["0 year", "1 year", "1.9 years", "4.1 years", "5 year", "5+ years", "10+ years", "20+ years", "30+ years", "11.7+ years", "3 months", ""]) {
    assert.equal(displayExperience(v), v);
  }
  assert.equal(displayExperience(undefined), "");

  const tutor = { name: "Tutor D", experience: "2 year", distanceKm: 1 };
  const { templateVars, messageBody, offered } = buildTutorOptions(lead, [tutor]);
  assert.equal(templateVars.option_1, "Tutor D - 4.5 years exp - 1 km away");
  assert.match(messageBody, /4\.5 years exp/);
  for (const name of TUTOR_CARD_TEMPLATES) {
    const card = buildTutorCard(tutor, 1, 1, name);
    assert.ok(Object.values(card.templateVars).includes("4.5 years"), name);
    assert.match(card.messageBody, /Teaching Experience: 4\.5 years/);
  }
  assert.equal(offered[0].experience, "2 year"); // what gets saved and shown in the panel
  assert.equal(tutor.experience, "2 year");
});

test("two tutors: the 2-tutor template, six values, no third line and '2 tutors'", () => {
  const { templateName, templateVars, messageBody } = buildTutorOptions(lead, tutors.slice(0, 2));
  assert.equal(templateName, "tutor_options_for_parent_2");
  assert.equal(Object.keys(templateVars).length, 6);
  assert.equal(templateVars.option_3, undefined);
  assert.match(messageBody, /reviewed out of 10, and 2 tutors have been shortlisted/);
  assert.match(messageBody, /\*1\. Tutor A.*\*\n\*2\. Tutor B.*\*\n\n_Once/);
  assert.doesNotMatch(messageBody, /3\.|—/);
});

test("one tutor: the 1-tutor template, five values, '1 tutor has been shortlisted'", () => {
  const { templateName, templateVars, messageBody } = buildTutorOptions(lead, tutors.slice(0, 1));
  assert.equal(templateName, "tutor_options_for_parent_1");
  assert.deepEqual(Object.keys(templateVars), ["parent_name", "student_name", "grade", "subjects", "option_1"]);
  assert.match(messageBody, /and 1 tutor has been shortlisted/);
  assert.match(messageBody, /\*Shortlisted Tutor\*\n/);
  assert.doesNotMatch(messageBody, /2\.|—/);
});

test("until Meta approves the smaller ones, the three-tutor template goes with a dash, never empty", () => {
  const { templateVars } = buildTutorOptions({ ...lead, wards: [{ classGrade: "8" }] }, tutors.slice(0, 1), "tutor_options_for_parent_working");
  assert.equal(templateVars.student_name, "—");
  assert.equal(templateVars.option_2, "—");
  assert.equal(templateVars.option_3, "—");
});

test("which templates are tried for how many tutors", () => {
  assert.deepEqual(tutorOptionsTemplatesFor(3), ["tutor_options_for_parent_working", "tutor_options_for_parent"]);
  assert.deepEqual(tutorOptionsTemplatesFor(2), ["tutor_options_for_parent_2", "tutor_options_for_parent_working", "tutor_options_for_parent"]);
  assert.deepEqual(tutorOptionsTemplatesFor(1), ["tutor_options_for_parent_1", "tutor_options_for_parent_working", "tutor_options_for_parent"]);
  assert.equal(optionSlots("tutor_options_for_parent_2"), 2);
  assert.equal(optionSlots("tutor_options_for_parent_working"), 3);
});

test("dry-run text is worded like the template", () => {
  const { messageBody } = buildTutorOptions(lead, tutors);
  assert.match(messageBody, /^\*Dear Mr\.\/Ms\. Test Parent,\*/);
  assert.match(messageBody, /reviewed out of 10, and 3 tutors have been shortlisted/);
  assert.match(messageBody, /\*Student's name: Aarav\*\n\*Grade: Grade 8\*\nSubject\(s\): Maths, Science/);
  assert.match(messageBody, /\*1\. Tutor A.*\n\*2\. Tutor B.*\n\*3\. Tutor C/);
});

test("the script's template text has the placeholders in order, one per line", () => {
  const two = tutorOptionsText(2, { parent: "{{1}}", student: "{{2}}", grade: "{{3}}", subjects: "{{4}}", options: ["{{5}}", "{{6}}"] });
  assert.deepEqual(two.match(/\{\{\d+\}\}/g), ["{{1}}", "{{2}}", "{{3}}", "{{4}}", "{{5}}", "{{6}}"]);
});

import { firstApprovedTemplate } from "../utils/whatsappService.js";
import { TUTOR_OPTIONS_TEMPLATES } from "../utils/tutorOptionsMessage.js";

test("top 3 uses the new 'working' template once approved, the current one until then", async () => {
  assert.deepEqual(TUTOR_OPTIONS_TEMPLATES, ["tutor_options_for_parent_working", "tutor_options_for_parent"]);
  const pending = await firstApprovedTemplate(TUTOR_OPTIONS_TEMPLATES, { isApproved: async (n) => n === "tutor_options_for_parent" });
  assert.equal(pending, "tutor_options_for_parent");
  const approved = await firstApprovedTemplate(TUTOR_OPTIONS_TEMPLATES, { isApproved: async () => true });
  assert.equal(approved, "tutor_options_for_parent_working");
  const odooDown = await firstApprovedTemplate(TUTOR_OPTIONS_TEMPLATES, { isApproved: async () => { throw new Error("down"); } });
  assert.equal(odooDown, "tutor_options_for_parent_working"); // send then reports the failure
});
