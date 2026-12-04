import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { nodes, roads } from '../src/world.js';
import { roadFurniture } from '../src/road-furniture.js';

const url = new URL(process.env.PLAYTEST_URL || 'http://127.0.0.1:4197/');
url.searchParams.set('qa', '1');
url.searchParams.set('seed', '817');
const output = 'output/playwright';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const started = performance.now();
const held = new Set(),
  errors = [];
const report = {
  url: url.href,
  browser: browser.version(),
  input: 'Playwright keyboard, live browser clock',
  events: [],
  presses: {},
};
page.on('pageerror', (error) => errors.push(error.message));

// The QA API is read only in this run. The browser advances simulation on requestAnimationFrame.
const read = () =>
  page.evaluate(() => {
    const {
      mode,
      player,
      order,
      near,
      hearts,
      route,
      completed,
      income,
      score,
      rating,
      meters,
      shiftTime,
      timeLeft,
      notice,
      actors,
      trafficRender,
    } = window.riderQA.snapshot();
    return {
      mode,
      player,
      order,
      near,
      hearts,
      route,
      completed,
      income,
      score,
      rating,
      meters,
      shiftTime,
      timeLeft,
      notice,
      trafficRender,
      actors: actors.filter((a) => Math.hypot(a.x - player.x, a.z - player.z) < 26),
    };
  });
const round = (number) => +number.toFixed(2);
function record(action, state) {
  report.events.push({
    action,
    wallSeconds: round((performance.now() - started) / 1000),
    rideSeconds: round(state.shiftTime),
    x: round(state.player.x),
    z: round(state.player.z),
    meters: round(state.meters),
    hearts: state.hearts,
    remaining: round(state.timeLeft),
  });
  console.log(action, JSON.stringify(report.events.at(-1)));
}
async function hold(keys) {
  const next = new Set(keys);
  for (const key of held) {
    if (!next.has(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
  }
  for (const key of next) {
    if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
      report.presses[key] = (report.presses[key] || 0) + 1;
    }
  }
}
async function press(key) {
  await page.keyboard.press(key);
  report.presses[key] = (report.presses[key] || 0) + 1;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
let previousBias = 0,
  lastManeuver = '',
  lastHearts = 3;
report.traffic = { yieldDecisions: 0, passingDecisions: 0, nearbyPeak: 0 };
function controls(rider, heading, desired) {
  const input = [];
  if (rider.speed < desired - 0.22) input.push('w');
  else if (rider.speed > desired + 0.24) input.push('s');
  const steer = wrap(heading - rider.heading) - rider.steer * 0.19;
  if (steer > 0.075) input.push('d');
  else if (steer < -0.075) input.push('a');
  return input;
}
function actorClearance(x, z, t, actor) {
  const fx = Math.sin(actor.heading),
    fz = -Math.cos(actor.heading);
  const mx = x - actor.x - fx * actor.speed * t,
    mz = z - actor.z - fz * actor.speed * t;
  const r = actor.width * 0.49,
    tail = Math.max(0, actor.length * 0.5 - r);
  const along = clamp(mx * fx + mz * fz, -tail, tail);
  return Math.hypot(mx - fx * along, mz - fz * along) - r - 0.62;
}
// Compare short, physically reachable steering/braking manoeuvres against the current
// traffic. Observe adjacent lanes even while yielding; the scooter behind can still move.
function choice(state, target, options) {
  const p = state.player,
    distance = Math.hypot(target.x - p.x, target.z - p.z);
  const targetHeading = Math.atan2(target.x - p.x, p.z - target.z);
  const stopSpeed = options.stop ? Math.sqrt(11 * Math.max(0, distance - 3.15)) : options.speed;
  const requested = Math.min(
    options.speed,
    stopSpeed,
    Math.abs(wrap(targetHeading - p.heading)) > 0.85 ? 3.5 : Infinity,
  );
  let best = null;
  const actors = state.actors.filter((a) => Math.hypot(p.x - a.x, p.z - a.z) < 18 + a.length * 0.5);
  const fixtures = roadFurniture.filter((f) => Math.hypot(f.x - p.x, f.z - p.z) < 18 + f.length / 2);
  for (const bias of [0, -0.3, 0.3, -0.64, 0.64, -1.05, 1.05, -1.4, 1.4]) {
    for (const speed of new Set([requested, Math.min(requested, 3), 0])) {
      if (!speed && bias) continue;
      const heading = targetHeading + bias;
      let x = p.x,
        z = p.z,
        h = p.heading,
        v = p.speed,
        steer = p.steer,
        risk = 0;
      for (let i = 1; i <= 14; i++) {
        const dt = 0.095,
          t = i * dt;
        const angular = wrap(heading - h) - steer * 0.19;
        const steeringTarget = Math.abs(angular) < 0.075 ? 0 : Math.sign(angular);
        steer += (steeringTarget - steer) * (1 - Math.exp(-9 * dt));
        if (v < speed - 0.22) v += 7.8 * (1 - Math.max(0, v) / 23.5) * dt;
        else if (v > speed + 0.24) v = Math.max(0, v - 15 * dt);
        else v = Math.max(0, v - (0.72 + v * 0.115) * dt);
        h += steer * Math.min(1, Math.abs(v) / 2.4) * (2.05 - 0.043 * Math.abs(v)) * dt;
        x += Math.sin(h) * v * dt;
        z -= Math.cos(h) * v * dt;
        let gap = 10;
        for (const a of actors) gap = Math.min(gap, actorClearance(x, z, t, a));
        for (const f of fixtures) {
          const dx = x - f.x,
            dz = z - f.z;
          const along = Math.max(0, Math.abs(dx * f.dx + dz * f.dz) - f.length / 2);
          const across = Math.max(0, Math.abs(-dx * f.dz + dz * f.dx) - f.width / 2);
          gap = Math.min(gap, Math.hypot(along, across) - 0.66);
        }
        // Both legs use the same Xinyi / Shifu junction. Keep wheels inside paved lanes.
        const shoulder = Math.min(Math.abs(z - 70) - 8.3, Math.abs(x + 63) - 5.9);
        risk +=
          (Math.max(0, 0.35 - gap) ** 2 * 16) / (0.45 + t) +
          (Math.max(0, 0.02 - gap) * 65) / (0.25 + t) +
          Math.max(0, shoulder) * 16;
      }
      const remaining = Math.hypot(target.x - x, target.z - z);
      const value =
        (distance - remaining) * 2.4 - risk - Math.abs(bias) * 0.5 - Math.abs(bias - previousBias) * 0.45;
      if (!best || value > best.value) best = { value, bias, speed, heading };
    }
  }
  previousBias = best.bias;
  const maneuver = best.speed < requested - 0.6 ? 'yield' : Math.abs(best.bias) > 0.29 ? 'pass' : 'follow';
  if (maneuver !== lastManeuver) {
    if (maneuver === 'yield') report.traffic.yieldDecisions++;
    if (maneuver === 'pass') report.traffic.passingDecisions++;
    lastManeuver = maneuver;
  }
  report.traffic.nearbyPeak = Math.max(report.traffic.nearbyPeak, actors.length);
  return controls(p, best.heading, best.speed);
}
async function rideTo(target, options) {
  const deadline = performance.now() + 55000;
  let current;
  while (performance.now() < deadline) {
    current = await read();
    if (current.hearts !== lastHearts) {
      console.log(
        'traffic contact',
        current.notice,
        round(current.player.x),
        round(current.player.z),
        round(current.shiftTime),
      );
      lastHearts = current.hearts;
    }
    assert.equal(current.mode, 'ride', 'Ride ended before reaching ' + options.name);
    assert.equal(current.order.stage, options.stage, 'Order changed en route to ' + options.name);
    const p = current.player,
      distance = Math.hypot(target.x - p.x, target.z - p.z);
    const passedGate =
      options.through &&
      (p.x - target.x) * options.through.x + (p.z - target.z) * options.through.z > 0 &&
      distance < 7.5;
    if (options.stop ? current.near : distance <= options.radius || passedGate) {
      await hold([]);
      record(options.name, current);
      return current;
    }
    await hold(choice(current, target, options));
    await page.waitForTimeout(48);
  }
  throw new Error('Timed out at ' + options.name + ' ' + JSON.stringify(current.player));
}
function offset(point, direction, along, right) {
  return {
    x: point.x + direction.x * along - direction.z * right,
    z: point.z + direction.z * along + direction.x * right,
  };
}
try {
  await page.goto(url.href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.riderQA));
  await press('Enter');
  await page.waitForFunction(() => window.riderQA.snapshot().mode === 'ride');
  const initial = await read();
  assert.equal(initial.order.restaurant.id, 'bento');
  assert.equal(initial.order.customer.id, 'tower');
  report.order = {
    from: initial.order.restaurant.name,
    to: initial.order.customer.name,
    limit: initial.order.limit,
    distance: initial.order.distance,
  };
  await press('e');
  record('accepted', await read());
  await rideTo(initial.order.restaurant, { stage: 'pickup', name: 'restaurant stop', stop: true, speed: 4.8 });
  await press('e');
  const pickup = await read();
  assert.equal(pickup.order.stage, 'drop');
  record('picked up', pickup);

  // The first order travels along Xinyi Road and turns left on Shifu Road.
  // Offset the route centerline into each road's right-hand traffic lane.
  const junction = nodes.find((n) => {
    const names = roads.filter((r) => r.a === n.id || r.b === n.id).map((r) => r.name);
    return names.includes('信義路五段') && names.includes('市府路');
  });
  assert.ok(junction && pickup.route.length >= 3, 'Expected a route with one intersection');
  const incoming = { x: 1, z: 0 },
    outgoing = { x: 0, z: -1 };
  const via = [
    {
      name: 'junction approach',
      through: incoming,
      target: offset(junction, incoming, -8, 4.1),
      speed: 7,
      radius: 2.5,
    },
    { name: 'left turn', target: offset(junction, incoming, 0.5, 1.7), speed: 4.1, radius: 2.35 },
    {
      name: 'northbound lane',
      through: outgoing,
      target: offset(junction, outgoing, 9, 3.4),
      speed: 4.7,
      radius: 2.6,
    },
  ];
  for (const leg of via) {
    await rideTo(leg.target, { ...leg, stage: 'drop' });
    if (leg.name === 'junction approach') await page.screenshot({ path: output + '/rush-junction.png' });
  }
  await rideTo(initial.order.customer, { stage: 'drop', name: 'customer stop', stop: true, speed: 7.0 });
  await press('e');
  const delivered = await read();
  assert.equal(delivered.completed, 1);
  assert.equal(delivered.order.stage, 'offer');
  assert.ok(delivered.income > 0 && delivered.score > 0);
  assert.match(delivered.notice, /送達/);
  assert.deepEqual(errors, []);
  record('delivered', delivered);
  report.result = {
    completed: delivered.completed,
    income: delivered.income,
    score: delivered.score,
    rating: delivered.rating,
    hearts: delivered.hearts,
    meters: round(delivered.meters),
    simulationSeconds: round(delivered.shiftTime),
    notice: delivered.notice,
  };
  await page.screenshot({ path: output + '/keyboard-delivered.png' });
  await writeFile(output + '/keyboard-ride.json', JSON.stringify(report, null, 2) + '\n');
  console.log('PASS', report.result);
} finally {
  await hold([]);
  await browser.close();
}
