import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeSimulation } from '../src/traffic-simulation.js';
import { marketSites } from '../src/market-sites.js';
import { createMarketArt } from '../src/market-traffic-art.js';
import { nodes, stops } from '../src/world.js';

test('market work and access occupy the correct directional frontage, with a traversable counterflow', () => {
  const sim = makeSimulation(31);
  for (const [i, site] of marketSites.entries()) {
    const plot = sim.marketPlots[i],
      state = sim.marketState[i];
    const gate = stops.find((stop) => stop.id === site.gate);
    assert.equal(gate.roadId, site.roadId);
    assert.equal(plot.edge.from, state.from);
    assert.equal(plot.edge.to, state.to);
    assert.ok(
      (gate.x - nodes[state.from].x) * plot.edge.rx + (gate.z - nodes[state.from].z) * plot.edge.rz > 0,
    );
    assert.ok(plot.gate - plot.dock > 7.5);
    assert.ok(plot.cross - plot.gate > 7.5);
    assert.ok(plot.circuit.size >= 3);
    for (const [current, next] of plot.circuit) assert.equal(current.to, next.from);
    assert.ok(sim.cars.includes(plot.freighter) && sim.cars.includes(plot.pickup));
    assert.equal(plot.freighter.variant, site.freightStyle);
    assert.ok(plot.walkers.every((w) => sim.people.includes(w)) && sim.people.includes(plot.worker));
    assert.ok(sim.contacts(plot.stack.x, plot.stack.z).some((c) => c.id === plot.stack.id));
  }
  assert.equal(sim.marketState[0].phase, 'unloading');
});

test('freight, pickup and shopper groups can stop, release and share the real lanes at all three markets', (t) => {
  const sim = makeSimulation(31);
  const evidence = sim.marketPlots.map(() => ({
    phases: new Set(),
    rhythms: new Set(),
    waited: new Set(),
    released: new Set(),
    insideGap: new Set(),
    clear: 0,
    congested: 0,
    queue: 0,
    crossers: 0,
    loaded: false,
    passed: false,
  }));
  const scene = new THREE.Group(),
    show = createMarketArt(scene, sim.marketPlots);
  const visualCarts = scene.children.map((group) =>
    group.children.find((part) => part.name.endsWith('手推車')),
  );
  for (let frame = 0; frame < 1800; frame++) {
    sim.tick(0.1, null);
    for (const [i, p] of sim.marketPlots.entries()) {
      const m = p.info,
        log = evidence[i],
        cart = p.cart;
      log.phases.add(m.phase);
      log.rhythms.add(m.rhythm);
      log.queue = Math.max(log.queue, m.queueCount);
      log.crossers = Math.max(log.crossers, m.crossers);
      if (m.blocked) log.congested++;
      else log.clear++;
      if (cart.busy && cart.loaded && !log.loaded) {
        log.loaded = true;
        show(sim.marketPlots);
        assert.ok(visualCarts[i].children[0].visible);
        assert.equal(visualCarts[i].position.x, cart.x);
        assert.ok(sim.contacts(cart.x, cart.z).some((c) => c.id === cart.id));
        assert.ok(Math.hypot(cart.x - p.guest.x, cart.z - p.guest.z) < p.guest.length / 2 + 2);
      }
      if (m.crossers && !log.passed) {
        const crossing = p.walkers.find((w) => w.crossing);
        assert.ok(sim.contacts(crossing.x, crossing.z).some((c) => c.id === crossing.id));
        log.passed = true;
      }
      for (const a of sim.cars) {
        if (a.edge === p.edge && ['marketYield', 'marketCrossing'].includes(a.state)) log.waited.add(a.id);
        if (log.waited.has(a.id) && a.speed > 2.3) log.released.add(a.id);
        if (
          m.phase === 'unloading' &&
          a !== p.guest &&
          a.edge === p.edge &&
          Math.abs(a.d - p.dock) < 1.5 &&
          a.offset < p.guest.offset - (a.width + p.guest.width) * 0.5
        )
          log.insideGap.add(a.id);
      }
    }
  }
  for (const [i, p] of sim.marketPlots.entries()) {
    const proof = evidence[i],
      label = p.site.name;
    assert.ok(
      proof.phases.has('unloading') && proof.phases.has('curbStop') && proof.phases.has('clear'),
      label,
    );
    assert.ok(proof.loaded && proof.passed, label);
    assert.ok(proof.crossers >= 3 && proof.rhythms.size >= 2, label);
    assert.ok(proof.congested > 50 && proof.clear > 150, label);
    assert.ok(proof.queue >= 1 && proof.waited.size >= 1 && proof.released.size >= 1, label);
    assert.ok(proof.insideGap.size >= 1, label);
    t.diagnostic(
      label +
        ' — 最大等候 ' +
        proof.queue +
        '，同行穿越 ' +
        proof.crossers +
        '，讓行後重新起步 ' +
        proof.released.size +
        '，由內側通過卸貨車 ' +
        proof.insideGap.size +
        '。',
    );
  }
});
