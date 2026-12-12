import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/simulation.js';
import { LEVELS, EVENTS } from '../src/levels.js';
import { crossingVariants } from '../src/extra-events.js';
import { sidewalkPeople, sidewalkPose } from '../src/sidewalk.js';

test('each ambient spawn supplies two additional pavement walkers without spending a hazard slot', () => {
  for (const level of LEVELS) for (let seed = 0; seed < 16; seed++) {
    const s = new Simulation(level, seed);
    const ordinary = s.entities.filter(a => a.sidewalk);
    assert.equal(s.pavement.length, ordinary.length * 2);
    for (const a of s.pavement) {
      assert(Math.abs(a.x) - a.width / 2 > level.roadHalfWidth);
      assert(!a.script && !a.eventId);
    }
  }
});

test('twenty prop kits have twenty visible routines that stay on their pavement', () => {
  const s = new Simulation(1);
  s.entities = [];
  s.pavement = [];
  s.addSidewalkWalker(-1, 50);
  const a = s.pavement[0], x = a.x;
  assert.equal(new Set(sidewalkPeople.map(p => p.action)).size, 20);
  s.grid.rebuild([], s.player);
  for (const routine of sidewalkPeople) {
    a.routine = routine;
    a.style = 0;
    s.time = routine.walk + routine.active / 2;
    s.updatePavement(1 / 60);
    assert.equal(a.state, routine.action);
    assert.equal(a.x, x);
    assert(sidewalkPose(a.state, s.time).every(Number.isFinite));
  }
});

test('five distinct paths and the original crossing occupy one E10 slot and match its forecast', () => {
  const paths = new Set();
  for (let i = 0; i <= crossingVariants.length; i++) {
    const s = new Simulation(3, 23);
    s.entities = [];
    s.groups = [];
    s.crossingRandom = () => (i + 0.5) / 6;
    assert(s.stage(EVENTS.E10, 74, -3));
    assert.equal(s.groups.length, 1);
    const g = s.groups[0], actor = g.actors[0];
    assert.equal(g.actors.length, 1);
    assert.equal(g.id, 'E10');
    g.phase = 'active';
    const samples = [];
    for (let frame = 0; frame < 360; frame++) {
      const [x,z] = s.forecast(actor, g, 1/60);
      g.t += 1/60;
      s.maneuver(g,1/60);
      assert(Math.hypot(x-actor.x,z-actor.z) < 1e-5);
      if (frame % 60 === 59) samples.push([x,z]);
    }
    assert(samples.some(([x]) => x < s.level.roadHalfWidth - 1));
    paths.add(JSON.stringify(samples));
  }
  assert.equal(paths.size, 6);
});
