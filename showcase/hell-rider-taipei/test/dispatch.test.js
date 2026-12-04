import assert from 'node:assert/strict';
import test from 'node:test';
import { Shift } from '../src/shift.js';

const park = (s) => Object.assign(s.player, { x: s.target().x, z: s.target().z, speed: 0 });
function beginCargo(type) {
  const s = new Shift();
  s.start(31);
  for (let i = 0; s.order.cargo.type !== type && i < 40; i++) s.skip();
  assert.equal(s.order.cargo.type, type);
  s.interact();
  park(s);
  s.interact();
  assert.equal(s.order.stage, 'drop');
  return s;
}
test('three of five post-tutorial offers are 400+ metre market-to-market deliveries rotating all six directions', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = new Shift({ seed });
    s.start(seed);
    assert.equal(s.order.pay, 59);
    assert.equal(s.order.limit, 53);
    const directions = new Set();
    let count = 0;
    for (let i = 0; i < 10; i++) {
      s.skip();
      const o = s.order;
      if (o.longHaul) {
        assert.ok(o.distance >= 400);
        assert.notEqual(o.origin, o.destination);
        assert.ok(o.recipient);
        directions.add(o.origin + o.destination);
        count++;
      } else {
        assert.ok(o.distance < 400);
        if (i % 5 === 1) assert.equal(o.origin, o.destination);
        else assert.ok(o.origin === '信義商圈' || o.destination === '信義商圈');
      }
      if (i === 4) assert.equal(count, 3);
    }
    assert.equal(count, 6);
    assert.equal(directions.size, 6);
  }
});
test('regional premiums are quoted, paid once and forfeited only on their stated condition', () => {
  for (const type of ['group', 'fresh', 'soup']) {
    for (const clean of [true, false]) {
      const s = beginCargo(type),
        o = s.order;
      assert.equal(o.pay, o.basePay + o.cargo.bonus);
      if (type === 'group') assert.ok(o.cargo.premium >= 12);
      if (!clean && type === 'fresh') s.tick(o.cargo.freshSeconds + 1);
      if (!clean && type === 'soup') s.impact('corner', '路側');
      park(s);
      s.interact();
      const receipt = s.lastDelivery,
        bonus = clean ? o.cargo.bonus : 0;
      assert.equal(receipt.bonus, bonus);
      assert.equal(receipt.earned, o.basePay + bonus + receipt.tip);
      assert.equal(s.income, receipt.earned);
      assert.equal(s.completed, 1);
    }
  }
});
test('soup integrity responds to fast cornering and stays level for slow corners', () => {
  const s = beginCargo('soup');
  for (const speed of [3, 15]) {
    s.player.speed = speed;
    s.player.steer = 1;
    for (let f = 0; f < 30; f++) s.tick(1 / 60, { right: 1 });
    if (speed === 3) assert.equal(s.order.integrity, 100);
    else assert.ok(s.order.integrity < 98);
  }
});
