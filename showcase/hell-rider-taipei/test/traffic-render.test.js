import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createTraffic } from '../src/traffic.js';
import { spawn } from '../src/world.js';

test('traffic changes detail with the street camera and fits every instance after a shift reset', () => {
  const scene = new THREE.Scene();
  const traffic = createTraffic(scene, 817);
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 780);
  camera.position.set(spawn.x - 5, 3, spawn.z);
  camera.lookAt(spawn.x + 70, 1, spawn.z);
  for (const seed of [817, 9, 31]) {
    traffic.reset(seed);
    traffic.present(spawn, camera);
    const street = traffic.renderStats;
    assert.ok(street.near > 0 && street.distant > 0);
    assert.equal(street.near + street.distant, street.submitted);
    assert.equal(street.vehicles + street.motorcycles + street.bicycles + street.pedestrians, street.submitted);
    assert.ok(street.submitted < traffic.actors.length);

    traffic.present(null);
    assert.equal(traffic.renderStats.submitted, traffic.actors.length);
    scene.traverse((mesh) => {
      if (mesh.isInstancedMesh) assert.ok(mesh.count <= mesh.instanceMatrix.count);
    });
    camera.lookAt(spawn.x - 70, 1, spawn.z);
    traffic.present(spawn, camera);
    assert.notEqual(traffic.renderStats.submitted, street.submitted);
    camera.lookAt(spawn.x + 70, 1, spawn.z);
  }
});

test('a following truck cannot block the chase boom; a truck in front stays in view', async () => {
  const { trafficBoomLimits } = await import('../src/chase-camera.js');
  const p = { x: 0, z: 0, heading: 0, speed: 0 },
    boom = 5.75;
  const truck = { kind: 'truck', variant: 0, width: 2.18, length: 5.82, heading: 0, speed: 4, x: 0, z: 5.2 };
  const behind = trafficBoomLimits([truck], p, 0, -1, boom, 3.25);
  assert.ok(behind.clear < 2 && behind.clear > 0.4);
  assert.ok(behind.approaching < behind.clear);
  assert.equal(trafficBoomLimits([{ ...truck, z: -5.2 }], p, 0, -1, boom, 3.25).clear, boom);
  assert.equal(trafficBoomLimits([{ ...truck, x: 4 }], p, 0, -1, boom, 3.25).clear, boom);
});
