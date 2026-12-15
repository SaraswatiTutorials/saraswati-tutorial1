// Reading Google's answers. Pure functions, with no Google code loaded, so the backend's
// test runner can check them (backend/tests/googlePlace.test.js).

// The names the rest of the system uses for our two cities
export function canonicalCity(name) {
  const value = String(name || "").trim();
  const normalized = value.toLowerCase();
  if (normalized.includes("bengaluru") || normalized.includes("bangalore")) return "Bangalore";
  if (normalized.includes("mumbai") || normalized.includes("bombay")) return "Mumbai";
  return value;
}

const AREA_TYPES = ["sublocality_level_1", "sublocality", "neighborhood", "sublocality_level_2"];
const CITY_TYPES = ["locality", "administrative_area_level_3", "administrative_area_level_2"];

/**
 * A pin's address from Google's Geocoding answer, in the shape the forms save.
 * The pin itself stays exactly where the person put it.
 *
 * @param {Array<object>} results  google.maps.GeocoderResult[], nearest first
 * @returns {object|null}  null when there is no address there
 */
export function placeFromGoogle(results, latitude, longitude) {
  const rows = (Array.isArray(results) ? results : []).filter(
    (row) => Array.isArray(row?.address_components) && !row.types?.includes("plus_code"),
  );
  if (!rows.length) return null;
  // The nearest result that has it: a road, for example, often has no pincode
  const find = (types) => {
    for (const type of types) {
      for (const row of rows) {
        const part = row.address_components.find((component) => component.types?.includes(type));
        if (part?.long_name) return part.long_name;
      }
    }
    return "";
  };

  const city = canonicalCity(find(CITY_TYPES));
  const area = find(AREA_TYPES);
  const state = find(["administrative_area_level_1"]);
  const pincode = find(["postal_code"]).replace(/\s+/g, "");
  const parts = [];
  for (const part of [area, city, state]) {
    if (part && !parts.some((seen) => seen.toLowerCase() === part.toLowerCase())) parts.push(part);
  }
  const displayName = rows[0].formatted_address || parts.join(", ");

  return { latitude, longitude, area, city, state, pincode, placeLabel: parts.join(", ") || displayName, displayName };
}

/** The lines of the search list, from Google's address suggestions. */
export function suggestionRows(suggestions) {
  return (Array.isArray(suggestions) ? suggestions : [])
    .map((row) => row?.placePrediction)
    .filter((prediction) => prediction?.placeId)
    .map((prediction) => ({
      key: prediction.placeId,
      title: prediction.mainText?.text || prediction.text?.text || "",
      subtitle: prediction.secondaryText?.text || prediction.text?.text || "",
      prediction,
    }));
}

/** Nothing at that spot (the sea, a forest): an answer, not a failure. */
export const isNoAddress = (error) => /ZERO_RESULTS/i.test(`${error?.code || ""} ${error?.message || error || ""}`);
