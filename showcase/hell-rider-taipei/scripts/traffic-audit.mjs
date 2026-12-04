import { makeSimulation } from '../src/traffic-simulation.js';
import { nodes, roads, spawn } from '../src/world.js';

// Reproduce the 15-minute traffic sample in docs/traffic.md.
const seed = Number(process.argv[2] ?? 9);
const simulation = makeSimulation(seed);
const previous = simulation.actors.map((a) => ({ x: a.x, z: a.z }));
const measures = {
  seed,
  seconds: 900,
  hz: 30,
  sampleIntervalSeconds: 1,
  turnsPer150Seconds: [],
  maximumStepMetres: 0,
  maximumQueuedOnSegment: 0,
  deepOverlapSamples: 0,
  incidentWithFollowingQueueSamples: 0,
  occupiedDoubleParkSamples: 0,
};
let lastTurns = 0;

const motorbikes = new Set(['scooter', 'retro', 'electric', 'delivery', 'moto']);
function category(kind) {
  if (kind === 'pedestrian') return 'pedestrians';
  if (kind === 'bike') return 'bicycles';
  return motorbikes.has(kind) ? 'motorcycles' : 'fourWheelers';
}
const categories = ['fourWheelers', 'motorcycles', 'bicycles', 'pedestrians'];
const zeros = () => Object.fromEntries(categories.map((key) => [key, 0]));
const initialCounts = zeros(),
  startAvenueCounts = zeros();
const styles = Object.fromEntries(categories.map((key) => [key, new Set()]));
for (const actor of simulation.actors) {
  const group = category(actor.kind);
  initialCounts[group]++;
  styles[group].add(actor.kind + '/' + actor.variant);
}
const riskCounters = [
  'redRuns',
  'uTurns',
  'silentTurns',
  'alleyEntries',
  'hardBrakes',
  'bikeMerges',
  'weaves',
  'doubleParks',
  'incidents',
];
const observedHazards = new Set([
  '留意路口來車',
  '車輛迴轉',
  '前車突然轉彎',
  '巷口車輛駛出',
  '前車急煞',
  '單車繞行',
  '機車穿梭車流',
  '機車切入',
  '外側並排臨停',
  '事故回堵',
]);
const surveyJunctions = [
  ['信義路五段', '市府路'],
  ['松壽路', '松仁路'],
  ['松高路', '松智路'],
].map((names) => {
  const node = nodes.find((n) =>
    names.every((name) => roads.some((r) => r.name === name && (r.a === n.id || r.b === n.id))),
  );
  if (!node) throw new Error('Unknown junction ' + names.join('/'));
  return { name: names.join(' / '), x: node.x, z: node.z, npcSamples: 0, riskEpisodes: 0, lastSeen: new Map() };
});
let samples = 0,
  jaywalkStarts = 0;
const crossingLastStep = new Set();
function observeCrossings() {
  for (const person of simulation.people) {
    if (!person.crossing || !person.jaywalk) {
      crossingLastStep.delete(person.id);
      continue;
    }
    if (!crossingLastStep.has(person.id)) {
      jaywalkStarts++;
      crossingLastStep.add(person.id);
    }
  }
}
function sampleStreets() {
  // Same street segments, real positions and sampling clock for every build.
  samples++;
  const forwardX = Math.sin(spawn.heading),
    forwardZ = -Math.cos(spawn.heading);
  for (const actor of simulation.actors) {
    const dx = actor.x - spawn.x,
      dz = actor.z - spawn.z;
    const along = dx * forwardX + dz * forwardZ,
      across = dx * forwardZ - dz * forwardX;
    if (along >= 0 && along <= 85 && Math.abs(across) <= 15) startAvenueCounts[category(actor.kind)]++;
    const hazardous = observedHazards.has(actor.hazard) || (actor.crossing && actor.jaywalk);
    for (const station of surveyJunctions) {
      if ((actor.x - station.x) ** 2 + (actor.z - station.z) ** 2 > 30 ** 2) continue;
      station.npcSamples++;
      if (!hazardous) continue;
      const last = station.lastSeen.get(actor.id) ?? -Infinity;
      if (samples - last > 5) station.riskEpisodes++;
      station.lastSeen.set(actor.id, samples);
    }
  }
}

function axes(a) {
  const c = Math.cos(a.heading),
    s = Math.sin(a.heading);
  return [
    [c, s],
    [s, -c],
  ];
}
function projectionRadius(a, axesOfCar, n) {
  const dot = (v) => Math.abs(v[0] * n[0] + v[1] * n[1]);
  return (dot(axesOfCar[0]) * a.width + dot(axesOfCar[1]) * a.length) * 0.5;
}
function overlapDepth(a, b) {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  if (Math.abs(dx) > 8 || Math.abs(dz) > 8) return 0;
  const aa = axes(a),
    bb = axes(b);
  let depth = Infinity;
  for (const n of [...aa, ...bb]) {
    const extent = projectionRadius(a, aa, n) + projectionRadius(b, bb, n);
    depth = Math.min(depth, extent - Math.abs(dx * n[0] + dz * n[1]));
  }
  return depth;
}
function sampleTraffic() {
  sampleStreets();
  const cars = simulation.cars;
  for (let j = 0; j < cars.length; j++) {
    for (let k = j + 1; k < cars.length; k++) {
      if (overlapDepth(cars[j], cars[k]) > 0.32) measures.deepOverlapSamples++;
    }
  }
  const stopped = cars.filter((a) => a.state === 'incident' && a.speed === 0);
  if (
    stopped.length > 1 &&
    cars.some((a) => a.state === 'follow' && stopped.some((b) => a.edge === b.edge && a.d < b.d))
  )
    measures.incidentWithFollowingQueueSamples++;
  const sideBySide = cars.some((a) => {
    const other = a.service?.partner;
    return (
      a.state === 'curb' &&
      other &&
      other.speed < 0.5 &&
      a.edge === other.edge &&
      Math.hypot(a.x - other.x, a.z - other.z) < 4
    );
  });
  if (sideBySide) measures.occupiedDoubleParkSamples++;
}
for (let frame = 0; frame < measures.seconds * measures.hz; frame++) {
  simulation.tick(1 / measures.hz, null, 0);
  observeCrossings();
  const queue = new Map();
  simulation.actors.forEach((a, i) => {
    const prev = previous[i];
    measures.maximumStepMetres = Math.max(measures.maximumStepMetres, Math.hypot(a.x - prev.x, a.z - prev.z));
    prev.x = a.x;
    prev.z = a.z;
    if (a.speed < 0.5 && ['follow', 'signal', 'yield'].includes(a.state)) {
      const count = (queue.get(a.edge.id) ?? 0) + 1;
      queue.set(a.edge.id, count);
      measures.maximumQueuedOnSegment = Math.max(measures.maximumQueuedOnSegment, count);
    }
  });
  if (frame % 30 === 0) sampleTraffic();
  if ((frame + 1) % 4500 === 0) {
    measures.turnsPer150Seconds.push(simulation.counters.turns - lastTurns);
    lastTurns = simulation.counters.turns;
  }
}
const round = (n) => Number(n.toFixed(2));
console.log(
  JSON.stringify(
    {
      ...measures,
      events: simulation.counters,
      jaywalkStarts,
      hazardousActions: riskCounters.reduce((sum, key) => sum + simulation.counters[key], jaywalkStarts),
      population: initialCounts,
      activeStyles: Object.fromEntries(categories.map((key) => [key, styles[key].size])),
      meanActorsAlongStartingAvenue: Object.fromEntries(
        categories.map((key) => [key, round(startAvenueCounts[key] / samples)]),
      ),
      junctions: surveyJunctions.map((j) => ({
        name: j.name,
        averageNearbyActors: round(j.npcSamples / samples),
        observedHazardEpisodes: j.riskEpisodes,
      })),
    },
    null,
    2,
  ),
);
