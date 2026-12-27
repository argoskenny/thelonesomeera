// Published-site checks. This harness uses the public DOM. Only the physical
// controller connection and the pre-existing player save are simulated.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const origin = process.argv[2] || 'http://127.0.0.1:4321'
const folder = await mkdtemp(path.join(tmpdir(), 'ximen-controls-'))
const url = origin + '/showcase/ximending-busker/index.html'
const browser = await chromium.launch({ channel: 'chrome' })
console.log(folder)
const errors = []
try {
  const page = await browser.newPage({ locale: 'zh-TW', viewport: { width: 1440, height: 900 } })
  const watch = (p) => {
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 190))
    })
    p.on('response', (res) => {
      if (res.status() >= 400) errors.push([res.status(), res.url()])
    })
  }
  const production = new URL(origin).hostname === 'thelonesomeera.com'
  const analytics = async (p, choice) => {
    const tags = []
    await p.route('https://www.googletagmanager.com/gtag/js**', route => {
      tags.push(route.request().url())
      return route.fulfill({ contentType: 'application/javascript', body: '' })
    })
    await p.goto(url)
    await p.waitForSelector('#loading', { state: 'hidden' })
    await p.waitForSelector('tle-privacy button')
    assert.equal(tags.length, 0)
    await p.click('tle-privacy button[value="' + choice + '"]')
    if (choice === 'yes') {
      await p.click('#setup')
      await p.waitForLoadState('networkidle')
      assert.equal(tags.length, 1)
      const events = await p.evaluate(() => window.dataLayer.filter(e => e[0] === 'event').map(e => [e[1], e[2].content_slug]))
      assert.deepEqual(events, ['page_view', 'demo_view', 'demo_interaction'].map(name => [name, 'ximending-busker']))
    } else {
      await p.reload()
      await p.waitForLoadState('networkidle')
      assert.equal(tags.length, 0)
      assert.equal(await p.evaluate(() => window.dataLayer.length), 0)
    }
    console.log('GA consent', choice, 'OK')
  }
  watch(page)
  if (production) await analytics(page, 'no')
  const snap = (p, name) => p.screenshot({ path: path.join(folder, name + '.jpg'), quality: 91 })
  for (const route of ['/', '/demo', '/blog', '/about']) {
    const res = await page.goto(origin + route)
    assert.equal(res.status(), 200)
    await page.waitForSelector('main')
    if (route === '/demo') await page.locator('a[href*="ximending-busker"]').first().waitFor()
    console.log(route, 'OK')
  }
  assert.ok((await (await page.request.get(origin + '/sitemap.xml')).text()).includes('ximending-busker'))
  const site = async (p, address, lang) => {
    await p.goto(address)
    await p.waitForSelector('#loading', { state: 'hidden' })
    assert.equal(await p.locator('html').getAttribute('lang'), lang)
    const canonical = await p.locator('link[rel=canonical]').getAttribute('href')
    assert.equal(canonical, 'https://thelonesomeera.com' + new URL(address).pathname)
    assert.equal(await p.locator('meta[property="og:url"]').getAttribute('content'), canonical)
    assert.equal(await p.locator('meta[name="robots"]').getAttribute('content'), 'index,follow,max-image-preview:large')
    const work = JSON.parse(await p.locator('#demo-work').textContent())
    assert.equal(work['@type'], 'VideoGame')
    assert.equal(work.url, canonical)
    assert.equal(work.description, await p.locator('meta[name="description"]').getAttribute('content'))
    assert.equal(await p.locator('script[src="/site-metrics.js"]').count(), 1)
    for (const tag of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      assert.equal(
        await p.locator(tag).getAttribute('content'),
        'https://thelonesomeera.com/images/demo-og/ximending-busker.jpg',
      )
    }
  }
  await site(page, url, 'zh-Hant')
  await page.click('#language')
  assert.match(await page.innerText('#start'), /Start show/)
  await site(page, url, 'en')
  await snap(page, 'en')
  await page.click('#language')
  await site(page, url, 'zh-Hant')
  await site(page, url.replace('.html', '.en.html'), 'en')
  await site(page, url + '?lang=zh', 'zh-Hant')
  await page.click('#setup')
  assert.equal(await page.inputValue('#opt-input'), '0')
  assert.equal(await page.locator('#opt-act option:disabled').count(), 3)
  await page.click('#back')
  // Simulate a veteran's save, retaining normal user interaction thereafter.
  await page.evaluate(() => localStorage.setItem('ximen-busker-1', JSON.stringify({ fame: 400 })))
  await page.reload()
  await page.waitForSelector('#loading', { state: 'hidden' })
  for (const [act, quality] of [
    [4, 0],
    [5, 1],
    [6, 2],
  ]) {
    await page.click('#setup')
    await page.selectOption('#opt-act', String(act))
    if (act === 4) await page.selectOption('#opt-input', '1')
    else assert.equal(await page.inputValue('#opt-input'), '1')
    await page.selectOption('#opt-quality', String(quality))
    await page.selectOption('#opt-outfit', String(quality + 1))
    await page.selectOption('#opt-level', String(quality))
    await page.click('#ok')
    await page.click('#start')
    await page.waitForFunction(() => document.querySelector('#left.now'))
    await page.keyboard.press('a')
    await page.waitForFunction(() => document.querySelector('#points').textContent !== '0')
    await snap(page, 'stage' + act)
    if (act === 5) {
      await page.keyboard.down('ArrowRight')
      await page.waitForTimeout(840)
      await page.keyboard.up('ArrowRight')
      await snap(page, 'cycle')
    }
    await page.keyboard.press('Escape')
    await page.waitForSelector('#panel[open]')
    await page.click('#back')
  }
  console.log('Bilingual links, preference and late unlocks OK')
  await page.evaluate(() => {
    window.pad = {
      connected: true,
      id: 'Xbox Wireless Controller',
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
      axes: [0, 0],
      vibrationActuator: {
        playEffect() {
          window.rumbles = (window.rumbles || 0) + 1
        },
      },
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  const push = async (i) => {
    await page.evaluate((i) => {
      pad.buttons[i].pressed = true
    }, i)
    await page.waitForTimeout(75)
    await page.evaluate((i) => {
      pad.buttons[i].pressed = false
    }, i)
  }
  await page.waitForFunction(() => document.querySelector('#start kbd').textContent === 'A')
  await push(9)
  await page.waitForSelector('#hud')
  await page.waitForFunction(() => document.querySelector('#left.now:not([hidden])'), null, { timeout: 7000 })
  await push(4)
  await page.waitForFunction(() => window.rumbles > 0)
  await page.evaluate(() => (window.pad.id = 'DualSense Wireless Controller (Vendor: 054c)'))
  await page.waitForFunction(() => document.querySelector('#right.now:not([hidden])'), null, { timeout: 7000 })
  await push(5)
  assert.equal(await page.innerText('[data-key="right"] kbd'), 'R1')
  assert.equal(await page.innerText('[data-key="left"] kbd'), 'L1')
  await push(9)
  await page.waitForSelector('#panel[open]')
  await page.close()
  console.log('Simulated Xbox and PS mappings, vibration request OK')
  const phone = await browser.newPage({
    locale: 'de-DE',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  watch(phone)
  if (production) await analytics(phone, 'yes')
  await site(phone, url, 'en')
  await phone.tap('#language')
  assert.equal(await phone.locator('html').getAttribute('lang'), 'zh-Hant')
  await snap(phone, 'mobile')
  await phone.tap('#language')
  await phone.tap('#start')
  assert.equal(await phone.locator('#keys button').count(), 2)
  await phone.waitForFunction(() => document.querySelector('#left.now:not([hidden])'), null, { timeout: 7000 })
  await phone.tap('[data-key="left"]')
  await phone.waitForFunction(() => document.querySelector('#points').textContent !== '0')
  await phone.waitForFunction(() => document.querySelector('#right.now:not([hidden])'), null, { timeout: 7000 })
  await phone.touchscreen.tap(310, 400)
  await phone.waitForFunction(() => document.querySelector('#combo').textContent.includes('2'))
  await phone.waitForFunction(() => document.querySelector('#left.now:not([hidden])'), null, { timeout: 7000 })
  await phone.touchscreen.tap(310, 400)
  await phone.waitForFunction(() => document.querySelector('#left.danger:not([hidden])'), null, { timeout: 7000 })
  await phone.touchscreen.tap(80, 400)
  await phone.waitForFunction(() => document.querySelector('#judge').textContent.includes('Saved!'))
  await snap(phone, 'touch')
  for (const [side, pace] of [
    ['right', ''],
    ['left', ''],
    ['right', ''],
    ['left', 'Slow'],
    ['right', 'Quick'],
  ]) {
    // Read the label and the green state on the same animation frame.
    // A separate locator lookup can miss a short window between renders.
    const target = await phone.waitForFunction(
      (side) => {
        const label = document.querySelector('#' + side + '.now:not([hidden]) span')
        return label ? { pace: label.dataset.pace } : null
      },
      side,
      { timeout: 3000 },
    )
    assert.equal((await target.jsonValue()).pace, pace)
    await phone.touchscreen.tap(side === 'left' ? 80 : 310, 400)
  }
  await phone.waitForFunction(() => document.querySelector('#combo').textContent === '×8', null, { timeout: 2000 })
  console.log('Touch correction, Slow and Quick cues, eight-catch combo OK')
  await phone.tap('#pause')
  await phone.tap('#back')
  await phone.tap('#setup')
  await phone.selectOption('#opt-input', '1')
  await phone.tap('#ok')
  await phone.tap('#start')
  await phone.waitForFunction(() => document.querySelector('#left.now:not([hidden])'), null, { timeout: 7000 })
  await phone.tap('[data-key="save"]')
  await phone.waitForSelector('[data-key="save"].waiting')
  await phone.tap('#pause')
  await phone.tap('#back')
  await phone.setViewportSize({ width: 844, height: 390 })
  await snap(phone, 'landscape')
  await phone.tap('#learn')
  await phone.waitForSelector('#lesson b')
  await snap(phone, 'lesson')
  assert.deepEqual(errors, [])
  console.log('Touch catch, rescue, pause and tutorial OK. No page, console or resource errors.')
} finally {
  await browser.close()
}
