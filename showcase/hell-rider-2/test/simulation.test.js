import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/simulation.js';
import { driveInput } from '../scripts/test-rider.mjs';
import {
  EVENTS,
  LEVELS,
  ISLAND_SIZE,
  islandAt,
  roadFeatureAt,
  intersectionAt,
  signalAt,
} from '../src/levels.js';

function clearRoad(level = 1) {
  const sim = new Simulation(level, 864);
  sim.nextIsland = 0;
  sim.groups = [];
  sim.entities = [];
  sim.nextAnchor = Infinity;
  sim.nextTrafficTime = Infinity;
  sim.log = [];
  return sim;
}
function run(sim, seconds, input = {}) {
  for (let i = 0; i < Math.round(seconds * 60); i++) sim.step(1 / 60, input);
}
function obstacle(sim, z, x = sim.player.x, type = 'barrier') {
  const entity = sim.create(type, x, z);
  entity.speed = 0;
  entity.fixed = true;
  return entity;
}
test('all routes have exactly one seeded health pickup at each 300 m mark on the rider side', () => {
  for (const level of LEVELS) {
    const items = new Simulation(level.id, 874).healthPickups;
    assert.equal(items.length, Math.floor(level.distance / 300));
    items.forEach(({ x, z }, i) => {
      assert.equal(z, (i + 1) * 300);
      assert.ok(x >= 1.2 && x <= level.roadHalfWidth - 1.2);
    });
    assert.deepEqual(new Simulation(level.id, 874).healthPickups, items);
    assert.notDeepEqual(new Simulation(level.id, 875).healthPickups, items);
  }
});
test('collecting a health kit adds exactly one heart and crossing at full health has no effect', () => {
  for (const initial of [1, 2, 3]) {
    const s = clearRoad();
    const kit = s.healthPickups[0];
    Object.assign(s.player, { z: kit.z - 1.35, x: kit.x, lives: initial });
    run(s, 0.5);
    assert.equal(s.player.lives, Math.min(3, initial + 1));
    assert.equal(s.heals, initial === 3 ? 0 : 1);
    assert.equal(s.log.filter((entry) => entry.kind === 'heal').length, s.heals);
    assert.equal(s.healthPickups.includes(kit), initial === 3);
  }
});
test('a missed kit expires and a finish-line kit counts toward the winning life total', () => {
  const s = clearRoad(2);
  Object.assign(s.player, { x: -2, z: 298, lives: 1 });
  run(s, 1.2);
  assert.equal(s.player.lives, 1);
  assert.equal(s.healthPickups[0].z, 600);
  const last = s.healthPickups.at(-1);
  Object.assign(s.player, { x: last.x, z: last.z - 1.5 });
  run(s, 0.3);
  assert.equal(s.status, 'won');
  assert.equal(s.log.at(-1).lives, 2);
  assert.equal(s.heals, 1);
});
test('continuous steering crosses center, stops at curb and returns smoothly', () => {
  const s = clearRoad();
  const positions = new Set();
  for (let i = 0; i < 180; i++) {
    s.step(1 / 60, { steer: -1 });
    positions.add(s.player.x);
  }
  assert(positions.size > 70);
  assert(s.player.x < -6.3);
  assert(s.player.x > -7);
  assert.equal(s.player.vx, 0);
  run(s, 0.5, { steer: 1 });
  assert(s.player.vx > 0 && s.player.lean > 0);
  run(s, 0.8);
  assert.equal(s.player.vx, 0);
  assert.equal(s.player.lean, 0);
});
test('accelerator and brake change speed continuously, with measurable wet handling', () => {
  const dry = clearRoad(1),
    wet = clearRoad(4);
  for (const s of [dry, wet]) {
    run(s, 4, { throttle: 1 });
    assert.equal(s.player.speed, 19);
    run(s, 0.6, { throttle: -1, steer: 1 });
  }
  assert(wet.player.speed > dry.player.speed);
  assert(wet.player.vx < dry.player.vx);
  run(dry, 5, { throttle: -1 });
  assert(dry.player.speed > 0 && dry.player.speed < 6);
});
test('large animation frame gaps are capped; supported 10 Hz and 60 Hz agree', () => {
  const a = clearRoad(),
    b = clearRoad();
  for (let i = 0; i < 100; i++) a.step(0.1, { throttle: 1 });
  run(b, 10, { throttle: 1 });
  assert(Math.abs(b.player.z - a.player.z) < 0.0001);
  const before = a.player.z;
  a.step(18);
  assert(a.player.z - before < 4);
});
test('same seed and input replay identically; distinct seeds change traffic', () => {
  const a = new Simulation(3, '雨夜'),
    b = new Simulation(3, '雨夜'),
    c = new Simulation(3, '放晴');
  run(a, 20);
  run(b, 20);
  run(c, 20);
  assert.deepEqual(a.player, b.player);
  assert.deepEqual(a.log, b.log);
  assert.deepEqual(
    a.entities.map((e) => [e.id, e.x, e.z]),
    b.entities.map((e) => [e.id, e.x, e.z]),
  );
  assert.notDeepEqual(a.log, c.log);
});
test('one contact costs one heart even after immunity expires inside the body', () => {
  const s = clearRoad(),
    p = s.player;
  const truck = obstacle(s, 4, p.x, 'truck');
  truck.length = 80;
  run(s, 2);
  assert.equal(s.hits, 1);
  assert.equal(p.lives, 2);
  assert.equal(p.invulnerable, 0);
  run(s, 6);
  obstacle(s, p.z + 1);
  run(s, 0.05);
  assert.equal(p.lives, 1);
});
test('the opened driver door has its own contact area and a pothole only slows', () => {
  const s = clearRoad(),
    car = obstacle(s, 5, s.player.x + 1.68, 'car');
  run(s, 0.2);
  assert.equal(s.hits, 0);
  car.door = 1;
  run(s, 0.2);
  assert.equal(s.hits, 1);
  const r = clearRoad();
  obstacle(r, 4, r.player.x, 'pothole');
  run(r, 0.4);
  assert.equal(r.hits, 0);
  assert(r.player.speed < 10);
  assert(r.log.some((e) => e.kind === 'slow'));
});
test('high closing speed at 10 render FPS is detected on a 60 Hz swept collision', () => {
  const s = clearRoad();
  s.player.speed = 19;
  const a = s.create('scooter', s.player.x, 4, -1);
  a.speed = 15;
  a.desired = 15;
  a.cruise = 15;
  a.think = 10;
  s.step(0.1, { throttle: 1 });
  s.step(0.1, { throttle: 1 });
  assert.equal(s.hits, 1);
});
test('third impact takes precedence over simultaneous finish, distance then freezes', () => {
  const s = clearRoad();
  s.player.lives = 1;
  s.player.z = s.level.distance - 0.001;
  obstacle(s, s.level.distance);
  s.step(1 / 60);
  assert.equal(s.status, 'lost');
  assert.equal(s.player.lives, 0);
  const { z } = s.player;
  run(s, 1);
  assert.equal(s.player.z, z);
  const healthy = clearRoad();
  healthy.player.lives = 1;
  healthy.player.z = healthy.level.distance - 0.001;
  healthy.step(1 / 60);
  assert.equal(healthy.status, 'won');
  assert.equal(healthy.player.z, healthy.level.distance);
});
test('signals, traffic following, and parked-vehicle bypass affect the actual velocities/paths', () => {
  const s = clearRoad();
  const center = 96;
  assert.equal(roadFeatureAt(center, s.level), 'intersection');
  assert.equal(intersectionAt(center + 9, s.level), null);
  assert.equal(intersectionAt(center + 8, s.level), center);
  const a = s.create('car', 2.1, center - 12);
  a.speed = 4;
  s.time = 4;
  assert.equal(signalAt(center, s.time, s.level), 'red');
  s.grid.rebuild(s.entities, s.player);
  s.sense(a);
  assert(a.desired < 4 && a.state === 'brake');
  s.time = 11;
  assert.equal(signalAt(center, s.time, s.level), 'green');
  s.sense(a);
  assert.equal(a.desired, a.cruise);
  const lead = s.create('car', 2.1, a.z + 7);
  lead.speed = 0.1;
  s.grid.rebuild(s.entities, s.player);
  s.sense(a);
  assert(a.desired < a.cruise);
  assert.equal(a.state, 'follow');
  lead.fixed = true;
  s.sense(a);
  assert.equal(a.state, 'bypass');
  assert(a.lane > 4);
  const prev = a.x;
  s.normal(a, 0.2);
  assert(a.x > prev);
});
const expectedStates = [
  'change',
  'weave',
  'door',
  'wrongWay',
  'merge',
  'dwell',
  'dwell',
  'uTurn',
  'parked',
  'cross',
  'cross',
  'obstacle',
  'turn',
  'brake',
  'turn',
  'obstacle',
];
for (const [i, id] of Object.keys(EVENTS).slice(0, 16).entries()) {
  test(
    id + ' ' + EVENTS[id].name + ' is staged on a compatible feature, signalled, executed and recovered',
    () => {
      const s = new Simulation(5, ({ E07: 6, E11: 6, E15: 1 })[id] ?? 7, { event: id });
      const observed = new Set(),
        positions = [],
        doors = [],
        lamps = [];
      let activeHeading, seenActors, signal, input;
      for (
        let i = 0;
        i < 60 * 66 &&
        !s.log.some(
          (e) =>
            e.kind === 'complete' &&
            e.id === id &&
            observed.has(expectedStates[Number(id.slice(1)) - 1]),
        );
        i++
      ) {
        if (i % 10 === 0) input = driveInput(s);
        s.step(1 / 60, input);
        for (const g of s.groups) {
          if (g.id !== id || g.phase !== 'active') continue;
          const a = g.actors[0];
          observed.add(a.state);
          positions.push([a.x, a.z]);
          doors.push(a.door);
          lamps.push(a.braking);
          seenActors = g.actors.length;
          if (signal === undefined) signal = signalAt(g.anchor, s.time, s.level);
          if (Math.abs(a.heading) > 0.35) activeHeading = true;
        }
      }
      const entries = s.log.filter((e) => e.id === id),
        scheduled = entries.find((e) => e.kind === 'scheduled');
      const warned = entries.find((e) => e.kind === 'warning'),
        started = entries.find((e) => e.kind === 'active');
      assert(scheduled && EVENTS[id].features.includes(roadFeatureAt(scheduled.anchor, s.level)));
      assert(warned && started && entries.some((e) => e.kind === 'complete'));
      assert(started.time > warned.time);
      assert(warned.gap >= 22);
      assert(observed.has(expectedStates[i]), [...observed].join(','));
      if (id === 'E03') assert(Math.max(...doors) > 0.9);
      if (['E06', 'E07', 'E14'].includes(id)) assert(lamps.includes(true));
      if (['E08', 'E10', 'E11', 'E13', 'E15'].includes(id)) assert(activeHeading);
      if (id === 'E11') assert.equal(signal, 'green');
      if (id === 'E12') assert.equal(seenActors, 4);
      if (id === 'E09') assert.equal(seenActors, 2);
      if (!['E03', 'E09', 'E12', 'E16'].includes(id))
        assert(positions.some(([x, z]) => Math.hypot(x - positions[0][0], z - positions[0][1]) > 1));
    },
  );
}
test('scheduler defers when projected occupancy spans the road', () => {
  const s = clearRoad();
  for (let x = -7; x <= 7; x += 1) {
    obstacle(s, 70, x);
  }
  assert.equal(s.chooseEscape(70), null);
  s.entities = [];
  assert(s.chooseEscape(70) < 0);
});
test('five full-length deterministic drives run within actor/log limits with normal two-way traffic', () => {
  for (const level of LEVELS.filter((route) => !route.gridlock)) {
    const s = new Simulation(level.id, level.id === 5 ? 1 : 42);
    assert(s.entities.some((e) => !e.eventId && e.dir < 0));
    assert(s.entities.some((e) => !e.eventId && e.dir > 0));
    let max = 0,
      maxGroups = 0,
      input;
    for (let i = 0; i < 40000 && s.status === 'running'; i++) {
      if (i % 10 === 0) input = driveInput(s);
      s.step(1 / 60, input);
      max = Math.max(max, s.entities.length);
      maxGroups = Math.max(maxGroups, s.groups.length);
    }
    assert.equal(s.status, 'won', level.name);
    assert.equal(s.player.z, level.distance);
    assert(max < 96);
    assert(s.log.length <= 192);
    assert(maxGroups <= Math.ceil((208 + 25) / 12) + 1);
  }
});
test('maneuver permission uses a reachable path at activation time, including braking', () => {
  const s = clearRoad();
  s.stage(EVENTS.E14, 40, -3);
  const group = s.groups[0];
  assert(s.canManeuver(group));
  for (let x = -7; x <= 7; x += 1) obstacle(s, 3, x);
  assert.equal(s.canManeuver(group), false);
});
test('ordinary riders react to an event bus and to actual sudden braking', () => {
  for (const [id, expected] of [
    ['E07', 'bypass'],
    ['E14', 'follow'],
  ]) {
    const s = new Simulation(5, id === 'E07' ? 4 : 1, { event: id });
    let reacted = false, input;
    for (let i = 0; i < 60 * 33 && !reacted; i++) {
      if (i % 10 === 0) input = driveInput(s);
      s.step(1 / 60, input);
      reacted = s.groups.some(
        (g) =>
          g.phase === 'active' &&
          s.entities.some((a) => {
            const gap = g.actors[0].z - a.z;
            return (
              a.dir === 1 &&
              !a.eventId &&
              a.state === expected &&
              gap > 0 &&
              gap < 16 &&
              (expected === 'bypass' ? Math.abs(a.lane - a.home) > 0.6 : a.desired < a.cruise)
            );
          }),
      );
    }
    assert(reacted, id);
  }
});
test('three distinct normal-play impacts end a ride and replay starts with fresh lives', () => {
  const s = new Simulation(2, 1);
  run(s, 90);
  assert.equal(s.status, 'lost');
  assert.equal(s.hits, 3);
  assert.equal(s.player.lives, 0);
  assert.equal(new Set(s.log.filter((e) => e.kind === 'collision').map((e) => e.actor)).size, 3);
  const replay = new Simulation(2, 1);
  assert.equal(replay.player.lives, 3);
  assert.equal(replay.hits, 0);
});

test('increasingly dense medians leave junctions clear; dynamic crossing events use other blocks', () => {
  for (const level of LEVELS) {
    const expected = [3, 7, 8, 16, 30, 46][level.id - 1];
    assert.equal(level.islands.length, expected);
    for (const center of level.islands) {
      assert.equal(islandAt(center, level), center);
      assert.equal(intersectionAt(center, level), null);
      const sim = clearRoad(level.id);
      sim.player.z = center - 42;
      sim.nextAnchor = center;
      sim.schedule();
      const refuge = sim.entities.find((a) => a.type === 'island' && a.z === center);
      assert(refuge && refuge.fixed && refuge.width >= 1.3);
      assert(!sim.groups.some((g) => g.anchor === center));
      sim.step(1 / 60);
      assert.equal(sim.warning.id, 'island');
    }
  }
});
test('a frontal refuge impact costs one heart and glides around the correct side', () => {
  const sim = clearRoad(2),
    center = sim.level.islands[0];
  sim.player.x = 0.04;
  sim.player.z = center - 18;
  let inside = 0;
  for (let i = 0; i < 290; i++) {
    sim.step(1 / 60);
    if (Math.abs(sim.player.z - center) < 1.6) {
      inside++;
      assert(sim.player.x >= (sim.entities.find(a => a.z === center).width + sim.player.width) / 2);
    }
  }
  assert(inside > 0);
  assert.equal(sim.hits, 1);
  assert.equal(sim.lastHit, '中央安全島');
  assert(sim.player.z > center + 10);
});
test('refuge blocks steering from its side; both curbside routes stay open and center reopens after it', () => {
  for (const side of [-1, 1]) {
    const sim = clearRoad(4),
      center = sim.level.islands[0];
    sim.player.x = side * 1.24;
    sim.player.z = center - 18;
    run(sim, 3);
    assert.equal(sim.hits, 0);
    assert(sim.player.z > center + 6);
  }
  const sim = clearRoad(5),
    center = sim.level.islands[0];
  sim.player.x = -1.18;
  sim.player.z = center - 3.2;
  sim.player.speed = 5.2;
  sim.schedule();
  for (let i = 0; i < 90; i++) {
    sim.step(1 / 60, { steer: 1, throttle: -1 });
    if (Math.abs(sim.player.z - center) < 1.6) {
      assert(sim.player.x <= -(ISLAND_SIZE.width + sim.player.width) / 2);
    }
  }
  assert.equal(sim.hits, 1);
  run(sim, 1.4, { steer: 1 });
  assert(sim.player.x > 1.2);
  assert.equal(sim.hits, 1);
});
test('ordinary detouring traffic plans space around a refuge on both sides', () => {
  const sim = clearRoad(2),
    center = sim.level.islands[0];
  sim.player.z = center - 44;
  sim.schedule();
  for (const dir of [-1, 1]) {
    const vehicle = sim.create('bus', dir * 1.1, center - dir * 17, dir);
    vehicle.lane = dir * 1.1;
    sim.grid.rebuild(sim.entities, sim.player);
    sim.sense(vehicle);
    assert(vehicle.lane * dir > (ISLAND_SIZE.width + vehicle.width) / 2);
  }
});

test('wrong-way timer resets on return, repeats every 2.5 s and ends the ride on ticket five', () => {
  const sim = clearRoad();
  sim.player.x = -2;
  run(sim, 149 / 60);
  assert.equal(sim.tickets, 0);
  sim.player.x = 1;
  run(sim, 1 / 60);
  assert.equal(sim.wrongWayTime, 0);
  sim.player.x = -2;
  for (let count = 1; count <= 5; count++) {
    run(sim, 149 / 60);
    assert.equal(sim.tickets, count - 1);
    run(sim, 1 / 60);
    assert.equal(sim.tickets, count);
    assert.equal(sim.status, count < 5 ? 'running' : 'lost');
    if (count === 1) {
      sim.player.x = 1;
      run(sim, 1);
      sim.player.x = -2;
    }
  }
  assert.equal(sim.lossReason, 'tickets');
  assert.equal(sim.player.lives, 3);
  assert.equal(sim.log.filter((entry) => entry.kind === 'ticket').length, 5);
});
