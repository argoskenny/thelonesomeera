import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/simulation.js';
import { resolveTrafficContacts, pedestrianThreat } from '../src/traffic-contacts.js';

function scene() {
  const s = new Simulation(1, 41);
  s.player.x = -5;
  s.entities = [];
  s.groups = [];
  s.log = [];
  s.nextWalk = s.nextTrafficTime = s.nextAnchor = Infinity;
  return s;
}
function place(s, type, x, z, speed, dir = 1) {
  const a = s.create(type, x, z, dir, null, null);
  a.speed = a.desired = a.cruise = speed;
  a.think = 8;
  return a;
}
function run(s, n) {
  for (let i = 0; i < n; i++) s.step(1 / 60);
}
test('a rear impact brings both cars to a standstill outside one another', () => {
  const s = scene(),
    front = place(s, 'car', 2, 22, 2),
    rear = place(s, 'car', 2, 15, 16);
  run(s, 25);
  assert.equal(front.state, 'incidentStop');
  assert.equal(rear.state, 'incidentStop');
  assert.equal(front.speed + rear.speed, 0);
  assert(front.z - rear.z >= (front.length + rear.length) / 2);
  const previous = [front.z, rear.z];
  run(s, 45);
  assert.deepEqual([front.z, rear.z], previous);
  assert.equal(s.log.filter((e) => e.kind === 'npcContact').length, 1);
});
test('oncoming, solid construction and an opening door block real NPC trajectories', () => {
  const s = scene(),
    a = place(s, 'scooter', 2, 18, 14),
    b = place(s, 'car', 2, 23, 12, -1);
  run(s, 16);
  assert.equal(a.speed, 0);
  assert.equal(b.speed, 0);
  const r = scene(),
    block = place(r, 'barrier', 3, 26, 0),
    truck = place(r, 'truck', 3, 18, 12);
  block.fixed = true;
  run(r, 40);
  assert.equal(truck.state, 'incidentStop');
  assert.equal(block.z, 26);
  const doorScene = scene(),
    car = place(doorScene, 'car', 4, 27, 0),
    bike = place(doorScene, 'bicycle', 2.55, 21, 6);
  car.fixed = true;
  car.door = 1;
  run(doorScene, 70);
  assert.equal(bike.state, 'incidentStop');
});
test('swept cross traffic cannot pass through one another even on a long proposed step', () => {
  const base = { prevHeading: 0, heading: 0, prevDoor: 0, door: 0, width: 1.6, length: 3, type: 'car' };
  const a = { ...base, prevX: 0, x: 0, prevZ: 0, z: 10 },
    b = { ...base, prevX: -5, x: 5, prevZ: 5, z: 5, prevHeading: Math.PI / 2, heading: Math.PI / 2 };
  let count = 0;
  resolveTrafficContacts([a, b], () => count++);
  assert.equal(count, 1);
  assert.equal(a.z, 0);
  assert.equal(b.x, -5);
});
test('a walking pedestrian waits for moving traffic then continues after it passes', () => {
  const s = scene(),
    p = place(s, 'pedestrian', 4, 25, 1.9),
    car = place(s, 'car', 2.8, 19, 9);
  p.drift = -1;
  p.heading = -Math.PI / 2;
  run(s, 1);
  assert.equal(p.state, 'yieldTraffic');
  assert.equal(p.x, 4);
  run(s, 90);
  assert(p.x < 3.9);
  assert(car.z > 25);
});
test('pedestrian and witnesses react to contact, then retreat towards the pavement', () => {
  const s = scene(),
    walker = place(s, 'pedestrian', 2, 20, 0),
    near = place(s, 'pedestrian', 4, 20, 0);
  place(s, 'car', 2, 17.4, 12);
  run(s, 8);
  for (const a of [walker, near]) {
    assert.equal(a.state, 'startled');
    assert.equal(a.speed, 0);
  }
  run(s, 165);
  assert(walker.x > 2);
  assert(near.x > 4);
});

test('a pedestrian sees the reversing tail of a van approaching the crossing', () => {
  const s = scene(),
    pedestrian = place(s, 'pedestrian', 2.8, 23, 1.9);
  pedestrian.prevX = 2.83;
  const van = place(s, 'van', 2, 29, 6);
  van.prevZ = 29.1;
  assert(pedestrianThreat(pedestrian, van, 1 / 60));
  van.prevZ = 28.9;
  assert.equal(pedestrianThreat(pedestrian, van, 1 / 60), false);
});
