// Replay real catches and deliberately miss the named prop. Record a
// sequence through impact, reaction and recovery for inspection at 60 Hz.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const [, , folder, ...selected] = process.argv
assert(folder, 'Pass an output directory')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const cases = {
  bonk: [1, 8],
  burn: [2, 2],
  slip: [3, 0],
  dodge: [3, 2],
  flinch: [3, 13],
  spill: [3, 14],
  trip: [5, 0],
}
try {
  const phone = selected.includes('phone')
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 810 },
    locale: 'zh-TW',
    reducedMotion: selected.includes('reduced') ? 'reduce' : 'no-preference',
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: phone ? 2 : 1,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.addInitScript(() => {
    let seed = 242040
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    localStorage.setItem('ximen-busker-1', JSON.stringify({ sound: false, quality: 2, fame: 500 }))
  })
  await page.route('**/src/main.js*', async (route) => {
    const res = await route.fetch()
    const code = (await res.text()).replace(
      'renderer.setAnimationLoop(frame)',
      'window.advance=()=>frame(last+1000/60);window.lens=camera',
    )
    await route.fulfill({ response: res, body: code })
  })
  await page.goto('http://127.0.0.1:4296/')
  await page.waitForFunction(() => window.busker && window.advance)
  for (const [gag, [act, miss]] of Object.entries(cases)) {
    if (selected.some((k) => cases[k]) && !selected.includes(gag)) continue
    await page.evaluate(
      ([act, miss]) => {
        const { show: s, begin, renderer, scene } = window.busker
        const head = scene.getObjectByName('Ringmaster').getObjectByName('Head')
        const ndc = head.position.clone()
        let headExtent = 0
        begin('menu')
        document.querySelector('#setup').click()
        document.querySelector('#opt-act').value = String(act)
        document.querySelector('#opt-input').value = act === 5 ? '1' : '0'
        document.querySelector('#ok').click()
        begin('play')
        if (act === 5) s.key('balanceR')
        const created = new WeakMap()
        let frame = 0
        const cv = renderer.domElement
        const sheet = document.createElement('canvas')
        const w = innerWidth === 390 ? 198 : 320,
          h = innerWidth === 390 ? 424 : 273
        sheet.width = w * 4
        sheet.height = h * 3
        const ctx = sheet.getContext('2d')
        let count = 0
        window.getSheet = () => sheet.toDataURL('image/jpeg', 0.96).split(',')[1]
        window.replay = async (age, rhythm) => {
          for (; frame < 1000; frame++) {
            const n = s.next
            if (n && !s.count[4] && s.left < 0.019 && n.tap === undefined && !n.error) {
              const key = n.side < 0 !== (n.n === miss) ? 'left' : 'right'
              s.key(key)
              s.key(key, false)
            }
            window.advance()
            for (const anim of document.getAnimations()) {
              if (!created.has(anim)) {
                created.set(anim, frame)
                anim.pause()
              }
              anim.currentTime = ((frame - created.get(anim)) * 1000) / 60
            }
            if (frame % 60 === 0) await new Promise((r) => setTimeout(r, 1))
            const dt = s.time - s.gagAt
            if (s.count[4]) {
              head.getWorldPosition(ndc).project(window.lens)
              headExtent = Math.max(headExtent, Math.abs(ndc.x), Math.abs(ndc.y))
            }
            if (!rhythm && s.count[4] && count < 12 && dt >= 0.19 + count * 0.108) {
              const srcWidth = (w / h) * cv.height
              ctx.drawImage(
                cv,
                (cv.width - srcWidth) / 2,
                0,
                srcWidth,
                cv.height,
                w * (count % 4),
                h * Math.floor(count / 4),
                w,
                h,
              )
              count++
            }
            if (rhythm ? s.next?.pace === rhythm && s.left < age : s.count[4] && dt >= age) {
              frame++
              return {
                gag: s.lastGag,
                count,
                hits: s.hits,
                missed: s.count[4],
                fov: window.lens.fov,
                headExtent,
                label: document.querySelector('.ring:not([hidden]) span')?.dataset.pace,
              }
            }
          }
          throw new Error('Could not reach requested reaction')
        }
      },
      [act, miss],
    )
    const shot = async (name) => page.screenshot({ path: join(folder, name + '.jpg'), quality: 97 })
    if (gag === 'bonk') {
      for (const [pace, label] of [
        ['slowBeat', '慢拍'],
        ['quickBeat', '快拍'],
      ]) {
        const info = await page.evaluate((pace) => window.replay(0.296, pace), pace)
        assert.equal(info.label, label)
        await shot(pace)
      }
    }
    for (const t of [0.62, 1.14, 1.69]) {
      const result = await page.evaluate((t) => window.replay(t), t)
      assert.equal(result.gag, gag)
      assert.ok(result.headExtent < 0.9, gag + ' left the frame at ' + result.headExtent)
      assert.equal(result.missed, 1)
      if (t === 0.62) await shot(gag)
      else if (t === 1.14) await shot(gag + '-grin')
      else {
        console.log(gag, result)
        assert.equal(result.count, 12)
        assert.ok(result.fov >= (phone ? 45 : 37.8))
      }
    }
    await writeFile(
      join(folder, gag + '-sheet.jpg'),
      Buffer.from(await page.evaluate(() => window.getSheet()), 'base64'),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
