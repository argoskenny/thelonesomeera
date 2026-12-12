import { hazardSeed } from '../scripts/hazard-seeds.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/world.js';
import { LEVELS } from '../src/levels.js';
import { Simulation } from '../src/simulation.js';
import { fixture } from './scene-fixture.js';

test('chase camera, actors and reflected geometry survive all route and quality changes', async (t) => {
  const gpu = fixture();
  const world = createWorld(gpu.canvas, gpu);
  t.after(() => world.dispose());
  const relevant = new Set();
  for (const level of LEVELS) {
    const sim = new Simulation(level.id, '21');
    await world.prepare(level, 'auto');
    for (const quality of ['auto', 'high', 'low']) {
      const narrow = quality === 'low';
      gpu.canvas.clientWidth = narrow ? 390 : 1366;
      gpu.canvas.clientHeight = narrow ? 844 : 768;
      // Traverse at least one street-module boundary using the real traffic clock.
      for (let j = 0; j < 80; j++) sim.step(1 / 60, { steer: 0, throttle: 0 });
      const before = gpu.passes;
      world.render(sim, { quality, reducedMotion: narrow });
      assert.equal(gpu.camera.aspect, gpu.canvas.clientWidth / gpu.canvas.clientHeight);
      assert(gpu.camera.projectionMatrix.elements.every(Number.isFinite));
      assert.equal(world.stats.segments, narrow ? 5 : 6);
      assert(world.stats.actors > 0 && world.stats.actors <= sim.entities.length + sim.pavement.length);
      assert.equal(
        gpu.passes - before,
        quality === 'high' || (quality === 'auto' && level.id > 2) ? 2 : 1,
      );
      assert(!gpu.target);
      const modules = [];
      gpu.scene.traverseVisible((object) => {
        assert(object.matrixWorld.elements.every(Number.isFinite), level.name);
        if (object.name === 'Taiwan street frontages') modules.push(object.matrixWorld.elements[14]);
        if (object.isInstancedMesh) {
          assert(object.count <= object.instanceMatrix.count);
          assert(object.instanceMatrix.array.subarray(0, object.count * 16).every(Number.isFinite));
        }
        if (object.isMesh && object.material.map?.image?.src)
          relevant.add(object.material.map.image.src.split('/').pop());
      });
      assert.equal(modules.length, world.stats.segments);
      modules.sort((a, b) => a - b);
      for (let i = 1; i < modules.length; i++) assert(Math.abs(modules[i] - modules[i - 1] - 48) < 1e-6);
      assert(modules[0] < -96 && modules.at(-1) > 0);
    }
    assert(sim.player.z > 24);
  }
  for (const image of [
    'rider',
    'street-actors',
    'taipei',
    'taipei-night',
    'asphalt',
    'facades-signs',
    'camphor',
  ])
    assert(relevant.has(image + '.webp'), image);
  world.dispose();
  assert.equal(gpu.scene.children.length, 0);
});

test('new rides reuse the road layout safely after recycling eight modules', async (t) => {
  const gpu = fixture(844, 390);
  const world = createWorld(gpu.canvas, gpu);
  t.after(() => world.dispose());
  const sim = new Simulation(1, 'deep');
  for (const z of [0, 24, 49, 194, 355, 384, 610, 786, 799, 0]) {
    sim.player.z = z;
    world.render(sim, { quality: 'high' });
    const features = [];
    gpu.scene.traverseVisible((object) => {
      if (object.name === 'Taiwan street frontages')
        features.push({ z: object.matrixWorld.elements[14], ids: object.userData.buildings });
    });
    assert.equal(features.length, 6);
    assert(features.some((f) => Math.abs(f.z) <= 24));
    assert.equal(new Set(features.map((f) => f.z)).size, 6);
  }
});

test('all 36 active hazards have their own rendered actor at the matching simulation coordinates', (t) => {
  const gpu = fixture();
  const world = createWorld(gpu.canvas, gpu);
  t.after(() => world.dispose());
  for (let n = 1; n <= 36; n++) {
    const id = 'E' + String(n).padStart(2, '0');
    const sim = new Simulation(5, hazardSeed(id), { event: id });
    let found = false;
    for (let step = 0; step < 2500 && sim.status === 'running'; step++) {
      const x = sim.player.x;
      sim.step(0.05, { steer: x > 0.15 ? -0.28 : x < -0.1 ? 0.28 : 0, throttle: 0 });
      const hazard = sim.groups.find(
        (g) =>
          g.id === id &&
          g.phase === 'active' &&
          g.t >= 0.9 &&
          g.actors.some((a) => a.z >= sim.player.z + 4 && a.z <= sim.player.z + 55),
      );
      if (!hazard) continue;
      const ahead = hazard.actors.filter((a) => a.z >= sim.player.z + 4 && a.z <= sim.player.z + 55);
      if (!ahead.length) continue;
      world.render(sim, { quality: 'auto' });
      for (const actor of ahead) {
        const match = gpu.scene.children.find(
          (o) =>
            o.visible &&
            Math.abs(o.position.x - actor.x) < 1e-6 &&
            Math.abs(o.position.z + actor.z - sim.player.z) < 1e-6,
        );
        assert(match, id + ' ' + actor.type);
        let triangles = 0;
        match.traverseVisible((o) => {
          if (o.isMesh)
            triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
        });
        assert(triangles > 0, id + ' ' + actor.type);
      }
      found = true;
      break;
    }
    assert(found, id);
  }
});
