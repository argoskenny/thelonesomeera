// Step the browser clock between inputs, without setting game state directly.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { levelConfig, PITCH } from '../src/game.js'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const size = { width: 960, height: 600 }
  const page = await browser.newPage({ viewport: size })
  const errors = []
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'))
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await page.waitForSelector('#start')
  const click = (selector) => page.locator(selector).dispatchEvent('click')
  await click('#start')
  await click('[data-do="begin"]')
  await page.waitForSelector('#hud', { timeout: 8000 })
  const step = async (ms) => {
    await page.clock.fastForward(ms)
    t += ms / 1000
  }
  const snap = (name) => page.screenshot({ path: 'output/playwright/campaign-' + name + '.jpg', quality: 90 })
  async function checkGauge(band) {
    const marker = await page.locator('#amount').boundingBox()
    const bar = await page.locator('.gauge').boundingBox()
    const kg = (6 * (marker.x + marker.width / 2 - bar.x)) / bar.width
    assert.equal(await page.getAttribute('#meter', 'data-band'), band)
    assert.equal(kg < 4.5 ? 'low' : kg > 5.3 ? 'high' : 'pass', band)
  }
  let t = 0
  const scale = 600 / 0.672,
    angle = Math.atan(1.58 / 2.1),
    sin = Math.sin(angle),
    cos = Math.cos(angle)
  async function aim(id, level, future = 0) {
    const x = level.speed * (t + future) - id * PITCH
    const z = [0, -0.65, 0.55, 0.17, -0.4, 0.82, -0.81][id % 7] * Math.min(0.16, 0.064 + 0.02 * level.index)
    const depth = 1.72 * sin + (2.1 - z) * cos
    await page.mouse.move(
      480 + ((x - 0.09) * scale) / depth,
      300 + ((1.72 * cos - (2.1 - z) * sin) * scale) / depth,
    )
  }
  await page.mouse.move(450, 338)
  await page.mouse.down()
  await step(600)
  await page.mouse.up()
  await step(35)
  assert.match(await page.innerText('#feedback'), /過輕/)
  await checkGauge('low')
  assert.equal(await page.innerText('#score'), '-50')
  await snap('short')
  await page.keyboard.press('Escape')
  await click('[data-do=restart]')
  t = 0
  assert.equal(await page.innerText('#score'), '0')
  await page.mouse.move(450, 338)
  await page.mouse.down()
  for (let n = 0; n < 28; n++) {
    await aim(0, levelConfig(1), 0.1)
    await step(200)
    if (n === 18) {
      await checkGauge('pass')
      await snap('full')
    }
  }
  await page.mouse.up()
  await step(35)
  await snap('spoiled')
  await checkGauge('high')
  assert.match(await page.innerText('#feedback'), /過重/)
  assert.equal(await page.innerText('#score'), '-50')
  assert.equal(await page.innerText('#complete'), '0')
  await step(30000)
  const summary = () => page.locator('.stats b, .stats strong').allInnerTexts()
  assert.deepEqual(await summary(), ['0', '1', '-50'])
  await click('[data-do=restart]')
  for (let i = 1; i <= 5; i++) {
    t = 0
    const config = levelConfig(i)
    assert.equal(await page.innerText('#clock'), ['00:30', '00:40', '00:50', '01:00', '01:10'][i - 1])
    assert.equal(await page.innerText('#score'), '0')
    const attempts = [0, 2, 3, 4, 5][i - 1]
    for (let id = 0; id < attempts; id++) {
      const delay = (PITCH * id - 0.42) / config.speed - t
      if (delay > 0) await step(Math.ceil(delay * 1000))
      await aim(id, config)
      await page.mouse.down()
      for (let n = 0; n < 26; n++) {
        await aim(id, config, 0.1)
        await step(200)
        if ((await page.locator('#meter').getAttribute('class')) === 'full') break
      }
      await page.mouse.up()
      await step(280)
      assert.equal(await page.innerText('#complete'), String(id + 1))
    }
    if (i === 5) {
      await aim(attempts, config)
      await page.mouse.down()
      await step(500)
      await page.mouse.up()
      await step(100)
      assert.equal(await page.innerText('#failed'), '1')
    }
    await step(Math.round((config.seconds - t) * 1000) - 500)
    assert.equal(await page.isVisible('#shade'), false)
    await step(550)
    assert.equal(await page.innerText('#modalTitle'), '本關成績')
    const fails = i === 5 ? 1 : 0
    assert.deepEqual(await summary(), [String(attempts), String(fails), String(attempts * 100 - fails * 50)])
    console.log('Level', i, config.seconds, await summary())
    if (i < 5) {
      await click('[data-do=next]')
      assert.equal(await page.innerText('#stage'), '0' + (i + 1))
    }
  }
  await snap('complete')
  assert.equal(await page.isVisible('[data-do=next]'), false)
  await click('[data-do=levels]')
  assert.equal(await page.locator('.levelRow:enabled').count(), 5)
  await click('[data-level="4"]')
  await click('[data-do="begin"]')
  assert.equal(await page.innerText('#clock'), '01:00')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
