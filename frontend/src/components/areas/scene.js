// Draws the 3D city model of /areas-we-serve (what stands where: model.js). CityModel.jsx
// loads this file only in the browser, after the page is shown. The signs with the area names
// are HTML buttons on top of the canvas; this file moves them with the model.
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, QuadraticBezierCurve3, Quaternion,
  Raycaster, RingGeometry, Scene, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { buildModel } from "./model";

const UP = new Vector3(0, 1, 0);
const SIGN_HEIGHT = 2.3;
const LIFTS = [0, 20, 40, 60, 80, 100, 120];
const VIEW = { turn: 0.42, tilt: 0.97 };
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const soft = (t) => 1 - (1 - t) ** 3;
// Grows a little past its size, then settles
const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

// ── Textures, drawn once ──
function canvasOf(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  return canvas;
}
function texture(canvas) {
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
// Rows of windows: by day dark glass on a painted wall, in the evening most of them lit
function windows(columns, rows, { glass, share = 0.62, gap = 0.3, seed }) {
  const [w, h] = [columns * 24, rows * 24];
  let n = seed;
  const next = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const lit = Array.from({ length: columns * rows }, () => next() < share);
  const paint = (wall, colour) => canvasOf(w, h, (c) => {
    c.fillStyle = wall;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < columns * rows; i += 1) {
      c.fillStyle = colour(i);
      c.fillRect((i % columns) * 24 + 12 * gap, Math.floor(i / columns) * 24 + 12 * gap + 1, 24 - 24 * gap, 24 - 24 * gap);
    }
  });
  return {
    map: texture(paint("#ffffff", () => glass)),
    emissiveMap: texture(paint("#000000", (i) => (lit[i] ? ["#ffd27a", "#ffbf5c", "#ffe2a6"][i % 3] : "#0c0a18"))),
  };
}

// A box standing on the ground, with a plain roof instead of windows on top
function block() {
  const geometry = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const { uv } = geometry.attributes;
  for (let i = 8; i < 16; i += 1) uv.setXY(i, 0.004, 0.996);
  return geometry;
}

// A flat strip along a line
function strip(points, width, y, closed = false) {
  const spots = [];
  const faces = [];
  const count = points.length;
  points.forEach(([x, z], i) => {
    const a = points[closed ? (i + count - 1) % count : Math.max(0, i - 1)];
    const b = points[closed ? (i + 1) % count : Math.min(count - 1, i + 1)];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, nz] = [(-(b[1] - a[1]) / long) * (width / 2), ((b[0] - a[0]) / long) * (width / 2)];
    spots.push(x + nx, y, z + nz, x - nx, y, z - nz);
  });
  for (let i = 0; i < (closed ? count : count - 1); i += 1) {
    const [a, b] = [i * 2, ((i + 1) % count) * 2];
    faces.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(spots, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
const flat = (points, y) => new ShapeGeometry(new Shape(points.map(([x, z]) => new Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0);

// A line that vehicles and trains can follow
function track({ points, closed }) {
  const list = closed ? [...points, points[0]] : points;
  const marks = [0];
  for (let i = 1; i < list.length; i += 1) marks.push(marks[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
  const total = marks[marks.length - 1];
  return {
    total,
    closed,
    at(distance) {
      const d = closed ? ((distance % total) + total) % total : clamp(distance, 0, total - 0.001);
      let [low, high] = [0, marks.length - 1];
      while (high - low > 1) { const mid = (low + high) >> 1; if (marks[mid] <= d) low = mid; else high = mid; }
      const t = (d - marks[low]) / (marks[high] - marks[low] || 1);
      const [a, b] = [list[low], list[high]];
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, turn: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    },
  };
}

// Many copies of one shape. Each can grow out of the ground on its own.
const matrix = new Matrix4();
const place = new Vector3();
const spin = new Quaternion();
const size = new Vector3();
class Crowd {
  constructor(geometry, material, items, shadow = true) {
    this.items = items;
    this.mesh = new InstancedMesh(geometry, material, Math.max(1, items.length));
    this.mesh.count = items.length;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = shadow;
    const color = new Color();
    items.forEach((item, i) => { this.mesh.setColorAt(i, color.set(item.color)); this.set(i, 1); });
  }

  set(i, grown, lift = 1) {
    const item = this.items[i];
    const g = Math.max(0.0001, grown * lift);
    place.set(item.x, item.y * g, item.z);
    spin.setFromAxisAngle(UP, item.turn);
    size.set(item.size[0] * Math.min(1, grown * 1.5), item.size[1] * g, item.size[2] * Math.min(1, grown * 1.5));
    this.mesh.setMatrixAt(i, matrix.compose(place, spin, size));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export function createScene({ canvas, city, onPick, onTouch, labelOf, keepClear, evening = false, calm = false, offset = () => [0, 0] }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 1, 260);
  const sky = new HemisphereLight(0xffffff, 0xc4d8a6, 1.5);
  const fill = new AmbientLight(0xffffff, 0.35);
  const sun = new DirectionalLight(0xfff0d2, 2.6);
  sun.castShadow = true;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sky, fill, sun, sun.target);

  let model = null;
  let world = null;
  let crowds = [];
  let moving = [];
  let lamps = [];
  let picked = null;
  let mark = null;
  let effects = [];
  let width = 1;
  let height = 1;
  let night = evening ? 1 : 0;
  let nightGoal = night;
  let grow = null;
  let frame = 0;
  let running = false;
  let last = 0;
  let clock = 0;
  let idle = 0;
  let quiet = 0;
  const view = { x: 0, z: 0, turn: VIEW.turn, tilt: VIEW.tilt, away: 60 };
  const goal = { ...view };
  let home = 60;

  // Every material and shape made for a city is thrown away with it
  const litWindows = (columns, rows, look) => {
    const material = new MeshLambertMaterial({ ...windows(columns, rows, look), emissive: 0xffffff, emissiveIntensity: 0 });
    lamps.push([material, look.glow || 1.5]);
    return material;
  };
  const paint = (color, extra) => new MeshLambertMaterial({ color, ...extra });
  const add = (geometry, material, { cast = false, catches = true, parent = world } = {}) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = catches;
    parent.add(mesh);
    return mesh;
  };

  // ── The table: the ground, water, roads and the name on the front ──
  function buildGround() {
    const { halfX, halfZ, land, lakes, parks, roads, rails, bridges, seaLink } = model;
    const water = paint(0x58b4d1);
    const grass = paint(0xa9cc8c);
    const table = add(new BoxGeometry(halfX * 2 + 1.5, 1.1, halfZ * 2 + 1.5).translate(0, -1.15, 0), paint(0xfdfbf6), { cast: true });
    table.castShadow = false;
    if (land) {
      add(new BoxGeometry(halfX * 2, 0.5, halfZ * 2).translate(0, -0.45, 0), water);
      for (const ring of land) {
        add(new ExtrudeGeometry(new Shape(ring.map(([x, z]) => new Vector2(x, -z))), { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.2, 0), [grass, paint(0xe9d7a6)], { cast: true });
      }
    } else {
      add(new BoxGeometry(halfX * 2, 0.6, halfZ * 2).translate(0, -0.3, 0), [paint(0x9a7b55), paint(0x9a7b55), grass, grass, paint(0xa8875e), paint(0x9a7b55)]);
    }
    // The city proper is paler than the country round it, and every area we serve has its own patch
    const town = paint(0xcfd8ae);
    const ring = roads.find((road) => road.kind === "ring");
    if (ring) add(flat(ring.points, 0.004), town);
    const patches = { busy: paint(0xd9c3ea), main: paint(0xeadfc2), also: paint(0xdfddc0) };
    model.areas.forEach((area, i) => { if (area.pad.length > 2) add(flat(area.pad, 0.007 + i * 0.0002), patches[area.busy ? "busy" : area.also ? "also" : "main"]); });
    const leafy = paint(0x7fba66);
    for (const park of parks) add(flat(park, 0.012), leafy);
    const bank = paint(0xe6dcb4);
    for (const lake of lakes) {
      add(strip(lake, 0.14, 0.014, true), bank);
      add(flat(lake, 0.02), water);
    }
    const tar = paint(0x6d7180);
    const line = paint(0xf6ecd0);
    for (const road of roads) {
      add(strip(road.points, road.kind === "ring" ? 0.34 : 0.24, 0.026, road.closed), tar);
      if (road.kind === "ring") add(strip(road.points, 0.03, 0.034, true), line);
    }
    // Raised lines: the metro in Bangalore, the local trains in Mumbai
    for (const rail of rails) {
      const deck = paint(0xd9dbe0, { side: DoubleSide });
      add(strip(rail.points, 0.15, rail.up), deck, { cast: true });
      add(strip(rail.points, 0.05, rail.up + 0.012), paint(rail.color, { side: DoubleSide }));
      const pillars = [];
      const path = track(rail);
      if (rail.up > 0.2) for (let d = 0.3; d < path.total; d += 0.75) pillars.push({ ...path.at(d), y: 0, size: [0.05, rail.up, 0.05], color: 0xc9ccd3, wait: 0 });
      const posts = new Crowd(block(), paint(0xffffff), pillars, false);
      world.add(posts.mesh);
      moving.push(train(rail, path));
    }
    for (const bridge of bridges) add(strip(bridge.points, 0.16, 0.16), paint(0xe8eaee, { side: DoubleSide }), { cast: true });
    if (seaLink) buildSeaLink(seaLink);
    nameplate(halfX, halfZ);
  }

  function nameplate(halfX, halfZ) {
    const wide = 1800;
    const sheet = canvasOf(wide, 110, (c) => {
      c.font = "700 74px 'Anek Kannada Variable', 'Mukta', sans-serif";
      c.textBaseline = "middle";
      c.fillStyle = "#3a1d52";
      c.fillText(`${model.name.toUpperCase()}   ${model.local.text}`, 24, 60);
    });
    const plate = new MeshBasicMaterial({ map: texture(sheet), transparent: true });
    add(new PlaneGeometry(halfX * 1.7, (halfX * 1.7 * 110) / wide).translate(-halfX * 0.12, -1.14, halfZ + 0.77), plate, { catches: false });
  }

  function buildSeaLink(line) {
    const path = track(line);
    const white = paint(0xf4f5f7, { side: DoubleSide });
    add(strip(line.points, 0.2, 0.3), white, { cast: true });
    const cable = new MeshBasicMaterial({ color: 0xf4f5f7 });
    for (const share of [0.36, 0.64]) {
      const tower = path.at(path.total * share);
      add(new ConeGeometry(0.11, 1.5, 4).translate(tower.x, 0.6, tower.z), white, { cast: true });
      for (const step of [-0.55, -0.35, 0.35, 0.55]) {
        const end = path.at(path.total * share + step);
        const run = new QuadraticBezierCurve3(new Vector3(tower.x, 1.3, tower.z), new Vector3((tower.x + end.x) / 2, 0.8, (tower.z + end.z) / 2), new Vector3(end.x, 0.3, end.z));
        add(new TubeGeometry(run, 1, 0.012, 3), cable, { catches: false });
      }
    }
  }

  // ── Landmarks, simple enough to know at a glance ──
  const LANDMARKS = {
    soudha(group) {
      const stone = litWindows(22, 3, { glass: "#8d95a5", seed: 71, share: 0.9 });
      const pale = paint(0xf1ede2);
      const body = (w, h, d, x, y, z, material) => add(new BoxGeometry(w, h, d).translate(x, y + h / 2, z), material, { cast: true, parent: group });
      body(2.2, 0.08, 1, 0, 0, 0, pale);
      body(2, 0.46, 0.6, 0, 0.08, 0, stone);
      body(2.08, 0.06, 0.68, 0, 0.54, 0, pale);
      body(0.74, 0.62, 0.78, 0, 0.08, 0.04, stone);
      body(0.82, 0.07, 0.86, 0, 0.7, 0.04, pale);
      for (let i = -5; i <= 5; i += 1) add(new CylinderGeometry(0.022, 0.026, 0.6, 8).translate(i * 0.07, 0.38, 0.47), pale, { cast: true, parent: group });
      add(new CylinderGeometry(0.2, 0.23, 0.16, 16).translate(0, 0.85, 0.02), pale, { cast: true, parent: group });
      add(new SphereGeometry(0.24, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.92, 0.02), pale, { cast: true, parent: group });
      add(new ConeGeometry(0.035, 0.24, 8).translate(0, 1.26, 0.02), paint(0xd9a421), { parent: group });
      for (const x of [-0.92, 0.92]) add(new SphereGeometry(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 0.6, 0), pale, { cast: true, parent: group });
    },
    pyramid(group) {
      const glass = litWindows(7, 7, { glass: "#5f9cc0", seed: 13, share: 0.5 });
      glass.color.set(0xbfe0ee);
      add(new ConeGeometry(0.6, 0.72, 4).rotateY(Math.PI / 4).translate(0, 0.36, 0), glass, { cast: true, parent: group });
    },
    gopuram(group) {
      const tones = [0xe8a13d, 0xd65f48, 0x4aa58f, 0xe8c15a, 0xc9527c];
      tones.forEach((tone, i) => add(new BoxGeometry(0.46 - i * 0.065, 0.17, 0.34 - i * 0.05).translate(0, 0.085 + i * 0.17, 0), paint(tone), { cast: true, parent: group }));
      add(new CylinderGeometry(0.07, 0.07, 0.24, 10).rotateZ(Math.PI / 2).translate(0, 0.9, 0), paint(0xf2cf58), { cast: true, parent: group });
    },
    gateway(group) {
      const stone = paint(0xe6b676);
      const part = (w, h, d, x, y, z) => add(new BoxGeometry(w, h, d).translate(x, y + h / 2, z), stone, { cast: true, parent: group });
      for (const x of [-0.27, 0.27]) part(0.2, 0.62, 0.3, x, 0, 0);
      part(0.78, 0.2, 0.32, 0, 0.56, 0);
      part(0.62, 0.08, 0.28, 0, 0.76, 0);
      for (const x of [-0.34, 0.34]) for (const z of [-0.12, 0.12]) add(new CylinderGeometry(0.04, 0.05, 0.86, 8).translate(x, 0.43, z), stone, { cast: true, parent: group });
    },
  };

  // ── Things that move ──
  function train(rail, path) {
    const cars = Array.from({ length: 5 }, () => ({ x: 0, y: rail.up + 0.02, z: 0, size: [0.1, 0.12, 0.34], turn: 0, color: 0xf3f4f7 }));
    const bands = cars.map((car) => ({ ...car, y: rail.up + 0.05, size: [0.106, 0.045, 0.342], color: rail.color }));
    const body = new Crowd(block(), litWindows(5, 1, { glass: "#ffffff", seed: 5, share: 1, glow: 0.5 }), cars, false);
    const band = new Crowd(block(), paint(0xffffff), bands, false);
    world.add(body.mesh, band.mesh);
    let d = path.total * 0.35;
    let way = 1;
    return (dt) => {
      d += dt * 0.85 * way;
      if (d > path.total - 2) way = -1;
      if (d < 2) way = 1;
      cars.forEach((car, i) => {
        const spot = path.at(d - i * 0.37 + 0.74);
        for (const crowd of [body, band]) { Object.assign(crowd.items[i], { x: spot.x, z: spot.z, turn: spot.turn }); crowd.set(i, 1); }
      });
    };
  }

  function traffic() {
    const cars = [];
    const tops = [];
    const routes = [];
    const paths = model.roads.map(track);
    const total = calm ? 14 : 34;
    for (let i = 0; i < total; i += 1) {
      const [base, hood] = model.traffic[i % model.traffic.length];
      const bus = i % model.traffic.length === 2;
      const path = paths[i % 3 === 0 ? 0 : i % paths.length];
      const shape = bus ? [0.13, 0.09, 0.4] : [0.11, 0.07, 0.2];
      cars.push({ x: 0, y: 0.03, z: 0, turn: 0, size: shape, color: base });
      tops.push({ x: 0, y: 0.03 + shape[1], z: 0, turn: 0, size: [shape[0] * 0.96, shape[1] * (bus ? 0.8 : 1.1), shape[2] * (bus ? 0.98 : 0.72)], color: hood });
      routes.push({ path, d: (i * 7.3) % path.total, way: i % 2 ? 1 : -1, speed: bus ? 0.42 : 0.6 });
    }
    const glow = paint(0xffffff, { emissive: 0xffe2a0, emissiveIntensity: 0 });
    lamps.push([glow, 0.55]);
    const low = new Crowd(block(), paint(0xffffff), cars, false);
    const high = new Crowd(block(), glow, tops, false);
    world.add(low.mesh, high.mesh);
    moving.push((dt) => routes.forEach((route, i) => {
      route.d += dt * route.speed * route.way;
      if (!route.path.closed && (route.d < 0 || route.d > route.path.total)) { route.way *= -1; route.d = clamp(route.d, 0, route.path.total); }
      const spot = route.path.at(route.d);
      const turn = spot.turn + (route.way < 0 ? Math.PI : 0);
      // Everyone keeps to the left
      const [x, z] = [spot.x + Math.cos(turn) * 0.075, spot.z - Math.sin(turn) * 0.075];
      for (const crowd of [low, high]) { Object.assign(crowd.items[i], { x, z, turn }); crowd.set(i, 1); }
    }));
  }

  // A small plane over Yelahanka, home of the air show
  function plane([cx, cz]) {
    const group = new Group();
    const white = paint(0xffffff);
    const red = paint(0xe2523f);
    add(new CylinderGeometry(0.07, 0.04, 0.72, 10).rotateX(Math.PI / 2), white, { cast: true, parent: group });
    add(new ConeGeometry(0.07, 0.16, 10).rotateX(Math.PI / 2).translate(0, 0, 0.44), red, { parent: group });
    add(new BoxGeometry(0.86, 0.02, 0.17).translate(0, 0.01, 0.05), red, { cast: true, parent: group });
    add(new BoxGeometry(0.32, 0.02, 0.1).translate(0, 0.02, -0.31), red, { parent: group });
    add(new BoxGeometry(0.02, 0.18, 0.13).translate(0, 0.1, -0.31), red, { parent: group });
    world.add(group);
    let t = 0.6;
    moving.push((dt) => {
      t += dt * 0.32;
      group.position.set(cx + Math.cos(t) * 2.5, 3 + Math.sin(t * 2) * 0.16, cz + Math.sin(t) * 2.1);
      group.rotation.set(0, -t, -0.32, "YXZ");
    });
  }

  function clouds() {
    const puffs = [];
    const spots = [[-0.8, -0.72], [0.1, -0.95], [0.86, -0.5], [-0.95, 0.3]];
    spots.forEach(([x, z], n) => [[0, 0, 1], [0.8, 0.1, 0.72], [-0.85, -0.05, 0.66], [0.3, 0.3, 0.7]].forEach(([dx, dy, s]) => puffs.push({ n, dx, home: x * model.halfX, x: 0, y: 6.2 + dy + n * 0.5, z: z * model.halfZ, size: [s * 1.3, s * 0.62, s * 0.95], turn: 0, color: 0xffffff })));
    const material = new MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.94, emissive: 0xffffff, emissiveIntensity: 0.25 });
    const crowd = new Crowd(new IcosahedronGeometry(0.8, 2), material, puffs, false);
    crowd.mesh.receiveShadow = false;
    world.add(crowd.mesh);
    let t = 0;
    moving.push((dt) => {
      t += dt * 0.11;
      // Out of the way when the camera comes close
      material.opacity = clamp((view.away / home - 0.55) / 0.3, 0, 0.94) * (1 - night);
      crowd.mesh.visible = material.opacity > 0.02;
      puffs.forEach((puff, i) => { puff.x = puff.home + puff.dx + Math.sin(t + puff.n * 1.7) * 1.4; crowd.set(i, 1); });
    });
  }

  // ── One city ──
  function clear() {
    if (!world) return;
    scene.remove(world);
    world.traverse((item) => {
      item.geometry?.dispose();
      for (const material of [item.material].flat().filter(Boolean)) { material.map?.dispose(); material.emissiveMap?.dispose(); material.dispose(); }
      if (item.isInstancedMesh) item.dispose();
    });
  }

  function setCity(next) {
    clear();
    picked = null;
    mark = null;
    effects = [];
    crowds = [];
    moving = [];
    lamps = [];
    model = buildModel(next);
    world = new Group();
    scene.add(world);
    buildGround();
    const box = block();
    const crowd = (geometry, material, items, shadow) => { const made = new Crowd(geometry, material, items, shadow); crowds.push(made); world.add(made.mesh); };
    crowd(box, litWindows(3, 1, { glass: "#6f7f93", seed: 3, gap: 0.5 }), model.homes);
    crowd(box.clone(), litWindows(4, 5, { glass: "#7f90a6", seed: 11, gap: 0.42 }), model.flats);
    crowd(box.clone(), litWindows(6, 12, { glass: "#dff0f7", seed: 29, gap: 0.22, share: 0.55 }), model.towers);
    crowd(new ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), paint(0xffffff, { flatShading: true }), model.roofs);
    crowd(new CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0), paint(0xffffff), model.tanks, false);
    crowd(new IcosahedronGeometry(0.8, 1), paint(0xffffff, { flatShading: true }), model.crowns);
    crowd(new CylinderGeometry(0.5, 0.6, 1, 5).translate(0, 0.5, 0), paint(0xffffff), model.trunks, false);
    for (const item of model.landmarks) {
      const group = new Group();
      group.position.set(item.at[0], 0, item.at[1]);
      LANDMARKS[item.kind](group);
      world.add(group);
    }
    // A post under every sign
    const posts = model.areas.map((area) => ({ x: area.spot[0], y: 0, z: area.spot[1], turn: 0, size: [0.05, area.also ? SIGN_HEIGHT * 0.72 : SIGN_HEIGHT, 0.05], color: area.busy ? 0x6a2390 : 0x2d6b4a, wait: 0.9 }));
    crowd(new CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0), paint(0xffffff), posts, true);
    traffic();
    clouds();
    if (model.plane) plane(model.plane.spot);

    const reach = Math.hypot(model.halfX, model.halfZ);
    sun.position.set(-reach * 0.62, reach * 0.95, reach * 0.5);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 3 });
    sun.shadow.camera.updateProjectionMatrix();
    for (const step of moving) step(0);
    fit();
    Object.assign(view, { x: 0, z: 0, turn: VIEW.turn, tilt: VIEW.tilt, away: home });
    Object.assign(goal, view);
    if (calm) finishGrowing();
    else {
      view.turn -= 0.7;
      view.away *= 1.25;
      grow = { t: 0 };
      crowds.forEach((made) => made.items.forEach((_, i) => made.set(i, 0)));
    }
    renderer.shadowMap.needsUpdate = true;
    wake();
  }

  function finishGrowing() {
    grow = null;
    crowds.forEach((made) => made.items.forEach((_, i) => made.set(i, 1)));
    renderer.shadowMap.needsUpdate = true;
  }

  // ── The camera ──
  const aim = new Vector3();
  function moveCamera(to = view) {
    aim.set(to.x, 0.3, to.z);
    camera.position.set(
      to.x + to.away * Math.sin(to.tilt) * Math.sin(to.turn),
      0.3 + to.away * Math.cos(to.tilt),
      to.z + to.away * Math.sin(to.tilt) * Math.cos(to.turn),
    );
    camera.lookAt(aim);
    camera.updateMatrixWorld();
  }
  // How far back the camera must stand to show the whole model in the free part of the canvas
  function fit() {
    const [right, down] = offset();
    const free = [1 - Math.abs(right) / width, 1 - Math.abs(down) / height];
    const { halfX, halfZ } = model;
    const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => [i * (halfX + 0.7), j * (halfZ + 0.7)]));
    let [low, high] = [20, 220];
    for (let i = 0; i < 16; i += 1) {
      const away = (low + high) / 2;
      moveCamera({ x: 0, z: 0, turn: VIEW.turn, tilt: VIEW.tilt, away });
      const fits = corners.every(([x, z]) => [-1.7, 1.6].every((y) => {
        place.set(x, y, z).project(camera);
        // The middle of the free part is not the middle of the canvas
        return Math.abs(place.x + right / width) < free[0] * 0.92 && Math.abs(place.y + down / height) < free[1] * 0.98;
      }));
      if (fits) high = away; else low = away;
    }
    home = high;
    moveCamera();
  }

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const before = home;
    width = box.width;
    height = box.height;
    const phone = width < 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2));
    renderer.setSize(width, height, false);
    const map = phone ? 2048 : 4096;
    if (sun.shadow.mapSize.x !== map) {
      sun.shadow.mapSize.set(map, map);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    camera.aspect = width / height;
    const [right, down] = offset();
    // Keep the model in the middle of the free space, beside the card and under the heading
    camera.setViewOffset(width, height, right / 2, -down / 2, width, height);
    camera.updateProjectionMatrix();
    if (model) {
      fit();
      if (Math.abs(goal.away - before) < 0.5) goal.away = home;
      if (!grow && Math.abs(view.away - before) < 0.5) view.away = home;
      renderer.shadowMap.needsUpdate = true;
      measure();
      wake();
    }
  }

  // ── Signs: HTML on top of the canvas ──
  let signs = [];
  let blocks = [];
  function measure() {
    if (!model) return;
    const base = canvas.getBoundingClientRect();
    blocks = keepClear().filter(Boolean).map((node) => { const r = node.getBoundingClientRect(); return [r.left - base.left - 6, r.top - base.top - 4, r.right - base.left + 6, r.bottom - base.top + 4]; });
    if (offset()[1] > 0) blocks.push([0, -200, width, 108]);
    signs = model.areas.map((area) => {
      const node = labelOf(area.id);
      return node && { area, node, w: node.offsetWidth, h: node.offsetHeight };
    }).filter(Boolean);
  }
  const near = new Set();
  let haze = -1;
  function moveSigns() {
    // Close to the buildings, haze behind the heading keeps it easy to read
    const wanted = Math.round(clamp((home * 0.92 - view.away) / (home * 0.25), 0, 1) * 20) / 20;
    if (wanted !== haze) { haze = wanted; canvas.parentElement.style.setProperty("--haze", haze); }
    const taken = [...blocks];
    const hits = (box) => taken.some((r) => box[0] < r[2] && box[2] > r[0] && box[1] < r[3] && box[3] > r[1]);
    const highest = width < 720 ? 3 : LIFTS.length;
    const ready = grow ? soft(clamp((grow.t - 1.1) / 0.6, 0, 1)) : 1;
    for (const sign of signs) {
      place.set(sign.area.spot[0], sign.area.also ? SIGN_HEIGHT * 0.72 : SIGN_HEIGHT, sign.area.spot[1]).project(camera);
      sign.x = ((place.x + 1) / 2) * width;
      sign.foot = ((1 - place.y) / 2) * height;
      sign.order = sign.area.id === picked ? 0 : near.has(sign.area.id) ? 1 : sign.area.also ? 3 : 2;
    }
    // The chosen area first, then from the front to the back: if a sign is in the way, the
    // one behind it gets a longer post
    signs.sort((a, b) => a.order - b.order || b.foot - a.foot);
    for (const sign of signs) {
      const { node, x, foot, w, h } = sign;
      const free = (up, room) => !hits([x - w / 2 - room, foot - up - h - room, x + w / 2 + room, foot - up + room]);
      const lifts = LIFTS.slice(0, sign.order > 2 ? 2 : highest);
      // Keep the post it has, so signs don't jump while the model turns, unless a shorter one
      // has plenty of room
      const kept = sign.held !== undefined && lifts.includes(sign.held) && free(sign.held, 2) ? sign.held : undefined;
      const lift = kept === undefined ? lifts.find((up) => free(up, 2)) : lifts.find((up) => up < kept && free(up, 14)) ?? kept;
      sign.held = lift;
      const chosen = sign.area.id === picked;
      sign.goal = lift ?? 0;
      sign.lift = sign.lift === undefined || calm ? sign.goal : sign.lift + (sign.goal - sign.lift) * 0.16;
      if (lift !== undefined) taken.push([x - w / 2 - 2, foot - lift - h - 2, x + w / 2 + 2, foot - lift + 2]);
      const off = x < 8 || x > width - 8 || foot < h || foot > height;
      const covered = lift === undefined && !chosen && hits([x - 9, foot - 9, x + 9, foot + 9]);
      const show = ready < 0.5 || off || covered ? "no" : lift === undefined && !chosen ? "dot" : "yes";
      node.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(foot - sign.lift - h).toFixed(1)}px)`;
      node.style.setProperty("--lift", `${Math.round(sign.lift)}px`);
      if (node.dataset.show !== show) node.dataset.show = show;
    }
    // N, E, S and W at the middle of each edge of the table, so the sides of the city are clear
    // however the model is turned. North is -z, east is +x.
    const edge = 0.75;
    for (const [side, x, z] of [["north", 0, -model.halfZ - edge], ["east", model.halfX + edge, 0], ["south", 0, model.halfZ + edge], ["west", -model.halfX - edge, 0]]) {
      const node = labelOf(`dir-${side}`);
      if (!node) continue;
      place.set(x, 0.1, z).project(camera);
      const px = ((place.x + 1) / 2) * width;
      const py = ((1 - place.y) / 2) * height;
      const show = ready < 0.5 || place.z > 1 || px < 16 || px > width - 16 || py < 16 || py > height - 16 || blocks.some((r) => px > r[0] && px < r[2] && py > r[1] && py < r[3]) ? "no" : "yes";
      node.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
      if (node.dataset.show !== show) node.dataset.show = show;
    }
    const me = labelOf("me");
    if (me && mark) {
      place.set(mark.position.x, 1.5, mark.position.z).project(camera);
      me.style.transform = `translate(${(((place.x + 1) / 2) * width).toFixed(1)}px, ${(((1 - place.y) / 2) * height).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ── Choosing a place: the 8 km circle, and tutors' routes from the areas inside it ──
  function dropEffects() {
    effects.forEach((effect) => { world.remove(effect.mesh); effect.mesh.traverse((item) => { item.geometry?.dispose(); item.material?.dispose(); }); });
    effects = [];
  }
  function select(choice) {
    dropEffects();
    near.clear();
    picked = choice?.id ?? null;
    if (mark) { world.remove(mark); mark = null; }
    if (!choice) {
      Object.assign(goal, { x: 0, z: 0, tilt: VIEW.tilt, away: home });
      wake();
      return;
    }
    const [x, z] = model.xz(choice.at);
    const { halfX, halfZ } = model;
    const edges = [new Plane(new Vector3(1, 0, 0), halfX), new Plane(new Vector3(-1, 0, 0), halfX), new Plane(new Vector3(0, 0, 1), halfZ), new Plane(new Vector3(0, 0, -1), halfZ)];
    const ring = new Group();
    ring.position.set(x, 0.05, z);
    const colour = night > 0.5 ? 0xffd166 : 0x7a2f9e;
    ring.add(
      new Mesh(new CircleGeometry(choice.km, 96).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.16, depthWrite: false, clippingPlanes: edges })),
      new Mesh(new RingGeometry(choice.km - 0.09, choice.km + 0.05, 128).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.95, depthWrite: false, clippingPlanes: edges })),
    );
    world.add(ring);
    effects.push({ mesh: ring, t: 0, step: (t) => ring.scale.setScalar(Math.max(0.001, soft(clamp(t / 0.9, 0, 1)))) });
    choice.near.forEach((area, i) => {
      near.add(area.id);
      const [ax, az] = model.xz(area.at);
      const away = Math.hypot(ax - x, az - z);
      const path = new QuadraticBezierCurve3(new Vector3(ax, 0.1, az), new Vector3((ax + x) / 2, 0.9 + away * 0.42, (az + z) / 2), new Vector3(x, 0.1, z));
      const tube = new TubeGeometry(path, 36, 0.045, 6);
      const whole = tube.index.count;
      tube.setDrawRange(0, 0);
      const arc = new Group();
      const dot = new Mesh(new SphereGeometry(0.13, 12, 8), new MeshBasicMaterial({ color: 0xe23e6d }));
      arc.add(new Mesh(tube, new MeshBasicMaterial({ color: 0xf2658c, transparent: true, opacity: 0.9 })), dot);
      world.add(arc);
      effects.push({ mesh: arc, t: -0.35 - i * 0.07, step: (t) => {
        tube.setDrawRange(0, Math.floor(whole * soft(clamp(t / 0.7, 0, 1)) / 3) * 3);
        dot.visible = t > 0;
        path.getPoint(calm ? 0.5 : (Math.max(0, t) * 0.42) % 1, dot.position);
      } });
    });
    if (choice.id === "me") {
      mark = new Group();
      mark.position.set(x, 0, z);
      const red = new MeshLambertMaterial({ color: 0xe23e6d, emissive: 0xe23e6d, emissiveIntensity: 0.35 });
      mark.add(new Mesh(new ConeGeometry(0.2, 0.75, 16).rotateX(Math.PI).translate(0, 0.4, 0), red), new Mesh(new SphereGeometry(0.26, 18, 12).translate(0, 0.95, 0), red));
      world.add(mark);
    }
    // The chosen streets jump up for a moment
    if (!calm) {
      const jumps = crowds.flatMap((made) => made.items.flatMap((item, i) => (item.area && item.area === choice.id ? [[made, i]] : [])));
      effects.push({ mesh: new Group(), t: 0, step: (t) => {
        if (t > 1.3) return;
        const lift = t >= 1.2 ? 1 : 1 + 0.5 * Math.exp(-2.6 * t) * Math.sin(t * 10);
        jumps.forEach(([made, i]) => made.set(i, 1, lift));
        renderer.shadowMap.needsUpdate = true;
      } });
    }
    const close = clamp(home * 0.42, 15, 34);
    // Aim a little towards the middle of the model, so a place at the edge isn't alone on screen
    Object.assign(goal, { x: x * 0.94, z: z * 0.94, tilt: 0.98, away: close });
    if (!calm) goal.turn += 0.5;
    wake();
  }

  // ── Day and evening ──
  function light() {
    const mix = (a, b) => a + (b - a) * night;
    sky.intensity = mix(1.5, 0.95);
    sky.color.set(0xffffff).lerp(new Color(0x8f86ea), night);
    sky.groundColor.set(0xc4d8a6).lerp(new Color(0x3c2f6b), night);
    fill.intensity = mix(0.35, 0.22);
    sun.intensity = mix(2.6, 0.75);
    sun.color.set(0xfff0d2).lerp(new Color(0xa9b0ff), night);
    for (const [material, power] of lamps) material.emissiveIntensity = power * night;
  }

  // ── The clock ──
  function tick(now) {
    frame = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    clock += dt;
    idle += dt;
    // While only the traffic moves, half the frames are enough
    quiet += dt;
    const busy = grow || effects.some((effect) => effect.t < 2) || Math.abs(nightGoal - night) > 0.001 || Math.abs(goal.away - view.away) > 0.02 || Math.abs(goal.turn - view.turn) > 0.002 || Math.hypot(goal.x - view.x, goal.z - view.z) > 0.02;
    if (!busy && quiet < 0.03) { frame = requestAnimationFrame(tick); return; }
    const step = quiet;
    quiet = 0;
    if (grow) {
      grow.t += step;
      crowds.forEach((made) => made.items.forEach((item, i) => made.set(i, spring(clamp((grow.t - (item.wait || 0) * 0.95) / 0.75, 0, 1)))));
      renderer.shadowMap.needsUpdate = true;
      if (grow.t > 2.4) finishGrowing();
    }
    if (Math.abs(nightGoal - night) > 0.001) {
      night = calm ? nightGoal : night + clamp(nightGoal - night, -step * 1.4, step * 1.4);
      light();
    }
    if (!calm) for (const move of moving) move(step);
    for (const effect of effects) { effect.t += step; effect.step(calm ? 9 : effect.t); }
    if (!calm && idle > 4) goal.turn += step * 0.035;
    const pull = calm ? 1 : 1 - Math.exp(-step * 3.4);
    for (const key of ["x", "z", "turn", "tilt", "away"]) view[key] += (goal[key] - view[key]) * pull;
    moveCamera();
    renderer.render(scene, camera);
    moveSigns();
    // With motion turned off, stop once everything is in place
    if (calm && !busy && clock > 0.5) { clock = 0; return; }
    frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (running && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  // ── Fingers and mouse ──
  const fingers = new Map();
  let drag = null;
  const ray = new Raycaster();
  const floor = new Plane(UP, 0);
  const tiltBy = (amount) => { goal.tilt = clamp(goal.tilt + amount, 0.35, 1.2); };
  const zoomBy = (factor) => { goal.away = clamp(goal.away * factor, 9, home * 1.25); };
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const on = {
    pointerdown(event) {
      if (event.button > 0) return;
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      drag = { moved: fingers.size > 1 ? 99 : 0, from: [event.clientX, event.clientY], pinch: fingers.size > 1 ? spread() : 0 };
      idle = 0;
    },
    pointermove(event) {
      const finger = fingers.get(event.pointerId);
      if (!finger || !drag) return;
      const [dx, dy] = [event.clientX - finger.x, event.clientY - finger.y];
      Object.assign(finger, { x: event.clientX, y: event.clientY });
      idle = 0;
      if (fingers.size > 1) {
        const now = spread();
        if (drag.pinch) zoomBy(drag.pinch / now);
        drag.pinch = now;
      } else {
        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (drag.moved < 5) return;
        goal.turn -= dx * 0.0052;
        if (event.pointerType === "mouse") tiltBy(-dy * 0.0035);
        onTouch?.();
      }
      wake();
    },
    pointerup(event) {
      const tap = drag && drag.moved < 5 && fingers.size === 1;
      fingers.delete(event.pointerId);
      if (!fingers.size) drag = null;
      if (!tap) return;
      const base = canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((event.clientX - base.left) / width) * 2 - 1, 1 - ((event.clientY - base.top) / height) * 2), camera);
      if (!ray.ray.intersectPlane(floor, place)) return;
      const [first] = model.areas.map((area) => [Math.hypot(area.spot[0] - place.x, area.spot[1] - place.z), area]).sort((a, b) => a[0] - b[0]);
      if (first[0] < 1.9) onPick(first[1].id);
    },
    pointercancel(event) { fingers.delete(event.pointerId); drag = null; },
    // A pinch on a trackpad zooms; plain scrolling moves the page as always
    wheel(event) {
      if (!event.ctrlKey) return;
      event.preventDefault();
      idle = 0;
      zoomBy(Math.exp(event.deltaY * 0.01));
      onTouch?.();
      wake();
    },
  };
  for (const [name, handler] of Object.entries(on)) canvas.addEventListener(name, handler, { passive: false });

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas.parentElement);
  resize();
  setCity(city);
  light();
  measure();

  return {
    setCity(next) { setCity(next); light(); },
    select,
    measure,
    setEvening(value) { nightGoal = value ? 1 : 0; wake(); },
    turn(amount) { idle = 0; goal.turn += amount; wake(); },
    zoom(factor) { idle = 0; zoomBy(factor); wake(); },
    // Only draws while the model is on screen
    run(value) { running = value; if (value) wake(); },
    // One finished picture, for the still photos of the model (scripts and tests)
    still(next) { finishGrowing(); night = nightGoal; Object.assign(goal, next); Object.assign(view, goal); light(); for (const effect of effects) effect.step(9); moveCamera(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); return canvas; },
    dispose() {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      sizes.disconnect();
      for (const [name, handler] of Object.entries(on)) canvas.removeEventListener(name, handler);
      dropEffects();
      clear();
      renderer.dispose();
    },
  };
}
