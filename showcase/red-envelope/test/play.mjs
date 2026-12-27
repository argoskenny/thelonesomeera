// Headless Chrome, real time. Only browser inputs drive the matches.
import { opponents } from '../src/roster.js'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const url = process.env.RED_URL || 'http://127.0.0.1:4289/'
const out = process.env.SHOTS || '/private/tmp/red-envelope'
const task = process.argv[2] || 'rounds'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--disable-background-timer-throttling'],
})
const errors = []
async function open(extra = {}, query = '?qa=1&seed=55', pad = false) {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, locale: 'zh-TW', ...extra })
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 350))
      console.log(errors.at(-1))
    }
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  if (pad)
    await p.addInitScript(() => {
      window.controller = {
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.controller] })
    })
  await p.goto(url + query)
  await p.waitForFunction(() => !!window.redQA)
  await p.waitForTimeout(355)
  return p
}
const snap = (p, key) => p.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
const state = (p) => p.evaluate(() => window.redQA.state())
async function drive(page, expert) {
  const data = await page.evaluate(async (expert) => {
    const held = new Set(),
      times = [],
      seen = [],
      actions = new Set()
    let last = 0,
      next = 0,
      pulled = 0,
      phase = 0,
      raf = 0,
      missing = 0,
      worst = 0
    function key(code, down) {
      if (held.has(code) === !!down) return
      if (down) held.add(code)
      else held.delete(code)
      document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
    }
    function tap(code) {
      key(code, true)
      key(code, false)
    }
    while (true) {
      const now = await new Promise(requestAnimationFrame)
      const s = redQA.state()
      if (s.mode === 'result') break
      if (!seen.includes(s.mode)) seen.push(s.mode)
      if (s.mode !== 'fight') continue
      phase = Math.max(phase, s.phase)
      if (last) times.push(now - last)
      last = now
      const [a, b] = s.p,
        own = s.owner === 0,
        d = Math.hypot(a.x - b.x, a.z - b.z)
      if (a.action === 'idle' || a.action === 'walk') {
        const diff = Math.hypot(...s.packet.map((v, i) => v - s.palms[s.owner][i]))
        if (!s.tug && diff > 0.15) missing++
        worst = Math.max(worst, diff)
      }
      const walk = own ? Number(d > 1.07) : -Number(d < 1.7)
      const x = walk * a.fx,
        z = walk * a.fz
      key('KeyA', x < -0.36)
      key('KeyD', x > 0.36)
      key('KeyW', z < -0.36)
      key('KeyS', z > 0.36)
      const eta = b.contact - b.age
      key('KeyK', expert && !s.tug && b.contact > 0 && !b.used && eta < 0.095 && eta > 0 && d < 1.85)
      if (s.tug) {
        if (expert && s.tug.age > 0.425 + pulled * 0.46) {
          tap('KeyJ')
          pulled++
        }
      } else {
        pulled = 0
        if (s.t >= next && ['walk', 'idle'].includes(a.action)) {
          if (expert && own && a.meter === 100 && d < 2.2) {
            tap('KeyR')
            next = s.t + 0.6
          } else if (own && d < 1.32 && a.stamina > 13) {
            if (expert && !a.cool && s.t < 52) tap('KeyE')
            else tap('KeyJ')
            next = s.t + (expert ? 0.56 : 1.12)
          } else if (!expert && d < 1.38) {
            tap(raf % 3 ? 'KeyJ' : 'KeyQ')
            next = s.t + 0.94
          } else if (expert && !own && s.t < 47 && !a.cool && d < 1.21 && !b.contact) {
            tap('KeyE')
            next = s.t + 0.63
          }
        }
      }
      actions.add(a.action)
      raf++
    }
    for (const code of held) key(code, false)
    const frames = times.length,
      seconds = times.reduce((a, b) => a + b, 0) / 1000
    times.sort((a, b) => a - b)
    const gl = document.querySelector('#game').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const s = redQA.state()
    return {
      expert,
      seconds,
      frames,
      fps: frames / seconds,
      p95: times[Math.floor(frames * 0.95)],
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      seen,
      phase,
      actions: [...actions],
      missing,
      worst,
      stats: s.stats,
      owner: s.owner,
      t: s.t,
      grade: s.grade,
      res: s.size,
      voice: s.sound,
      opponent: s.opponent,
      difficulty: s.difficulty,
      label: document.querySelector('#finish small').textContent,
      result: document.querySelector('#finish h2').textContent,
    }
  }, expert)
  console.log(JSON.stringify(data))
  assert.ok(data.seen.includes('freeze') && data.seen.includes('replay'))
  assert.equal(data.t, 60)
  assert.equal(data.phase, 3)
  assert.equal(data.result, data.owner ? '紅包已成功送出！' : '你居然把紅包帶回家了！')
  return data
}
try {
  if (task === 'rounds' || task === 'lineup') {
    const p = await open()
    await snap(p, 'home')
    await p.locator('#start').click()
    const outcomes = new Set()
    const rounds =
      task === 'lineup'
        ? [
            [0, true],
            [1, false],
            [2, true],
            [3, false],
          ]
        : [
            [0, true],
            [3, false],
          ]
    for (const [level, expert] of rounds) {
      const rival = opponents[level]
      if (level) {
        await p.locator('#leave').click()
        await p.locator('#level').click()
        await p.locator('[data-choice="' + level + '"]').click()
        await p.locator('#start').click()
      }
      const prefix = task === 'lineup' ? rival.role + '-' : expert ? 'counter-' : 'rush-'
      const run = drive(p, expert)
      for (const t of [4, 22, 43, 56, 60.01]) {
        await p.waitForFunction((t) => (t > 60 ? redQA.state().mode === 'replay' : redQA.state().t > t), t, {
          timeout: 32000,
        })
        await snap(p, prefix + t)
      }
      const data = await run
      assert.equal(data.opponent, rival.role)
      assert.equal(data.difficulty, level)
      assert.ok(data.label.startsWith(rival.zh + ' · ' + rival.level[0]))
      outcomes.add(data.owner)
      await snap(p, prefix + 'out')
    }
    console.log('Distinct winners', outcomes.size)
    await p.click('#leave')
    assert.equal((await state(p)).mode, 'title')
  } else if (task === 'layout') {
    const p = await open({ locale: 'en-US', viewport: { width: 1366, height: 768 } })
    assert.equal((await state(p)).lang, 'en')
    await snap(p, 'english')
    await p.click('#lang')
    assert.equal((await state(p)).lang, 'zh')
    await p.goto(url + '?qa=1')
    await p.waitForFunction(() => window.redQA)
    assert.equal((await state(p)).lang, 'zh')
    await p.click('#lang')
    assert.equal((await state(p)).lang, 'en')
    await p.goto(url + '?qa=1&lang=zh')
    await p.waitForFunction(() => window.redQA)
    assert.equal((await state(p)).lang, 'zh')
    await p.click('#guide')
    await snap(p, 'help')
    await p.keyboard.press('Escape')
    await p.click('#level')
    await p.click('[data-choice="3"]')
    await p.click('#level')
    assert.equal(await p.locator('[data-choice="3"]').getAttribute('aria-pressed'), 'true')
    await p.click('[data-choice="0"]')
    await p.click('#quality')
    await p.click('[data-choice="0"]')
    assert.equal((await state(p)).grade, 0)
    await p.click('#audio')
    await p.locator('input[data-volume="music"]').fill('36')
    await p.click('[data-test]')
    await p.click('#close')
    await p.locator('#start').press('Enter')
    await p.mouse.move(720, 448)
    await p.mouse.down()
    await p.waitForTimeout(500)
    await p.mouse.up()
    await p.waitForTimeout(115)
    assert.ok((await state(p)).stats.heavy)
    await p.waitForTimeout(922)
    await p.mouse.down({ button: 'right' })
    await p.waitForTimeout(90)
    assert.equal((await state(p)).p[0].action, 'guard')
    await p.mouse.up({ button: 'right' })
    await p.mouse.click(700, 400)
    await p.waitForTimeout(110)
    assert.ok((await state(p)).stats.attack)
    await p.keyboard.press('Escape')
    const frozen = await state(p)
    assert.equal(frozen.mode, 'pause')
    await p.waitForTimeout(220)
    assert.equal((await state(p)).t, frozen.t)
    await p.click('[data-resume]')
    await p.keyboard.down('d')
    await p.waitForTimeout(730)
    await p.keyboard.up('d')
    await p.keyboard.press('Space')
    await p.waitForTimeout(250)
    console.log('desktop', (await state(p)).stats)
    await p.close()
    const m = await open({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    })
    await snap(m, 'mobile')
    await m.tap('#start')
    // Measure free walking before an incoming perfect parry can force a knockback.
    const startX = (await state(m)).p[0].x
    const cd = await m.context().newCDPSession(m)
    const box = await m.locator('#stick').boundingBox()
    const y = box.y + box.height / 2,
      x = box.x + box.width * 0.85
    await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await m.waitForTimeout(220)
    await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    const moved = await state(m)
    assert.ok(moved.p[0].x > startX + 0.1)
    await m.tap('[data-action="give"]')
    await m.waitForTimeout(270)
    assert.ok((await state(m)).stats.attack)
    await snap(m, 'mobile-game')
    await m.setViewportSize({ width: 844, height: 390 })
    await m.waitForTimeout(430)
    await snap(m, 'landscape-game')
    await m.tap('#pause')
    await m.tap('[data-exit]')
    await m.waitForTimeout(180)
    await snap(m, 'landscape')
    console.log('touch', moved.stats, moved.p[0].x)
    await m.close()
    const c = await open({ viewport: { width: 1280, height: 720 } }, '?qa=1', true)
    const button = async (i, v) => {
      await c.evaluate(([i, v]) => (controller.buttons[i].pressed = v), [i, v])
      await c.waitForTimeout(95)
    }
    for (const key of [15, 15, 0]) {
      await button(key, true)
      await button(key, false)
    }
    assert.equal((await state(c)).opponent, 'ho')
    assert.equal((await state(c)).mode, 'title')
    await button(0, true)
    await button(0, false)
    assert.equal((await state(c)).mode, 'fight')
    await c.evaluate(() => (controller.axes[0] = 1))
    await c.waitForTimeout(305)
    assert.ok((await state(c)).p[0].x > -0.64)
    await button(2, true)
    await button(2, false)
    await snap(c, 'pad')
    assert.equal((await state(c)).device, 'pad')
    assert.ok((await state(c)).stats.attack)
    await button(9, true)
    assert.equal((await state(c)).mode, 'pause')
    console.log('virtual standard gamepad OK')
  } else if (task === 'cover') {
    const p = await open({ viewport: { width: 1200, height: 630 } })
    await p.addStyleTag({
      content:
        'header,#rival,#menu{visibility:hidden!important}#menu{display:none}#title{top:49%;width:38.5vw;left:3.1vw}',
    })
    await p.waitForTimeout(200)
    await p.screenshot({ path: out + '/red-envelope.jpg', quality: 97 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
