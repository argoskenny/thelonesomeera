import { makeSimulation } from '../src/traffic-simulation.js';
import { nodes, spawn } from '../src/world.js';
import { openingApproach } from './queue-audit.mjs';

const seed = Number(process.argv[2] ?? 9);
const seconds = Number(process.argv[3] ?? 180);
const sampleHz = Number(process.argv[4] ?? 6);
const simHz = 60;
if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isInteger(sampleHz) || sampleHz <= 0 || simHz % sampleHz)
  throw new Error('Supply a positive duration and a positive sample frequency that divides 60');

const sim = makeSimulation(seed);
const intersection = nodes[openingApproach.to];
const report = {
  seed, seconds, sampleHz, participants: sim.actors.length, samples: 0,
  vehiclePairs: 0, openingVehiclePairs: 0, vehiclePedestrianPairs: 0, pedestrianPairs: 0,
  maximumVehicleDepth: 0, examples: [],
};

// The spatial grid only prunes distant pairs. Project both oriented body
// rectangles onto each of their two local axes to measure real penetration.
function overlap(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  if (Math.abs(dx) > a.radius + b.radius || Math.abs(dz) > a.radius + b.radius) return 0;
  const along = Math.abs(a.cos * b.cos + a.sin * b.sin);
  const side = Math.abs(a.cos * b.sin - a.sin * b.cos);
  return Math.min(
    (a.width + b.width * along + b.length * side) / 2 - Math.abs(dx * a.cos + dz * a.sin),
    (a.length + b.width * side + b.length * along) / 2 - Math.abs(dx * a.sin - dz * a.cos),
    (b.width + a.width * along + a.length * side) / 2 - Math.abs(dx * b.cos + dz * b.sin),
    (b.length + a.width * side + a.length * along) / 2 - Math.abs(dx * b.sin - dz * b.cos),
  );
}

function observe(a, b, frame) {
  const depth = overlap(a, b);
  if (depth <= 0) return;
  const people = Number(a.actor.kind === 'pedestrian') + Number(b.actor.kind === 'pedestrian');
  if (people === 0) report.maximumVehicleDepth = Math.max(report.maximumVehicleDepth, depth);
  if (depth <= 0.32) return;
  if (people === 2) {
    report.pedestrianPairs++;
    return;
  }
  if (people === 1) report.vehiclePedestrianPairs++;
  else {
    report.vehiclePairs++;
    if (Math.hypot(a.x - intersection.x, a.z - intersection.z) < 42) report.openingVehiclePairs++;
  }
  if (report.examples.length < 20) {
    report.examples.push({
      time: Number((frame / simHz).toFixed(2)), depth: Number(depth.toFixed(3)),
      pair: [a.actor, b.actor].map(actor => ({
        id: actor.id, kind: actor.kind, edge: actor.edge.id,
        state: actor.state ?? (actor.crossing ? 'crossing' : 'walking'), turning: !!actor.turn,
      })),
    });
  }
}

const bins = new Map();
for (let frame = 0; frame < seconds * simHz; frame++) {
  sim.tick(1 / simHz, spawn);
  if (frame % (simHz / sampleHz)) continue;
  report.samples++;
  bins.clear();
  for (const actor of sim.actors) {
    const body = {
      actor, x: actor.x, z: actor.z, width: actor.width, length: actor.length,
      cos: Math.cos(actor.heading), sin: Math.sin(actor.heading),
      radius: Math.hypot(actor.width, actor.length) / 2,
    };
    const x = Math.floor(body.x / 12), z = Math.floor(body.z / 12);
    for (let i = x - 1; i <= x + 1; i++) {
      for (let j = z - 1; j <= z + 1; j++) {
        const cell = bins.get(i * 8192 + j);
        if (cell) for (const other of cell) observe(body, other, frame);
      }
    }
    const key = x * 8192 + z;
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(body);
  }
}
report.maximumVehicleDepth = Number(report.maximumVehicleDepth.toFixed(3));
console.log(JSON.stringify(report, null, 2));
