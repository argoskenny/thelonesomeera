import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Shift, Solids } from '../src/shift.js';
import { ridingDirections } from '../src/navigation.js';

const frame = 1 / 60;
function advance(s, seconds, input) {
  for (let i = 0; i < Math.round(seconds * 60); i++) s.tick(frame, input);
}
const start = (opts) => {
  const s = new Shift(opts);
  s.start(42);
  return s;
};
function park(s) {
  Object.assign(s.player, { x: s.target().x, z: s.target().z, speed: 0 });
  s.tick(frame);
}
test('accept, stop, pick up, deliver twice, earn tips and persist highest shift score', () => {
  const events = [],
    s = start({ onEvent: (e) => events.push(e) });
  for (let i = 0; i < 2; i++) {
    s.interact();
    assert.equal(s.order.stage, 'pickup');
    s.interact();
    assert.equal(s.order.stage, 'pickup');
    park(s);
    s.player.speed = 8;
    s.interact();
    assert.equal(s.order.stage, 'pickup');
    s.player.speed = 0;
    s.interact();
    assert.equal(s.order.stage, 'drop');
    assert.equal(s.timeLeft, s.order.limit);
    park(s);
    const pay = s.order.pay;
    const income = s.income;
    s.interact();
    assert.equal(s.income, income + pay + Math.round(pay * 0.18));
    assert.equal(s.order.stage, 'offer');
  }
  assert.equal(s.completed, 2);
  assert.equal(s.rating, 5);
  assert.equal(s.best, s.score);
  assert.equal(events.filter((e) => e === 'delivery').length, 2);
  const best = s.best;
  s.start(12);
  assert.equal(s.income, 0);
  assert.equal(s.hearts, 3);
  assert.equal(s.best, best);
});
test('timeout advances order with no income or heart loss, pause and map freeze countdown', () => {
  const s = start();
  s.interact();
  advance(s, 8);
  assert.equal(s.timeLeft, 0);
  park(s);
  s.interact();
  const remaining = s.timeLeft;
  s.pause();
  advance(s, 30);
  assert.equal(s.timeLeft, remaining);
  s.resume();
  s.mapOpen = true;
  advance(s, 10);
  assert.equal(s.timeLeft, remaining);
  s.mapOpen = false;
  advance(s, remaining + 1);
  assert.equal(s.failed, 1);
  assert.equal(s.hearts, 3);
  assert.equal(s.income, 0);
  assert.equal(s.order.stage, 'offer');
});
test('intersection choices reroute the same order, offers can be declined', () => {
  const s = start();
  const first = s.order.restaurant.id;
  s.skip();
  assert.notEqual(s.order.restaurant.id, first);
  s.interact();
  const old = s.route;
  Object.assign(s.player, { x: 105, z: -80 });
  s.tick(0.35);
  assert.notDeepEqual(old, s.route);
  assert.deepEqual(s.route, ridingDirections(s.player.x, s.player.z, s.target()));
});
test('continuous contact costs one heart, separate impacts end the shift', () => {
  let touching = false;
  const traffic = {
    update() {},
    contacts(x, z) {
      return touching ? [{ id: 'taxi', kind: 'taxi', x: x + 0.3, z, r: 0.8 }] : [];
    },
  };
  const s = start({ traffic });
  advance(s, 2);
  touching = true;
  advance(s, 2.4);
  assert.equal(s.hearts, 2);
  for (const expected of [1, 0]) {
    touching = false;
    advance(s, 2.2);
    touching = true;
    s.tick(frame);
    assert.equal(s.hearts, expected);
  }
  assert.equal(s.mode, 'over');
  const time = s.shiftTime;
  advance(s, 2);
  assert.equal(s.shiftTime, time);
});
test('rider can steer, reverse and brake, walls separate and cost one heart', () => {
  const s = start();
  advance(s, 2, { gas: 1 });
  assert.ok(s.player.speed > 6);
  const h = s.player.heading;
  advance(s, 0.65, { left: 1, gas: 1 });
  assert.ok(s.player.heading < h - 0.3);
  advance(s, 3, { brake: 1 });
  assert.ok(s.player.speed < 0);
  const solid = new Solids([{ x: s.player.x + 3, z: s.player.z, w: 1, d: 8 }]);
  s.solids = solid;
  const initial = s.player.x;
  s.player.heading = Math.PI / 2;
  s.player.speed = 5;
  advance(s, 3, { gas: 1 });
  assert.ok(s.player.x < initial + 2.1);
  assert.equal(s.hearts, 2);
});
test('offline exploration, voluntary shift settlement and survey pause retain earned income', () => {
  const s = start();
  s.availability();
  s.interact();
  s.skip();
  assert.equal(s.order.stage, 'offer');
  assert.equal(s.order.id, 1);
  advance(s, 1, { gas: 1 });
  assert.ok(s.meters > 0);
  s.availability();
  s.interact();
  assert.equal(s.order.stage, 'pickup');
  s.survey = true;
  const age = s.shiftTime;
  advance(s, 2, { gas: 1 });
  assert.equal(s.shiftTime, age);
  s.survey = false;
  s.pause();
  s.finish();
  assert.equal(s.mode, 'over');
  assert.ok(s.endedSafely);
  assert.equal(s.hearts, 3);
});
test('first curb approach stays on the south side of Xinyi Road and changes onto the correct northbound lane', () => {
  const s = start();
  assert.equal(s.route.length, 2);
  s.interact();
  park(s);
  s.interact();
  assert.ok(s.route.some((p) => p.x > -110 && p.x < -63 && p.z > 71));
  assert.ok(s.route.some((p) => p.x > -63 && p.x < -58.1 && p.z < 69));
});
