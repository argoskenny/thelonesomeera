import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const seed = Number(process.argv[2] ?? 9);
const seconds = Number(process.argv[3] ?? 180);
const root = resolve(process.argv[4] ?? '.');
const { makeSimulation, edges } = await import(pathToFileURL(resolve(root, 'src/traffic-simulation.js')));
const { furnitureOnEdge } = await import(pathToFileURL(resolve(root, 'src/road-furniture.js')));
const { spawn } = await import(pathToFileURL(resolve(root, 'src/world.js')));
const sim = makeSimulation(seed);
const stoppedAndMoving = { stopped: (a) => a.speed < 1, moving: (a) => a.speed >= 1, all: () => true };
const output = {
  seed,
  seconds,
  hz: 30,
  sampleHz: 1,
  bandMetres: 0.65,
  maxGapMetres: 5.5,
  minimumGroup: 4,
  counts: {},
};
const currentRuns = new Map();

// The whole string has to fit in the same 65 cm strip. Allowing each pair its
// own tolerance would wrongly count an increasingly wide stagger as single file.
// Would an interior rider actually fit a full scooter-width further left/right,
// without sweeping through a neighbour, crossing the centreline or hitting an island?
function canFanOut(a, traffic) {
  const e = a.edge,
    half = e.road.width / 2;
  for (const sign of [-1, 1]) {
    const offset = a.offset + sign * (a.width + 0.32);
    const left = Math.min(a.offset, offset) - a.width / 2 - 0.18;
    const right = Math.max(a.offset, offset) + a.width / 2 + 0.18;
    if (left < (e.road.oneWay ? -half : 0) || right > half) continue;
    if (
      furnitureOnEdge(e).some(
        (s) =>
          a.d + a.length / 2 > s.start &&
          a.d - a.length / 2 < s.end &&
          left < s.maxOffset &&
          right > s.minOffset,
      )
    )
      continue;
    if (
      traffic.some(
        (b) =>
          b !== a &&
          Math.abs(b.d - a.d) < (a.length + b.length) / 2 + 0.32 &&
          left < b.offset + b.width / 2 &&
          right > b.offset - b.width / 2,
      )
    )
      continue;
    return true;
  }
  return false;
}
function longestString(riders, traffic, requireSpace) {
  let best = [];
  for (const anchor of riders) {
    const inStrip = riders.filter((b) => b.offset >= anchor.offset && b.offset <= anchor.offset + 0.65);
    let group = [];
    for (const b of inStrip) {
      const back = group.at(-1);
      if (back && b.d - back.d - (back.length + b.length) / 2 > 5.5) group = [];
      group.push(b);
      if (!requireSpace) {
        if (group.length > best.length) best = [...group];
        continue;
      }
      // A constrained rider can split an otherwise open string in two.
      for (let start = group.length - 4; start >= 0; start--) {
        const candidate = group.slice(start);
        if (!candidate.slice(1, -1).every((a) => canFanOut(a, traffic))) break;
        if (candidate.length > best.length) best = candidate;
      }
    }
  }
  return best;
}

const groups = edges.map(() => []);
for (let frame = 1; frame <= 30 * seconds; frame++) {
  sim.tick(1 / 30, spawn);
  if (frame % 30) continue;
  for (const group of groups) group.length = 0;
  for (const a of sim.cars) if (!a.turn) groups[a.edge.id].push(a);
  for (const e of edges) {
    const traffic = groups[e.id];
    const riders = traffic.filter((a) => a.width < 1 && a.kind !== 'bike').sort((a, b) => a.d - b.d);
    for (const [motion, accepts] of Object.entries({ ...stoppedAndMoving, withSpace: () => true })) {
      const roadType = e.road.width >= 10 ? 'boulevard' : 'narrow';
      const key = roadType + '-' + motion;
      const stats = (output.counts[key] ??= {
        maxRiders: 0,
        longStringEdgeSeconds: 0,
        persistentEdgeSeconds: 0,
        longestSeconds: 0,
        longestRoad: null,
        roads: {},
      });
      const row = longestString(riders.filter(accepts), traffic, motion === 'withSpace');
      stats.maxRiders = Math.max(stats.maxRiders, row.length);
      const runKey = key + '-' + e.id;
      if (row.length < 4) {
        currentRuns.delete(runKey);
        continue;
      }
      stats.longStringEdgeSeconds++;
      stats.roads[e.road.name] = (stats.roads[e.road.name] ?? 0) + 1;
      const previous = currentRuns.get(runKey);
      const shared = row.filter((a) => previous?.ids.has(a.id)).length;
      const duration = shared >= 3 ? previous.duration + 1 : 1;
      currentRuns.set(runKey, { duration, ids: new Set(row.map((a) => a.id)) });
      if (duration >= 3) stats.persistentEdgeSeconds += duration === 3 ? 3 : 1;
      if (duration > stats.longestSeconds) {
        stats.longestSeconds = duration;
        stats.longestRoad = e.road.name;
      }
    }
  }
}
console.log(JSON.stringify(output, null, 2));
