import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { MEDIANS, medianKind } from '../src/medians.js';
import { LEVELS, intersectionAt } from '../src/levels.js';
import { buildVehicle } from '../src/models.js';

test('seven distinct island meshes are reachable, with approach markings clear of intersections', () => {
  const used = new Set(), shapes = new Set();
  let previousDensity = 0;
  for (const level of LEVELS) {
    const density = level.islands.length / level.distance;
    assert(density > previousDensity);
    previousDensity = density;
    for (const [i,z] of level.islands.entries()) {
      const kind = medianKind(level.id, i);
      const { length } = MEDIANS[kind];
      for (let offset = -length/2-8; offset <= length/2+8; offset++)
        assert.equal(intersectionAt(z+offset, level), null);
      used.add(kind);
    }
  }
  for (const kind of used) {
    const geometry = buildVehicle('island', 0, kind);
    const positions = geometry.getAttribute('position').array;
    assert(positions.every(Number.isFinite));
    geometry.computeBoundingBox();
    if (kind === 'tree') assert(geometry.boundingBox.max.y > 4);
    shapes.add(createHash('sha256').update(Buffer.from(positions.buffer)).digest('hex'));
    geometry.dispose();
  }
  assert.equal(shapes.size, 7);
});
