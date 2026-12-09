// Panel 1's location map data: exact vs approximate places, stages and statuses,
// and what is left out. Plain objects in memory; no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLocationMap, pincodeOf, tutorPlacement, normalizeStage, hasPin } from "../utils/locationMap.js";

test("pincodes are found in the field or the address, never inside a phone number", () => {
  assert.equal(pincodeOf("560041"), "560041");
  assert.equal(pincodeOf("", "12 Main Rd, Jayanagar, Bengaluru 560041"), "560041");
  assert.equal(pincodeOf("call 9876543210"), "");
  assert.equal(pincodeOf("", "Flat 012345"), "");
});

test("a pin needs two real numbers", () => {
  assert.equal(hasPin(12.97, 77.59), true);
  assert.equal(hasPin(null, 77.59), false);
  assert.equal(hasPin("", ""), false);
  assert.equal(hasPin(0, 0), false);
  assert.equal(hasPin("abc", 1), false);
});

test("old lead statuses read as today's stages", () => {
  assert.equal(normalizeStage(""), "New Lead");
  assert.equal(normalizeStage("Won"), "Enrolled");
  assert.equal(normalizeStage("Lost"), "Rejected");
  assert.equal(normalizeStage("Demo Scheduled"), "Demo Scheduled");
});

test("a tutor's place says how it was found", () => {
  assert.deepEqual(tutorPlacement({}), { approx: false, how: "Picked on the map" });
  assert.equal(tutorPlacement({ geoSource: "home-address", geoPrecision: "full address" }).approx, false);
  assert.equal(tutorPlacement({ geoSource: "home-address", geoPrecision: "pincode" }).approx, true);
  assert.equal(tutorPlacement({ geoSource: "home-address", geoPrecision: "part of address" }).approx, true);
  assert.equal(tutorPlacement({ geoSource: "backfill" }).approx, true);
});

const leads = [
  { requirementId: "REQ-1", status: "Won", latitude: 12.97123, longitude: 77.59456, pincode: "560041", area: "Jayanagar" },
  { requirementId: "REQ-2", status: "New", latitude: null, longitude: null, address: "4th Block, 560041" },
  { requirementId: "REQ-3", status: "Fees Finalized", latitude: null, longitude: null, pincode: "560099" }, // no pin in that pincode
  { requirementId: "REQ-4", status: "New Lead", latitude: 12.9, longitude: 77.6, archived: true },
  { requirementId: "REQ-5", status: "New Lead", latitude: 12.9, longitude: 77.6, isDemoRecord: true },
];
const tutors = [
  { tutorCode: "TUT1", status: "approved", latitude: 12.97523, longitude: 77.59856, pincode: "560041" },
  { tutorCode: "TUT2", status: "pending", latitude: 12.95, longitude: 77.58, geoSource: "backfill", pincode: "560099" },
  { tutorCode: "TUT3", status: "approved", latitude: null, longitude: null },
];
const partials = [
  { tutorCode: "TUT9", location: { latitude: 12.93, longitude: 77.62, area: "BTM" } },
  { tutorCode: "TUT8", location: { latitude: 12.93, longitude: 77.62 }, registeredTutorId: "t1" },
  { tutorCode: "TUT7", location: { latitude: 12.93, longitude: 77.62 }, isDemo: true },
];

test("parents: exact pin, pincode centre, or counted as having no location", () => {
  const m = buildLocationMap({ leads, tutors, partials });
  const byRef = Object.fromEntries(m.parents.map((p) => [p.ref, p]));
  assert.deepEqual(Object.keys(byRef).sort(), ["REQ-1", "REQ-2"]);
  assert.equal(byRef["REQ-1"].approx, false);
  assert.equal(byRef["REQ-1"].stage, "Enrolled");
  assert.deepEqual([byRef["REQ-1"].lat, byRef["REQ-1"].lng], [12.971, 77.595]); // about 100 m
  // REQ-2 sits at the middle of the exact pins in 560041 (REQ-1 and TUT1)
  assert.equal(byRef["REQ-2"].approx, true);
  assert.equal(byRef["REQ-2"].how, "Centre of pincode 560041");
  assert.equal(byRef["REQ-2"].lat, 12.973);
  // REQ-3's pincode has only an area-centre (backfill) pin, which is not used for a centre
  assert.equal(m.totals.parentsNoLocation, 1);
  assert.deepEqual([m.totals.parents, m.totals.parentsExact, m.totals.parentsApprox], [3, 1, 1]);
});

test("tutors: status, partial form, approximate places; registered and demo partials left out", () => {
  const m = buildLocationMap({ leads, tutors, partials });
  const kinds = Object.fromEntries(m.tutors.map((t) => [t.ref, t.kind]));
  assert.deepEqual(kinds, { TUT1: "approved", TUT2: "pending", TUT9: "partial" });
  assert.equal(m.tutors.find((t) => t.ref === "TUT2").approx, true);
  assert.equal(m.totals.tutorsNoLocation, 1);
  assert.equal(m.totals.tutors, 3);
  assert.equal(m.totals.partials, 1);
});

test("nothing personal is sent: no names, phones or addresses", () => {
  const m = buildLocationMap({
    leads: [{ ...leads[0], parentName: "P", phone: "9000000000", address: "House 1, 560041" }],
    tutors: [{ ...tutors[0], name: "T", phone: "9000000001", fullAddress: "House 2" }],
    partials: [],
  });
  const keys = new Set([...m.parents, ...m.tutors].flatMap(Object.keys));
  for (const k of ["parentName", "name", "phone", "address", "fullAddress", "whatsapp", "email"]) assert.equal(keys.has(k), false, k);
});
