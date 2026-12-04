import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { openingApproach } from './queue-audit.mjs';
import { scooterBox } from '../src/traffic-simulation.js';
import { roadFurniture } from '../src/road-furniture.js';

const seed = Number(process.env.QUEUE_SEED ?? 9);
const url = new URL(process.env.PLAYTEST_URL ?? 'http://127.0.0.1:4197');
url.searchParams.set('qa', '1');
url.searchParams.set('seed', String(seed));
const dir = 'output/playwright';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 780 }, deviceScaleFactor: 1 });
const errors = [];
const queueOnly = process.argv.includes('--queue-only');
page.on('pageerror', (e) => errors.push(e.message));
const point = (s, a, t) => [s.x - s.dz * a + s.dx * t, s.z + s.dx * a + s.dz * t];
async function save(name, cam) {
  const data = await page.evaluate((camera) => window.riderQA.streetPhoto(camera), cam);
  await writeFile(dir + '/' + name + '.jpg', Buffer.from(data.split(',')[1], 'base64'));
}
try {
  await page.goto(url.href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.riderQA);
  await page.evaluate(() => window.riderQA.fixedClock(true));
  await page.keyboard.press('Enter');
  if (!queueOnly) {
    const fixture = roadFurniture.find((s) => s.type === 'trench');
    const [cx, cz] = point(fixture, -4, -13);
    await save('pipeline-work', { eye: [cx, 3.4, cz], target: [fixture.x, 0.95, fixture.z], fov: 55 });
    await save('xinyi-shopfronts', { eye: [-91, 5.1, 59.2], target: [-115, 5.2, 86.5], fov: 57 });
  }
  const view = { eye: [-90, 8.7, 65.1], target: [-76.5, 0.8, 75.4], fov: 47 };
  const edge = openingApproach,
    box = scooterBox(edge);
  const sample = () => page.evaluate((id) => window.riderQA.approach(id), edge.id);
  const advance = (count) => page.evaluate((n) => window.riderQA.step(n, {}), count);
  let greenAt = null,
    previous = null,
    red = null,
    seen = 0;
  // Keep the last fully stopped red frame, then follow those same IDs past green.
  for (let j = 0; j < 800; j++) {
    const s = await sample();
    if (s.phase === 'red') {
      const row = s.actors.filter(
        (a) =>
          !a.turning &&
          a.speed < 0.65 &&
          a.kind !== 'bike' &&
          ['scooter', 'retro', 'electric', 'delivery', 'moto'].includes(a.kind) &&
          a.along - a.length / 2 >= box.back - 0.35 &&
          a.along + a.length / 2 <= box.front + 0.45,
      );
      if (row.length >= 3 && (!red || row.length >= red.actors.length)) {
        red = { time: s.time, actors: row };
        red.photo = await page.evaluate((cam) => window.riderQA.streetPhoto(cam), view);
      }
    }
    if (s.phase === 'green' && previous === 'red') {
      seen++;
      if (red) {
        await advance(105);
        const state = await page.evaluate(() => window.riderQA.snapshot());
        const travelled = red.actors.map((a) => {
          const b = state.actors.find((next) => next.id === a.id);
          return {
            id: a.id,
            kind: a.kind,
            metres: +Math.hypot(b.x - a.x, b.z - a.z).toFixed(2),
            speed: +b.speed.toFixed(2),
          };
        });
        if (travelled.filter((a) => a.metres >= 0.75 && a.speed > 0.7).length >= 3) {
          await writeFile(dir + '/scooters-red.jpg', Buffer.from(red.photo.split(',')[1], 'base64'));
          await save('scooters-green', view);
          await writeFile(
            dir + '/scooter-signal.json',
            JSON.stringify(
              {
                seed,
                approach: edge.road.name + ' / 市府路東向',
                signalCyclesObserved: seen,
                redSeconds: red.time,
                greenSeconds: state.shiftTime,
                stopped: red.actors.length,
                waitingPositions: red.actors.map(({ id, kind, x, z }) => ({
                  id,
                  kind,
                  x: +x.toFixed(2),
                  z: +z.toFixed(2),
                })),
                camera: view,
                travelled,
              },
              null,
              2,
            ) + '\n',
          );
          console.log('red and green', seen, red.actors.length, travelled);
          greenAt = s.time;
          break;
        }
      }
    }
    if (s.phase !== 'red') red = null;
    previous = s.phase;
    await advance(30);
    if (j === 799) throw Error('No observed group reached the front and launched together');
  }
  if (!queueOnly) {
    await page.keyboard.press('c');
    for (const [id, name] of [
      ['yongji', '永吉街市'],
      ['yongchun', '永春市場'],
      ['wuxing', '吳興街市'],
    ]) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.waitForTimeout(1200);
      await page.screenshot({ path: dir + '/district-' + id + '.jpg', quality: 88 });
    }
  }
  if (process.argv.includes('--clip')) {
    // Re-run this seed from shift start. Encode uncut frames from the very same signal cycle.
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.riderQA);
    await page.evaluate(() => window.riderQA.fixedClock(true));
    await page.keyboard.press('Enter');
    const video = await page.evaluate(
      async ({ view, greenAt }) => {
        const qa = window.riderQA;
        const start = Math.max(0, Math.round((greenAt - 12) * 60));
        for (let i = 0; i < start; i += 600) qa.step(Math.min(600, start - i), {});
        const surface = document.createElement('canvas');
        surface.width = 960;
        surface.height = 585;
        const ctx = surface.getContext('2d'),
          stream = surface.captureStream(0),
          track = stream.getVideoTracks()[0];
        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp8',
          videoBitsPerSecond: 1800000,
        });
        const chunks = [];
        recorder.ondataavailable = (event) => chunks.push(event.data);
        const done = new Promise((resolve) => (recorder.onstop = resolve));
        const picture = new Image();
        recorder.start();
        const now = performance.now();
        for (let frame = 0; frame < 192; frame++) {
          picture.src = qa.streetPhoto(view);
          await picture.decode();
          ctx.drawImage(picture, 0, 0, surface.width, surface.height);
          track.requestFrame();
          qa.step(5, {});
          await new Promise((resolve) =>
            setTimeout(resolve, Math.max(0, now + ((frame + 1) * 1000) / 12 - performance.now())),
          );
        }
        recorder.stop();
        await done;
        track.stop();
        const reader = new FileReader();
        const read = new Promise((resolve) => (reader.onload = () => resolve(reader.result)));
        reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
        return read;
      },
      { view, greenAt },
    );
    await writeFile(dir + '/scooter-wave.webm', Buffer.from(video.split(',')[1], 'base64'));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
