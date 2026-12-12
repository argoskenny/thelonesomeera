import { driveInput } from '../scripts/test-rider.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, LEVELS, roadFeatureAt } from '../src/levels.js';
import { Simulation } from '../src/simulation.js';

// Each assertion describes an observable conflict in road coordinates. It holds
// across the narrow night market and the wide avenue, irrespective of body style.
const scenarios = {
  E17: [
    2,
    (p) => {
      assert(p(0).x < 0 && p(1.5).x > 1 && p(5).x < 0);
      assert(p(0).z > p(0, 1).z && p(4.5).z < p(4.5, 1).z);
    },
  ],
  E18: [
    1,
    (p, h) => {
      assert(p(0).x < 0 && p(2.6).x > 0 && p(4.8).x > h);
      assert(p(2.6).z < p(0).z && p(0.8).indicator === -1);
    },
  ],
  E19: [
    3,
    (p) => {
      assert(p(0).x < 0 && p(1.8).x > 0 && p(2.2).speed < 0.01 && p(5.9).x < 0);
      assert(p(5, 1).fixed && p(5, 2).fixed);
    },
  ],
  E20: [
    2,
    (p) => {
      assert(p(0).z > p(0, 1).z && p(2.1).z < p(2.1, 1).z);
      assert(p(2, 1).speed < 0.01 && p(5, 1).x > 0);
    },
  ],
  E21: [
    1,
    (p) => {
      assert(p(0.8).z > p(0).z && p(2.5).z < p(0.8).z && p(2.5).x < p(0).x);
      assert(Math.cos(p(2.5).heading) > 0 && p(5.7).x > p(0).x && p(5.7).speed < 0.01);
    },
  ],
  E22: [
    1,
    (p) => {
      assert(p(0.75).x < p(0).x && p(1.25).speed < 0.01);
      assert(p(3).x < p(1.25).x - 2 && p(5).z > p(0).z + 10);
    },
  ],
  E23: [
    2,
    (p) => {
      assert(p(0.4).speed < 0.01 && p(3).x < p(0).x - 2);
      assert(p(1.9).indicator === -1 && p(4, 1).z > p(0, 1).z + 10);
    },
  ],
  E24: [
    2,
    (p, h) => {
      assert(p(0).type === 'pedestrian' && p(0).x > p(0, 1).x && p(0).x < h);
      assert(p(1.9).speed < 0.01 && p(4.4).x > h && p(4, 1).fixed);
    },
  ],
  E25: [
    3,
    (p) => {
      assert(p(0, 1).z < p(0).z && p(0).z < p(0, 2).z);
      assert(p(1.4).speed < 0.01 && p(5.3).x < p(0).x - 6);
    },
  ],
  E26: [
    3,
    (p) => {
      assert(p(2.8).x < p(0, 1).x - 1.5 && p(3.5).braking);
      assert(p(4.8).speed < 0.01 && p(4, 1).speed < 0.01 && p(4, 2).x < p(0, 2).x - 4);
    },
  ],
  E27: [
    2,
    (p) => {
      assert(p(1.5).x < p(0).x - 3 && p(2.5).speed < 0.01);
      assert(p(3, 1).x < p(0, 1).x && p(5.8).x < p(2.5).x - 6);
    },
  ],
  E28: [
    2,
    (p) => {
      assert(p(1.5).z > p(0).z + 3 && p(3).speed < 0.01);
      assert(p(2.8, 1).x < p(0, 1).x && p(5.6).x < p(1.5).x - 5);
    },
  ],
  E29: [
    2,
    (p, h) => {
      assert(p(0).x < p(0, 1).x && p(3).x > p(3, 1).x && p(4.8).x > h);
      assert(p(3, 1).braking && p(3, 1).z < p(3).z);
    },
  ],
  E30: [
    2,
    (p) => {
      assert(p(2, 1).door > 0.95 && p(2).x < p(0).x - 1.2);
      assert(p(5).z > p(5, 1).z && p(5, 1).door < 0.1 && p(5).x > p(3).x);
    },
  ],
  E31: [
    2,
    (p) => {
      assert(p(0, 1).x - p(0).x >= 1.9 && p(2).z < p(2, 1).z);
      assert(Math.abs(p(5.7).x - p(5.7, 1).x) < 0.1 && p(5.7, 1).z - p(5.7).z > 4);
    },
  ],
  E32: [
    1,
    (p, h) => {
      assert(p(0).x > h && p(2.1).x < h - 3 && p(2.5).speed < 0.01);
      assert(p(5.7).x > h && Math.sin(p(5.2).heading) > 0.8);
    },
  ],
  E33: [
    2,
    (p) => {
      assert(p(3).x < p(3, 1).x - 1.5 && p(3).z < p(0).z - 7);
      assert(p(5.3).x > p(3).x && p(4, 1).fixed);
    },
  ],
  E34: [
    2,
    (p) => {
      assert(p(0).type === 'debris' && p(2.8).x < p(0).x - 2 && p(2.8).z > p(0).z + 1.9);
      assert(p(4).speed < 0.01 && p(4, 1).z > p(0, 1).z + 12);
    },
  ],
  E35: [
    1,
    (p, h) => {
      assert(p(0).x > h && p(3.7).x < h && Math.sin(p(1).heading) > 0.9);
      assert(p(1.9).speed < 0.01 && p(5.5).z > p(3.7).z + 4);
    },
  ],
  E36: [
    4,
    (p) => {
      assert(p(1.4).speed < 0.01 && p(1.4, 1).z > p(0, 1).z + 3);
      assert(p(4).x < p(4, 2).x - 3 && p(5.6).z > p(5.6, 2).z && p(5.6, 3).fixed);
    },
  ],
};
const fps = 60;

function clearStage(level, id) {
  const sim = new Simulation(level, 37);
  sim.entities = [];
  sim.groups = [];
  assert(sim.stage(EVENTS[id], 70, -4), id + ' must fit at its initial location');
  return sim;
}

function capture(sim, g) {
  const frames = [];
  function snapshot() {
    return g.actors.map(({ type, x, z, heading, speed, braking, indicator, door, fixed }) => ({
      type,
      x,
      z,
      heading,
      speed,
      braking,
      indicator,
      door,
      fixed,
    }));
  }
  g.phase = 'warning';
  sim.prepare(g, 0.1);
  g.phase = 'active';
  frames.push(snapshot());
  for (let frame = 1; frame <= Math.round(EVENTS[g.id].duration * fps); frame++) {
    const next = g.actors.map((a) => sim.forecast(a, g, 1 / fps));
    sim.maneuver(g, 1 / fps);
    g.actors.forEach((a, i) => {
      const [x, z, heading, width] = next[i];
      assert([x, z, heading, width, a.speed].every(Number.isFinite));
      assert(Math.abs(z - a.z) < 1e-8 && Math.abs(x - (a.x - a.door * 0.475)) < 1e-8);
      assert(Math.abs(width - (a.width + a.door * 0.95)) < 1e-8);
    });
    frames.push(snapshot());
  }
  return (seconds, actor = 0) => frames[Math.round(seconds * fps)][actor];
}

for (const [id, [count, verify]] of Object.entries(scenarios)) {
  test(id + ' ' + EVENTS[id].name + ' enacts its distinct traffic conflict on both road widths', () => {
    for (const level of [3, 4]) {
      const sim = clearStage(level, id),
        g = sim.groups[0];
      assert.equal(g.actors.length, count);
      verify(capture(sim, g), sim.level.roadHalfWidth);
      sim.finishGroup(g);
      assert(g.actors.every((a) => !a.script && !a.door && !a.indicator));
    }
  });
}

test('all twenty added events can warn, activate and complete through the mixed-traffic scheduler', () => {
  for (const id of Object.keys(scenarios)) {
    let completed = false;
    for (const seed of [7, 13, 41, 1, 2, 3, 4]) {
      const sim = new Simulation(5, seed, { event: id });
      let input;
      for (let step = 0; step < 65 * fps && sim.status === 'running'; step++) {
        if (step % 10 === 0) input = driveInput(sim);
        sim.step(1 / fps, input);
        if (!sim.log.some((e) => e.id === id && e.kind === 'complete')) continue;
        const timeline = sim.log.filter((e) => e.id === id);
        for (const kind of ['scheduled', 'warning', 'active'])
          assert(
            timeline.some((e) => e.kind === kind),
            id + ' ' + kind,
          );
        assert(
          timeline
            .filter((e) => e.kind === 'scheduled')
            .every((e) => EVENTS[id].features.includes(roadFeatureAt(e.anchor, sim.level))),
        );
        completed = true;
        break;
      }
      if (completed) break;
    }
    assert(
      completed,
      id + ' must complete with ordinary traffic, contact response and corridor checks enabled',
    );
  }
});

test('all 36 incidents have per-level weights and the secret route doubles the previous final traffic budget', () => {
  assert.deepEqual(
    LEVELS.map((l) => l.trafficCap),
    [18, 28, 22, 28, 34, 68],
  );
  assert.equal(Object.keys(EVENTS).length, 36);
  for (const level of LEVELS) assert.equal(level.weights.length, 36);
  for (const id of Object.keys(scenarios)) {
    assert(LEVELS.some((l) => l.weights[Number(id.slice(1)) - 1] > 0));
  }
});
