import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft, ChevronDown, CircleQuestionMark, Keyboard, Layers, LocateFixed, Loader2, MapPin, Minus, Pencil, Plus,
  Search, TriangleAlert, X,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { devicePosition, isRough, roughly, zoomFor } from "../utils/devicePosition";
import { onGoogleMapsFailed } from "../utils/googleMaps";
import { createPickerMap, ready } from "./map/googleMap";
import { addressAt, locatePlace, locateTyped, searchPlaces } from "./map/placeLookup";
// Google's own files, which may not be changed. Its rules: 16 to 19 px high, beside what comes from Google
import googleMapsGray from "./map/google-maps-gray.svg";
import googleMapsWhite from "./map/google-maps-white.svg";

const CITY_CENTERS = {
  Bangalore: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
};

const isPincode = (text) => /^[1-9]\d{5}$/.test(text);

const kmBetween = (a, b) =>
  Math.hypot(a.latitude - b.latitude, (a.longitude - b.longitude) * Math.cos((a.latitude * Math.PI) / 180)) * 111;
const SAID_WITHIN_KM = 2;

// What the person typed about the place goes before what Google says
function withSaid(place, said) {
  if (!said) return place;
  const area = said.area || place.area;
  return {
    ...place,
    area,
    pincode: said.pincode || place.pincode,
    placeLabel: said.area ? [...new Set([area, place.city, place.state].filter(Boolean))].join(", ") : place.placeLabel,
  };
}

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
  // Parent enquiry form: when the map cannot load, a typed area and pincode
  // are enough, without a pin, so the enquiry is not lost.
  typedWithoutMap = false,
}) {
  const [open, setOpen] = useState(false);
  const hasPin = Boolean(value?.placeLabel);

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
      {error && <p data-field-error className="mt-2 text-xs font-bold text-red-600">{error}</p>}
      {open && (
        <LocationPickerSheet
          homeMode={homeMode}
          typedWithoutMap={typedWithoutMap}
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
 * Full-screen map picker that works like the Google Maps app: the map fills the screen, the
 * search bar and round buttons float on it, and a sheet at the bottom says what is under the
 * pin (a card at the left on a computer). The pin is fixed in the middle and the map moves
 * under it. Light or dark, as the site is.
 *
 * The map, the search and the address all come from Google (utils/googleMaps.js).
 * Where Google has no answer, the person types the area and pincode: with the
 * pin when there is one, and without it only where the form allows that
 * (typedWithoutMap).
 */
export function LocationPickerSheet({
  biasCity = "", initial, onClose, onSave, onProgress, homeMode = false, typedWithoutMap = false,
}) {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const searchRef = useRef(null);
  const reverseRef = useRef(null);
  const requestId = useRef(0);
  // A move the code makes (search result, current location) already has its
  // address, so the move-end that follows must not look it up again.
  const skipNextMove = useRef(false);
  // Where the device said it is: the blue dot
  const hereRef = useRef(null);
  // The area or pincode the person typed, and where the pin was then. Kept while the pin is
  // only moved a little (to the house), dropped when it goes somewhere else.
  const saidRef = useRef(null);

  const start = CITY_CENTERS[biasCity] || CITY_CENTERS.Bangalore;
  const hadPin = initial?.latitude != null && initial?.longitude != null;
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [satellite, setSatellite] = useState(false);
  const satelliteRef = useRef(satellite);
  satelliteRef.current = satellite;
  // Where the map is, or should open
  const viewRef = useRef(
    hadPin
      ? { lat: Number(initial.latitude), lng: Number(initial.longitude), zoom: 17 }
      : { lat: start.lat, lng: start.lng, zoom: 12 }
  );
  const [searchOpen, setSearchOpen] = useState(false);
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
  // Why the device's location could not be used: "blocked" | "failed" | ""
  const [locationProblem, setLocationProblem] = useState("");
  const [houseError, setHouseError] = useState("");
  // homeMode: ask "at home or not?" before anything, unless a pin is already set
  const [asking, setAsking] = useState(homeMode && !hadPin);
  // Where the pin came from: "gps" | "search" | "typed" | "map" | ""
  const [pinSource, setPinSource] = useState("");
  // How to set the place by hand: open from the start where there is room for it
  const [helpOpen, setHelpOpen] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  // The address being typed by hand, else null
  const [manual, setManual] = useState(null);
  const [manualError, setManualError] = useState("");
  // How far off the device's location may be, in metres
  const [gpsAccuracy, setGpsAccuracy] = useState(0);
  // The pincode being corrected by the person, else null
  const [pincodeText, setPincodeText] = useState(null);
  const [pincodeError, setPincodeError] = useState("");
  // Typed by the person when Google could not give the address
  const [typed, setTyped] = useState(
    !hadPin && initial?.placeLabel
      ? { area: initial.area || "", pincode: initial.pincode || "" }
      : { area: "", pincode: "" }
  );
  const [typedError, setTypedError] = useState("");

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
    let closed = false;
    const host = document.createElement("div");
    host.style.cssText = "width:100%;height:100%";
    mapEl.current.appendChild(host);

    const open = async () => {
      await ready();
      if (closed) return;
      mapRef.current = createPickerMap(host, {
        ...viewRef.current,
        dark,
        satellite: satelliteRef.current,
        onMoveStart: () => setMoving(true),
        onTouch: () => {
          skipNextMove.current = false;
          setPinSource("map");
          setAsking(false);
          setSearchOpen(false);
        },
        onSettle: (latitude, longitude, moved) => {
          setMoving(false);
          viewRef.current = mapRef.current?.view() || viewRef.current;
          if (!moved) return;
          if (skipNextMove.current) {
            skipNextMove.current = false;
            return;
          }
          reverseRef.current?.(latitude, longitude);
        },
      });
      if (hereRef.current) mapRef.current.showHere(hereRef.current);
      setMapReady(true);
    };
    open().catch((error) => {
      console.error("[Map]", error?.message || error);
      if (!closed) setMapFailed(true);
    });

    return () => {
      closed = true;
      setMapReady(false);
      setMoving(false);
      if (mapRef.current) viewRef.current = mapRef.current.view();
      mapRef.current?.destroy();
      mapRef.current = null;
      host.remove();
    };
    // One map per open (and per "Try again", or when the site turns light or dark: Google
    // takes the colours only when a map is made). Later moves go through movePin.
  }, [attempt, dark]);

  useEffect(
    () =>
      onGoogleMapsFailed(() => {
        setMapFailed(true);
        setMoving(false);
      }),
    []
  );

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
        const rows = await searchPlaces(trimmed, biasCity);
        if (!controller.signal.aborted) setResults(rows);
      } catch (error) {
        if (controller.signal.aborted) return;
        setSearchError(error.message || "Search failed");
        setResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 450);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, biasCity]);

  // Flies the map so the centre pin sits on this point, without looking the
  // address up again (the caller already has it, or asks for it itself).
  const movePin = (latitude, longitude, zoom) => {
    const now = mapRef.current?.view().zoom ?? viewRef.current.zoom;
    viewRef.current = { lat: latitude, lng: longitude, zoom: zoom ?? Math.max(now, 17) };
    if (!mapRef.current) return; // still loading: it opens here
    skipNextMove.current = true;
    mapRef.current.goTo(latitude, longitude, viewRef.current.zoom);
  };

  const reverseGeocode = async (latitude, longitude, { recenter = false, zoom } = {}) => {
    const id = ++requestId.current;
    if (saidRef.current && kmBetween(saidRef.current, { latitude, longitude }) > SAID_WITHIN_KM) saidRef.current = null;
    setPincodeText(null);
    setPincodeError("");
    setResolving(true);
    setSearchError("");
    setTypedError("");
    setResults([]);
    if (recenter) movePin(latitude, longitude, zoom);
    try {
      const found = await addressAt(latitude, longitude);
      if (id !== requestId.current) return;
      // The pin stays where it was put; only the words come from the lookup.
      setPlace(withSaid(found, saidRef.current));
    } catch {
      if (id !== requestId.current) return;
      // The pin is known, its address is not: the person types it
      const unknown = { latitude, longitude, area: "", city: "", state: "", pincode: "", placeLabel: "" };
      setPlace(saidRef.current?.area ? withSaid({ ...unknown, city: biasCity }, saidRef.current) : unknown);
    } finally {
      if (id === requestId.current) setResolving(false);
    }
  };
  reverseRef.current = reverseGeocode;

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
    setResults([]);
    setSearchError("");
    searchRef.current?.blur();
  };

  const openSearch = () => {
    setLocationProblem("");
    setAsking(false);
    setSearchOpen(true);
    setTimeout(() => searchRef.current?.focus(), 50);
  };

  const goBack = () => (searchOpen ? closeSearch() : onClose());

  const useCurrentLocation = async () => {
    setAsking(false);
    closeSearch();
    setLocationProblem("");
    if (!navigator.geolocation) {
      setLocationProblem("failed");
      return;
    }
    setLocating(true);
    const id = requestId.current;
    try {
      const { latitude, longitude, accuracy } = await devicePosition();
      hereRef.current = { latitude, longitude, accuracy };
      mapRef.current?.showHere(hereRef.current);
      // It can take some seconds: a spot the person chose meanwhile is not taken away
      if (id !== requestId.current) return;
      saidRef.current = null;
      setPinSource("gps");
      setGpsAccuracy(accuracy);
      reverseGeocode(latitude, longitude, { recenter: true, zoom: isRough(accuracy) ? zoomFor(accuracy) : undefined });
    } catch (error) {
      // Code 1 is the browser's "permission denied"
      if (id === requestId.current) setLocationProblem(error?.code === 1 ? "blocked" : "failed");
    } finally {
      setLocating(false);
    }
  };

  const chooseResult = async (row) => {
    const id = ++requestId.current;
    closeSearch();
    setAsking(false);
    setResolving(true);
    try {
      const found = await locatePlace(row);
      if (id !== requestId.current) return;
      saidRef.current = null;
      setPinSource("search");
      reverseGeocode(found.latitude, found.longitude, { recenter: true });
    } catch (error) {
      if (id !== requestId.current) return;
      setSearchError(error.message);
      setResolving(false);
    }
  };

  const openManual = () => {
    setAsking(false);
    setHelpOpen(true);
    setManualError("");
    setManual({ area: "", pincode: "" });
  };

  // The address typed by hand: the pin goes there, because tutors are found by the pin
  const showManual = async () => {
    const area = manual.area.trim();
    if (area.length < 3 || !isPincode(manual.pincode)) {
      setManualError("Enter your area and the 6-digit pincode");
      return;
    }
    const id = ++requestId.current;
    setManualError("");
    setResolving(true);
    try {
      const found = await locateTyped(area, manual.pincode);
      if (id !== requestId.current) return;
      saidRef.current = { ...found, area, pincode: manual.pincode };
      setPinSource("typed");
      setManual(null);
      setHelpOpen(false);
      reverseGeocode(found.latitude, found.longitude, { recenter: true, zoom: 16 });
    } catch (error) {
      if (id !== requestId.current) return;
      setManualError(error.message);
      setResolving(false);
    }
  };

  const hasSpot = place?.latitude != null && place?.longitude != null;
  const typing = !resolving && !moving && !place?.placeLabel && (hasSpot || (mapFailed && typedWithoutMap));

  // What will be saved: the pin with its address, or with the one typed
  const chosenPlace = () => {
    if (!typing) return place;
    const area = typed.area.trim();
    return {
      latitude: place?.latitude ?? null,
      longitude: place?.longitude ?? null,
      area,
      city: biasCity,
      state: "",
      pincode: typed.pincode,
      placeLabel: [area, hasSpot && biasCity].filter(Boolean).join(", "),
    };
  };

  const save = () => {
    if (!hasSpot && !typing) {
      setSearchError(
        mapFailed
          ? "Try the map again, or use your current location"
          : "Search your area or move the map to put the pin on it"
      );
      return;
    }
    if (typing && (typed.area.trim().length < 3 || !isPincode(typed.pincode))) {
      setTypedError("Enter your area and the 6-digit pincode");
      return;
    }
    if (!typing && pincodeText !== null && !isPincode(pincodeText)) {
      setPincodeError("Enter the 6-digit pincode");
      return;
    }
    if (houseDetails.trim().length < 3) {
      setHouseError("Enter house, flat, or building details");
      return;
    }
    const chosen = chosenPlace();
    onSave({
      ...chosen,
      houseDetails: houseDetails.trim(),
      fullAddress: composeAddress(chosen, houseDetails),
    });
  };

  const lifted = moving || resolving;
  const busy = moving || resolving || locating;
  const typedEnough = query.trim().length >= 3;
  // "Adugodi, Bangalore, Karnataka": the area is the heading, the rest goes under it
  const [heading, ...rest] = (place?.placeLabel || "").split(", ");
  const rough = pinSource === "gps" && isRough(gpsAccuracy);
  const hereLabel = homeMode ? "I'm at home, use my location" : "Use my current location";
  const googleLogo = dark ? googleMapsWhite : googleMapsGray;

  // Rendered on <body>: the forms open this inside animated/blurred sections, which would
  // make `fixed` relative to that section and push the Save button off screen
  return createPortal(
    <div data-own-colors className="lp lp-fade-in fixed inset-0 z-[80] flex items-center justify-center bg-black/60 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={homeMode ? "Student's home location" : "Select your location"}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          if (locationProblem) setLocationProblem("");
          else goBack();
        }}
        className="lp-sheet-in relative isolate flex h-[100dvh] w-full flex-col overflow-hidden bg-(--lp-surface) text-(--lp-text) sm:h-[min(860px,94dvh)] sm:max-w-xl sm:rounded-3xl sm:shadow-2xl lg:max-w-[1120px] lg:rounded-xl"
      >
        {/* Map */}
        <div className="relative z-0 min-h-[200px] flex-1 bg-(--lp-map)">
          {/* Google's name and credits sit at the map's bottom edge and must stay readable, so
              the map stops where the sheet below begins */}
          <div className="absolute inset-x-0 bottom-5 top-0 lg:bottom-0">
            <div ref={mapEl} className="h-full w-full bg-(--lp-map)" />

            {/* Centre pin: lifts while the map moves, drops when it stops */}
            <div className={`pointer-events-none absolute left-1/2 top-1/2 ${mapReady && !mapFailed ? "" : "hidden"}`}>
              <span
                className="absolute left-0 top-0 h-1.5 w-3 rounded-full bg-black/45 blur-[1px] transition-all duration-200"
                style={{ transform: `translate(-50%, -50%) scale(${lifted ? 0.7 : 1})`, opacity: lifted ? 0.6 : 1 }}
              />
              <svg
                width="34"
                height="46"
                viewBox="0 0 34 46"
                className="absolute left-0 top-0 max-w-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-out"
                style={{ transform: `translate(-50%, ${lifted ? "-124%" : "-100%"})` }}
                aria-hidden="true"
              >
                <path
                  d="M17 1C8.2 1 1 8.2 1 17c0 6.3 3.4 10.8 7.2 15.4 3.4 4.1 6.5 7.9 7.5 11.8.4 1.3 2.2 1.3 2.6 0 1-3.9 4.1-7.7 7.5-11.8C29.6 27.8 33 23.3 33 17 33 8.2 25.8 1 17 1Z"
                  fill="#ea4335"
                  stroke="#b31412"
                  strokeWidth="1"
                />
                <circle cx="17" cy="17" r="5.8" fill="#b31412" />
              </svg>
            </div>

            {/* Round buttons, as in the Google Maps app */}
            {mapReady && !mapFailed && (
              <button
                type="button"
                onClick={() => {
                  setSatellite(!satellite);
                  mapRef.current?.setSatellite(!satellite);
                }}
                aria-pressed={satellite}
                aria-label="Satellite view"
                title={satellite ? "Show the map" : "Show the satellite view"}
                className={`lp-fab absolute right-3 top-[76px] h-11 w-11 lg:right-4 lg:top-4 ${satellite ? "text-(--lp-accent)" : ""}`}
              >
                <Layers className="h-5 w-5" />
              </button>
            )}
            <div className="absolute bottom-9 right-3 z-20 flex flex-col items-center gap-3 lg:right-4">
              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={locating}
                aria-label={hereLabel}
                title={hereLabel}
                className={`lp-fab h-[52px] w-[52px] ${pinSource === "gps" && !locating ? "text-(--lp-accent)" : ""}`}
              >
                {locating ? <Loader2 className="h-6 w-6 animate-spin text-(--lp-accent)" /> : <LocateFixed className="h-6 w-6" />}
              </button>
              {/* Fingers pinch; a mouse gets buttons */}
              {mapReady && !mapFailed && (
                <div className="hidden flex-col overflow-hidden rounded-xl bg-(--lp-surface) shadow-[0_1px_4px_rgba(0,0,0,0.35)] lg:flex">
                  <button type="button" onClick={() => mapRef.current?.zoomBy(1)} aria-label="Zoom in" className="lp-zoom border-b border-(--lp-line)">
                    <Plus className="h-5 w-5" />
                  </button>
                  <button type="button" onClick={() => mapRef.current?.zoomBy(-1)} aria-label="Zoom out" className="lp-zoom">
                    <Minus className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {mapFailed ? (
            <div className="absolute inset-x-0 bottom-5 top-0 z-10 flex flex-col items-center justify-center gap-3 bg-(--lp-soft) px-6 text-center lg:bottom-0 lg:pl-[420px]">
              <p className="text-base font-semibold">The map could not be loaded</p>
              <p className="max-w-xs text-sm text-(--lp-muted)">
                {typedWithoutMap
                  ? "You can still go on: type your area and pincode below."
                  : "Check your connection and try again, or use your current location."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMapFailed(false);
                  setAttempt((n) => n + 1);
                }}
                className="lp-button-quiet px-5"
              >
                Try again
              </button>
            </div>
          ) : !mapReady ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-(--lp-accent)" aria-label="Loading the map" />
            </div>
          ) : null}
        </div>

        {/* Search: a floating bar; its list fills a phone's screen, and is a card on a computer */}
        <div
          className={`absolute left-3 top-3 z-40 flex h-[52px] items-center rounded-full bg-(--lp-surface) lg:left-4 lg:top-4 ${
            mapFailed ? "w-[52px]" : "right-3 lg:right-auto lg:w-[392px]"
          } ${searchOpen ? "ring-1 ring-(--lp-line)" : "shadow-[0_2px_6px_rgba(0,0,0,0.3)]"}`}
        >
          <button
            type="button"
            onClick={goBack}
            className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full transition hover:bg-(--lp-soft)"
            aria-label={searchOpen ? "Close search" : "Close location picker"}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          {!mapFailed && (
            <>
              <input
                ref={searchRef}
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && results[0]) chooseResult(results[0]);
                }}
                enterKeyHint="search"
                autoComplete="off"
                placeholder={homeMode ? "Search your home area" : "Search your area"}
                aria-label={homeMode ? "Search your home area, street or landmark" : "Search your area, street or landmark"}
                className="lp-search h-full min-w-0 flex-1 bg-transparent text-base text-(--lp-text) placeholder:text-(--lp-muted)"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  className="mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--lp-muted) hover:bg-(--lp-soft)"
                  aria-label="Clear search"
                >
                  <X className="h-5 w-5" />
                </button>
              ) : (
                <Search className="pointer-events-none mr-4 h-5 w-5 shrink-0 text-(--lp-muted)" />
              )}
            </>
          )}
        </div>
        {searchOpen && !mapFailed && (
          <div className="lp-fade-in absolute inset-0 z-30 overflow-y-auto bg-(--lp-surface) pb-4 pt-[76px] lg:inset-auto lg:left-4 lg:top-[76px] lg:max-h-[calc(100%-116px)] lg:w-[392px] lg:rounded-2xl lg:py-2 lg:shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
            <button type="button" onClick={useCurrentLocation} className="lp-row">
              <span className="lp-row-icon bg-(--lp-accent-soft) text-(--lp-accent)">
                <LocateFixed className="h-5 w-5" />
              </span>
              <span className="text-[15px] font-medium text-(--lp-accent)">{hereLabel}</span>
            </button>
            {typedEnough && searchError && <p className="px-5 py-3 text-sm text-(--lp-error)">{searchError}</p>}
            {results.map((result) => (
              <button key={result.key} type="button" onClick={() => chooseResult(result)} className="lp-row" data-result>
                <span className="lp-row-icon bg-(--lp-soft) text-(--lp-muted)">
                  <MapPin className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{result.title}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-(--lp-muted)">{result.subtitle}</span>
                </span>
              </button>
            ))}
            {searching && !results.length && (
              <p className="flex items-center gap-3 px-5 py-3 text-sm text-(--lp-muted)">
                <Loader2 className="h-4 w-4 animate-spin" /> Searching…
              </p>
            )}
            {!typedEnough && (
              <p className="px-5 py-3 text-sm text-(--lp-muted)">Type your area, street, building or a landmark near you.</p>
            )}
            {typedEnough && !searching && !searchError && !results.length && (
              <p className="px-5 py-3 text-sm text-(--lp-muted)">No places found. Try a landmark near you.</p>
            )}
            {/* Google's rule: its name stays with its results where its map is not in view */}
            {results.length > 0 && (
              <img src={googleLogo} alt="Google Maps" className="mx-5 mb-2 mt-3 h-4 w-auto" />
            )}
          </div>
        )}

        {/* What is under the pin */}
        <div className="relative z-10 -mt-5 max-h-[75%] shrink-0 overflow-y-auto rounded-t-[28px] bg-(--lp-surface) px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-1px_8px_rgba(0,0,0,0.25)] lg:absolute lg:left-4 lg:top-[76px] lg:mt-0 lg:max-h-[calc(100%-116px)] lg:w-[392px] lg:rounded-2xl lg:pt-5 lg:shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
          <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-(--lp-line) lg:hidden" />

          {asking ? (
            <div className="lp-fade-in">
              <h2 className="text-[22px] font-semibold leading-7">Where does the student live?</h2>
              <p className="mt-1 text-sm leading-5 text-(--lp-muted)">
                Give us the home location, so we can find the nearest tutor for you.
              </p>
              <button type="button" onClick={useCurrentLocation} className="lp-button mt-5 w-full">
                <LocateFixed className="h-5 w-5" />
                I'm at home, detect my location
              </button>
              <button type="button" onClick={openSearch} className="lp-button-quiet mt-3 w-full">
                <Search className="h-5 w-5" />
                {mapFailed ? "I'm not at home, I'll type it" : "I'm not at home, search for it"}
              </button>
              {!mapFailed && (
                <button type="button" onClick={openManual} className="mt-1 flex min-h-11 w-full items-center justify-center text-sm font-medium text-(--lp-accent)">
                  Or type the address yourself
                </button>
              )}
            </div>
          ) : (
            <>
              {typing && !locating ? (
                <div className="lp-fade-in">
                  <p className="text-sm font-medium">
                    {hasSpot ? "Your pin is set. We could not read its address, so please type it:" : "Where do you live?"}
                  </p>
                  <div className="mt-3 grid grid-cols-[1fr_7.5rem] gap-2">
                    <input
                      value={typed.area}
                      onChange={(event) => {
                        setTyped((prev) => ({ ...prev, area: event.target.value }));
                        setTypedError("");
                      }}
                      maxLength={100}
                      placeholder="Area, e.g. Marathahalli"
                      aria-label="Area"
                      className="lp-input"
                    />
                    <input
                      value={typed.pincode}
                      onChange={(event) => {
                        setTyped((prev) => ({ ...prev, pincode: event.target.value.replace(/\D/g, "").slice(0, 6) }));
                        setTypedError("");
                      }}
                      inputMode="numeric"
                      placeholder="Pincode"
                      aria-label="Pincode"
                      className="lp-input"
                    />
                  </div>
                  {typedError && <p className="mt-1.5 text-[13px] text-(--lp-error)">{typedError}</p>}
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1" aria-live="polite">
                    {busy ? (
                      <>
                        <span className="sr-only">Finding the address</span>
                        <div className="lp-shimmer mt-1 h-5 w-3/5 rounded-full" />
                        <div className="lp-shimmer mb-0.5 mt-2.5 h-3.5 w-2/5 rounded-full" />
                      </>
                    ) : (
                      <>
                        <h2 className="line-clamp-2 text-[22px] font-semibold leading-7">{heading || "Put the pin on the spot"}</h2>
                        <p className="mt-0.5 truncate text-sm leading-5 text-(--lp-muted)">
                          {place ? rest.join(", ") || place.city || "Selected on the map" : "Search, or move the map under the pin"}
                        </p>
                      </>
                    )}
                  </div>
                  {place && !busy && (pincodeText === null ? (
                    <button
                      type="button"
                      onClick={() => setPincodeText(place.pincode || "")}
                      aria-label={place.pincode ? `Change pincode ${place.pincode}` : "Add pincode"}
                      title="Change the pincode if it is wrong"
                      className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-(--lp-line) px-3 text-sm font-medium text-(--lp-accent) transition hover:bg-(--lp-accent-soft)"
                    >
                      {place.pincode || "Add pincode"}
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <input
                      autoFocus
                      value={pincodeText}
                      onChange={(event) => {
                        const next = event.target.value.replace(/\D/g, "").slice(0, 6);
                        setPincodeText(next);
                        setPincodeError("");
                        if (!isPincode(next)) return;
                        saidRef.current = { ...saidRef.current, pincode: next, latitude: place.latitude, longitude: place.longitude };
                        setPlace((prev) => ({ ...prev, pincode: next }));
                      }}
                      // Emptied: as it was before. Half a pincode stays open to be finished
                      onBlur={() => {
                        if (!pincodeText || isPincode(pincodeText)) setPincodeText(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                      }}
                      inputMode="numeric"
                      placeholder="Pincode"
                      aria-label="Pincode"
                      className="h-9 w-28 shrink-0 rounded-full border-2 border-(--lp-accent) bg-transparent px-3 text-base font-medium placeholder:text-(--lp-muted)"
                    />
                  ))}
                </div>
              )}
              {pincodeError && !typing && <p className="mt-1.5 text-right text-[13px] text-(--lp-error)">{pincodeError}</p>}

              {locating && (
                <p className="mt-2 text-sm text-(--lp-muted)">Finding your exact location. This can take a few seconds…</p>
              )}

              {place?.placeLabel && !typing && !mapFailed && (
                <img src={googleLogo} alt="Google Maps" className={`mb-2 mt-3 h-4 w-auto ${busy ? "invisible" : ""}`} />
              )}

              {rough && !busy && !mapFailed && (
                <p className="lp-fade-in mt-3 flex gap-2.5 rounded-xl bg-(--lp-warn) px-3.5 py-2.5 text-[13px] leading-[18px] text-(--lp-warn-text)">
                  <TriangleAlert className="mt-px h-4 w-4 shrink-0" />
                  {`Your device could only find you to within ${roughly(gpsAccuracy)}, so this spot and its pincode may be wrong. Search for your ${homeMode ? "home" : "area"}, or move the map to it.`}
                </p>
              )}
              {pinSource === "typed" && !busy && (
                <p className="lp-fade-in mt-3 flex gap-2.5 rounded-xl bg-(--lp-accent-soft) px-3.5 py-2.5 text-[13px] leading-[18px]">
                  <MapPin className="mt-px h-4 w-4 shrink-0 text-(--lp-accent)" />
                  The pin is in your area now. Move the map until the red pin is on your house.
                </p>
              )}

              {/* How to set the place by hand */}
              {!mapFailed && !typing && (
                <div className="mt-3 rounded-xl bg-(--lp-soft)">
                  <button
                    type="button"
                    onClick={() => {
                      setHelpOpen(!helpOpen);
                      setManual(null);
                    }}
                    aria-expanded={helpOpen}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left"
                  >
                    <CircleQuestionMark className="h-5 w-5 shrink-0 text-(--lp-accent)" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium leading-5">
                        {homeMode ? "Location not correct, or not at home?" : "Location not correct?"}
                      </span>
                      <span className="block text-[13px] leading-[18px] text-(--lp-muted)">
                        {helpOpen ? "Set it yourself:" : "Tap to see how to set it yourself"}
                      </span>
                    </span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-(--lp-muted) transition-transform ${helpOpen ? "rotate-180" : ""}`} />
                  </button>
                  {helpOpen && !manual && (
                    <div className="lp-fade-in px-3.5 pb-3.5">
                      <ol className="space-y-2 text-[13px] leading-[18px]">
                        {[
                          ["Search", `your ${homeMode ? "home area" : "area"} or a landmark near it.`],
                          ["Move the map", "until the red pin is on your house. Zoom in to see it better."],
                          ["Wrong pincode?", "Tap the pincode above and type the right one."],
                          ["Write your house or flat number", "below, and confirm."],
                        ].map(([what, how], i) => (
                          <li key={what} className="flex gap-2.5">
                            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-(--lp-accent) text-[11px] font-semibold text-(--lp-on-accent)">
                              {i + 1}
                            </span>
                            <span>
                              <b className="font-semibold">{what}</b> {how}
                            </span>
                          </li>
                        ))}
                      </ol>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button type="button" onClick={openSearch} className="lp-button-quiet lp-button-small">
                          <Search className="h-4 w-4" /> Search
                        </button>
                        <button type="button" onClick={openManual} className="lp-button-quiet lp-button-small">
                          <Keyboard className="h-4 w-4" /> Type address
                        </button>
                      </div>
                    </div>
                  )}
                  {helpOpen && manual && (
                    <div className="lp-fade-in px-3.5 pb-3.5">
                      <div className="grid grid-cols-[1fr_6.5rem] gap-2">
                        <input
                          autoFocus
                          value={manual.area}
                          onChange={(event) => {
                            setManual((prev) => ({ ...prev, area: event.target.value }));
                            setManualError("");
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") showManual();
                          }}
                          maxLength={100}
                          placeholder="Area or street"
                          aria-label="Your area or street"
                          className="lp-input bg-(--lp-surface)"
                        />
                        <input
                          value={manual.pincode}
                          onChange={(event) => {
                            setManual((prev) => ({ ...prev, pincode: event.target.value.replace(/\D/g, "").slice(0, 6) }));
                            setManualError("");
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") showManual();
                          }}
                          inputMode="numeric"
                          placeholder="Pincode"
                          aria-label="Your pincode"
                          className="lp-input bg-(--lp-surface)"
                        />
                      </div>
                      {manualError && <p className="mt-1.5 text-[13px] text-(--lp-error)">{manualError}</p>}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setManual(null)} className="lp-button-quiet lp-button-small">
                          Cancel
                        </button>
                        <button type="button" onClick={showManual} disabled={resolving} className="lp-button lp-button-small">
                          Show on map
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {searchError && !searchOpen && <p className="mt-3 text-sm text-(--lp-error)">{searchError}</p>}

              <label className="mt-4 block">
                <span className="mb-1.5 block text-[13px] font-medium text-(--lp-muted)">
                  House / flat details <span className="text-(--lp-error)">*</span>
                </span>
                <input
                  value={houseDetails}
                  onChange={(event) => {
                    setHouseDetails(event.target.value);
                    setHouseError("");
                  }}
                  placeholder="Flat, house no., building, street"
                  aria-invalid={Boolean(houseError)}
                  className="lp-input"
                />
                {houseError && <span className="mt-1.5 block text-[13px] text-(--lp-error)">{houseError}</span>}
              </label>

              <button type="button" onClick={save} disabled={resolving} className="lp-button mt-4 w-full">
                {homeMode ? "Confirm home location" : "Save location"}
              </button>
            </>
          )}
        </div>

        {locationProblem && (
          <div className="lp-fade-in absolute inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
            <div role="alertdialog" aria-label="Location" className="lp-sheet-in w-full max-w-sm rounded-[28px] bg-(--lp-surface) p-6 shadow-2xl">
              <h3 className="text-xl font-semibold">
                {locationProblem === "blocked" ? "Location is turned off" : "We could not find you"}
              </h3>
              <p className="mt-2 text-sm leading-5 text-(--lp-muted)">
                {locationProblem === "blocked"
                  ? "Allow location for this website in your browser, then try again. Or search for your area."
                  : "Your device did not give its location. Check that location is on and try again, or search for your area."}
              </p>
              <button type="button" onClick={useCurrentLocation} className="lp-button mt-5 w-full">
                Try again
              </button>
              <button
                type="button"
                onClick={mapFailed ? () => setLocationProblem("") : openSearch}
                className="lp-button-quiet mt-3 w-full"
              >
                {mapFailed ? "Close" : "Search my area instead"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
