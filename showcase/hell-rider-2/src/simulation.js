import { MEDIANS, medianKind } from './medians.js';
import { sidewalkById } from './sidewalk.js';
import { doorPose, doorLength, doorThickness } from './car-door.js';
import { resolveTrafficContacts, restorePose, pedestrianThreat } from './traffic-contacts.js';
import { pickFleetModel } from './fleet.js';
import { crossingVariants, stageCrossing, stageExtra, prepareExtra, forecastExtra, moveExtra, finishExtra } from './extra-events.js';
import {
  LEVELS,
  EVENTS,
  ROAD_SEGMENT,
  ISLAND_SIZE,
  roadFeatureAt,
  islandAt,
  signalAt,
} from './levels.js';

const STEP = 1 / 60,
  START_SPEED = 11.6,
  MAX_SPEED = 19,
  MIN_SPEED = 5.2;
const PLAYER_W = 0.69,
  PLAYER_L = 1.66,
  SIGHT = 208;
export const MAX_LIVES = 3;
export const TICKET_INTERVAL = 2.5, TICKET_LIMIT = 5;
const HEALTH_INTERVAL = 300, HEALTH_WIDTH = 1.05, HEALTH_LENGTH = 0.65;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const approach = (value, target, amount) => value + clamp(target - value, -amount, amount);
const dimensions = {
  scooter: [0.78, 1.87, '機車'],
  delivery: [0.84, 1.98, '外送機車'],
  car: [1.74, 3.96, '轎車'],
  suv: [1.86, 4.28, '休旅車'],
  taxi: [1.78, 4.12, '計程車'],
  bus: [2.34, 8.35, '公車'],
  truck: [2.27, 6.9, '貨車'],
  van: [1.86, 4.75, '小貨車'],
  bicycle: [0.62, 1.72, '自行車'],
  ebike: [0.68, 1.82, '電動自行車'],
  pedestrian: [0.5, 0.47, '穿越中的行人'],
  cones: [0.5, 0.5, '施工錐筒'],
  barrier: [1.96, 0.55, '施工圍籬'],
  debris: [1.08, 0.9, '掉落物'],
  pothole: [1.35, 1.0, '坑洞'],
  island: [ISLAND_SIZE.width, ISLAND_SIZE.length, '中央安全島'],
};
const normalKinds = [
  ['scooter', 'scooter', 'delivery', 'car', 'van', 'bicycle', 'ebike', 'suv'],
  ['scooter', 'delivery', 'car', 'car', 'taxi', 'suv', 'bus', 'van'],
  ['scooter', 'delivery', 'car', 'suv', 'taxi', 'ebike', 'bicycle'],
  ['car', 'suv', 'car', 'van', 'bus', 'truck', 'scooter', 'delivery'],
  ['car', 'scooter', 'delivery', 'suv', 'taxi', 'truck', 'bus', 'van', 'ebike'],
  ['car', 'scooter', 'taxi', 'van', 'scooter', 'delivery', 'suv', 'bus', 'ebike', 'truck'],
];
const roadUsers = new Set([
  'car',
  'taxi',
  'suv',
  'van',
  'bus',
  'truck',
  'scooter',
  'delivery',
  'bicycle',
  'ebike',
]);
function seeded(value) {
  let state = 2166136261;
  for (const c of String(value)) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Broad phase for sight checks. The player is visible to ordinary traffic as well.
class TrafficGrid {
  constructor() {
    this.cells = new Map();
  }
  rebuild(actors, player) {
    this.cells.clear();
    for (const a of actors) this.insert(a);
    this.insert(player);
  }
  insert(a) {
    const key = Math.floor(a.z / 20);
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push(a);
  }
  around(z, r, fn) {
    for (let k = Math.floor((z - r) / 20); k <= Math.floor((z + r) / 20); k++) {
      const cell = this.cells.get(k);
      if (cell) for (const a of cell) fn(a);
    }
  }
}
function projectedSize(a, axis) {
  const s = Math.abs(Math.sin(a.heading)),
    c = Math.abs(Math.cos(a.heading));
  return axis === 'x' ? a.width * c + a.length * s : a.width * s + a.length * c;
}

// Continuous SAT for translating rectangles. The 60 Hz update bounds rotation per substep.
function sweptBody(px, pz, x, z, ax, az, bx, bz, heading, width, length) {
  const c = Math.cos(heading),
    s = Math.sin(heading);
  const dx = px - ax,
    dz = pz - az,
    vx = x - bx - dx,
    vz = z - bz - dz;
  let enter = 0,
    leave = 1;
  for (let i = 0; i < 4; i++) {
    const nx = i === 0 ? 1 : i === 1 ? 0 : i === 2 ? c : s;
    const nz = i === 0 ? 0 : i === 1 ? 1 : i === 2 ? -s : c;
    const radius =
      0.5 *
      (PLAYER_W * Math.abs(nx) +
        PLAYER_L * Math.abs(nz) +
        width * Math.abs(nx * c - nz * s) +
        length * Math.abs(nx * s + nz * c));
    const start = dx * nx + dz * nz,
      delta = vx * nx + vz * nz;
    if (Math.abs(delta) < 1e-7) {
      if (Math.abs(start) > radius) return false;
      continue;
    }
    const t0 = (-radius - start) / delta,
      t1 = (radius - start) / delta;
    enter = Math.max(enter, Math.min(t0, t1));
    leave = Math.min(leave, Math.max(t0, t1));
    if (enter > leave) return false;
  }
  return true;
}
function bodyContact(p, a) {
  if (sweptBody(p.prevX, p.prevZ, p.x, p.z, a.prevX, a.prevZ, a.x, a.z, a.heading, a.width, a.length))
    return true;
  if (!a.door && !a.prevDoor) return false;
  const old = doorPose(a.prevX, a.prevZ, a.prevHeading ?? a.heading, a.width, a.length, a.prevDoor ?? a.door);
  const next = doorPose(a.x, a.z, a.heading, a.width, a.length, a.door);
  return sweptBody(p.prevX, p.prevZ, p.x, p.z, old.x, old.z, next.x, next.z,
    next.angle, doorThickness, doorLength);

}
function spanFree(occupied, half) {
  let open = -half;
  for (const [low, high] of occupied.sort((a, b) => a[0] - b[0])) {
    if (low - open >= 1.6) return true;
    open = Math.max(open, high);
  }
  return half - open >= 1.6;
}

export class Simulation {
  constructor(levelId = 1, seed = 1, options = {}) {
    this.level = LEVELS.find((level) => level.id === Number(levelId?.id ?? levelId)) || LEVELS[0];
    this.seed = seed;
    this.random = seeded(seed);
    this.fleetRandom = seeded(seed + '/fleet');
    this.walkRandom = seeded(seed + '/sidewalk');
    this.pavement = [];
    this.walkerSerial = 0;
    this.crowdRandom = seeded(seed + '/pavement-crowd');
    this.crossingRandom = seeded(seed + '/crossing-variant');
    this.nextWalk = 28;
    this.status = 'running';
    this.lossReason = null;
    this.time = 0;
    this.remainder = 0;
    this.hits = 0;
    this.tickets = 0;
    this.wrongWayTime = 0;
    this.lastTicketAt = -Infinity;
    this.heals = 0;
    this.healthPickups = [];
    const pickupRandom = seeded(seed + '/health/' + this.level.id);
    for (let z = HEALTH_INTERVAL; z <= this.level.distance; z += HEALTH_INTERVAL) {
      const x = 1.2 + pickupRandom() * (this.level.roadHalfWidth - 2.4);
      this.healthPickups.push({ x, z });
    }
    this.nearMisses = 0;
    this.lastHit = '';
    this.player = {
      id: 0,
      type: 'player',
      x: this.level.roadHalfWidth * 0.43,
      z: 0,
      prevX: 0,
      prevZ: 0,
      vx: 0,
      lean: 0,
      speed: START_SPEED,
      lives: MAX_LIVES,
      invulnerable: 0,
      brakeTime: 0,
      width: PLAYER_W,
      length: PLAYER_L,
      heading: 0,
      dir: 1,
    };
    this.entities = [];
    this.groups = [];
    this.contacts = new Set();
    this.grid = new TrafficGrid();
    this.log = [];
    this.warning = null;
    this.serial = 0;
    this.cooldowns = {};
    this.forced = EVENTS[options?.event] ? options.event : null;
    this.nextAnchor = this.forced ? ROAD_SEGMENT : (this.level.id === 1 ? 2 : 1) * ROAD_SEGMENT;
    this.nextTrafficTime = 0;
    this.nextIsland = 0;
    this.schedule();
    for (let i = 0; i < this.level.trafficCap * 4; i++) {
      if (
        this.entities.filter((a) => !a.eventId && roadUsers.has(a.type)).length >= this.level.trafficCap
      )
        break;
      const z = 27 + ((i % this.level.trafficCap) * 175) / this.level.trafficCap + this.random() * 7;
      this.spawnTraffic(z, i % 2 === 1 ? -1 : 1, true);
    }
  }
  get remainingTime() {
    return this.level.timeLimit === null ? null : Math.max(0, this.level.timeLimit - this.time);
  }
  record(kind, details = {}) {
    this.log.push({ time: +this.time.toFixed(2), z: +this.player.z.toFixed(1), kind, ...details });
    if (this.log.length > 192) this.log.shift();
  }
  create(
    type,
    x,
    z,
    dir = 1,
    eventId = null,
    model = pickFleetModel(type, this.level.id, this.fleetRandom),
  ) {
    const width = model?.width ?? dimensions[type][0],
      length = model?.length ?? dimensions[type][1];
    const speed =
      type === 'bicycle' || type === 'ebike'
        ? 3 + this.random() * 2.6
        : 5.8 + this.random() * (this.level.id === 1 ? 3.3 : 6.1);
    const a = {
      id: ++this.serial,
      type,
      modelId: model?.id ?? null,
      modelName: model?.name ?? null,
      heldUntil: 0,
      x,
      z,
      prevX: x,
      prevZ: z,
      width,
      length,
      dir,
      heading: dir === 1 ? 0 : Math.PI,
      speed,
      cruise: speed,
      desired: speed,
      lane: x,
      home: x,
      state: 'cruise',
      braking: false,
      indicator: 0,
      door: 0,
      eventId,
      color: Math.floor(this.random() * 8),
      reaction: 0.18 + this.random() * 0.36,
      think: this.random() * 0.12,
      style: this.random(),
      waitTime: 0,
      signalHold: false,
      near: false,
      contacted: false,
      hitPlayer: false,
      fixed: false,
      script: null,
      drift: 0,
    };
    this.entities.push(a);
    return a;
  }
  spawnTraffic(z, dir, initial = false) {
    const h = this.level.roadHalfWidth,
      types = normalKinds[this.level.id - 1];
    const type = types[Math.floor(this.random() * types.length)];
    const inner = this.random() < (initial ? 0.5 : 0.53);
    let lane = inner ? 0.32 : 0.72;
    if (this.level.gridlock) lane = [0.34, 0.61, 0.87][Math.floor(this.random() * 3)];
    const x = dir * (h * lane + (this.random() - 0.5) * 0.44);
    const model = pickFleetModel(type, this.level.id, this.fleetRandom);
    const width = model?.width ?? dimensions[type][0],
      length = model?.length ?? dimensions[type][1];
    for (const a of this.entities) {
      if (
        Math.abs(a.x - x) < (projectedSize(a, 'x') + width) / 2 + 0.45 &&
        Math.abs(a.z - z) < (projectedSize(a, 'z') + length) / 2 + (this.level.gridlock ? 1.3 : 4.5)
      )
        return;
    }
    // Leave maneuvering room when traffic approaches a staged hazard.
    if (
      this.groups.some((g) => Math.abs(g.anchor - z) < 17 && Math.abs(g.escape - x) < (width + 2.0) / 2)
    )
      return;
    const a = this.create(type, x, z, dir, null, model);
    if (this.level.gridlock) {
      a.speed = a.desired = a.cruise = 1.8 + this.random() * 3.2;
    }
    if (dir === -1 && type !== 'bicycle' && type !== 'ebike') a.cruise += 1;
  }
  schedule() {
    const p = this.player,
      level = this.level;
    while (this.nextIsland < level.islands.length && level.islands[this.nextIsland] <= p.z + SIGHT) {
      const center = level.islands[this.nextIsland++];
      const refuge = this.create('island', 0, center);
      refuge.medianKind = medianKind(level.id, this.nextIsland - 1);
      Object.assign(refuge, MEDIANS[refuge.medianKind]);
      refuge.fixed = true;
      refuge.speed = 0;
      refuge.state = 'refuge';
    }
    const crowdAnchors = [];
    while (this.nextWalk <= p.z + SIGHT) {
      const z = this.nextWalk,
        dir = this.walkRandom() < 0.5 ? -1 : 1;
      const x = (this.walkRandom() < 0.5 ? -1 : 1) * (level.roadHalfWidth + 0.68);
      this.nextWalk += level.gridlock
        ? 12 + this.walkRandom() * 9
        : (level.id === 3 ? 13 : 29) + this.walkRandom() * 15;
      if (
        this.entities.some(
          (a) =>
            Math.abs(a.z - z) < projectedSize(a, 'z') / 2 + 2 &&
            Math.abs(a.x - x) < projectedSize(a, 'x') / 2 + 0.9,
        )
      )
        continue;
      const walker = this.create('pedestrian', x, z, dir);
      walker.sidewalk = true;
      walker.speed = walker.cruise = 0.75 + this.walkRandom() * 0.65;
      walker.state = 'walk';
      crowdAnchors.push({ x, z, spacing: this.nextWalk - z });
    }
    const slotsPerSegment = level.gridlock ? 6 : level.id === 1 ? 3 : 4;
    const spacing = this.forced ? ROAD_SEGMENT : ROAD_SEGMENT / slotsPerSegment;
    // Reserve hazard positions ahead of the incoming traffic queue. Traffic still
    // has to pass the same overlap and reachable-escape tests when the rider approaches.
    while (this.nextAnchor <= p.z + SIGHT + (level.gridlock ? 66 : 0) && this.nextAnchor < level.distance - 18) {
      const anchor = this.nextAnchor;
      this.nextAnchor += spacing;
      if (islandAt(anchor, level) !== null) continue;
      const feature = anchor % ROAD_SEGMENT === 0 ? roadFeatureAt(anchor, level) : 'street';
      let choices = Object.values(EVENTS).filter((e) => e.features.includes(feature));
      if (anchor % ROAD_SEGMENT !== 0)
        choices = choices.filter((e) => e.features.includes('street') && !['E08'].includes(e.id));
      if (this.forced) choices = choices.filter((e) => e.id === this.forced);
      else
        choices = choices.filter(
          (e) =>
            level.weights[Number(e.id.slice(1)) - 1] > 0 &&
            anchor - (this.cooldowns[e.id] ?? -999) >= e.cooldown * (level.gridlock ? 0.4 : 1),
        );
      if (choices.length === 0) continue;
      const weight = (e) => (this.forced ? 1 : level.weights[Number(e.id.slice(1)) - 1]);
      let ticket = this.random() * choices.reduce((sum, e) => sum + weight(e), 0);
      const event = choices.find((e) => (ticket -= weight(e)) <= 0) || choices[choices.length - 1];
      const escape = this.chooseEscape(anchor);
      if (escape === null) continue;
      if (!this.stage(event, anchor, escape)) continue;
      this.cooldowns[event.id] = anchor;
      // Keep the first route gentler and progressively shorten the gaps between encounters.
      const extra =
        level.id === 1
          ? 1 + (this.random() < 0.15 ? 1 : 0)
          : this.random() < [0, 0, 0.3, 0.48, 0.2, 0.2, 0][level.id]
            ? 1
            : 0;
      this.nextAnchor += extra * spacing;
    }
    // Place the two additional sidewalk users after reserving this section's hazards.
    for (const { x, z, spacing } of crowdAnchors) {
      this.addSidewalkWalker(-Math.sign(x), z + spacing * 0.27);
      this.addSidewalkWalker(Math.sign(x), z + spacing * 0.63);
    }
  }
  addSidewalkWalker(side, anchor) {
    const rng = this.crowdRandom;
    const model = pickFleetModel('sidewalk', this.level.id, rng);
    const x = side * (this.level.roadHalfWidth + 1.28 + rng() * 0.23);
    for (const offset of [0, 1.6, -1.6, 3.2, -3.2]) {
      const z = anchor + offset;
      if ([...this.entities, ...this.pavement].some(a =>
        Math.abs(a.x - x) < (projectedSize(a, 'x') + (model?.width ?? 0.5)) / 2 + 0.15 &&
        Math.abs(a.z - z) < (projectedSize(a, 'z') + (model?.length ?? 0.47)) / 2 + 0.35
      )) continue;
      const dir = rng() < 0.5 ? -1 : 1;
      this.pavement.push({
        id: --this.walkerSerial, type: 'pedestrian', sidewalk: true, x, z, dir,
        prevHeading: dir === 1 ? 0 : Math.PI, prevX: x, prevZ: z, door: 0, prevDoor: 0,
        heading: dir === 1 ? 0 : Math.PI, speed: 0, cruise: 0.75 + rng() * 0.65,
        width: model.width, length: model.length, modelId: model.id, color: model.paint,
        routine: sidewalkById.get(model.id), style: rng(), state: 'walk', heldUntil: 0,
      });
      return;
    }
  }
  updatePavement(dt) {
    const riders = this.grid, p = this.player;
    for (let i = this.pavement.length - 1; i >= 0; i--) {
      const a = this.pavement[i];
      if (a.z < p.z - 28 || a.z > p.z + SIGHT + 52) {
        this.pavement.splice(i, 1);
        continue;
      }
      a.prevX = a.x;
      a.prevZ = a.z;
      a.prevHeading = a.heading;
      if (a.heldUntil > this.time) continue;
      const r = a.routine;
      const active = (this.time + a.style * 13) % (r.walk + r.active) >= r.walk;
      a.state = active ? r.action : 'walk';
      a.speed = a.cruise * (active ? r.activePace : r.pace);
      a.z += a.dir * a.speed * dt;
      let danger = false;
      riders.around(a.z, 18, other => {
        if (!danger) danger = pedestrianThreat(a, other, dt) ||
          (Math.abs(other.x - a.x) < (projectedSize(other, 'x') + a.width) / 2 + 0.14 &&
           Math.abs(other.z - a.z) < (projectedSize(other, 'z') + a.length) / 2 + 0.25);
      });
      const blocked = this.pavement.some(b => b !== a && Math.abs(b.x-a.x) < (a.width+b.width)/2 + 0.1 &&
        (b.z-a.prevZ)*a.dir >= 0 && Math.abs(b.z-a.z) < (a.length+b.length)/2 + 0.3);
      if (danger || blocked) {
        a.z = a.prevZ;
        a.speed = 0;
        a.state = danger ? 'startled' : 'yieldTraffic';
        a.heldUntil = this.time + (danger ? 1.1 : 0.55);
        a.dir *= -1;
      }
      a.heading = a.dir === 1 ? 0 : Math.PI;
    }
  }
  chooseEscape(anchor) {
    const h = this.level.roadHalfWidth;
    // Check both sides: crossing and oncoming hazards can originate on either carriageway.
    const predicted = [];
    for (const a of this.entities) {
      const dz = anchor - this.player.z;
      const arrival = Math.max(0, dz / Math.max(this.player.speed, MIN_SPEED));
      if (Math.abs(a.z + Math.cos(a.heading) * a.speed * arrival - anchor) < a.length / 2 + 5) {
        const radius = projectedSize(a, 'x') / 2 + 0.35;
        predicted.push([a.x - radius, a.x + radius]);
      }
    }
    if (!spanFree(predicted, h - 0.4)) return null;
    for (let x = -h + 0.9; x < h - 0.6; x += 0.3) {
      if (predicted.every(([lo, hi]) => x + 0.7 < lo || x - 0.7 > hi)) return x;
    }
    return null;
  }
  stage(def, anchor, escape) {
    const h = this.level.roadHalfWidth;
    const g = {
      id: def.id,
      anchor,
      escape,
      phase: 'armed',
      t: 0,
      actors: [],
      everWarned: false,
      far: 0,
    };
    const put = (type, x, z = anchor, dir = 1) => {
      const a = this.create(type, x, z, dir, def.id);
      a.script = g;
      a.speed = 0;
      a.state = 'ready';
      a.startX = x;
      a.startZ = z;
      g.actors.push(a);
      return a;
    };
    const curb = h - 1.09,
      outer = h * 0.7,
      inner = h * 0.32;
    switch (def.id) {
      default:
        stageExtra(def.id, put, h, anchor);
        break;
      case 'E01':
        put('car', outer);
        break;
      case 'E02':
        put('scooter', outer);
        break;
      case 'E03':
        put('car', curb).fixed = true;
        break;
      case 'E04':
        put('scooter', inner, anchor, -1);
        break;
      case 'E05':
        put(this.random() < 0.5 ? 'ebike' : 'bicycle', h + 0.22);
        break;
      case 'E06':
        put('taxi', outer, anchor - 9);
        break;
      case 'E07':
        put('bus', inner + 0.35, anchor - 10);
        break;
      case 'E08':
        put('car', inner, anchor - 1);
        break;
      case 'E09':
        put('van', h - 2.97).fixed = true;
        put('car', curb, anchor + 0.85).fixed = true;
        break;
      case 'E10':
        put('pedestrian', h + 0.4).heading = -Math.PI / 2;
        break;
      case 'E11':
        put('car', h + 3.0).heading = -Math.PI / 2;
        break;
      case 'E12':
        put('barrier', h - 1.7).fixed = true;
        for (let i = 0; i < 3; i++) put('cones', h - 0.8 - i * 0.47, anchor - 7 + i * 2.15).fixed = true;
        break;
      case 'E13':
        put('van', h + 1.6).heading = -Math.PI / 2;
        break;
      case 'E14':
        put('car', outer);
        break;
      case 'E15':
        put('truck', inner, anchor - 7);
        break;
      case 'E16':
        put(this.random() < 0.52 ? 'pothole' : 'debris', inner + this.random() * (outer - inner)).fixed =
          true;
        break;
    }
    // A moving ambient actor may already have reached the new section. Discard the
    // staged group before it enters view if either body would start inside another.
    const occupied = g.actors.some((a) =>
      this.entities.some(
        (b) =>
          b !== a &&
          Math.abs(b.z - a.z) <
            (projectedSize(b, 'z') + projectedSize(a, 'z')) / 2 + (b.script === g ? 0 : 1) &&
          Math.abs(b.x - a.x) <
            (projectedSize(b, 'x') + projectedSize(a, 'x')) / 2 + (b.script === g ? 0 : 0.25),
      ),
    );
    if (occupied) {
      this.entities = this.entities.filter((a) => a.script !== g);
      return false;
    }
    if (['E01', 'E07', 'E14'].includes(def.id)) {
      const lead = g.actors[0];
      const followerX = def.id === 'E01' ? inner : lead.x;
      if (
        this.entities.every(
          (a) =>
            a === lead ||
            Math.abs(a.z - (lead.z - 13)) > projectedSize(a, 'z') / 2 + 3 ||
            Math.abs(a.x - followerX) > projectedSize(a, 'x') / 2 + 0.95,
        )
      ) {
        const follower = this.create('scooter', followerX, lead.z - 13, 1);
        follower.cruise = 8.3;
        follower.speed = 5.1;
      }
    }
    if (def.id === 'E10') {
      // One draw inside an already admitted E10 slot, sharing its cooldown and onset.
      const variant = crossingVariants[Math.floor(this.crossingRandom() * (crossingVariants.length + 1))];
      if (variant) {
        g.crossing = variant;
        stageCrossing(g.actors[0], variant);
      }
    }
    this.groups.push(g);
    this.record('scheduled', { id: g.id, anchor, escape: +escape.toFixed(2) });
    return true;
  }
  // Preview candidate maneuvers at their actual decision point. The sampler checks both
  // coasting and braking paths against oriented traffic bodies over time, including
  // the lateral space needed to reach a clear corridor from the player's current x.
  forecast(a, g, t) {
    let x = a.x,
      z = a.z,
      heading = a.heading,
      width = a.width;
    if (a.script !== g) {
      x += Math.sin(heading) * a.speed * t;
      z += Math.cos(heading) * a.speed * t;
      return [x, z, heading, width, a.length];
    }
    if (g.crossing || g.id >= 'E17') return forecastExtra(a, t);
    const h = this.level.roadHalfWidth,
      type = g.id;
    switch (type) {
      case 'E01':
        x = approach(x, h * 0.32, 1.9 * t);
        z += 5.6 * t;
        heading = -0.32;
        break;
      case 'E02':
        x = approach(x, h * 0.52 + Math.sin(t * 1.65) * 1.6 + Math.sin(t * 0.8) * 0.6, 3.1 * t);
        z += 6.6 * t;
        break;
      case 'E03':
        x -= 0.475;
        width += 0.95;
        break;
      case 'E04':
        z -= 9.8 * t;
        break;
      case 'E05':
        x = approach(x, h * 0.6, 1.48 * t);
        z += 2.25 * t;
        heading = -0.52;
        break;
      case 'E06':
      case 'E07':
        x = approach(x, h - width / 2 - 0.15, 1.75 * t);
        z += 3.9 * Math.min(2.45, t) - 0.75 * Math.min(2.45, t) ** 2;
        heading = 0;
        break;
      case 'E08': {
        const theta = Math.min(Math.PI, 0.9 * t);
        z += x * Math.sin(theta) - Math.max(0, t - Math.PI / 0.9) * 3.4;
        x *= Math.cos(theta);
        heading = -theta;
        break;
      }
      case 'E10':
        x -= 1.9 * t;
        break;
      case 'E11':
        x -= t < 0.94 ? 3.5 * t * t : 3.1 + (t - 0.94) * 6.6;
        break;
      case 'E13': {
        const theta = (Math.min(1, t / 2.5) * Math.PI) / 2;
        x -= 3.8 * Math.sin(theta);
        z += 3.8 * (1 - Math.cos(theta)) + Math.max(0, t - 2.5) * 4;
        heading = theta - Math.PI / 2;
        break;
      }
      case 'E14':
        z += Math.min(t, 0.62) * 3.7 - 3 * Math.min(t, 0.62) ** 2;
        break;
      case 'E15': {
        const theta = Math.min(Math.PI / 2, t * 0.49);
        x += 5.5 * (1 - Math.cos(theta)) + Math.max(0, t - Math.PI / 0.98) * 2.8;
        z += 5.5 * Math.sin(theta);
        heading = theta;
        break;
      }
    }
    return [x, z, heading, width, a.length];
  }
  canManeuver(g) {
    const p = this.player,
      h = this.level.roadHalfWidth - 0.5;
    const interval = 0.3,
      horizon = clamp((g.actors[0].z - p.z) / Math.max(MIN_SPEED, p.speed) + 0.65, 2.1, 4.2);
    const nearby = this.entities.filter(
      (a) => a.z > p.z - 12 && a.z < p.z + (p.speed + 13) * horizon + 8,
    );
    const frames = [];
    for (let t = 0; t <= horizon + 0.001; t += interval)
      frames.push(nearby.map((a) => this.forecast(a, g, t)));
    const targets = [p.x];
    for (let x = -h; x <= h; x += 0.75) targets.push(x);
    targets.sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x));
    for (const brake of [false, true]) {
      for (const target of targets) {
        let x = p.x,
          z = p.z,
          vx = p.vx,
          speed = p.speed,
          clear = true;
        for (let i = 1; i < frames.length && clear; i++) {
          const nextV = brake
            ? approach(speed, MIN_SPEED, (this.level.theme === 'rain' ? 3.9 : 5.8) * interval)
            : speed;
          const nextZ = z + (speed + nextV) * 0.5 * interval;
          const nextVx = approach(vx, clamp((target - x) / interval, -4.65, 4.65), 10.5 * interval);
          const nextX = clamp(x + (vx + nextVx) * 0.5 * interval, -h, h);
          for (let j = 0; j < nearby.length; j++) {
            const [bx, bz, angle, w, l] = frames[i][j];
            const [ax, az] = frames[i - 1][j];
            if (Math.min(az, bz) - nextZ > l + 1 || Math.max(az, bz) - z < -l - 1) continue;
            if (sweptBody(x, z, nextX, nextZ, ax, az, bx, bz, angle, w + 0.12, l + 0.12)) {
              clear = false;
              break;
            }
          }
          x = nextX;
          z = nextZ;
          vx = nextVx;
          speed = nextV;
        }
        if (clear) return true;
      }
    }
    return false;
  }
  cancelGroup(g) {
    g.phase = 'done';
    this.record('deferred', { id: g.id });
    for (const a of g.actors) {
      a.script = null;
      a.indicator = 0;
      a.braking = false;
      a.door = 0;
      if (a.type === 'pedestrian') {
        a.fixed = false;
        a.drift = 0;
        a.retreatSide = Math.sign(a.x) || 1;
        a.speed = 0;
        a.state = 'retreat';
      } else if (a.x > this.level.roadHalfWidth) {
        a.fixed = true;
        a.state = 'wait';
        a.speed = 0;
      } else if (a.fixed) {
        a.state = 'parked';
        a.speed = 0;
      } else {
        a.state = 'recover';
        a.think = 0;
        a.lane = a.x;
      }
    }
  }
  updateGroups(dt) {
    let closest = null;
    for (const g of this.groups) {
      if (g.phase === 'done') continue;
      const a = g.actors[0],
        gap = a.z - this.player.z;
      const closing = clamp(
        this.player.speed + (['E04', 'E17', 'E18', 'E19', 'E20', 'E33'].includes(g.id) ? 9 : 0),
        MIN_SPEED,
        MAX_SPEED + 11,
      );
      const warnDistance = clamp(closing * 4.5 + 5, 35, 110);
      const actDistance = clamp(closing * (g.id === 'E10' ? 2.25 : 2.75) + 3, 21, 80);
      if (g.phase === 'armed' && gap > warnDistance) {
        // Road users already roll towards the event in the distance. Junction maneuvers
        // and stops retain their position even when the player takes a slow approach.
        if (['E01', 'E02', 'E14'].includes(g.id)) {
          a.speed = 2.7;
          a.z += a.speed * dt;
          a.state = 'cruise';
        } else if (g.id === 'E04') {
          a.speed = 4.1;
          a.z -= a.speed * dt;
          a.state = 'oncoming';
        } else if (['E06', 'E07', 'E08', 'E15'].includes(g.id)) {
          const holdLine = g.anchor - (g.id === 'E15' ? 8 : g.id === 'E08' ? 3 : 8);
          a.speed = clamp(holdLine - a.z, 0, 2.2);
          a.z += a.speed * dt;
          a.state = 'approach';
        }
      }
      if (g.phase === 'armed' && gap <= warnDistance) {
        g.phase = 'warning';
        g.t = 0;
        g.everWarned = true;
        this.record('warning', { id: g.id, gap: +gap.toFixed(1) });
      }
      if (g.phase === 'warning') {
        g.t += dt;
        this.prepare(g, dt);
        const legalCrossing = g.id === 'E11' && signalAt(g.anchor, this.time, this.level) !== 'green';
        if (gap / closing < 1.5) {
          this.cancelGroup(g);
        } else if (
          gap <= actDistance &&
          !legalCrossing &&
          g.t >= 0.55 &&
          this.time >= (g.nextCheck ?? 0)
        ) {
          if (this.canManeuver(g)) {
            g.phase = 'active';
            g.t = 0;
            for (const actor of g.actors) {
              actor.startX = actor.x;
              actor.startZ = actor.z;
            }
            this.record('active', { id: g.id, gap: +gap.toFixed(1) });
          } else {
            g.nextCheck = this.time + 0.35;
          }
        }
      }
      if (g.phase === 'active') {
        g.t += dt;
        this.maneuver(g, dt);
        if (g.t >= EVENTS[g.id].duration) this.finishGroup(g);
      }
      if (gap < -20 || (g.id === 'E11' && g.phase === 'warning' && gap < -3)) {
        if (g.phase === 'warning' || g.phase === 'armed') this.cancelGroup(g);
        else if (g.phase !== 'done') this.finishGroup(g);
      }
      if (
        (g.phase === 'active' || g.phase === 'warning') &&
        gap >= -2 &&
        (!closest || gap < closest.distance)
      ) {
        closest = {
          id: g.id,
          name: g.crossing?.name ?? EVENTS[g.id].name,
          cue: g.crossing?.cue ?? EVENTS[g.id].cue,
          distance: Math.max(0, Math.round(gap)),
        };
      }
    }
    const nextIsland = this.level.islands.find((center) => center >= this.player.z - 1);
    const islandGap = nextIsland === undefined ? Infinity : nextIsland - this.player.z -
      MEDIANS[medianKind(this.level.id, this.level.islands.indexOf(nextIsland))].length / 2;
    if (islandGap <= this.player.speed * 4 + 5 && (!closest || islandGap < closest.distance)) {
      closest = {
        id: 'island',
        name: '中央安全島',
        cue: '前方中央安全島，留意分流標線',
        distance: Math.max(0, Math.round(islandGap)),
      };
    }
    this.warning = closest;
  }
  prepare(g, dt) {
    if (g.crossing || g.id >= 'E17') return prepareExtra(g, dt);
    const a = g.actors[0];
    if (g.id === 'E04') {
      a.speed = 5;
      a.z -= a.speed * dt;
      a.state = 'oncoming';
      return;
    }
    if (['E01', 'E02', 'E06', 'E07', 'E08', 'E14', 'E15'].includes(g.id)) {
      a.speed = approach(a.speed, 3.7, dt * 2.0);
      if (['E06', 'E07', 'E08', 'E15'].includes(g.id)) {
        const stop = g.anchor - (g.id === 'E15' ? 5.5 : g.id === 'E08' ? 1 : 4.8);
        a.speed = Math.min(a.speed, Math.max(0, (stop - a.z) * 1.8));
      }
      a.z += a.speed * dt;
      a.state = 'approach';
    }
    if (['E01', 'E08', 'E13'].includes(g.id)) a.indicator = -1;
    if (['E06', 'E07', 'E15'].includes(g.id)) a.indicator = 1;
    if (['E03', 'E09', 'E14'].includes(g.id)) a.braking = true;
  }
  maneuver(g, dt) {
    if (g.crossing || g.id >= 'E17') return moveExtra(g, dt);
    const a = g.actors[0],
      t = g.t,
      h = this.level.roadHalfWidth;
    const slide = (x, speed, rate, state) => {
      const old = a.x;
      a.x = approach(a.x, x, rate * dt);
      a.z += speed * dt;
      a.speed = speed;
      a.heading = clamp(Math.atan2((a.x - old) / dt, Math.max(2, speed)), -0.48, 0.48);
      a.state = state;
    };
    switch (g.id) {
      case 'E01':
        slide(h * 0.32, 5.6, 1.9, 'change');
        break;
      case 'E02': {
        const offset = Math.sin(t * 1.65) * 1.6 + Math.sin(t * 0.8) * 0.6;
        slide(h * 0.52 + offset, 6.6, 3.1, 'weave');
        break;
      }
      case 'E03':
        a.door = clamp(Math.min(t * 2.1, (EVENTS.E03.duration - t) * 1.6), 0, 1);
        a.state = 'door';
        break;
      case 'E04':
        a.state = 'wrongWay';
        a.speed = 9.8;
        a.z -= a.speed * dt;
        break;
      case 'E05':
        slide(h * 0.6, 2.25, 1.48, 'merge');
        break;
      case 'E06':
      case 'E07': {
        const parked = t > 2.45 && t < EVENTS[g.id].duration - 1.1;
        const exit = t >= EVENTS[g.id].duration - 1.1;
        const speed = parked
          ? 0
          : exit
            ? (t - EVENTS[g.id].duration + 1.1) * 2
            : Math.max(0, 3.9 - t * 1.5);
        slide(
          exit ? h * 0.69 : h - a.width / 2 - 0.15,
          speed,
          exit ? 1.25 : 1.75,
          parked ? 'dwell' : exit ? 'depart' : 'pullIn',
        );
        if (parked) a.heading = 0;
        a.braking = !exit;
        a.indicator = exit ? -1 : 1;
        break;
      }
      case 'E08': {
        const theta = Math.min(Math.PI, t * 0.9),
          radius = a.startX;
        a.x = a.startX - radius * (1 - Math.cos(theta));
        a.z = a.startZ + radius * Math.sin(theta) - Math.max(0, t - Math.PI / 0.9) * 3.4;
        a.heading = -theta;
        a.speed = 3.4;
        a.state = 'uTurn';
        break;
      }
      case 'E09':
        a.state = 'parked';
        a.braking = true;
        break;
      case 'E10':
        a.x -= 1.9 * dt;
        a.speed = 1.9;
        a.heading = -Math.PI / 2;
        a.state = 'cross';
        break;
      case 'E11':
        a.speed = approach(a.speed, 6.6, dt * 7);
        a.x -= a.speed * dt;
        a.heading = -Math.PI / 2;
        a.state = 'cross';
        break;
      case 'E12':
      case 'E16':
        a.state = 'obstacle';
        break;
      case 'E13': {
        const theta = (clamp(t / 2.5, 0, 1) * Math.PI) / 2,
          radius = 3.8;
        a.x = a.startX - radius * Math.sin(theta);
        a.z = a.startZ + radius * (1 - Math.cos(theta)) + Math.max(0, t - 2.5) * 4;
        a.heading = theta - Math.PI / 2;
        a.speed = t <= 2.5 ? (radius * Math.PI) / 5 : 4;
        a.state = 'turn';
        break;
      }
      case 'E14':
        a.speed = t < 0.7 ? Math.max(0, 3.7 - t * 6) : t < 3.2 ? 0 : (t - 3.2) * 1.6;
        a.z += a.speed * dt;
        a.braking = t < 3.2;
        a.state = a.speed < 0.1 ? 'stopped' : 'brake';
        break;
      case 'E15': {
        const radius = 5.5,
          theta = Math.min(Math.PI / 2, t * 0.49);
        a.x = a.startX + radius * (1 - Math.cos(theta)) + Math.max(0, t - Math.PI / 0.98) * 2.8;
        a.z = a.startZ + radius * Math.sin(theta);
        a.heading = theta;
        a.speed = 2.8;
        a.state = 'turn';
        break;
      }
    }
  }
  finishGroup(g) {
    g.phase = 'done';
    this.record('complete', { id: g.id });
    if (g.crossing || g.id >= 'E17') return finishExtra(g);
    for (const a of g.actors) {
      a.script = null;
      a.door = 0;
      a.indicator = 0;
      a.braking = false;
      if (['E10', 'E11', 'E15'].includes(g.id)) {
        // Finish crossing outside the curb before alley occlusion/recycling.
        a.drift = g.id === 'E15' ? 1 : -1;
        a.state = 'exit';
        a.speed = g.id === 'E10' ? 1.9 : g.id === 'E11' ? 6.6 : 2.8;
      } else if (a.fixed) {
        a.state = 'parked';
        a.speed = 0;
      } else {
        if (g.id === 'E04' || g.id === 'E08') a.dir = -1;
        a.lane = a.x;
        a.home = a.x;
        a.desired = a.cruise;
        a.think = 0;
        a.state = 'recover';
      }
    }
  }
  sense(a) {
    const dir = a.dir,
      h = this.level.roadHalfWidth;
    let target = a.cruise,
      leader = null,
      best = 31;
    this.grid.around(a.z, 36, (b) => {
      if (a === b) return;
      const dz = (b.z - a.z) * dir;
      if (dz <= 0 || Math.abs(b.x - a.x) > (projectedSize(b, 'x') + a.width) / 2 + 0.29) return;
      const gap = dz - (projectedSize(b, 'z') + a.length) / 2;
      if (gap < best) {
        best = gap;
        leader = b;
      }
    });
    a.state = 'cruise';
    a.indicator = 0;
    let mustStop = false;
    const stopLook = 4 + (a.speed * a.speed) / 8 + 1.4 * a.speed;
    // A stop line is 8 m from a junction center in either direction.
    const base = Math.round(a.z / ROAD_SEGMENT);
    for (let offset = -1; offset <= 1; offset++) {
      const center = (base + offset) * ROAD_SEGMENT;
      if (roadFeatureAt(center, this.level) !== 'intersection') continue;
      const gap = (center - a.z) * dir - 8 - a.length / 2;
      if (gap < -0.25 || gap > stopLook) continue;
      const light = signalAt(center, this.time, this.level);
      if (light === 'red' || (light === 'amber' && gap > a.speed * 0.85)) {
        target = Math.min(target, Math.sqrt(6 * Math.max(0, gap - 0.65)), Math.max(0, gap - 0.3) * 1.4);
        a.state = gap < 1.2 ? 'waitSignal' : 'brake';
        mustStop = true;
      }
    }
    a.signalHold = mustStop;
    if (leader) {
      a.signalHold ||= Boolean(leader.signalHold && best < 15);
      const leadForward = Math.max(0, Math.cos(leader.heading) * leader.speed * dir);
      const gapTarget = 2 + a.speed * (0.68 + a.style * 0.37);
      if (best < gapTarget + 8) {
        target = Math.min(
          target,
          Math.max(0, leadForward + (best - gapTarget) * 0.62),
          Math.max(0, best - 0.85) * 1.9,
        );
        if (!mustStop) a.state = best <= 2 ? 'queue' : 'follow';
      }
      // Bypass immobile obstructions only when the adjacent same-direction lane is free.
      const stationary = leader.fixed || ['dwell', 'pullIn', 'parked'].includes(leader.state);
      if (best < 15 && best > -0.1 && (stationary || a.waitTime > 2.8) && !a.signalHold) {
        const candidates = [dir * h * (Math.abs(leader.x) > h * 0.52 ? 0.3 : 0.74)];
        // In gridlock the curb and centreline stay available to filtering two-wheelers.
        if (a.waitTime > 2.8 && !this.level.gridlock)
          candidates.push(dir * (a.width / 2 + 0.4), dir * (h - a.width / 2 - 0.35));
        for (const candidate of candidates) {
          if (Math.abs(candidate - leader.x) < (leader.width + a.width) / 2 + 0.25) continue;
          let clear = true;
          this.grid.around(a.z, 14, (b) => {
            if (
              b !== a &&
              Math.abs(b.z - a.z) < (b.length + a.length) / 2 + 3 &&
              Math.abs(b.x - candidate) < (b.width + a.width) / 2 + 0.35
            )
              clear = false;
          });
          if (clear) {
            a.lane = candidate;
            a.indicator = Math.sign(candidate - a.x);
            a.state = 'bypass';
            break;
          }
        }
      }
    }
    // Steer away from the refuge before reaching it, including while bypassing a stopped vehicle.
    for (const island of this.entities) {
      if (island.type !== 'island') continue;
      const gap = (island.z - a.z) * dir;
      if (gap >= 36 || gap <= -(island.length + a.length)) continue;
      const clearance = (island.width + a.width) / 2 + 1.12;
      a.lane = dir * Math.max(clearance, a.lane * dir);
    }
    a.desired = target;
  }
  normal(a, dt) {
    if (a.heldUntil > this.time) return;
    if (a.type === 'pedestrian' && (a.sidewalk || a.retreatSide)) {
      if (a.retreatSide) {
        const goal = a.retreatSide * (this.level.roadHalfWidth + 0.68);
        a.speed = 1.9;
        a.heading = (Math.sign(goal - a.x) * Math.PI) / 2;
        a.state = 'retreat';
        a.x = approach(a.x, goal, a.speed * dt);
        if (a.x === goal) {
          a.sidewalk = true;
          a.retreatSide = 0;
          a.drift = 0;
        }
      } else {
        a.state = 'walk';
        a.speed = Math.min(a.cruise, 1.45);
        a.z += a.dir * a.speed * dt;
        a.heading = a.dir === 1 ? 0 : Math.PI;
      }
      return;
    }
    if (a.drift) {
      if (a.type === 'pedestrian') a.speed = 1.9;
      a.x += a.drift * a.speed * dt;
      return;
    }
    if (a.fixed || !roadUsers.has(a.type)) return;
    a.think -= dt;
    if (a.think <= 0) {
      this.sense(a);
      a.think = a.reaction;
    }
    a.braking = a.desired < a.speed - 0.5 || ['waitSignal', 'queue'].includes(a.state);
    a.waitTime = a.speed < 0.65 && !a.signalHold ? a.waitTime + dt : 0;
    const prev = a.x;
    a.speed = approach(a.speed, a.desired, (a.desired < a.speed ? 5.9 : 1.75) * dt);
    a.x = approach(a.x, a.lane, dt * 1.56);
    const dz = a.speed * a.dir;
    a.z += dz * dt;
    const facing = a.dir === 1 ? 0 : Math.PI;
    const lateral = (a.x - prev) / dt;
    const desiredYaw = facing + a.dir * clamp(Math.atan2(lateral, Math.max(2, a.speed)), -0.52, 0.52);
    const turn = Math.atan2(Math.sin(desiredYaw - a.heading), Math.cos(desiredYaw - a.heading));
    a.heading += clamp(turn, -dt * 1.4, dt * 1.4);
  }
  playerMove(dt, input) {
    const p = this.player;
    p.prevX = p.x;
    p.prevZ = p.z;
    const steer = clamp(Number(input.steer) || 0, -1, 1),
      throttle = clamp(Number(input.throttle) || 0, -1, 1);
    const rain = this.level.theme === 'rain';
    const target =
      throttle > 0
        ? START_SPEED + (MAX_SPEED - START_SPEED) * throttle
        : START_SPEED + (START_SPEED - MIN_SPEED) * throttle;
    p.brakeTime = Math.max(0, p.brakeTime - dt);
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    const acceleration = target < p.speed ? (rain ? 3.9 : 5.8) : throttle > 0 ? 3.1 : 1.95;
    if (p.brakeTime <= 0) p.speed = approach(p.speed, target, acceleration * dt);
    const steerMax = (rain ? 4.65 : 5.45) * (0.87 + (0.13 * p.speed) / START_SPEED);
    p.vx = approach(p.vx, steer * steerMax, (rain ? 10.5 : 16) * dt);
    const bound = this.level.roadHalfWidth - PLAYER_W / 2 - 0.13;
    p.x = clamp(p.x + p.vx * dt, -bound, bound);
    if (Math.abs(p.x) >= bound) p.vx = 0;
    p.lean = approach(p.lean, clamp(p.vx / steerMax, -1, 1), dt * 5.6);
    p.z += p.speed * dt;
  }
  collectHealth() {
    const p = this.player;
    // Keep the next reachable pickup at the head, including when a ride skips past a marker.
    while (this.healthPickups.length && this.healthPickups[0].z < p.prevZ - 10)
      this.healthPickups.shift();
    const item = this.healthPickups[0];
    if (!item || p.lives >= MAX_LIVES || item.z - p.z > (PLAYER_L + HEALTH_LENGTH) / 2) return;
    if (!sweptBody(p.prevX, p.prevZ, p.x, p.z, item.x, item.z, item.x, item.z, 0, HEALTH_WIDTH, HEALTH_LENGTH))
      return;
    this.healthPickups.shift();
    p.lives++;
    this.heals++;
    this.record('heal', { milestone: item.z, lives: p.lives });
  }
  refugeContact(a) {
    const p = this.player;
    const tip = a.length / 2 + PLAYER_L / 2 - Math.abs(p.z - a.z);
    if (tip < 0) return false;
    // The island tapers at both ends. Glide down the entered side without losing all
    // forward momentum, including when the player keeps steering into a side face.
    const edge = PLAYER_W / 2 + (a.width / 2) * clamp(tip / (a.taper ?? ISLAND_SIZE.taper), 0, 1);
    if (Math.abs(p.x) >= edge && p.prevX * p.x >= 0) return false;
    const side = Math.sign(p.prevX) || Math.sign(p.x) || 1;
    p.x = side * (edge + 0.006);
    if (p.vx * side < 0) p.vx = 0;
    return true;
  }
  collisions() {
    const p = this.player;
    for (const a of this.entities) {
      if (
        Math.abs(a.z - p.z) > Math.max(7, a.length * 0.65 + PLAYER_L) ||
        Math.abs(a.x - p.x) > Math.max(a.width, a.length) * 0.6 + 1.5
      ) {
        this.contacts.delete(a.id);
        continue;
      }
      const touching = a.type === 'island' ? this.refugeContact(a) : bodyContact(p, a);
      if (touching) {
        if (!this.contacts.has(a.id)) {
          a.contacted = true;
          if (a.type === 'pedestrian') this.startleWalker(a);
          if (a.type === 'pothole') {
            p.speed = Math.max(MIN_SPEED, p.speed * 0.67);
            p.brakeTime = 0.48;
            this.record('slow', { id: a.eventId, type: a.type });
          } else if (p.invulnerable <= 0 && !a.hitPlayer) {
            // A slowed rider can catch the same braking vehicle again. Charge this encounter once.
            a.hitPlayer = true;
            p.lives--;
            p.invulnerable = 1.35;
            p.brakeTime = 0.55;
            p.speed = Math.max(MIN_SPEED, p.speed * 0.58);
            this.hits++;
            this.lastHit = (a.eventId ? (a.crossingName ?? EVENTS[a.eventId].name) + ' · ' : '') + dimensions[a.type][2];
            this.record('collision', { actor: a.id, id: a.eventId, type: a.type, lives: p.lives });
            if (p.lives === 0) {
              this.status = 'lost';
              this.lossReason = 'collision';
              return;
            }
          }
        }
        this.contacts.add(a.id);
      } else {
        this.contacts.delete(a.id);
        if (
          !a.near &&
          !a.contacted &&
          a.prevZ >= p.prevZ &&
          a.z < p.z &&
          p.x > 0 &&
          a.dir === 1 &&
          roadUsers.has(a.type) &&
          Math.abs(a.x - p.x) < (projectedSize(a, 'x') + PLAYER_W) / 2 + 0.66
        ) {
          this.nearMisses++;
          a.near = true;
          this.record('nearMiss', { actor: a.id });
        }
      }
    }
  }
  startleWalker(walker) {
    if (walker.script) this.cancelGroup(walker.script);
    walker.fixed = false;
    walker.drift = 0;
    walker.retreatSide = Math.sign(walker.x) || 1;
    walker.state = 'startled';
    walker.speed = 0;
    walker.heldUntil = this.time + 1.4;
  }
  stopAtIncident(a, b) {
    // Pedestrians meeting on the pavement give way without triggering a traffic
    // incident or cancelling a nearby driver's maneuver.
    if ((a.routine || b.routine) && a.sidewalk && b.sidewalk) {
      const yielding = a.routine ? a : b;
      yielding.state = 'yieldTraffic';
      yielding.speed = 0;
      if (yielding.heldUntil <= this.time) yielding.dir = yielding.z < (yielding === a ? b.z : a.z) ? -1 : 1;
      yielding.heldUntil = this.time + 0.55;
      return;
    }
    const newlyStopped = a.heldUntil <= this.time && b.heldUntil <= this.time;
    if (newlyStopped) {
      for (const walker of this.pavement) {
        if (Math.min(Math.hypot(walker.x-a.x,walker.z-a.z), Math.hypot(walker.x-b.x,walker.z-b.z)) < 3.4) {
          walker.state = 'startled';
          walker.heldUntil = this.time + 1.4;
          walker.speed = 0;
        }
      }
      this.record('npcContact', { actors: [a.id, b.id], types: [a.type, b.type] });
      this.grid.around(a.z, 8, (walker) => {
        if (
          walker.type === 'pedestrian' &&
          walker !== a &&
          walker !== b &&
          walker.heldUntil <= this.time &&
          Math.min(
            Math.hypot(walker.x - a.x, walker.z - a.z),
            Math.hypot(walker.x - b.x, walker.z - b.z),
          ) < 3.4
        )
          this.startleWalker(walker);
      });
    }
    for (const [actor, other] of [
      [a, b],
      [b, a],
    ]) {
      if (actor.script) this.cancelGroup(actor.script);
      if (actor.type === 'pedestrian') {
        this.startleWalker(actor);
      } else if (roadUsers.has(actor.type) && !actor.fixed) {
        actor.dir = Math.cos(actor.heading) < 0 ? -1 : 1;
        actor.lane =
          actor.dir *
          this.level.roadHalfWidth *
          (Math.abs(other.x) > this.level.roadHalfWidth * 0.5 ? 0.32 : 0.72);
        actor.drift = 0;
        actor.state = 'incidentStop';
        actor.think = 0;
      } else {
        if (!roadUsers.has(actor.type)) {
          actor.fixed = true;
          actor.speed = 0;
          actor.state = 'obstacle';
        }
        continue;
      }
      actor.heldUntil = Math.max(actor.heldUntil, this.time + 1.4 + (actor.id % 5) * 0.15);
      actor.braking = true;
      actor.speed = 0;
      actor.desired = 0;
    }
  }
  pedestrianReactions(dt) {
    for (const a of this.entities) {
      if (
        a.type !== 'pedestrian' ||
        a.fixed ||
        a.heldUntil > this.time ||
        (a.x === a.prevX && a.z === a.prevZ)
      )
        continue;
      let danger = false;
      this.grid.around(a.z, 30, (b) => {
        if (!danger) danger = pedestrianThreat(a, b, dt);
      });
      if (danger) {
        restorePose(a);
        a.extraTime = a.prevExtraTime;
        a.state = 'yieldTraffic';
        a.speed = 0;
      }
    }
  }
  checkWrongWay() {
    const p = this.player;
    if (p.x >= 0) {
      this.wrongWayTime = 0;
      return;
    }
    // Count only the fraction of the crossing tick spent beyond the centre line.
    const fraction = p.prevX > 0 ? -p.x / (p.prevX - p.x) : 1;
    this.wrongWayTime += STEP * fraction;
    if (this.wrongWayTime < TICKET_INTERVAL - 1e-9) return;
    this.wrongWayTime = Math.max(0, this.wrongWayTime - TICKET_INTERVAL);
    this.tickets++;
    this.lastTicketAt = this.time;
    this.record('ticket', { count: this.tickets });
    if (this.tickets === TICKET_LIMIT) {
      this.status = 'lost';
      this.lossReason = 'tickets';
    }
  }
  tick(input) {
    const p = this.player;
    this.time += STEP;
    if (this.level.timeLimit !== null && this.time >= this.level.timeLimit - 1e-8)
      this.time = this.level.timeLimit;
    this.playerMove(STEP, input);
    for (const a of this.entities) {
      a.prevX = a.x;
      a.prevZ = a.z;
      a.prevHeading = a.heading;
      a.prevDoor = a.door;
      a.prevExtraTime = a.extraTime;
    }
    this.grid.rebuild(this.entities, p);
    this.updateGroups(STEP);
    for (const a of this.entities) if (!a.script) this.normal(a, STEP);
    this.pedestrianReactions(STEP);
    this.updatePavement(STEP);
    resolveTrafficContacts([...this.entities, ...this.pavement], (a, b) => this.stopAtIncident(a, b));
    this.collisions();
    if (this.status === 'running') this.checkWrongWay();
    if (this.status === 'lost') {
      p.z = Math.min(p.z, this.level.distance);
      return;
    }
    this.collectHealth();
    if (p.z >= this.level.distance) {
      p.z = this.level.distance;
      this.status = 'won';
      this.record('finish', { lives: p.lives });
      return;
    }
    if (this.remainingTime === 0) {
      this.status = 'lost';
      this.lossReason = 'timeout';
      this.record('timeout');
      return;
    }
    // Cull off-road traffic after it has crossed the visible sidewalk or passed the camera.
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const a = this.entities[i];
      if (
        a.z < p.z - 28 ||
        a.z > p.z + SIGHT + (this.level.gridlock ? 110 : 52) ||
        (a.drift && Math.abs(a.x) > this.level.roadHalfWidth + 7.5)
      ) {
        this.contacts.delete(a.id);
        this.entities.splice(i, 1);
      }
    }
    this.groups = this.groups.filter((g) => g.phase !== 'done' || g.anchor > p.z - 25);
    this.schedule();
    if (this.time >= this.nextTrafficTime) {
      const count = this.entities.reduce(
        (n, a) => n + (!a.eventId && a.z >= p.z && roadUsers.has(a.type) ? 1 : 0),
        0,
      );
      if (count < this.level.trafficCap) {
        const dir = this.random() < 0.56 ? -1 : 1;
        this.spawnTraffic(p.z + SIGHT - 22 + this.random() * 65, dir);
      }
      this.nextTrafficTime = this.time + (this.level.gridlock ? 0.065 : 0.225);
    }
  }
  step(dt, input = {}) {
    if (this.status !== 'running' || !Number.isFinite(dt) || dt <= 0) return this.status;
    this.remainder += Math.min(0.2, dt);
    while (this.remainder >= STEP - 1e-10 && this.status === 'running') {
      this.remainder -= STEP;
      this.tick(input);
    }
    return this.status;
  }
}
