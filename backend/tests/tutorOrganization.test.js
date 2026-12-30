// The tutor's organization is saved, and only the admin's queries get it back:
// the form tells tutors it is for internal use and is not shown or shared.
import { test } from "node:test";
import assert from "node:assert/strict";
import Tutor from "../models/Tutor.js";

/** The fields a query leaves out or asks for, once the model's own rules are added. */
const fieldsOf = (query) => { query._applyPaths(); return query._fields || {}; };

test("the organization is kept on the tutor", () => {
  const tutor = new Tutor({ name: "Asha", organization: " DPS School ", otherOrganization: " City College " });
  assert.equal(tutor.organization, "DPS School");
  assert.equal(tutor.otherOrganization, "City College");
});

test("ordinary and public queries leave the other workplace out too", () => {
  assert.equal(fieldsOf(Tutor.find()).otherOrganization, 0);
  assert.notEqual(fieldsOf(Tutor.find().select("+organization +otherOrganization")).otherOrganization, 0);
});

test("ordinary and public queries leave it out; only the admin's includes it", () => {
  assert.equal(fieldsOf(Tutor.find()).organization, 0);
  assert.equal(fieldsOf(Tutor.findById("65f0000000000000000000a1")).organization, 0);
  assert.equal(fieldsOf(Tutor.find({}, { documents: 0, phone: 0, email: 0 })).organization, 0);
  assert.notEqual(fieldsOf(Tutor.find().select("+organization")).organization, 0);
});
