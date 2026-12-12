// Optional deterministic audit. Run directly with Node, outside the fast unit suite.
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const help = `Usage: node scripts/traffic-audit.mjs [options]
  --levels IDS          Routes to compare, e.g. 5,6 (default 1,2,3,4,5).
  --baseline PATH       Compare a previous simulation.js and its matching sibling modules.
  --mode MODE           all (default), density, or overlap.
  --density-seeds N     Sample seeds 1 through N, default 8.
  --overlap-seeds N     Sample seeds 1 through N, default 12.
  --help                Print these options.

JSON goes to stdout. A current-build penetration makes the command exit with code 1.
Lives are restored and the time limit is disabled only for equal-distance sampling. These drives do not measure survival.
`;
const { values } = parseArgs({
  options: {
    baseline: { type: 'string' },
    levels: { type: 'string', default: '1,2,3,4,5' },
    mode: { type: 'string', default: 'all' },
    'density-seeds': { type: 'string', default: '8' },
    'overlap-seeds': { type: 'string', default: '12' },
    help: { type: 'boolean' },
  },
});
if (values.help) {
  console.log(help);
  process.exit(0);
}
if (!['all', 'density', 'overlap'].includes(values.mode))
  throw Error('Expected --mode all, density or overlap.');

function seedCount(option) {
  const n = Number(values[option]);
  if (!Number.isSafeInteger(n) || n < 1) throw Error('--' + option + ' must be a positive integer.');
  return n;
}

const levels = values.levels.split(',').map(Number);
if (!levels.every(id => Number.isInteger(id) && id >= 1 && id <= 6) || new Set(levels).size !== levels.length)
  throw Error('Use distinct level IDs between 1 and 6.');
const fps = 60;
const lookAhead = 120;
const densityInterval = 30;
const overlapInterval = 7;
const tolerance = 0.025;
const densitySeeds = seedCount('density-seeds');
const overlapSeeds = seedCount('overlap-seeds');
const vehicleTypes = new Set([
  'car',
  'suv',
  'van',
  'truck',
  'bus',
  'taxi',
  'scooter',
  'delivery',
  'bicycle',
  'ebike',
]);
const rounded = (n) => Number(n.toFixed(3));

function drive(sim, interval, steerToCenter, takeSample) {
  // Keep both versions on the road for a full 3 km of gridlock even when
  // coasting in this diagnostic would exceed the five-minute game timer.
  if (sim.level.timeLimit != null) sim.level = { ...sim.level, timeLimit: null };
  // A stalled or incomplete route must never silently become an equal-mileage sample.
  for (let tick = 0; tick < 25000 && sim.status === 'running'; tick++) {
    sim.player.lives = 3;
    const input = steerToCenter ? { steer: Math.max(-1, Math.min(1, (0.3 - sim.player.x) * 0.6)) } : {};
    sim.step(1 / fps, input);
    if (tick % interval === 0) takeSample();
  }
  if (sim.status !== 'won' || Math.abs(sim.player.z - sim.level.distance) > 0.001) {
    throw Error(
      `Incomplete audit drive: level ${sim.level.id}, seed ${sim.seed}, distance ${sim.player.z} m`,
    );
  }
}

function measureDensity(Simulation) {
  const byLevel = [];
  let totalRoadUsers = 0,
    totalEntities = 0,
    totalSamples = 0;
  for (const level of levels) {
    let samples = 0,
      vehicles = 0,
      walkers = 0,
      slowVehicles = 0,
      entities = 0,
      distanceM = 0,
      scheduled = 0,
      activated = 0,
      contacts = 0;
    for (let seed = 1; seed <= densitySeeds; seed++) {
      const sim = new Simulation(level, seed);
      if (sim.level.id !== level) throw Error('Simulation does not support level ' + level);
      const count = (kind) => {
        if (kind === 'scheduled') scheduled++;
        if (kind === 'active') activated++;
        if (kind === 'npcContact') contacts++;
      };
      // The constructor already scheduled the first horizon. Later records roll off the bounded ring.
      sim.log.forEach((entry) => count(entry.kind));
      const record = sim.record.bind(sim);
      sim.record = (kind, details) => {
        count(kind);
        return record(kind, details);
      };
      drive(sim, densityInterval, true, () => {
        samples++;
        for (const actor of sim.entities) {
          const ahead = actor.z - sim.player.z;
          if (ahead < 0 || ahead >= lookAhead) continue;
          entities++;
          if (actor.type === 'pedestrian') walkers++;
          if (!actor.eventId && !actor.fixed && vehicleTypes.has(actor.type)) {
            vehicles++;
            if (actor.speed < 2) slowVehicles++;
          }
        }
      });
      distanceM += sim.player.z;
    }
    byLevel.push({
      level,
      distanceM,
      samples,
      meanOrdinaryVehicles: rounded(vehicles / samples),
      meanPedestrians: rounded(walkers / samples),
      shareOfOrdinaryVehiclesBelow2mps: rounded(slowVehicles / vehicles),
      meanAllEntities: rounded(entities / samples),
      scheduled,
      activated,
      recordedNpcContacts: contacts,
    });
    totalRoadUsers += vehicles;
    totalEntities += entities;
    totalSamples += samples;
  }
  return {
    seedCount: densitySeeds,
    distanceM: byLevel.reduce((n, row) => n + row.distanceM, 0),
    samples: totalSamples,
    meanOrdinaryVehicles: rounded(totalRoadUsers / totalSamples),
    meanAllEntities: rounded(totalEntities / totalSamples),
    activated: byLevel.reduce((n, row) => n + row.activated, 0),
    byLevel,
  };
}

// OBB separating-axis check independent of the game's contact solver. Potholes are drive-over
// surface effects. The snapshot covers solid vehicle, pedestrian and prop bodies only.
function boundingBody(actor) {
  const s = Math.sin(actor.heading),
    c = Math.cos(actor.heading);
  const halfWidth = actor.width / 2,
    halfLength = actor.length / 2;
  const radiusX = Math.abs(c) * halfWidth + Math.abs(s) * halfLength;
  const radiusZ = Math.abs(s) * halfWidth + Math.abs(c) * halfLength;
  return {
    actor,
    s,
    c,
    halfWidth,
    halfLength,
    radiusX,
    minZ: actor.z - radiusZ,
    maxZ: actor.z + radiusZ,
  };
}
function radiusAlong(body, nx, nz) {
  return (
    Math.abs(body.c * nx - body.s * nz) * body.halfWidth +
    Math.abs(body.s * nx + body.c * nz) * body.halfLength
  );
}
function bodiesPenetrate(a, b) {
  const dx = b.actor.x - a.actor.x,
    dz = b.actor.z - a.actor.z;
  if (Math.abs(dx) >= a.radiusX + b.radiusX) return false;
  for (const [nx, nz] of [
    [a.c, -a.s],
    [a.s, a.c],
    [b.c, -b.s],
    [b.s, b.c],
  ]) {
    if (Math.abs(dx * nx + dz * nz) >= radiusAlong(a, nx, nz) + radiusAlong(b, nx, nz) - tolerance)
      return false;
  }
  return true;
}
function sampleOverlaps(sim, seen, examples) {
  const bodies = sim.entities.filter((a) => a.type !== 'pothole').map(boundingBody);
  bodies.sort((a, b) => a.minZ - b.minZ);
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length && bodies[j].minZ < a.maxZ; j++) {
      const b = bodies[j];
      if (!bodiesPenetrate(a, b)) continue;
      const ids = [a.actor.id, b.actor.id].sort((x, y) => x - y);
      const key = ids.join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      if (examples.length < 6) {
        examples.push({
          level: sim.level.id,
          seed: sim.seed,
          timeSeconds: rounded(sim.time),
          actors: [a.actor, b.actor].map(({ id, type, x, z, eventId, state }) => ({
            id,
            type,
            x: rounded(x),
            z: rounded(z),
            eventId,
            state,
          })),
        });
      }
    }
  }
}

function measureOverlaps(Simulation) {
  const byLevel = [],
    examples = [];
  for (const level of levels) {
    let distanceM = 0,
      samples = 0,
      penetratingPairs = 0;
    for (let seed = 1; seed <= overlapSeeds; seed++) {
      const sim = new Simulation(level, seed),
        seen = new Set();
      drive(sim, overlapInterval, levels.includes(6), () => {
        samples++;
        sampleOverlaps(sim, seen, examples);
      });
      distanceM += sim.player.z;
      penetratingPairs += seen.size;
    }
    byLevel.push({ level, distanceM, samples, penetratingPairs });
  }
  return {
    seedCount: overlapSeeds,
    distanceM: byLevel.reduce((n, row) => n + row.distanceM, 0),
    samples: byLevel.reduce((n, row) => n + row.samples, 0),
    penetratingPairs: byLevel.reduce((n, row) => n + row.penetratingPairs, 0),
    byLevel,
    examples,
  };
}

async function audit(url) {
  const { Simulation } = await import(url.href);
  const result = { module: fileURLToPath(url) };
  if (values.mode !== 'overlap') result.density = measureDensity(Simulation);
  if (values.mode !== 'density') result.overlap = measureOverlaps(Simulation);
  return result;
}

const result = {
  method: {
    levels,
    fps,
    firstSampleAfterStep: 1,
    seedStart: 1,
    lives: '每個模擬步將生命補至三顆，只用於等里程比較。',
    timeLimit: '僅在等里程取樣時停用倒數。',
    density: {
      sampleEverySteps: densityInterval,
      lookAheadM: lookAhead,
      steerTargetXM: 0.3,
      throttle: 0,
    },
    overlap: {
      sampleEverySteps: overlapInterval,
      penetrationToleranceM: tolerance,
      steer: levels.includes(6) ? undefined : 0,
      steerTargetXM: levels.includes(6) ? 0.3 : undefined,
      throttle: 0,
      countUnit:
        '每關每個種子的實體配對計一次，檢查取樣當下的車身、行人和固定障礙物。坑洞及另行展開的車門不在取樣範圍。',
    },
  },
  current: await audit(new URL('../src/simulation.js', import.meta.url)),
};
if (values.baseline) {
  result.baseline = await audit(pathToFileURL(resolve(values.baseline)));
  if (result.current.density) {
    const ratios = (current, previous) => ({
      meanOrdinaryVehicleRatio: previous.meanOrdinaryVehicles
        ? rounded(current.meanOrdinaryVehicles / previous.meanOrdinaryVehicles)
        : null,
      activatedEventRatio: previous.activated ? rounded(current.activated / previous.activated) : null,
    });
    const current = result.current.density,
      old = result.baseline.density;
    result.densityRatios = {
      ...ratios(current, old),
      byLevel: current.byLevel.map((row, i) => ({
        level: row.level,
        ...ratios(row, old.byLevel[i]),
      })),
    };
  }
}
console.log(JSON.stringify(result, null, 2));
if (result.current.overlap?.penetratingPairs > 0) process.exitCode = 1;
