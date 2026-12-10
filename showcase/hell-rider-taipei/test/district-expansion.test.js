import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bounds, expansionBlocks, nearestRoad, nodes, outerRingFirstRoad, roads, routeBetween, spawn, stops } from '../src/world.js';
import { roadFurniture } from '../src/road-furniture.js';
import { createSurvey } from '../src/survey.js';

const coreBounds = { minX: -222, maxX: 192, minZ: -171, maxZ: 150 };
const previousBounds = { minX: -267, maxX: 364, minZ: -253, maxZ: 304 };
const area = (b) => (b.maxX - b.minX) * (b.maxZ - b.minZ);
const length = (rs) => rs.reduce((sum, r) => sum + r.length, 0);

// Count the rendered road rectangles and twelve-sided junctions on a 0.5 m grid.
// Intersections count only once. Exclude the full footprint of each new fixed fixture.
function sampledRoadArea(rs, extent, fixtures = []) {
  const step = 0.5;
  const width = (extent.maxX - extent.minX) / step,
    depth = (extent.maxZ - extent.minZ) / step;
  const surface = new Uint8Array(width * depth);
  function paint(x, z, rx, rz, inside, mark = 1) {
    const left = Math.max(0, Math.floor((x - rx - extent.minX) / step));
    const right = Math.min(width - 1, Math.ceil((x + rx - extent.minX) / step));
    const top = Math.max(0, Math.floor((z - rz - extent.minZ) / step));
    const bottom = Math.min(depth - 1, Math.ceil((z + rz - extent.minZ) / step));
    for (let j = top; j <= bottom; j++) {
      const dz = extent.minZ + (j + 0.5) * step - z;
      for (let i = left; i <= right; i++) {
        const dx = extent.minX + (i + 0.5) * step - x;
        if (inside(dx, dz)) surface[j * width + i] = mark;
      }
    }
  }
  function rectangle(x, z, ux, uz, len, width, mark) {
    const rx = (Math.abs(ux) * len + Math.abs(uz) * width) / 2;
    const rz = (Math.abs(uz) * len + Math.abs(ux) * width) / 2;
    paint(
      x,
      z,
      rx,
      rz,
      (dx, dz) => Math.abs(dx * ux + dz * uz) <= len / 2 && Math.abs(dx * uz - dz * ux) <= width / 2,
      mark,
    );
  }
  const junctionRadii = new Map();
  for (const r of rs) {
    const a = nodes[r.a],
      b = nodes[r.b];
    for (const n of [a, b]) junctionRadii.set(n, Math.max(junctionRadii.get(n) || 0, r.width / 2));
    rectangle(
      (a.x + b.x) / 2,
      (a.z + b.z) / 2,
      (b.x - a.x) / r.length,
      (b.z - a.z) / r.length,
      r.length,
      r.width,
      1,
    );
  }
  const normals = Array.from({ length: 6 }, (_, i) => {
    const theta = ((i + 0.5) * Math.PI) / 6;
    return [Math.cos(theta), Math.sin(theta)];
  });
  for (const [n, r] of junctionRadii) {
    const limit = r * Math.cos(Math.PI / 12);
    paint(n.x, n.z, r, r, (x, z) => normals.every(([cx, cz]) => Math.abs(x * cx + z * cz) <= limit));
  }
  for (const f of fixtures) rectangle(f.x, f.z, f.dx, f.dz, f.length, f.width, 0);
  return surface.reduce((n, pixel) => n + pixel, 0) * step ** 2;
}

test('district more than doubles in bounds, connected street length and paved riding surface', (t) => {
  assert.equal(outerRingFirstRoad, 112);
  const originalRoads = roads.slice(0, outerRingFirstRoad);
  const originalFixtures = roadFurniture.filter((site) => site.roadId < outerRingFirstRoad);
  const originalSurface = sampledRoadArea(originalRoads, previousBounds, originalFixtures);
  const newSurface = sampledRoadArea(roads, bounds, roadFurniture);
  t.diagnostic(
    'Paved street area in square metres, sampled every 0.5 m: ' + originalSurface + ' -> ' + newSurface,
  );
  assert.ok(area(bounds) >= 2 * area(previousBounds));
  assert.ok(length(roads) >= 2 * length(originalRoads));
  assert.ok(newSurface >= 2 * originalSurface);
  assert.equal(expansionBlocks.length, 26 + 57);
  for (const block of expansionBlocks) {
    assert.equal(block.corners.length, 4);
    assert.ok(block.corners.every((n) => nodes[n.id] === n));
  }
});

test('a delivery loop visits northern, eastern and southern streets and returns to dispatch', () => {
  const tour = [
    spawn,
    ...['yongji-rice', 'yongchun-market', 'wuxing-rice'].map((id) => stops.find((s) => s.id === id)),
    spawn,
  ];
  for (let i = 1; i < tour.length; i++) {
    const from = tour[i - 1],
      to = tour[i];
    const path = routeBetween(from.x, from.z, to.x, to.z);
    assert.deepEqual(path[0], { x: from.x, z: from.z });
    assert.deepEqual(path.at(-1), { x: to.x, z: to.z });
    assert.ok(path.length > 4);
  }
  assert.ok(
    tour[1].z < coreBounds.minZ && tour[2].x > coreBounds.maxX && tour[3].z > coreBounds.maxZ,
  );
});

test('the new northern, eastern and southern streets are reachable in both directions', () => {
  const reached = new Set();
  for (const road of roads.slice(outerRingFirstRoad)) {
    const a = nodes[road.a], b = nodes[road.b];
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    assert.equal(nearestRoad(x, z).road, road);
    assert.deepEqual(routeBetween(spawn.x, spawn.z, x, z).at(-1), { x, z });
    assert.deepEqual(routeBetween(x, z, spawn.x, spawn.z).at(-1), { x: spawn.x, z: spawn.z });
    if (x > previousBounds.maxX) reached.add('east');
    if (z < previousBounds.minZ) reached.add('north');
    if (z > previousBounds.maxZ) reached.add('south');
  }
  assert.deepEqual(reached, new Set(['east', 'north', 'south']));
});

test('indexed street lookup agrees with a full scan at junctions and across the map boundary', () => {
  const points = [...nodes];
  for (let x = bounds.minX - 60; x <= bounds.maxX + 60; x += 23)
    for (let z = bounds.minZ - 60; z <= bounds.maxZ + 60; z += 29) points.push({ x, z });
  for (const { x, z } of points) {
    let bestRoad, bestSq = Infinity;
    for (const road of roads) {
      const a = nodes[road.a], b = nodes[road.b];
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (road.length ** 2)));
      const sq = (x - (a.x + t * dx)) ** 2 + (z - (a.z + t * dz)) ** 2;
      if (sq < bestSq) {
        bestRoad = road;
        bestSq = sq;
      }
    }
    const nearest = nearestRoad(x, z);
    assert.equal(nearest.road, bestRoad);
    assert.equal(nearest.distance, Math.sqrt(bestSq));
  }
});

test('overview fits every junction in landscape and portrait and restores the riding camera', () => {
  const canvas = { style: {}, addEventListener() {}, clientWidth: 900, clientHeight: 600 };
  const priorWindow = globalThis.window;
  globalThis.window = { addEventListener() {} };
  try {
    const survey = createSurvey(canvas, null);
    const viewport = new THREE.Vector3();
    for (const aspect of [16 / 9, 390 / 844]) {
      const camera = new THREE.PerspectiveCamera(58, aspect, 0.13, 780);
      camera.position.set(5, 4, 2);
      survey.enter(camera);
      camera.updateMatrixWorld();
      for (const n of nodes) {
        viewport.set(n.x, 0, n.z).project(camera);
        assert.ok(Math.abs(viewport.x) < 0.95 && Math.abs(viewport.y) < 0.85 && Math.abs(viewport.z) < 1);
      }
      survey.leave();
      assert.deepEqual(camera.position.toArray(), [5, 4, 2]);
      assert.equal(camera.far, 780);
      assert.equal(camera.fov, 58);
    }
  } finally {
    if (priorWindow) globalThis.window = priorWindow;
    else delete globalThis.window;
  }
});
