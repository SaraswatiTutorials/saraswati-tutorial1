// Where the device says it is, and how sure it is. No browser code at the top level, so the
// backend's test runner can check it (backend/tests/devicePosition.test.js).
//
// The first answer is often a rough one from the Wi-Fi or the internet connection, sometimes
// kilometres off; GPS takes a few seconds more. So a rough answer is not taken at once.

const GOOD_METRES = 50; // as good as it gets indoors: no need to wait for better
const ROUGH_METRES = 150; // beyond this it can be another street, or another pincode
const FIRST_ANSWER_MS = 15000;
const BETTER_ANSWER_MS = 7000;

/**
 * @returns {Promise<{ latitude: number, longitude: number, accuracy: number }>} The most accurate
 *   answer; `accuracy` is in metres. Rejected when the device gives none.
 */
export function devicePosition(geolocation = navigator.geolocation) {
  return new Promise((resolve, reject) => {
    let best = null;
    let timer = null;
    let watch = null;
    let done = false;
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (watch != null) geolocation.clearWatch(watch);
      if (best) resolve(best);
      else reject(error || new Error("The device did not give its location"));
    };
    timer = setTimeout(finish, FIRST_ANSWER_MS);
    watch = geolocation.watchPosition(
      ({ coords }) => {
        if (done) return;
        if (!best) {
          clearTimeout(timer);
          timer = setTimeout(finish, BETTER_ANSWER_MS);
        }
        if (!best || coords.accuracy < best.accuracy) {
          best = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
        }
        if (best.accuracy <= GOOD_METRES) finish();
      },
      finish,
      { enableHighAccuracy: true, maximumAge: 0, timeout: FIRST_ANSWER_MS },
    );
    if (done) geolocation.clearWatch(watch); // it answered before `watch` was known
  });
}

export const isRough = (accuracy) => accuracy > ROUGH_METRES;

/** How far in to zoom so that everywhere the person may be is on the screen. */
export const zoomFor = (accuracy) => Math.max(10, Math.min(17, Math.floor(Math.log2(22e6 / Math.max(accuracy, 1)))));

/** "about 400 m", "about 3 km" */
export const roughly = (accuracy) =>
  accuracy < 950 ? `about ${Math.round(accuracy / 50) * 50} m` : `about ${Math.round(accuracy / 1000)} km`;
