// Road distance, in km by car, from a parent's map pin to tutors' map pins, from Google
// Routes (Compute Route Matrix). Used by the Panel 2 shortlist instead of the straight line,
// and again when the parent is told (utils/offerDistance.js).
//
// Set GOOGLE_ROUTES_KEY to turn it on. Optional: GOOGLE_ROUTES_TIMEOUT_MS (default 8000).
//
// Google does not allow its distances to be saved: use and show them, do not store them.
// Every tutor asked about is one use of the 70,000 free ones a month.
//
// Only coordinates are sent, never names or numbers. Whatever cannot be worked out (no key,
// Google down, the daily limit reached, no road to a pin) comes back as null, and the caller
// keeps the straight-line figure for it.

export const GOOGLE_MATRIX_URL = "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix";
const MAX_REQUESTS = 8; // per shortlist, including retries of smaller batches

export function roadDistanceConfig(env = process.env) {
  const key = String(env.GOOGLE_ROUTES_KEY || "").trim();
  // Google allows 625 tutors in one request
  return { enabled: !!key, key, timeoutMs: Number(env.GOOGLE_ROUTES_TIMEOUT_MS) || 8000, batchSize: 500 };
}

const validPoint = (p) =>
  !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
  Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && !(p.lat === 0 && p.lng === 0);

class RoadError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

/** Google's answer is a list of pairs in any order; a pair with no road between is left out. */
async function askGoogle(cfg, origin, points, fetchImpl) {
  const waypoint = (p) => ({ waypoint: { location: { latLng: { latitude: p.lat, longitude: p.lng } } } });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetchImpl(GOOGLE_MATRIX_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": cfg.key,
        "X-Goog-FieldMask": "originIndex,destinationIndex,distanceMeters,condition,status",
      },
      // TRAFFIC_UNAWARE: the basic price, and the distance does not change through the day
      body: JSON.stringify({
        origins: [waypoint(origin)],
        destinations: points.map(waypoint),
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE",
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const body = Array.isArray(data) ? data[0] : data;
      throw new RoadError(`Google Routes answered ${res.status}${body?.error?.message ? `: ${String(body.error.message).slice(0, 160)}` : ""}`, res.status);
    }
    if (!Array.isArray(data)) throw new RoadError("Google Routes sent an unexpected answer", 0);
    const km = points.map(() => null);
    for (const pair of data) {
      if (pair.condition !== "ROUTE_EXISTS" || pair.status?.code) continue;
      // Google leaves zeros out: no destinationIndex is the first tutor, no distance is 0 m
      const i = pair.destinationIndex ?? 0;
      const metres = pair.distanceMeters ?? 0;
      if (i in km && Number.isFinite(metres)) km[i] = Math.round(metres / 100) / 10;
    }
    return km;
  } catch (err) {
    if (err.name === "AbortError") throw new RoadError(`Google Routes took longer than ${cfg.timeoutMs} ms`, 0);
    if (err instanceof RoadError) throw err;
    throw new RoadError(`Google Routes could not be reached: ${err.message}`, 0);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {{lat:number,lng:number}} origin  the parent's pin
 * @param {Array<{lat:number,lng:number}|null>} points  the tutors' pins
 * @returns {Promise<{ km: Array<number|null>, enabled: boolean, asked: number,
 *   requests: number, failed: boolean, reason: string }>}
 *   km[i] is the road distance to points[i], or null when it isn't known.
 */
export async function roadDistancesKm(origin, points, {
  env = process.env, fetchImpl = globalThis.fetch, log = console,
} = {}) {
  const cfg = roadDistanceConfig(env);
  const out = { km: points.map(() => null), enabled: cfg.enabled, asked: 0, requests: 0, failed: false, reason: "" };
  if (!cfg.enabled) return { ...out, reason: "GOOGLE_ROUTES_KEY is not set" };
  if (!validPoint(origin)) return { ...out, reason: "the parent has no map pin" };

  // In batches. A batch refused as a bad request (one odd pin can do that) is split and
  // retried, so one pin does not cost everyone their road distance.
  const wanted = points.map((p, i) => (validPoint(p) ? i : -1)).filter((i) => i >= 0);
  const queue = [];
  for (let s = 0; s < wanted.length; s += cfg.batchSize) queue.push(wanted.slice(s, s + cfg.batchSize));
  while (queue.length) {
    const batch = queue.shift();
    if (out.requests >= MAX_REQUESTS) { out.failed = true; out.reason ||= "too many requests for one shortlist"; break; }
    out.requests += 1;
    out.asked += batch.length;
    try {
      const kms = await askGoogle(cfg, origin, batch.map((i) => points[i]), fetchImpl);
      batch.forEach((i, j) => { out.km[i] = kms[j]; });
    } catch (err) {
      out.failed = true;
      out.reason = err.message;
      log.warn?.(`[RoadDistance] ${err.message}`);
      const badRequest = err.status === 400 || err.status === 404;
      if (badRequest && batch.length > 1) {
        const half = Math.ceil(batch.length / 2);
        queue.unshift(batch.slice(0, half), batch.slice(half));
        continue;
      }
      // Key refused, limit reached, Google down: no point asking again now
      if (!badRequest) break;
    }
  }
  return out;
}
