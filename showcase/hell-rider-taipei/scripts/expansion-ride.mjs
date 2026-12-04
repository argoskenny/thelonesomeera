import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { drive, streetSegments } from './ride-driver.mjs';
import { roadFurniture } from '../src/road-furniture.js';

const seed = 817;
const url = new URL(process.env.PLAYTEST_URL || 'http://127.0.0.1:4197/');
url.searchParams.set('qa', '1');
url.searchParams.set('seed', String(seed));
const output = 'output/playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));

// Right-hand lanes through Shifu Road, Zhuangjing Road and Songzhi South Street.
const outward = [
  [-121, 75.8],
  [-75, 75.5],
  [-69, 76.3],
  [-67.1, 81],
  [-67.1, 136],
  [-66.6, 145],
  [-66.5, 203],
  [-66.2, 211.8],
  [-63, 217.3],
  [-56, 219.5],
  [-36, 219.5],
];
const homeward = [
  [-36, 219.5],
  [17.5, 219.5],
  [23.5, 218.5],
  [27.2, 214],
  [27.4, 207],
  [27.4, 147],
  [27.9, 132],
  [27.9, 116],
];

try {
  await mkdir(output, { recursive: true });
  await page.goto(url.href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.riderQA));
  await page.evaluate(() => window.riderQA.fixedClock(true));
  await page.keyboard.press('Enter');
  await page.keyboard.press('f');
  const start = await page.evaluate(() => {
    const s = window.riderQA.snapshot();
    return {
      x: s.player.x,
      z: s.player.z,
      hearts: s.hearts,
      meters: s.meters,
      offline: s.offline,
      actors: s.actors.length,
    };
  });
  assert.ok(start.offline && start.z < 150 && start.actors > 0);
  const run = async (path) => page.evaluate(drive, { path, streets: streetSegments, fixtures: roadFurniture });
  const newDistrict = await run(outward);
  console.log('new district', newDistrict);
  assert.ok(!newDistrict.failure && newDistrict.z > 205, JSON.stringify(newDistrict));
  await page.screenshot({ path: output + '/expansion-ride.png' });
  const returned = await run(homeward);
  console.log('returned', returned);
  assert.ok(!returned.failure && returned.z < 130, JSON.stringify(returned));
  assert.ok(returned.meters > 285 && returned.hearts > 0);
  assert.deepEqual(errors, []);
  const report = {
    url: url.href,
    seed,
    browser: browser.version(),
    input: 'Normal pad acceleration, brake and steering at 60 Hz; offline free ride',
    start,
    newDistrict,
    returned,
  };
  await writeFile(output + '/expansion-ride.json', JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
