import { hazardSeed } from './hazard-seeds.mjs';
import { driveInput } from './test-rider.mjs';
// Run against a live local dev or preview server. Chrome launches only when this script is invoked.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const entry = process.env.PLAYTEST_URL || 'http://127.0.0.1:4184/';
const output = path.resolve(process.env.PLAYTEST_OUTPUT || 'output/playwright');
const set = process.env.PLAYTEST_SET || 'all';
const shots = process.env.PLAYTEST_SHOTS !== '0';
const browser = await chromium.launch({
  channel: process.env.PLAYTEST_CHANNEL || 'chrome',
  headless: true,
});
const errors = [],
  results = { browser: browser.version(), entry, checks: [] };
await mkdir(output, { recursive: true });
const report = (name) => {
  results.checks.push(name);
  console.log('PASS', name);
};
async function snap(page, name) {
  if (shots) await page.screenshot({ path: path.join(output, name + '.png') });
}
async function fresh(mobile = false) {
  const context = await browser.newContext(
    mobile
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  );
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  return { page, context };
}
const action = (p, a) =>
  p
    .locator('[data-action="' + a + '"]:visible')
    .last()
    .click();
async function chooseRoute(p, level = 1) {
  await action(p, 'routes');
  await p.locator('[data-level="' + level + '"]').click();
  await action(p, 'start');
}
const waitMode = (p, m) =>
  p.waitForFunction((value) => window.hellRiderDebug?.mode === value, m, { timeout: 30000 });
const deep = (q) => {
  const u = new URL(entry);
  u.search = q;
  return u.href;
};

async function normalRun() {
  const { page: p, context } = await fresh();
  // Stabilize only the random seed chosen by the public start button.
  await p.addInitScript(() => {
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (a) => {
      if (a instanceof Uint32Array && a.length === 1) {
        a[0] = 42;
        return a;
      }
      return original(a);
    };
  });
  await p.goto(entry);
  await p.locator('#home').waitFor();
  assert(!(await p.locator('#routes').isVisible()));
  await snap(p, 'menu');
  await action(p, 'routes');
  assert(!(await p.locator('#home').isVisible()));
  await p.locator('.card').last().waitFor();
  assert.equal(await p.locator('.card.locked .card-lock').filter({ hasText: '未解鎖' }).count(), 4);
  assert.equal(await p.locator('[data-level="6"]').count(), 0);
  await snap(p, 'routes');
  await p.locator('[data-level="3"]').click();
  await p.getByText('通過「平常時段」後解鎖。').waitFor();
  await action(p, 'back');
  await p.keyboard.press('Escape');
  assert(await p.locator('#home').isVisible());
  await action(p, 'sound');
  assert.equal(await p.locator('.topbar [data-action=sound]').getAttribute('aria-pressed'), 'false');
  await action(p, 'sound');
  await action(p, 'help');
  await p.getByRole('heading', { name: '操作說明' }).waitFor();
  await p.keyboard.press('Escape');
  await action(p, 'settings');
  await p.locator('[data-setting=quality]').selectOption('low');
  await p.locator('[data-setting=muted]').check();
  await action(p, 'back');
  await p.reload();
  await action(p, 'settings');
  assert.equal(await p.locator('[data-setting=quality]').inputValue(), 'low');
  assert(await p.locator('[data-setting=muted]').isChecked());
  await p.locator('[data-setting=quality]').selectOption('auto');
  await action(p, 'back');
  report('Public menu, locked route details, help, settings and reload');
  await chooseRoute(p);
  await p.waitForFunction(
    () =>
      document.querySelector('#countdown').textContent === '' && !document.querySelector('#hud').hidden,
  );
  await p.keyboard.down('a');
  await p.waitForTimeout(515);
  await p.keyboard.up('a');
  await p.keyboard.down('w');
  await p.waitForFunction(() => parseInt(document.querySelector('#kmh').textContent) >= 48);
  await p.keyboard.press('Escape');
  await p.getByRole('heading', { name: '騎乘暫停' }).waitFor();
  await p.keyboard.up('w');
  const paused = await p.locator('#meters').textContent();
  await p.waitForTimeout(350);
  assert.equal(await p.locator('#meters').textContent(), paused);
  await action(p, 'resume');
  await p.keyboard.down('w');
  await snap(p, 'drive');
  await p.getByRole('dialog').waitFor({ timeout: 100000 });
  await p.keyboard.up('w');
  assert.equal(await p.locator('#modalTitle').textContent(), '平安抵達！');
  await snap(p, 'clear');
  report('Complete public 800 m ride with real-time keyboard steering and throttle, pause and resume');
  await action(p, 'next');
  await p.getByText('平常時段', { exact: true }).filter({ visible: true }).first().waitFor();
  await action(p, 'pause');
  await action(p, 'routes');
  await p.reload();
  await action(p, 'routes');
  assert.equal(await p.locator('.card.locked').count(), 3);
  await p.locator('[data-level="1"]').click();
  await p.getByText('最佳紀錄').waitFor();
  report('Normal unlock and best distance survived reload');
  await context.close();
}

async function campaign() {
  const { page: p, context } = await fresh();
  await p.goto(deep('dev=1&seed=21'));
  await chooseRoute(p);
  await p.addScriptTag({ content: 'window.testRider = ' + driveInput.toString() });
  const metrics = [];
  for (let id = 1; id <= 6; id++) {
    await waitMode(p, 'countdown');
    await p.evaluate(() => {
      // Supply legal controls from the first physics tick. RAF timing and taking
      // screenshots must not change the seed's input replay between machines.
      const sim = window.hellRiderDebug.sim;
      if (sim.time !== 0) throw Error('Campaign rider missed the start of the countdown');
      const tick = sim.tick.bind(sim);
      let counter = 0,
        input;
      sim.tick = () => {
        if (counter++ % 10 === 0) input = window.testRider(sim);
        tick(input);
      };
    });
    await waitMode(p, 'playing');
    await p.waitForTimeout(1500);
    if ([3, 4, 6].includes(id)) await snap(p, 'stage-' + id);
    metrics.push(
      await p.evaluate(() => ({ id: hellRiderDebug.sim.level.id, ...hellRiderDebug.metrics })),
    );
    // Replay legal steering with ordinary steps, preserving all traffic, damage and distance.
    const state = await p.evaluate(() => {
      const d = window.hellRiderDebug;
      for (let segment = 0; segment < 20 && d.mode === 'playing'; segment++) d.advance(30);
      return [d.mode, d.sim.status, d.sim.player.z, d.sim.level.distance];
    });
    assert.deepEqual(state, ['result', 'won', state[3], state[3]]);
    if (id === 5) {
      assert.equal(await p.locator('#modalTitle').textContent(), '隱藏關卡解鎖！');
      const shutter = p.locator('.secret-shutter');
      await shutter.waitFor();
      await shutter.evaluate(async (el) => {
        const motion = el.getAnimations();
        if (getComputedStyle(el).display !== 'none' && !motion.length) throw Error('Missing unlock animation');
        await Promise.all(motion.map((animation) => animation.finished));
      });
      await p.locator('.secret-plate').waitFor();
      await snap(p, 'secret-unlocked');
    }
    if (id < 6) await action(p, 'next');
  }
  assert.equal(await p.locator('#modalTitle').textContent(), '六條路線，全數完騎');
  await snap(p, 'ending');
  report('All six full distances via fixed-step replay and actual next-stage buttons, final ending');
  results.stageMetrics = metrics;
  await action(p, 'retry');
  await waitMode(p, 'playing');
  assert.equal(await p.evaluate(() => hellRiderDebug.sim.player.lives), 3);
  await action(p, 'pause');
  await action(p, 'routes');
  await p.goto(deep('dev=1&level=6&seed=1'));
  await chooseRoute(p, 6);
  await waitMode(p, 'playing');
  await action(p, 'pause');
  const remaining = await p.evaluate(() => hellRiderDebug.sim.remainingTime);
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => hellRiderDebug.sim.remainingTime), remaining);
  await action(p, 'resume');
  // Put only the clock on its last tick to exercise the timeout path with all three lives.
  await p.evaluate(() => {
    const d = hellRiderDebug;
    d.sim.time = d.sim.level.timeLimit - 1 / 60;
    d.advance(0.1);
  });
  assert.equal(await p.locator('#modalTitle').textContent(), '時間到！');
  assert.equal(await p.evaluate(() => hellRiderDebug.sim.player.lives), 3);
  await snap(p, 'timeout');
  await action(p, 'retry');
  await waitMode(p, 'playing');
  assert(await p.evaluate(() => hellRiderDebug.sim.remainingTime > hellRiderDebug.sim.level.timeLimit - 2));
  report('Secret route clock freezes on pause, expires with hearts remaining, and resets on retry');
  await p.goto(deep('dev=1&level=5&seed=7'));
  await chooseRoute(p, 5);
  await waitMode(p, 'playing');
  const gameover = await p.evaluate(() => {
    const d = hellRiderDebug;
    d.advance(300, 0, 0);
    return [d.mode, d.sim.status, d.sim.hits - d.sim.heals, d.sim.lastHit];
  });
  assert.equal(gameover[1], 'lost');
  assert.equal(gameover[2], 3);
  assert(gameover[3]);
  await snap(p, 'game-over');
  await action(p, 'retry');
  await waitMode(p, 'playing');
  assert.equal(await p.evaluate(() => hellRiderDebug.sim.player.lives), 3);
  await p.keyboard.down('d');
  await p.waitForTimeout(160);
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  await waitMode(p, 'paused');
  await p.keyboard.up('d');
  await action(p, 'resume');
  await p.waitForTimeout(700);
  assert.equal(await p.evaluate(() => hellRiderDebug.sim.player.vx), 0);
  report('Exhausted hearts, cause, retry and focus loss clears inputs');
  await context.close();
}
async function mobile() {
  const { page: p, context } = await fresh(true);
  await p.goto(deep('dev=1&seed=39&level=3'));
  await snap(p, 'mobile-menu');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.locator('#home [data-action=routes]').tap();
  await snap(p, 'mobile-routes');
  await p.locator('[data-level="3"]').tap();
  await p.locator('[data-action=start]').tap();
  await waitMode(p, 'playing');
  const cdp = await context.newCDPSession(p);
  const point = async (selector) => {
    const b = await p.locator(selector).boundingBox();
    return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
  };
  const a = await point('[data-drive=left]'),
    b = await point('[data-drive=gas]');
  const start = await p.evaluate(() => hellRiderDebug.sim.player.x);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { ...a, id: 1 },
      { ...b, id: 2 },
    ],
  });
  await p.waitForTimeout(1100);
  const during = await p.evaluate(() => ({
    x: hellRiderDebug.sim.player.x,
    speed: hellRiderDebug.sim.player.speed,
    buttons: document.querySelectorAll('[data-drive].active').length,
  }));
  assert(during.x < 0 && during.x < start - 3);
  assert(during.speed > 12);
  assert.equal(during.buttons, 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => hellRiderDebug.sim.player.vx), 0);
  await snap(p, 'mobile-ride');
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(350);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await snap(p, 'mobile-landscape');
  await p.locator('[data-action=pause]').tap();
  await p.locator('[data-action=settings]:visible').last().tap();
  await p.locator('[data-setting=quality]').selectOption('low');
  await action(p, 'back');
  await action(p, 'resume');
  await p.waitForTimeout(700);
  results.mobileMetrics = await p.evaluate(() => hellRiderDebug.metrics);
  report('Portrait and landscape, simultaneous touch steering and throttle, release and pause settings');
  await context.close();
}
async function eventGallery() {
  const { page: p, context } = await fresh(),
    events = [];
  for (let n = 1; n <= 36; n++) {
    const id = 'E' + String(n).padStart(2, '0');
    await p.goto(deep('dev=1&level=5&seed=' + hazardSeed(id) + '&event=' + id));
    await chooseRoute(p, 5);
    await waitMode(p, 'playing');
    const found = await p.evaluate((id) => {
      const d = hellRiderDebug;
      for (let tick = 0; tick < 2500 && d.mode === 'playing'; tick++) {
        const steer = d.sim.player.x > 0.15 ? -0.28 : d.sim.player.x < -0.1 ? 0.28 : 0;
        d.advance(0.05, steer);
        const g = d.sim.groups.find(
          (g) =>
            g.id === id &&
            g.phase === 'active' &&
            g.t >= 0.9 &&
            g.actors.some((a) => a.z >= d.sim.player.z + 4 && a.z <= d.sim.player.z + 55),
        );
        if (g)
          return {
            id,
            name: d.sim.warning?.name,
            state: g.actors[0].state,
            participants: g.actors.length,
            distance: Math.round(g.actors[0].z - d.sim.player.z),
          };
      }
    }, id);
    assert(found, id + ' active actor ahead of camera');
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await snap(p, 'event-' + id);
    events.push(found);
  }
  results.events = events;
  report('36 directed hazards active ahead of the rider in real WebGL scenes');
  await context.close();
}
try {
  if (set === 'all' || set === 'public') await normalRun();
  if (set === 'all' || set === 'campaign') await campaign();
  if (set === 'all' || set === 'mobile') await mobile();
  if (set === 'events') await eventGallery();
  assert.deepEqual(errors, []);
  report('No page errors, console errors or failing HTTP responses');
} finally {
  results.errors = errors;
  await writeFile(path.join(output, 'results-' + set + '.json'), JSON.stringify(results, null, 2));
  await browser.close();
}
