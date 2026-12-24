// Run with the Vite server running. Only the rendered UI is used for decisions.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { levelConfig, PITCH } from '../src/game.js'
const mobile = process.argv.includes('--touch')
const size = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: size, isMobile: mobile, hasTouch: mobile })
  const errors = []
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  const snap = async (name) =>
    page.screenshot({
      path: 'output/playwright/' + (mobile ? 'touch' : 'desktop') + '-' + name + '.jpg',
      quality: 93,
    })
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  const click = (selector) => page.locator(selector).click()
  await click('#instructions')
  await snap('guide')
  await click('footer button')
  await click('#select')
  await snap('levels')
  assert.equal(await page.locator('.levelRow:enabled').count(), 5)
  await page.evaluate(() => {
    new MutationObserver(() => {
      window.startTime = performance.now()
    }).observe(document.querySelector('#hud'), { attributeFilter: ['hidden'] })
  })
  await click('[data-level="1"]')
  await click('[data-do="begin"]')
  await page.waitForSelector('#hud', { timeout: 15000 })
  const cdp = await page.context().newCDPSession(page)
  const now = () => page.evaluate(() => (performance.now() - window.startTime) / 1000)
  const { width: w, height: h } = size
  const scale = h / (2 * Math.max(0.336, (0.305 * h) / w))
  const angle = Math.atan(1.58 / 2.1),
    sin = Math.sin(angle),
    cos = Math.cos(angle)
  function point(x, z) {
    const depth = 1.72 * sin + (2.1 - z) * cos
    return {
      x: w / 2 + ((x - 0.09) * scale) / depth,
      y: h / 2 + ((1.72 * cos - (2.1 - z) * sin) * scale) / depth,
    }
  }
  const track = (time, i) => point(time * levelConfig(1).speed - i * PITCH, [0, -0.0546, 0.0462][i])
  const pointA = point(0, 0)
  const press = { id: 2, x: w - 75, y: h - 85 }
  const drag = { id: 1, x: 80, y: 520 }
  const touch = (type, touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
  async function aim(t, i) {
    const p = track(t, i)
    if (mobile)
      await touch('Move', [{ ...drag, x: drag.x + p.x - pointA.x, y: drag.y + p.y - pointA.y }, press])
    else await page.mouse.move(p.x, p.y)
  }
  for (let i = 0; i < (mobile ? 1 : 3); i++) {
    if (mobile) await touch('Start', [drag, press])
    else {
      await aim(await now(), i)
      await page.mouse.down()
    }
    let shot = false,
      frames = 0,
      start = await now()
    while (true) {
      const t = await now()
      await aim(t, i)
      frames++
      const [status, kg] = await page.evaluate(() => [
        document.querySelector('#meter').className,
        +document.querySelector('#weight').innerText,
      ])
      if (kg >= 3 && !shot) {
        shot = true
        await snap('filling-' + i)
      }
      if (status === 'full') break
      if (t - start > 7) {
        await snap('error')
        throw Error('Did not fill ' + i + ' at ' + t + ' ' + status + ' ' + kg)
      }
      await page.waitForTimeout(22)
    }
    if (mobile) await touch('End', [])
    else await page.mouse.up()
    await page.waitForTimeout(245)
    console.log({
      mobile,
      index: i,
      frames,
      elapsed: await now(),
      count: await page.locator('#complete').textContent(),
    })
    if (!i) await snap('done')
    assert.equal(await page.locator('#complete').textContent(), String(i + 1))
    assert.equal(await page.locator('#score').textContent(), String(100 * (i + 1)))
  }
  if (!mobile) {
    assert.equal(await page.isVisible('#shade'), false)
    await page.waitForSelector('[data-do=next]')
    await snap('result')
    assert.equal(await page.innerText('.scoreSummary strong'), '300')
    await click('[data-do=next]')
    await page.waitForSelector('#hud')
    assert.equal(await page.locator('#stage').textContent(), '02')
    assert.equal(await page.innerText('#score'), '0')
    await click('#pause')
    const clock = await page.locator('#clock').innerText()
    await page.waitForTimeout(1100)
    assert.equal(await page.locator('#clock').innerText(), clock)
    await click('[data-do=resume]')
    await page.keyboard.press('Escape')
    await click('[data-do=home]')
    await page.reload()
    await click('#select')
    assert.equal(await page.locator('.levelRow:enabled').count(), 5)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
