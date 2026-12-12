import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { MEDIANS, medianKind } from '../src/medians.js';
import { LEVELS, intersectionAt } from '../src/levels.js';
import { createRoadProps } from '../src/road-props.js';
import { fixture } from './scene-fixture.js';
import { Box3 } from 'three';

test('seven distinct island meshes are reachable, with approach markings clear of intersections', (t) => {
  const rendering = fixture(),
    props = createRoadProps();
  t.after(() => {
    props.dispose();
    rendering.dispose();
  });
  const used = new Set(),
    shapes = new Set();
  let previousDensity = 0;
  for (const level of LEVELS) {
    const density = level.islands.length / level.distance;
    assert(density > previousDensity);
    previousDensity = density;
    for (const [i, z] of level.islands.entries()) {
      const kind = medianKind(level.id, i);
      const { length } = MEDIANS[kind];
      for (let offset = -length / 2 - 8; offset <= length / 2 + 8; offset++)
        assert.equal(intersectionAt(z + offset, level), null);
      used.add(kind);
    }
  }
  for (const kind of used) {
    const island = props.create('island', kind);
    const { geometry } = island;
    const positions = geometry.getAttribute('position').array;
    assert(positions.every(Number.isFinite));
    if (kind === 'tree') assert(new Box3().setFromObject(island).max.y > 4);
    shapes.add(createHash('sha256').update(Buffer.from(positions.buffer)).digest('hex'));
  }
  assert.equal(shapes.size, 7);
});
