import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildCity } from '../src/city.js';
import { spawn } from '../src/world.js';
import { disposeRoad } from '../src/real/road.js';

test('the two editions share lots, plants, every solid and all lanes as cells stream in', (t) => {
  // Geometry is built normally. Only image decoding and sign lettering require a DOM.
  const ctx = new Proxy({
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    measureText: () => ({ width: 0 }),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const original = globalThis.document;
  globalThis.document = { baseURI: 'https://example.invalid/', createElement: () => ({ getContext: () => ctx }) };
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  t.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());
  const classic = buildCity(new THREE.Scene());
  const realistic = buildCity(new THREE.Scene(), { realistic: true });
  assert.deepEqual(realistic.buildingLots, classic.buildingLots);
  assert.deepEqual(realistic.streetPlanting, classic.streetPlanting);
  assert.deepEqual(realistic.colliders, classic.colliders);
  assert.deepEqual(realistic.roadSkin.geometry.attributes.position.array, classic.roadSkin.geometry.attributes.position.array);
  assert.equal(realistic.buildingLots.length, 994);
  t.diagnostic(`${realistic.colliders.length} matching solid footprints`);
  for (const focus of [spawn, { x: 180, z: -237 }, { x: -110, z: 218 }, spawn]) {
    for (const city of [classic, realistic]) city.update(0, 0, focus, { immediate: true });
    // Trees and awnings have different visual bounds. Border cells can stream in
    // earlier in either version, but neither can drop a lot inside the radius.
    for (const city of [classic, realistic]) {
      const { detailRadius, totalLots, pendingNear, residentLots } = city.streaming.stats;
      assert.equal(totalLots, classic.buildingLots.length);
      assert.equal(pendingNear, 0);
      const lotsInRange = city.buildingLots.filter(({ x, z }) => Math.hypot(focus.x - x, focus.z - z) <= detailRadius);
      assert.ok(residentLots >= lotsInRange.length && residentLots <= totalLots);
      const loaded = new Set(city.group.children.filter(o => o.visible).map(o => o.name));
      for (const lot of lotsInRange) {
        assert.ok(loaded.has('city-detail-' + Math.floor(lot.x / 85) + ',' + Math.floor(lot.z / 85)));
      }
    }
  }
  realistic.group.traverse((mesh) => {
    if (!mesh.geometry) return;
    for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    if (mesh.isInstancedMesh) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  });
  disposeRoad(realistic.roadSkin);
});
