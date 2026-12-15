import { loadGoogleMaps } from "../../utils/googleMaps";
import { isNoAddress, placeFromGoogle, suggestionRows } from "../../utils/googlePlace";

// Address search and "what is at this pin?" for the location picker, from Google.

const CITY_BOX = {
  Bangalore: { west: 77.35, north: 13.25, east: 77.9, south: 12.75 },
  Mumbai: { west: 72.7, north: 19.4, east: 73.2, south: 18.85 },
};

async function ask(work, message) {
  try {
    return await work(await loadGoogleMaps());
  } catch (error) {
    if (isNoAddress(error)) throw new Error("No address found for that pin");
    console.warn("[Map]", error?.message || error);
    throw new Error(message);
  }
}

// One token covers the typing and the place chosen, so Google counts it as one search
let token = null;

/** @returns {Promise<Array<{ key: string, title: string, subtitle: string }>>} */
export const searchPlaces = (text, city) =>
  ask(async (maps) => {
    token ||= new maps.places.AutocompleteSessionToken();
    const { suggestions } = await maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: text,
      sessionToken: token,
      includedRegionCodes: ["in"],
      language: "en-IN",
      region: "in",
      ...(CITY_BOX[city] ? { locationBias: CITY_BOX[city] } : {}),
    });
    return suggestionRows(suggestions);
  }, "Search is not working. Move the map to your area instead.");

/**
 * Where a search result is, and only that. The address is read from the pin afterwards, so
 * what is saved is always the spot the person confirmed, not Google's search result.
 */
export const locatePlace = ({ prediction }) =>
  ask(async () => {
    const place = prediction.toPlace();
    await place.fetchFields({ fields: ["location"] });
    token = null;
    if (!place.location) throw new Error("no location");
    return { latitude: place.location.lat(), longitude: place.location.lng() };
  }, "Could not open that place. Try another one.");

/**
 * Where an address typed by hand is: the area, looked for inside its pincode. It is the middle of
 * the area at best, so the person still moves the pin to the house.
 */
export async function locateTyped(area, pincode) {
  const message = "We could not find that. Check the area and pincode, or move the map instead.";
  const at = await ask(async (maps) => {
    const { results } = await new maps.Geocoder().geocode({
      address: area,
      region: "IN",
      componentRestrictions: { country: "IN", postalCode: pincode },
    });
    // A pincode that does not exist gives the middle of the country
    const row = results.find((result) => !result.types?.includes("country"));
    return row ? { latitude: row.geometry.location.lat(), longitude: row.geometry.location.lng() } : null;
  }, message).catch(() => null);
  if (!at) throw new Error(message);
  return at;
}

/** The address at a pin. */
export const addressAt = (latitude, longitude) =>
  ask(async (maps) => {
    const { results } = await new maps.Geocoder().geocode({ location: { lat: latitude, lng: longitude } });
    const place = placeFromGoogle(results, latitude, longitude);
    if (!place) throw new Error("ZERO_RESULTS");
    return place;
  }, "Could not read the address there.");
