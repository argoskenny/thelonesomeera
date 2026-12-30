import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.env.SHOTS || '../../output/the-bill-is-mine/polish'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  for (const [width, height, reduced] of [
    [1440, 900, false],
    [1024, 768, false],
    [844, 390, false],
    [390, 780, false],
    [320, 568, true],
  ]) {
    const mobile = width <= 844
    const lang = width === 1440 || width === 390 ? 'zh' : 'en'
    const page = await browser.newPage({
      viewport: { width, height },
      locale: 'en-US',
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    const label = 'hud-' + width
    const shot = (name) => page.screenshot({ path: dir + '/' + label + '-' + name + '.jpg', quality: 92 })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=' + lang + '&pace=3')
    await page.waitForSelector('#start:visible')
    await page.evaluate(() => document.fonts.ready)
    await page.click('#sound')
    await page.click('#start')
    assert.equal(await page.evaluate(() => document.body.classList.contains('reduced')), reduced)
    await page.keyboard.press('Space')
    await page.waitForSelector('#guard.cool')
    await page.keyboard.press('q')
    await page.waitForSelector('#spin.cool')
    await page.waitForFunction(() => document.querySelector('#spin .seconds')?.textContent?.length)
    const info = await page.evaluate(() => {
      const box = (id) => document.querySelector('#' + id).getBoundingClientRect()
      const onScreen = (id) => {
        const { left, top, right, bottom } = box(id)
        return left >= 0 && top >= 0 && right <= innerWidth + 1 && bottom <= innerHeight + 1
      }
      const rows = [...document.querySelectorAll('#roster li')]
      return {
        inFrame: ['score', 'timer', 'pause', 'guard', 'attack', 'spin'].every(onScreen),
        timer: document.querySelector('#spin .seconds').textContent,
        overlap: Math.min(box('timer').left, box('pause').left) < box('score').right,
        rowHeight: Math.ceil(rows[1].getBoundingClientRect().height),
        readable:
          rows.length === 6 &&
          rows.every((row, i) => {
            const title = row.querySelector('strong')
            return (
              row.dataset.role === window.observeClash().players[i].id &&
              row.querySelector('img').naturalWidth > 0 &&
              title.scrollWidth <= title.clientWidth + 1 &&
              row.querySelector('.status').scrollWidth <= row.querySelector('.status').clientWidth + 1 &&
              !!row.querySelector('.status').textContent
            )
          }),
        motion: getComputedStyle(document.querySelector('#call')).animationName,
      }
    })
    await shot('cool')
    assert.ok(info.rowHeight <= 30, 'Keep the family rows compact at these viewport sizes')
    assert.match(info.timer, /^[0-5]\.[0-9]$/)
    assert.ok(info.inFrame && !info.overlap && info.readable, JSON.stringify({ width, info }))
    if (reduced) assert.equal(info.motion, 'none')
    await page.waitForSelector('#spin:not(.cool)')
    assert.equal(await page.locator('#spin .seconds').innerText(), '')
    await page.keyboard.down('w')
    await page.keyboard.down('j')
    await page.waitForFunction(() => window.observeClash().active && window.observeClash().time > 9)
    const live = await page.evaluate(() => {
      const game = window.observeClash()
      const rows = [...document.querySelectorAll('#roster li')]
      const topPay = Math.max(...game.players.map((p) => p.pay))
      const crown = document.querySelector('.crown:not([hidden])')?.closest('li')
      return {
        active: rows.filter((row) => row.dataset.state === 'paying').map((row) => row.dataset.role),
        payer: game.active,
        matching: rows.every(
          (row, i) => row.querySelector('b').textContent === Math.floor(game.players[i].pay * 100) + '%',
        ),
        leader:
          topPay < 0.01 ? !crown : game.players.find((p) => p.id === crown?.dataset.role)?.pay === topPay,
      }
    })
    assert.deepEqual(live.active, live.payer ? [live.payer] : [])
    assert.ok(live.matching && live.leader)
    await shot('roster')
    if (mobile) {
      await page.waitForSelector('body[data-scene=result]', { timeout: 20000 })
      await page.keyboard.up('w')
      await page.keyboard.up('j')
      await shot('receipt')
      console.log(
        label,
        info,
        await page.evaluate(() => ({
          overflow:
            document.getElementById('panel').scrollHeight - document.getElementById('panel').clientHeight,
        })),
      )
      await page.locator('[data-act=restart]').first().click()
      await page.waitForFunction(
        () => document.body.dataset.scene === 'checkout' && document.body.dataset.spins === '0',
      )
      assert.deepEqual(await page.locator('#roster b').allTextContents(), Array(6).fill('0%'))
    } else console.log(label, info)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
