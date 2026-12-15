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

test("the pincode and area the pin is inside of, not those of a shop or bus stop near it", () => {
  const city = part("Bengaluru", "locality", "political");
  const layout = part("Chikku Lakshmaiah Layout", "sublocality_level_2", "sublocality", "political");
  const adugodi = part("Adugodi", "sublocality_level_1", "sublocality", "political");
  // As Google answers beside a mall in Koramangala: three pincodes around one pin
  const mall = placeFromGoogle([
    { types: ["establishment", "transit_station"], formatted_address: "Bus stop", address_components: [part("Tavarekere", "neighborhood"), adugodi, city, part("560030", "postal_code")] },
    { types: ["street_address"], formatted_address: "Hosur Rd", address_components: [layout, adugodi, city, part("560029", "postal_code")] },
    { types: ["political", "sublocality", "sublocality_level_2"], formatted_address: "Layout", address_components: [layout, adugodi, city] },
    { types: ["postal_code"], formatted_address: "Bengaluru 560095", address_components: [part("560095", "postal_code"), city] },
  ], 1, 2);
  assert.equal(mall.pincode, "560095");
  assert.equal(mall.area, "Adugodi");
  // As at Howrah station: one address in the list says "Rishra", another town
  const howrah = part("Howrah", "locality", "political");
  const station = part("Howrah Railway Station", "sublocality_level_2", "sublocality", "political");
  const rail = placeFromGoogle([
    { types: ["street_address"], formatted_address: "x", address_components: [station, part("Rishra", "sublocality_level_1", "sublocality", "political"), howrah, part("711101", "postal_code")] },
    { types: ["political", "sublocality", "sublocality_level_2"], formatted_address: "y", address_components: [station, howrah, part("711101", "postal_code")] },
  ], 1, 2);
  assert.equal(rail.area, "Howrah Railway Station");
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
