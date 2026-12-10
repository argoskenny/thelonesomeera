import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CITY_DETAIL_RADIUS, createCityStreaming } from '../src/city-streaming.js';

function fixture(xs) {
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const draws = [];
  const stream = createCityStreaming(
    group,
    cube,
    { texture: null, uv: () => [0.05, 0.05, 0.95, 0.95] },
    (lot) => {
      draws.push(lot.x);
      stream.box([lot.x, 5, 1, lot.w, lot.h, lot.d, '#996633']);
      stream.panel([lot.x, 5, 4, 3, 4, 0, 'wall']);
    },
  );
  for (const x of xs) stream.addLot({ x, z: 1, w: 5, d: 6, h: 10, a: 0 }, '#996633');
  return { stream, group, cube, draws };
}

test('loads intersecting 500 m cells in distance order before drawing any far silhouettes', () => {
  const { group, stream, draws } = fixture([900, 650, 545, 460, 375, 290, 205, 120, 35]);
  assert.equal(CITY_DETAIL_RADIUS, 500);
  assert.equal(group.children.length, 0);
  const rider = { x: 10, z: 1 };
  stream.update(rider);
  assert.ok(draws.length && stream.stats.pendingNear > 0);
  assert.equal(stream.stats.proxyCells, 0);
  assert.equal(draws[0], 35);
  while (stream.stats.pendingNear) {
    stream.update(rider);
    if (stream.stats.pendingNear) assert.equal(stream.stats.proxyCells, 0);
  }
  stream.update(rider, { immediate: true });
  // The cell beginning at x=510 meets the circle exactly.
  assert.deepEqual(draws, [35, 120, 205, 290, 375, 460, 545]);
  assert.equal(stream.stats.detailCells, 7);
  assert.equal(stream.stats.proxyCells, 1);
  assert.equal(stream.stats.residentDetailPanels, 7);
  for (let i = 0; i < 20; i++) stream.update(rider);
  assert.equal(draws.length, 7);
});

test('moving the focus releases detail GPU resources and revisiting restores one copy', () => {
  const { stream, group, cube, draws } = fixture([35, 1090]);
  stream.update({ x: 35, z: 1 }, { immediate: true });
  const old = group.children.slice();
  let boxDisposed = 0,
    panelDisposed = 0,
    cubeDisposed = 0;
  old.find((mesh) => mesh.isInstancedMesh).addEventListener('dispose', () => boxDisposed++);
  old.find((mesh) => !mesh.isInstancedMesh).geometry.addEventListener('dispose', () => panelDisposed++);
  cube.addEventListener('dispose', () => cubeDisposed++);
  stream.update({ x: 1090, z: 1 }, { immediate: true, overview: true });
  assert.deepEqual(draws, [35, 1090]);
  assert.equal(boxDisposed, 1);
  assert.equal(panelDisposed, 1);
  assert.equal(cubeDisposed, 0);
  assert.ok(old.every((mesh) => !mesh.parent));
  assert.equal(stream.stats.residentLots, 1);
  assert.equal(stream.stats.proxyCells, 1);
  stream.update({ x: 35, z: 1 }, { immediate: true });
  assert.deepEqual(draws, [35, 1090, 35]);
  assert.equal(stream.stats.proxyCells, 0);
  assert.equal(stream.stats.residentLots, 1);
  assert.equal(group.children.filter((mesh) => mesh.visible).length, 2);
});

test('a move while warming replaces the pending queue with cells near the new position', () => {
  const { stream, draws } = fixture([35, 120, 205, 290, 375, 460, 545, 1220]);
  stream.update({ x: 10, z: 1 });
  assert.ok(stream.stats.pendingNear > 0);
  const previous = draws.length;
  stream.update({ x: 1220, z: 1 }, { immediate: true });
  assert.deepEqual(draws.slice(previous), [1220]);
  assert.equal(stream.stats.residentDetailBoxes, 1);
  assert.equal(stream.stats.pendingNear, 0);
});

test('a midrange facade upgrades and downgrades as the rider crosses the full-detail radius', () => {
  const group = new THREE.Group();
  const stream = createCityStreaming(
    group,
    new THREE.BoxGeometry(),
    { texture: null, uv: () => null },
    (lot, full) => {
      stream.box([lot.x, 5, 1, 8, 10, 8, '#999999']);
      if (full) stream.box([lot.x, 11, 1, 1, 1, 1, '#999999']);
    },
  );
  stream.addLot({ x: 375, z: 1, w: 8, d: 8, h: 10, a: 0 }, '#999999');
  function visit(x) {
    stream.update({ x, z: 1 }, { immediate: true });
    assert.equal(stream.stats.residentLots, 1);
    assert.equal(group.children.filter((o) => o.visible).length, 1);
    return [stream.stats.fullCells, stream.stats.midCells, stream.stats.residentDetailBoxes];
  }
  assert.deepEqual(visit(0), [0, 1, 1]);
  assert.deepEqual(visit(375), [1, 0, 2]);
  assert.deepEqual(visit(0), [0, 1, 1]);
});

test('crossing the 500 m boundary on a small movement admits the new cell immediately', () => {
  const { stream } = fixture([545]);
  stream.update({ x: 9.5, z: 1 }, { immediate: true });
  assert.equal(stream.stats.residentLots, 0);
  stream.update({ x: 10, z: 1 }, { immediate: true });
  assert.equal(stream.stats.residentLots, 1);
});
