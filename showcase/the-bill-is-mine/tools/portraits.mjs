import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const base = 'http://127.0.0.1:4398/showcase/the-bill-is-mine/'
  await page.route(base + 'headshots', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>HUD</title>' }),
  )
  await page.goto(base + 'headshots')
  const photos = await page.evaluate(async () => (await import('./tools/portraits.js')).makePortraits())
  await mkdir('public/portraits', { recursive: true })
  for (const [name, data] of Object.entries(photos)) {
    await writeFile('public/portraits/' + name + '.webp', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
