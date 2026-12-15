import { loadGoogleMaps } from "../../utils/googleMaps";

// The site's two kinds of Google map: the location picker's and the admin location map.

let maps = null;
/** Google's code has to be here before a map is made. */
export async function ready() {
  maps = await loadGoogleMaps();
}

const OPTIONS = {
  disableDefaultUI: true,
  zoomControl: true,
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

/**
 * The location picker's map. The pin is fixed in the middle and the map moves under it.
 * @param {{ lat: number, lng: number, zoom: number, onMoveStart: Function, onTouch: Function, onSettle: Function }} options
 *   onTouch: the person moved it (a drag or a tap). onSettle(lat, lng, moved): it stopped there;
 *   `moved` is false when it is still the same spot.
 */
export function createPickerMap(element, { lat, lng, zoom, onMoveStart, onTouch, onSettle }) {
  const map = new maps.Map(element, { ...OPTIONS, center: { lat, lng }, zoom });
  let last = { lat, lng, zoom };
  const view = () => viewOf(map, last);
  const moved = () => {
    const now = view();
    return Math.abs(now.lat - last.lat) > MOVED_DEGREES || Math.abs(now.lng - last.lng) > MOVED_DEGREES;
  };
  map.addListener("center_changed", () => { if (moved()) onMoveStart(); });
  map.addListener("dragstart", onTouch);
  map.addListener("click", (event) => {
    onTouch();
    map.panTo(event.latLng);
  });
  // Zooming in on the same spot keeps the address, so it is not looked up (and paid for) again
  map.addListener("idle", () => {
    const changed = moved();
    if (changed) last = view();
    onSettle(last.lat, last.lng, changed);
  });
  return {
    view,
    goTo: (toLat, toLng) => map.moveCamera({ center: { lat: toLat, lng: toLng }, zoom: Math.max(view().zoom, 17) }),
    destroy: () => {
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
