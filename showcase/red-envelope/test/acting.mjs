// Repeat the same lines and exchange at a fixed clock and measure the
// animated skin (rather than a wrist centre or a static bind pose).
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const output = process.env.SHOTS || '/private/tmp/red-acting'
await mkdir(output, { recursive: true })
const errors = []
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 }, locale: 'zh-TW' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-450))
  })
  await page.route('**/src/main.js*', (r) => r.fulfill({ body: '', contentType: 'application/javascript' }))
  await page.goto('http://127.0.0.1:4289/')
  await page.exposeFunction('saveImage', (name, jpeg) =>
    writeFile(output + '/' + name + '.jpg', Buffer.from(jpeg, 'base64')),
  )
  const metrics = await page.evaluate(
    async (level) => {
      const { Stage } = await import('/src/stage.js')
      const { Fight, seeded } = await import('/src/fight.js')
      const { readSpeech, quiet } = await import('/src/performance.js')
      const ctx = new OfflineAudioContext(1, 1, 48000)
      const stage = new Stage()
      const canvas = document.querySelector('#game')
      await stage.init(canvas, 2, level)
      const actors = stage.cast.slice(0, 2),
        cam = stage.camera
      const strip = document.createElement('canvas')
      const g = strip.getContext('2d')
      strip.width = 1440
      strip.height = 720
      const show = (n, center, offset, focus) => {
        cam.position.copy(center).add(offset)
        cam.lookAt(center)
        cam.updateMatrixWorld()
        stage.room.setCamera?.(cam)
        stage.post.draw(stage.scene, cam, offset.length() + focus, true)
        g.drawImage(canvas, 0, 0, canvas.width, canvas.height, 480 * (n % 3), 360 * Math.floor(n / 3), 480, 360)
      }
      const save = (name) => window.saveImage(name, strip.toDataURL('image/jpeg', 0.969).split(',')[1])
      const makeFight = () => {
        stage.reset()
        const f = new Fight(level, seeded(467))
        f.p[0].x = -0.53
        f.p[1].x = 0.53
        return f
      }
      const faces = {}
      for (let j = 0; j < 2; j++) {
        const f = makeFight(),
          actor = actors[j],
          role = actor.root.name
        const { track, rate } = j ? stage.opponent.voice : { track: 0, rate: 1 }
        const audio = await ctx.decodeAudioData(
          await (await fetch('./audio/' + (track ? 'aunt' : 'uncle') + '.mp3')).arrayBuffer(),
        )
        const skull = actor.root.getObjectByName('thorax').children.find((o) => o.isGroup)
        const eyes = actor.root.getObjectByName('eyelids and brows')
        const lips = actor.root.getObjectByName('articulated lips')
        const face = actor.root.getObjectByName('facial skin')
        for (const part of [face, eyes, lips])
          for (const list of Object.values(part.geometry.morphAttributes))
            if (list.some((a) => !a.array.every(Number.isFinite)))
              throw new Error('Non-finite expression ' + part.name)
        const order = j ? [4, 21, 39, 64, 99, 135] : [5, 23, 48, 85, 102, 113]
        const trace = []
        for (let n = 0; n <= 149; n++) {
          const t = (n * rate) / 60
          const signal = j && t > 2.08 ? quiet : readSpeech(audio, (j ? (track ? 13.485 : 12.985) : 0.185) + t)
          stage.draw(f, n / 60, 1 / 60, false, false, j, signal)
          const [grin, open, round] = lips.morphTargetInfluences
          const [blink, , arch] = eyes.morphTargetInfluences
          trace.push({ grin, open, round, blink, arch })
          const index = order.indexOf(n)
          if (index < 0) continue
          const q = skull.getWorldQuaternion(cam.quaternion.clone())
          const at = actor.headPoint.clone()
          const offset = at
            .clone()
            .set((j ? 1 : -1) * (0.056 + 0.43 * (index / 5) ** 2), 0.01, 0.459 - 0.275 * (index / 5) ** 2)
            .applyQuaternion(q)
          actors[1 - j].root.visible = false
          show(index, at, offset, -0.078)
          actors[1 - j].root.visible = true
        }
        const high = (key) => Math.max(...trace.map((o) => o[key]))
        faces[role] = {
          blink: high('blink'),
          open: high('open'),
          round: high('round'),
          relaxed: trace.at(-1).open,
          arch: high('arch'),
        }
        await save(role + '-speaking')
      }
      stage.packet.visible = true
      const hands = actors.map((a) => a.root.getObjectsByProperty('name', 'articulated hand')[0])
      const digits = hands.map((m) => {
        const ids = m.geometry.attributes.skinIndex
        return Array.from({ length: ids.count }, (_, k) => k).filter((k) => ids.getX(k) > 0 && ids.getX(k) <= 15)
      })
      const inverse = cam.matrix.clone(),
        point = cam.position.clone()
      // The front and back are corresponding grid surfaces. Use the two
      // actual triangles of each cell after flex, and the reverse flap's
      // inclined triangles where a thumb can touch the fold.
      const [box, flap] = stage.packet.children.map((m) => m.geometry)
      const start = box.index.getX(box.groups[1].start)
      const { width, height, widthSegments: nx, heightSegments: ny, depth } = box.parameters
      function surfaceZ(x, y, thumb) {
        const u = Math.max(0, Math.min(nx - 0.00001, (x / width + 0.5) * nx))
        const v = Math.max(0, Math.min(ny - 0.00001, (0.5 - y / height) * ny))
        const i = start + Math.floor(v) * (nx + 1) + Math.floor(u)
        const a = u % 1,
          b = v % 1
        const p = box.attributes.position
        let z =
          a + b <= 1
            ? p.getZ(i) * (1 - a - b) + p.getZ(i + 1) * a + p.getZ(i + nx + 1) * b
            : p.getZ(i + nx + 2) * (a + b - 1) + p.getZ(i + 1) * (1 - b) + p.getZ(i + nx + 1) * (1 - a)
        if (!thumb) return z
        z -= depth
        if (y < 0.0809) return z
        const points = flap.attributes.position
        for (let t = 0; t < flap.index.count; t += 3) {
          const i = flap.index.getX(t),
            j = flap.index.getX(t + 1),
            k = flap.index.getX(t + 2)
          const px = points.getX(i),
            py = points.getY(i)
          const dx = points.getX(j) - px,
            dy = points.getY(j) - py,
            ex = points.getX(k) - px,
            ey = points.getY(k) - py
          const det = dx * ey - dy * ex
          const s = ((x - px) * ey - (y - py) * ex) / det,
            w = (dx * (y - py) - dy * (x - px)) / det
          if (s >= 0 && w >= 0 && s + w <= 1)
            return Math.min(z, points.getZ(i) * (1 - s - w) + points.getZ(j) * s + points.getZ(k) * w)
        }
        return z
      }
      function gaps(h, i) {
        inverse.copy(stage.packet.matrixWorld).invert().multiply(h.matrixWorld)
        const dist = Array(5).fill(1)
        for (const k of digits[i]) {
          const finger = Math.floor((h.geometry.attributes.skinIndex.getX(k) - 1) / 3)
          h.getVertexPosition(k, point).applyMatrix4(inverse)
          if (Math.abs(point.x) > 0.0715 || Math.abs(point.y) > 0.125) continue
          const d = stage.packet.scale.x * (point.z - surfaceZ(point.x, point.y, finger === 4))
          dist[finger] = Math.min(dist[finger], finger === 4 ? -d : d)
        }
        return dist.map((d) => (d === 1 ? null : Math.round(d * 100000) / 100))
      }
      const contact = {}
      for (const fps of [60, 30, 120])
        for (const [name, frames] of Object.entries({
          pass: [10, 19, 24, 29, 36, 50],
          receive: [8, 21, 24, 27, 30, 48],
          heavy: [37, 48, 55, 63, 72, 85],
          title: [1, 21, 36, 52, 73, 91],
          guard: [9, 13, 21, 30, 42, 50],
          tug: [13, 26, 38, 57, 71, 91],
          idle: [0, 21, 39, 66, 85, 115],
        })) {
          if (fps !== 60 && !['pass', 'heavy', 'receive'].includes(name)) continue
          const f = makeFight(),
            records = []
          let clock = 0
          if (name === 'guard' || name === 'receive') f.owner = 1
          for (let n = 0; n <= frames.at(-1); n += 60 / fps) {
            for (let k = 0; k < 120 / fps; k++) {
              const a = {},
                b = {}
              if (n + k / 2 === 12) {
                if (name === 'pass' || name === 'tug') a.press = a.release = true
                if (name === 'guard' || name === 'tug' || name === 'receive') b.press = b.release = true
                if (name === 'heavy') a.press = true
              }
              if (name === 'heavy' && n + k / 2 === 45) a.release = true
              if (name === 'guard') a.guard = n >= 9 && n <= 34
              f.step(1 / 120, a, b)
              clock += (f.slow > 0 ? 0.3 : 1) / 120
            }
            stage.draw(f, clock, (f.slow > 0 ? 0.3 : 1) / fps, name === 'title')
            const index = fps === 60 ? frames.indexOf(n) : -1
            const owner = f.owner
            const local = actors.map((a) =>
              stage.packet
                .worldToLocal(a.primary.clone())
                .toArray()
                .map((v) => Math.round(v * 1000)),
            )
            records.push({
              n,
              owner,
              local,
              gaps: hands.map(gaps),
              angles: hands.map((h) => [1, 4, 7, 10, 13].map((i) => +h.skeleton.bones[i].rotation.y.toFixed(3))),
            })
            if (index < 0) continue
            const at = stage.center
              .clone()
              .setY(1.139)
              .add(point.set(0, 0, 0.155))
            if (name === 'idle') at.lerp(actors[1].primary, 0.69)
            show(index, at, point.set(0.14, 0.078, name === 'idle' ? 0.509 : 0.844), 0)
          }
          contact[fps === 60 ? name : name + '-' + fps] = records
          if (fps === 60) await save(name + '-hands')
        }
      return { faces, contact }
    },
    Number(process.env.LEVEL ?? 2),
  )
  await writeFile(output + '/acting.json', JSON.stringify(metrics))
  console.log(metrics.faces)
  for (const [role, data] of Object.entries(metrics.faces)) {
    assert.ok(data.blink > 0.97 && data.open > 0.57 && data.round > 0.05 && data.relaxed < 0.25, role)
  }
  for (const [name, records] of Object.entries(metrics.contact)) {
    const transfer = ['pass', 'heavy', 'receive'].includes(name.split('-')[0])
    assert.equal(records[0].owner !== records.at(-1).owner, transfer, name + ' ownership')
    for (const { n, owner, gaps } of records) {
      const frame = name + ' frame ' + n + ': ' + JSON.stringify(gaps)
      assert.ok(
        gaps[owner].every((d) => d !== null && d <= 2.6),
        'lost grip ' + frame,
      )
      assert.ok(
        gaps.flat().every((d) => d === null || d >= 0),
        'clipped through paper ' + frame,
      )
    }
    const fingerGaps = records.map((r) => r.gaps[r.owner])
    const thumb = fingerGaps.map((row) => row[4]).filter((n) => n !== null)
    console.log(
      name,
      'thumb range (mm)',
      Math.min(...thumb),
      Math.max(...thumb),
      'frames outside packet',
      records.length - thumb.length,
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
