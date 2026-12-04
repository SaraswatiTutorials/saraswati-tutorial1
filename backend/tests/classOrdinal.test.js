import { test } from "node:test";
import assert from "node:assert/strict";
import { classOrdinal } from "../utils/classOrdinal.js";
import { buildRequirementTemplateVars } from "../utils/whatsappService.js";

test("classes read as 1st, 2nd, 3rd … 10th, 11th, 12th", () => {
  const want = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
  want.forEach((w, i) => assert.equal(classOrdinal(String(i + 1)), w));
});

test("'Class 8', 'Grade 8' and the old combined '1-5' are read too", () => {
  assert.equal(classOrdinal("Class 8"), "8th");
  assert.equal(classOrdinal("Grade 11"), "11th");
  assert.equal(classOrdinal("1-5"), "1st–5th");
  assert.equal(classOrdinal("1–5"), "1st–5th");
});

test("anything that is not a class number is left as it was", () => {
  assert.equal(classOrdinal("Degree Courses"), "Degree Courses");
  assert.equal(classOrdinal("PUC"), "PUC");
  assert.equal(classOrdinal(""), "");
  assert.equal(classOrdinal(undefined), "");
});

test("the v7 invite shows the class as an ordinal", () => {
  const v = (classGrade, curriculum) => buildRequirementTemplateVars("T", {}, { classGrade, curriculum }).free_text_3;
  assert.equal(v("1", "CBSE"), "1st (CBSE)");
  assert.equal(v("2", "ICSE"), "2nd (ICSE)");
  assert.equal(v("3", ""), "3rd");
  assert.equal(v("10", "CBSE"), "10th (CBSE)");
  assert.equal(v("Degree Courses", "B.Com"), "Degree Courses (B.Com)");
});
