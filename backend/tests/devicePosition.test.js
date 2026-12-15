// "Use my location" in the location picker (frontend/src/utils/devicePosition.js): a rough
// first answer is not taken as the person's home. The device is a fake.
import { test, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { devicePosition, isRough, roughly, zoomFor } from "../../frontend/src/utils/devicePosition.js";

const at = (accuracy, latitude = 12.95, longitude = 77.7) => ({ coords: { latitude, longitude, accuracy } });

function fakeDevice() {
  const device = {
    cleared: [],
    watchPosition(answer, refuse, options) { Object.assign(device, { answer, refuse, options }); return 7; },
    clearWatch(id) { device.cleared.push(id); },
  };
  return device;
}

beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
afterEach(() => mock.timers.reset());

test("a rough first answer is replaced by the GPS one that follows", async () => {
  const device = fakeDevice();
  const found = devicePosition(device);
  device.answer(at(4000, 12.9, 77.6));
  device.answer(at(12));
  assert.deepEqual(await found, { latitude: 12.95, longitude: 77.7, accuracy: 12 });
  assert.deepEqual(device.cleared, [7]);
  assert.equal(device.options.maximumAge, 0, "never an old position");
  assert.equal(device.options.enableHighAccuracy, true);
});

test("only rough answers: the best of them after a few seconds, with how rough it is", async () => {
  const device = fakeDevice();
  const found = devicePosition(device);
  device.answer(at(900));
  device.answer(at(2500, 1, 2)); // a worse one later does not count
  mock.timers.tick(7000);
  const place = await found;
  assert.equal(place.accuracy, 900);
  assert.equal(place.latitude, 12.95);
  assert.deepEqual(device.cleared, [7]);
});

test("refused, or silent: an error, and the device is left alone", async () => {
  const refused = fakeDevice();
  const first = devicePosition(refused);
  refused.refuse(new Error("denied"));
  await assert.rejects(first, /denied/);
  assert.deepEqual(refused.cleared, [7]);

  const silent = fakeDevice();
  const second = devicePosition(silent);
  mock.timers.tick(15000);
  await assert.rejects(second, /did not give/);
});

test("an error after an answer does not lose the answer", async () => {
  const device = fakeDevice();
  const found = devicePosition(device);
  device.answer(at(300));
  device.refuse(new Error("signal lost"));
  assert.equal((await found).accuracy, 300);
});

test("what counts as rough, how it is said, and how much of the map is shown", () => {
  assert.deepEqual([20, 150, 151, 3000].map(isRough), [false, false, true, true]);
  assert.deepEqual([160, 420, 940, 960, 3200].map(roughly), ["about 150 m", "about 400 m", "about 950 m", "about 1 km", "about 3 km"]);
  assert.deepEqual([10, 1000, 5000, 900000].map(zoomFor), [17, 14, 12, 10]);
});
