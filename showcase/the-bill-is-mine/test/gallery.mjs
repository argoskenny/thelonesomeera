import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.env.SHOTS || '../../output/the-bill-is-mine/polish'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, locale: 'zh-TW' })
const metrics = [],
  errors = []
const base = 'http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html'
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const go = async (query) => {
  await page.goto(base + query)
  await page.waitForSelector('body[data-scene=menu]', { state: 'attached', timeout: 30000 })
  await page.evaluate(() => document.fonts.ready)
}
const click = (id) =>
  page
    .locator('[data-act="' + id + '"]')
    .first()
    .click({ timeout: 5000 })
const shot = (label) => page.screenshot({ path: dir + '/' + label + '.jpg', quality: 94 })
const wait = (ms) => page.waitForTimeout(ms)
async function profile(scene) {
  const values = await page.evaluate(async () => {
    const deltas = []
    let last = performance.now()
    const start = last
    const widths = new Set()
    while (performance.now() - start < 5100) {
      const t = await new Promise((r) => requestAnimationFrame(r))
      if (t > last) deltas.push(t - last)
      last = t
      widths.add(document.querySelector('canvas').width)
    }
    deltas.sort((a, b) => a - b)
    const { calls, triangles } = window.observeClash()
    return {
      fps: +((1000 * deltas.length) / (last - start)).toFixed(1),
      p95: +deltas[Math.floor(0.95 * deltas.length)].toFixed(1),
      widths: [...widths],
      calls,
      triangles,
    }
  })
  console.log(scene, values)
  metrics.push({ scene, ...values })
}
try {
  await go('')
  await wait(900)
  await shot('title')
  const art = await page.addStyleTag({
    content: '#shortcuts, #menu, #title header {display:none!important} #mast{margin-bottom:0}',
  })
  await shot('poster')
  await art.evaluate((el) => el.remove())
  console.log(
    'local zh-TW voices',
    await page.evaluate(() =>
      speechSynthesis
        .getVoices()
        .filter((v) => v.localService && /zh[-_]TW/i.test(v.lang))
        .map((v) => v.name),
    ),
  )
  await profile('menu')
  await click('start')
  await page.keyboard.down('w')
  await page.keyboard.down('j')
  await profile('clash')
  await shot('clash')
  await page.keyboard.press('q')
  await wait(215)
  await shot('spin')
  await page.keyboard.up('j')
  await page.keyboard.up('w')
  assert.deepEqual(errors, [])
} finally {
  await writeFile(dir + '/metrics.json', JSON.stringify({ metrics, errors }, null, 2))
  await browser.close()
}
