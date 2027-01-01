import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { plainDocs } from "../utils/plainDocs.js";
import Tutor from "../models/Tutor.js";
import ParentEnquiry from "../models/ParentEnquiry.js";
import ParentEnquiryDraft from "../models/ParentEnquiryDraft.js";
import TutorRegistrationDraft from "../models/TutorRegistrationDraft.js";

const id = (n) => new mongoose.Types.ObjectId(String(n).padStart(24, "0"));
// A full document leaves empty objects out, and makes an _id for a sub-record without one
const tidy = (v) => {
  if (Array.isArray(v)) return v.map(tidy);
  if (!v || typeof v !== "object") return v;
  const out = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)]).filter(([, x]) => !(x && typeof x === "object" && !Array.isArray(x) && !Object.keys(x).length)));
  return out;
};
const json = (v) => tidy(JSON.parse(JSON.stringify(v)));
const same = (Model, raw) => assert.deepEqual(
  json(plainDocs(Model, [structuredCloneDoc(raw)], { also: ["organization", "otherOrganization"] })[0]), // hydrate() fills hidden fields too
  json(Model.hydrate(structuredCloneDoc(raw)).toJSON()),
);
// Ids and dates stay what they are
const structuredCloneDoc = (v) => (Array.isArray(v) ? v.map(structuredCloneDoc)
  : v && typeof v === "object" && v.constructor === Object ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, structuredCloneDoc(x)])) : v);

const at = new Date("2026-12-01T05:00:00Z");

test("an old record with hardly any fields gets the same defaults as a full document", () => {
  for (const Model of [Tutor, ParentEnquiry, ParentEnquiryDraft, TutorRegistrationDraft]) same(Model, { _id: id(1), createdAt: at, updatedAt: at });
});

test("a filled record comes out the same", () => {
  same(Tutor, { _id: id(2), name: "Asha", phone: "9000000001", subjects: ["Maths"], grades: [], odooAgreement: { status: "signed", signedAt: at }, odooLeadId: 42, extraOldField: "kept" });
  same(ParentEnquiry, { _id: id(3), parentName: "Meena", status: "Enrolled", assignedTutorId: id(2), demoDate: null,
    wards: [{ _id: id(4), studentName: "Anya", classGrade: "7" }, { _id: id(5), studentName: "Ravi", classGrade: "9", subjectsNeeded: ["Science"] }] });
});

test("old values of another type are read as the schema reads them", () => {
  same(ParentEnquiry, { _id: id(6), phone: 9000000001, totalClasses: "12", monthlyFees: "5000", createdAt: "2026-12-01T05:00:00.000Z" });
  same(Tutor, { _id: id(7), name: "Asha", subjects: "Maths", grades: [7, "8"] });
});

test("fields the query left out, and hidden ones, are not filled in", () => {
  const [t] = plainDocs(Tutor, [{ _id: id(8), name: "Asha" }], { without: ["phone", "documents", "email"] });
  for (const f of ["phone", "documents", "email", "organization"]) assert.equal(f in t, false, f);
  const [a] = plainDocs(Tutor, [{ _id: id(8), name: "Asha", organization: "School" }], { also: ["organization", "otherOrganization"] });
  assert.equal(a.organization, "School");
});

test("two records never share one default list", () => {
  const [a, b] = plainDocs(Tutor, [{ _id: id(9) }, { _id: id(10) }]);
  a.subjects.push("Maths");
  assert.deepEqual(b.subjects, []);
});
