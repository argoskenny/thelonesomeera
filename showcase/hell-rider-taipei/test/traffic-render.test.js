import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createTraffic } from '../src/traffic.js';
import { edges, roadPoint, signalNodes, signalState } from '../src/traffic-simulation.js';
import { spawn } from '../src/world.js';

test('nearby traffic lights share one batch and keep the simulated phase after the rider returns', () => {
  const scene = new THREE.Scene();
  const traffic = createTraffic(scene, 817);
  const lamps = scene.getObjectByName('交通號誌燈');
  const edge = edges.find((edge) => signalNodes.has(edge.to));
  const center = roadPoint(edge, edge.length - 0.079, edge.road.width * 0.5 + 0.57 - 2.6);
  const lit = [0xff6451, 0xffc650, 0x70f3a0];
  const dim = [0x693c38, 0x655442, 0x325347];
  function checkLocal() {
    traffic.present(center);
    assert.ok(lamps.count > 0 && lamps.count < lamps.instanceMatrix.count);
    const phase = ['red', 'amber', 'green'].indexOf(signalState(edge, traffic.time));
    for (let i = 0; i < 3; i++) {
      const color = new THREE.Color();
      lamps.getColorAt(i, color);
      assert.equal(color.getHex(), i === phase ? lit[i] : dim[i]);
    }
  }
  checkLocal();
  traffic.present({ x: 3000, z: 3000 });
  assert.equal(lamps.count, 0);
  assert.equal(lamps.visible, false);
  traffic.update(0.14, spawn);
  checkLocal();
});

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
