// Read the development observer, but steer exclusively via game controls.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.env.SHOTS || '../../output/the-bill-is-mine/polish'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' })
const errors = [],
  rounds = []
page.on('pageerror', (e) => errors.push(e.message))
const key = (k) => page.keyboard.press(k)
const shot = (s) => page.screenshot({ path: dir + '/' + s + '.jpg', quality: 92 })
const frame = () => page.evaluate(() => window.observeClash())
const wait = (ms) => page.waitForTimeout(ms)
const scene = (s) => page.waitForSelector('body[data-scene=' + s + ']', { state: 'attached', timeout: 20000 })
const tests = [
  'idle',
  'run-only',
  'stay-back',
  'charge',
  'spin',
  'swipe',
  'pause',
  'crowd',
  'late-start',
  'gamepad',
]
try {
  await page.goto('http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=zh&pace=4')
  await scene('menu')
  await page.click('#sound')
  for (const label of tests) {
    const controller = label === 'gamepad'
    const run = !['idle', 'stay-back'].includes(label)
    const attack = !['idle', 'run-only'].includes(label)
    const dash = ['charge', 'crowd', 'late-start', 'gamepad'].includes(label)
    const spin = ['spin', 'crowd', 'late-start', 'gamepad'].includes(label)
    if (label === 'idle') await page.click('#start')
    else await page.click('[data-act=restart]')
    await scene('checkout')
    if (label === 'pause') {
      await key('Escape')
      await scene('pause')
      const before = await frame()
      await wait(320)
      assert.equal((await frame()).time, before.time)
      await key('Escape')
      await scene('checkout')
    }
    if (label === 'late-start') await wait(800)
    if (controller) {
      await page.evaluate(() => {
        window.pad = {
          connected: true,
          axes: [0, -1],
          buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 7 })),
        }
        Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
      })
    } else {
      if (run) await page.keyboard.down('w')
      if (attack) await page.keyboard.down('j')
    }
    const start = Date.now()
    let s,
      steering = ''
    do {
      s = await frame()
      const p = s.players[0]
      const side = !run || Math.abs(p.x) < 0.43 ? '' : p.x > 0 ? 'a' : 'd'
      const charge = dash && !p.charge && !p.spin && !p.stun && p.z > -6.15
      const clear =
        spin &&
        !p.spinCD &&
        !p.dash &&
        !p.stun &&
        p.z < -4.85 &&
        s.players.slice(1).some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 1.72)
      if (controller) {
        await page.evaluate(
          ([side, dash, spin]) => {
            window.pad.axes[0] = side === 'a' ? -1 : side === 'd' ? 1 : 0
            window.pad.buttons[0].pressed = dash
            window.pad.buttons[3].pressed = spin
          },
          [side, charge, clear],
        )
      } else {
        if (steering !== side) {
          if (steering) await page.keyboard.up(steering)
          if (side) await page.keyboard.down(side)
          steering = side
        }
        if (charge) await key('Space')
        else if (clear) await key('q')
      }
      await wait(24)
      assert.ok(Date.now() - start < 30000, label)
    } while (!s.winner)
    for (const k of ['w', 'j', 'a', 'd']) await page.keyboard.up(k)
    await scene('result')
    if (!attack) assert.notEqual(s.winner, 'player', label)
    if (run) assert.ok(s.stats.meters > 5, label)
    if (attack) assert.ok(s.stats.swings > 0, label)
    if (dash) assert.ok(s.stats.dashes > 0, label)
    if (spin) assert.ok(s.stats.spins > 0, label)
    if (!rounds.some((r) => (r.winner === 'player') === (s.winner === 'player')))
      await shot(s.winner === 'player' ? 'win' : 'lose')
    const result = {
      label,
      winner: s.winner,
      seconds: +s.time.toFixed(2),
      progress: s.progress,
      family: s.family,
      ...s.stats,
    }
    rounds.push(result)
    console.log(JSON.stringify(result))
  }
  assert.ok(rounds.some((r) => r.winner === 'player'))
  assert.ok(rounds.some((r) => r.bumps > 0))
  assert.ok(rounds.some((r) => r.best >= 2))
  assert.deepEqual(errors, [])
} finally {
  await writeFile(dir + '/rounds.json', JSON.stringify({ rounds, errors }, null, 2))
  await browser.close()
}
