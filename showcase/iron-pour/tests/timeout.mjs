import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1220, height: 733 } })
  const errors = []
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.click('#start')
  await page.click('[data-do="begin"]')
  await page.waitForSelector('#hud')
  await page.mouse.move(490, 490)
  await page.mouse.down()
  await page.waitForTimeout(1600)
  await page.screenshot({ path: 'output/playwright/off-target.jpg', quality: 94 })
  await page.mouse.up()
  assert.equal(await page.locator('#complete').textContent(), '0')
  await page.waitForSelector('[data-do=restart]', { timeout: 50000 })
  assert.equal(await page.innerText('#modalTitle'), '本關成績')
  assert.deepEqual(await page.locator('.stats b, .stats strong').allInnerTexts(), ['0', '0', '0'])
  assert.ok(await page.isVisible('[data-do=next]'))
  assert.equal(await page.locator('#clock').textContent(), '00:00')
  await page.screenshot({ path: 'output/playwright/timeout.jpg' })
  await page.click('[data-do=restart]')
  await page.waitForSelector('#hud')
  assert.equal(await page.locator('#complete').textContent(), '0')
  assert.ok(['00:30', '00:29'].includes(await page.locator('#clock').textContent()))
  assert.deepEqual(errors, [])
  console.log('Miss, real 30s timeout, retry and clock reset verified')
} finally {
  await browser.close()
}
