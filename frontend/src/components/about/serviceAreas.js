// The map of the areas we serve, on About Saraswati Tutorials. Every position is
// [latitude, longitude]. The area positions were checked against a public place search.
// Roads, rail lines, lakes and parks are drawn by hand through known points, so the map is
// a sketch, true to about a kilometre. The Mumbai coastline comes from a public-domain
// world coastline at 1:10m. Everything is turned into SVG drawing here, once, when the
// page loads.
import { CONTACT } from "../../seo/site";

export const VIEW = { width: 600, height: 640 };
// On the Advance plan we look for a tutor within 5 to 8 km of the student's home
export const RING_KM = 8;

// ── Distances ──
const RAD = Math.PI / 180;
export function kmBetween([lat1, lng1], [lat2, lng2]) {
  const h = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lng2 - lng1) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
// The compass direction from one place to another, in degrees from north
function bearing([lat1, lng1], [lat2, lng2]) {
  const y = Math.sin((lng2 - lng1) * RAD) * Math.cos(lat2 * RAD);
  const x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD) - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lng2 - lng1) * RAD);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}
export const formatKm = (km) => (km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-IN"));

// ── Drawing ──
const n1 = (value) => Math.round(value * 10) / 10;
const pt = ([x, y]) => `${n1(x)},${n1(y)}`;

// A smooth line through the points (Catmull-Rom curves), closed for shapes
function smooth(points, closed = false) {
  const count = points.length;
  const at = (i) => (closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]);
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < (closed ? count : count - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return closed ? `${d}Z` : d;
}

// A lake: an uneven oval, the same every time for the same lake
function blob([cx, cy], [wide, tall], turn, seed) {
  const points = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const wobble = 1 + 0.13 * Math.sin(seed * 12.9898 + i * 78.233) * Math.cos(seed * 4.1 + i * 1.7);
    const x = Math.cos(angle) * (wide / 2) * wobble;
    const y = Math.sin(angle) * (tall / 2) * wobble;
    const t = turn * RAD;
    points.push([cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]);
  }
  return smooth(points, true);
}

// ── Bangalore ──
const BANGALORE = {
  id: "bangalore",
  name: "Bangalore",
  mapName: "Bengaluru",
  local: { lang: "kn", text: "ಬೆಂಗಳೂರು" },
  code: "BLR",
  center: [12.968, 77.635],
  scale: 17.2,
  whatsapp: CONTACT.whatsapp,
  home: [12.9797, 77.5907],
  // place: where the name sits next to the pin (r, l, t or b). side: the part of the city it is in
  areas: [
    { name: "Marathahalli", at: [12.9553, 77.6984], to: "/home-tuition-marathahalli", busy: true, place: "r", side: "east" },
    { name: "Whitefield", at: [12.975, 77.748], to: "/home-tuition-whitefield", busy: true, place: "t", side: "east" },
    { name: "Bellandur", at: [12.932, 77.6843], to: "/home-tuition-bellandur", busy: true, place: "r", side: "east" },
    { name: "Sarjapur Road", at: [12.909, 77.687], to: "/home-tuition-sarjapur-road", busy: true, place: "r", side: "east" },
    { name: "HSR Layout", at: [12.9116, 77.6389], to: "/home-tuition-hsr-layout", place: "b", side: "south" },
    { name: "Koramangala", at: [12.9357, 77.6241], to: "/home-tuition-koramangala", place: "t", side: "south" },
    { name: "Indiranagar", at: [12.9733, 77.6405], to: "/home-tuition-indiranagar", place: "r", side: "east" },
    { name: "Jayanagar", at: [12.9293, 77.5824], to: "/home-tuition-jayanagar", place: "l", side: "south" },
    { name: "Electronic City", at: [12.846, 77.66], to: "/home-tuition-electronic-city", place: "r", side: "south" },
    { name: "Yelahanka", at: [13.1007, 77.5963], to: "/home-tuition-yelahanka", place: "r", side: "north" },
    { name: "JP Nagar", also: true, at: [12.9097, 77.5866], place: "l", side: "south" },
    { name: "BTM Layout", also: true, at: [12.914, 77.6103], place: "t", side: "south" },
    { name: "Hebbal", also: true, at: [13.0382, 77.5919], place: "r", side: "north" },
    { name: "Malleshwaram", also: true, at: [13.0027, 77.5703], place: "l", side: "west" },
    { name: "Bannerghatta Road", also: true, at: [12.889, 77.597], place: "r", side: "south" },
    { name: "Kanakapura Road", also: true, at: [12.888, 77.5655], place: "b", side: "south" },
    { name: "Vijayanagar", also: true, at: [12.971, 77.5374], place: "b", side: "west" },
  ],
  ringRoad: {
    name: "Outer Ring Road",
    points: [
      [13.0447, 77.5912], [13.042, 77.618], [13.036, 77.633], [13.026, 77.648], [13.014, 77.661], [13.0005, 77.6755],
      [12.989, 77.692], [12.972, 77.697], [12.956, 77.701], [12.9388, 77.6968], [12.933, 77.688], [12.927, 77.68],
      [12.922, 77.666], [12.9225, 77.647], [12.919, 77.634], [12.9166, 77.6214], [12.916, 77.61], [12.9167, 77.5997],
      [12.915, 77.586], [12.916, 77.57], [12.92, 77.56], [12.925, 77.5509], [12.93, 77.5378], [12.9413, 77.5212],
      [12.958, 77.515], [12.9844, 77.5175], [13.005, 77.525], [13.0269, 77.5441], [13.035, 77.56], [13.04, 77.575],
    ],
  },
  roads: [
    { name: "Bellary Road", points: [[13.0145, 77.5822], [13.0447, 77.5912], [13.07, 77.599], [13.1, 77.604], [13.15, 77.617]] },
    { name: "Hosur Road", points: [[12.9166, 77.6214], [12.905, 77.626], [12.8896, 77.6395], [12.87, 77.648], [12.846, 77.662], [12.79, 77.692]] },
    { name: "Old Madras Road", points: [[12.98, 77.625], [12.989, 77.645], [13.0005, 77.6755], [13.01, 77.7], [13.025, 77.75], [13.045, 77.81]] },
    { name: "Whitefield Road", points: [[12.956, 77.701], [12.967, 77.717], [12.986, 77.737], [12.9964, 77.7614], [13.0, 77.79]] },
    { name: "Sarjapur Road", points: [[12.926, 77.629], [12.9243, 77.6449], [12.922, 77.666], [12.9132, 77.6722], [12.91, 77.687], [12.906, 77.705], [12.8777, 77.7535], [12.86, 77.8]] },
    { name: "Bannerghatta Road", points: [[12.938, 77.6], [12.9167, 77.5997], [12.888, 77.598], [12.8773, 77.6028], [12.855, 77.595], [12.79, 77.585]] },
    { name: "Kanakapura Road", points: [[12.937, 77.58], [12.9187, 77.5737], [12.8983, 77.572], [12.8793, 77.5698], [12.86, 77.553], [12.79, 77.53]] },
    { name: "Mysore Road", points: [[12.964, 77.577], [12.955, 77.55], [12.9413, 77.5212], [12.915, 77.47]] },
    { name: "Tumkur Road", points: [[13.023, 77.55], [13.0269, 77.5441], [13.033, 77.52], [13.05, 77.47]] },
  ],
  lakes: [
    { name: "Bellandur Lake", at: [12.9371, 77.672], size: [3.2, 1], turn: -24, label: "r" },
    { name: "Varthur Lake", at: [12.9484, 77.7393], size: [2, 0.7], turn: -20 },
    { name: "Ulsoor Lake", at: [12.9824, 77.6192], size: [0.9, 0.7], turn: 10 },
    { name: "Hebbal Lake", at: [13.0472, 77.5867], size: [1, 0.7], turn: 0 },
    { name: "Agara Lake", at: [12.9202, 77.6418], size: [0.8, 0.5], turn: 15 },
    { name: "Madiwala Lake", at: [12.9082, 77.6177], size: [1, 0.7], turn: -10 },
    { name: "Sankey Tank", at: [13.01, 77.5738], size: [0.6, 0.35], turn: -15 },
  ],
  parks: [
    { name: "Cubbon Park", points: [[12.979, 77.5905], [12.98, 77.595], [12.9775, 77.5985], [12.9735, 77.599], [12.9705, 77.596], [12.9715, 77.5905], [12.9755, 77.588]] },
    { name: "Lalbagh", points: [[12.956, 77.583], [12.9545, 77.588], [12.95, 77.5895], [12.9455, 77.587], [12.945, 77.5815], [12.949, 77.579], [12.9535, 77.5795]] },
  ],
  landmark: { name: "Vidhana Soudha", at: [12.9797, 77.5907], place: "t" },
  notes: [
    { text: "To the airport", at: [13.126, 77.6225], anchor: "start", minor: true },
  ],
  other: { corner: "tl" },
};

// ── Mumbai ──
const MUMBAI = {
  id: "mumbai",
  name: "Mumbai",
  mapName: "Mumbai",
  local: { lang: "mr", text: "मुंबई" },
  code: "MUM",
  center: [19.07, 72.905],
  scale: 15.6,
  whatsapp: `https://wa.me/${CONTACT.phones[1].tel.replace(/\D/g, "")}`,
  home: [18.922, 72.8346],
  areas: [
    { name: "Andheri", at: [19.1197, 72.8464], place: "l" },
    { name: "Bandra", at: [19.0596, 72.8295], place: "l" },
    { name: "Powai", at: [19.1187, 72.9073], place: "r" },
    { name: "Dadar", at: [19.0192, 72.8428], place: "r" },
    { name: "Borivali", at: [19.2291, 72.8574], place: "l" },
    { name: "Kandivali", at: [19.2041, 72.8517], place: "l" },
    { name: "Malad", at: [19.1867, 72.8486], place: "l" },
    { name: "Goregaon", at: [19.1649, 72.8495], place: "l" },
    { name: "Thane", at: [19.1943, 72.9702], place: "r" },
    { name: "Navi Mumbai", at: [19.03, 73.025], place: "b" },
    { name: "Chembur", at: [19.058, 72.899], place: "r" },
    { name: "Vashi", at: [19.072, 72.9985], place: "r" },
    { name: "Ghatkopar", at: [19.0857, 72.9084], place: "r" },
    { name: "Mulund", at: [19.1721, 72.9567], place: "r" },
    { name: "Colaba", at: [18.9151, 72.826], place: "l" },
  ],
  // The public-domain 1:10m coastline, cut to the edges of this map. From Sewri round Colaba to Bandra
  // the coast is redrawn by hand through known points, as 1:10m is too rough there.
  coast: [
    [[19.29,73.12],[18.86,73.12],[18.86,72.9784],[18.8633,72.9797],[18.8715,72.9817],[18.875,72.9778],[18.8743,72.9722],[18.8721,72.967],[18.869,72.9631],[18.8651,72.9617],[18.86,72.95],[18.86,72.942],[18.8705,72.9163],[18.8945,72.8968],[18.9235,72.9126],[18.9114,72.9281],[18.9208,72.9346],[18.9474,72.9368],[18.9515,72.9492],[18.948,72.9634],[18.9484,72.9772],[18.9644,72.9883],[18.9644,72.9536],[18.9713,72.9536],[18.9726,72.9683],[18.9825,72.992],[18.9958,73.0422],[18.9952,73.0466],[19.0153,73.0568],[19.0175,73.0398],[19.0094,73.0119],[18.9986,72.9883],[19.0104,72.9836],[19.0369,72.9878],[19.0464,72.981],[19.0672,72.9919],[19.0743,72.9857],[19.0786,72.9738],[19.091,72.9673],[19.1631,72.9748],[19.1631,72.9673],[19.1279,72.95],[19.1151,72.9356],[19.0803,72.9339],[19.0668,72.9269],[19.0551,72.9434],[19.0341,72.9343],[18.9918,72.8914],[19.0014,72.8914],[19.0259,72.8853],[19.0114,72.8693],[18.999,72.859],[18.977,72.853],[18.962,72.847],[18.945,72.844],[18.933,72.8415],[18.9225,72.836],[18.912,72.8285],[18.9,72.818],[18.8935,72.8105],[18.903,72.8105],[18.912,72.815],[18.917,72.818],[18.9255,72.8212],[18.942,72.8235],[18.9545,72.8148],[18.9505,72.8045],[18.945,72.7955],[18.9535,72.796],[18.962,72.801],[18.97,72.804],[18.981,72.8085],[18.995,72.813],[19.008,72.815],[19.0245,72.817],[19.029,72.826],[19.03,72.8355],[19.039,72.8395],[19.045,72.837],[19.047,72.827],[19.043,72.819],[19.048,72.8195],[19.065,72.8215],[19.075,72.825],[19.0971,72.822],[19.1085,72.8231],[19.1192,72.8211],[19.1374,72.8118],[19.1463,72.8096],[19.1537,72.8122],[19.1638,72.8224],[19.1693,72.8231],[19.1754,72.818],[19.1755,72.8112],[19.1718,72.8052],[19.1569,72.7996],[19.1505,72.7922],[19.1504,72.7849],[19.1597,72.7816],[19.1686,72.7834],[19.2116,72.8025],[19.2406,72.8198],[19.2524,72.8301],[19.2536,72.8151],[19.2379,72.8021],[19.2174,72.7894],[19.2047,72.7754],[19.2651,72.7722],[19.29,72.7747],[19.29,72.9059],[19.2866,72.9303],[19.2899,72.9465],[19.29,72.9469],[19.29,72.9766],[19.2791,72.9883],[19.2243,73.0105],[19.2055,73.0266],[19.2177,73.0497],[19.2277,73.03],[19.2441,73.028],[19.2593,73.0291],[19.2661,73.0193],[19.2724,73.0125],[19.2866,73.0018],[19.29,72.9984]],
  ],
  rails: [
    {
      name: "Western line",
      points: [[18.9353, 72.827], [18.9465, 72.8237], [18.9633, 72.8162], [18.9696, 72.8195], [18.9824, 72.8237], [18.9955, 72.8304], [19.0077, 72.8358], [19.0192, 72.8428], [19.041, 72.84], [19.055, 72.8402], [19.0815, 72.841], [19.0996, 72.8437], [19.1197, 72.8464], [19.1363, 72.849], [19.1649, 72.8495], [19.1867, 72.8486], [19.2041, 72.8517], [19.2291, 72.8574], [19.2502, 72.8597], [19.3, 72.858]],
    },
    {
      name: "Central line",
      points: [[18.9398, 72.8355], [18.9766, 72.8327], [19.0, 72.838], [19.0186, 72.8446], [19.0276, 72.8551], [19.047, 72.863], [19.0656, 72.8792], [19.079, 72.897], [19.0857, 72.9084], [19.111, 72.928], [19.129, 72.935], [19.144, 72.938], [19.155, 72.946], [19.1721, 72.9567], [19.1846, 72.971], [19.196, 72.993], [19.2, 73.03], [19.22, 73.1]],
    },
    {
      name: "Harbour line",
      points: [[19.0656, 72.8792], [19.0623, 72.8973], [19.0555, 72.9155], [19.048, 72.932], [19.056, 72.97], [19.0632, 72.9988], [19.0628, 73.011], [19.051, 73.018], [19.0336, 73.0182], [19.0215, 73.0185], [19.019, 73.0391], [19.012, 73.08], [19.0, 73.12]],
    },
  ],
  bridges: [{ name: "Atal Setu", points: [[18.9988, 72.8544], [18.9766, 72.931], [18.952, 73.018]] }],
  lakes: [
    { name: "Powai Lake", at: [19.1277, 72.9062], size: [1.9, 1.1], turn: -30 },
    { name: "Vihar Lake", at: [19.1547, 72.9131], size: [2.3, 1.1], turn: 30 },
    { name: "Tulsi Lake", at: [19.1911, 72.9178], size: [1.4, 0.8], turn: -10 },
  ],
  parks: [
    {
      name: "Sanjay Gandhi National Park",
      points: [[19.29, 72.875], [19.27, 72.905], [19.245, 72.935], [19.215, 72.945], [19.19, 72.948], [19.163, 72.935], [19.142, 72.922], [19.132, 72.898], [19.15, 72.878], [19.185, 72.872], [19.215, 72.868], [19.25, 72.866], [19.28, 72.862]],
    },
  ],
  landmark: { name: "Gateway of India", at: [18.922, 72.8346], place: "r" },
  notes: [
    { text: "Arabian Sea", at: [19.08, 72.765], sea: true },
    { text: "Thane Creek", at: [19.125, 72.962], turn: -78, sea: true, minor: true },
    { text: "Atal Setu", at: [18.983, 72.935], turn: 17, minor: true },
    { text: "Sanjay Gandhi National Park", at: [19.185, 72.897], turn: -78, park: true, minor: true },
  ],
  other: { corner: "br" },
  // The scale sits in the sea, clear of Colaba
  scaleAt: "sea",
};

// ── Everything in map units (the SVG viewBox) ──
function build(city, other) {
  const [lat0, lng0] = city.center;
  const kx = Math.cos(lat0 * RAD) * 111.32 * city.scale;
  const ky = 110.57 * city.scale;
  const xy = ([lat, lng]) => [VIEW.width / 2 + (lng - lng0) * kx, VIEW.height / 2 - (lat - lat0) * ky];
  const percent = ([x, y]) => ({ left: `${n1((x / VIEW.width) * 100)}%`, top: `${n1((y / VIEW.height) * 100)}%` });
  const toLatLng = ([x, y]) => [lat0 - (y - VIEW.height / 2) / ky, lng0 + (x - VIEW.width / 2) / kx];
  const corners = [toLatLng([0, 0]), toLatLng([VIEW.width, VIEW.height])];
  const areas = city.areas.map((area) => ({ ...area, id: `${city.id}-${area.name.toLowerCase().replace(/\W+/g, "-")}`, xy: xy(area.at), pos: percent(xy(area.at)) }));
  return {
    ...city,
    areas,
    xy,
    percent,
    // True when a place is inside the drawn map
    shows: ([lat, lng]) => lat <= corners[0][0] && lat >= corners[1][0] && lng >= corners[0][1] && lng <= corners[1][1],
    ringPx: RING_KM * city.scale,
    kmPx: city.scale,
    draw: {
      coast: city.coast?.map((ring) => smooth(ring.map(xy), true)).join(""),
      ringRoad: city.ringRoad && smooth(city.ringRoad.points.map(xy), true),
      roads: (city.roads || []).map((road) => ({ name: road.name, d: smooth(road.points.map(xy)) })),
      rails: (city.rails || []).map((rail) => ({ name: rail.name, d: smooth(rail.points.map(xy)) })),
      bridges: (city.bridges || []).map((bridge) => ({ name: bridge.name, d: smooth(bridge.points.map(xy)) })),
      lakes: city.lakes.map((lake, index) => ({ ...lake, xy: xy(lake.at), d: blob(xy(lake.at), lake.size.map((km) => km * city.scale), lake.turn, index + 1) })),
      parks: city.parks.map((park) => ({ name: park.name, d: smooth(park.points.map(xy), true) })),
      landmark: { ...city.landmark, xy: xy(city.landmark.at) },
      notes: city.notes.map((note) => ({ ...note, xy: xy(note.at) })),
    },
    other: {
      ...city.other,
      id: other.id,
      name: other.name,
      km: kmBetween(city.home, other.home),
      // Screen angle of the arrow: 0 points up (north)
      turn: bearing(city.home, other.home),
    },
  };
}

export const MAP_CITIES = [build(BANGALORE, MUMBAI), build(MUMBAI, BANGALORE)];

// The areas on the map within RING_KM of a place, nearest first (skip: the chosen area)
export function areasNear(city, at, skip) {
  return city.areas
    .filter((area) => area.id !== skip)
    .map((area) => ({ area, km: kmBetween(at, area.at) }))
    .filter((item) => item.km <= RING_KM)
    .sort((a, b) => a.km - b.km);
}

// The nearest area in each city to a place, nearest city first
export function nearestAreas(at) {
  return MAP_CITIES.map((city) => {
    const [first] = city.areas.map((area) => ({ area, km: kmBetween(at, area.at) })).sort((a, b) => a.km - b.km);
    return { city, ...first, cityKm: kmBetween(at, city.home) };
  }).sort((a, b) => a.km - b.km);
}

export function whatsappAbout(city, place) {
  const text = `Hello Saraswati Tutorials, I'm looking for a home tutor in ${place}, ${city.name}.`;
  return `${city.whatsapp}?text=${encodeURIComponent(text)}`;
}
