// Inspect hero meshes in the actual game lighting. Lock pose, clock, camera,
// resolution and HDR input so the same shots can be reproduced after an edit.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out = process.env.SHOTS || '/private/tmp/red-portraits'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 800 }, locale: 'zh-TW' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.route('**/src/main.js*', (route) => route.fulfill({ contentType: 'application/javascript', body: '' }))
  await page.goto('http://127.0.0.1:4289/')
  await page.exposeFunction('saveShot', (name, data) =>
    writeFile(out + '/' + name + '.jpg', Buffer.from(data, 'base64')),
  )
  const stats = await page.evaluate(async () => {
    const { Stage } = await import('/src/stage.js')
    const { Fight, seeded } = await import('/src/fight.js')
    const stage = new Stage()
    const canvas = document.querySelector('#game')
    await stage.init(canvas, 2, 2)
    const f = new Fight(0, seeded(467))
    f.p[0].x = -0.53
    f.p[1].x = 0.53
    const { renderer, camera, scene } = stage
    const stats = {}
    for (let n = 0; n <= 15; n++) stage.draw(f, n / 60, 1 / 60, true)
    const v = (x, y, z) => camera.position.clone().set(x, y, z)
    async function snap(name, center, offset, focus = 0) {
      camera.position.copy(center).add(offset)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      stage.room.setCamera?.(camera)
      renderer.info.reset()
      stage.post.draw(scene, camera, offset.length() + focus, true)
      await window.saveShot(name, canvas.toDataURL('image/jpeg', 0.98).split(',')[1])
    }
    for (const mesh of stage.packet.children) {
      const { position, normal } = mesh.geometry.attributes
      if (!position.array.every(Number.isFinite) || !normal.array.every(Number.isFinite))
        throw new Error('Invalid envelope geometry')
    }
    await snap('grip', stage.packet.position, v(0, 0.066, 0.575))
    await snap('fold', stage.packet.position, v(0.117, 0.083, -0.594))
    await snap('pair', stage.center.clone().setY(1.372), v(0, 0.076, 1.675))
    stats.render = { ...renderer.info.render }
    for (let j = 0; j < 2; j++) {
      const actor = stage.cast[j],
        role = actor.root.name,
        side = j ? 1 : -1
      const skull = actor.root.getObjectByName('thorax').children.find((o) => o.isGroup)
      const rot = skull.getWorldQuaternion(camera.quaternion.clone())
      const local = (x, y, z) => v(x, y, z).applyQuaternion(rot)
      const at = skull.localToWorld(v(0, 13, 2.5))
      let tris = 0,
        vertices = 0,
        meshes = 0,
        worst = 0,
        min = 1
      actor.root.traverse((o) => {
        if (!o.isMesh) return
        const g = o.geometry
        tris += (g.index?.count || g.attributes.position.count) / 3
        if (
          !g.attributes.position.array.every(Number.isFinite) ||
          (g.attributes.normal && !g.attributes.normal.array.every(Number.isFinite))
        )
          throw new Error(role + ' invalid mesh ' + o.name)
        vertices += g.attributes.position.count
        meshes++
        const w = g.attributes.skinWeight
        if (w)
          for (let i = 0; i < w.count; i++) {
            const a = w.getX(i),
              b = w.getY(i),
              c = w.getZ(i),
              d = w.getW(i)
            worst = Math.max(worst, Math.abs(a + b + c + d - 1))
            min = Math.min(min, a, b, c, d)
          }
      })
      stats[role] = { tris, vertices, meshes, worst, min }
      stage.cast[1 - j].root.visible = false
      stage.packet.visible = false
      await snap(role + '-face', at, local(0, 0.008, 0.58), -0.065)
      await snap(role + '-turn', at, local(side * 0.37, 0.012, 0.46), -0.066)
      await snap(role + '-profile', at, local(side * 0.58, 0.031, 0.116), -0.058)
      await snap(role + '-back', at, local(side * 0.36, 0.142, -0.54), -0.085)
      await snap(role + '-chest', actor.torsoPoint.clone().setY(at.y - 0.338), v(-side * 0.68, 0.026, 0.58), -0.113)
      const leg = actor.root.children[0].children.find((o) => o.children.some((x) => x.name === 'indoor sandals'))
      const toe = leg.localToWorld(v(0, -3, 6))
      await snap(role + '-shoes', toe, v(-side * 0.31, 0.21, 0.278), -0.015)
      const rear = actor.root.getObjectsByProperty('name', 'articulated ankle')[1].parent
      const cuff = rear.localToWorld(v(0, 2, 0))
      await snap(role + '-ankle', cuff, v(-side * 0.23, 0.055, -0.54), 0.006)
      stage.cast[1 - j].root.visible = true
      stage.packet.visible = true
    }
    // Check the actual meshes against the floor, including the upper when a
    // slipper comes to rest upside down. Also require identical worn/flying geometry.
    const shoes = stage.props.list.filter((o) => o.kind === 'slipper')
    stage.props.reset()
    for (const o of shoes) {
      if (!o.mesh.children[0].geometry || o.mesh.children[0].geometry !== stage.cast[o.id].slipper.geometry)
        throw new Error('The flying shoe differs from the worn shoe')
      stage.props.event('slipper', { id: o.id, x: o.id ? 0.8 : -0.8, z: 0.76, kx: o.id ? -1 : 1, kz: 1 })
    }
    let minimum = Infinity,
      at = 0,
      resting = Infinity
    for (let frame = 0; frame < 240; frame++) {
      stage.props.step(1 / 60, [])
      for (const o of shoes) {
        o.mesh.updateMatrixWorld(true)
        const mesh = o.mesh.children[0],
          p = mesh.geometry.attributes.position
        const q = v(0, 0, 0)
        for (let j = 0; j < p.count; j++) {
          const y = q.fromBufferAttribute(p, j).applyMatrix4(mesh.matrixWorld).y
          if (y < minimum) {
            minimum = y
            at = frame
          }
          if (frame >= 210) resting = Math.min(resting, y)
        }
      }
    }
    stats.lowestSoleMm = minimum * 1000
    stats.at = at
    stats.resting = resting * 1000
    return stats
  })
  console.log(stats)
  for (const key of ['uncle', 'aunt']) {
    assert.ok(stats[key].worst < 1e-5 && stats[key].min >= 0)
  }
  assert.ok(stats.lowestSoleMm >= 0 && stats.resting < 1, 'shoe floor contact')
  assert.deepEqual(errors, [])
  await writeFile(out + '/stats.json', JSON.stringify(stats, null, 2))
} finally {
  await browser.close()
}
