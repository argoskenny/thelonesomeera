import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { nearestRoad } from '../src/world.js';
import { ridingDirections } from '../src/navigation.js';
import { roadFurniture } from '../src/road-furniture.js';
import { drive, streetSegments } from './ride-driver.mjs';

const seed = Number(process.env.REPEAT_SEED || 31);
const url = new URL(process.env.PLAYTEST_URL || 'http://127.0.0.1:4197/');
url.searchParams.set('seed', String(seed));
url.searchParams.set('qa', '1');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
const started = performance.now(),
  errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const report = {
  url: url.href,
  browser: browser.version(),
  seed,
  orders: [],
  events: [],
  input: 'Fixed 60 Hz game loop, accelerator/brake/steering inputs; keyboard E for all handoffs.',
};
const snap = () => page.evaluate(() => window.riderQA.snapshot());
const rounded = (n) => +n.toFixed(2);
function log(name, s, orderId = s.order.id) {
  const event = {
    name,
    order: orderId,
    currentOrder: s.order.id,
    stage: s.order.stage,
    seconds: rounded(s.shiftTime),
    hearts: s.hearts,
    meters: rounded(s.meters),
    remaining: rounded(s.timeLeft),
    income: s.income,
    completed: s.completed,
    failed: s.failed,
  };
  report.events.push(event);
  console.log(name, JSON.stringify(event));
}

async function ride(stage, parkingSpot = null) {
  const s = await snap();
  const stop = stage === 'pickup' ? s.order.restaurant : s.order.customer;
  const route = parkingSpot ? [s.player, parkingSpot] : ridingDirections(s.player.x, s.player.z, stop);
  const result = await page.evaluate(drive, {
    path: route.map(({ x, z }) => [x, z]),
    streets: streetSegments,
    fixtures: roadFurniture,
    stopAtEnd: true,
    curbParking: Boolean(parkingSpot),
  });
  assert.ok(!result.failure, 'Failed to ride to ' + stage + ' ' + JSON.stringify(result));
  const end = await snap();
  assert.equal(end.order.stage, stage);
  if (!parkingSpot) assert.ok(end.near);
  return result.nearbyPeak;
}
async function acceptAndPickUp() {
  const offer = await snap();
  assert.equal(offer.order.stage, 'offer');
  await page.keyboard.press('e');
  log('accepted', await snap());
  const nearbyPickup = await ride('pickup');
  await page.keyboard.press('e');
  const picked = await snap();
  assert.equal(picked.order.stage, 'drop');
  log('picked up', picked);
  return { offer: offer.order, nearbyPickup };
}
try {
  await page.goto(url.href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.riderQA));
  await page.evaluate(() => window.riderQA.fixedClock(true));
  await page.keyboard.press('Enter');
  assert.equal((await snap()).mode, 'ride');
  for (let i = 0; i < 2; i++) {
    const { offer, nearbyPickup } = await acceptAndPickUp();
    const nearbyDelivery = await ride('drop');
    const atDoor = await snap();
    assert.ok(atDoor.near);
    await page.keyboard.press('e');
    const delivered = await snap();
    assert.equal(delivered.completed, i + 1);
    assert.equal(delivered.order.stage, 'offer');
    assert.ok(delivered.income > atDoor.income);
    report.orders.push({
      id: offer.id,
      from: offer.restaurant.name,
      to: offer.customer.name,
      simTime: rounded(delivered.shiftTime),
      timeRemaining: rounded(atDoor.timeLeft),
      earned: delivered.income - atDoor.income,
      nearbyPeak: Math.max(nearbyPickup, nearbyDelivery),
      hearts: delivered.hearts,
    });
    log('delivered', delivered, offer.id);
  }
  assert.notEqual(report.orders[0].from, report.orders[1].from);
  assert.notEqual(report.orders[0].to, report.orders[1].to);
  // Settle the completed shift, then run the timeout case on a fresh shift.
  // This lets a legitimate collision on the second delivery stand in the record.
  const settled = await snap();
  report.settled = { completed: settled.completed, income: settled.income, hearts: settled.hearts };
  await page.keyboard.press('p');
  await page.getByRole('button', { name: '收班結算' }).click();
  assert.equal((await snap()).mode, 'over');
  await page.getByRole('button', { name: '再跑一班' }).click();
  const fresh = await snap();
  assert.equal(fresh.hearts, 3);
  assert.equal(fresh.completed, 0);
  log('new shift for timeout', fresh);
  const { offer } = await acceptAndPickUp();
  const stop = offer.restaurant,
    road = nearestRoad(stop.x, stop.z),
    distance = Math.hypot(stop.x - road.x, stop.z - road.z);
  assert.ok(distance > 0);
  const margin = (road.road.width / 2 + 1.1) / distance;
  const parking = { x: road.x + (stop.x - road.x) * margin, z: road.z + (stop.z - road.z) * margin };
  await ride('drop', parking);
  const before = await snap();
  log('parked until deadline', before);
  await page.evaluate(() => {
    const qa = window.riderQA;
    for (let i = 0; i < 900 && qa.snapshot().order.stage === 'drop' && qa.snapshot().mode === 'ride'; i++)
      qa.step(30, {});
  });
  const expired = await snap();
  assert.equal(expired.mode, 'ride');
  assert.equal(expired.failed, 1);
  assert.equal(expired.completed, before.completed);
  assert.equal(expired.income, before.income);
  assert.equal(expired.order.stage, 'offer');
  assert.ok(expired.order.id > offer.id);
  log('expired and replaced', expired, offer.id);
  await page.keyboard.press('e');
  const recovered = await snap();
  assert.equal(recovered.order.stage, 'pickup');
  assert.equal(recovered.order.id, expired.order.id);
  assert.deepEqual(errors, []);
  log('accepted after timeout', recovered);
  report.timeout = {
    scenario: 'Fresh shift after settling the two completed deliveries',
    expiredOrder: offer.id,
    replacement: recovered.order.id,
    completed: recovered.completed,
    failed: recovered.failed,
    income: recovered.income,
    hearts: recovered.hearts,
  };
  report.wallSeconds = rounded((performance.now() - started) / 1000);
  await mkdir('output/playwright', { recursive: true });
  await writeFile('output/playwright/repeat-shift.json', JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
