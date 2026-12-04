import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildCity } from '../src/city.js';
import { Shift, Solids } from '../src/shift.js';
import { ridingDirections } from '../src/navigation.js';
import { marketRoute, marketRouteOptions, relevantMarket } from '../src/market-routes.js';
import { furnitureContacts } from '../src/road-furniture.js';
import { marketAlleys, nodes, roads, routeBetween, spawn, stops } from '../src/world.js';

const markets = ['yongji-court', 'yongchun-market', 'wuxing-market'].map((id) => {
  const stop = stops.find((s) => s.id === id);
  return { id: id.split('-')[0], stop, roadId: stop.roadId };
});
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
function walk(path, step, visit) {
  let travelled = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      length = distance(a, b);
    for (let d = step / 2; d < length; d += step) {
      const p = {
        x: a.x + ((b.x - a.x) * d) / length,
        z: a.z + ((b.z - a.z) * d) / length,
        heading: Math.atan2(b.x - a.x, a.z - b.z),
      };
      visit(p, travelled + d);
    }
    travelled += length;
  }
}
const traverses = (raw, a, b) =>
  raw.some((p, i) => i > 0 && distance(raw[i - 1], a) < 0.05 && distance(p, b) < 0.05);

test('all market entrances allow a main-road approach or an actual directed side street', () => {
  for (const m of markets) {
    const street = roads[m.roadId],
      alley = roads[marketAlleys[m.id]];
    const { wait, detour } = marketRouteOptions(spawn, m.stop, m);
    assert.equal(wait.approach, 'main');
    assert.equal(detour.approach, 'alley');
    assert.ok(detour.distance > wait.distance);
    assert.ok(traverses(detour.raw, nodes[alley.a], nodes[alley.b]), m.id);
    assert.deepEqual(detour.raw.at(-1), { x: m.stop.x, z: m.stop.z });
    assert.ok(distance(wait.raw.at(-3), nodes[street.a]) < 0.1, m.id);
    assert.ok(distance(detour.raw.at(-3), nodes[street.b]) < 0.1, m.id);
    for (const route of [wait, detour]) {
      walk(route.route, 2, (p, travelled) => {
        const recalculated = marketRoute(p, m.stop, m, route === wait ? 'wait' : 'detour');
        assert.ok(
          recalculated.distance <= route.distance - travelled + 13,
          m.id + ' would turn back at ' + Math.round(p.x) + ',' + Math.round(p.z),
        );
      });
    }
    assert.equal(marketRouteOptions(m.stop, m.stop, m).detour, null);
    const start = nodes[street.a],
      end = nodes[street.b];
    const committed = { x: start.x + (end.x - start.x) * 0.15, z: start.z + (end.z - start.z) * 0.15 };
    assert.equal(marketRouteOptions(committed, m.stop, m).detour, null);
    assert.equal(
      relevantMarket(committed, m.stop, routeBetween(committed.x, committed.z, m.stop.x, m.stop.z), markets),
      null,
    );
  }
});

test('a market passed en route has priority over the destination gate and remains behind the rider', () => {
  const [first, second] = markets;
  const [a, b] = [nodes[roads[first.roadId].a], nodes[roads[first.roadId].b]];
  const origin = { x: -15, z: a.z };
  const via = [origin, a, b, ...routeBetween(b.x, b.z, second.stop.x, second.stop.z).slice(1)];
  assert.equal(relevantMarket(origin, second.stop, via, [second, first]), first);
  const beyond = { x: b.x + 12, z: b.z };
  const normal = routeBetween(beyond.x, beyond.z, second.stop.x, second.stop.z);
  assert.deepEqual(marketRoute(beyond, second.stop, first, 'wait').raw, normal);
  assert.equal(relevantMarket(beyond, second.stop, normal, [first]), null);

  const shift = new Shift({ seed: 817, traffic: { marketState: [second, first] } });
  shift.start(817);
  while (shift.order.customer.id !== second.stop.id && shift.offers < 80) shift.skip();
  const order = shift.order;
  assert.equal(order.customer.id, second.stop.id);
  shift.interact();
  Object.assign(shift.player, { x: order.restaurant.x, z: order.restaurant.z, speed: 0 });
  shift.interact();
  Object.assign(shift.player, origin);
  shift.refreshRoute();
  assert.equal(shift.market.id, first.id);
  shift.chooseMarketRoute('wait');
  Object.assign(shift.player, beyond);
  shift.refreshRoute();
  assert.equal(shift.market.id, second.id);
  assert.equal(shift.marketChoice, null);
  assert.deepEqual(shift.route, ridingDirections(beyond.x, beyond.z, second.stop));
});

test('the same dispatched order can follow either selection through its junctions and curb handoff', () => {
  for (const market of markets)
    for (const choice of ['wait', 'detour']) {
      const shift = new Shift({ seed: 817, traffic: { marketState: markets } });
      shift.start(817);
      while (shift.order.customer.id !== market.stop.id && shift.offers < 80) shift.skip();
      assert.equal(shift.order.customer.id, market.stop.id);
      const order = shift.order;
      shift.interact();
      Object.assign(shift.player, { x: order.restaurant.x, z: order.restaurant.z, speed: 0 });
      shift.interact();
      assert.equal(order.stage, 'drop');
      Object.assign(shift.player, spawn);
      shift.refreshRoute();
      assert.equal(shift.market.id, market.id);
      assert.deepEqual(shift.route, ridingDirections(spawn.x, spawn.z, market.stop));
      shift.chooseMarketRoute(choice);
      assert.equal(shift.marketChoice, choice);
      const route = shift.route,
        total = route.reduce((n, p, i) => n + (i ? distance(p, route[i - 1]) : 0), 0);
      walk(route, 2.4, (p, travelled) => {
        Object.assign(shift.player, p);
        shift.refreshRoute();
        const remaining = shift.route.reduce((n, p, i) => n + (i ? distance(p, shift.route[i - 1]) : 0), 0);
        assert.equal(shift.order.id, order.id);
        assert.ok(
          remaining < total - travelled + 13,
          market.id + ' ' + choice + ' would double back at ' + Math.round(p.x) + ',' + Math.round(p.z),
        );
      });
      Object.assign(shift.player, { x: market.stop.x, z: market.stop.z, speed: 0 });
      shift.refreshRoute();
      assert.equal(shift.near, true);
      shift.interact();
      assert.equal(shift.completed, 1);
      assert.equal(shift.lastDelivery.id, order.id);
      assert.equal(shift.lastDelivery.customer, market.stop.name);
    }
});

test('market plans from every existing delivery stop keep both the scooter and the painted route clear', () => {
  const context = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const old = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  let solids;
  try {
    solids = new Solids(buildCity(new THREE.Scene()).colliders);
  } finally {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  }
  for (const m of markets)
    for (const choice of ['wait', 'detour'])
      for (const start of stops) {
        const plan = marketRoute(start, m.stop, m, choice);
        assert.deepEqual(plan.raw[0], { x: start.x, z: start.z });
        for (const alley of roads.filter((r) => r.oneWay))
          assert.ok(!traverses(plan.raw, nodes[alley.b], nodes[alley.a]));
        walk(plan.route, 0.45, (p) => {
          for (const box of solids.around(p.x, p.z, 0.58))
            assert.ok(
              Math.abs(p.x - box.x) >= box.w / 2 + 0.58 || Math.abs(p.z - box.z) >= box.d / 2 + 0.58,
              box.name,
            );
          for (const f of furnitureContacts(p.x, p.z)) assert.ok(distance(p, f) >= f.r + 0.58, f.kind);
        });
      }
});
