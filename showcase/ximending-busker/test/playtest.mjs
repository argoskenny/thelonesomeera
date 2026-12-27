// Browser acceptance run. Read only visible rings and text, send key events.
// npm run playtest -- <url> --full includes the three real-time minutes.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
const url = process.argv.slice(2).find((arg) => arg.startsWith('http')) || 'http://127.0.0.1:4296/'
const full = process.argv.includes('--full')
const manual = process.argv.includes('--manual')
const folder = await mkdtemp(path.join(tmpdir(), 'ximen-playtest-'))
console.log(folder)
const browser = await chromium.launch({ channel: 'chrome' })
const reports = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, locale: 'zh-TW' })
  page.on('pageerror', (e) => reports.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') reports.push(msg.text().slice(0, 300))
  })
  page.on('response', (res) => {
    if (res.status() >= 400) reports.push(res.url())
  })
  const snap = (name) => page.screenshot({ path: path.join(folder, name + '.jpg'), quality: 90 })
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'hidden' })
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-Hant')
  await snap('menu')
  await page.click('#setup')
  assert.equal(await page.inputValue('#opt-input'), '0')
  if (manual) await page.selectOption('#opt-input', '1')
  await snap('setup')
  await page.click('#ok')
  await page.click('#learn')
  assert.equal(await page.locator('#keys button').count(), manual ? 6 : 2)
  await page.evaluate((manual) => {
    const $ = (s) => document.querySelector(s)
    const press = (code) => {
      for (const type of ['keydown', 'keyup'])
        window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }))
    }
    window.review = {
      results: [],
      rhythms: new Set(),
      times: [],
      crowds: [],
      lesson: [],
      acts: [],
      rescued: false,
      missed: false,
      request: 0,
      keys: new Set(),
    }
    let previous,
      clicked = false,
      start = performance.now(),
      last,
      lastJudge = '',
      maxCount = 0
    function play(now) {
      const s = window.review
      const elapsed = (now - start) / 1000
      const learn = document.body.dataset.mode === 'learn'
      const lesson = $('#lesson b')?.textContent[0]
      if (!learn && last) s.times.push(now - last)
      if (!learn) last = now
      if (learn && lesson && !s.lesson.includes(lesson)) s.lesson.push(lesson)
      const target = Array.from(document.querySelectorAll('.ring')).find(
        (el) => !el.hidden && el.style.opacity === '1',
      )
      if (target !== previous) clicked = false
      previous = target
      const judge = $('#judge').textContent
      if (judge && judge !== lastJudge) {
        s.results.push(judge)
        if (judge.includes('撈回來')) s.rescued = true
        if (judge.includes('Miss')) s.missed = true
      }
      lastJudge = judge
      if (!learn) {
        const pace = target?.querySelector('span')?.dataset.pace
        if (pace) s.rhythms.add(pace)
        const act = $('#act').textContent
        const audience = +$('#crowd').textContent
        if (act && !s.acts.includes(act)) s.acts.push(act)
        if (audience !== s.crowds.at(-1)) s.crowds.push(audience)
        maxCount = Math.max(maxCount, audience)
      } else start = now
      if (
        target &&
        !clicked &&
        target.classList.contains('now') &&
        parseFloat(target.firstElementChild.style.transform.slice(6)) <= 1.04
      ) {
        clicked = true
        const key = target.id === 'left' ? 'KeyA' : 'KeyD'
        const wrong = key === 'KeyA' ? 'KeyD' : 'KeyA'
        const low = target.textContent.includes('↓')
        if (!manual) {
          s.keys.add(key)
          if (!learn && elapsed > 10 && elapsed < 22) {
            if (!s.missed) press(wrong)
          } else if (!learn && elapsed >= 24 && !s.rescued) {
            press(wrong)
            setTimeout(() => press(key), 95)
          } else if (
            learn ||
            !(
              (elapsed > 70 && elapsed < 73) ||
              (elapsed > 126 && elapsed < 130) ||
              (elapsed > 142 && elapsed < 146)
            )
          )
            press(key)
        } else if (learn) {
          if (lesson === '2') press('KeyW')
          if (lesson === '3') press('KeyS')
          if (lesson === '4') {
            press(wrong)
            press('Space')
          } else {
            if (lesson === '5') press('ShiftLeft')
            press(key)
          }
        } else if (elapsed > 10 && elapsed < 22) {
          if (!s.missed) press(wrong)
        } else if (elapsed >= 24 && !s.rescued) {
          press(wrong)
          press('Space')
        } else {
          if (low) press('KeyS')
          if (elapsed > 30 && elapsed < 33) press('KeyW')
          if (elapsed > 41 && elapsed < 45) press('ShiftLeft')
          if (
            !(
              (elapsed > 70 && elapsed < 73) ||
              (elapsed > 126 && elapsed < 130) ||
              (elapsed > 142 && elapsed < 146)
            )
          )
            press(key)
        }
      }
      s.request = requestAnimationFrame(play)
    }
    window.review.request = requestAnimationFrame(play)
  }, manual)
  await page.waitForFunction(() => document.querySelector('#left.now:not([hidden])'), null, { timeout: 7000 })
  await snap('learn')
  await page.waitForFunction(() => document.querySelector('dialog').open, null, { timeout: 32000 })
  assert.deepEqual(await page.evaluate(() => review.lesson), manual ? ['1', '2', '3', '4', '5'] : ['1', '2'])
  await snap('trained')
  await page.evaluate(() => Object.assign(review, { rescued: false, missed: false, results: [] }))
  await page.click('#ok')
  await page.waitForFunction(() => document.querySelector('#left.now:not([hidden])'), null, { timeout: 7000 })
  await snap('first')
  await page.waitForTimeout(5400)
  await snap('combo')
  await page.waitForTimeout(4700)
  await snap('drop')
  await page.waitForFunction(() => window.review.rescued, null, { timeout: 22000 })
  await snap('rescue')
  const data = await page.evaluate(() => ({ results: review.results, crowds: review.crowds }))
  console.log(data)
  assert.ok(data.results.some((v) => v.includes('接錯手')))
  assert.ok(data.crowds.some((n, i, a) => n < a[i - 1]))
  assert.ok(data.crowds.some((n) => n > 3))
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#panel').isVisible())
  await page.click('#ok')
  if (full) {
    for (const [name, time] of [
      ['high', '02:29'],
      ['spin', '02:17'],
      ['fire', '01:53'],
      ['burn', '01:49'],
      ['taiwan', '00:56'],
      ['spill', '00:53'],
      ['final', '00:12'],
    ]) {
      await page.waitForFunction((time) => document.querySelector('time').textContent === time, time, {
        timeout: 72000,
      })
      await snap(name)
      console.log(name, await page.locator('#points').textContent(), await page.locator('#crowd').textContent())
    }
    await page.waitForSelector('#panel[open]', { timeout: 23000 })
    await snap('result')
    const summary = await page.evaluate(() => {
      cancelAnimationFrame(review.request)
      const frames = review.times.filter((t) => t > 0).sort((a, b) => a - b)
      return {
        acts: review.acts,
        frames: frames.length,
        avgFPS: (1000 * frames.length) / frames.reduce((a, b) => a + b),
        p95: frames[Math.floor(frames.length * 0.95)],
        results: document.querySelector('#content').innerText,
        keys: [...review.keys],
        rhythms: [...review.rhythms],
        low: review.results.some((x) => x.includes('低接')),
        high: review.results.some((x) => x.includes('高拋')),
        spin: review.results.some((x) => x.includes('花式')),
      }
    })
    console.log(summary)
    assert.deepEqual(summary.acts, ['三球交叉', '火把危機', '台味大亂鬥'])
    assert.ok(summary.results.includes('NT$'))
    if (!manual) {
      assert.deepEqual(summary.keys, ['KeyA', 'KeyD'])
      assert.deepEqual(summary.rhythms.sort(), ['快拍', '慢拍'])
      assert.ok(summary.low && summary.high && summary.spin)
    }
    await page.click('#ok')
    await page.waitForFunction(() => document.querySelector('#points').textContent === '0')
    await page.waitForSelector('#hud')
    assert.equal(await page.locator('#act').textContent(), '三球交叉')
  }
  console.log('Console / HTTP errors', reports)
  assert.deepEqual(reports, [])
} finally {
  await browser.close()
}
