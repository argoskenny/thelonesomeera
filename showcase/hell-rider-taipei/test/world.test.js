import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { nodes, roads, stops, nearestRoad, routeBetween, spawn } from '../src/world.js';
import { buildCity } from '../src/city.js';
import { ridingDirections } from '../src/navigation.js';
import { Solids } from '../src/shift.js';

const distance = (path) =>
  path.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0);

test('every stop is connected and every navigation segment after curb access follows the graph', () => {
  for (const a of stops)
    for (const b of stops) {
      const points = routeBetween(a.x, a.z, b.x, b.z);
      assert.ok(points.length > 0);
      assert.deepEqual(points.at(0), { x: a.x, z: a.z });
      assert.deepEqual(points.at(-1), { x: b.x, z: b.z });
      for (let i = 2; i < points.length - 1; i++) {
        const s = points[i - 1],
          t = points[i];
        for (const f of [0.17, 0.52, 0.81])
          assert.ok(nearestRoad(s.x + (t.x - s.x) * f, s.z + (t.z - s.z) * f).distance < 0.001);
      }
    }
});
test('the first curbside pickup leads straight ahead without a diversion into traffic', () => {
  const goal = stops.find((s) => s.id === 'bento');
  const path = routeBetween(spawn.x, spawn.z, goal.x, goal.z);
  assert.ok(distance(path) < 10);
  assert.deepEqual(path, [
    { x: spawn.x, z: spawn.z },
    { x: goal.x, z: goal.z },
  ]);
});
test('travelling backwards on each one-way requires a usable detour', () => {
  for (const r of roads.filter((s) => s.oneWay)) {
    const a = nodes[r.a],
      b = nodes[r.b];
    const at = (f) => ({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f });
    const s = at(0.18),
      g = at(0.86),
      direct = routeBetween(s.x, s.z, g.x, g.z);
    assert.ok(Math.abs(distance(direct) - r.length * 0.68) < 0.01);
    assert.ok(distance(routeBetween(g.x, g.z, s.x, s.z)) > r.length);
  }
});
test('three-dimensional building and obstacle footprints leave order endpoints and road centres clear', () => {
  const context = new Proxy({}, { get: (target, key) => (key in target ? target[key] : () => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  let city;
  try {
    city = buildCity(new THREE.Scene());
  } finally {
    delete globalThis.document;
  }
  const blocked = (p, r = 0.35) =>
    city.colliders.filter((c) => Math.abs(p.x - c.x) < c.w / 2 + r && Math.abs(p.z - c.z) < c.d / 2 + r);
  const gridIndex = new Solids(city.colliders);
  for (const source of stops)
    for (const target of stops) {
      const route = ridingDirections(source.x, source.z, target);
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1],
          b = route[i],
          d = Math.hypot(b.x - a.x, b.z - a.z);
        for (let travelled = 0; travelled < d; travelled += 0.65) {
          const f = travelled / d,
            x = a.x + (b.x - a.x) * f,
            z = a.z + (b.z - a.z) * f;
          for (const box of gridIndex.around(x, z, 0.58))
            assert.ok(
              Math.abs(x - box.x) >= box.w / 2 + 0.58 || Math.abs(z - box.z) >= box.d / 2 + 0.58,
              source.id + ' to ' + target.id + ' would guide a rider into ' + box.name,
            );
        }
      }
    }
  assert.equal(blocked(spawn).length, 0);
  for (const s of stops) assert.equal(blocked(s).length, 0, s.name);
  for (const r of roads) {
    const a = nodes[r.a],
      b = nodes[r.b];
    for (let i = 0; i <= 20; i++) {
      const p = { x: a.x + ((b.x - a.x) * i) / 20, z: a.z + ((b.z - a.z) * i) / 20 };
      assert.equal(blocked(p).length, 0, r.name + ' ' + i);
    }
  }
});
