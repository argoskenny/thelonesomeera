import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildings, districts } from '../src/building-catalog.js';
import { buildFacades, disposeFacades } from '../src/facades.js';
import { buildSegment } from '../src/scenery.js';
import { LEVELS, roadFeatureAt } from '../src/levels.js';
import { fixture } from './scene-fixture.js';

test('all 60 shop identities are used, with 12 local building plans per route', () => {
  const ids = new Set(buildings.map((plan) => plan.id));
  assert.equal(ids.size, 60);
  assert.equal(buildings.length, 60);
  const used = new Set();
  for (const level of LEVELS) {
    const plans = districts[level.theme];
    assert.equal(new Set(plans.map((p) => p.id)).size, 12);
    for (const plan of plans) used.add(plan.id);
  }
  assert.deepEqual(used, ids);
});

test('all 48 street modules match the road layout, keep crossings clear and sample inside the photo sheets', (t) => {
  const rendering = fixture();
  t.after(() => {
    disposeFacades();
    rendering.dispose();
  });
  for (const level of LEVELS) {
    const spawned = new Set();
    for (let i = 0; i < 8; i++) {
      const feature = roadFeatureAt(i * 48, level);
      const gap = feature === 'intersection' ? 7.4 : feature === 'alley' ? 2.65 : 0;
      const facades = buildFacades(i, level);
      const road = buildSegment(i, level);
      const label = level.theme + ' ' + i;
      let faces = road.index.count / 3;
      assert(road.attributes.position.array.every(Number.isFinite), label);
      road.dispose();
      for (const id of facades.userData.buildings) spawned.add(id);
      for (const { x, z } of facades.userData.parking) {
        assert(Math.abs(x) > level.roadHalfWidth + 1, label);
        if (gap > 0) assert(Math.abs(z) > gap + 2.2, label);
      }
      for (const { geometry, material } of facades.children) {
        faces += geometry.index.count / 3;
        const { uv, position } = geometry.attributes;
        assert(
          uv.array.every((value) => value >= 0 && value <= 1),
          label,
        );
        assert(position.array.every(Number.isFinite), label);
        if (!material.transparent)
          for (let j = 0; j < position.count; j++) {
            assert(Math.abs(position.getX(j)) > level.roadHalfWidth, label + ' carriageway');
            assert(Math.abs(position.getZ(j)) >= gap, label + ' junction');
          }
        geometry.dispose();
      }
      assert(faces > 0 && faces < 26000, label + ' faces ' + faces);
    }
    assert.deepEqual(spawned, new Set(districts[level.theme].map((p) => p.id)));
  }
  for (const name of ['city', 'night', 'day', 'signs']) {
    assert([...rendering.loaded].some((url) => url.endsWith('facades-' + name + '.webp')));
  }
});
