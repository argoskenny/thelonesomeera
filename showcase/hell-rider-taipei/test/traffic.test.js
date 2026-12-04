import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  makeSimulation,
  signalState,
  edges,
  signalNodes,
  workZone,
  doorPosition,
} from '../src/traffic-simulation.js';
import { createTraffic } from '../src/traffic.js';
import { makePlayer, animatePlayer, modelGeometry, fleetStyles, VEHICLES } from '../src/vehicles.js';
import { spawn } from '../src/world.js';

test('opposing traffic signals never give conflicting green phases', () => {
  for (const id of signalNodes) {
    const sides = edges.filter((e) => e.to === id);
    const eastWest = sides.find((e) => e.axis === 'ew'),
      northSouth = sides.find((e) => e.axis === 'ns');
    assert.ok(eastWest && northSouth);
    const phases = new Set();
    for (let time = 0; time < 26; time += 0.125) {
      const ew = signalState(eastWest, time),
        ns = signalState(northSouth, time);
      assert.ok(ew === 'red' || ns === 'red');
      phases.add(ew);
    }
    assert.deepEqual([...phases].sort(), ['amber', 'green', 'red']);
  }
});

test('mixed traffic remains continuous and moving after fifteen minutes with active curb, junction and crossing events', () => {
  const sim = makeSimulation(9),
    poses = sim.actors.map((a) => ({ x: a.x, z: a.z }));
  const hazards = new Set(),
    served = new Set(),
    initial = sim.actors.map((a) => [a.id, a.x, a.z]);
  assert.deepEqual(
    makeSimulation(9).actors.map((a) => [a.id, a.x, a.z]),
    initial,
  );
  const originalCounts = {
    car: 13,
    suv: 8,
    hatch: 4,
    taxi: 8,
    bus: 8,
    van: 4,
    truck: 4,
    garbage: 4,
    scooter: 17,
    electric: 8,
    retro: 4,
    delivery: 8,
    moto: 4,
    bike: 4,
    pedestrian: 30,
  };
  for (const [kind, count] of Object.entries(originalCounts)) {
    assert.ok(sim.actors.filter((actor) => actor.kind === kind).length >= 4 * count, kind + ' peak population');
  }
  for (const a of sim.cars) assert.ok(Math.hypot(a.x - spawn.x, a.z - spawn.z) >= 10 + a.length / 2);
  let maxTravel = 0,
    lastTurns = 0,
    sawDoor = false;
  const proof = {
    sideBySide: false,
    queueBehindIncident: false,
    unmarkedCrossing: false,
    unsignalledTurn: false,
    alleyExit: false,
  };
  for (let frame = 0; frame < 27000; frame++) {
    sim.tick(1 / 30, null, 0);
    sim.actors.forEach((a, i) => {
      const p = poses[i];
      maxTravel = Math.max(maxTravel, Math.hypot(a.x - p.x, a.z - p.z));
      p.x = a.x;
      p.z = a.z;
      if (a.hazard) hazards.add(a.hazard);
      if (a.state === 'curb') served.add(a.kind);
      if (!sawDoor && a.door > 0.75) {
        const door = doorPosition(a);
        assert.ok(sim.contacts(door.x, door.z).some((c) => c.id === a.id && c.kind === '開啟的車門'));
        sawDoor = true;
      }
      if (a.edge.road.oneWay) assert.equal(a.edge.from, a.edge.road.a);
    });
    if (frame % 30 === 0) {
      proof.sideBySide ||= sim.cars.some(
        (a) =>
          a.state === 'curb' &&
          a.service?.partner?.speed < 0.5 &&
          Math.hypot(a.x - a.service.partner.x, a.z - a.service.partner.z) < 4 &&
          a.edge === a.service.partner.edge,
      );
      const incident = sim.cars.filter((a) => a.state === 'incident' && a.speed === 0);
      proof.queueBehindIncident ||=
        incident.length >= 2 &&
        sim.cars.some((a) => a.state === 'follow' && incident.some((b) => b.edge === a.edge && a.d < b.d));
      proof.unmarkedCrossing ||= sim.people.some((a) => a.jaywalk && a.crossing);
      proof.unsignalledTurn ||= sim.cars.some((a) => a.turn && !a.lightDir && a.hazard === '前車突然轉彎');
      proof.alleyExit ||= sim.cars.some((a) => a.turn && a.edge.road.width < 9 && a.hazard === '巷口車輛駛出');
    }
    if (frame % 3600 === 3599) {
      assert.ok(sim.counters.turns - lastTurns > 60, 'junctions continue to discharge queues');
      lastTurns = sim.counters.turns;
    }
  }
  assert.ok(maxTravel < 0.95, 'no actor jumps more than one metre per 30 Hz step');
  // Count realized hazardous maneuvers using the same nine counters available in the original city.
  const riskKeys = [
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
  const baselineSeed9 = 632;
  assert.ok(riskKeys.reduce((sum, key) => sum + sim.counters[key], 0) >= 2 * baselineSeed9);
  assert.ok(sawDoor);
  for (const type of ['bus', 'taxi', 'truck', 'garbage']) assert.ok(served.has(type), type);
  for (const label of ['車輛變換車道', '機車切入', '行人穿越', '施工縮道', '車輛迴轉'])
    assert.ok(hazards.has(label), label);
  for (const [event, count] of Object.entries(sim.counters)) assert.ok(count > 0, event);
  for (const [scenario, observed] of Object.entries(proof)) assert.ok(observed, scenario);
  assert.ok(sim.cars.filter((a) => a.speed > 1).length > 12);
  for (const cone of workZone.cones) assert.ok(sim.contacts(cone.x, cone.z).some((c) => c.id === 'workzone'));
});

test('all rush-hour styles spawn in each shift, without counting colours or the two walking poses twice', () => {
  const categories = [
    { kinds: ['car', 'suv', 'hatch', 'taxi', 'bus', 'van', 'truck', 'garbage'], previous: 10 },
    { kinds: ['scooter', 'electric', 'retro', 'delivery', 'moto'], previous: 9 },
    { kinds: ['bike'], previous: 1 },
    { kinds: ['pedestrian'], previous: 6 },
  ];
  for (const seed of [1, 9, 31, 817, 1448]) {
    const sim = makeSimulation(seed);
    for (const group of categories) {
      const observed = new Set();
      for (const actor of sim.actors.filter((a) => group.kinds.includes(a.kind))) {
        const style = fleetStyles(actor.kind)[actor.variant];
        assert.ok(style?.name, actor.kind + ' variant ' + actor.variant);
        observed.add(style.name);
      }
      const configured = group.kinds.flatMap((kind) => fleetStyles(kind).map((s) => s.name));
      assert.equal(observed.size, configured.length);
      assert.ok(observed.size >= 4 * group.previous);
    }
  }
});

test('the opening avenue has moving traffic and sidewalk crowds while the starting rider can wait', () => {
  const motorcycleKinds = new Set(['scooter', 'retro', 'electric', 'delivery', 'moto']);
  const fx = Math.sin(spawn.heading),
    fz = -Math.cos(spawn.heading);
  for (const seed of [1, 9, 31, 817, 1448]) {
    const sim = makeSimulation(seed);
    const frontage = sim.actors.filter((actor) => {
      const dx = actor.x - spawn.x,
        dz = actor.z - spawn.z;
      const ahead = dx * fx + dz * fz;
      return ahead >= 0 && ahead <= 85 && Math.abs(dx * fz - dz * fx) <= 15;
    });
    assert.ok(frontage.filter((a) => motorcycleKinds.has(a.kind)).length >= 4);
    assert.ok(frontage.filter((a) => a.kind === 'pedestrian').length >= 5);
    for (let frame = 0; frame < 60 * 15; frame++) {
      sim.tick(1 / 60, spawn);
      const collision = sim
        .contacts(spawn.x, spawn.z)
        .some((c) => Math.hypot(c.x - spawn.x, c.z - spawn.z) < 0.58 + c.r);
      assert.equal(collision, false, 'Waiting at shift start should be safe for seed ' + seed);
    }
  }
});

test('body contacts extend to both bus ends and a new shift resets traffic without adding another scene', () => {
  const scene = new THREE.Scene(),
    traffic = createTraffic(scene, 17);
  const initial = traffic.actors.map((a) => [a.x, a.z]),
    bus = traffic.actors.find((a) => a.kind === 'bus');
  const ends = [-0.42, 0.42];
  for (const f of ends) {
    const x = bus.x + Math.sin(bus.heading) * f * bus.length,
      z = bus.z - Math.cos(bus.heading) * f * bus.length;
    assert.ok(traffic.contacts(x, z).some((c) => c.id === bus.id && Math.hypot(c.x - x, c.z - z) < c.r + 0.5));
  }
  for (let i = 0; i < 80; i++) traffic.update(1 / 30, spawn);
  assert.notDeepEqual(
    traffic.actors.map((a) => [a.x, a.z]),
    initial,
  );
  const beforeOverview = traffic.actors.map((a) => [a.x, a.z]);
  traffic.present(null);
  traffic.present(spawn);
  assert.deepEqual(
    traffic.actors.map((a) => [a.x, a.z]),
    beforeOverview,
  );
  traffic.reset(17);
  assert.equal(scene.children.length, 1);
  assert.deepEqual(
    traffic.actors.map((a) => [a.x, a.z]),
    initial,
  );
  assert.equal(traffic.stats.turns, 0);
});

test('procedural fleet and animated courier models contain finite geometry', () => {
  for (const kind of Object.keys(VEHICLES)) {
    const geo = modelGeometry(kind, 1);
    assert.ok(Number.isFinite(geo.boundingSphere.radius) && geo.boundingSphere.radius > 0);
    assert.ok(geo.attributes.position.count > 100);
  }
  const player = makePlayer();
  animatePlayer(player, { speed: 12, steer: 1, lean: -0.17, time: 1 });
  assert.equal(player.userData.rig.rotation.z, -0.17);
  assert.notEqual(player.userData.rider.rotation.z, 0);
});
