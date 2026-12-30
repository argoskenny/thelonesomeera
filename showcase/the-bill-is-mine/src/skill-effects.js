import * as T from 'three'
const { PI, sin, cos } = Math
const { smoothstep, clamp } = T.MathUtils
const tau = 2 * PI

// Several curved, tapered brush strokes in a single draw. Local +Z is the
// charge direction. The tails only stretch as far as the fighter travelled.
function wake(root) {
  const xyz = [],
    rgba = [],
    indices = []
  function stroke(point, width, color) {
    const segments = 24
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const [x, y, z] = point(t)
      const w = width * Math.pow(sin(t * PI), 0.68)
      const a = smoothstep(t, 0, 0.25) * (1 - smoothstep(t, 0.81, 1))
      for (const [f, r, g, b, alpha] of color) {
        const k = xyz.length / 3
        xyz.push(x + f * w, y + f * w * 0.35, z)
        rgba.push(r, g, b, a * alpha)
        if (i && k % color.length) {
          const j = k - color.length
          indices.push(j - 1, k - 1, j, j, k - 1, k)
        }
      }
    }
  }
  const ink = [
    [-1, 0, 0.33, 0.42, 0],
    [-0.43, 0, 0.67, 0.65, 0.84],
    [0, 0.68, 1, 0.92, 1],
    [0.2, 0.1, 1, 0.91, 0.97],
    [1, 0, 0.67, 0.92, 0],
  ]
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const start = 0.29 + j * 0.046
      const depth = 1.43 + cos(j * 4.5 + sign) * 0.48 + (j === 1 ? 0.75 : 0)
      stroke(
        (t) => [
          sign * (start + 0.17 * sin(t * PI) - 0.14 * t * t),
          0.13 + 0.15 * j + 0.09 * sin(j * 3 + t * 3.4) + t * 0.35,
          0.38 - depth * (1 - t),
        ],
        j === 1 || j === 4 ? 0.125 : 0.038,
        ink,
      )
    }
    stroke((t) => [sign * (0.51 - 0.41 * t * t), 0.75 + 0.18 * t, 0.05 + 0.64 * t], 0.125, ink)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    vertexColors: true,
    side: T.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  })
  mat.forceSinglePass = true
  const streaks = new T.Mesh(geo, mat)
  streaks.renderOrder = 5
  root.add(streaks)
  return streaks
}

function ground(root, texture) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
  )
  mesh.renderOrder = 4
  root.add(mesh)
  return mesh
}

// Cast brass cash with a square opening, highlights and a bevel on both faces.
function luckyCoins(root) {
  const xyz = [],
    rgb = [],
    indices = []
  const rings = [
    [0.29, -0.11, 0x9e3907],
    [0.34, -0.11, 0xffad12],
    [0.37, -0.066, 0xc15608],
    [0.81, -0.066, 0xf7a80d],
    [0.85, -0.12, 0xfff6ae],
    [0.95, -0.12, 0xffb615],
    [1, -0.07, 0x8c2602],
    [1, 0.07, 0xde6507],
    [0.95, 0.12, 0xfff9b5],
    [0.85, 0.12, 0xffcb16],
    [0.81, 0.066, 0xcc4704],
    [0.37, 0.066, 0xffbf27],
    [0.34, 0.11, 0xfffbb6],
    [0.29, 0.11, 0xffbd23],
    [0.29, -0.11, 0xab4107],
  ]
  const tone = new T.Color()
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * tau
    for (const [radius, z, hex] of rings) {
      const r = radius < 0.4 ? radius / Math.max(Math.abs(sin(a)), Math.abs(cos(a))) : radius
      const k = xyz.length / 3
      xyz.push(cos(a) * r, sin(a) * r, z)
      tone.set(hex).multiplyScalar(0.89 + 0.36 * cos(2 * a + 1))
      rgb.push(tone.r, tone.g, tone.b)
      if (i && k % rings.length) {
        const j = k - rings.length
        indices.push(j - 1, k - 1, j, j, k - 1, k)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const coins = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
    9,
  )
  coins.frustumCulled = false
  coins.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(coins)
  return coins
}

function flash(paint, color) {
  return paint(256, (c) => {
    const halo = c.createRadialGradient(0, 0, 0, 0, 0, 108)
    halo.addColorStop(0, '#fffedc')
    halo.addColorStop(0.25, color + 'bd')
    halo.addColorStop(1, color + '00')
    c.fillStyle = halo
    c.fillRect(-128, -128, 256, 256)
    for (const [size, tint] of [
      [1, color],
      [0.76, '#fff4b7'],
      [0.5, '#ffffff'],
    ]) {
      c.fillStyle = tint
      c.beginPath()
      for (let j = 0; j < 24; j++) {
        const a = (j * PI) / 12
        const r = (j % 2 ? 20 : 84 + 33 * sin(7.35 * j)) * size
        c.lineTo(r * cos(a), r * sin(a))
      }
      c.closePath()
      c.fill()
    }
  })
}

// Three tapered brush marks in the wake of the flying body. Record positions
// after collisions so a glance off a chair actually bends the streak.
function airStreaks(root) {
  const n = 14
  const history = Array.from({ length: n }, () => new T.Vector3())
  const pos = new T.BufferAttribute(new Float32Array(n * 6 * 3), 3).setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(n * 6 * 4), 4)
  const geo = new T.BufferGeometry()
  const indices = []
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) {
      const k = i * 6 + j * 2
      const alpha = (1 - i / n) ** 1.6
      color.setXYZW(k, 1, 0.48, 0.05, alpha * 0.57)
      color.setXYZW(k + 1, 1, 0.98, 0.65, alpha)
      if (i) indices.push(k - 6, k - 5, k, k, k - 5, k + 1)
    }
  }
  geo.setAttribute('position', pos)
  geo.setAttribute('color', color)
  geo.setIndex(indices)
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  root.add(mesh)
  let last,
    next = 0,
    count = 0
  return (p, reduced) => {
    const f = p.flight
    mesh.visible = false
    if (reduced || !f?.heavy || f.landed) return
    if (last !== f) {
      last = f
      next = count = 0
    }
    if (f.age >= next) {
      const point = history.pop()
      point.set(p.x, 0.93 + f.height, p.z)
      history.unshift(point)
      next = f.age + 0.011
      count = Math.min(count + 1, n)
    }
    if (count < 2) return
    mesh.visible = true
    mat.opacity = (1 - smoothstep(f.age / f.duration, 0.47, 0.95)) * (f.fromPlayer ? 1 : 0.64)
    for (let i = 0; i < count; i++) {
      const point = history[i]
      for (let j = 0; j < 3; j++) {
        const offset = (j - 1) * (0.29 + i * 0.009)
        const width = (j === 1 ? 0.038 : 0.019) * (1 - i / count)
        const x = point.x + offset * f.z
        const y = point.y + offset + 0.078 * sin(0.37 * i + j)
        const z = point.z - offset * f.x
        const k = i * 6 + j * 2
        pos.setXYZ(k, x + width * f.z, y - width, z - width * f.x)
        pos.setXYZ(k + 1, x - width * f.z, y + width, z + width * f.x)
      }
    }
    geo.setDrawRange(0, (count - 1) * 18)
    pos.needsUpdate = true
  }
}

export function skillEffects(root, paint) {
  const dash = wake(root)
  const floor = ground(
    root,
    paint(512, (c) => {
      const g = c.createLinearGradient(0, 240, 0, -240)
      g.addColorStop(0, '#10f8e100')
      g.addColorStop(0.58, '#15fcee86')
      g.addColorStop(1, '#dbfff9')
      c.fillStyle = g
      for (let i = 0; i < 4; i++) {
        const y = -200 + 111 * i
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(138, y + 130)
        c.lineTo(0, y + 62)
        c.lineTo(-138, y + 130)
        c.closePath()
        c.fill()
      }
    }),
  )
  const ring = ground(
    root,
    paint(512, (c) => {
      const gradient = c.createRadialGradient(0, 0, 72, 0, 0, 250)
      gradient.addColorStop(0, '#ef321000')
      gradient.addColorStop(0.72, '#ff540831')
      gradient.addColorStop(0.9, '#ff9d1978')
      gradient.addColorStop(1, '#ff840000')
      c.fillStyle = gradient
      c.fillRect(-256, -256, 512, 512)
      for (let i = 0; i < 24; i++) {
        c.rotate(PI / 12)
        c.strokeStyle = i % 3 ? '#ffec89' : '#fffada'
        c.lineWidth = i % 3 ? 3 : 6
        c.beginPath()
        c.arc(0, 0, 221, 0, 0.218)
        c.stroke()
        c.fillStyle = '#fff3ae'
        c.beginPath()
        c.moveTo(183, 12)
        c.lineTo(i % 3 ? 218 : 251, 16)
        c.lineTo(182, 19)
        c.fill()
      }
    }),
  )
  const coins = luckyCoins(root)
  const streaks = new Map()
  const landing = paint(256, (c) => {
    for (let i = 0; i < 28; i++) {
      c.rotate(tau / 28)
      c.strokeStyle = i % 2 ? '#ffe388' : '#fff9d8'
      c.lineWidth = i % 3 ? 3 : 8
      c.beginPath()
      c.arc(0, 0, 89 + sin(i * 7) * 6, 0, 0.16)
      c.stroke()
      c.fillStyle = '#ffd585'
      c.beginPath()
      c.moveTo(54, 0)
      c.lineTo(90, 7)
      c.lineTo(109 + sin(i * 4) * 16, 0)
      c.fill()
    }
  })
  const dummy = new T.Object3D()
  const maps = [flash(paint, '#ff5914'), flash(paint, '#08dcca'), flash(paint, '#ffb30c')]
  const sparks = Array.from({ length: 8 }, () => {
    const spark = new T.Sprite(
      new T.SpriteMaterial({ map: maps[0], transparent: true, depthWrite: false, toneMapped: false }),
    )
    spark.visible = false
    spark.renderOrder = 7
    root.add(spark)
    return { spark, age: 1 }
  })
  const start = new T.Vector3()
  let heading = 0,
    dashTime = -2,
    spinTime = -2,
    next = 0,
    dashes = 0,
    spins = 0,
    lastPlayer
  function impact({ x, z, kind }) {
    const burst = sparks[next++ % sparks.length]
    const { spark } = burst
    spark.position.set(x, kind === 'crash' ? 0.86 : 1.29, z)
    spark.material.map = maps[kind === 'dash' ? 1 : kind === 'spin' ? 2 : 0]
    spark.material.rotation = next * 1.83
    burst.age = 0
    burst.size = kind === 'strike' ? 0.94 : kind === 'crash' ? 1.87 : 1.49
  }
  function update(game, dt, reduced) {
    const { p, stats, time } = game
    for (const other of game.cast) {
      if (!streaks.has(other.id))
        streaks.set(other.id, { draw: airStreaks(root), ring: ground(root, landing) })
      const { draw, ring } = streaks.get(other.id)
      draw(other, reduced)
      const f = other.flight
      ring.visible = !reduced && !!f?.heavy && f.landed
      if (ring.visible) {
        const t = (f.age - f.duration) / f.recovery
        ring.position.set(other.x, 0.028, other.z)
        ring.scale.setScalar(0.89 + 1.73 * (1 - (1 - t) ** 3))
        ring.material.opacity = (1 - t) ** 2
      }
    }
    if (lastPlayer !== p || reduced) {
      for (const burst of sparks) burst.age = 1
      dashTime = spinTime = -2
      dashes = reduced ? stats.dashes : 0
      spins = reduced ? stats.spins : 0
      lastPlayer = p
    }
    if (stats.dashes !== dashes) {
      dashTime = time
      dashes = stats.dashes
      heading = p.yaw
      start.set(p.x0, 0, p.z0)
    }
    if (stats.spins !== spins) {
      spinTime = time
      spins = stats.spins
    }
    const rush = (time - dashTime) / 0.46
    floor.visible = dash.visible = rush < 1 && !reduced
    if (dash.visible) {
      const d = Math.hypot(start.x - p.x, start.z - p.z)
      dash.rotation.y = heading
      dash.position.set(p.x, 0, p.z)
      dash.scale.z = clamp(d * 0.54, 0.35, 1.25)
      dash.material.opacity = 1 - smoothstep(rush, 0.42, 1)
      floor.position.set((start.x + p.x) / 2, 0.025, (start.z + p.z) / 2)
      floor.rotation.y = heading + PI
      floor.scale.set(1.28, 1, d + 0.84)
      floor.material.opacity = (1 - smoothstep(rush, 0.54, 1)) * 0.9
    }
    const sweep = (time - spinTime) / 0.86
    coins.visible = ring.visible = sweep < 1 && !reduced
    if (coins.visible) {
      const progress = 1 - (1 - sweep) ** 3
      ring.position.set(p.x, 0.024, p.z)
      ring.rotation.y = progress * 1.35
      ring.scale.setScalar(0.6 + 3.72 * progress)
      ring.material.opacity = smoothstep(sweep, 0, 0.16) * (1 - smoothstep(sweep, 0.32, 0.88))
      for (let i = 0; i < coins.count; i++) {
        const angle = tau * (i / coins.count + 0.7 * progress)
        const radius = 0.49 + progress * (1.04 + 0.26 * cos(i * 5)) + sweep * 0.43
        dummy.position.set(
          p.x + radius * sin(angle),
          0.61 + sin(sweep * PI) * (0.61 + 0.5 * cos(i * 7.64)) + 0.24 * sin(angle),
          p.z + radius * cos(angle),
        )
        dummy.rotation.set(0.54 + i * 5.7 + sweep * 5.2, i + sweep * 5.3, angle)
        dummy.scale.setScalar(
          (0.089 + 0.027 * cos(3 * i)) * smoothstep(sweep, 0, 0.17) * (1 - smoothstep(sweep, 0.61, 1)),
        )
        dummy.updateMatrix()
        coins.setMatrixAt(i, dummy.matrix)
      }
      coins.instanceMatrix.needsUpdate = true
    }
    for (const burst of sparks) {
      const { spark, age, size } = burst
      spark.visible = age < 1
      if (!spark.visible) continue
      burst.age += dt / 0.25
      spark.scale.setScalar(size * (0.63 + 0.64 * smoothstep(age, 0, 0.34)))
      spark.material.opacity = 1 - smoothstep(age, 0.22, 0.99)
      spark.material.rotation += dt * 1.36
    }
  }
  return { impact, update }
}
