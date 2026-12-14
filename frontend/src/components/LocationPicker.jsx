import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Home, LocateFixed, Loader2, MapPin, Search, X } from "lucide-react";
import { API_BASE } from "../config";

const CITY_CENTERS = {
  Bangalore: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
};

function composeAddress(place, houseDetails) {
  return [houseDetails.trim(), place?.placeLabel, place?.pincode].filter(Boolean).join(", ");
}

export function LocationField({
  label = "Location",
  required = false,
  value,
  biasCity = "",
  error = "",
  onChange,
  // Optional: told what is chosen while the map is open, before "Save location"
  onProgress,
  emptyText = "Add your area on the map",
  // Parent enquiry form: the pin must be the student's HOME (not the office
  // the form is filled from), so the picker asks first and says so throughout.
  homeMode = false,
}) {
  const [open, setOpen] = useState(false);
  const hasPin = value?.latitude != null && value?.longitude != null && value?.placeLabel;

  return (
    <div>
      <label className="mb-2 block text-sm font-black text-slate-700 dark:text-slate-200">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex w-full items-start gap-3 rounded-3xl border bg-white px-4 py-3 text-left transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 ${
          error ? "border-red-400" : "border-slate-200 dark:border-slate-700"
        }`}
      >
        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <span className="min-w-0 flex-1">
          {hasPin ? (
            <>
              <span className="block text-sm font-bold text-slate-900 dark:text-white">{value.placeLabel}</span>
              {value.houseDetails && (
                <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">{value.houseDetails}</span>
              )}
              {value.pincode && (
                <span className="mt-1 block text-xs font-semibold text-slate-400">PIN {value.pincode}</span>
              )}
            </>
          ) : (
            <>
              <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">{emptyText}</span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                {homeMode
                  ? "Set the student's home location"
                  : "Search, drop a pin, or use your current location"}
              </span>
            </>
          )}
        </span>
        <span className="shrink-0 text-xs font-black text-emerald-700 dark:text-emerald-300">
          {hasPin ? "Edit" : "Add"}
        </span>
      </button>
      {error && <p className="mt-2 text-xs font-bold text-red-600">{error}</p>}
      {open && (
        <LocationPickerSheet
          homeMode={homeMode}
          biasCity={biasCity || value?.city || ""}
          initial={value}
          onClose={() => setOpen(false)}
          onProgress={onProgress}
          onSave={(location) => {
            onChange(location);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

/**
 * Full-screen map picker, styled like the map apps people know (Google Maps,
 * Swiggy, Uber): a light map, a floating search bar, and a pin fixed in the
 * middle of the map — you move the map under the pin, the pin lifts while
 * the map moves and drops when it stops, and the address underneath is read
 * for you. Tapping the map moves it there too.
 */
export function LocationPickerSheet({ biasCity = "", initial, onClose, onSave, onProgress, homeMode = false }) {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const searchRef = useRef(null);
  const reverseRef = useRef(null);
  const requestId = useRef(0);
  // A move the code makes (search result, current location) already has its
  // address, so the move-end that follows must not look it up again.
  const skipNextMove = useRef(false);

  const start = CITY_CENTERS[biasCity] || CITY_CENTERS.Bangalore;
  const hadPin = initial?.latitude != null && initial?.longitude != null;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [place, setPlace] = useState(() =>
    hadPin
      ? {
          latitude: Number(initial.latitude),
          longitude: Number(initial.longitude),
          area: initial.area || "",
          city: initial.city || "",
          pincode: initial.pincode || "",
          placeLabel: initial.placeLabel || "",
          displayName: initial.placeLabel || "",
        }
      : null
  );
  const [houseDetails, setHouseDetails] = useState(initial?.houseDetails || "");
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [moving, setMoving] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [houseError, setHouseError] = useState("");
  // homeMode: ask "at home or not?" before anything, unless a pin is already set
  const [asking, setAsking] = useState(homeMode && !hadPin);
  // "gps" when the pin came from the device's location, so we can remind them
  // that it must be the home, not wherever they are filling the form from
  const [pinSource, setPinSource] = useState("");

  // Only what the person did themselves: `pinSource` is empty until they move the
  // map, search or use their location, so the map's starting point never counts.
  useEffect(() => {
    if (!onProgress || (!pinSource && houseDetails === (initial?.houseDetails || ""))) return;
    const chosen = pinSource ? place : null;
    onProgress({ ...chosen, houseDetails: houseDetails.trim(), fullAddress: composeAddress(chosen, houseDetails) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, houseDetails, pinSource]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const center = hadPin ? [Number(initial.latitude), Number(initial.longitude)] : [start.lat, start.lng];
    const map = L.map(mapEl.current, { zoomControl: false, zoomSnap: 0.5 }).setView(center, hadPin ? 17 : 12);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    map.on("movestart", () => setMoving(true));
    map.on("dragstart", () => {
      skipNextMove.current = false;
      setPinSource("map");
    });
    map.on("moveend", () => {
      setMoving(false);
      if (skipNextMove.current) {
        skipNextMove.current = false;
        return;
      }
      const c = map.getCenter();
      reverseRef.current?.(c.lat, c.lng);
    });
    map.on("click", (event) => {
      setPinSource("map");
      skipNextMove.current = false;
      map.panTo(event.latlng, { animate: true, duration: 0.5 });
    });

    mapRef.current = map;
    const timer = setTimeout(() => map.invalidateSize(), 200);
    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
    // The map is created once per open. Later moves go through movePin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setResults([]);
      setSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError("");
      try {
        const params = new URLSearchParams({ q: trimmed });
        if (biasCity) params.set("city", biasCity);
        const response = await fetch(`${API_BASE}/geo/search?${params.toString()}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Search failed");
        setResults(data.results || []);
      } catch (error) {
        if (error.name === "AbortError") return;
        setSearchError(error.message || "Search failed");
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, biasCity]);

  // Flies the map so the centre pin sits on this point, without looking the
  // address up again (the caller already has it, or asks for it itself).
  const movePin = (latitude, longitude) => {
    const map = mapRef.current;
    if (!map) return;
    skipNextMove.current = true;
    map.flyTo([latitude, longitude], Math.max(map.getZoom(), 17), { duration: 0.8 });
  };

  const reverseGeocode = async (latitude, longitude, { recenter = false } = {}) => {
    const id = ++requestId.current;
    setResolving(true);
    setSearchError("");
    setResults([]);
    if (recenter) movePin(latitude, longitude);
    try {
      const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude) });
      const response = await fetch(`${API_BASE}/geo/reverse?${params.toString()}`);
      const data = await response.json();
      if (id !== requestId.current) return;
      if (!response.ok) throw new Error(data.message || "Could not read that location");
      // The pin stays where it was put; only the words come from the lookup.
      setPlace({ ...data, latitude, longitude });
    } catch (error) {
      if (id !== requestId.current) return;
      setSearchError(error.message || "Could not read that location");
    } finally {
      if (id === requestId.current) setResolving(false);
    }
  };
  reverseRef.current = reverseGeocode;

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setPermissionBlocked(true);
      return;
    }
    setLocating(true);
    setPermissionBlocked(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setPinSource("gps");
        reverseGeocode(position.coords.latitude, position.coords.longitude, { recenter: true });
      },
      () => {
        setLocating(false);
        setPermissionBlocked(true);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const chooseResult = (result) => {
    setPinSource("search");
    setQuery("");
    setResults([]);
    setPlace(result);
    movePin(result.latitude, result.longitude);
  };

  const save = () => {
    if (!place?.latitude || !place?.longitude) {
      setSearchError("Search your area or move the map to put the pin on it");
      return;
    }
    if (houseDetails.trim().length < 3) {
      setHouseError("Enter house, flat, or building details");
      return;
    }
    onSave({
      ...place,
      houseDetails: houseDetails.trim(),
      fullAddress: composeAddress(place, houseDetails),
    });
  };

  const showResults = (searching || results.length > 0 || searchError) && query.trim().length >= 3;
  const lifted = moving || resolving;

  // Rendered on <body>: the forms open this inside animated/blurred sections, which would
  // make `fixed` relative to that section and push the Save button off screen
  return createPortal(
    <div data-own-colors className="lp-fade-in fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="lp-sheet-in relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white text-slate-900 sm:h-[min(860px,94dvh)] sm:max-w-2xl sm:rounded-[28px] sm:shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-3 py-3">
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100"
            aria-label="Close location picker"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-black text-slate-900">
              {homeMode ? "Student's home location" : "Select your location"}
            </h2>
            <p className="truncate text-xs font-semibold text-slate-500">Move the map to put the pin on the exact spot</p>
          </div>
        </div>

        {/* Map */}
        <div className="relative z-0 min-h-[260px] flex-1">
          <div ref={mapEl} className="location-map-canvas absolute inset-0" />

          {/* Floating search */}
          <div className="absolute left-3 right-3 top-3 z-[650]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-600" />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={homeMode ? "Search your home area, locality or landmark" : "Search area, locality, or landmark"}
                className="h-[52px] w-full rounded-full border border-slate-200/70 bg-white pl-12 pr-11 text-[15px] font-semibold text-slate-900 shadow-[0_8px_30px_rgba(15,23,42,0.18)] outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {showResults && (
              <div className="lp-fade-in mt-2 max-h-72 overflow-y-auto rounded-3xl border border-slate-100 bg-white py-1 shadow-[0_16px_40px_rgba(15,23,42,0.18)]">
                {searching && (
                  <p className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Searching…
                  </p>
                )}
                {searchError && <p className="px-4 py-3 text-sm font-semibold text-red-600">{searchError}</p>}
                {results.map((result) => (
                  <button
                    key={`${result.latitude}-${result.longitude}-${result.displayName}`}
                    type="button"
                    onClick={() => chooseResult(result)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100">
                      <MapPin className="h-4 w-4 text-slate-600" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-slate-900">{result.placeLabel || result.displayName}</span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">{result.displayName}</span>
                    </span>
                  </button>
                ))}
                {!searching && !searchError && results.length === 0 && (
                  <p className="px-4 py-3 text-sm text-slate-500">No places found. Try a nearby landmark.</p>
                )}
              </div>
            )}
            {homeMode && !showResults && (
              <div className="pointer-events-none mt-2 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur">
                  <Home className="h-3.5 w-3.5 text-emerald-400" />
                  Move the map so the pin is on your home
                </span>
              </div>
            )}
          </div>

          {/* Centre pin: lifts while the map moves, drops when it stops */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-[600]">
            <span
              className="absolute left-0 top-0 h-2.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900/25 blur-[1px] transition-all duration-200"
              style={{ transform: `translate(-50%, -50%) scale(${lifted ? 0.6 : 1})`, opacity: lifted ? 0.5 : 1 }}
            />
            <span className="absolute left-0 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-600 ring-2 ring-white" />
            <svg
              width="44"
              height="56"
              viewBox="0 0 44 56"
              className="absolute left-0 top-0 drop-shadow-[0_8px_12px_rgba(15,23,42,0.35)] transition-transform duration-200 ease-out"
              style={{ transform: `translate(-50%, ${lifted ? "-118%" : "-100%"})` }}
              aria-hidden="true"
            >
              <path d="M22 55C22 55 40 34.5 40 21C40 11 32 3 22 3C12 3 4 11 4 21C4 34.5 22 55 22 55Z" fill="#16a34a" stroke="white" strokeWidth="2.5" />
              <circle cx="22" cy="21" r="7.5" fill="white" />
            </svg>
          </div>

          {/* Current location */}
          {homeMode ? (
            <button
              type="button"
              onClick={useCurrentLocation}
              disabled={locating}
              className="absolute bottom-4 left-3 z-[650] inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-3 text-sm font-black text-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.22)] transition hover:bg-slate-50 active:scale-95 disabled:opacity-70"
            >
              {locating ? <Loader2 className="h-4 w-4 animate-spin text-emerald-600" /> : <LocateFixed className="h-4 w-4 text-emerald-600" />}
              I'm at home, use my location
            </button>
          ) : (
            <button
              type="button"
              onClick={useCurrentLocation}
              disabled={locating}
              className="absolute bottom-[104px] right-[10px] z-[650] flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-600 shadow-[0_8px_24px_rgba(15,23,42,0.22)] transition hover:bg-slate-50 active:scale-95 disabled:opacity-70"
              aria-label="Use current location"
              title="Use current location"
            >
              {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
            </button>
          )}
        </div>

        {/* Bottom sheet */}
        <div className="relative z-10 -mt-5 shrink-0 space-y-4 rounded-t-[28px] bg-white px-5 pb-5 pt-3 shadow-[0_-12px_32px_rgba(15,23,42,0.12)]">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200" />

          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50">
              <MapPin className="h-5 w-5 text-emerald-600" />
            </span>
            <div className="min-w-0 flex-1">
              {resolving || moving ? (
                <div className="space-y-2 pt-1">
                  <div className="lp-shimmer h-4 w-3/4 rounded-full" />
                  <div className="lp-shimmer h-3 w-1/2 rounded-full" />
                </div>
              ) : (
                <>
                  <p className="text-[15px] font-black leading-snug text-slate-900">
                    {place?.placeLabel || "Move the map to choose the spot"}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {place
                      ? [place.city, place.pincode && `PIN ${place.pincode}`].filter(Boolean).join(" · ") || "Selected on the map"
                      : "Search above, or drag the map under the pin"}
                  </p>
                </>
              )}
            </div>
          </div>

          {homeMode && pinSource === "gps" && !resolving && (
            <p className="lp-fade-in rounded-2xl bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800">
              This is where you are right now. If you are not at home, move the pin to your home.
            </p>
          )}

          {searchError && query.trim().length < 3 && (
            <p className="text-sm font-semibold text-red-600">{searchError}</p>
          )}

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-slate-700">
              House / flat details <span className="text-red-500">*</span>
            </span>
            <input
              value={houseDetails}
              onChange={(event) => {
                setHouseDetails(event.target.value);
                setHouseError("");
              }}
              placeholder="Flat, house no., building, street"
              className={`h-12 w-full rounded-2xl border bg-slate-50 px-4 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/15 ${
                houseError ? "border-red-400" : "border-slate-200"
              }`}
            />
            {houseError && <span className="mt-1 block text-xs font-bold text-red-600">{houseError}</span>}
          </label>

          <button
            type="button"
            onClick={save}
            disabled={resolving}
            className="h-[52px] w-full rounded-2xl bg-emerald-600 text-[15px] font-black text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 active:scale-[0.99] disabled:opacity-70"
          >
            {homeMode ? "Confirm home location" : "Save location"}
          </button>
        </div>

        {asking && (
          <div className="lp-fade-in absolute inset-0 z-[950] flex items-end justify-center bg-slate-950/55 p-4 backdrop-blur-[2px] sm:items-center">
            <div className="lp-sheet-in w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                <Home className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Where does the student live?</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Please give us your <b className="text-slate-900">home location</b> so we can find the best nearest
                tutor for you.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAsking(false);
                  useCurrentLocation();
                }}
                className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-sm font-black text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 active:scale-[0.99]"
              >
                <LocateFixed className="h-4 w-4" />
                I'm at home, detect my location
              </button>
              <button
                type="button"
                onClick={() => {
                  setAsking(false);
                  setTimeout(() => searchRef.current?.focus(), 50);
                }}
                className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-black text-slate-800 transition hover:bg-slate-50 active:scale-[0.99]"
              >
                <MapPin className="h-4 w-4 text-emerald-600" />
                I'm not at home, I'll set it on the map
              </button>
            </div>
          </div>
        )}

        {permissionBlocked && (
          <div className="lp-fade-in absolute inset-0 z-[900] flex items-end justify-center bg-slate-950/55 p-4 backdrop-blur-[2px] sm:items-center">
            <div className="lp-sheet-in w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                <LocateFixed className="h-8 w-8 text-slate-700" />
              </div>
              <h3 className="text-lg font-black text-slate-900">Location permission not enabled</h3>
              <p className="mt-2 text-sm text-slate-600">
                Allow location to put the pin where you are, or search for your area yourself.
              </p>
              <button
                type="button"
                onClick={useCurrentLocation}
                className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-sm font-black text-white transition hover:bg-emerald-500"
              >
                <LocateFixed className="h-4 w-4" />
                Try again
              </button>
              <button
                type="button"
                onClick={() => {
                  setPermissionBlocked(false);
                  searchRef.current?.focus();
                }}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-black text-slate-800 transition hover:bg-slate-50"
              >
                <Search className="h-4 w-4" />
                Search my area instead
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
