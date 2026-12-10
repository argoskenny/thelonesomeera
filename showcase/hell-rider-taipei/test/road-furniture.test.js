import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { stops } from '../src/world.js';
import { ridingDirections } from '../src/navigation.js';
import { edges, makeSimulation, roadPoint } from '../src/traffic-simulation.js';
import { addRoadFurniture } from '../src/road-furniture-art.js';
import { createCityStreaming } from '../src/city-streaming.js';
import {
  roadFurniture,
  furnitureTypes,
  furnitureOnEdge,
  furnitureContacts,
  pointOnFixture,
} from '../src/road-furniture.js';

test('the ten physical street fixtures occupy actual road sections in both directions', () => {
  assert.equal(Object.keys(furnitureTypes).length, 10);
  assert.deepEqual(new Set(roadFurniture.map((s) => s.type)), new Set(Object.keys(furnitureTypes)));
  const sections = new THREE.Group();
  const stream = createCityStreaming(sections, new THREE.BoxGeometry(), { texture: null }, () => {});
  addRoadFurniture(stream);
  assert.equal(sections.children.length, 0);
  for (const s of roadFurniture) {
    for (const e of edges.filter((edge) => edge.road.id === s.roadId)) {
      const [block] = furnitureOnEdge(e);
      const p = roadPoint(e, (block.start + block.end) / 2, (block.minOffset + block.maxOffset) / 2);
      assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 0.01, s.label);
      assert.ok(block.start > 0 && block.end < e.length);
    }
    const p = pointOnFixture(s, 0, s.type === 'refuge' ? 2 : 0);
    assert.ok(
      furnitureContacts(p.x, p.z).some((c) => c.id === s.id && Math.hypot(c.x - p.x, c.z - p.z) < c.r + 0.12),
      s.label,
    );
    stream.update(s, { immediate: true });
    assert.ok(
      sections.children.some((mesh) =>
        mesh.boundingSphere.containsPoint(new THREE.Vector3(p.x, 0.4, p.z)),
      ),
    );
  }
  // Leaving all fixture cells releases their visuals while the lane reservations
  // and collision checks above continue to address the original global locations.
  const resident = [...sections.children];
  assert.ok(resident.length > 0);
  stream.update({ x: 4000, z: 4000 }, { immediate: true });
  assert.equal(sections.children.length, 0);
  assert.equal(stream.stats.residentDetailBoxes, 0);
  stream.update(roadFurniture[0], { immediate: true });
  assert.ok(sections.children.length > 0 && sections.children.every((mesh) => !resident.includes(mesh)));
});

test('furniture leaves a continuous scooter-width passage along every delivery route', () => {
  for (const start of stops)
    for (const end of stops) {
      const route = ridingDirections(start.x, start.z, end);
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1],
          b = route[i],
          length = Math.hypot(b.x - a.x, b.z - a.z);
        for (let d = 0; d < length; d += 0.45) {
          const x = a.x + ((b.x - a.x) * d) / length,
            z = a.z + ((b.z - a.z) * d) / length;
          for (const c of furnitureContacts(x, z))
            assert.ok(
              Math.hypot(x - c.x, z - c.z) >= 0.58 + c.r,
              start.name + ' → ' + end.name + ' / ' + c.kind,
            );
        }
      }
    }
});

test('traffic circulates past real work zones and islands without driving through them', () => {
  const sim = makeSimulation(9);
  const seen = new Set();
  for (let i = 0; i < 30 * 45; i++) {
    sim.tick(1 / 30, null);
    if (i % 15) continue;
    for (const vehicle of sim.cars) {
      const [feature] = furnitureOnEdge(vehicle.edge);
      if (!feature || vehicle.turn || vehicle.d < feature.start || vehicle.d > feature.end) continue;
      seen.add(feature.label);
      const fx = Math.sin(vehicle.heading),
        fz = -Math.cos(vehicle.heading);
      for (const c of furnitureContacts(vehicle.x, vehicle.z)) {
        const dx = c.x - vehicle.x,
          dz = c.z - vehicle.z;
        const fore = Math.max(0, Math.abs(dx * fx + dz * fz) - vehicle.length / 2);
        const side = Math.max(0, Math.abs(dx * fz - dz * fx) - vehicle.width / 2);
        assert.ok(Math.hypot(fore, side) >= c.r - 0.09, vehicle.kind + ' mounted ' + c.kind);
      }
    }
  }
  assert.equal(seen.size, 10);
});
