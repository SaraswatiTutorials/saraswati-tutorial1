import { loadGoogleMaps } from "../../utils/googleMaps";

// The site's two kinds of Google map: the location picker's and the admin location map.

let maps = null;
/** Google's code has to be here before a map is made. */
export async function ready() {
  maps = await loadGoogleMaps();
}

const OPTIONS = {
  disableDefaultUI: true,
  clickableIcons: false, // a tap on a shop moves the pin there, not opens the shop
  gestureHandling: "greedy", // one finger moves the map: the pin is placed by moving it
  isFractionalZoomEnabled: false,
};
const MOVED_DEGREES = 0.00002; // about 2 m

// Where the map is. A map whose key Google refuses has no centre or zoom at all.
function viewOf(map, otherwise) {
  const center = map.getCenter();
  return { lat: center?.lat() ?? otherwise.lat, lng: center?.lng() ?? otherwise.lng, zoom: map.getZoom() ?? otherwise.zoom };
}

// The blue dot where the device is, with a circle as wide as the device is unsure
function hereMark(map, { latitude, longitude, accuracy }) {
  const center = { lat: latitude, lng: longitude };
  const circle = new maps.Circle({
    map, center, radius: accuracy, clickable: false,
    fillColor: "#4285f4", fillOpacity: 0.15, strokeColor: "#4285f4", strokeOpacity: 0.4, strokeWeight: 1,
  });
  const dot = document.createElement("div");
  dot.className = "lp-here";
  const overlay = new maps.OverlayView();
  overlay.onAdd = () => { overlay.getPanes().overlayLayer.appendChild(dot); };
  overlay.draw = () => {
    const at = overlay.getProjection().fromLatLngToDivPixel(new maps.LatLng(center));
    dot.style.left = `${at.x}px`;
    dot.style.top = `${at.y}px`;
  };
  overlay.onRemove = () => dot.remove();
  overlay.setMap(map);
  return () => {
    circle.setMap(null);
    overlay.setMap(null);
  };
}

const MIN_ZOOM = 4;
const MAX_ZOOM = 21;
const DOUBLE_TAP_MS = 280;

/**
 * Zooming that leaves the pin where it is. Google zooms around the fingers or the mouse, which
 * slides the map away under a pin fixed in the middle. So two fingers, the wheel and a touchpad
 * are taken here, before Google sees them, and zoom around the middle. One finger is Google's.
 * @param {HTMLElement} frame  an element around Google's own
 */
function zoomOnPin(frame, map) {
  const fingers = new Map();
  let first = null; // when the first finger came down, and the middle of the map then
  let pinch = null; // { middle, zoom, spread }: from the second finger until all are lifted
  let pinchedAt = 0;
  let target = null; // the zoom a wheel or a button is on its way to
  let frameId = 0;

  const middleNow = () => {
    const center = map.getCenter();
    return center ? { lat: center.lat(), lng: center.lng() } : null;
  };
  const within = (zoom) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
  const zoomNow = () => map.getZoom() ?? MIN_ZOOM;
  const take = (event) => {
    event.stopPropagation();
    if (event.cancelable) event.preventDefault();
  };
  const stop = () => {
    cancelAnimationFrame(frameId);
    target = null;
  };

  // Runs softly to a zoom, around the middle
  const glideTo = (zoom) => {
    const running = target != null;
    target = within(zoom);
    if (running) return;
    const middle = middleNow();
    const step = () => {
      const left = target - zoomNow();
      const last = Math.abs(left) < 0.02;
      map.moveCamera({ center: middle, zoom: last ? target : zoomNow() + left * 0.3 });
      if (last) target = null;
      else frameId = requestAnimationFrame(step);
    };
    step();
  };

  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  };
  const followFingers = () => {
    if (!pinch || fingers.size < 2) return;
    map.moveCamera({ center: pinch.middle, zoom: within(pinch.zoom + Math.log2(spread() / pinch.spread)) });
  };

  const onDown = (event) => {
    if (event.pointerType !== "touch") return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 1) {
      stop();
      pinch = null;
      first = { time: Date.now(), middle: middleNow() };
      return;
    }
    take(event);
    // Fingers never land together: the little the first one slid before the second is undone
    const middle = pinch?.middle || (Date.now() - first.time < 300 ? first.middle : middleNow());
    pinch = { middle, zoom: zoomNow(), spread: spread() };
  };
  const onMove = (event) => {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!pinch) return;
    take(event);
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(followFingers);
  };
  const onUp = (event) => {
    if (!fingers.delete(event.pointerId) || !pinch) return;
    if (fingers.size >= 2) {
      pinch = { ...pinch, zoom: zoomNow(), spread: spread() };
      return;
    }
    // The finger still down does nothing more: it would drag the map away from the pin
    if (fingers.size) return;
    const { middle } = pinch;
    pinch = null;
    pinchedAt = Date.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(() => map.moveCamera({ center: middle, zoom: zoomNow() }));
  };
  const onTouch = (event) => {
    if (pinch || event.touches.length > 1) take(event);
  };
  const onWheel = (event) => {
    take(event);
    const pixels = event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 100 : 1);
    // A touchpad pinch comes as a wheel with Ctrl, in hundredths of a natural logarithm
    const levels = -pixels * (event.ctrlKey ? Math.LOG2E / 100 : 1 / 120);
    if (levels) glideTo((target ?? zoomNow()) + Math.max(-1, Math.min(1, levels)));
  };

  frame.style.touchAction = "none";
  const early = { capture: true, passive: false };
  frame.addEventListener("pointerdown", onDown, early);
  frame.addEventListener("pointermove", onMove, early);
  frame.addEventListener("pointerup", onUp, early);
  frame.addEventListener("pointercancel", onUp, early);
  frame.addEventListener("touchstart", onTouch, early);
  frame.addEventListener("touchmove", onTouch, early);
  frame.addEventListener("wheel", onWheel, early);
  return { glideTo, stop, zoomNow, justPinched: () => Boolean(pinch) || Date.now() - pinchedAt < 400 };
}

/**
 * The location picker's map. The pin is fixed in the middle and the map moves under it.
 * @param {{ lat: number, lng: number, zoom: number, dark: boolean, satellite: boolean, onMoveStart: Function,
 *   onTouch: Function, onSettle: Function }} options  `dark` is Google's own dark map.
 *   onTouch: the person moved it (a drag or a tap). onSettle(lat, lng, moved): it stopped there;
 *   `moved` is false when it is still the same spot.
 */
export function createPickerMap(element, { lat, lng, zoom, dark, satellite, onMoveStart, onTouch, onSettle }) {
  const typeFor = (on) => (on ? "hybrid" : "roadmap");
  const inner = document.createElement("div");
  inner.style.cssText = "width:100%;height:100%";
  element.appendChild(inner);
  const map = new maps.Map(inner, {
    ...OPTIONS,
    isFractionalZoomEnabled: true, // follows the fingers evenly
    scrollwheel: false, // these two are zoomOnPin's
    disableDoubleClickZoom: true,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    center: { lat, lng },
    zoom,
    colorScheme: dark ? "DARK" : "LIGHT",
    backgroundColor: dark ? "#1b2a3d" : "#f2f3f5",
    mapTypeId: typeFor(satellite),
  });
  let removeHere = null;
  const zooming = zoomOnPin(element, map);
  let last = { lat, lng, zoom };
  const view = () => viewOf(map, last);
  const moved = () => {
    const now = view();
    return Math.abs(now.lat - last.lat) > MOVED_DEGREES || Math.abs(now.lng - last.lng) > MOVED_DEGREES;
  };
  map.addListener("center_changed", () => { if (moved()) onMoveStart(); });
  map.addListener("dragstart", () => {
    zooming.stop();
    onTouch();
  });
  // One tap puts the pin there. It waits a moment, because two taps zoom in and leave the pin
  let tap = null;
  map.addListener("click", (event) => {
    clearTimeout(tap);
    if (zooming.justPinched()) return;
    tap = setTimeout(() => {
      zooming.stop();
      onTouch();
      map.panTo(event.latLng);
    }, DOUBLE_TAP_MS);
  });
  map.addListener("dblclick", () => {
    clearTimeout(tap);
    zooming.glideTo(Math.round(zooming.zoomNow()) + 1);
  });
  // Zooming in on the same spot keeps the address, so it is not looked up (and paid for) again
  map.addListener("idle", () => {
    const changed = moved();
    if (changed) last = view();
    onSettle(last.lat, last.lng, changed);
  });
  return {
    view,
    goTo: (toLat, toLng, toZoom) => {
      clearTimeout(tap);
      zooming.stop();
      map.moveCamera({ center: { lat: toLat, lng: toLng }, zoom: toZoom });
    },
    zoomBy: (steps) => zooming.glideTo(Math.round(zooming.zoomNow()) + steps),
    setSatellite: (on) => map.setMapTypeId(typeFor(on)),
    showHere: (position) => {
      removeHere?.();
      removeHere = hereMark(map, position);
    },
    destroy: () => {
      clearTimeout(tap);
      zooming.stop();
      removeHere?.();
      maps.event.clearInstanceListeners(map);
      element.replaceChildren();
    },
  };
}

// Dark mode for the admin map (the labels and roads of Google's own night style, in grey)
const DARK = [
  { elementType: "geometry", stylers: [{ color: "#262626" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1f1f1f" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#a3a3a3" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d4d4d4" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#25302a" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#3a3a3a" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#2a2a2a" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#4d4d4d" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#303030" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#16212c" }] },
];
const LIGHT = [{ featureType: "poi.business", stylers: [{ visibility: "off" }] }];
const stylesFor = (mode) => (mode === "dark" ? DARK : LIGHT);

// Where a place is on the map at a zoom level, in pixels (Web Mercator, as Google uses)
function worldPoint(lat, lng, zoom) {
  const scale = 256 * 2 ** zoom;
  const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin((lat * Math.PI) / 180)));
  return { x: ((lng + 180) / 360) * scale, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale };
}

// The other way round: the place at a point of the world picture
function placeAt(x, y, zoom) {
  const scale = 256 * 2 ** zoom;
  return { lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / scale))) * 180) / Math.PI, lng: (x / scale) * 360 - 180 };
}

/**
 * A map with a drawing on top (the admin location map).
 * @param {{ lat: number, lng: number, zoom: number, mode: "light"|"dark", paint: (canvas: HTMLCanvasElement) => void,
 *   onHover: (point: {x: number, y: number}, lat: number) => void, onLeave: Function }} options
 */
export function createDrawingMap(element, { lat, lng, zoom, mode, paint, onHover, onLeave }) {
  const map = new maps.Map(element, {
    ...OPTIONS,
    zoomControl: true,
    center: { lat, lng },
    zoom,
    backgroundColor: mode === "dark" ? "#262626" : "#f2efe9",
    styles: stylesFor(mode),
  });
  const getSize = () => ({ x: element.clientWidth, y: element.clientHeight });
  const view = () => viewOf(map, { lat, lng, zoom });
  const latLngToContainerPoint = ([toLat, toLng]) => {
    const at = view();
    const size = getSize();
    const from = worldPoint(at.lat, at.lng, at.zoom);
    const to = worldPoint(toLat, toLng, at.zoom);
    return { x: to.x - from.x + size.x / 2, y: to.y - from.y + size.y / 2 };
  };

  // The drawing sits in the map's own layer, so it moves along while the map is dragged.
  // It is hidden during a zoom and drawn again when the map stops.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;pointer-events:none";
  const overlay = new maps.OverlayView();
  let started = false;
  let frame = 0;
  const drawNow = () => {
    const projection = started && overlay.getProjection();
    if (!projection) return;
    // The map's top left corner, worked out the same way as the points drawn on the canvas.
    // (Asking Google for it can give the corner from before the map moved, and then
    // everything sits beside its place.)
    const at = view();
    const size = getSize();
    const middle = worldPoint(at.lat, at.lng, at.zoom);
    const corner = projection.fromLatLngToDivPixel(
      new maps.LatLng(placeAt(middle.x - size.x / 2, middle.y - size.y / 2, at.zoom)),
    );
    canvas.style.left = `${Math.round(corner.x)}px`;
    canvas.style.top = `${Math.round(corner.y)}px`;
    canvas.style.visibility = "visible";
    paint(canvas);
  };
  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(drawNow);
  };
  overlay.onAdd = () => { overlay.getPanes().overlayLayer.appendChild(canvas); };
  // Google calls this when the layer is ready, and whenever it moves the layer's starting point
  overlay.draw = redraw;
  overlay.onRemove = () => canvas.remove();

  map.addListener("zoom_changed", () => {
    canvas.style.visibility = "hidden";
    onLeave();
  });
  map.addListener("dragstart", onLeave);
  map.addListener("mouseout", onLeave);
  map.addListener("idle", redraw);
  map.addListener("mousemove", (event) => {
    const at = [event.latLng.lat(), event.latLng.lng()];
    onHover(latLngToContainerPoint(at), at[0]);
  });

  return {
    // Called once the caller holds the map, because painting reads it
    start: () => {
      started = true;
      overlay.setMap(map);
    },
    redraw,
    getSize,
    getZoom: () => view().zoom,
    getCenter: view,
    latLngToContainerPoint,
    setMode: (next) => map.setOptions({ styles: stylesFor(next) }),
    fit: ({ south, west, north, east }) => map.fitBounds({ south, west, north, east }, 24),
    destroy: () => {
      cancelAnimationFrame(frame);
      overlay.setMap(null);
      maps.event.clearInstanceListeners(map);
      element.replaceChildren();
    },
  };
}
