import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { opponents } from '../src/roster.js'
const url = process.env.RED_URL || 'http://127.0.0.1:4289/'
const out = process.env.SHOTS || '/private/tmp/red-roster'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
const errors = []
try {
  for (const [key, width, height, touch, lang] of [
    ['desktop', 1440, 900, false, 'zh'],
    ['mobile', 390, 844, true, 'zh'],
    ['landscape', 844, 390, true, 'en'],
  ]) {
    const page = await browser.newPage({
      locale: lang === 'zh' ? 'zh-TW' : 'en-US',
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-300))
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const select = (selector) => (touch ? page.tap(selector) : page.click(selector))
    const shot = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 96 })
    const check = async (level) => {
      const rival = opponents[level]
      const state = await page.evaluate(() => redQA.state())
      assert.equal(state.opponent, rival.role)
      assert.equal(state.difficulty, level)
      assert.deepEqual(state.voiceProfile, rival.voice)
      assert.equal(await page.locator('body').getAttribute('data-opponent'), rival.role)
      assert.equal(await page.textContent('#rival b'), rival[lang])
      assert.equal(await page.textContent('#p1 .name b'), rival[lang])
      assert.equal(await page.textContent('#rival small'), rival.level[lang === 'en' ? 1 : 0])
    }
    await page.goto(url + '?qa=1&seed=55&lang=' + lang)
    await page.waitForFunction(() => !!window.redQA)
    await page.waitForTimeout(270)
    await check(0)
    const portraits = new Set()
    let last = 0
    for (const level of touch ? [key === 'mobile' ? 3 : 1] : [0, 1, 2, 3]) {
      const rival = opponents[level]
      await select(level % 2 ? '#level' : '#rival')
      await page.locator('.roster img').evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
      assert.equal(await page.locator('.roster button').count(), 4)
      assert.equal(await page.locator('.roster [aria-pressed=true]').getAttribute('data-choice'), String(last))
      await page.waitForTimeout(240)
      if (!last) await shot('roster-' + key)
      const rects = await page.locator('.roster button').evaluateAll((list) =>
        list.map((el) => {
          const rect = el.getBoundingClientRect()
          return [rect.left, rect.top, rect.right, rect.bottom, el.clientWidth - el.scrollWidth]
        }),
      )
      assert.ok(
        rects.every(([x, y, r, b, d]) => x >= 0 && y >= 0 && r <= width + 1 && b <= height + 1 && d >= -1),
        key + ' ' + JSON.stringify(rects),
      )
      if (level === 1 && !touch) {
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('Enter')
      } else await select('[data-choice="' + level + '"]')
      await page.waitForTimeout(270)
      await check(level)
      portraits.add(await page.locator('#face1').getAttribute('src'))
      await shot(touch ? key + '-chosen' : rival.role + '-title')
      await select('#start')
      await page.waitForFunction(() => redQA.state().t > 0.3)
      await check(level)
      assert.ok((await page.textContent('#hint')).toLowerCase().includes(rival[lang].toLowerCase()))
      await shot(touch ? key + '-fight' : rival.role + '-game')
      if (touch) await select('#pause')
      else await page.keyboard.press('Escape')
      await select('[data-exit]')
      await check(level)
      last = level
    }
    if (!touch) assert.equal(portraits.size, 4)
    await page.reload()
    await page.waitForFunction(() => !!window.redQA)
    await check(last)
    console.log(key, 'selected and saved', opponents[last].role, 'HUD portraits', portraits.size)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
