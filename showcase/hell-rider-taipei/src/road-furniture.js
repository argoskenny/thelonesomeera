// Distances follow the same road centreline convention as the traffic simulation.
import { nodes, outerRingFirstRoad, roads, stops } from './world.js';

export const medianShrubCount = 7;
export const furnitureTypes = {
  refuge: { label: '行人庇護島', length: 5.8, width: 1.7, median: true },
  planting: { label: '中央植栽分隔島', length: 10, width: 1.45, median: true },
  nose: { label: '槽化導流島', length: 6.4, width: 1.4, median: true },
  rail: { label: '中央防眩護欄', length: 8.6, width: 0.64, median: true },
  posts: { label: '反光分隔軟桿', length: 6.8, width: 0.36, median: true },
  water: { label: '紅白施工水馬', length: 6.6, width: 0.78 },
  trench: { label: '管線開挖圍籬', length: 7.4, width: 1.56 },
  trestle: { label: '施工拒馬', length: 4.5, width: 1.06 },
  trailer: { label: '移動式施工導引燈車', length: 4.1, width: 1.25 },
  platform: { label: '路緣外推停靠島', length: 8.6, width: 1.6 },
};

const sites = [];
const used = new Set();
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function place(type, road, fraction, side) {
  const spec = furnitureTypes[type];
  if (used.has(road.id) || road.oneWay || road.width < (spec.median ? 12 : 14)) return false;
  const a = nodes[road.a],
    b = nodes[road.b],
    distance = road.length * fraction;
  // Leave room for the whole junction, the queue box and a full-size turning bus.
  if (Math.min(distance, road.length - distance) < 19 + spec.length / 2) return false;
  const dx = (b.x - a.x) / road.length,
    dz = (b.z - a.z) / road.length;
  const offset = spec.median ? 0 : side * (road.width / 2 - spec.width / 2 - 0.06);
  const site = {
    id: 'road-fixture-' + road.id,
    type,
    label: spec.label,
    roadId: road.id,
    length: spec.length,
    width: spec.width,
    distance,
    offset,
    dx,
    dz,
    x: a.x + dx * distance - dz * offset,
    z: a.z + dz * distance + dx * offset,
  };
  if (stops.some((s) => near(s, site) < spec.length / 2 + 6)) return false;
  sites.push(site);
  used.add(road.id);
  return true;
}
// Named sections anchor familiar features as the road network grows. The new
// district follows the same mid-block clearance and never shares a site with the cone taper.
const core = [
  ['refuge', 12, 0.77, 1],
  ['planting', 13, 0.53, 1],
  ['rail', 2, 0.56, 1],
  ['nose', 25, 0.48, 1],
  ['posts', 26, 0.68, 1],
  ['water', 11, 0.52, -1],
  ['trench', 8, 0.52, 1],
  ['trailer', 1, 0.54, 1],
  ['trestle', 34, 0.5, 1],
  ['platform', 3, 0.48, -1],
  ['planting', 15, 0.5, 1],
  ['rail', 33, 0.53, 1],
];
for (const [type, id, fraction, side] of core) if (roads[id]) place(type, roads[id], fraction, side);
const keys = Object.keys(furnitureTypes);
// Keep existing fixtures at their established locations when adding streets.
for (const streets of [roads.slice(49, outerRingFirstRoad), roads.slice(outerRingFirstRoad)]) {
  const eligible = streets.filter((r) => !r.oneWay && r.length >= 54);
  for (let pass = 0; pass < 2; pass++) {
    for (const [index, type] of keys.entries()) {
      for (let j = 0; j < eligible.length; j++) {
        const road = eligible[(index * 13 + pass * 7 + j) % eligible.length];
        if (place(type, road, 0.46 + ((index + pass) % 3) * 0.035, (index + pass) % 2 ? -1 : 1)) break;
      }
    }
  }
}
export const roadFurniture = sites;
const byRoad = new Map(sites.map((s) => [s.roadId, s]));
const blocks = new WeakMap();
const empty = Object.freeze([]);
export function furnitureOnEdge(edge) {
  if (blocks.has(edge)) return blocks.get(edge);
  const s = byRoad.get(edge.road.id);
  if (!s) return empty;
  const forward = edge.from === edge.road.a;
  const at = (forward ? s.distance : edge.road.length - s.distance) - edge.start;
  const side = forward ? s.offset : -s.offset;
  const section = [
    {
      start: at - s.length / 2,
      end: at + s.length / 2,
      minOffset: side - s.width / 2,
      maxOffset: side + s.width / 2,
      label: s.label,
    },
  ];
  blocks.set(edge, section);
  return section;
}
export function pointOnFixture(s, across = 0, along = 0) {
  return { x: s.x - s.dz * across + s.dx * along, z: s.z + s.dx * across + s.dz * along };
}

const bins = new Map();
const bin = (x, z) => Math.floor(x / 14) + ',' + Math.floor(z / 14);
function addDisc(s, across, along, r) {
  const c = { ...pointOnFixture(s, across, along), id: s.id, r, kind: s.label };
  // Include neighbours for the player radius and the nearest-point broad phase.
  for (let x = Math.floor((c.x - r - 1) / 14); x <= Math.floor((c.x + r + 1) / 14); x++)
    for (let z = Math.floor((c.z - r - 1) / 14); z <= Math.floor((c.z + r + 1) / 14); z++) {
      const key = x + ',' + z;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(c);
    }
}
for (const s of sites) {
  if (s.type === 'posts') {
    for (let i = -2; i <= 2; i++) addDisc(s, 0, i * 1.6, 0.18);
    continue;
  }
  const radius = s.width / 2,
    run = s.length - s.width;
  const n = Math.ceil(run / Math.min(0.85, radius * 1.5));
  for (let i = 0; i <= n; i++) {
    const along = run * (i / n - 0.5);
    if (s.type === 'refuge' && Math.abs(along) < 1.36) continue;
    const tapered = s.type === 'nose' ? Math.min(1, 0.39 + (i / n) * 0.95) : 1;
    addDisc(s, 0, along, radius * tapered);
  }
}
export function furnitureContacts(x, z) {
  return bins.get(bin(x, z)) ?? empty;
}
