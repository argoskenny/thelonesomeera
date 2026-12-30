// Exercise the production bundle via public DOM and input events only.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { launch, playArena, shots as dir } from './view.mjs'

const host = process.env.ORIGIN || 'http://127.0.0.1:4399'
const route = '/showcase/the-bill-is-mine/index.html'
const englishRoute = route.replace('.html', '.en.html')
const canonicalHost = 'https://thelonesomeera.com'
const errors = []

await mkdir(dir, { recursive: true })
const browser = await chromium.launch(launch)

function action(page, id) {
  return page.locator(`[data-act="${id}"]:visible`).first()
}

async function scene(page, id) {
  await page.locator(`body[data-scene="${id}"]`).waitFor({ state: 'attached', timeout: 20000 })
}

async function snapshot(page, label) {
  await page.screenshot({ path: `${dir}/${label}.jpg`, quality: 92 })
}

async function openMenu(page, path, lang) {
  const response = await page.goto(host + path)
  assert.equal(response.status(), 200)
  await scene(page, 'menu')
  await action(page, 'start').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), lang)
  const meta = (key) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).getAttribute('content')
  const destination = canonicalHost + new URL(page.url()).pathname
  assert.equal(await meta('robots'), 'index,follow,max-image-preview:large')
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), destination)
  assert.equal(await meta('og:url'), destination)
  assert.equal(await page.locator('link[hreflang="zh-Hant"]').getAttribute('href'), canonicalHost + route)
  assert.equal(await page.locator('link[hreflang=en]').getAttribute('href'), canonicalHost + englishRoute)
  for (const tag of ['title', 'description', 'image']) {
    const value = await meta('og:' + tag)
    assert.ok(value?.trim(), tag)
    assert.equal(await meta('twitter:' + tag), value)
  }
  assert.equal(await meta('twitter:card'), 'summary_large_image')
  assert.equal(await meta('og:image'), canonicalHost + '/images/demo-og/the-bill-is-mine.jpg')
  assert.deepEqual(
    await page.evaluate(() => Object.keys(window).filter((k) => /^observe(Dinner|Bill|Clash|Arena)/.test(k))),
    [],
    'Developer observers must be absent in the published bundle',
  )
}

async function verifyCatalog(page) {
  const response = await page.goto(host + '/demo')
  assert.equal(response.status(), 200)
  const entry = page.locator('a[href*="/showcase/the-bill-is-mine/"]').first()
  await entry.waitFor({ state: 'visible' })
  assert.match(await entry.innerText(), /這攤我請|The Bill Is Mine/i)
  const sitemap = await page.request.get(host + '/sitemap.xml')
  const xml = await sitemap.text()
  for (const path of [route, englishRoute]) assert.ok(xml.includes(canonicalHost + path))
}

async function checkDevice(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 760 } : { width: 1440, height: 900 },
    locale: mobile ? 'en-US' : 'zh-TW',
    isMobile: mobile,
    hasTouch: mobile,
    acceptDownloads: true,
  })
  const device = mobile ? 'mobile' : 'desktop'
  const click = (id) => action(page, id).click({ timeout: 6500 })
  const initial = mobile ? 'en' : 'zh-Hant'
  const other = mobile ? 'zh-Hant' : 'en'
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  try {
    await openMenu(page, route, initial)
    await snapshot(page, device + '-menu')
    if (mobile) {
      await page.setViewportSize({ width: 844, height: 390 })
      await action(page, 'start').waitFor()
      await snapshot(page, 'mobile-landscape')
      await page.setViewportSize({ width: 390, height: 760 })
    } else {
      const dimensions = await page.evaluate(async () => {
        const image = new Image()
        image.src = '/images/demo-og/the-bill-is-mine.jpg'
        await image.decode()
        return [image.naturalWidth, image.naturalHeight]
      })
      assert.deepEqual(dimensions, [1200, 630])
    }
    if (mobile) await action(page, 'lang').tap()
    else await click('lang')
    assert.equal(await page.locator('html').getAttribute('lang'), other)
    await openMenu(page, route, other)
    if (mobile) await action(page, 'lang').tap()
    else await click('lang')
    assert.equal(await page.locator('html').getAttribute('lang'), initial)
    await page.evaluate(() => document.fonts.ready)
    await scene(page, 'menu')
    await click('settings')
    await click('close')
    await scene(page, 'menu')
    await click('start')
    await scene(page, 'checkout')
    assert.deepEqual(
      await page.locator('#roster strong').allTextContents(),
      initial === 'zh-Hant'
        ? ['我', '大舅', '二姨', '姑丈', '爸爸', '阿嬤']
        : ['Me', 'Uncle', 'Auntie', 'Uncle Lin', 'Dad', 'Grandma'],
    )
    assert.equal(await page.locator('#roster li:visible').count(), 6)
    await click('pause')
    await scene(page, 'pause')
    await snapshot(page, device + '-pause')
    await click('menu')
    await scene(page, 'menu')

    await click('start')
    const kind = mobile ? 'touch' : 'keyboard'
    await playArena(page, kind, (label) => snapshot(page, kind + '-' + label), true)
    const download = page.waitForEvent('download', { timeout: 10000 })
    await click('share')
    const path = `${dir}/${device}-share.png`
    await (await download).saveAs(path)
    assert.deepEqual([...(await readFile(path)).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
    const receipt = await page.locator('.receipt').innerText()
    await click('replay')
    await page.waitForSelector('#finish.spoken:visible', { timeout: 6500 })
    await page.waitForTimeout(320)
    await snapshot(page, device + '-finale')
    if (mobile) await action(page, 'skip').tap()
    else await page.keyboard.press('Enter')
    await scene(page, 'result')
    assert.equal(await page.locator('.receipt').innerText(), receipt)
    if (mobile) {
      await page.setViewportSize({ width: 844, height: 390 })
      await page.waitForTimeout(180)
      await snapshot(page, 'mobile-rotated-result')
      await page.setViewportSize({ width: 390, height: 760 })
    }
    await click('restart')
    await scene(page, 'checkout')
    if (!mobile) await playArena(page, 'mouse', (label) => snapshot(page, 'mouse-' + label))

    await openMenu(page, englishRoute, 'en')
    await openMenu(page, route + '?lang=zh', 'zh-Hant')
    await openMenu(page, route + '?lang=en', 'en')
    if (!mobile) await verifyCatalog(page)
    console.log('published check', device, errors)
  } catch (error) {
    await snapshot(page, device + '-failure').catch(() => {})
    console.error('published failure', device, page.url(), errors)
    throw error
  } finally {
    await page.close()
  }
}

try {
  if (!process.env.MOBILE_ONLY) await checkDevice(false)
  await checkDevice(true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
