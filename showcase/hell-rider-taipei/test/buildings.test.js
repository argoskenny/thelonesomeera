import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  assert.equal(recipes.length, 48);
  assert.equal(moduleNames.size, 127);
  assert.equal(Object.keys(buildingParts).length, 132);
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
    const partShapes = new Set();
    for (const [part, build] of Object.entries(buildingParts)) {
      const model = recorder();
      build({ q: model.q, w, d, h, f: d / 2 });
      assert.ok(model.boxes.length > 0, part);
      partShapes.add(JSON.stringify(model.boxes));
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
    assert.equal(partShapes.size, Object.keys(buildingParts).length);
  }
});

test('the expanded atlas contains independent material and sign tiles at valid UVs', () => {
  const atlas = withCanvas(() => makeAtlas()),
    ids = new Set();
  assert.ok(Math.max(atlas.texture.image.width, atlas.texture.image.height) <= 4096);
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
  assert.ok(lots.length >= 3 * 308, 'at least triple the original number of street buildings');
  assert.ok(assembled.length >= 3 * 297);
  assert.ok(new Set(assembled.map(geometryKey)).size >= 3 * 162);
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

test('outer street facades clear the driving lanes and their colliders cover the roof structures', () => {
  const city = withCanvas(() => buildCity(new THREE.Scene()));
  const outer = city.buildingLots.filter((lot) => lot.x > 350 || lot.z < -240 || lot.z > 291);
  const point = new THREE.Vector3(), rotation = new THREE.Euler();
  assert.ok(outer.length > 500);
  for (const lot of outer) {
    const { x, z, h, w, d, a } = lot, cs = Math.cos(a), sn = Math.sin(a);
    const footprint = city.colliders.find((c) =>
      Math.abs(c.x - x + 0.45 * sn) < 1e-6 && Math.abs(c.z - z + 0.45 * cs) < 1e-6);
    assert.ok(footprint, lot.name);
    const frontX = x + sn * d / 2, frontZ = z + cs * d / 2;
    const curb = nearestRoad(frontX, frontZ);
    assert.ok((curb.x - frontX) * sn + (curb.z - frontZ) * cs > 0, lot.name + ' faces its street');
    const model = recorder();
    assembleBuilding(lot.kit, model.q, w, d, h, lot.modules);
    for (const [bx, by, bz, bw, bh, bd, pitch, roll] of model.boxes) {
      rotation.set(pitch, a, roll, 'YXZ');
      for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const k of [-0.5, 0.5]) {
        point.set(i * bw, j * bh, k * bd).applyEuler(rotation);
        assert.ok(by + point.y <= footprint.h + 1e-6, lot.name + ' roof height');
        const road = nearestRoad(x + bx * cs + bz * sn + point.x, z - bx * sn + bz * cs + point.z);
        assert.ok(road.distance >= road.road.width / 2, lot.name + ' projects into ' + road.road.name);
      }
    }
  }
});

test('returning to a streamed neighbourhood restores the same geometry and facade UVs', () => {
  const city = withCanvas(() => buildCity(new THREE.Scene()));
  const lots = city.buildingLots.slice().sort((a, b) => (a.x + a.z) - (b.x + b.z));
  const west = lots[0], east = lots.at(-1);
  const details = () => city.group.children.filter((mesh) => mesh.name.startsWith('city-detail-'));
  function fingerprints() {
    return details().map((mesh) => {
      const hash = createHash('sha256');
      const arrays = mesh.isInstancedMesh ? [mesh.instanceMatrix, mesh.instanceColor] :
        [mesh.geometry.index, ...Object.values(mesh.geometry.attributes)];
      for (const attr of arrays) hash.update(Buffer.from(attr.array.buffer, attr.array.byteOffset, attr.array.byteLength));
      return mesh.name + hash.digest('hex');
    }).sort();
  }
  city.streaming.update(west, { immediate: true });
  const before = fingerprints(), oldMeshes = details();
  assert.ok(oldMeshes.some((mesh) => mesh.isInstancedMesh));
  assert.ok(oldMeshes.some((mesh) => mesh.geometry.attributes.uv));
  city.streaming.update(east, { immediate: true });
  assert.ok(oldMeshes.some((mesh) => mesh.parent === null));
  city.streaming.update(west, { immediate: true });
  assert.deepEqual(fingerprints(), before);
});

test('arcade planting triples both inventories and leaves room at curbs and delivery stops', () => {
  const city = withCanvas(() => buildCity(new THREE.Scene()));
  const added = city.streetPlanting;
  for (const [kind, baseline] of [['tree',117],['shrub',193]]) {
    const plants = added.filter(plant => plant.kind === kind);
    assert.equal(baseline + plants.length, baseline * 3);
    assert.equal(new Set(plants.map(plant => plant.name)).size,5);
  }
  for (const plant of added) {
    const {x,z,radius} = plant;
    const curb = nearestRoad(x,z);
    assert.ok(curb.distance >= curb.road.width/2 + radius + 1.5);
    assert.ok([spawn,...stops].every(p => Math.hypot(x-p.x,z-p.z) >= radius+4));
  }
});
