// Inspect hero meshes in the actual game lighting. Lock pose, clock, camera,
// resolution and HDR input so the same shots can be reproduced after an edit.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out = process.env.SHOTS || '/private/tmp/red-cast'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 640 }, locale: 'zh-TW' })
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
    await stage.init(canvas, 2, 0)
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
    const { opponents } = await import('/src/roster.js')
    for (const [level, opponent] of opponents.entries()) {
      stage.setOpponent(level)
      const rival = stage.cast[1],
        role = rival.root.name
      if (role !== opponent.role) throw Error('Unexpected fighter ' + role)
      if (
        !stage.props.list.some(
          (o) => o.kind === 'slipper' && o.id === 1 && o.mesh.children[0].geometry === rival.slipper.geometry,
        )
      )
        throw Error('Wrong slipper')
      const inputs = new Fight(level, seeded(467))
      inputs.p[0].x = -0.53
      inputs.p[1].x = 0.53
      stage.cast[0].root.visible = stage.packet.visible = true
      for (let k = 0; k <= 13; k++) stage.draw(inputs, 0.21 + k / 60, 1 / 60, true)
      await snap(role + '-duel', stage.center.clone().setY(1.316), v(0.05, 0.096, 1.897))
      stage.cast[0].root.visible = stage.packet.visible = false
      const skull = rival.root.getObjectByName('thorax').children.find((o) => o.isGroup)
      const rot = skull.getWorldQuaternion(camera.quaternion.clone())
      const local = (x, y, z) => v(x, y, z).applyQuaternion(rot)
      const at = rival.headPoint.clone()
      await snap(role + '-side', at.clone().add(v(0, -0.034, 0)), local(0.689, 0.071, 0.301), -0.074)
      await snap(role + '-suit', rival.torsoPoint.clone().setY(at.y - 0.294), v(-0.862, 0.156, 0.846), -0.08)
      rival.root.rotation.y = [-0.51, -0.41, -0.38, -0.54][level]
      rival.pose({
        time: [0.63, 0.33, 0.55, 1.02][level],
        action: 'idle',
        reset: true,
        talk: true,
        partner: v(0.38, 1.56, 1.76),
        phonation: { level: 0.26, open: [0.48, 0.28, 0.46, 0.314][level], spread: 0.47, round: 0 },
      })
      await snap(
        role,
        rival.headPoint.clone().add(v(0, role === 'ho' ? -0.041 : -0.058, 0)),
        v(0.008, 0.025, role === 'ho' ? 0.8 : 0.735),
        -0.07,
      )
      let triangles = 0
      const roots = []
      rival.root.traverse((o) => {
        if (!o.isMesh) return
        const { position, normal, skinWeight } = o.geometry.attributes
        triangles += o.geometry.index.count / 3
        if (!position.array.every(Number.isFinite) || (normal && !normal.array.every(Number.isFinite)))
          throw new Error(role + ' invalid geometry')
        if (skinWeight)
          for (let i = 0; i < skinWeight.count; i++) {
            let sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
            if (Math.abs(sum - 1) > 1e-5) throw new Error('Weight error ' + role)
          }
        if (o.name === 'articulated hand') roots.push(o.skeleton.bones.length)
      })
      if (roots.length !== 2 || roots.some((n) => n !== 17)) throw new Error(role + ' incomplete hand rig')
      stats[role] = { triangles, geometries: renderer.info.memory.geometries }
    }
    stage.setOpponent(0)
    stage.cast[0].root.visible = stage.packet.visible = true
    stage.draw(f, 0, 1 / 60, true)
    if (stage.cast[1].root.name !== opponents[0].role) throw Error('Reselect failed')
    return stats
  })
  console.log(stats)
  assert.equal(Object.keys(stats).length, 4)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
