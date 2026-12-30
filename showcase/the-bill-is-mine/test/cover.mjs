import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const base = process.env.URL || 'http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=zh'
const dir = process.env.SHOTS || '../../output/the-bill-is-mine/polish'
await mkdir(dir, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, locale: 'zh-TW' })
  page.on('pageerror', (e) => console.error(e))
  await page.goto(base)
  await page.waitForSelector('#start:visible')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(480)
  await page.screenshot({ path: dir + '/cover.jpg', quality: 97 })
  await page.setViewportSize({ width: 390, height: 783 })
  await page.waitForTimeout(360)
  await page.screenshot({ path: dir + '/phone.jpg', quality: 95 })
} finally {
  await browser.close()
}
