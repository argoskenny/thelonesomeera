import assert from 'node:assert/strict';
import test from 'node:test';
import { Simulation } from '../src/simulation.js';
import { driveInput } from '../scripts/test-rider.mjs';

test('the hidden route times out with lives remaining; regular routes stay untimed', () => {
  const untimed = new Simulation(5, 1);
  assert.equal(untimed.remainingTime, null);
  untimed.time = 310;
  untimed.step(1 / 60);
  assert.equal(untimed.status, 'running');

  const s = new Simulation(6, 1);
  assert.equal(s.remainingTime, 300);
  s.time = s.level.timeLimit - 1 / 60;
  s.step(1 / 60);
  assert.equal(s.status, 'lost');
  assert.equal(s.lossReason, 'timeout');
  assert.equal(s.player.lives, 3);
  assert.equal(s.remainingTime, 0);
  const distance = s.player.z;
  s.step(0.2, { throttle: 1 });
  assert.equal(s.player.z, distance);
});

test('crossing the finish on the deadline beats the timer', () => {
  const s = new Simulation(6, 1);
  s.time = s.level.timeLimit - 1 / 60;
  s.player.z = s.level.distance - 0.05;
  s.step(1 / 60);
  assert.equal(s.status, 'won');
  assert.equal(s.lossReason, null);
  assert.equal(s.player.z, s.level.distance);
});

test('a normal three-heart ride can finish the sixth route before its deadline', () => {
  const s = new Simulation(6, 8);
  let input;
  for (let i = 0; i <= s.level.timeLimit * 60 && s.status === 'running'; i++) {
    if (i % 10 === 0) input = driveInput(s);
    s.step(1 / 60, input);
  }
  assert.equal(s.status, 'won');
  assert(s.remainingTime > 0);
  assert(s.player.lives > 0);
});
