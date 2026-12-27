// Deterministic render strip. Drive only the local Vite source build, with the same rig and simulation.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const output = process.env.SHOTS || '/private/tmp/red-motion'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'zh-TW' })
  const errors = []
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  await page.route('**/src/main.js*', (route) => route.fulfill({ contentType: 'application/javascript', body: '' }))
  await page.goto('http://127.0.0.1:4289/')
  const result = await page.evaluate(async () => {
    const { Stage } = await import('/src/stage.js')
    const { Fight, seeded } = await import('/src/fight.js')
    const { wristSegments } = await import('/src/hands.js')
    const scene = new Stage()
    const canvas = document.querySelector('#game')
    await scene.init(canvas, 2, 2)
    const dt = 1 / 60
    const contacts = []
    const shots = {},
      metrics = {}
    function sample(name, f, at, title = false) {
      scene.reset()
      const strip = document.createElement('canvas')
      const count = at.length
      strip.width = 480 * Math.min(count, 3)
      strip.height = 360 * Math.ceil(count / 3)
      const g = strip.getContext('2d')
      let frames = 0,
        last = null,
        velocity = null
      const palms = scene.cast.slice(0, 2).flatMap((actor) => [actor.primary, actor.secondary])
      const ankles = [],
        trousers = [],
        rigs = [],
        forearms = []
      for (const actor of scene.cast.slice(0, 2))
        actor.root.traverse((o) => {
          if (o.name === 'articulated hand') rigs.push(o)
          if (o.name === 'articulated forearm') forearms.push(o)
          if (o.name === 'articulated ankle') ankles.push(o)
          if (o.name === 'articulated trouser') trousers.push(o)
        })
      if (ankles.length !== 4 || trousers.length !== 4) throw new Error('Missing ankle skin')
      if (
        rigs.length !== 4 ||
        forearms.length !== 4 ||
        rigs.some(
          (m) =>
            m.skeleton.bones.length !== 17 ||
            m.skeleton.bones[15].name !== 'thumb-3' ||
            m.skeleton.bones[16].name !== 'wrist seam',
        )
      )
        throw new Error('Hand rig missing')
      const edge = Array.from({ length: wristSegments }, () => palms[0].clone())
      const temp = palms[0].clone()
      const inverseShin = scene.camera.matrix.clone()
      // Test the top of the ankle against the inner clearance of the
      // trouser in shin coordinates, including the bare foot after a dodge.
      const ankleVerts = ankles.map((mesh) => {
        const p = mesh.geometry.attributes.position
        return Array.from({ length: p.count }, (_, i) => i).filter((i) => p.getY(i) >= 4.7 && i % 7 === 0)
      })
      let maxRadius = 0
      function measureAnkle(foot, i) {
        inverseShin.copy(trousers[i].skeleton.bones[1].matrixWorld).invert().multiply(foot.matrixWorld)
        for (const k of ankleVerts[i]) {
          foot.getVertexPosition(k, temp).applyMatrix4(inverseShin)
          maxRadius = Math.max(maxRadius, Math.hypot(temp.x, temp.z))
        }
      }
      let seam = 0
      function measureWrist(hand, i) {
        const arm = forearms[i]
        const start = arm.geometry.userData.cuff
        for (let j = 0; j < wristSegments; j++) {
          arm.getVertexPosition(start + j, edge[j]).applyMatrix4(arm.matrixWorld)
        }
        // Both sets run continuously around the wrist but the palms can
        // rotate through any azimuth. Match the nearest point in world space.
        for (let j = 0; j < wristSegments; j++) {
          hand.getVertexPosition(j, temp).applyMatrix4(hand.matrixWorld)
          let dist = Infinity
          for (const point of edge) dist = Math.min(dist, point.distanceToSquared(temp))
          seam = Math.max(seam, Math.sqrt(dist))
        }
      }
      const maxima = { hand: 0, head: 0, jerk: 0, held: 0, at: 0, anyPalm: 0, packet: 0, turn: 0 }
      const show = (i) => {
        const mid = scene.center.clone()
        const pos = scene.camera.position,
          focus = mid.clone()
        const grip = name === 'grip'
        if (grip) {
          focus.copy(scene.packet.position)
          // Measure both sides of the actual skinned mesh in the local
          // plane of the envelope. Negative clearance means penetration.
          const inverse = scene.packet.matrixWorld.clone().invert()
          rigs.forEach((mesh, j) => {
            const gaps = new Array(5).fill(Infinity)
            const v = mid.clone()
            const { position, skinIndex } = mesh.geometry.attributes
            for (let k = 0; k < position.count; k++) {
              const bone = skinIndex.getX(k)
              if (!bone || bone === 16) continue
              const finger = Math.floor((bone - 1) / 3)
              mesh.getVertexPosition(k, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse)
              if (Math.abs(v.x) > 0.0715 || Math.abs(v.y) > 0.125) continue
              const side = (j % 2 === 0 ? 1 : -1) * (finger === 4 ? -1 : 1)
              gaps[finger] = Math.min(gaps[finger], (v.z * side - 0.0025) * 1210)
            }
            contacts.push({ frame: i, hand: j, gaps: gaps.map((n) => Math.round(n * 10) / 10) })
          })
        } else focus.y = name === 'walk' || name === 'dodge' ? 0.96 : 1.24
        pos.copy(focus)
        pos.z += grip ? 0.7 : name === 'walk' || name === 'dodge' ? 3.08 : 1.73
        pos.y += grip ? 0.056 : 0.1
        if (grip && i === 1) pos.x -= 0.46
        if (grip && i === 2) pos.x += 0.46
        scene.camera.lookAt(focus)
        scene.camera.updateMatrixWorld()
        scene.post.draw(scene.scene, scene.camera, pos.distanceTo(focus), true)
        g.drawImage(canvas, 160, 0, 960, 720, (i % 3) * 480, Math.floor(i / 3) * 360, 480, 360)
      }
      for (let n = 0; n <= at.at(-1); n++) {
        if (n > 0 && !title) {
          for (let k = 0; k < 2; k++) {
            const human = {}
            const rival = {}
            if (k === 0 && n === 12) {
              if (name === 'pass' || name === 'parry' || name === 'tug') human.press = human.release = true
              if (name === 'tug') rival.press = rival.release = true
              if (name === 'heavy') human.press = true
              if (name === 'dodge') human.dodge = true
              if (['palm', 'kid', 'shake', 'family', 'threat'].includes(name)) {
                human.special = name !== 'family'
                human.ultimate = !human.special
              }
            }
            if (name === 'shake' && n === 12) human.x = 1
            if (name === 'threat' && n === 12) human.x = -1
            if (name === 'feint' && n === 12) human.feint = true
            if (name === 'circle') {
              human.z = n < 76 ? 1 : -1
              human.x = n > 35 && n < 78 ? 1 : 0
            }
            if (name === 'receive' && n === 12 && k === 0) rival.press = rival.release = true
            if (name === 'heavy' && n === 45 && k === 0) human.release = true
            if (name === 'parry' && n >= 21 && n < 32) rival.guard = true
            if (name === 'guard') human.guard = n >= 10 && n <= 28
            if (name === 'walk') human.x = n < 10 ? 0 : n < 59 ? 1 : n < 94 ? -1 : 0
            f.step(dt / 2, human, rival)
          }
        }
        scene.draw(f, n * dt, dt, title)
        rigs.forEach(measureWrist)
        ankles.forEach(measureAnkle)
        const actor = scene.cast[0]
        const p = actor.primary
        const head = actor.headPoint
        const check = scene.cast[f.owner].primary.distanceTo(scene.packet.position)
        if (!Number.isFinite(p.x + head.y + check)) throw new Error('Non-finite rig')
        const rot = rigs.map((o) => o.parent.quaternion.clone())
        if (last) {
          maxima.packet = Math.max(maxima.packet, scene.packet.position.distanceTo(last.packet))
          for (let i = 0; i < 4; i++) {
            maxima.anyPalm = Math.max(maxima.anyPalm, palms[i].distanceTo(last.palms[i]))
            maxima.turn = Math.max(maxima.turn, rot[i].angleTo(last.rot[i]))
          }
          const v = p.clone().sub(last.p)
          if (v.length() > maxima.hand) {
            maxima.hand = v.length()
            maxima.at = n
          }
          if (velocity) maxima.jerk = Math.max(maxima.jerk, v.distanceTo(velocity))
          maxima.head = Math.max(maxima.head, head.distanceTo(last.head))
          velocity = v
        }
        maxima.held = Math.max(maxima.held, check)
        last = {
          p: p.clone(),
          head: head.clone(),
          palms: palms.map((p) => p.clone()),
          rot,
          packet: scene.packet.position.clone(),
        }
        if (at[frames] === n) show(frames++)
      }
      if (!(seam < 0.00001)) throw new Error(name + ' wrist gap ' + seam * 1000 + ' mm')
      if (!(maxRadius > 0 && maxRadius < 5.6)) throw new Error(name + ' ankle radius ' + maxRadius + ' cm')
      metrics.wristMaxMicrons = Math.max(metrics.wristMaxMicrons || 0, seam * 1e6)
      shots[name] = strip.toDataURL('image/jpeg', 0.94).split(',')[1]
      metrics[name] = Object.fromEntries(
        Object.entries(maxima).map(([k, v]) => [
          k,
          k === 'at' ? v : k === 'turn' ? Math.round((v * 180) / Math.PI) : Math.round(v * 1000),
        ]),
      )
    }
    for (const [name, at] of Object.entries({
      grip: [4, 18, 37],
      title: [3, 27, 58],
      pass: [8, 20, 25, 26, 30, 50],
      heavy: [10, 42, 46, 57, 65, 84],
      guard: [0, 11, 23, 29, 34, 42],
      parry: [14, 23, 26, 32, 47, 66],
      walk: [0, 17, 30, 54, 73, 105],
      dodge: [0, 12, 17, 26, 36, 48],
      tug: [12, 25, 29, 41, 50, 78],
      kid: [15, 31, 48, 59, 72, 94],
      feint: [14, 19, 24, 30, 39, 52],
      circle: [20, 45, 54, 72, 90, 114],
      threat: [12, 23, 34, 45, 56, 70],
      receive: [8, 19, 26, 28, 35, 57],
      shake: [15, 26, 43, 53, 57, 74],
      palm: [12, 21, 27, 36, 45, 57],
      family: [17, 41, 70, 80, 86, 101],
    })) {
      const f = new Fight(0, seeded(467))
      f.p[0].x = -0.53
      f.p[1].x = 0.53
      if (name === 'walk') {
        f.p[0].x = -1.05
        f.p[1].x = 1.08
      }
      if (name === 'circle') f.p[1].slipper = false
      if (name === 'palm' || name === 'receive' || name === 'guard') f.owner = 1
      if (name === 'family') f.p[0].meter = 100
      sample(name, f, at, name === 'grip' || name === 'title')
    }
    const { wristMaxMicrons, ...samples } = metrics
    return { shots, metrics: samples, contacts, wristMaxMicrons }
  })
  for (const [name, data] of Object.entries(result.shots))
    await writeFile(output + '/' + name + '.jpg', Buffer.from(data, 'base64'))
  await writeFile(output + '/metrics.json', JSON.stringify(result.metrics, null, 2))
  console.table(result.metrics)
  console.log('Max wrist gap in micrometres', result.wristMaxMicrons)
  console.log(result.contacts)
  // Positions in mm per 60 Hz frame, turn in degrees, gaps in mm.
  for (const [action, max] of Object.entries(result.metrics)) {
    assert.ok(max.anyPalm < 130 && max.turn < 16, action + ' movement discontinuity')
    assert.ok(max.held < 143, action + ' lost envelope')
  }
  assert.ok(result.metrics.heavy.hand < 45)
  assert.ok(result.metrics.parry.hand < 75)
  assert.ok(result.metrics.tug.hand < 35)
  assert.equal(result.contacts.length, 12)
  for (const { hand, gaps } of result.contacts)
    assert.ok(
      gaps.every((n) => Number.isFinite(n) && n >= 0 && n < 2),
      'finger placement on hand ' + hand,
    )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
