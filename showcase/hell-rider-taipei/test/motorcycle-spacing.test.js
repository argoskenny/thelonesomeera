import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cruisingOffset,
  fileTailAhead,
  pickMotorcycleGap,
  ridingStyle,
  stopInset,
  waitingPocket,
} from '../src/motorcycle-spacing.js';

const edge = { road: { width: 16, oneWay: false }, length: 80 };
function rider(id, d, offset) {
  return {
    id,
    edge,
    d,
    offset,
    targetOffset: offset,
    ridingStyle: ridingStyle(9, id),
    width: 0.8,
    length: 1.95,
    speed: 1.2,
  };
}

test('the narrow-channel entry gap follows a real close pair and releases when it fans out', () => {
  const arriving = rider(1, 3, 2);
  const tail = rider(2, 15, 2.2);
  const leader = rider(3, 19, 2.1);
  assert.equal(fileTailAhead(arriving, [leader, tail]), tail);
  leader.offset = 4.5;
  assert.equal(fileTailAhead(arriving, [leader, tail]), null);
  leader.offset = 2.1;
  leader.d = 31;
  assert.equal(fileTailAhead(arriving, [leader, tail]), null);
});

test('motorcycle cruise and waiting positions vary within the legal carriageway and remain stable without a traffic change', () => {
  const wide = Array.from({ length: 30 }, (_, i) => cruisingOffset(rider(i, 0, 2), edge));
  assert.equal(new Set(wide.map((x) => x.toFixed(2))).size >= 25, true);
  assert.ok(Math.max(...wide) - Math.min(...wide) > 5);
  const alley = { road: { width: 6.5, oneWay: false } };
  const narrow = Array.from({ length: 30 }, (_, i) => cruisingOffset(rider(i, 0, 2), alley));
  assert.ok(narrow.every((x) => x > 0.4 && x < alley.road.width / 2 - 0.4));
  assert.ok(Math.max(...narrow) - Math.min(...narrow) < 1);
  const middle = rider(2, 20, 4),
    side = { ...middle, offset: 1 };
  assert.ok(stopInset(side, { left: 0, right: 8 }) > stopInset(middle, { left: 0, right: 8 }));
});

test('a rider uses the adjacent open space behind a pair, or waits if the swept side is blocked', () => {
  const a = rider(7, 10, 2),
    traffic = [a, rider(8, 16, 2.05), rider(9, 20, 2.2)];
  const pick = pickMotorcycleGap(a, traffic, null, () => true);
  assert.ok(Math.abs(pick - a.offset) > 0.8);
  assert.equal(
    pickMotorcycleGap(a, traffic, null, () => true),
    pick,
  );
  assert.equal(
    pickMotorcycleGap(a, traffic, null, () => false),
    a.offset,
  );
  const car = { ...rider(11, 17, 4), width: 1.85, length: 4.2, speed: 0 };
  const pocket = waitingPocket(a, [...traffic, car], () => true);
  assert.equal(pocket.car, car);
  assert.ok(Math.abs(pocket.offset - car.offset) < 0.75);
  assert.equal(
    waitingPocket(a, [...traffic, car], () => false),
    null,
  );
});

test('lateral movement remains continuous while riders fill the signal approach and leave it', async () => {
  const { makeSimulation } = await import('../src/traffic-simulation.js');
  const { spawn } = await import('../src/world.js');
  const sim = makeSimulation(9);
  const motos = sim.cars.filter((a) => a.width < 1 && a.kind !== 'bike');
  const tracks = motos.map((a) => ({
    edge: a.edge,
    offset: a.offset,
    x: a.x,
    z: a.z,
    turning: !!a.turn,
    travel: 0,
  }));
  for (let frame = 0; frame < 30 * 22; frame++) {
    sim.tick(1 / 30, spawn);
    motos.forEach((a, i) => {
      const old = tracks[i];
      assert.ok(Math.hypot(a.x - old.x, a.z - old.z) < 0.95, a.id + ' step');
      if (old.edge === a.edge && !old.turning && !a.turn) {
        const step = Math.abs(a.offset - old.offset);
        assert.ok(step <= 1.5 / 30 + 1e-9, a.id + ' lateral step');
        old.travel += step;
      }
      Object.assign(old, { edge: a.edge, offset: a.offset, x: a.x, z: a.z, turning: !!a.turn });
    });
  }
  assert.ok(tracks.filter((t) => t.travel > 1.2).length > motos.length / 4);
});
