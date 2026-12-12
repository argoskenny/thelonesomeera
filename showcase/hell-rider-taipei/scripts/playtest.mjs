import { chromium } from 'playwright';
import { drive, streetSegments } from './ride-driver.mjs';
import { roadFurniture } from '../src/road-furniture.js';
import { ridingDirections } from '../src/navigation.js';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const url = process.env.PLAYTEST_URL || 'http://127.0.0.1:4197/';
const out = 'output/playwright';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [],
  checks = [];
const p = await context.newPage();
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
});
p.setDefaultTimeout(18000);
const check = (name) => {
  checks.push(name);
  console.log('PASS', name);
};
const snap = () => p.evaluate(() => window.riderQA.snapshot());
const shot = (name) => p.screenshot({ path: out + '/' + name + '.png' });
const clock = (enabled) => p.evaluate((value) => window.riderQA.fixedClock(value), enabled);
const simulate = (ticks, control) =>
  p.evaluate(([n, input]) => window.riderQA.step(n, input), [ticks, control]);
const press = (key) => p.keyboard.press(key);
const report = { browser: browser.version(), viewport: [1440, 900], url, checks, errors };
try {
  await p.goto(url + '?qa=1&seed=817&map=arcade', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => Boolean(window.riderQA));
  const editionControl = p.locator('.hr-editions button[aria-pressed="true"]');
  assert.equal((await snap()).edition, 2);
  await shot('title');
  await clock(true);
  await press('1');
  assert.equal(await editionControl.getAttribute('data-edition'), '1');
  await shot('title-classic');
  await press('Enter');
  const classicStart = await snap();
  assert.equal(classicStart.mode, 'ride');
  assert.equal(classicStart.edition, 1);
  await press('Escape');
  await p.getByRole('button', { name: '收班結算' }).click();
  await p.getByRole('button', { name: '返回標題' }).click();
  await p.locator('.hr-editions button[data-edition="2"]').click();
  assert.equal(await editionControl.getAttribute('data-edition'), '2');
  await p.getByRole('button', { name: '操作指南', exact: true }).filter({ visible: true }).click();
  await press('Escape');
  await p.getByRole('button', { name: '開始值班' }).click();
  await p.waitForFunction(() => window.riderQA.snapshot().mode === 'ride');
  check('Title, keyboard guide and start');
  const photoStart = await snap();
  assert.equal(photoStart.edition, 2);
  for (const key of ['order', 'route', 'hearts', 'player', 'actors']) {
    assert.deepEqual(photoStart[key], classicStart[key], key);
  }
  check('Switch editions from title and reproduce the same seeded shift');
  await shot('ride');
  report.renderer = await p.evaluate(() => {
    const gl = document.querySelector('#world').getContext('webgl2'),
      d = gl.getExtension('WEBGL_debug_renderer_info');
    return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  const before = await snap();
  await press('e');
  await press('m');
  assert.equal((await snap()).mapOpen, true);
  await p.waitForTimeout(220);
  await shot('map');
  await press('Escape');
  check('Accept dispatch, open and close road map');
  await press('p');
  assert.equal((await snap()).mode, 'paused');
  await shot('pause');
  await p.getByRole('button', { name: '遊戲設定' }).click();
  await p.getByRole('button', { name: /碰撞鏡頭震動/ }).click();
  await press('Escape');
  await press('p');
  check('Pause, options and resume');
  await clock(false);
  await p.keyboard.down('w');
  await p.waitForFunction((x) => window.riderQA.snapshot().meters > x + 1, before.meters);
  await p.keyboard.up('w');
  await clock(true);
  check('Keyboard throttle moves the rider in the WebGL world');
  await simulate(70, { brake: 1 });
  await simulate(40, {});
  const physical = await snap();
  report.initial = {
    road: before.street,
    vehicles: before.actors.filter((a) => a.kind !== 'pedestrian').length,
    pedestrians: before.actors.filter((a) => a.kind === 'pedestrian').length,
    submittedNPCs: before.trafficRender,
    drawCalls: physical.calls,
    triangles: physical.triangles,
  };
  if (process.env.PLAYTEST_SMOKE === '1') {
    await shot('street');
    console.log(JSON.stringify(report));
  } else {
    await runShift();
    await runExtras();
    await runPerformance();
    await runGamepad();
    await runPortrait();
  }
  assert.deepEqual(errors, []);
  await writeFile(
    out + '/' + (process.env.PLAYTEST_SMOKE === '1' ? 'smoke' : 'results') + '.json',
    JSON.stringify(report, null, 2) + '\n',
  );
} finally {
  await browser.close();
}

async function runShift() {
  async function rideToStop(current, stop) {
    const path = ridingDirections(current.player.x, current.player.z, stop).map((p) => [p.x, p.z]);
    const result = await p.evaluate(drive, {
      path,
      streets: streetSegments,
      fixtures: roadFurniture,
      stopAtEnd: true,
    });
    assert.ok(!result.failure, stop.name + ' ' + JSON.stringify(result));
    assert.ok((await snap()).near, 'Rider must stop beside ' + stop.name);
  }
  const pickup = await snap();
  await rideToStop(pickup, pickup.order.restaurant);
  await press('e');
  let s = await snap();
  assert.equal(s.order.stage, 'drop');
  await shot('picked-up');
  report.firstOrder = {
    restaurant: s.order.restaurant.name,
    customer: s.order.customer.name,
    distance: s.order.distance,
    limit: s.order.limit,
  };
  await rideToStop(s, s.order.customer);
  assert.equal((await snap()).order.stage, 'drop');
  await press('e');
  s = await snap();
  assert.equal(s.completed, 1);
  assert.ok(s.income > 0 && s.rating > 0);
  assert.equal(s.order.stage, 'offer');
  await shot('delivered');
  report.delivered = {
    income: s.income,
    score: s.score,
    rating: s.rating,
    hearts: s.hearts,
    simSeconds: s.shiftTime,
  };
  check('Rode to both stops, picked up, delivered, earned money and received another dispatch');
  const id = s.order.id;
  await press('x');
  assert.ok((await snap()).order.id > id);
  await press('e');
  assert.equal((await snap()).order.stage, 'pickup');
  check('Second dispatch can be declined and replaced');
  // Follow into the nearest solid object repeatedly, separating before each contact.
  const damage = await p.evaluate(() => {
    const qa = window.riderQA,
      hits = [],
      start = qa.snapshot().hearts;
    let last = start,
      turn = 1;
    for (let i = 0; i < 650 && qa.snapshot().mode === 'ride'; i++) {
      const n = qa.snapshot();
      if (n.hearts < last) {
        hits.push(n.shiftTime);
        last = n.hearts;
        qa.step(110, { brake: 1, left: 0.16 });
        qa.step(55, { brake: 1 });
        turn *= -1;
      }
      qa.step(20, { gas: 1, left: turn < 0 ? 0.16 : 0, right: turn > 0 ? 0.16 : 0 });
    }
    const n = qa.snapshot();
    if (n.hearts < last) hits.push(n.shiftTime);
    return { hits, start, mode: n.mode, hearts: n.hearts, meters: n.meters };
  });
  assert.equal(damage.mode, 'over', JSON.stringify(damage));
  report.gameOver = damage;
  await shot('receipt');
  await p.getByRole('button', { name: '再跑一班' }).click();
  s = await snap();
  assert.equal(s.hearts, 3);
  assert.equal(s.income, 0);
  assert.equal(s.completed, 0);
  check('Three-heart collision game over, receipt and restart');
}
async function runExtras() {
  await press('f');
  assert.equal((await snap()).offline, true);
  await press('e');
  assert.equal((await snap()).order.stage, 'offer');
  await p
    .getByRole('button', { name: /上線接單/ })
    .filter({ visible: true })
    .click();
  assert.equal((await snap()).offline, false);
  await press('m');
  await p.locator('[data-action="survey"]:visible').first().click();
  await p.waitForFunction(() => window.riderQA.snapshot().survey);
  await p.waitForTimeout(420);
  await shot('district');
  const before = await snap();
  await p.mouse.move(850, 380);
  await p.mouse.down();
  await p.mouse.move(957, 410, { steps: 7 });
  await p.mouse.up();
  await p.mouse.wheel(0, -125);
  await p.waitForTimeout(420);
  const moved = await snap();
  assert.notDeepEqual(moved.camera, before.camera);
  assert.equal(moved.shiftTime, before.shiftTime);
  await p.getByRole('button', { name: '台北 101', exact: true }).click();
  await p.waitForTimeout(900);
  await shot('taipei-101');
  await press('Escape');
  assert.equal((await snap()).survey, false);
  assert.equal((await snap()).mapOpen, true);
  await press('Escape');
  await press('p');
  await p.getByRole('button', { name: '收班結算' }).click();
  assert.equal((await snap()).mode, 'over');
  assert.equal((await snap()).hearts, 3);
  await p.getByRole('button', { name: '再跑一班' }).click();
  check('Free riding, interactive district and 101 cameras, voluntary settlement and restart');
}
async function runPerformance() {
  await clock(false);
  await p.waitForTimeout(900);
  await p.evaluate(() => window.riderQA.resetSamples());
  await p.keyboard.down('w');
  await p.waitForTimeout(3800);
  await p.keyboard.up('w');
  await p.waitForTimeout(3000);
  await clock(true);
  const samples = await p.evaluate(() => window.riderQA.frameTimes());
  samples.sort((a, b) => a - b);
  const q = (k) => +(samples[Math.min(samples.length - 1, Math.floor(samples.length * k))] || 0).toFixed(2);
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  report.performance = {
    frames: samples.length,
    meanFPS: +(1000 / mean).toFixed(1),
    medianMs: q(0.5),
    p95Ms: q(0.95),
    maxMs: q(1),
    quality: 'high',
    ...(await p.evaluate(() => {
      const s = window.riderQA.snapshot();
      return { drawCalls: s.calls, triangles: s.triangles };
    })),
  };
  check('Measured rendered frames during live keyboard riding');
}
async function runGamepad() {
  await press('p');
  await p.getByRole('button', { name: '收班結算' }).click();
  await p.getByRole('button', { name: '再跑一班' }).click();
  await p.evaluate(() => {
    window.testPad = { axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ value: 0 })) };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.testPad] });
  });
  async function button(index, on) {
    await p.evaluate(
      ([i, v]) => {
        window.testPad.buttons[i].value = v;
      },
      [index, on ? 1 : 0],
    );
    await p.waitForTimeout(80);
  }
  await button(0, true);
  await button(0, false);
  assert.equal((await snap()).order.stage, 'pickup');
  await clock(false);
  await button(7, true);
  await p.waitForFunction(() => window.riderQA.snapshot().meters > 1);
  await button(7, false);
  await button(8, true);
  await button(8, false);
  assert.equal((await snap()).mapOpen, true);
  await button(8, true);
  await button(8, false);
  assert.equal((await snap()).mapOpen, false);
  await button(9, true);
  await button(9, false);
  assert.equal((await snap()).mode, 'paused');
  await button(9, true);
  await button(9, false);
  assert.equal((await snap()).mode, 'ride');
  await p.evaluate(() => {
    delete navigator.getGamepads;
    delete window.testPad;
  });
  check('Synthetic standard-mapping gamepad dispatch, throttle, map and pause');
}
async function runPortrait() {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const m = await mobile.newPage();
  m.on('pageerror', (e) => errors.push(e.message));
  await m.goto(url + '?qa=1&seed=817&map=arcade');
  await m.waitForFunction(() => Boolean(window.riderQA));
  await m.screenshot({ path: out + '/mobile-title.png' });
  await m.getByRole('button', { name: '開始值班' }).tap();
  await m.getByRole('button', { name: '接受訂單' }).tap();
  const gas = m.getByRole('button', { name: '加速', exact: true });
  const box = await gas.boundingBox();
  assert.ok(box);
  const cdp = await mobile.newCDPSession(m);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await m.waitForFunction(() => window.riderQA.snapshot().meters > 1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await m.screenshot({ path: out + '/mobile-ride.png' });
  await m.getByRole('button', { name: '開啟街區地圖' }).tap();
  await m.getByRole('heading', { name: '街區地圖' }).waitFor({ state: 'visible' });
  await mobile.close();
  check('390 × 844 touch controls, movement, dispatch and map');
}
