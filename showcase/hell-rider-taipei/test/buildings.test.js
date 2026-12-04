import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildCity } from '../src/city.js';
import { kitWall, makeAtlas } from '../src/city-atlas.js';
import { assembleBuilding, buildingAssembly, buildingKits, buildingParts } from '../src/building-kit.js';
import { expansionBlocks, landmarks, nearestRoad, spawn, stops } from '../src/world.js';

function withCanvas(draw) {
  const previous = globalThis.document;
  const context = new Proxy({}, { get: (target, key) => (key in target ? target[key] : () => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  try {
    return draw();
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

function recorder() {
  const boxes = [],
    panels = [];
  return {
    boxes,
    panels,
    q: {
      b(x, y, z, w, h, d) {
        boxes.push([x, y, z, w, h, d, 0, 0]);
      },
      r(x, y, z, w, h, d, color, pitch = 0, roll = 0) {
        boxes.push([x, y, z, w, h, d, pitch, roll]);
      },
      f(x, y, z, w, h, angle, texture) {
        panels.push(texture);
      },
    },
  };
}

test('architecture recipes assemble distinct geometry on both small and large footprints', () => {
  const recipes = Object.entries(buildingKits);
  const moduleNames = new Set(recipes.flatMap(([, recipe]) => recipe.slice(3)));
  assert.equal(recipes.length, 16);
  assert.equal(moduleNames.size, 39);
  assert.equal(Object.keys(buildingParts).length, 44);
  for (const name of moduleNames) assert.ok(buildingParts[name]);
  for (const [w, d, h] of [
    [7, 5.4, 5.1],
    [14, 9.2, 8],
    [28, 18, 24],
  ]) {
    const silhouettes = new Set();
    for (const [kit] of recipes) {
      const model = recorder();
      assembleBuilding(kit, model.q, w, d, h);
      assert.ok(model.boxes.length <= 40, kit);
      // Ignore palette, labels and texture IDs when comparing geometry.
      silhouettes.add(JSON.stringify(model.boxes));
    }
    assert.equal(silhouettes.size, recipes.length);
    for (const [part, build] of Object.entries(buildingParts)) {
      const model = recorder();
      build({ q: model.q, w, d, h, f: d / 2 });
      assert.ok(model.boxes.length > 0, part);
      for (const box of model.boxes) {
        assert.ok(box.every(Number.isFinite), part);
        assert.ok(
          box.slice(3, 6).every((size) => size > 0),
          part,
        );
        // Low trim, columns and projecting shade stay inside the sidewalk setback.
        assert.ok(box[2] + box[5] / 2 <= d / 2 + 1.9, part);
      }
    }
  }
});

test('the expanded atlas contains independent material and sign tiles at valid UVs', () => {
  const atlas = withCanvas(() => makeAtlas()),
    ids = new Set();
  for (const [kit, [, name]] of Object.entries(buildingKits)) {
    const model = recorder();
    assembleBuilding(kit, model.q, 14, 9.2, 8);
    for (const id of [...model.panels, kitWall[kit], 'sign' + name, 'kitBlade' + kit]) ids.add(id);
  }
  for (const stop of stops) {
    ids.add('sign' + stop.name);
    if (stop.kind === 'restaurant') ids.add('foodBlade' + stop.name);
  }
  const slots = new Set();
  for (const id of ids) {
    const slot = atlas.uv(id);
    assert.equal(slot?.length, 4, id);
    assert.ok(slot.every((n) => n > 0 && n < 1) && slot[2] > slot[0] && slot[3] > slot[1], id);
    slots.add(slot.join(','));
  }
  assert.equal(slots.size, ids.size);
});

test('all new blocks, market halls and opening restaurant have their built street-facing architecture', () => {
  const city = withCanvas(() => buildCity(new THREE.Scene()));
  const lots = city.buildingLots,
    built = new Set(lots.map((l) => l.kit));
  const geometryKey = (l) => {
    const model = recorder();
    assembleBuilding(l.kit, model.q, 14, 9.2, 8, l.modules);
    return JSON.stringify(model.boxes);
  };
  const assembled = lots.filter((l) => l.modules.length);
  assert.equal(assembled.length, 297);
  assert.equal(new Set(assembled.map(geometryKey)).size, 162);
  assert.deepEqual(new Set(assembled.flatMap((l) => l.modules)), new Set(Object.keys(buildingParts)));
  for (const kit of Object.keys(buildingKits)) {
    assert.ok(built.has(kit), kit);
    assert.ok(new Set(assembled.filter((l) => l.kit === kit).map(geometryKey)).size >= 6, kit);
  }
  const bento = lots.find((l) => l.name === '阿桂排骨飯');
  assert.deepEqual(bento.modules, buildingAssembly('brick'));
  for (const market of landmarks.filter((l) => ['yongji', 'yongchun', 'wuxing'].includes(l.id))) {
    const lot = lots.find((l) => l.name === market.name);
    assert.deepEqual(lot.modules, buildingAssembly(lot.kit));
  }
  assert.ok(built.has('legacy-office') && built.has('legacy-house'));
  const nearSpawn = lots.filter((l) => Math.hypot(l.x - spawn.x, l.z - spawn.z) < 53);
  assert.ok(new Set(nearSpawn.map((l) => l.kit)).size >= 4);
  for (const block of expansionBlocks) {
    assert.ok(
      lots.some(({ x, z, district }) => {
        const [nw, ne, se, sw] = block.corners;
        if (district !== block.district || z <= nw.z || z >= sw.z) return false;
        const t = (z - nw.z) / (sw.z - nw.z);
        return x > nw.x + (sw.x - nw.x) * t && x < ne.x + (se.x - ne.x) * t;
      }),
      block.id,
    );
  }
  for (const marker of landmarks.filter((l) => ['yongji', 'yongchun', 'wuxing'].includes(l.id))) {
    assert.ok(
      lots.some((l) => l.name === marker.name && l.x === marker.x && l.z === marker.z),
      marker.name,
    );
  }
  for (const stop of stops.filter((s) => s.kind === 'restaurant')) {
    const sites = lots.filter((l) => l.name === stop.name);
    assert.equal(sites.length, 1, stop.name);
    const site = sites[0],
      dx = stop.x - site.x,
      dz = stop.z - site.z;
    const towardsStreet = dx * Math.sin(site.a) + dz * Math.cos(site.a) - site.d / 2;
    assert.ok(towardsStreet >= 0 && towardsStreet < 8, stop.name + ' facade');
    const curb = nearestRoad(stop.x, stop.z);
    assert.ok(
      (site.x - curb.x) * (stop.x - curb.x) + (site.z - curb.z) * (stop.z - curb.z) > 0,
      stop.name + ' curb side',
    );
  }
});
