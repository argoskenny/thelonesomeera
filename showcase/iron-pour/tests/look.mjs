import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const [width, height] = process.argv.slice(2).map(Number)
  const touch = !!width
  const page = await browser.newPage({
    viewport: { width: width || 1440, height: height || 900 },
    isMobile: touch,
    hasTouch: touch,
  })
  const snap = async (name) =>
    page.screenshot({ path: 'output/playwright/' + (width || 'pc') + name + '.jpg', quality: 92 })
  page.on('pageerror', (e) => console.log('error:', e))
  page.on('console', (e) => console.log(e.type(), e.text().slice(0, 1000)))
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await snap('menu')
  await page.locator('#start').click()
  await page.click('[data-do="begin"]')
  await page.locator('#hud').waitFor({ timeout: 12000 })
  await page.waitForTimeout(300)
  await snap('play')
  await page.keyboard.down('Space')
  await page.waitForTimeout(880)
  await snap('pour')
  console.log(await page.locator('#hud').innerText())
  await page.keyboard.up('Space')
  await page.keyboard.press('Escape')
  await snap('pause')
} finally {
  await browser.close()
}
