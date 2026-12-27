// Exercise the actual GPU data in development. No production debug controls.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const errors = []
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, locale: 'zh-TW', reducedMotion })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /INVALID_|Shader Error/.test(m.text())) errors.push(m.text().slice(0, 450))
    })
    await page.addInitScript(() =>
      localStorage.setItem('ximen-busker-1', JSON.stringify({ sound: false, quality: 2, act: 1 })),
    )
    await page.route('**/src/main.js*', async (route) => {
      const res = await route.fetch()
      const body = (await res.text()).replace(
        'renderer.setAnimationLoop(frame)',
        'window.stepGame=(ms)=>frame(last+ms);window.decode16=THREE.DataUtils.fromHalfFloat',
      )
      await route.fulfill({ response: res, body })
    })
    await page.goto('http://127.0.0.1:4296/')
    await page.waitForFunction(() => window.stepGame && window.busker)
    const result = await page.evaluate(() => {
      const { renderer, scene, begin } = window.busker
      if (!scene.environment) throw new Error('Renderer check requires floating point color targets')
      const draw = renderer.render.bind(renderer)
      const history = []
      let field,
        shutter,
        minRoughness = null,
        sceneDraws = 0
      renderer.render = (object, cam) => {
        const target = renderer.getRenderTarget()
        if (object === scene) sceneDraws++
        if (target?.textures.length === 2) field = target
        const uniforms = object.material?.uniforms
        if (uniforms?.previous) history.push([target.texture.uuid, uniforms.weight.value])
        if (uniforms?.shutter) shutter = uniforms.shutter.value
        return draw(object, cam)
      }
      begin('play')
      let materials = 0,
        missing = 0
      scene.traverse((obj) => {
        const m = obj.material
        if (!m?.isMeshStandardMaterial) return
        materials++
        if (!m.normalMap || !m.roughnessMap || !obj.geometry.attributes.uv) missing++
        if (m.name === 'Dry pavers') {
          const pixels = m.roughnessMap.image.data
          minRoughness = 1
          for (let i = 1; i < pixels.length; i += 4)
            minRoughness = Math.min(minRoughness, (m.roughness * pixels[i]) / 255)
        }
      })
      for (let i = 0; i < 100; i++) window.stepGame(1000 / 60)
      const { width: w, height: h } = field
      const data = new Uint16Array(w * h * 4)
      renderer.readRenderTargetPixels(field, 0, 0, w, h, data, 0, 1)
      const signSpeeds = []
      let motion = 0,
        near = 0,
        invalid = 0
      for (let i = 0; i < w * h; i += 3) {
        const x = decode16(data[4 * i]) * w,
          y = decode16(data[4 * i + 1]) * h,
          z = decode16(data[4 * i + 2])
        if (!Number.isFinite(x + y + z) || z <= 0) invalid++
        const speed = Math.hypot(x, y)
        if (z > 23) signSpeeds.push(speed)
        if (z > 3.5 && z < 5.8) {
          near++
          if (speed > 1) motion++
        }
      }
      signSpeeds.sort((a, b) => a - b)
      const stats = {
        materials,
        missing,
        invalid,
        near,
        motion,
        background: signSpeeds[signSpeeds.length >> 1],
        shutter,
        history: history.slice(0, 3),
        minRoughness,
        sceneDraws,
        size: [w, h],
      }
      // Simulate a sustained 30 Hz device. Exercise the resize and the
      // reset of history without relying on an actual slow GPU.
      for (let i = 0; i < 85; i++) window.stepGame(1000 / 30)
      return {
        ...stats,
        downscaled: renderer.domElement.width,
        cleared: history.slice(3).some(([, weight]) => weight === 0),
      }
    })
    console.log(reducedMotion, result)
    assert.deepEqual(errors, [])
    assert.ok(result.materials > 50 && !result.missing)
    assert.equal(result.invalid, 0)
    assert.ok(result.near > 500 && result.motion > 25)
    assert.ok(result.background < 0.2, 'Jitter must not become background motion')
    assert.ok(reducedMotion === 'reduce' ? result.shutter === 0 : result.shutter > 0)
    const [first, second, third] = result.history
    assert.equal(first[1], 0)
    assert.equal(second[1], 1)
    assert.notEqual(first[0], second[0])
    assert.equal(first[0], third[0])
    assert.ok(result.minRoughness > 0.85)
    assert.equal(result.sceneDraws, 100, 'Only one view of the street is needed for dry ground')
    assert.ok(result.downscaled < result.size[0] && result.cleared)
    await page.close()
  }
} finally {
  await browser.close()
}
