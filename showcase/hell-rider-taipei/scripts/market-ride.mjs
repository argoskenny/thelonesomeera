import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { nodes, roads, marketAlleys } from '../src/world.js';
import { drive, streetSegments } from './ride-driver.mjs';
import { roadFurniture } from '../src/road-furniture.js';

const seed = Number(process.env.MARKET_SEED ?? 31);
const url = new URL(process.env.PLAYTEST_URL ?? 'http://127.0.0.1:4197');
url.searchParams.set('qa', '1');
url.searchParams.set('seed', String(seed));
const out = 'output/playwright';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
let crossing;
try {
  for (const choice of ['wait', 'detour']) {
    const page = await browser.newPage({ viewport: { width: 1080, height: 680 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const snap = () => page.evaluate(() => window.riderQA.snapshot());
    const ride = async (route, checkpoint = null) => {
      const result = await page.evaluate(drive, {
        path: route.map((p) => [p.x, p.z]),
        streets: streetSegments,
        fixtures: roadFurniture,
        stopAtEnd: true,
        checkpoint,
      });
      assert.ok(!result.failure, JSON.stringify(result));
      return result;
    };
    await page.goto(url.href);
    await page.waitForFunction(() => window.riderQA);
    await page.evaluate(() => window.riderQA.fixedClock(true));
    await page.keyboard.press('Enter');
    if (choice === 'wait') {
      // Photograph a real unload, then start the same seeded shift from its title clock.
      await page.evaluate(() => window.riderQA.step(50, {}));
      const market = (await snap()).markets.find((m) => m.id === 'yongji');
      assert.equal(market.phase, 'unloading');
      const photo = await page.evaluate((cam) => window.riderQA.streetPhoto(cam), {
        eye: [market.x - 25, 6.4, market.z - 5.5],
        target: [market.x - 6, 1, market.z - 2],
        fov: 55,
      });
      await writeFile(out + '/market-unloading.jpg', Buffer.from(photo.split(',')[1], 'base64'));
      crossing = await page.evaluate(() => {
        const qa = window.riderQA;
        for (let n = 0; n < 180; n++) {
          qa.step(30, {});
          const active = qa.snapshot().markets.find((m) => m.crossers >= 3 && m.queueCount > 0);
          if (active) return active;
        }
        return null;
      });
      assert.ok(crossing, 'A crossing group and waiting vehicles must occupy the same market.');
      const from = nodes[crossing.from],
        to = nodes[crossing.to];
      const len = Math.hypot(to.x - from.x, to.z - from.z),
        dx = (to.x - from.x) / len,
        dz = (to.z - from.z) / len;
      const photoOfCrossing = await page.evaluate((cam) => window.riderQA.streetPhoto(cam), {
        eye: [crossing.x - dx * 20 + dz * 2, 6.7, crossing.z - dz * 20 - dx * 2],
        target: [crossing.x + dx * 8 + dz * 4, 1.2, crossing.z + dz * 8 - dx * 4],
        fov: 59,
      });
      await writeFile(out + '/market-crossing.jpg', Buffer.from(photoOfCrossing.split(',')[1], 'base64'));
      await page.keyboard.press('p');
      await page.getByRole('button', { name: '收班結算' }).click();
      await page.getByRole('button', { name: '再跑一班' }).click();
    }
    await page.keyboard.press('e');
    await ride((await snap()).route);
    await page.keyboard.press('e');
    await ride((await snap()).route);
    await page.keyboard.press('e');
    assert.equal((await snap()).completed, 1);
    const offer = (await snap()).order;
    assert.ok(offer.longHaul);
    await page.keyboard.press('e');
    await ride((await snap()).route);
    await page.keyboard.press('e');
    const picked = await snap();
    assert.equal(picked.order.stage, 'drop');
    assert.ok(picked.marketOptions?.detour);
    await page.keyboard.press('m');
    if (choice === 'detour') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('[data-id="sideRoad"]').click();
      assert.equal(await page.locator('[data-id="sideRoad"]').getAttribute('aria-pressed'), 'true');
      assert.ok(await page.locator('[data-id="sideRoad"]').isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await page.screenshot({ path: out + '/market-map-mobile.png' });
      await page.setViewportSize({ width: 1080, height: 680 });
      await page.keyboard.press('r');
      assert.equal((await snap()).marketChoice, 'wait');
      await page.keyboard.press('r');
    } else await page.locator('[data-id="mainRoad"]').click();
    assert.equal((await snap()).marketChoice, choice);
    if (choice === 'detour') await page.screenshot({ path: out + '/market-route-choice.png' });
    await page.keyboard.press('m');
    const selected = await snap();
    const selectedRoute = selected.marketOptions[choice].route;
    assert.deepEqual(selected.route, selectedRoute);
    const side = roads[marketAlleys[selected.market]];
    const midpoint = [(nodes[side.a].x + nodes[side.b].x) / 2, (nodes[side.a].z + nodes[side.b].z) / 2];
    const rideResult = await ride(selected.route, midpoint);
    if (choice === 'detour')
      assert.ok(rideResult.checkpointDistance <= side.width / 2 + 0.6, 'Missed the alley');
    else assert.ok(rideResult.checkpointDistance > side.width, 'Main road ride used the alley');

    const arrived = await snap();
    assert.equal(arrived.order.id, offer.id);
    assert.ok(arrived.near);
    await page.keyboard.press('e');
    const delivered = await snap();
    assert.equal(delivered.completed, 2);
    results.push({
      choice,
      from: offer.restaurant.name,
      to: offer.customer.name,
      market: selected.market,
      quotedMetres: offer.distance,
      routeMetres: Math.round(selected.marketOptions[choice].distance),
      actualMetres: Math.round(arrived.meters - picked.meters),
      hearts: arrived.hearts,
      secondsLeft: Math.round(arrived.timeLeft),
      receipt: delivered.lastDelivery,
      alleyCenterDistance: rideResult.checkpointDistance,
      nearby: rideResult.nearbyPeak,
    });
    console.log(JSON.stringify(results.at(-1)));
    assert.deepEqual(errors, []);
    await page.close();
  }
  await writeFile(
    out + '/market-rides.json',
    JSON.stringify({ seed, crossing, runs: results }, null, 2) + '\n',
  );
} finally {
  await browser.close();
}
