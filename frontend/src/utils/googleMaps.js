// Google Maps, loaded only when a map is opened. Needs VITE_GOOGLE_MAPS_KEY (Vercel → Settings
// → Environment Variables, then redeploy; on a computer, frontend/.env).
//
// The key is visible to visitors, as every Google Maps website key is. What protects it is
// its settings in Google Cloud: only this website's addresses, and only Maps JavaScript API,
// Places API (New) and Geocoding API.

const KEY = String(import.meta.env.VITE_GOOGLE_MAPS_KEY || "").trim();
const LOAD_TIMEOUT_MS = 12000;

let loading = null;
const listeners = new Set();

/** Told when Google does not accept the key, also some time after a map opened. Returns "stop". */
export function onGoogleMapsFailed(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * @returns {Promise<typeof google.maps>} Rejected when Google cannot be reached or refuses the
 *   key. After a lost connection the next call tries again; a refusal stays until a reload.
 */
export function loadGoogleMaps() {
  loading ||= new Promise((resolve, reject) => {
    if (!KEY) {
      reject(new Error("VITE_GOOGLE_MAPS_KEY is not set"));
      return;
    }
    const script = document.createElement("script");
    const timer = setTimeout(() => lost("Google Maps took too long to load"), LOAD_TIMEOUT_MS);
    const lost = (message) => {
      clearTimeout(timer);
      script.remove();
      loading = null;
      reject(new Error(message));
    };
    // Google calls this when it does not accept the key
    window.gm_authFailure = () => {
      clearTimeout(timer);
      const error = new Error("Google did not accept the Maps key");
      console.error("[Map]", error.message);
      loading = Promise.reject(error);
      loading.catch(() => {});
      reject(error);
      for (const listener of [...listeners]) listener(error);
    };
    window.__googleMapsReady = async () => {
      try {
        // The libraries are in the script's address, so this only waits for them
        await Promise.all(["maps", "places", "geocoding"].map((name) => window.google.maps.importLibrary(name)));
        clearTimeout(timer);
        resolve(window.google.maps);
      } catch (error) {
        lost(error?.message || "Google Maps could not start");
      }
    };
    const params = new URLSearchParams({
      key: KEY, v: "weekly", loading: "async", libraries: "places,geocoding",
      language: "en", region: "IN", callback: "__googleMapsReady",
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = () => lost("Google Maps could not be loaded");
    document.head.appendChild(script);
  });
  return loading;
}
