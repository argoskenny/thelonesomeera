import { grid, nodes, roads, spawn, stops } from './world.js';
import { VEHICLES, fleetStyles } from './vehicles.js';
import { createMarketTraffic } from './market-traffic.js';
import { furnitureContacts, furnitureOnEdge } from './road-furniture.js';
import { cruisingOffset, fileTailAhead, pickMotorcycleGap, ridingStyle, stopInset, waitingPocket } from './motorcycle-spacing.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, to, step) => v + clamp(to - v, -step, step);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function randomGenerator(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
const trafficNames = {
  scooter: '機車',
  retro: '復古機車',
  electric: '電動機車',
  moto: '重機',
  delivery: '外送機車',
  car: '轎車',
  suv: '休旅車',
  hatch: '掀背車',
  taxi: '計程車',
  bus: '公車',
  van: '廂型車',
  truck: '貨車',
  garbage: '清潔車',
  bike: '自行車',
  pedestrian: '行人',
};
export const profiles = {
  calm: { pace: 0.93, gap: 1.5, react: 1.0 },
  hesitant: { pace: 0.8, gap: 2, react: 1.36 },
  commuter: { pace: 1, gap: 1.1, react: 0.88 },
  impatient: { pace: 1.16, gap: 0.8, react: 0.71 },
  distracted: { pace: 0.95, gap: 0.9, react: 1.01 },
};
export const edges = [],
  turnsFrom = nodes.map(() => []),
  approaches = nodes.map(() => []);
const radii = nodes.map(() => 0);
for (const r of roads) for (const id of [r.a, r.b]) radii[id] = Math.max(radii[id], r.width * 0.5 + 0.9);
for (const road of roads) {
  const directions = road.oneWay
    ? [[road.a, road.b]]
    : [
        [road.a, road.b],
        [road.b, road.a],
      ];
  for (const [from, to] of directions) {
    const a = nodes[from],
      b = nodes[to],
      length = distance(a, b);
    const dx = (b.x - a.x) / length,
      dz = (b.z - a.z) / length;
    const start = Math.min(radii[from], length * 0.25),
      end = Math.min(radii[to], length * 0.25);
    const e = {
      id: edges.length,
      from,
      to,
      road,
      dx,
      dz,
      rx: -dz,
      rz: dx,
      start,
      end,
      length: length - start - end,
      axis: Math.abs(dx) > Math.abs(dz) ? 'ew' : 'ns',
      angle: Math.atan2(dx, -dz),
      station: false,
    };
    edges.push(e);
    turnsFrom[from].push(e);
    approaches[to].push(e);
  }
}
export const signalNodes = new Set(
  nodes
    .filter((n) => {
      const list = roads.filter((r) => r.a === n.id || r.b === n.id);
      return list.filter((r) => r.width >= 10).length >= 3;
    })
    .map((n) => n.id),
);
function roadPoint(e, dist, offset) {
  const a = nodes[e.from],
    t = e.start + dist;
  return { x: a.x + e.dx * t + e.rx * offset, z: a.z + e.dz * t + e.rz * offset };
}
export { roadPoint };
function localPhase(e, time) {
  const phase = (time + ((e.to * 7.3) % 24)) % 26;
  return e.axis === 'ew' ? phase : (phase + 13) % 26;
}
export function signalState(e, time) {
  if (!signalNodes.has(e.to)) return 'green';
  const local = localPhase(e, time);
  return local < 9.3 ? 'green' : local < 11.3 ? 'amber' : 'red';
}
// The paint, car stop line and the riders' collision-aware filtering use one layout.
// Distances run along a directed approach, offsets to its right.
const scooterBoxes = new Map();
for (const e of edges) {
  if (!signalNodes.has(e.to) || e.road.oneWay || e.road.width < 10 || e.length < 28) continue;
  const front = e.length - 4.6;
  const half = e.road.width / 2;
  scooterBoxes.set(e, {
    front, back: front - 5.65, left: 0.26, right: half - 0.29,
    channels: [0.78, half * 0.507, half - 0.80],
    ranks: [0.78, half * 0.292, half * 0.507, half * 0.722, half - 0.80],
  });
}
export const scooterBox = (e) => scooterBoxes.get(e);
function intersectsFixture(a, e, d, offset, ahead = 0) {
  const halfLength = a.length / 2 + 0.5, halfWidth = a.width / 2 + 0.32;
  return furnitureOnEdge(e).some((s) => d + halfLength + ahead >= s.start && d - halfLength <= s.end &&
    offset + halfWidth >= s.minOffset && offset - halfWidth <= s.maxOffset);
}
// Station furniture and stop positions share the directed segment and serving side.
for (const e of edges) {
  if (e.road.width >= 14.5 && e.length >= 40 && (e.road.id + e.from) % 3 === 1) {
    const p = roadPoint(e, e.length * 0.53, e.road.width * 0.5 + 1.1);
    if (stops.every((stop) => distance(stop, p) > 7)) e.station = true;
  }
}
// One fixed taper on a broad shopping street narrows its outer lane.
const worksEdge = edges.find(
  (e) => e.road.name === '松壽路' && e.from === e.road.a && nodes[e.from].x >= 0 && e.length > 38,
);
export const workZone = { edge: worksEdge, at: worksEdge.length * 0.48, cones: [] };
for (let i = 0; i < 7; i++) {
  const along = workZone.at + (i - 3) * 1.7,
    offset = worksEdge.road.width * 0.5 - 0.45 - Math.min(i, 6 - i) * 0.59;
  const p = roadPoint(worksEdge, along, offset);
  workZone.cones.push({ ...p, id: 'workzone', r: 0.25, kind: '施工錐筒' });
}
export const roadsideObstacles = [...workZone.cones];
const stationEdges = edges.filter((e) => e.station);
for (const e of edges) {
  const side = e.road.width * 0.5 + 0.57;
  if (signalNodes.has(e.to))
    roadsideObstacles.push({
      ...roadPoint(e, e.length + 0.15, side),
      id: 'signal-' + e.id,
      r: 0.14,
      kind: '號誌桿',
    });
  if (!e.station) continue;
  const center = e.length * 0.53,
    localSide = side + 0.54;
  roadsideObstacles.push({
    ...roadPoint(e, center, localSide),
    id: 'station-' + e.id,
    r: 0.15,
    kind: '公車站牌',
  });
  if (e.length > 54 && stationEdges.indexOf(e) % 2 === 0) {
    for (const sign of [-1, 1])
      roadsideObstacles.push({
        ...roadPoint(e, center - 2.5 + sign * 1.55, localSide + 0.97),
        id: 'shelter-' + e.id + '-' + sign,
        r: 0.16,
        kind: '候車亭',
      });
  }
}
const serviceAction = {
  bus: '公車靠站',
  taxi: '計程車臨停',
  truck: '貨車卸貨',
  van: '貨車卸貨',
  garbage: '清潔車停靠',
  car: '注意開車門',
  hatch: '注意開車門',
  suv: '注意開車門',
};
const fleet = [
  'scooter',
  'car',
  'scooter',
  'taxi',
  'electric',
  'hatch',
  'retro',
  'car',
  'scooter',
  'bus',
  'delivery',
  'suv',
  'bike',
  'car',
  'van',
  'electric',
  'taxi',
  'moto',
  'truck',
  'scooter',
  'bus',
  'delivery',
  'garbage',
  'suv',
];
const isBike = (kind) => VEHICLES[kind].w < 1;
const isMotorcycle = (a) => a.width < 1 && a.kind !== 'bike';
function laneOffset(e, kind, outer = false) {
  if (e.road.oneWay) return outer ? e.road.width * 0.24 : 0;
  if (kind === 'bike') return e.road.width * 0.5 - 0.73;
  if (e.road.width >= 14) return e.road.width * (outer ? 0.361 : 0.146);
  return e.road.width * 0.25;
}
function chooseNext(e, kind, rng, profile) {
  let options = turnsFrom[e.to].filter((x) => x.to !== e.from);
  if (kind === 'bus' || kind === 'truck' || kind === 'garbage') {
    const broad = options.filter((x) => x.road.width >= 12);
    if (broad.length) options = broad;
  }
  if (!options.length) options = turnsFrom[e.to];
  if (
    profile === 'impatient' &&
    e.road.width >= 15 &&
    !['bus', 'truck', 'garbage'].includes(kind) &&
    rng() < 0.1
  ) {
    const reversal = turnsFrom[e.to].find((x) => x.to === e.from);
    if (reversal) return reversal;
  }
  const straight = options.find((x) => x.road.name === e.road.name);
  if (straight && rng() < (kind === 'bus' ? 0.85 : profile === 'impatient' ? 0.47 : 0.58)) return straight;
  return options[Math.floor(rng() * options.length)];
}
function serviceFor(a, rng) {
  const { edge: e, kind } = a;
  if (e.length < 25 || !serviceAction[kind]) return null;
  if (kind === 'bus' && !e.station) return null;
  const chance = { bus: 1, taxi: 0.72, truck: 0.72, van: 0.58, garbage: 0.8 }[kind] ?? 0.24;
  if (rng() > chance) return null;
  const at = e.length * (kind === 'bus' ? 0.53 : 0.4 + rng() * 0.24);
  const p = roadPoint(e, at, e.road.width * 0.5 - VEHICLES[kind].w * 0.5 - 0.2);
  if (stops.some((s) => distance(s, p) < 6) || intersectsFixture(a, e, at, e.road.width / 2 - a.width / 2 - 0.2)) return null;
  return {
    at,
    remaining: kind === 'bus' ? 5.8 : kind === 'taxi' ? 3.5 : 4 + rng() * 4,
    arrived: false,
    done: false,
  };
}
function nextLane(a, e) {
  if (a.filterChannel !== undefined && a.next === e && straightThrough(a)) {
    // Keep parallel trajectories through the crossing; only merge downstream.
    return clamp(a.offset, 0.68, e.road.width / 2 - 0.68);
  }
  if (isMotorcycle(a)) return cruisingOffset(a, e);
  return laneOffset(e, a.kind, a.kind === 'bike' || a.kind === 'bus' || a.outer);
}
function setSegment(a, e, rng, entryOffset) {
  a.edge = e;
  a.d = 0;
  a.filterChannel = undefined;
  a.filterReview = 0;
  a.gapLeader = null;
  a.waitingCar = null;
  a.fileReview = 0;
  a.fileTail = null;
  a.offset = entryOffset ?? nextLane(a, e);
  a.targetOffset = a.offset;
  a.turn = null;
  a.claim = false;
  a.next = a.commute?.get(e) ?? chooseNext(e, a.kind, rng, a.profile);
  a.service = serviceFor(a, rng);
  a.door = 0;
  a.hazard = '';
  a.weave = null;
  a.incidentApproach = null;
  a.doubleTried = false;
  a.alleyWait = 0;
  a.lightDir = 0;
  a.noSignal = (a.profile === 'distracted' || a.profile === 'impatient') && rng() < 0.78;
  a.rushExit = e.road.width < 9 && (a.profile === 'impatient' || a.profile === 'distracted');
  a.jumpRed = a.profile === 'impatient' && rng() < 0.34;
}
function makeTurn(a) {
  const e = a.edge,
    n = a.next,
    s = roadPoint(e, e.length, a.offset),
    exitOffset = a.reservedPath?.toOffset ?? nextLane(a, n),
    f = roadPoint(n, 0, exitOffset);
  const reach = Math.min(e.end, n.start) * 0.74;
  const a1 = { x: s.x + e.dx * reach, z: s.z + e.dz * reach },
    a2 = { x: f.x - n.dx * reach, z: f.z - n.dz * reach };
  // Estimate arc length so speed changes remain small even on tight right turns.
  const turn = { s, f, a1, a2, exitOffset, t: 0, len: 0 };
  let last = s;
  for (let i = 1; i <= 8; i++) {
    const p = bezier(turn, i / 8);
    turn.len += distance(last, p);
    last = p;
  }
  return turn;
}
function bezier(c, t) {
  const u = 1 - t,
    A = u * u * u,
    B = 3 * t * u * u,
    C = 3 * t * t * u,
    D = t * t * t;
  return {
    x: A * c.s.x + B * c.a1.x + C * c.a2.x + D * c.f.x,
    z: A * c.s.z + B * c.a1.z + C * c.a2.z + D * c.f.z,
  };
}
function riderNeedsRoom(player, point, corridor) {
  if (!player || !Number.isFinite(player.heading)) return false;
  const dx = point.x - player.x,
    dz = point.z - player.z;
  const forward = dx * Math.sin(player.heading) - dz * Math.cos(player.heading);
  const side = Math.abs(dx * Math.cos(player.heading) + dz * Math.sin(player.heading));
  const v = Math.max(0, player.speed || 0);
  return side < corridor && forward > -0.6 && forward < v * 0.65 + (v * v) / 15 + 2;
}
function poseOnRoad(a) {
  const p = roadPoint(a.edge, a.d, a.offset);
  a.x = p.x;
  a.z = p.z;
  a.heading = a.edge.angle + a.yaw;
}
// An edge lookup built once per family keeps setup costs independent of the fleet count.
const routesByKind = new Map();
function randomEdge(rng, kind) {
  let choices = routesByKind.get(kind);
  if (!choices) {
    choices = edges.filter(
      (e) =>
        (!['bus', 'truck', 'garbage'].includes(kind) || e.road.width >= 13) &&
        (kind !== 'bus' || e.station || e.road.name === '信義路五段'),
    );
    routesByKind.set(kind, choices);
  }
  return choices[Math.floor(rng() * choices.length)];
}

// The dispatch counter opens on the same shopping block every shift. Seed
// some of the ordinary commuters on that block, then let their usual AI run.
const openingBlock = edges.filter(
  (e) =>
    e.road.name === '信義路五段' &&
    Math.min(nodes[e.from].x, nodes[e.to].x) < spawn.x &&
    Math.max(nodes[e.from].x, nodes[e.to].x) > spawn.x,
);
const openingDistance = (x) => x - spawn.x;
const walkingDirections = [0, 35, -35, 65, -65, 90, -90].map(degrees => {
  const angle = degrees * Math.PI / 180;
  return [Math.cos(angle), Math.sin(angle)];
});
// Regular commuters arrive from upstream on connected streets on either side
// of Xinyi Road. They share signals, congestion and legal turns with all traffic.
const commuteRoutes = [2, 4].map((row) => {
  const routeNodes = [grid[3][0], grid[3][1], grid[3][2], grid[row][2], grid[row][1], grid[row][0]];
  const route = routeNodes.map((id, i) => turnsFrom[id].find((edge) => edge.to === routeNodes[(i + 1) % routeNodes.length]));
  if (route.some((edge) => !edge)) return new Map();
  return new Map(route.map((edge, i) => [edge, route[(i + 1) % route.length]]));
});
const networkScale = Math.max(1, edges.reduce((sum, e) => sum + e.length, 0) / 5023);
function admitSpawn(a, used) {
  const box = scooterBox(a.edge);
  if (box && a.d + a.length / 2 > (isMotorcycle(a) ? box.front : box.back)) return false;
  if (
    distance(a, spawn) < 10 + a.length / 2 ||
    intersectsFixture(a, a.edge, a.d, a.offset) ||
    workZone.cones.some((c) => distance(a, c) < a.width / 2 + 1.4) ||
    stops.some((s) => distance(a, s) < a.length / 2 + 1.6)
  )
    return false;
  const e = a.edge;
  const col = Math.floor(a.x / 12), row = Math.floor(a.z / 12);
  for (let i = col - 1; i <= col + 1; i++) {
    for (let j = row - 1; j <= row + 1; j++) {
      const cell = used.get(i * 8192 + j);
      if (!cell) continue;
      for (const b of cell) {
        const dx = a.x - b.x, dz = a.z - b.z;
        if (e.road === b.edge.road) {
          const along = Math.abs(dx * e.dx + dz * e.dz);
          const side = Math.abs(dx * e.rx + dz * e.rz);
          if (along <= (a.length + b.length) / 2 + 1.6 && side <= (a.width + b.width) / 2 + 0.65) return false;
        } else if (dx * dx + dz * dz <= ((a.length + b.length) / 2 + 0.9) ** 2) return false;
      }
    }
  }
  const key = col * 8192 + row;
  if (!used.has(key)) used.set(key, []);
  used.get(key).push(a);
  return true;
}

function walkers(rng, count, markets) {
  const people = [];
  for (let i = 0; i < count; i++) {
    let e, points, leg, at;
    const jaywalk = i >= 5 && i % 4 === 2;
    for (let n = 0; ; n++) {
      e = i < 5 ? openingBlock.find((edge) => edge.dx > 0) : randomEdge(rng, 'pedestrian');
      const side = e.road.width * 0.5 + 0.72 + rng() * 0.62;
      at = jaywalk ? e.length * (0.32 + rng() * 0.32) : e.length - 0.7 - rng() * 1.1;
      const start = roadPoint(e, Math.max(1, at - 5 - rng() * 17), side);
      const near = roadPoint(e, at, side),
        across = roadPoint(e, at, -side);
      const end = roadPoint(e, Math.max(1, at - 5 - rng() * 17), -side);
      points = [start, near, across, end, across, near];
      leg = i < 5 ? 0 : i % 2 ? 0 : 3;
      const pos = points[leg];
      if (
        (i >= 5 || openingDistance(pos.x) > 12) &&
        !furnitureOnEdge(e).some(s => at > s.start - 0.6 && at < s.end + 0.6) &&
        distance(pos, spawn) > 4 &&
        stops.every((s) => distance(s, pos) > 1.3) &&
        !markets.propInPath(e.road.id, pos.x, pos.z) &&
        markets.people.every((p) => distance(pos, p) > 0.85) &&
        people.every((p) => distance(pos, p) > 0.85)
      )
        break;
      if (n > 2000) throw new Error('No free pavement for pedestrian ' + i);
    }
    people.push({
      id: 'p' + i,
      kind: 'pedestrian',
      profile: 'calm',
      variant: i % fleetStyles('pedestrian').length,
      x: points[leg].x,
      z: points[leg].z,
      heading: e.angle,
      speed: 0,
      walking: 0.93 + rng() * 0.71,
      length: 0.45,
      width: 0.52,
      age: rng() * 6,
      points,
      leg,
      edge: e,
      pause: rng() * 3,
      crossing: false,
      jaywalk,
      hazard: '',
    });
  }
  return people;
}

// Opposing straight movements on a boulevard need independent green releases.
// Every intersecting movement or uncertain exit shares an exclusive reservation.
function straightThrough(a) {
  return a.edge.dx * a.next.dx + a.edge.dz * a.next.dz > 0.985;
}
function compatibleApproaches(a, b) {
  if (b.clearingNode !== undefined) {
    // A stopped vehicle beyond the zebra still protects its rear, but should
    // not lock every unrelated turn at the intersection.
    const clearance = (a.length + b.length) / 2 + 0.9;
    let curve = a.clearanceCurve;
    const out = nextLane(a, a.next);
    if (!curve || curve.edge !== a.edge || curve.next !== a.next || curve.offset !== a.offset || curve.out !== out) {
      const path = makeTurn(a);
      curve = { edge: a.edge, next: a.next, offset: a.offset, out,
        samples: Array.from({length: 13}, (_, i) => bezier(path, i / 12)) };
      a.clearanceCurve = curve;
    }
    return curve.samples.every(p => distance(p, b) > clearance + 0.60);
  }
  const path = b.reservedPath;
  if (!path || !straightThrough(a)) return false;
  const e = a.edge,
    f = path.incoming;
  if (Math.abs(e.dx * f.dx + e.dz * f.dz) < 0.985) return false;
  const margin = (a.width + b.width) * 0.5 + 0.65;
  if (e === f && a.next === path.exit) {
    const start = a.offset - path.fromOffset, end = nextLane(a, a.next) - path.toOffset;
    const straight = e.dx*a.next.dx + e.dz*a.next.dz > 0.998;
    const clearance = straight && isMotorcycle(a) && isMotorcycle(b) ? (a.width+b.width)/2+0.25 : margin;
    return Math.sign(start) === Math.sign(end) && Math.min(Math.abs(start), Math.abs(end)) > clearance;
  }
  return (
    e.road === path.exit.road &&
    f.road === a.next.road &&
    Math.min(a.offset + path.toOffset, path.fromOffset + nextLane(a, a.next)) > margin
  );
}
export function makeSimulation(seed = 1) {
  const markets = createMarketTraffic(seed, edges);
  const rng = randomGenerator(seed),
    cars = [],
    claims = nodes.map(() => new Set()),
    pedestriansByRoad = roads.map(() => []),
    pavementCells = new Map(),
    roadsidePeople = new Map(),
    vehicleCells = new Map(),
    roadTraffic = roads.map(() => []),
    lanes = edges.map(() => []);
  const counters = {
    turns: 0,
    stops: 0,
    redStops: 0,
    queues: 0,
    laneChanges: 0,
    crossings: 0,
    redRuns: 0,
    uTurns: 0,
    silentTurns: 0,
    alleyEntries: 0,
    hardBrakes: 0,
    bikeMerges: 0,
    weaves: 0,
    doubleParks: 0,
    incidents: 0,
  };
  // Give the first rush-hour approach a full red so arrivals have time to filter.
  const timeOffset = (12.1 + rng() * 1.0 - localPhase(openingBlock[0], 0) + 26) % 26;
  let time = 0,
    lastIncident = -60,
    activeRider = null;
  const cursors = Object.create(null);
  let openingCommuters = 0, openingCars = 0, localBikes = 0, localCars = 0;
  const personalities = [
    'calm',
    'hesitant',
    'commuter',
    'commuter',
    'impatient',
    'impatient',
    'impatient',
    'distracted',
    'distracted',
  ];
  // Keep the fixed-step simulation within its rush-hour budget as the road graph grows.
  const population = Math.min(1000, Math.round(392 * networkScale));
  const spawnCells = new Map();
  const roster = Array.from({length: population}, (_, i) => fleet[(i % 98) % fleet.length]);
  const firstCars = [];
  for (let i = 0; i < roster.length && firstCars.length < 4;) {
    if (['car', 'suv', 'hatch'].includes(roster[i])) firstCars.push(...roster.splice(i, 1));
    else i++;
  }
  roster.unshift(...firstCars);
  for (let i = 0; i < population; i++) {
    const kind = roster[i],
      def = VEHICLES[kind],
      profile = personalities[Math.floor(rng() * personalities.length)];
    const a = {
      id: 'v' + i,
      ridingStyle: ridingStyle(seed, i),
      kind,
      profile,
      variant: (cursors[kind] || 0) % fleetStyles(kind).length,
      width: def.w,
      length: def.l,
      outer: rng() < 0.45,
      speed: 0,
      yaw: 0,
      heading: 0,
      state: 'drive',
      planIn: 1 + rng() * 6,
      cruise: def.v * (0.88 + 0.2 * rng()) * profiles[profile].pace,
      braking: false,
      hazard: '',
      door: 0,
    };
    const localCommuter = openingCommuters < 13 && isMotorcycle(a);
    const openingCar = openingCars < 4 && ['car', 'suv', 'hatch'].includes(kind);
    if ((isMotorcycle(a) && localBikes < 59) || (['car', 'suv', 'hatch'].includes(kind) && localCars < 16)) {
      const route = commuteRoutes[(isMotorcycle(a) ? localBikes++ : localCars++) % commuteRoutes.length];
      if (route.size) a.commute = route;
    }
    const localRoute = a.commute ? [...a.commute.keys()] : null;
    let ok = false;
    for (let attempts = 0; attempts < 2500; attempts++) {
      let e = localCommuter || openingCar ? openingBlock[0] : localRoute ? localRoute[Math.floor(rng() * localRoute.length)] : randomEdge(rng, kind);
      if (attempts > 150 && kind === 'bus') e = randomEdge(rng, 'truck');
      setSegment(a, e, rng);
      a.d = a.length * 0.5 + rng() * Math.max(0, e.length - a.length);
      if (openingCar) {
        a.outer = openingCars % 2 === 0;
        a.offset = a.targetOffset = nextLane(a, e);
        a.d = scooterBox(e).back - a.length / 2 - 0.35 - Math.floor(openingCars / 2) * 8 - rng() * 1.25;
      }
      if (localCommuter) {
        const channels = scooterBox(e).channels;
        a.offset = a.targetOffset = channels[Math.floor(rng() * channels.length)];
      }
      poseOnRoad(a);
      const ahead = openingDistance(a.x);
      const atFrontage = !localCommuter || (openingCommuters < 6 ? ahead > 13 && ahead < 46 : ahead < -13);
      if (atFrontage && !markets.reserved(a) && admitSpawn(a, spawnCells)) {
        ok = true;
        break;
      }
    }
    if (!ok) throw new Error('No safe road slot for ' + kind);
    if (localCommuter) openingCommuters++;
    if (openingCar) openingCars++;
    cursors[kind] = (cursors[kind] || 0) + 1;
    if (a.service && a.d > a.service.at - 5) a.service.done = true;
    a.speed = a.cruise * (0.22 + rng() * 0.41);
    cars.push(a);
  }
  markets.registerDrivers(cars, setSegment, poseOnRoad, randomGenerator(seed ^ 0x4d41524b));
  const ambientPeople = walkers(rng, Math.min(310, Math.round(120 * networkScale)), markets);
  markets.trackWalkers(ambientPeople);
  markets.update(0, 0, roadTraffic, null);
  const people = [...ambientPeople, ...markets.people],
    actors = [...cars, ...people];
  function safeLane(a, candidate, clearance = 3) {
    if (markets.laneBlocked(a, candidate, clearance)) return false;
    if (intersectsFixture(a, a.edge, a.d, candidate, 5)) return false;
    if (
      activeRider &&
      Math.abs(candidate - a.offset) > 0.3 &&
      riderNeedsRoom(activeRider, roadPoint(a.edge, a.d + a.speed * 0.65, candidate), a.width * 0.5 + 0.65)
    )
      return false;
    for (const b of lanes[a.edge.id]) {
      if (
        b !== a &&
        Math.abs(a.d - b.d) < (a.length + b.length) * 0.5 + clearance &&
        Math.abs(b.offset - candidate) < (b.width + a.width) * 0.5 + 0.25
      )
        return false;
    }
    return true;
  }
  function chooseRidingPosition(a, box) {
    const traffic = lanes[a.edge.id];
    const pocket = time >= (a.nextPocket ?? 0) && (!box || a.d < box.back-5) && waitingPocket(a,traffic,safeLane);
    const target = pocket ? pocket.offset : pickMotorcycleGap(a, traffic, box, safeLane);
    a.waitingCar = pocket ? pocket.car : null;
    if (pocket) a.waitingSince = time;
    const changing = Math.abs(target - a.offset) > 0.64;
    if (changing && a.gapLeader === null) {
      const lead = traffic.find(b => b !== a && b.d > a.d && b.d - a.d < 14 &&
        Math.abs(b.offset - a.offset) < (a.width+b.width)/2+0.20 && b.speed < a.cruise*0.72);
      if (lead && Math.abs(target-lead.offset) > (a.width+lead.width)/2+0.18)
        a.gapLeader = lead;
    }
    a.targetOffset = target;
    if (box) a.filterChannel = target;
    a.filterReview = time + (box ? 0.61 : 1.45) + a.ridingStyle * 0.38;
  }
  function exitFree(a, exit = a.next) {
    for (const b of lanes[exit.id]) {
      if (
        b.d < a.length + b.length * 0.5 + 2 &&
        Math.min(Math.abs(b.offset - nextLane(a, exit)), Math.abs(b.targetOffset - nextLane(a, exit))) <
          (a.width + b.width) * 0.5 + 0.4
      )
        return false;
    }
    return true;
  }
  function drive(a, dt, player, difficulty) {
    const e = a.edge,
      traits = profiles[a.profile],
      base = VEHICLES[a.kind];
    const neighbours = roadsidePeople.get(Math.floor(a.x/14)*8192 + Math.floor(a.z/14));
    if (a.clearingNode !== undefined && (a.d > a.length * 0.5 + 0.7 || a.turn)) {
      claims[a.clearingNode].delete(a);
      a.clearingNode = undefined;
      a.reservedPath = undefined;
      if (safeLane(a, nextLane(a, e))) a.targetOffset = nextLane(a, e);
    }
    if (a.incidentUntil > time) {
      a.speed = 0;
      a.braking = true;
      a.lightDir = 2;
      a.state = 'incident';
      a.hazard = '事故回堵';
      return;
    }
    if (a.turn) {
      const c = a.turn;
      // A reservation lasts until the actor clears the conflict area.
      let targetSpeed = Math.min(a.cruise, a.rushExit ? 7.65 : 5.9), clearance = Infinity;
      if (player) {
        const dx = player.x - a.x, dz = player.z - a.z;
        const along = dx * Math.sin(a.heading) - dz * Math.cos(a.heading);
        const side = Math.abs(dx * Math.cos(a.heading) + dz * Math.sin(a.heading));
        if (along > 0 && along < a.length / 2 + 9 && side < a.width / 2 + 0.56) {
          clearance = Math.max(0, along - a.length / 2 - 0.9);
          targetSpeed = Math.min(targetSpeed, Math.sqrt(7 * clearance));
        }
      }
      for (const road of a.next.road === e.road ? [e.road] : [e.road, a.next.road]) {
        for (const p of pedestriansByRoad[road.id]) {
          const dx = p.x - a.x, dz = p.z - a.z;
          const along = dx * Math.sin(a.heading) - dz * Math.cos(a.heading);
          const side = Math.abs(dx * Math.cos(a.heading) + dz * Math.sin(a.heading));
          if (along <= 0 || along > a.length / 2 + 7 || side > a.width / 2 + 0.49) continue;
          clearance = Math.min(clearance, Math.max(0, along - a.length / 2 - 0.70));
          targetSpeed = Math.min(targetSpeed, Math.sqrt(7 * clearance));
        }
      }
      if (neighbours) for (const p of neighbours) {
        const dx = p.x-a.x, dz = p.z-a.z;
        const along = dx*Math.sin(a.heading)-dz*Math.cos(a.heading);
        const side = Math.abs(dx*Math.cos(a.heading)+dz*Math.sin(a.heading));
        if (along <= 0 || along > a.length/2+6 || side >= a.width/2+0.46) continue;
        clearance = Math.min(clearance,Math.max(0,along-a.length/2-0.54));
        targetSpeed = Math.min(targetSpeed,Math.sqrt(7*clearance));
      }
      a.braking = targetSpeed < a.speed - 0.2 || clearance < 0.12;
      a.speed = toward(a.speed, targetSpeed, (a.braking ? 5.8 : base.a) * dt);
      if (clearance < 0.03) a.speed = 0;
      c.t = Math.min(1, c.t + Math.min(a.speed * dt, clearance) / Math.max(c.len, 0.25));
      const p = bezier(c, c.t),
        tangent = bezier(c, Math.min(1, c.t + 0.005)),
        prev = bezier(c, Math.max(0, c.t - 0.005));
      a.x = p.x;
      a.z = p.z;
      a.heading = Math.atan2(tangent.x - prev.x, prev.z - tangent.z);
      if (c.t >= 1) {
        // Keep the reservation while the rear half still occupies the corner.
        a.clearingNode = e.to;
        const next = a.next;
        setSegment(a, next, rng, c.exitOffset);
        // The next claimant in this same tick must see the car that just left
        // the junction. This matters when a red queue starts at an exit.
        lanes[next.id].push(a);
        a.yaw = 0;
        poseOnRoad(a);
        counters.turns++;
      }
      return;
    }
    const rem = e.length - a.d, box = scooterBox(e), p = a.profile;
    const phase = signalState(e, time + timeOffset);
    const mobileMotor = isMotorcycle(a) && (e.road.width >= 6.2 || e.road.oneWay);
    if (mobileMotor && !a.claim && time >= a.fileReview) {
      a.fileTail = fileTailAhead(a, lanes[e.id]);
      a.fileReview = time + 0.24 + 0.14*a.ridingStyle;
    }
    if (a.waitingCar && (a.waitingCar.turn || a.waitingCar.edge !== e || a.waitingCar.speed > 2.25)) a.waitingCar = null;
    if (a.waitingCar && time - a.waitingSince > 7 + a.ridingStyle*4) {
      a.waitingCar = null;
      a.nextPocket = time+4;
    }
    if (mobileMotor && !a.waitingCar && !a.claim && a.clearingNode === undefined && a.d > 1 && time >= a.filterReview) {
      const queueBox = box && rem < 58 && (phase !== 'green' || a.filterChannel !== undefined ||
        lanes[e.id].some(b => b.d > a.d && b.speed < 1.7)) ? box : null;
      if (!queueBox || a.filterChannel === undefined || a.d < box.front - a.length/2 - stopInset(a,box) - 0.16)
        chooseRidingPosition(a, queueBox);
    }
    const filtering = a.filterChannel !== undefined;
    // A second delivery vehicle can stop beside a real car occupying the curb.
    if (
      !a.doubleTried &&
      !a.claim &&
      e.road.width >= 14 &&
      ['taxi', 'van', 'truck'].includes(a.kind) &&
      !a.service?.arrived
    ) {
      const parked = lanes[e.id].find(
        (b) =>
          b !== a &&
          b.service?.arrived &&
          !b.service.done &&
          !b.service.partner &&
          b.service.remaining > 1.1 &&
          b.d - a.d > 5 &&
          b.d - a.d < 32 &&
          b.offset > e.road.width * 0.3,
      );
      if (parked) {
        a.doubleTried = true;
        if (!riderNeedsRoom(player, parked, 3)) {
          // An occupied curb slot stays blocked while the delivery vehicle draws alongside.
          parked.service.remaining = Math.max(parked.service.remaining, 10.5);
          a.service = {
            at: parked.d,
            partner: parked,
            curb: parked.offset - (a.width + parked.width) * 0.5 - 0.5,
            remaining: 4.8,
            arrived: false,
            done: false,
          };
        }
      }
    }
    const service = a.service;
    if (service?.partner && !service.arrived && (service.partner.edge !== e || service.partner.speed > 1.5))
      service.partner = null;
    a.hazard = '';
    a.door = 0;
    a.planIn -= dt;
    a.lightDir = 0;
    if (rem < 18 && a.next.to === e.from) a.hazard = '車輛準備迴轉';
    let wanted = a.cruise * (1 + clamp(difficulty, 0, 1) * 0.13),
      state = 'drive',
      maxTravel = Infinity;
    function stopFor(gap, reason) {
      const clear = Math.max(0, gap);
      const available = Math.sqrt(2 * 3.5 * clear);
      if (available <= wanted) {
        wanted = available;
        state = reason;
      }
      maxTravel = Math.min(maxTravel, clear);
    }
    if (a.waitingCar) {
      const car = a.waitingCar;
      stopFor(car.d-a.d-(car.length+a.length)/2-0.74-0.55*a.ridingStyle,'follow');
    }
    const tail = a.fileTail;
    if (tail && !a.claim && !tail.turn && tail.edge === e && tail.d > a.d && Math.abs(tail.offset-a.offset) < 0.88)
      stopFor(tail.d-a.d-(tail.length+a.length)/2-7.7-1.4*a.ridingStyle,'follow');
    // At a corner a person can approach from a different named road; query their
    // actual footprint as well as the pedestrian signal on this approach.
    if (neighbours) for (const person of neighbours) {
      const dx=person.x-a.x, dz=person.z-a.z;
      const ahead=dx*e.dx+dz*e.dz, side=Math.abs(dx*e.rx+dz*e.rz);
      if (ahead>0 && ahead<a.length/2+9 && side<a.width/2+0.43+Math.abs(a.yaw)*a.length/2)
        stopFor(ahead-a.length/2-0.60,'yield');
    }
    if (service && !service.done && a.d > service.at - (a.length > 5 ? 36 : 27)) {
      const curb = service.curb ?? (e.road.width * 0.5 - a.width * 0.5 - 0.2);
      if (safeLane(a, curb) || service.arrived) a.targetOffset = curb;
      a.hazard = service.partner ? '外側並排臨停' : serviceAction[a.kind];
      a.lightDir = service.partner ? 2 : 1;
      if (!service.arrived && a.d >= service.at - 0.28) {
        service.arrived = true;
        counters.stops++;
        if (service.partner && distance(a, service.partner) < 4 && service.partner.speed < 1)
          counters.doubleParks++;
      }
      if (service.arrived) {
        wanted = 0;
        maxTravel = 0;
        state = 'curb';
        service.remaining -= dt;
        if (['car', 'hatch', 'suv', 'taxi'].includes(a.kind))
          a.door = clamp(Math.min((service.age ?? 0) * 1.1, service.remaining * 1.2), 0, 1);
        if ((service.age ?? 0) < 0.15 && riderNeedsRoom(player, a, a.width * 0.5 + 1.5)) a.door = 0;
        else service.age = (service.age ?? 0) + dt;
        if (service.remaining <= 0) {
          // Pull forwards along the kerb when a queue is holding the merge gap.
          service.done = true;
          service.merging = true;
          a.door = 0;
        }
      } else stopFor(service.at - a.d, 'approachCurb');
    } else if (service?.merging) {
      a.hazard = '車輛駛離路邊';
      if (safeLane(a, nextLane(a, e))) {
        a.targetOffset = nextLane(a, e);
        service.merging = false;
      }
    } else if (a.planIn <= 0 && !mobileMotor && !filtering && !a.claim && a.clearingNode === undefined) {
      a.planIn = 3 + rng() * 6;
      if (
        e.road.width >= 14 &&
        rem > 13 &&
        a.d > 8 &&
        a.kind !== 'bike' &&
        a.kind !== 'bus' &&
        rng() < (p === 'impatient' ? 0.86 : 0.37)
      ) {
        const next = laneOffset(e, a.kind, !a.outer);
        if (safeLane(a, next)) {
          a.outer = !a.outer;
          a.targetOffset = next;
          counters.laneChanges++;
        }
      }
    }
    if (e === workZone.edge && a.d > workZone.at - 20 && a.d < workZone.at + 7) {
      const inner = laneOffset(e, a.kind === 'bike' ? 'scooter' : a.kind, false);
      if (a.offset > inner + 0.3) {
        a.hazard = '施工縮道';
        if (safeLane(a, inner)) {
          a.targetOffset = inner;
          a.outer = false;
        } else stopFor(workZone.at - a.d - 7 - a.length * 0.5, 'roadworks');
      }
    }
    let lead = null,
      gap = Infinity;
    for (const other of lanes[e.id]) {
      const sideGap = Math.abs(other.offset - a.offset);
      const sweptWidth =
        (other.width + a.width) * 0.5 +
        Math.abs(other.yaw) * other.length * 0.5 +
        Math.abs(a.yaw) * a.length * 0.5 +
        0.16;
      if (other === a || other.d <= a.d || sideGap > sweptWidth) continue;
      const free = other.d - a.d - (other.length + a.length) * 0.5;
      if (free < gap) {
        gap = free;
        lead = other;
      }
    }
    if (a.incidentApproach && a.incidentApproach !== lead) a.incidentApproach = null;
    if (
      a.weave && !a.claim && a.clearingNode === undefined &&
      (a.weave.lead.edge !== e || a.d > a.weave.lead.d + (a.length + a.weave.lead.length) * 0.5 + 2)
    ) {
      if (safeLane(a, a.weave.home)) {
        a.targetOffset = a.weave.home;
        a.outer = a.targetOffset > e.road.width * 0.25;
        a.weave = null;
        if (a.kind !== 'bike') {
          a.hazard = '機車穿梭車流';
          counters.weaves++;
        }
      }
    }
    if (lead) {
      const followingGap = filtering && a.d > box.back - 2 && lead.speed < 1 ? 0.46 + 0.36*a.ridingStyle
        : mobileMotor ? traits.gap*(0.85+0.38*a.ridingStyle) : traits.gap;
      const free = gap - followingGap;
      stopFor(Math.max(0, free), 'follow');
      const follow = Math.max(0, lead.speed + (free - a.speed * traits.react) * 0.82);
      if (follow < wanted) {
        wanted = follow;
        state = 'follow';
      }
      // At walking speed a distracted driver can touch bumpers behind a stopped
      // vehicle. Both cars remain at the point of contact, then clear the lane.
      if (
        !a.incidentApproach &&
        (p === 'distracted' || p === 'impatient') &&
        a.width > 1 &&
        lead.width > 1 &&
        !a.claim &&
        !lead.claim &&
        gap < 3.2 &&
        gap > 0.25 &&
        lead.speed < 0.08 &&
        Math.abs(lead.offset - a.offset) < 0.4 &&
        (lead.state === 'follow' || lead.state === 'curb') &&
        rem > 10 &&
        time - lastIncident > 15 &&
        !riderNeedsRoom(player, a, 3)
      ) {
        a.incidentApproach = lead;
      }
      if (a.incidentApproach === lead) {
        if (lead.speed > 0.35 || gap > 3.5) a.incidentApproach = null;
        else {
          wanted = Math.min(0.8, Math.max(0, gap) * 2 + 0.1);
          maxTravel = Math.max(0, gap - 0.035);
          state = 'creep';
          if (gap < 0.085 && time - lastIncident > 15) {
            a.incidentUntil = lead.incidentUntil = time + 6.5;
            a.incidentApproach = null;
            lastIncident = time;
            counters.incidents++;
            wanted = 0;
            maxTravel = 0;
          }
        }
      }
      if (
        lead.speed < 1.5 &&
        e.road.width >= 14 &&
        a.d < e.length - 10 &&
        gap < 13 &&
        !(a.service?.arrived && !a.service.done) &&
        !a.incidentApproach && !mobileMotor && !filtering && !a.claim && a.clearingNode === undefined
      ) {
        const alt =
          a.kind === 'bike'
            ? Math.max(0.7, lead.offset - (lead.width + a.width) * 0.5 - 0.62)
            : laneOffset(e, a.kind, !a.outer);
        if (Math.abs(alt - lead.offset) > (lead.width + a.width) * 0.5 + 0.3 && safeLane(a, alt)) {
          if (Math.abs(a.targetOffset - alt) > 0.2) {
            counters.laneChanges++;
            if (isBike(a.kind) && !a.weave) {
              a.weave = { home: a.offset, lead };
              if (a.kind === 'bike') counters.bikeMerges++;
            }
          }
          a.targetOffset = alt;
          a.outer = alt > e.road.width * 0.25;
          if (isBike(a.kind)) a.hazard = a.kind === 'bike' ? '單車繞行' : '機車切入';
        }
      }
    }
    for (const barrier of furnitureOnEdge(e)) {
      const ahead = barrier.start - a.d - a.length / 2;
      if (ahead > 14 || barrier.end < a.d - a.length / 2 - 1) continue;
      const margin = a.width / 2 + Math.abs(a.yaw) * a.length / 2 + 0.24;
      if (a.targetOffset + margin > barrier.minOffset && a.targetOffset - margin < barrier.maxOffset) {
        const side = barrier.maxOffset > e.road.width * 0.4 ? -1 : 1;
        const target = side < 0 ? barrier.minOffset - margin - 0.25 : barrier.maxOffset + margin + 0.25;
        if (safeLane(a, target)) a.targetOffset = target;
      }
      if (a.offset + margin > barrier.minOffset && a.offset - margin < barrier.maxOffset)
        stopFor(ahead - 0.4, 'roadworks');
    }
    markets.yieldToActivity(a, safeLane, stopFor);
    const lateral = a.targetOffset - a.offset;
    if (filtering && a.d < box.back && Math.abs(lateral) > 0.38) a.hazard = '機車鑽行車縫';
    if (a.gapLeader) {
      const passed = a.gapLeader.edge === e && a.d - a.gapLeader.d > (a.length+a.gapLeader.length)/2+0.5;
      if (passed) { a.hazard = '機車穿梭車流'; counters.weaves++; }
      else if (Math.abs(lateral) > 0.4) a.hazard = '機車切入';
      if (passed || a.gapLeader.edge !== e) a.gapLeader = null;
    }
    if (Math.abs(lateral) > 0.42 && !a.hazard) a.hazard = '車輛變換車道';
    const turnSense = e.dx * a.next.dz - e.dz * a.next.dx;
    if (Math.abs(lateral) > 0.35) a.lightDir = Math.sign(lateral);
    if (rem < 16 && Math.abs(turnSense) > 0.35 && !a.noSignal) a.lightDir = Math.sign(turnSense);
    const alley = e.road.width < 9 && a.next.road.width >= 10;
    const atStop = rem - a.length * 0.5 - Math.min(5.1, e.length * 0.22);
    if (!a.claim && alley && rem < 15) {
      if (a.rushExit) a.hazard = '巷口車輛探出';
      else if (a.alleyWait < 0.75) {
        stopFor(atStop, 'alleyYield');
        if (atStop < 0.16 && a.speed < 0.6) a.alleyWait += dt;
      }
    }
    if (!a.claim && rem < 18 + a.length / 2) {
      if (!exitFree(a) && a.speed < 0.5) {
        a.blockedFor = (a.blockedFor || 0) + dt;
        if (a.blockedFor > 3.5) {
          const alternative = turnsFrom[e.to].find(
            (t) => t !== a.next && t.to !== e.from && exitFree(a, t) && (a.width < 2 || t.road.width >= 11),
          );
          if (alternative && !a.commute?.has(e)) {
            a.next = alternative;
            a.blockedFor = 0;
          }
        }
      } else a.blockedFor = 0;
      const occupied = claims[e.to];
      const riderAtConflict = riderNeedsRoom(player, nodes[e.to], e.end + 1);
      const canJump = phase === 'red' && a.jumpRed && !riderAtConflict && !filtering;
      // Amber allows a rider already too close to brake to clear the crossing.
      const allowed = phase === 'green' || (phase === 'amber' && rem < a.speed * 0.85 + 2) || canJump;
      const crossing = pedestriansByRoad[e.road.id].some((p) => {
        const dx = p.x - a.x, dz = p.z - a.z;
        const along = dx * e.dx + dz * e.dz, side = dx * e.rx + dz * e.rz;
        if (along < -0.5 || along > a.length / 2 + 9) return false;
        const future = side + (Math.sin(p.heading) * e.rx - Math.cos(p.heading) * e.rz) * p.walking * 1.3;
        const margin = a.width / 2 + 0.48;
        return Math.min(side, future) < margin && Math.max(side, future) > -margin;
      });
      const busy = occupied.size && [...occupied].some((b) => !compatibleApproaches(a, b));
      const yieldsLeft = turnSense < -0.35 && phase === 'green' && signalNodes.has(e.to) &&
        localPhase(e,time+timeOffset) < 5.2 && approaches[e.to].some(incoming =>
          e.dx*incoming.dx + e.dz*incoming.dz < -0.95 && lanes[incoming.id].some(b =>
            !b.turn && incoming.length-b.d < 14 && straightThrough(b)));
      const packedAhead = box && !isMotorcycle(a) && lanes[e.id].some(b => b.d > a.d && b.d > box.back &&
        b.filterChannel !== undefined && !b.turn && !b.claim && b.speed < 1.6);
      if (!allowed || busy || yieldsLeft || !exitFree(a) || crossing || packedAhead || (alley && a.rushExit && riderAtConflict)) {
        let line = box ? (isMotorcycle(a) ? box.front - stopInset(a,box) : box.back) : e.length - Math.min(5.1, e.length * 0.22);
        // Riders already in the box can roll towards the conflict point together
        // on green, then yield short of the turn or the zebra crossing as needed.
        if (box && filtering && phase === 'green' && !crossing && !riderAtConflict)
          line = e.length - 2.8;
        stopFor(line - a.d - a.length / 2, !allowed ? 'signal' : 'yield');
      } else if (
        !lead &&
        !(service?.arrived && !service.done) &&
        (!alley || a.rushExit || a.alleyWait >= 0.75) &&
        rem < 5 + a.length * 0.5
      ) {
        occupied.add(a);
        a.claim = true;
        a.targetOffset = a.offset;
        a.reservedPath = straightThrough(a)
          ? { incoming: e, exit: a.next, fromOffset: a.offset, toOffset: nextLane(a, a.next) } : null;
        if (canJump) {
          counters.redRuns++;
          a.jumpWarning = time + 1.4;
        }
      }
    }
    // Along a block, yield specifically to someone entering this lane. Traffic
    // on the far side can move until the pedestrian is about to reach it.
    for (const person of pedestriansByRoad[e.road.id]) {
      const dx = person.x - a.x,
        dz = person.z - a.z,
        ahead = dx * e.dx + dz * e.dz;
      if (ahead <= 0 || ahead > 22) continue;
      const side = dx * e.rx + dz * e.rz;
      const dest = person.points?.[(person.leg + 1) % person.points.length];
      const crossDir = dest ? Math.sign((dest.x - person.x) * e.rx + (dest.z - person.z) * e.rz)
        : Math.sin(person.heading) * e.rx - Math.cos(person.heading) * e.rz;
      const futureSide = side + crossDir * (person.walking ?? person.speed) * 1.15,
        margin = a.width * 0.5 + 0.42;
      if (Math.min(side, futureSide) < margin && Math.max(side, futureSide) > -margin)
        stopFor(ahead - a.length * 0.5 - 0.68, 'yield');
    }
    // Drivers brake for a rider directly in their forward corridor.
    if (player && !(service?.arrived && !service.done)) {
      const dx = player.x - a.x,
        dz = player.z - a.z,
        along = dx * e.dx + dz * e.dz,
        side = Math.abs(dx * e.rx + dz * e.rz);
      const envelope = a.width / 2 + 0.73 + Math.abs(Math.sin(a.yaw)) * a.length / 2;
      if (along > 0 && along < 14 && side < envelope)
        stopFor(along - a.length * 0.5 - 1.0, 'yieldRider');
    }
    if (a.state !== state) {
      if (state === 'signal') counters.redStops++;
      if (state === 'follow') counters.queues++;
    }
    if (a.speed > 4.3 && a.speed - wanted > 2.9 && !a.hardBraking) {
      a.hardBraking = true;
      a.hardUntil = time + 1.2;
      counters.hardBrakes++;
    } else if (wanted >= a.speed - 0.25) a.hardBraking = false;
    if (a.jumpWarning > time) a.hazard = '留意路口來車';
    else if (a.hardUntil > time && !a.hazard) a.hazard = '前車急煞';
    a.state = state;
    a.braking = wanted < a.speed - 0.3 || state === 'curb' || state === 'signal' || (wanted < 0.3 && a.speed < 0.5);
    a.speed = toward(a.speed, wanted, dt * (wanted < a.speed ? 5.8 : base.a));
    const step = Math.min(maxTravel, a.speed * dt);
    a.d = Math.min(e.length, a.d + step);
    if (maxTravel < 0.03) a.speed = 0;
    const maxYaw = Math.min(0.22, 0.72 / a.length);
    // A rider may paddle sideways at walking speed behind a stopped car.
    const sideSpeed = (filtering || mobileMotor) ? Math.min(1.5, 0.70 + 0.23 * a.speed) : Math.min(1.1, a.speed * Math.tan(maxYaw));
    let delta = toward(a.offset, a.targetOffset, dt * sideSpeed);
    if (delta !== a.offset && neighbours) for (const p of neighbours) {
      const dx=p.x-a.x, dz=p.z-a.z, along=dx*e.dx+dz*e.dz, side=dx*e.rx+dz*e.rz;
      if (Math.abs(along-step) < a.length/2+0.55 && Math.sign(delta-a.offset) === Math.sign(side) &&
          Math.abs(side-delta+a.offset) < a.width/2+0.49+Math.abs(a.yaw)*a.length/2) {
        delta = a.offset;
        break;
      }
    }
    if (player && delta !== a.offset) {
      const dx = player.x - a.x, dz = player.z - a.z;
      const side = dx * e.rx + dz * e.rz;
      if (Math.abs(dx * e.dx + dz * e.dz) < a.length / 2 + 1.05 &&
          Math.abs(side - (delta - a.offset)) < a.width / 2 + 0.75 && Math.sign(side) === Math.sign(delta - a.offset))
        delta = a.offset;
    }
    if (delta !== a.offset) {
      // Recheck the swept side throughout a merge; a neighbouring queue may
      // advance after the original lane-change decision.
      for (const other of lanes[e.id]) {
        if (other === a || Math.abs(a.d - other.d) > (a.length + other.length) * 0.5 + 0.4) continue;
        const side = Math.abs(delta - other.offset);
        const width =
          (a.width + other.width) * 0.5 +
          maxYaw * a.length * 0.5 +
          Math.abs(other.yaw) * other.length * 0.5 +
          0.1;
        if (side < width && side < Math.abs(a.offset - other.offset)) {
          delta = a.offset;
          break;
        }
      }
    }
    const yawGoal = clamp(Math.atan2(delta - a.offset, Math.max(step, 0.001)), -maxYaw, maxYaw);
    a.yaw = toward(a.yaw, yawGoal, dt * 0.9);
    a.offset = delta;
    poseOnRoad(a);
    if (a.d >= e.length - 0.001 && a.claim) {
      a.turn = makeTurn(a);
      a.state = 'turn';
      a.hazard = '';
      if (a.next.to === e.from) {
        a.hazard = '車輛迴轉';
        counters.uTurns++;
      } else if (alley && a.rushExit) {
        a.hazard = '巷口車輛駛出';
        counters.alleyEntries++;
      } else if (Math.abs(turnSense) > 0.4 && a.noSignal) {
        a.hazard = '前車突然轉彎';
        a.lightDir = 0;
        counters.silentTurns++;
      }
    }
  }
  function walk(p, dt, player) {
    p.age += dt;
    p.speed = 0;
    if (p.pause > 0) {
      p.pause -= dt;
      return;
    }
    const cross = p.leg === 1 || p.leg === 4;
    if (cross && !p.crossing) {
      const phase = signalState(p.edge, time + timeOffset);
      const clear = roadTraffic[p.edge.road.id].every((a) => {
        const dx = p.x - a.x,
          dz = p.z - a.z;
        // A stationary queue may leave a crossing gap, but its body is
        // still solid. Wait until the full cross-street strip is unobstructed.
        if (!a.turn && Math.abs(dx * p.edge.dx + dz * p.edge.dz) < a.length * 0.5 + 0.65) return false;
        return dx * dx + dz * dz > 64 || (a.speed < 0.6 && !a.turn);
      });
      if (p.jaywalk && riderNeedsRoom(player, p, p.edge.road.width + 2)) return;
      // Start a long boulevard crossing at the beginning of the walk phase.
      // Late arrivals wait for the next walk indication instead of blocking every green.
      if (!p.jaywalk && signalNodes.has(p.edge.to) &&
          (phase !== 'red' || localPhase(p.edge, time + timeOffset) > 16.8)) return;
      if (!clear) return;
      p.crossing = true;
      counters.crossings++;
    }
    if (p.detour && (p.detour.car.speed > 1.2 || distance(p.detour.car, p.detour.origin) > 0.75)) p.detour = null;
    const dest = p.detour?.points[0] ?? p.points[(p.leg + 1) % p.points.length],
      dx = dest.x - p.x,
      dz = dest.z - p.z,
      len = Math.hypot(dx, dz);
    const step = Math.min(len, p.walking * dt);
    p.speed = p.walking;
    p.hazard = p.crossing ? '行人穿越' : '';
    let reached = step >= len;
    if (len > 0.001) {
      const forwardX = dx / len, forwardZ = dz / len;
      const nearCars = [], bx = Math.floor(p.x / 9), bz = Math.floor(p.z / 9);
      for (let x = bx-1; x <= bx+1; x++) for (let z = bz-1; z <= bz+1; z++) {
        const cell = vehicleCells.get(x * 8192 + z);
        if (cell) for (const a of cell) {
          if (Math.abs(a.x-p.x) < a.length / 2 + 1.5 && Math.abs(a.z-p.z) < a.length / 2 + 1.5) nearCars.push(a);
        }
      }
      if (p.crossing && !p.detour) {
        const blocker = nearCars.find(car => {
          if (car.speed > 0.9) return false;
          const dx = p.x + forwardX * 0.42 - car.x, dz = p.z + forwardZ * 0.42 - car.z;
          return Math.abs(dx * Math.sin(car.heading) - dz * Math.cos(car.heading)) < car.length/2 + 0.41 &&
            Math.abs(dx * Math.cos(car.heading) + dz * Math.sin(car.heading)) < car.width/2 + 0.41;
        });
        if (blocker) {
          const sin = Math.sin(blocker.heading), cos = Math.cos(blocker.heading);
          const dx = p.x - blocker.x, dz = p.z - blocker.z;
          const along = Math.sign(dx * sin - dz * cos || 1) * (blocker.length/2 + 0.79);
          const side = Math.sign(dx * cos + dz * sin || 1) * (blocker.width/2 + 0.66);
          const points = [side,-side].map(offset => ({x:blocker.x + sin*along + cos*offset, z:blocker.z - cos*along + sin*offset}));
          p.detour = {car:blocker, origin:{x:blocker.x,z:blocker.z}, points};
          return;
        }
      }
      const neighbours = [], cx = Math.floor(p.x / 3), cz = Math.floor(p.z / 3);
      for (let x = cx-1; x <= cx+1; x++) for (let z = cz-1; z <= cz+1; z++) {
        const cell = pavementCells.get(x * 8192 + z);
        if (cell) for (const other of cell) {
          if (other !== p && Math.abs(other.x-p.x) < 1 && Math.abs(other.z-p.z) < 1) neighbours.push(other);
        }
      }
      function clear(x, z) {
        if (markets.propInPath(p.edge.road.id, x, z)) return false;
        for (const car of nearCars) {
          const dx = x-car.x, dz = z-car.z, sin = Math.sin(car.heading), cos = Math.cos(car.heading);
          if (Math.abs(dx*sin - dz*cos) < car.length/2 + 0.37 &&
              Math.abs(dx*cos + dz*sin) < car.width/2 + 0.37) return false;
        }
        return neighbours.every(b => (x-b.x)**2 + (z-b.z)**2 >= 0.54**2);
      }
      // An ongoing crossing still has to avoid late arrivals and stopped bumpers.
      // Try a shallow sidestep before walking along an occupied side.
      let moved = false;
      for (const [forward, right] of walkingDirections) {
        const vx = forwardX*forward - forwardZ*right, vz = forwardZ*forward + forwardX*right;
        const x = p.x + vx*step, z = p.z + vz*step;
        if (!clear(x,z)) continue;
        p.x = x;
        p.z = z;
        p.heading = Math.atan2(vx, -vz);
        if (right !== 0) reached = false;
        moved = true;
        break;
      }
      if (!moved) { p.speed = 0; return; }
    }
    if (reached) {
      if (p.detour) {
        p.detour.points.shift();
        if (!p.detour.points.length) p.detour = null;
        return;
      }
      p.leg = (p.leg + 1) % p.points.length;
      p.crossing = false;
      p.hazard = '';
      p.pause = 0.4 + rng() * 2.2;
    }
  }
  function tick(dt, player, difficulty = 0) {
    time += dt;
    activeRider = player;
    for (const lane of lanes) lane.length = 0;
    for (const group of roadTraffic) group.length = 0;
    for (const group of pedestriansByRoad) group.length = 0;
    for (const a of cars) {
      if (!a.turn) lanes[a.edge.id].push(a);
      roadTraffic[a.edge.road.id].push(a);
      if (a.turn && a.next.road !== a.edge.road) roadTraffic[a.next.road.id].push(a);
    }
    for (const p of people) { p.previousX = p.x; p.previousZ = p.z; }
    markets.update(dt, time, roadTraffic, player);
    for (const bin of pavementCells.values()) bin.length = 0;
    for (const bin of roadsidePeople.values()) bin.length = 0;
    for (const p of people) {
      const px=Math.floor(p.x/14), pz=Math.floor(p.z/14);
      for (let x=px-1;x<=px+1;x++) for(let z=pz-1;z<=pz+1;z++) {
        const key=x*8192+z;
        let bin=roadsidePeople.get(key);
        if (!bin) roadsidePeople.set(key,bin=[]);
        bin.push(p);
      }
      if (p.crossing) pedestriansByRoad[p.edge.road.id].push(p);
      const key = Math.floor(p.x / 3) * 8192 + Math.floor(p.z / 3);
      let bin = pavementCells.get(key);
      if (!bin) pavementCells.set(key, bin = []);
      bin.push(p);
    }
    for (const a of cars) drive(a, dt, player, difficulty);
    for (const bin of vehicleCells.values()) bin.length = 0;
    for (const a of cars) {
      const key = Math.floor(a.x/9)*8192 + Math.floor(a.z/9);
      let bin = vehicleCells.get(key);
      if (!bin) vehicleCells.set(key, bin = []);
      bin.push(a);
    }
    for (const p of ambientPeople) walk(p, dt, player);
    for (const p of people) {
      const travel = Math.hypot(p.x - p.previousX, p.z - p.previousZ);
      p.walkDistance = (p.walkDistance ?? 0) + travel;
      p.stepping = travel > 0.00001;
    }
  }
  function contacts(x, z) {
    const found = roadsideObstacles.filter((p) => Math.abs(p.x - x) < 4 && Math.abs(p.z - z) < 4);
    found.push(...furnitureContacts(x, z), ...markets.contacts(x, z));
    for (const a of actors) {
      if (Math.abs(a.x - x) > a.length + 3 || Math.abs(a.z - z) > a.length + 3) continue;
      const r = a.width * 0.49,
        extent = Math.max(0, a.length * 0.5 - r),
        segments = Math.max(1, Math.ceil((2 * extent) / Math.max(0.3, r * 1.15)));
      const dx = Math.sin(a.heading),
        dz = -Math.cos(a.heading);
      for (let i = 0; i <= segments; i++) {
        const f = extent * ((2 * i) / segments - 1);
        found.push({ id: a.id, x: a.x + dx * f, z: a.z + dz * f, r, kind: trafficNames[a.kind] });
        if (!extent) break;
      }
      if (a.door > 0.08) {
        const offset = doorPosition(a);
        found.push({ id: a.id, x: offset.x, z: offset.z, r: 0.32, kind: '開啟的車門' });
      }
    }
    return found;
  }
  function warning(x, z, heading) {
    let best = Infinity,
      text = '';
    for (const a of actors) {
      if (!a.hazard) continue;
      const dx = a.x - x,
        dz = a.z - z,
        d = Math.hypot(dx, dz);
      if (
        d > 24 ||
        d >= best ||
        (heading !== undefined && dx * Math.sin(heading) - dz * Math.cos(heading) < -2)
      )
        continue;
      best = d;
      text = a.hazard;
    }
    return text;
  }
  return {
    actors,
    marketState: markets.state,
    marketPlots: markets.plots,
    cars,
    people,
    counters,
    tick,
    contacts,
    warning,
    get time() {
      return time + timeOffset;
    },
  };
}
export function doorPosition(a) {
  const dx = Math.sin(a.heading),
    dz = -Math.cos(a.heading),
    rightX = -dz,
    rightZ = dx;
  const angle = a.door * 1.05,
    forward = a.length * 0.18 - 0.49 * Math.cos(angle),
    lateral = -a.width * 0.5 - 0.49 * Math.sin(angle);
  return {
    x: a.x + dx * forward + rightX * lateral,
    z: a.z + dz * forward + rightZ * lateral,
    yaw: -a.heading - angle,
  };
}
