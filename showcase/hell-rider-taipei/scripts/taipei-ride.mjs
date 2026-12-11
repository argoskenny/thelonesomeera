import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ridingDirections } from '../src/navigation.js';
import { roadFurniture } from '../src/road-furniture.js';
import { drive, streetSegments } from './ride-driver.mjs';

const url = new URL(process.argv[2] || process.env.PLAYTEST_URL || 'http://127.0.0.1:4196/');
url.searchParams.set('qa', '1');
url.searchParams.set('seed', '817');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
try {
  console.log('Testing', url.href);
  const page = await browser.newPage({ viewport: { width: 1050, height: 680 } });
  page.setDefaultTimeout(20000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto(url.href);
  await page.waitForFunction(() => window.riderQA, undefined, { timeout: 60000 });
  const snap = () => page.evaluate(() => window.riderQA.snapshot());
  assert.equal((await snap()).mapType, 'arcade');
  assert.equal(await page.locator('[data-map-switch]').count(), 0);
  await page.getByRole('button', { name: '開始值班' }).click();
  await page.evaluate(() => window.riderQA.fixedClock(true));
  await page.keyboard.press('e');
  for (const stage of ['pickup', 'drop']) {
    const s = await snap();
    assert.equal(s.order.stage, stage);
    console.log('Riding', stage, s.route.length, 'points');
    const stop = stage === 'pickup' ? s.order.restaurant : s.order.customer;
    const path = ridingDirections(s.player.x, s.player.z, stop).map((p) => [p.x, p.z]);
    const leg = await page.evaluate(drive, {
      path,
      streets: streetSegments,
      fixtures: roadFurniture,
      stopAtEnd: true,
    });
    assert.equal(leg.failure, undefined, JSON.stringify(leg));
    await page.keyboard.press('e');
  }
  const delivered = await snap();
  assert.equal(delivered.completed, 1);
  assert.equal(delivered.lastDelivery.customer, '台北 101 西門');
  assert.ok(delivered.income > 0 && delivered.meters > 0);
  console.log('Delivered', delivered.lastDelivery.customer, 'after', Math.round(delivered.meters), 'metres');
  await page.keyboard.press('m');
  assert.ok((await snap()).mapOpen);
  await page.keyboard.press('c');
  const tower = page.getByRole('button', { name: '台北 101', exact: true });
  await tower.click();
  assert.equal(await tower.getAttribute('aria-pressed'), 'true');
  assert.ok((await snap()).survey);
  await page.keyboard.press('c');
  await page.keyboard.press('Escape');
  url.searchParams.set('map', 'osm');
  await page.goto(url.href);
  await page.waitForFunction(() => window.riderQA?.snapshot().mapType === 'arcade');
  assert.equal(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((entry) => /taipei-(roads|streetscape|buildings)/.test(entry.name)),
    ),
    false,
  );
  assert.deepEqual(errors, []);
  console.log('Arcade delivery, atlas, landmark view and legacy URL passed.');
} finally {
  await browser.close();
}
