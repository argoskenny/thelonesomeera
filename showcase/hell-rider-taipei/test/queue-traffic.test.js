import test from 'node:test';
import assert from 'node:assert/strict';
import { openingApproach, sampleQueues } from '../scripts/queue-audit.mjs';
import { makeSimulation, roadPoint, scooterBox } from '../src/traffic-simulation.js';
import { spawn } from '../src/world.js';

test('opening rush-hour scooters pass real cars, gather inside the box and launch together on successive greens', () => {
  const { records } = sampleQueues(9, 2, 60, spawn);
  assert.equal(records.length, 2);
  for (const r of records) {
    assert.ok(r.gathered >= 2);
    assert.ok(r.sameRow >= 2);
    assert.ok(r.completePasses >= 1);
    assert.ok(r.crossed >= 2);
  }
  const first = records[0];
  assert.ok(first.greenAt < 20);
  assert.ok(first.mostCarsPassedByOne >= 2);
  assert.ok(first.sameRow >= 3);
  assert.ok(first.ridersAfter1p75.filter(a => a.speed > 1 && a.metres > 1).length >= 3);
});

test('a stationary rider inside the waiting box keeps their space during red and green', () => {
  const sim = makeSimulation(31), box = scooterBox(openingApproach);
  const p = { ...roadPoint(openingApproach, box.front - 1, box.channels[1]), heading: openingApproach.angle, speed: 0 };
  for (let frame = 0; frame < 60 * 24; frame++) {
    sim.tick(1 / 60, p);
    assert.ok(sim.contacts(p.x, p.z).every(b => Math.hypot(b.x - p.x, b.z - p.z) >= b.r + 0.50));
  }
});
