import test from 'node:test';
import assert from 'node:assert/strict';
import { driveInput } from '../scripts/test-rider.mjs';
import { LEVELS } from '../src/levels.js';
import { finishRun, loadSave } from '../src/save.js';
import { Simulation, MAX_LIVES, TICKET_LIMIT } from '../src/simulation.js';

test('seed 21 completes all six rides and preserves campaign progress across reloads', (t) => {
  assert.deepEqual(
    LEVELS.map((level) => level.distance),
    [800, 1500, 1200, 2000, 3000, 3000],
  );
  const records = {};
  let save = loadSave(null);
  for (const level of LEVELS) {
    assert.equal(save.unlocked, level.id);
    assert.equal(save.settings.developerMode, false);
    const sim = new Simulation(save.unlocked, '21');
    assert.equal(sim.player.z, 0);
    assert.equal(sim.player.lives, MAX_LIVES);

    // Match the browser campaign's six steering decisions per second.
    let input;
    for (let tick = 0; tick < 600 * 60 && sim.status === 'running'; tick++) {
      if (tick % 10 === 0) input = driveInput(sim);
      sim.step(1 / 60, input);
    }
    const { z, lives } = sim.player;
    t.diagnostic(
      `${level.name}  ${Math.floor(z)} m / ${sim.time.toFixed(1)} s / ${lives} 顆心 / ${sim.tickets} 張罰單`,
    );
    assert.equal(
      sim.status,
      'won',
      `${level.name} at ${Math.floor(z)} m: ${sim.lossReason || sim.lastHit || sim.status}`,
    );
    assert.equal(z, level.distance);
    assert.equal(lives, MAX_LIVES - sim.hits + sim.heals);
    assert(lives > 0 && sim.tickets < TICKET_LIMIT);
    if (level.timeLimit) assert(sim.remainingTime > 0);

    finishRun(save, sim);
    assert.equal(save.unlocked, Math.min(level.id + 1, LEVELS.length));
    records[level.id] = { distance: level.distance, lives, clear: true };
    const serialized = JSON.stringify(save);
    save = loadSave({ getItem: () => serialized });
    assert.deepEqual(save.records, records);
  }
  assert.equal(save.unlocked, LEVELS.length);
});
