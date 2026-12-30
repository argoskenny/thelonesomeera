// At the opening bell, the relatives and their tables line both sides of
// the aisle. Observe real inputs, mesh rotations, landing, pause and rematch.
import { chromium } from 'playwright'
import { launch, shots } from './view.mjs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir(shots, { recursive: true })
const browser = await chromium.launch(launch)
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'zh-TW' })
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  const snap = async (label) => page.screenshot({ path: shots + '/' + label + '.jpg', quality: 94 })
  const read = () => page.evaluate(() => window.observeClash())
  const wait = (condition) => page.waitForFunction(condition, null, { timeout: 4500 })
  await page.goto('http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=zh')
  await page.waitForSelector('#start:visible')
  await page.evaluate(() => document.fonts.ready)
  for (const action of ['spin', 'dash', 'counter', 'mobile']) {
    if (action === 'mobile') await page.setViewportSize({ width: 390, height: 760 })
    await page.click('#start')
    const opening = await read()
    assert.equal(opening.stats.tables, 0)
    assert.ok(opening.tables.every((t) => !t.down && t.tilt < 0.01))
    if (action === 'counter') {
      await page.keyboard.down('w')
      await page.keyboard.press('Space')
      await wait(() => window.observeClash().players[0].z < -5.6)
    }
    if (action === 'dash') {
      await page.keyboard.down('a')
      await page.keyboard.press('Space')
    } else await page.keyboard.press('q')
    await wait(() => window.observeClash().players.some((p) => p.airborne))
    await page.keyboard.up('a')
    await page.keyboard.up('w')
    await snap(action + '-hit')
    await wait(() => window.observeClash().players.some((p) => p.height > 0.84))
    await snap(action + '-fly')
    if (action !== 'counter')
      await wait(() => window.observeClash().tables.some((t) => t.down && t.tilt > 1.04 && t.chairs >= 2))
    await snap(action + '-crash')
    const s = await read()
    console.log(
      action,
      s.time.toFixed(3),
      s.stats,
      s.tables.filter((t) => t.down),
    )
    if (action === 'spin' || action === 'mobile') assert.equal(s.stats.tables, 2)
    if (action === 'dash') assert.ok(s.stats.tables >= 1 && s.stats.bumps >= 1)
    await page.keyboard.press('Escape')
    const paused = await read()
    await page.waitForTimeout(160)
    assert.deepEqual((await read()).tables, paused.tables)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(320)
    await snap(action + '-landing')
    await page.waitForTimeout(1250)
    await snap(action + '-after')
    const settled = await read()
    if (action === 'spin' || action === 'mobile') {
      assert.ok(
        settled.tables.slice(2).every((t) => t.tilt > 1.53),
        JSON.stringify(settled.tables),
      )
      assert.match(await page.locator('#subtitle').innerText(), /另外算/)
    }
    await page.keyboard.press('Escape')
    await page.click('[data-act=menu]')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
