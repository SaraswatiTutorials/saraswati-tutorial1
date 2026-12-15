// Reading Google's address answers for the location picker (frontend/src/utils/googlePlace.js).
// Sample answers in Google's shape; nothing reaches Google.
import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalCity, isNoAddress, placeFromGoogle, suggestionRows } from "../../frontend/src/utils/googlePlace.js";

const part = (long_name, ...types) => ({ long_name, short_name: long_name, types });
const ROAD = {
  types: ["route"], formatted_address: "1st Cross Rd, Aswath Nagar, Marathahalli, Bengaluru, Karnataka, India",
  address_components: [
    part("1st Cross Road", "route"), part("Aswath Nagar", "sublocality_level_2", "sublocality", "political"),
    part("Marathahalli", "sublocality_level_1", "sublocality", "political"), part("Bengaluru", "locality", "political"),
    part("Karnataka", "administrative_area_level_1", "political"), part("India", "country", "political"),
  ],
};
const PIN = { types: ["postal_code"], formatted_address: "Karnataka 560037, India", address_components: [part("560037", "postal_code")] };
const PLUS = { types: ["plus_code"], formatted_address: "XP4R+2M Bengaluru", address_components: [part("XP4R+2M", "plus_code"), part("Bengaluru", "locality")] };

test("an address in the shape the forms already save, with the pin left where it was put", () => {
  assert.deepEqual(placeFromGoogle([PLUS, ROAD, PIN], 12.95521, 77.69987), {
    latitude: 12.95521, longitude: 77.69987, area: "Marathahalli", city: "Bangalore", state: "Karnataka", pincode: "560037",
    placeLabel: "Marathahalli, Bangalore, Karnataka", displayName: ROAD.formatted_address,
  });
});

test("the area falls back to a smaller or looser name; nothing is said twice", () => {
  const row = (...components) => [{ types: [], formatted_address: "x", address_components: components }];
  assert.equal(placeFromGoogle(row(part("HAL", "neighborhood"), part("Mumbai", "locality")), 1, 2).area, "HAL");
  const town = placeFromGoogle(row(part("Mumbai", "locality"), part("Mumbai", "sublocality_level_1")), 1, 2);
  assert.equal(town.placeLabel, "Mumbai");
  // Outside a city, the district stands in for it
  assert.equal(placeFromGoogle(row(part("Bengaluru Urban", "administrative_area_level_3")), 1, 2).city, "Bangalore");
});

test("no address there: null, also when there is only a plus code", () => {
  assert.equal(placeFromGoogle([], 1, 2), null);
  assert.equal(placeFromGoogle(undefined, 1, 2), null);
  assert.equal(placeFromGoogle([PLUS], 1, 2), null);
});

test("our two cities get the names the rest of the system uses", () => {
  const names = { Bengaluru: "Bangalore", "Bangalore Urban": "Bangalore", "Navi Mumbai": "Mumbai", Bombay: "Mumbai", Pune: "Pune", "": "" };
  for (const [google, ours] of Object.entries(names)) assert.equal(canonicalCity(google), ours);
  assert.equal(canonicalCity(null), "");
});

test("search suggestions: one row each, the ones that are not places are left out", () => {
  const prediction = { placeId: "p1", mainText: { text: "Marathahalli Bridge" }, secondaryText: { text: "Bengaluru, Karnataka" }, text: { text: "all" } };
  const rows = suggestionRows([{ placePrediction: prediction }, { queryPrediction: {} }, { placePrediction: { placeId: "p2", text: { text: "Whitefield" } } }]);
  assert.deepEqual(rows.map(({ key, title, subtitle }) => ({ key, title, subtitle })), [
    { key: "p1", title: "Marathahalli Bridge", subtitle: "Bengaluru, Karnataka" },
    { key: "p2", title: "Whitefield", subtitle: "Whitefield" },
  ]);
  assert.equal(rows[0].prediction, prediction);
  assert.deepEqual(suggestionRows(undefined), []);
});

test("no address at that spot is told apart from a failure", () => {
  assert.equal(isNoAddress({ code: "ZERO_RESULTS" }), true);
  assert.equal(isNoAddress(new Error("GEOCODER_GEOCODE: ZERO_RESULTS")), true);
  assert.equal(isNoAddress(new Error("Failed to fetch")), false);
});
