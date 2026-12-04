import { pathToFileURL } from 'node:url';
import { edges, makeSimulation, signalState, scooterBox } from '../src/traffic-simulation.js';
import { nodes, spawn } from '../src/world.js';

const motorcycle = (a) => a.width < 1 && a.kind !== 'bike';
export const openingApproach = edges.find(e => e.road.name === '信義路五段' && e.dx > 0 &&
  nodes[e.from].x < spawn.x && nodes[e.to].x > spawn.x);
const round = (value) => Math.round(value * 100) / 100;

// Use world-space order and motion, independent of the NPCs' claimed intentions.
// A whole motorcycle must pass a whole car on the same approach during this red.
export function sampleQueues(seed = 9, cycles = 6, hz = 60, player = spawn) {
  if (!Number.isInteger(cycles) || cycles < 1 || ![30, 60].includes(hz)) throw new Error('Use a positive cycle count and 30 or 60 Hz');
  const sim = makeSimulation(seed), edge = openingApproach, box = scooterBox(edge);
  let prevPhase, red, releases, elapsed = 0;
  const records = [];
  while (records.length < cycles || releases) {
    sim.tick(1 / hz, player);
    elapsed += 1 / hz;
    const phase = signalState(edge, sim.time);
    const near = sim.cars.filter(a => a.edge === edge && !a.turn && a.d > edge.length - 62);
    const bikes = near.filter(motorcycle), cars = near.filter(a => a.width >= 1);
    if (phase === 'red') {
      if (prevPhase !== 'red') red = { start: elapsed, behind: new Map(), passed: new Map() };
      for (const a of bikes) {
        if (!red.behind.has(a.id)) red.behind.set(a.id, new Set());
        for (const b of cars) {
          if (b.speed <= 2 && a.d + a.length / 2 < b.d - b.length / 2) red.behind.get(a.id).add(b.id);
          if (red.behind.get(a.id).has(b.id) && a.d - a.length / 2 > b.d + b.length / 2) {
            if (!red.passed.has(a.id)) red.passed.set(a.id, new Set());
            red.passed.get(a.id).add(b.id);
          }
        }
      }
    }
    if (phase === 'green' && prevPhase === 'red' && elapsed - red.start > 12 && records.length < cycles) {
      const waiting = bikes.filter(a => a.speed < 0.6 && a.d - a.length / 2 >= box.back - 0.01 &&
        a.d + a.length / 2 <= box.front + 0.01 && a.offset - a.width / 2 >= box.left && a.offset + a.width / 2 <= box.right);
      const front = Math.max(-Infinity, ...waiting.map(a => a.d));
      const row = waiting.filter(a => front - a.d < 1.2);
      const record = {
        greenAt: round(elapsed), gathered: waiting.length, sameRow: row.length,
        distinctCarsPassed: new Set([...red.passed.values()].flatMap(s => [...s])).size,
        completePasses: [...red.passed.values()].reduce((sum, s) => sum + s.size, 0),
        mostCarsPassedByOne: Math.max(0, ...[...red.passed.values()].map(s => s.size)),
        starts: [], crossed: 0, startSpread: null, ridersAfter1p75: [],
      };
      records.push(record);
      releases = { record, at: elapsed, observed: false,
        row: row.map(a => ({ a, d: a.d, x: a.x, z: a.z, started: false })) };
    }
    if (releases) {
      const { record, row, at } = releases;
      for (const tracked of row) {
        const { a, d } = tracked;
        if (!tracked.started && (a.speed >= 0.8 && (a.edge !== edge || a.d - d >= 0.12))) {
          record.starts.push(round(elapsed - at));
          tracked.started = true;
        }
      }
      if (!releases.observed && elapsed - at >= 1.75 - 1e-8) {
        record.ridersAfter1p75 = row.map(({a,x,z}) => ({id:a.id, metres:round(Math.hypot(a.x-x,a.z-z)), speed:round(a.speed)}));
        releases.observed = true;
      }
      if (phase !== 'green') {
        record.crossed = row.filter(({a}) => a.edge !== edge || a.turn).length;
        if (record.starts.length >= 2) record.startSpread = round(Math.max(...record.starts) - Math.min(...record.starts));
        releases = null;
      }
    }
    prevPhase = phase;
  }
  return { seed, approach: edge.road.name + ' / 市府路（東向）', simHz: hz, stationaryPlayer: !!player, records };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(sampleQueues(Number(process.argv[2] ?? 9), Number(process.argv[3] ?? 6), Number(process.argv[4] ?? 60)), null, 2));
}
