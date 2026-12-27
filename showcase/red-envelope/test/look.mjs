// Exercise the site's published route rather than the Vite development entry point.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const base = process.env.SITE_URL || 'http://127.0.0.1:48771'
const path = '/showcase/red-envelope/index.html'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 256))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  for (const link of ['/', '/demo', '/blog', '/about']) {
    if (link === '/') await page.goto(base)
    else {
      const target = page.locator('a[href="' + link + '"]:visible').first()
      await target.click()
      await page.waitForURL(base + link + '*')
    }
    if (link === '/demo') await page.locator('a[href*="red-envelope"]').first().waitFor({state:'attached'})
    console.log(page.url(), await page.title())
  }
  const xml = await page.request.get(base + '/sitemap.xml')
  assert.equal(xml.status(), 200)
  assert.ok((await xml.text()).includes('red-envelope'))
  for (const href of [path, path.replace('.html', '.en.html')]) {
    const response = await page.goto(base + href + '?qa=1')
    assert.equal(response.status(), 200)
    await page.waitForFunction(() => window.redQA)
    const locale = href.endsWith('.en.html') ? 'en' : 'zh'
    const meta = await page.evaluate(() => ({
      lang: redQA.state().lang,
      canonical: document.querySelector('link[rel="canonical"]').href,
      og: document.querySelector('meta[property="og:url"]').content,
      photo: document.querySelector('meta[property="og:image"]').content,
      twitter: document.querySelector('meta[name="twitter:image"]').content,
      robots: document.querySelector('meta[name="robots"]').content,
      metrics: !!document.querySelector('script[src*="site-metrics"]'),
      title: document.querySelector('#logo').innerText,
    }))
    console.log(meta)
    assert.equal(meta.lang, locale)
    assert.equal(meta.robots, 'index,follow,max-image-preview:large')
    assert.equal(meta.canonical, 'https://thelonesomeera.com' + href)
    assert.equal(meta.og, meta.canonical)
    assert.equal(meta.photo, 'https://thelonesomeera.com/images/demo-og/red-envelope.jpg')
    assert.equal(meta.twitter, meta.photo)
    assert.ok(meta.metrics)
    await page.click('#start')
    await page.waitForTimeout(360)
    await page.keyboard.press('e')
    await page.waitForTimeout(406)
    await page.screenshot({ path: '/private/tmp/red-public-' + locale + '.jpg', quality: 95 })
    const game = await page.evaluate(() => redQA.state())
    assert.equal(game.mode, 'fight')
    assert.equal(game.stats.kid, 1)
    assert.equal(game.sound.length, 5)
    await page.keyboard.press('Escape')
    await page.click('[data-exit]')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
