// Road distance from Google Routes. Google is a fake fetch; nothing reaches the network or
// MongoDB. Google's distances may be used and shown, never saved.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GOOGLE_MATRIX_URL, roadDistancesKm } from "../utils/roadDistance.js";
import { withRoadDistanceNow } from "../utils/offerDistance.js";

const KEY = "test-google-key";
const parent = { lat: 12.9352, lng: 77.6245 };
const tutors = [{ lat: 12.962, lng: 77.64 }, { lat: 12.91, lng: 77.6 }, { lat: 12.98, lng: 77.7 }];
const quiet = { warn: () => {} };
// google: (sent) => [status, body]
function fakeNet(google) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    assert.equal(url, GOOGLE_MATRIX_URL);
    const sent = JSON.parse(init.body);
    calls.push({ init, sent });
    const [status, body] = google(sent);
    return { ok: status === 200, status, json: async () => body };
  };
  return { calls, fetchImpl };
}
const pair = (destinationIndex, distanceMeters, extra = {}) => ({ originIndex: 0, destinationIndex, distanceMeters, condition: "ROUTE_EXISTS", status: {}, ...extra });
const ask = (net, points = tutors, { env = { GOOGLE_ROUTES_KEY: KEY }, log = quiet, origin = parent } = {}) =>
  roadDistancesKm(origin, points, { env, fetchImpl: net.fetchImpl, log });

test("asks Google once, at the basic price, with only coordinates and the key in a header", async () => {
  const net = fakeNet(() => [200, [pair(2, 9870), pair(0, 4210), pair(1, 5560)]]); // any order
  const r = await ask(net);
  assert.deepEqual(r.km, [4.2, 5.6, 9.9]);
  assert.equal(r.failed, false);
  assert.equal(net.calls.length, 1);
  const { init, sent } = net.calls[0];
  assert.equal(init.headers["X-Goog-Api-Key"], KEY);
  assert.equal(sent.travelMode, "DRIVE");
  assert.equal(sent.routingPreference, "TRAFFIC_UNAWARE");
  assert.deepEqual(sent.origins, [{ waypoint: { location: { latLng: { latitude: 12.9352, longitude: 77.6245 } } } }]);
  assert.equal(sent.destinations.length, 3);
});

test("Google leaves zeros out of its answer: first tutor, or next door", async () => {
  const r = await ask(fakeNet(() => [200, [{ condition: "ROUTE_EXISTS" }, pair(1, 1500)]]), tutors.slice(0, 2));
  assert.deepEqual(r.km, [0, 1.5]);
});

test("a tutor with no road to them, or no pin, stays unknown", async () => {
  const net = fakeNet(() => [200, [pair(0, 4000), { destinationIndex: 1, condition: "ROUTE_NOT_FOUND" }]]);
  const r = await ask(net, [tutors[0], tutors[1], null]);
  assert.deepEqual(r.km, [4, null, null]);
  assert.equal(net.calls[0].sent.destinations.length, 2);
});

test("Google refuses: stops at once, and everyone keeps the straight line", async () => {
  const net = fakeNet(() => [403, [{ error: { message: "The provided API key has an IP address restriction." } }]]);
  const r = await ask(net);
  assert.deepEqual(r.km, [null, null, null]);
  assert.equal(r.failed, true);
  assert.match(r.reason, /403.*IP address restriction/);
  assert.equal(net.calls.length, 1);
});

test("without a key, or without the parent's pin, Google is not asked", async () => {
  const net = fakeNet(() => [200, []]);
  const noKey = await ask(net, tutors, { env: {} });
  assert.equal(noKey.enabled, false);
  assert.match(noKey.reason, /GOOGLE_ROUTES_KEY/);
  const noPin = await ask(net, tutors, { origin: { lat: NaN, lng: NaN } });
  assert.match(noPin.reason, /no map pin/);
  assert.deepEqual([noKey.km, noPin.km], [[null, null, null], [null, null, null]]);
  assert.equal(net.calls.length, 0);
});

test("one pin Google rejects does not cost the others their distance", async () => {
  const bad = tutors[1];
  const net = fakeNet(({ destinations }) => (
    destinations.some((d) => d.waypoint.location.latLng.latitude === bad.lat)
      ? [400, { error: { message: "Invalid waypoint" } }]
      : [200, destinations.map((_, i) => pair(i, 3000))]
  ));
  const r = await ask(net);
  assert.deepEqual(r.km, [3, null, 3]);
  assert.equal(r.failed, true);
});

test("more tutors than fit in one request are asked in batches", async () => {
  const many = Array.from({ length: 620 }, (_, i) => ({ lat: 12.9 + i / 10000, lng: 77.6 }));
  const net = fakeNet(({ destinations }) => [200, destinations.map((_, i) => pair(i, 1000 * (i + 1)))]);
  const r = await ask(net, many);
  assert.deepEqual(net.calls.map((c) => c.sent.destinations.length), [500, 120]);
  assert.deepEqual([r.km[0], r.km[499], r.km[500], r.km[619]], [1, 500, 1, 120]);
  assert.equal(r.asked, 620);
});

test("a slow or unreachable Google is given up on, not waited for", async () => {
  const slow = (url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
  });
  const r = await ask({ fetchImpl: slow }, tutors, { env: { GOOGLE_ROUTES_KEY: KEY, GOOGLE_ROUTES_TIMEOUT_MS: "20" } });
  assert.match(r.reason, /longer than 20 ms/);
  const down = await ask({ fetchImpl: async () => { throw new Error("fetch failed"); } });
  assert.match(down.reason, /could not be reached: fetch failed/);
  assert.deepEqual([r.km, down.km], [[null, null, null], [null, null, null]]);
});

test("the key never appears in what is reported or logged", async () => {
  const lines = [];
  const r = await ask(fakeNet(() => [500, {}]), tutors, { log: { warn: (l) => lines.push(l) } });
  assert.equal(lines.length, 1);
  assert.ok(!JSON.stringify([r, lines]).includes(KEY));
});

// The distance the parent is told (utils/offerDistance.js)
const lead = { latitude: "12.9352", longitude: "77.6245" };
const row = (name, km, source, pin) => ({ name, distanceKm: km, distanceSource: source, pin });

test("the parent is told the road distance, asked for at that moment; the pin is not passed on", async () => {
  const asked = [];
  const road = async (origin, points) => { asked.push({ origin, points }); return { km: [3.4, null, null] }; };
  const before = [row("A", 2.1, "straight", tutors[0]), row("B", 2.5, "straight", tutors[1]), row("C", 6, "road", tutors[2])];
  const shown = await withRoadDistanceNow(lead, before, { road });
  assert.deepEqual(shown, [
    { name: "A", distanceKm: 3.4, distanceSource: "road" },
    { name: "B", distanceKm: 2.5, distanceSource: "straight" }, // no answer: the straight line
    { name: "C", distanceKm: 6, distanceSource: "road" }, // already by road, not asked again
  ]);
  assert.deepEqual(asked, [{ origin: parent, points: [tutors[0], tutors[1], null] }]);
  assert.equal(before[0].distanceKm, 2.1); // what is saved is left alone
});

test("older shortlists without pins, and a failure, change nothing", async () => {
  const never = async () => { throw new Error("should not matter"); };
  const old = [{ name: "A", distanceKm: 2.1, distanceSource: "straight" }];
  assert.deepEqual(await withRoadDistanceNow(lead, old, { road: never }), old);
  const warn = console.warn; console.warn = () => {};
  try {
    assert.deepEqual(await withRoadDistanceNow(lead, [row("A", 2.1, "straight", tutors[0])], { road: never }), old);
  } finally { console.warn = warn; }
  assert.deepEqual(await withRoadDistanceNow(lead, undefined), []);
});
