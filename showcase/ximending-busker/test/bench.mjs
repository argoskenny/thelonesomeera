import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  for (const mode of process.argv.slice(2).length ? process.argv.slice(2) : ['desktop', 'phone']) {
    const phone = mode === 'phone'
    const page = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : mode === 'retina'
          ? { width: 1920, height: 1080 }
          : { width: 1440, height: 810 },
      locale: 'zh-TW',
      deviceScaleFactor: phone || mode === 'retina' ? 2 : 1,
      isMobile: phone,
      hasTouch: phone,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /INVALID_|Shader Error/.test(m.text())) errors.push(m.text().slice(0, 600))
    })
    await page.addInitScript(
      (mode) =>
        localStorage.setItem(
          'ximen-busker-1',
          JSON.stringify({ fame: 500, sound: false, act: 2, quality: mode === 'low' ? 0 : undefined }),
        ),
      mode,
    )
    await page.goto('http://127.0.0.1:4296/')
    await page.waitForFunction(() => window.busker)
    const result = await page.evaluate(async (mode) => {
      const { begin, show: s, renderer } = window.busker
      const gl = renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
      begin('play')
      if (mode === 'crowd' || mode === 'retina') s.crowd = 20
      const samples = [],
        spikes = []
      let last, start
      const raf = () => new Promise((resolve) => requestAnimationFrame(resolve))
      for (;;) {
        const time = await raf()
        start ??= time
        if (time - start > 4000) samples.push(time - last)
        if (last && time - last > 28)
          spikes.push([
            +(time - start).toFixed(1),
            +(time - last).toFixed(1),
            s.crowd,
            renderer.info.programs.length,
          ])
        last = time
        const n = s.next
        if (n && s.left < 0.02 && n.tap === undefined) {
          const key = n.side < 0 ? 'left' : 'right'
          s.key(key)
          s.key(key, false)
        }
        if (time - start > 11500) break
      }
      samples.sort((a, b) => a - b)
      return {
        gpu,
        act: s.act,
        hits: s.hits,
        q: s.quality,
        spikes: spikes.slice(0, 10),
        size: [renderer.domElement.width, renderer.domElement.height],
        samples: samples.length,
        fps: (1000 * samples.length) / samples.reduce((s, x) => s + x, 0),
        p95: samples[Math.floor(samples.length * 0.95)],
        p99: samples[Math.floor(samples.length * 0.99)],
        long: samples.filter((x) => x > 28).length,
        programs: renderer.info.programs.length,
        textures: renderer.info.memory.textures,
      }
    }, mode)
    console.log(mode, result)
    await page.close()
  }
  assert.equal(errors.length, 0, errors[0])
} finally {
  await browser.close()
}
