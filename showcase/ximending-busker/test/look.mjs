// Capture the same poses at the same lens and exposure time on every build.
// Drive only the clock and player input. No render passes or layers are bypassed.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const [, , folder, ...selection] = process.argv
assert(folder, 'Pass a directory to save the comparison frames')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const records = {}
const cases = { menu: [0, 137, 0], balls: [1, 165, 0], fire: [2, 167, 116], taiwan: [3, 257, 151] }
try {
  for (const device of ['desktop', 'phone']) {
    if (selection.includes(device === 'phone' ? 'desktop' : 'phone')) continue
    const phone = device === 'phone'
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 810 },
      locale: 'zh-TW',
      isMobile: phone,
      hasTouch: phone,
      deviceScaleFactor: phone ? 2 : 1,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error' || /INVALID_|Shader Error|GL_ERROR/.test(msg.text())) {
        if (errors.length < 5) console.error(msg.text().slice(0, 2200))
        errors.push(msg.text().slice(0, 150))
      }
    })
    if (selection.includes('fallback'))
      await page.addInitScript(() => {
        const extension = WebGL2RenderingContext.prototype.getExtension
        WebGL2RenderingContext.prototype.getExtension = function (name) {
          if (/^EXT_color_buffer_(half_)?float$/.test(name)) return null
          return extension.call(this, name)
        }
      })
    await page.addInitScript(
      (q) => {
        let seed = 222166
        window.seed = (n) => {
          seed = n
        }
        Math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
        localStorage.setItem('ximen-busker-1', JSON.stringify({ fame: 500, sound: false, quality: q }))
      },
      selection.includes('low') ? 0 : undefined,
    )
    await page.route('**/src/main.js*', async (route) => {
      const res = await route.fetch()
      const code = (await res.text()).replace(
        'renderer.setAnimationLoop(frame)',
        'window.advance=()=>frame(last+1000/60);window.testCamera=camera',
      )
      await route.fulfill({ response: res, body: code })
    })
    for (const [name, pose] of Object.entries(cases)) {
      if (selection.some((a) => cases[a]) && !selection.includes(name)) continue
      await page.goto('http://127.0.0.1:4296/')
      await page.waitForFunction(() => window.advance && window.busker)
      const k = device + '-' + name
      records[k] = await page.evaluate(async ([act, frames, elapsed]) => {
        const { show: s, begin, people, renderer } = window.busker
        window.seed(999)
        begin('menu')
        if (act) {
          document.querySelector('#setup').click()
          document.querySelector('#opt-act').value = String(act)
          document.querySelector('#ok').click()
          begin('play')
          s.elapsed = elapsed
        }
        for (let i = 0; i < frames; ++i) {
          window.seed(31178 + i)
          const n = s.next
          if (act && n && s.left < 0.014 && n.tap === undefined) {
            const key = n.side < 0 ? 'left' : 'right'
            s.key(key)
            s.key(key, false)
          }
          window.advance()
          if (i % 40 === 0) await new Promise((r) => setTimeout(r, 1))
        }
        const cam = window.testCamera
        for (const a of document.getAnimations()) if (Number.isFinite(a.effect.getTiming().iterations)) a.finish()
        return {
          time: s.time,
          mode: s.mode,
          hits: s.hits,
          night: s.night,
          position: cam.position.toArray(),
          lens: cam.fov,
          rotation: cam.quaternion.toArray(),
          hands: people.hands.map((h) => h.toArray()),
          size: [renderer.domElement.width, renderer.domElement.height],
          quality: s.quality,
        }
      }, pose)
      assert.equal(errors.length, 0, errors[0])
      await page.screenshot({ path: join(folder, k + '.jpg'), quality: 97 })
      console.log(k, records[k].hits, records[k].size)
      if (selection.includes('adjacent') && name === 'fire') {
        for (let i = 1; i <= 6; i++) {
          await page.evaluate(() => window.advance())
          await page.screenshot({ path: join(folder, k + i + '.jpg'), quality: 97 })
        }
      }
      await writeFile(join(folder, 'shots.json'), JSON.stringify(records, null, 2))
    }
    await page.close()
  }
  assert.equal(errors.length, 0, errors[0])
} finally {
  await browser.close()
}
