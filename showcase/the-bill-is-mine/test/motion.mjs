// Sample a round at normal simulation speed. Checks the rendered, localized DOM
// with actual key events. The observer is only used to time the screenshots.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.env.SHOTS || '../../output/the-bill-is-mine/polish'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'zh-TW' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const snap = async (name) => page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  await page.goto('http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=zh')
  await page.waitForSelector('#start:visible')
  await page.click('#sound')
  await page.click('#start')
  const controls = page.keyboard
  await controls.down('w')
  await controls.down('j')
  let other = false,
    me = false,
    attack = false,
    spin = false,
    prev = ''
  const deadline = Date.now() + 46000
  do {
    const s = await page.evaluate(() => window.observeClash())
    if (s.winner) {
      console.log('win', s.winner, s.time, s.progress, s.family)
      await page.waitForTimeout(590)
      await snap('beep')
      break
    }
    const p = s.players[0]
    const steer = Math.abs(p.x) < 0.43 ? '' : p.x > 0 ? 'a' : 'd'
    if (prev !== steer) {
      if (prev) await controls.up(prev)
      if (steer) await controls.down(steer)
      prev = steer
    }
    if (!s.stats.dashes && p.z < -0.92 && !p.stun) {
      await controls.press('Space')
      await page.waitForTimeout(95)
      await snap('charge')
    } else if (!spin && p.z < -5.55 && !p.stun && !p.dash) {
      await controls.press('q')
      await page.waitForTimeout(250)
      await snap('turn')
      spin = true
    } else if (!me && s.active === 'player' && s.progress > 0.032) {
      await snap('pay')
      me = true
    } else if (!other && s.active && s.active !== 'player') {
      await snap('relative')
      other = true
    } else if (!attack && s.time > 2 && p.swing > 0.28 && p.swing < 0.59) {
      await snap('swipe')
      attack = true
    }
    await page.waitForTimeout(25)
    assert.ok(Date.now() < deadline)
  } while (true)
  await controls.up('w')
  await controls.up('j')
  if (prev) await controls.up(prev)
  await page.waitForSelector('body[data-scene=result]')
  await snap('receipt')
  assert.deepEqual(errors, [])
  console.log({ other, me, attack, spin })
} finally {
  await browser.close()
}
