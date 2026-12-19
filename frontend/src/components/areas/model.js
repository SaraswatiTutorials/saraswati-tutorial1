// Where everything stands in the 3D city model on /areas-we-serve: plain numbers, no drawing
// (scene.js draws them). One unit is one kilometre, x goes east and z goes south.
// The areas, roads, lakes and coast come from the About page's map (about/serviceAreas.js).
// Streets and buildings are made up, from a fixed seed, so the model is the same every time;
// only the places themselves are real. Buildings and signs are much larger than life.

const RAD = Math.PI / 180;

// style: what the buildings of an area look like. towers/flats/homes: how the mix is split.
const STYLES = {
  tech: { towers: 0.55, flats: 0.4, homes: 0.05, tall: 1.25, trees: 0.35, size: 1.5 },
  flats: { towers: 0.08, flats: 0.67, homes: 0.25, tall: 1, trees: 0.4, size: 1.4 },
  villas: { towers: 0.03, flats: 0.32, homes: 0.65, tall: 1.1, trees: 0.8, size: 1.5 },
  mixed: { towers: 0.06, flats: 0.4, homes: 0.54, tall: 0.85, trees: 0.6, size: 1.35 },
  leafy: { towers: 0, flats: 0.25, homes: 0.75, tall: 0.75, trees: 1, size: 1.35 },
  campus: { towers: 0.1, flats: 0.6, homes: 0.3, tall: 0.65, trees: 0.8, size: 1.5 },
  coast: { towers: 0.22, flats: 0.68, homes: 0.1, tall: 1.2, trees: 0.35, size: 1.3 },
  old: { towers: 0.02, flats: 0.55, homes: 0.43, tall: 0.8, trees: 0.4, size: 1.2 },
};

const SETTINGS = {
  bangalore: {
    center: [12.97, 77.643],
    size: [27, 33.5],
    core: [12.972, 77.592],
    styles: {
      Whitefield: "tech", Marathahalli: "flats", Bellandur: "flats", "Sarjapur Road": "villas", "HSR Layout": "mixed",
      Koramangala: "mixed", Indiranagar: "mixed", Jayanagar: "leafy", "Electronic City": "campus", Yelahanka: "villas",
      "JP Nagar": "leafy", "BTM Layout": "old", Hebbal: "flats", Malleshwaram: "leafy", "Bannerghatta Road": "flats",
      "Kanakapura Road": "flats", Vijayanagar: "old",
    },
    // Namma Metro, through known points: the Purple and Green lines
    metro: [
      { name: "Purple Line", color: 0x7a2f9e, points: [[12.9957, 77.7577], [12.984, 77.747], [12.9775, 77.7158], [12.9965, 77.6915], [13.0005, 77.6755], [12.9907, 77.6524], [12.9783, 77.6387], [12.973, 77.617], [12.9755, 77.6066], [12.9809, 77.5975], [12.9757, 77.5728], [12.9741, 77.5455], [12.9709, 77.5374], [12.9467, 77.53], [12.908, 77.4765]] },
      { name: "Green Line", color: 0x1f9a55, points: [[13.048, 77.5001], [13.033, 77.5333], [13.0232, 77.5497], [13.0005, 77.5497], [12.9965, 77.5633], [12.9905, 77.5707], [12.9757, 77.5728], [12.9607, 77.5746], [12.9465, 77.58], [12.9295, 77.5802], [12.9152, 77.5736], [12.896, 77.5701], [12.8617, 77.53]] },
    ],
    landmarks: [
      { kind: "soudha", at: [12.9797, 77.5907], clear: 1.1 },
      { kind: "pyramid", at: [12.8535, 77.6705], clear: 0.62 },
      { kind: "gopuram", at: [13.0045, 77.5703], clear: 0.5 },
    ],
    plane: "Yelahanka",
    // Autorickshaws in green and yellow, blue buses
    traffic: [[0x1d8a4c, 0xf7c51e], [0x1d8a4c, 0xf7c51e], [0x2763b8, 0xe9eef5], [0xe9e4da, 0xc94b3d]],
  },
  mumbai: {
    center: [19.0745, 72.915],
    size: [31, 42],
    core: [18.99, 72.835],
    styles: {
      Andheri: "coast", Bandra: "coast", Powai: "tech", Dadar: "old", Borivali: "flats", Kandivali: "flats", Malad: "flats",
      Goregaon: "coast", Thane: "flats", "Navi Mumbai": "campus", Chembur: "mixed", Vashi: "flats", Ghatkopar: "flats",
      Mulund: "flats", Colaba: "old",
    },
    seaLink: [[19.0385, 72.8178], [19.031, 72.8125], [19.018, 72.8115], [19.0085, 72.8155]],
    landmarks: [{ kind: "gateway", at: [18.922, 72.8346], clear: 0.45 }],
    // Black and yellow taxis, red buses
    traffic: [[0x1c1c1e, 0xf7c51e], [0x1c1c1e, 0xf7c51e], [0xc62f2a, 0xf1ece2]],
    roads: [
      [[18.925, 72.83], [18.96, 72.822], [19.0, 72.83], [19.041, 72.848], [19.08, 72.8535], [19.12, 72.857], [19.17, 72.8585], [19.23, 72.8635], [19.285, 72.876]],
      [[18.955, 72.845], [19.02, 72.858], [19.06, 72.885], [19.1, 72.918], [19.15, 72.945], [19.19, 72.965], [19.24, 72.99]],
      [[19.05, 72.905], [19.063, 72.96], [19.067, 73.0], [19.04, 73.03], [19.02, 73.06], [19.0, 73.1]],
      [[19.1197, 72.853], [19.1187, 72.885], [19.122, 72.91], [19.13, 72.93]],
    ],
  },
};

// Painted walls, as on a street in either city
const WALLS = {
  homes: [0xfbe3b0, 0xf6c9a8, 0xf7d6d9, 0xcfe6d2, 0xcadff0, 0xfff4de, 0xf3b9a0, 0xe6dcf2],
  flats: [0xfdf6e8, 0xf4e3cc, 0xe9eef2, 0xf7d9c4, 0xe3e9dc, 0xf1cfc0],
  towers: [0x9fc6dd, 0x8fb7d6, 0xb3d3de, 0x86abc9],
};
const LEAVES = [0x4e9a51, 0x64ac55, 0x3f8a56, 0x7cb859, 0x58a35f];
// Bangalore's streets turn pink and purple when the tabebuias and jacarandas flower
const BLOSSOM = [0xf095bb, 0xf4aecb, 0xa47ad0];

function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A smooth line through the points, as a dense list of points
function curve(points, closed = false, steps = 14) {
  const count = points.length;
  const at = (i) => (closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? count : count - 1); i += 1) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  if (!closed) out.push(points[count - 1]);
  return out;
}

function inside([x, z], shape) {
  let odd = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i, i += 1) {
    const [xi, zi] = shape[i];
    const [xj, zj] = shape[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) odd = !odd;
  }
  return odd;
}

// Cuts a shape to the edges of the model
function clipShape(shape, halfX, halfZ) {
  const edges = [
    [(p) => p[0] >= -halfX, (a, b) => (-halfX - a[0]) / (b[0] - a[0])],
    [(p) => p[0] <= halfX, (a, b) => (halfX - a[0]) / (b[0] - a[0])],
    [(p) => p[1] >= -halfZ, (a, b) => (-halfZ - a[1]) / (b[1] - a[1])],
    [(p) => p[1] <= halfZ, (a, b) => (halfZ - a[1]) / (b[1] - a[1])],
  ];
  return edges.reduce((points, [keeps, cut]) => points.flatMap((p, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const cross = () => { const t = cut(before, p); return [before[0] + (p[0] - before[0]) * t, before[1] + (p[1] - before[1]) * t]; };
    if (keeps(p)) return keeps(before) ? [p] : [cross(), p];
    return keeps(before) ? [cross()] : [];
  }), shape);
}

// The longest part of a line that lies inside the model
function clipLine(points, halfX, halfZ) {
  const runs = [[]];
  for (const p of points) {
    if (Math.abs(p[0]) <= halfX && Math.abs(p[1]) <= halfZ) runs[runs.length - 1].push(p);
    else if (runs[runs.length - 1].length) runs.push([]);
  }
  return runs.reduce((best, run) => (run.length > best.length ? run : best));
}

// Points in squares, to find neighbours quickly
function grid(cell) {
  const cells = new Map();
  const key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  return {
    add: (x, z, item) => { const k = key(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, item]); },
    near: (x, z, hit) => {
      for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) {
        for (const item of cells.get(key(x + i * cell, z + j * cell)) || []) if (hit(Math.hypot(item[0] - x, item[1] - z), item[2])) return true;
      }
      return false;
    },
  };
}

export function buildModel(city) {
  const settings = SETTINGS[city.id];
  const random = seeded(city.id.length * 7919);
  const between = (a, b) => a + random() * (b - a);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const [lat0, lng0] = settings.center;
  const xz = ([lat, lng]) => [(lng - lng0) * Math.cos(lat0 * RAD) * 111.32, (lat0 - lat) * 110.57];
  const toLatLng = ([x, z]) => [lat0 - z / 110.57, lng0 + x / (Math.cos(lat0 * RAD) * 111.32)];
  const [halfX, halfZ] = settings.size.map((side) => side / 2);
  const core = xz(settings.core);

  // ── The ground ──
  const land = city.coast?.map((ring) => clipShape(curve(ring.map(xz), true, 4), halfX, halfZ));
  const lakes = city.lakes.map((lake, n) => {
    const [cx, cz] = xz(lake.at);
    const t = lake.turn * RAD;
    const points = Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * Math.PI * 2;
      const wobble = 1 + 0.13 * Math.sin((n + 1) * 12.99 + i * 78.23);
      const [x, z] = [(Math.cos(angle) * lake.size[0] * wobble) / 2, (Math.sin(angle) * lake.size[1] * wobble) / 2];
      return [cx + x * Math.cos(t) - z * Math.sin(t), cz + x * Math.sin(t) + z * Math.cos(t)];
    });
    return curve(points, true, 5);
  });
  const parks = city.parks.map((park) => clipShape(curve(park.points.map(xz), true, 5), halfX, halfZ));
  const road = (points, kind, closed = false) => ({ kind, closed, points: clipLine(curve(points.map(xz), closed), halfX - 0.1, halfZ - 0.1) });
  const roads = [
    ...(city.ringRoad ? [road(city.ringRoad.points, "ring", true)] : []),
    ...(city.roads || []).map((item) => road(item.points, "road")),
    ...(settings.roads || []).map((points) => road(points, "road")),
  ];
  const rails = [
    ...(settings.metro || []).map((line) => ({ ...road(line.points, "metro"), color: line.color, up: 0.42 })),
    ...(city.rails || []).map((line) => ({ ...road(line.points, "rail"), color: 0xb4483c, up: 0.12 })),
  ];
  const bridges = (city.bridges || []).map((item) => road(item.points, "bridge"));
  const seaLink = settings.seaLink && road(settings.seaLink, "bridge");
  const landmarks = settings.landmarks.map((item) => ({ ...item, at: xz(item.at) }));

  const lanes = grid(0.5);
  for (const line of [...roads, ...rails, ...(seaLink ? [seaLink] : []), ...bridges]) for (const [x, z] of line.points) lanes.add(x, z, line.kind === "ring" ? 0.2 : 0.14);
  const onLand = (p) => !land || land.some((ring) => inside(p, ring));
  // Only places close to the water need the slow checks
  const shore = grid(0.5);
  for (const ring of land || []) for (const [x, z] of ring) shore.add(x, z);
  const ponds = lakes.map((lake, n) => ({ lake, at: xz(city.lakes[n].at), reach: Math.max(...city.lakes[n].size) * 0.62 + 0.3 }));
  const built = grid(0.5);
  const free = (x, z, r) => {
    const p = [x, z];
    if (Math.abs(x) > halfX - r - 0.12 || Math.abs(z) > halfZ - r - 0.12) return false;
    if (lanes.near(x, z, (away, wide) => away < wide + r)) return false;
    if (built.near(x, z, (away, wide) => away < wide + r)) return false;
    if (landmarks.some((item) => Math.hypot(item.at[0] - x, item.at[1] - z) < item.clear + r)) return false;
    if (ponds.some(({ lake, at, reach }) => Math.hypot(at[0] - x, at[1] - z) < reach && (inside(p, lake) || lake.some((q) => Math.hypot(q[0] - x, q[1] - z) < r + 0.05)))) return false;
    if (!land) return true;
    return !shore.near(x, z, (away) => away < r + 0.06) && onLand(p);
  };

  // ── The buildings ──
  const homes = [];
  const flats = [];
  const towers = [];
  const roofs = [];
  const tanks = [];
  const crowns = [];
  const trunks = [];
  const raise = (x, z) => Math.hypot(x - core[0], z - core[1]) / 15;
  const build = (kind, x, z, turn, tall, area) => {
    const wide = { homes: between(0.21, 0.29), flats: between(0.25, 0.34), towers: between(0.3, 0.4) }[kind];
    const deep = wide * between(0.8, 1.15);
    const r = Math.max(wide, deep) * 0.5;
    if (!free(x, z, r)) return false;
    const high = { homes: between(0.15, 0.35), flats: between(0.45, 1.05) * tall, towers: between(1.2, 2.3) * tall }[kind];
    const item = { x, z, y: 0, size: [wide, high, deep], turn, color: pick(WALLS[kind]), area, wait: raise(x, z) };
    ({ homes, flats, towers })[kind].push(item);
    built.add(x, z, r);
    if (kind === "homes" && random() < 0.38) roofs.push({ ...item, y: high, size: [wide * 1.14, wide * 0.55, deep * 1.14], color: pick([0xc4573b, 0xb34a35, 0xd06a48]) });
    else if (kind !== "towers") {
      // The black water tank on every other roof
      tanks.push({ ...item, x: x + wide * 0.2 * Math.cos(turn), z: z - wide * 0.2 * Math.sin(turn), y: high, size: [0.065, 0.08, 0.065], color: pick([0x2b2d33, 0x2b2d33, 0xf2f2ee]) });
    }
    return true;
  };
  const plant = (x, z, big, area) => {
    if (!free(x, z, 0.05)) return;
    const size = between(0.14, 0.25) * big;
    const color = random() < (city.id === "bangalore" ? 0.24 : 0.04) ? pick(BLOSSOM) : pick(LEAVES);
    const item = { x, z, turn: random() * 3, area, wait: raise(x, z) + 0.15 };
    trunks.push({ ...item, y: 0, size: [0.03, size * 0.9, 0.03], color: 0x7a5a3c });
    crowns.push({ ...item, y: size * 1.15, size: [size, size * between(0.85, 1.15), size], color });
    built.add(x, z, 0.06);
  };

  const areas = city.areas.map((area) => {
    const style = STYLES[settings.styles[area.name]] || STYLES.mixed;
    const spot = xz(area.at);
    const reach = (area.also ? style.size : style.size * 1.3) + 0.15;
    // The paved ground under the streets: an uneven round patch
    const pad = clipShape(curve(Array.from({ length: 9 }, (_, i) => {
      const angle = (i / 9) * Math.PI * 2;
      const far = reach * between(0.88, 1.1);
      return [spot[0] + Math.cos(angle) * far, spot[1] + Math.sin(angle) * far];
    }), true, 5), halfX, halfZ).map((p) => {
      // Pulled back to the shore where it would reach into the sea
      for (let t = 1; t > 0.2; t -= 0.08) {
        const q = [spot[0] + (p[0] - spot[0]) * t, spot[1] + (p[1] - spot[1]) * t];
        if (onLand(q)) return q;
      }
      return spot;
    });
    return { ...area, style, spot, pad };
  });
  // Areas first: a small grid of streets around each sign
  for (const area of areas) {
    const { style, spot: [cx, cz] } = area;
    const turn = between(-0.6, 0.6);
    const radius = area.also ? style.size : style.size * 1.3;
    const steps = Math.ceil(radius / 0.35);
    built.add(cx, cz, 0.16);
    for (let i = -steps; i <= steps; i += 1) for (let j = -steps; j <= steps; j += 1) {
      const [u, v] = [i * 0.35 + between(-0.015, 0.015), j * 0.35 + between(-0.015, 0.015)];
      const away = Math.hypot(u, v) / radius;
      if (away > 1 || random() < away ** 4 * 0.5) continue;
      const x = cx + u * Math.cos(turn) + v * Math.sin(turn);
      const z = cz - u * Math.sin(turn) + v * Math.cos(turn);
      if ((i + 100) % 4 === 0 || (j + 100) % 5 === 0) {
        if (random() < style.trees * 0.55) plant(x, z, 0.8, area.id);
        continue;
      }
      const dice = random();
      const kind = away < 0.62 && dice < style.towers ? "towers" : dice < style.towers + style.flats ? "flats" : "homes";
      if (!build(kind, x, z, turn, style.tall * (1.15 - away * 0.4), area.id) && random() < 0.4) plant(x, z, 0.8, area.id);
    }
  }
  // Trees in the parks and round the lakes
  for (const park of parks) {
    const xs = park.map((p) => p[0]);
    const zs = park.map((p) => p[1]);
    const gap = city.id === "mumbai" ? 0.46 : 0.3;
    for (let x = Math.min(...xs); x < Math.max(...xs); x += gap) for (let z = Math.min(...zs); z < Math.max(...zs); z += gap) {
      const p = [x + between(-0.1, 0.1), z + between(-0.1, 0.1)];
      if (inside(p, park) && random() < 0.86) plant(p[0], p[1], city.id === "mumbai" ? 1.5 : 1.1);
    }
  }
  for (const lake of lakes) for (let i = 0; i < lake.length; i += 3) {
    const c = lake.reduce((sum, p) => [sum[0] + p[0] / lake.length, sum[1] + p[1] / lake.length], [0, 0]);
    const away = Math.hypot(lake[i][0] - c[0], lake[i][1] - c[1]) || 1;
    plant(lake[i][0] + ((lake[i][0] - c[0]) / away) * 0.14, lake[i][1] + ((lake[i][1] - c[1]) / away) * 0.14, 0.8);
  }
  // The rest of the city: dense in the middle, thin at the edges
  for (let x = -halfX; x < halfX; x += 0.46) for (let z = -halfZ; z < halfZ; z += 0.46) {
    const p = [x + between(-0.1, 0.1), z + between(-0.1, 0.1)];
    if (parks.some((park) => inside(p, park))) continue;
    const away = Math.hypot(p[0] - core[0], (p[1] - core[1]) * (land ? 0.45 : 1));
    const street = lanes.near(p[0], p[1], (d) => d < 0.5);
    const chance = 0.66 * Math.exp(-((away / 7) ** 2)) + (street ? 0.28 : 0) + (land ? 0.1 : 0.03);
    if (random() < chance) build(random() < (away < 2.5 ? 0.06 : 0.01) ? "towers" : random() < 0.3 ? "flats" : "homes", p[0], p[1], between(-0.5, 0.5), 0.7);
    else if (random() < 0.2) plant(p[0], p[1], 1);
  }

  return {
    id: city.id, name: city.mapName, local: city.local, halfX, halfZ, core, land, lakes, parks, roads, rails, bridges, seaLink, landmarks, areas,
    plane: settings.plane && areas.find((area) => area.name === settings.plane), traffic: settings.traffic,
    homes, flats, towers, roofs, tanks, crowns, trunks, xz, toLatLng,
    // True when a place is on the model
    shows: (at) => { const [x, z] = xz(at); return Math.abs(x) < halfX && Math.abs(z) < halfZ; },
  };
}
