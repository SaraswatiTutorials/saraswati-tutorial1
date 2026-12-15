// The distance a parent is told, asked at the moment their options are prepared.
//
// Google's road distances may not be saved (utils/roadDistance.js), so the shortlist keeps
// the straight line and each tutor's map pin, and the road distance is asked for again here
// for the three or fewer tutors on offer. Show and send what this returns; do not save it.
import { roadDistancesKm } from "./roadDistance.js";

/**
 * @param {object} lead  the enquiry, with its map pin
 * @param {Array<object>} tutors  shortlist rows; `pin` is { lat, lng } when known
 * @returns {Promise<Array<object>>} the same tutors without `pin`, by road where possible.
 *   Never throws: without an answer they keep the distance they had.
 */
export async function withRoadDistanceNow(lead, tutors, { road = roadDistancesKm } = {}) {
  const rows = (tutors || []).map(({ pin, ...tutor }) => tutor);
  const points = (tutors || []).map((t) => (t.distanceSource === "straight" && t.pin ? t.pin : null));
  if (!points.some(Boolean)) return rows;
  try {
    const { km } = await road({ lat: Number(lead?.latitude), lng: Number(lead?.longitude) }, points);
    return rows.map((t, i) => (km[i] == null ? t : { ...t, distanceKm: km[i], distanceSource: "road" }));
  } catch (err) {
    console.warn("[RoadDistance]", err.message);
    return rows;
  }
}
