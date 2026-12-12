import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTraffic } from '../src/traffic.js';
import { VEHICLES, fleetStyles } from '../src/vehicles.js';
import { spawn } from '../src/world.js';
import { realisticModel } from '../src/real/traffic-art.js';
import { parkedScooter, parkedBicycle } from '../src/real/traffic-actors.js';

test('every realistic fleet style has a finite indexed mesh, a lighter LOD and the same vehicle footprint', () => {
  for (const [kind, dimensions] of Object.entries(VEHICLES)) {
    for (const [variant, style] of fleetStyles(kind).entries()) {
      const near = realisticModel(kind, variant);
      const far = realisticModel(kind, variant, true);
      assert.equal(near.geometry.name, style.name);
      assert.ok(near.material.isMeshStandardMaterial);
      assert.ok(far.geometry.index.count < near.geometry.index.count);
      for (const { geometry } of [near, far]) {
        const n = geometry.attributes.position.count;
        assert.ok(n > 0 && geometry.index.array.every((v) => v < n));
        for (const attribute of Object.values(geometry.attributes)) {
          assert.equal(attribute.count, n);
          assert.ok(attribute.array.every(Number.isFinite), style.name);
        }
      }
      // A pedestrian's umbrella and swinging hands can extend beyond the torso.
      if (kind === 'pedestrian') continue;
      const size = near.geometry.boundingBox.getSize(new THREE.Vector3());
      assert.ok(Math.abs(near.geometry.boundingBox.min.y) < 0.01, style.name);
      assert.ok(Math.abs(size.x - dimensions.w) < 0.04, style.name);
      assert.ok(Math.abs(size.z - dimensions.l) < 0.04, style.name);
    }
  }
});

test('presenting both editions and restarting with the same seeds preserves actor paths and contacts', () => {
  const classic = createTraffic(new THREE.Scene(), 817);
  const scene = new THREE.Scene();
  const realistic = createTraffic(scene, 817, undefined, true);
  const snapshot = (traffic) =>
    traffic.actors.map(({ id, kind, variant, x, z, heading, speed, state, door }) => [
      id,
      kind,
      variant,
      x,
      z,
      heading,
      speed,
      state,
      door,
    ]);
  const player = { ...spawn, speed: 2 };
  for (const seed of [817, 9]) {
    for (const fleet of [classic, realistic]) {
      fleet.reset(seed);
      fleet.present(player);
      for (let i = 0; i < 6; i++) fleet.update(1 / 30, player);
      fleet.present(player);
    }
    assert.deepEqual(snapshot(realistic), snapshot(classic));
    assert.deepEqual(realistic.contacts(player.x, player.z), classic.contacts(player.x, player.z));
    assert.deepEqual(realistic.renderStats, classic.renderStats);
    assert.ok(realistic.renderStats.near && realistic.renderStats.distant);
    let animated = 0;
    scene.traverse((mesh) => {
      if (!mesh.isInstancedMesh || !mesh.visible) return;
      assert.ok(mesh.count <= mesh.instanceMatrix.count);
      if (!mesh.morphTexture) return;
      assert.equal(mesh.morphTexture.image.height, mesh.instanceMatrix.count);
      assert.ok(mesh.morphTexture.image.data.every(Number.isFinite));
      animated++;
    });
    assert.ok(animated > 0);
    assert.equal(scene.getObjectByName('交通號誌燈').geometry.type, 'CylinderGeometry');
  }
});

test('parked scooters and docked bikes use shared static meshes without riders or animated weight textures', () => {
  for (const far of [false, true]) {
    for (const data of [parkedScooter(7, far), parkedBicycle(far)]) {
      data.geometry.computeBoundingBox();
      assert.ok(data.geometry.boundingBox.max.y < 1.4);
      assert.equal(data.geometry.morphAttributes.position, undefined);
    }
    assert.equal(parkedScooter(7, far), parkedScooter(15, far));
  }
});
