import { sidewalkById } from '../src/sidewalk.js';
import { LEVELS } from '../src/levels.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FLEET, fleetModel, pickFleetModel } from '../src/fleet.js';
import { buildVehicle } from '../src/models.js';

test('fleet adds exactly 30 cars, 20 motorbikes, 20 cycles and 30 people with unique geometry', () => {
  const counts = {},
    shapes = new Set();
  for (const model of FLEET) {
    counts[model.group] = (counts[model.group] || 0) + 1;
    assert.equal(fleetModel(model.id), model);
    const geometry = buildVehicle(model.type, 0, model.id);
    const p = geometry.getAttribute('position').array;
    assert(p.every(Number.isFinite), model.name);
    const digest = createHash('sha256')
      .update(Buffer.from(p.buffer, p.byteOffset, p.byteLength))
      .digest('hex');
    assert(!shapes.has(digest), model.name);
    shapes.add(digest);
    const { min, max } = geometry.boundingBox;
    assert(Math.abs(max.x - min.x - model.width) < 0.00001, model.name + ' width');
    assert(Math.abs(max.z - min.z - model.length) < 0.00001, model.name + ' length');
    assert(
      Math.abs(max.x + min.x) < 0.00001 && Math.abs(max.z + min.z) < 0.00001,
      model.name + ' center',
    );
    geometry.dispose();
  }
  assert.deepEqual(counts, { vehicle: 30, motorcycle: 20, cycle: 20, person: 30 });
});
test('new builds and legacy silhouettes are all eligible; preferred routes weight local kits', () => {
  const poolType = m => sidewalkById.has(m.id) ? 'sidewalk' : m.type;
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
      for (const model of FLEET.filter((m) => poolType(m) === type)) assert(observed.has(model.id), model.id);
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
