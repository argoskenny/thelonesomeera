import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildings, districts, buildingSignTile } from '../src/building-catalog.js';
import { assembleBuilding } from '../src/building-parts.js';
import { Batch, rngFrom } from '../src/scenery-art.js';
import { buildSegment } from '../src/scenery.js';
import { LEVELS } from '../src/levels.js';

const plot = { side: 1, z: 0, width: 8.3, edge: 7, theme: 'morning' };
function mesh(plan, side = 1) {
  const batch = new Batch();
  assembleBuilding(batch, new Batch(), plan, { ...plot, side, rng: rngFrom(73) });
  return Float32Array.from(batch.p);
}

test('all 60 Taiwanese building recipes have different geometry even without signs and colours', () => {
  assert.equal(buildings.length, 60);
  assert.equal(new Set(buildings.map((p) => p.id)).size, 60);
  const hashes = new Set();
  for (const plan of buildings) {
    const vertices = mesh(plan);
    assert(vertices.every(Number.isFinite));
    hashes.add(createHash('sha256').update(Buffer.from(vertices.buffer)).digest('hex'));
    for (let i = 0; i < vertices.length; i += 3)
      if (vertices[i + 1] >= 0) assert(vertices[i] > plot.edge, plan.id + ' on carriageway');
    const otherSide = mesh(plan, -1);
    for (let i = 0; i < otherSide.length; i += 3)
      assert(otherSide[i] < -plot.edge, plan.id + ' on opposing carriageway');
  }
  assert.equal(hashes.size, 60);
});

test('changing one component alters the mesh while keeping the registered sign', () => {
  const plan = buildings[0];
  for (const key of ['form', 'facade', 'roof', 'equipment']) {
    const replacement = buildings.find((other) => other[key] !== plan[key]);
    const alternate = { ...plan, [key]: replacement[key] };
    assert.equal(buildingSignTile(alternate), buildingSignTile(plan));
    assert.notDeepEqual(mesh(alternate), mesh(plan));
  }
});

test('each playable eight-section street set actually contains its twelve building types', () => {
  for (const level of LEVELS) {
    const spawned = new Set();
    for (let segment = 0; segment < 8; segment++) {
      const chunk = buildSegment(segment, level, level.theme);
      chunk.userData.buildings.forEach((id) => spawned.add(id));
      assert(chunk.index.count / 3 < 26000);
      chunk.userData.glow?.dispose();
      chunk.dispose();
    }
    assert.deepEqual(spawned, new Set(districts[level.theme].map((p) => p.id)));
  }
});
