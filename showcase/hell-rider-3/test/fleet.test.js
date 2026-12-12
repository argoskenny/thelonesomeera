import { sidewalkById } from '../src/sidewalk.js';
import { LEVELS } from '../src/levels.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FLEET, fleetModel, pickFleetModel } from '../src/fleet.js';
import { buildAuto } from '../src/auto.js';
import { createStreetActors } from '../src/street-actors.js';
import { fixture } from './scene-fixture.js';

test('the 100 road users have distinct render assets, correctly sized cars and animated riders and walkers', (t) => {
  const rendering = fixture(),
    actors = createStreetActors();
  t.after(() => {
    actors.dispose();
    rendering.dispose();
  });
  const counts = {},
    shapes = new Set();
  for (const model of FLEET) {
    counts[model.group] = (counts[model.group] || 0) + 1;
    assert.equal(fleetModel(model.id), model);
    let geometry;
    if (model.group === 'vehicle') {
      geometry = buildAuto(model.type, 0, model.id);
      const { min, max } = geometry.boundingBox;
      assert(Math.abs(max.x - min.x - model.width) < 0.00001, model.name + ' width');
      assert(Math.abs(max.z - min.z - model.length) < 0.00001, model.name + ' length');
      assert(
        Math.abs(max.x + min.x) < 0.00001 && Math.abs(max.z + min.z) < 0.00001,
        model.name + ' center',
      );
      assert(geometry.userData.lights.front.every(Number.isFinite));
      assert(geometry.userData.lights.rear.every(Number.isFinite));
    } else {
      const { group, update } = actors.create(model.type, 0, model.id);
      const mesh = group.children[0];
      geometry = mesh.geometry;
      const state = { speed: 2, style: 0.42, dir: 1, x: 3, state: 'walk', heading: 0.32 };
      update(state, 'morning', 0);
      const pose = mesh.morphTargetInfluences.slice();
      update(state, 'morning', 0.1);
      assert(mesh.morphTargetInfluences.every(Number.isFinite), model.name);
      assert.notDeepEqual(pose, mesh.morphTargetInfluences, model.name);
    }
    const hash = createHash('sha256');
    for (const { array } of Object.values(geometry.attributes)) {
      assert(array.every(Number.isFinite), model.name);
      hash.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
    }
    const digest = hash.digest('hex');
    assert(!shapes.has(digest), model.name);
    shapes.add(digest);
    if (model.group === 'vehicle') geometry.dispose();
  }
  assert.deepEqual(counts, { vehicle: 30, motorcycle: 20, cycle: 20, person: 30 });
});
test('new builds and legacy silhouettes are all eligible; preferred routes weight local kits', () => {
  const poolType = (m) => (sidewalkById.has(m.id) ? 'sidewalk' : m.type);
  const types = new Set(FLEET.map(poolType));
  for (const type of types) {
    for (const { id: level } of LEVELS) {
      const observed = new Map();
      for (let n = 0; n < 2048; n++) {
        const chosen = pickFleetModel(type, level, () => (n + 0.5) / 2048);
        const id = chosen?.id ?? null;
        observed.set(id, 1 + (observed.get(id) || 0));
      }
      assert.equal(observed.has(null), type !== 'sidewalk');
      for (const model of FLEET.filter((m) => poolType(m) === type))
        assert(observed.has(model.id), model.id);
      const favored = FLEET.find((m) => poolType(m) === type && m.routes.includes(String(level)));
      const ordinary = FLEET.find((m) => poolType(m) === type && !m.routes.includes(String(level)));
      if (favored && ordinary) assert(observed.get(favored.id) > observed.get(ordinary.id) * 3.8);
    }
  }
  assert.equal(
    pickFleetModel('island', 1, () => 0.5),
    null,
  );
});

test('all 100 builds spawn as ordinary road or sidewalk users with model-sized collision bounds', async () => {
  const { Simulation } = await import('../src/simulation.js');
  const seen = new Set();
  for (let seed = 0; seed < 48 && seen.size < FLEET.length; seed++) {
    for (const { id: level } of LEVELS) {
      const sim = new Simulation(level, seed);
      for (const actor of [...sim.entities, ...sim.pavement]) {
        if (actor.eventId || !actor.modelId) continue;
        const model = fleetModel(actor.modelId);
        assert.equal(actor.type, model.type);
        assert.equal(actor.width, model.width);
        assert.equal(actor.length, model.length);
        if (model.type === 'pedestrian') assert(actor.sidewalk);
        seen.add(actor.modelId);
      }
    }
  }
  assert.deepEqual([...seen].sort(), FLEET.map((model) => model.id).sort());
});
