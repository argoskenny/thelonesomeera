// Render repeatable, adjacent 60 Hz frames on the development server.
// Only the test browser replaces the RAF driver. The rig, physics, projection
// and renderer are the ones used by the running game.
import { chromium } from 'playwright'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const folder = await mkdtemp(path.join(tmpdir(), 'ximen-motion-'))
console.log(folder)
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    locale: 'zh-TW',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    let seed = 222166
    Math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
    localStorage.setItem('ximen-busker-1', JSON.stringify({ fame: 500, sound: false }))
  })
  await page.route('**/src/main.js*', async (route) => {
    const res = await route.fetch()
    const code = (await res.text()).replace(
      'renderer.setAnimationLoop(frame)',
      'window.advance = () => frame(last + 1000 / 60)',
    )
    await route.fulfill({ response: res, body: code })
  })
  await page.goto('http://127.0.0.1:4296/')
  await page.waitForFunction(() => window.advance && window.busker)
  for (const act of process.argv.slice(2).length ? process.argv.slice(2) : ['balls', 'spin', 'torches', 'taiwan']) {
    const data = await page.evaluate(async (act) => {
      const { show: s, people, renderer, begin } = window.busker
      const activate = (key) => {
        s.key(key)
        s.key(key, false)
      }
      const choose = (sel, value) => {
        const el = document.querySelector(sel)
        if (el) el.value = value
      }
      begin('menu')
      document.querySelector('#setup').click()
      choose(
        '#opt-act',
        String({ spin: 1, balls: 1, torches: 2, taiwan: 3, clubs: 4, cycle: 5, finale: 6, drop: 1 }[act]),
      )
      choose('#opt-input', act === 'spin' ? '1' : '0')
      document.querySelector('#ok').click()
      begin('play')
      const cv = renderer.domElement
      const sheets = {}
      const snaps = (key, i, cols, rows, w = 292, h = 388, y = 230, zoom = 1) => {
        let sheet = sheets[key]
        if (!sheet) {
          sheet = sheets[key] = document.createElement('canvas')
          sheet.width = w * cols
          sheet.height = h * rows
        }
        const ctx = sheet.getContext('2d')
        ctx.drawImage(
          cv,
          cv.width / 2 - (key === 'contact' ? 120 : 0) - w / (zoom * 2),
          y,
          w / zoom,
          h / zoom,
          w * (i % cols),
          h * Math.floor(i / cols),
          w,
          h,
        )
      }
      let ff = 0,
        peak = 0,
        jump = 0,
        fastest = 0,
        turn = 0,
        lastPos = {},
        lastHands = [],
        thirdCatch = 0,
        grab = 0,
        contacts = []
      for (let i = 0; i < (act === 'taiwan' ? 670 : 400); i++) {
        const n = s.next
        if (n && s.left < 0.014 && n.tap === undefined && (act !== 'drop' || s.hits < 2)) {
          if (!s.assisted && n.low) activate('low')
          if (act === 'spin' && s.hits === 1) activate('trick')
          activate(n.side < 0 ? 'left' : 'right')
        }
        if (i % 80 === 0) await new Promise((r) => setTimeout(r, 1))
        window.advance()
        const objects = s.objects
        const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
        const change = people.hands.map((p, j) => (lastHands[j] ? dist(p, lastHands[j]) : 0))
        lastHands = people.hands.map((o) => o.clone())
        if (i > 45 && Math.max(...change) > peak) {
          peak = Math.max(...change)
          fastest = i
        }
        for (const o of objects) {
          const prev = lastPos[o.id]
          if (prev && prev.kind === o.kind) {
            const step = dist(o, prev)
            if (step > jump) {
              jump = step
              ff = i
            }
            if (prev.hand === undefined && o.hand !== undefined) {
              grab = Math.max(grab, step)
              contacts.push([i, Math.round(step * 1000)])
            }
          }
        }
        lastPos = Object.fromEntries(objects.map((o) => [o.id, { ...o }]))
        if (s.spin > 0 && !turn) turn = i
        if (act === 'balls' && i >= 104 && i < 116) snaps('contact', i - 104, 4, 3, 266, 231, 412, 1.45)
        if (act === 'cycle' && i >= 161 && i < 281 && (i - 161) % 10 === 0)
          snaps('pedals', (i - 161) / 10, 4, 3, 284, 428, 389)
        if (act === 'balls' && i >= 301 && i < 349 && (i - 301) % 4 === 0)
          snaps('high', (i - 301) / 4, 4, 3, 348, 402, 5, 0.83)
        if (act === 'finale' && i >= 236 && i < 380 && (i - 236) % 12 === 0)
          snaps('catch', (i - 236) / 12, 4, 3, 352, 440, 112, 0.78)
        if (i >= 90 && i < 234 && (i - 90) % 9 === 0) snaps('flow', (i - 90) / 9, 4, 4, 340, 404, 63, 0.7)
        if (act === 'spin' && turn && i - turn < 24 && (i - turn) % 2 === 0)
          snaps('turn', (i - turn) / 2, 4, 3, 310, 548, 200, 0.86)
        if (act === 'drop' && i >= 190 && i < 310 && (i - 190) % 10 === 0)
          snaps('fall', (i - 190) / 10, 4, 3, 372, 446, 166, 0.61)
        if (act === 'torches' && s.hits === 3 && !thirdCatch) thirdCatch = i
        if (thirdCatch && i >= thirdCatch + 8 && i < thirdCatch + 68 && (i - thirdCatch - 8) % 5 === 0)
          snaps('duck', (i - thirdCatch - 8) / 5, 4, 3, 350, 490, 75, 0.68)
        if (act === 'taiwan' && i >= 435 && i < 627 && (i - 435) % 12 === 0)
          snaps('switch', (i - 435) / 12, 4, 4, 340, 440, 42, 0.71)
      }
      return {
        hits: s.hits,
        miss: s.count[4],
        peak,
        fastest,
        jump,
        ff,
        grab,
        contacts,
        sheets: Object.fromEntries(
          Object.entries(sheets).map(([k, v]) => [k, v.toDataURL('image/jpeg', 0.96).split(',')[1]]),
        ),
      }
    }, act)
    for (const [key, b64] of Object.entries(data.sheets))
      await writeFile(path.join(folder, act + '-' + key + '.jpg'), Buffer.from(b64, 'base64'))
    delete data.sheets
    console.log(act, JSON.stringify(data))
    assert.ok(data.contacts.length >= 2)
    assert.ok(data.grab < 0.055, 'Visible discontinuity at the handoff')
    if (act === 'drop') assert.ok(data.miss > 0)
    else assert.equal(data.miss, 0)
    if (act === 'balls' || act === 'torches') assert.ok(data.peak < 0.07, 'Wrist travelled too far in one frame')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
