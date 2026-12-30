import * as T from 'three'
import { skillEffects } from './skill-effects.js'
import { fightPose } from './combat-pose.js'

const { sin, cos, PI } = Math
const { clamp, smoothstep } = T.MathUtils
const v = (...args) => new T.Vector3(...args)
const tau = PI * 2

function paint(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.translate(size / 2, size / 2)
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// The ground ring shows aim. Only the overhead marker carries a 1P label.
// The cast already supplies a tight contact shadow underneath each pair of feet.
function circle(hero) {
  const map = paint(512, (c) => {
    const tone = hero ? '#ffce3c' : '#fa3621'
    const shadow = c.createRadialGradient(0, 0, 77, 0, 0, 248)
    shadow.addColorStop(0, '#2a100415')
    shadow.addColorStop(0.66, hero ? '#efa3225a' : '#ca110d41')
    shadow.addColorStop(1, '#2c0e0100')
    c.fillStyle = shadow
    c.fillRect(-256, -256, 512, 512)
    function arc(r, w, color, a = 0, b = tau) {
      c.beginPath()
      c.arc(0, 0, r, a, b)
      c.strokeStyle = color
      c.lineWidth = w
      c.stroke()
    }
    c.shadowColor = tone
    c.shadowBlur = 18
    arc(172, hero ? 25 : 20, hero ? '#783011' : '#560e0d')
    c.shadowBlur = 0
    arc(172, hero ? 17 : 13, tone)
    arc(180, 4, hero ? '#fffbd4' : '#ff9678')
    if (!hero) return
    for (let i = 0; i < 8; i++) {
      arc(194, 6, '#ffdb64', (i * PI) / 4 - 0.29, (i * PI) / 4 + 0.29)
      arc(150, 3, '#fff0b7', (i * PI) / 4 - 0.29, (i * PI) / 4 + 0.29)
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
}

function pointer() {
  const shape = new T.Shape()
  shape.moveTo(0, 0.73)
  shape.lineTo(-0.132, 0.55)
  shape.lineTo(0, 0.588)
  shape.lineTo(0.132, 0.55)
  shape.closePath()
  return new T.Mesh(
    new T.ShapeGeometry(shape).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xffda49, side: T.DoubleSide, toneMapped: false }),
  )
}

// Each strip follows the actual animated edge of the card. Taper by elapsed
// time, so a lower frame rate cannot turn a quick slap into a long ribbon.
function swipeTrail(root, hero) {
  const count = 16
  const points = Array.from({ length: count }, () => v())
  const times = new Float32Array(count)
  const pos = new T.BufferAttribute(new Float32Array(count * 9), 3).setUsage(T.DynamicDrawUsage)
  const rgba = new T.BufferAttribute(new Float32Array(count * 12), 4).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  const indices = []
  for (let i = 0; i < count - 1; i++)
    for (let j = 0; j < 2; j++) {
      const k = i * 3 + j
      indices.push(k, k + 1, k + 3, k + 1, k + 4, k + 3)
    }
  geo.setAttribute('position', pos)
  geo.setAttribute('color', rgba)
  geo.setIndex(indices)
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 5
  root.add(mesh)
  let length = 0
  return (actor, t, active, reset) => {
    if (reset) length = 0
    if (active && (length === 0 || t > times[0] + 0.005)) {
      const tip = points.pop()
      tip.set(actor.handL === actor.item.parent ? -0.046 : 0.046, 0.002, 0.006)
      actor.item.localToWorld(tip)
      points.unshift(tip)
      times.copyWithin(1, 0, count - 1)
      times[0] = t
      length = Math.min(count, length + 1)
    }
    while (length && t - times[length - 1] > 0.125) length--
    mesh.visible = length > 1
    if (!mesh.visible) return
    const origin = actor.root.position
    for (let i = 0; i < length; i++) {
      const a = points[i]
      const life = clamp(1 - (t - times[i]) / 0.125, 0, 1)
      const dx = (a.x - origin.x) * life
      const dz = (a.z - origin.z) * life
      const k = i * 3
      pos.setXYZ(k, a.x - dx * 0.35, a.y - 0.126 * life, a.z - dz * 0.35)
      pos.setXYZ(k + 1, a.x + dx * 0.018, a.y, a.z + dz * 0.018)
      pos.setXYZ(k + 2, a.x + dx * 0.24, a.y + 0.08 * life, a.z + dz * 0.24)
      rgba.setXYZW(k, 1, hero ? 0.34 : 0.04, 0, 0)
      rgba.setXYZW(k + 1, 1, hero ? 0.9 : 0.23, hero ? 0.28 : 0.075, life * 0.91)
      rgba.setXYZW(k + 2, 1, 0.89, 0.57, life * 0.05)
    }
    geo.setDrawRange(0, (length - 1) * 12)
    pos.needsUpdate = rgba.needsUpdate = true
  }
}

// Sweep a broad red sash and two gold filaments around the card arm.
// Use a continuous curve so the whole spin remains legible at 30 fps.
function flourish(root) {
  const vertices = [],
    colors = [],
    indices = []
  const bands = [
    [0.75, 0.08, 1, 0.05, 0.003, 0],
    [1.08, 0.003, 1, 0.041, 0.002, 0.92],
    [1.156, -0.035, 1, 0.64, 0.02, 0.98],
    [1.186, -0.048, 1, 0.96, 0.41, 0.91],
    [1.241, -0.066, 1, 0.27, 0.002, 0],
    [1.395, -0.083, 1, 0.3, 0.005, 0],
    [1.412, -0.107, 1, 0.67, 0.029, 0.92],
    [1.438, -0.128, 1, 0.67, 0.023, 0],
  ]
  for (let i = 0; i <= 64; i++) {
    const u = i / 64,
      a = (u - 1) * 4.87
    const fade = smoothstep(u, 0, 0.86) * (1 - smoothstep(u, 0.965, 1))
    const opening = sin(u * PI) ** 0.68
    for (const [r, h, red, green, blue, opacity] of bands) {
      const radius = 0.87 + (r - 0.87) * opening * 1.38 + 0.117 * (1 - u)
      const k = vertices.length / 3
      vertices.push(sin(a) * radius, h * opening - 0.33 * (1 - u) + 0.11 * sin(a * 1.76), cos(a) * radius)
      colors.push(red, green, blue, fade * opacity)
      const prev = k - bands.length
      if (i && k % bands.length) indices.push(prev - 1, k - 1, prev, prev, k - 1, k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geo.setIndex(indices)
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexColors: true,
    toneMapped: false,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.renderOrder = 5
  root.add(mesh)
  return mesh
}

// Sand-coloured puffs at the heels, small four-point flashes at impact.
// A single dynamic point cloud per texture keeps the cost independent of hits.
function particles(root, sparks) {
  const max = 96
  const map = paint(64, (c) => {
    if (sparks) {
      c.fillStyle = '#fff8de'
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 5 : 31
        c.lineTo(cos((i * PI) / 4) * r, sin((i * PI) / 4) * r)
      }
      c.closePath()
      c.fill()
    }
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 32)
    grad.addColorStop(0, sparks ? '#ffecac' : '#ffe1ac')
    grad.addColorStop(0.48, sparks ? '#ffad2b44' : '#f5d6a09e')
    grad.addColorStop(1, '#ffe2aa00')
    c.fillStyle = grad
    c.fillRect(-32, -32, 64, 64)
  })
  const pos = new T.BufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', pos)
  geo.setAttribute('color', color)
  const material = new T.PointsMaterial({
    map,
    size: sparks ? 0.185 : 0.36,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    toneMapped: false,
  })
  const cloud = new T.Points(geo, material)
  cloud.renderOrder = 6
  cloud.frustumCulled = false
  root.add(cloud)
  const list = Array.from({ length: max }, () => ({ p: v(), vel: v(), life: 0, ttl: 0 }))
  let cursor = 0
  function burst(p, n, height, power = 1) {
    for (let j = 0; j < n; j++) {
      const dot = list[cursor++ % max]
      const a = j * 2.4 + cursor * 0.31
      const r = power * (sparks ? 2.26 : 0.94) * (0.64 + 0.33 * sin(21.7 * cursor))
      dot.p.set(p.x + 0.065 * cos(a), height ?? (sparks ? 1.41 : 0.048), p.z + 0.065 * sin(a))
      dot.vel.set(r * cos(a), sparks ? 1.56 + sin(a * 1.7) * 1.75 : 0.53 + 0.27 * cos(a * 2.91), r * sin(a))
      dot.ttl = dot.life = (sparks ? 0.31 : 0.43) + 0.082 * cos(cursor * 3.74)
    }
  }
  function step(dt, reset) {
    let count = 0
    for (const dot of list) {
      if (reset) dot.life = 0
      if (dot.life <= 0) continue
      const k = dot.life / dot.ttl
      dot.p.addScaledVector(dot.vel, dt)
      dot.vel.y -= dt * (sparks ? 9.81 : 0.72)
      dot.life -= dt
      pos.setXYZ(count, dot.p.x, dot.p.y, dot.p.z)
      color.setXYZW(count++, 1, 1, 1, sparks ? k : k * k * 0.64)
    }
    cloud.visible = count > 0
    geo.setDrawRange(0, count)
    pos.needsUpdate = color.needsUpdate = cloud.visible
  }
  return { burst, step }
}

export function fighters(scene, people) {
  const fx = new T.Group()
  scene.add(fx)
  fx.visible = false
  const skills = skillEffects(fx, paint)
  const dust = particles(fx, false)
  const stars = particles(fx, true)
  const gold = circle(true),
    red = circle(false)
  const arrow = pointer()
  fx.add(arrow)
  const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  // A second, tighter contact shadow tracks each animated ankle. Batch
  // both shoes of every fighter in the same draw call.
  const shadowMap = paint(64, (c) => {
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 32)
    shade.addColorStop(0, '#210701b6')
    shade.addColorStop(0.58, '#21070167')
    shade.addColorStop(1, '#21070100')
    c.fillStyle = shade
    c.fillRect(-32, -32, 64, 64)
  })
  const shadows = new T.InstancedMesh(
    plane,
    new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, toneMapped: false }),
    2 * Object.keys(people).length,
  )
  shadows.frustumCulled = false
  shadows.renderOrder = 4
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const foot = new T.Object3D()
  fx.add(shadows)
  const rigs = {}
  for (const [id, actor] of Object.entries(people)) {
    if (!actor.item) continue
    const hero = id === 'player'
    const ring = new T.Mesh(plane, hero ? gold : red)
    ring.renderOrder = hero ? 3 : 2
    fx.add(ring)
    rigs[id] = {
      feet: ['LeftFoot', 'RightFoot'].map((name) => actor.root.getObjectByName(name)).filter(Boolean),
      actor,
      ring,
      trail: swipeTrail(fx, hero),
      target: v(),
      pose: fightPose(actor, id),
      stunned: false,
      dustAt: 0,
    }
  }
  let lastGame
  function update(game, dt, t, state) {
    const reduced = state.opts.reduced
    const reset = game !== lastGame || !fx.visible
    lastGame = game
    fx.visible = true
    shadows.count = 0
    for (const p of game.cast) {
      const f = rigs[p.id]
      if (!f) continue
      const { actor, ring, target } = f
      const me = p === game.p
      const side = p.id === 'dad' ? 1 : -1
      const stunned = p.stun > 0
      const spin = !stunned && p.spin > 0
      const turn = spin ? clamp(1 - p.spin / 0.56, 0, 1) : 0
      const dash = !stunned && !spin && p.dash > 0
      const stroke = stunned || spin || dash ? 0 : p.swing || 0
      const reach = stunned || spin || dash || stroke ? 0 : p.reach || 0
      const y = f.pose(p, dt, t, state, reset)
      const s = sin(y),
        c = cos(y)
      ring.position.set(p.x, me ? 0.017 : 0.012, p.z)
      const pulse = reduced ? 0 : 0.035 * sin(5 * t + p.index)
      ring.scale.setScalar((me ? 1.405 : 0.91) * (1 + pulse + (dash ? 0.12 : 0) + 0.1 * reach))
      if (me) {
        arrow.position.set(p.x, 0.022, p.z)
        arrow.rotation.y = y + PI
      }
      if (reset) {
        f.dustAt = 0
        f.stunned = false
      }
      if (!reduced) {
        if (stunned && !f.stunned) stars.burst(p, 13)
        if (dash && t >= f.dustAt) {
          dust.burst(p, 5)
          f.dustAt = t + 0.034
        }
      }
      f.stunned = stunned
      if (p.flight) {
        const { height, heavy, landed, x, z } = p.flight
        foot.position.set(p.x, 0.021, p.z)
        foot.rotation.y = Math.atan2(x, z)
        foot.scale.set(0.96 + height * 0.22, 1, heavy ? 1.87 : 1.17)
        foot.updateMatrix()
        shadows.setMatrixAt(shadows.count++, foot.matrix)
        if (!reduced && heavy && !landed && t >= f.dustAt) {
          stars.burst(p, 2, height + 0.58, 0.4)
          f.dustAt = t + 0.046
        }
      } else
        for (const bone of f.feet) {
          bone.getWorldPosition(foot.position)
          const pressure = 1 - smoothstep(foot.position.y, 0.11, 0.35)
          if (!pressure) continue
          foot.position.x += 0.054 * s
          foot.position.z += 0.054 * c
          foot.position.y = 0.02
          foot.rotation.y = y
          foot.scale.set(0.259 * pressure, 1, 0.442 * pressure)
          foot.updateMatrix()
          shadows.setMatrixAt(shadows.count++, foot.matrix)
        }
      if (spin && !reduced) {
        const ribbon = (f.ribbon ??= flourish(fx))
        ribbon.visible = true
        ribbon.rotation.y = y + side * 0.82
        actor.item.parent.getWorldPosition(target)
        ribbon.position.set(p.x, target.y, p.z)
        ribbon.material.opacity = smoothstep(turn, 0, 0.18) * (1 - smoothstep(turn, 0.78, 1))
        if (t >= f.dustAt) {
          actor.item.getWorldPosition(target)
          stars.burst(target, 2)
          f.dustAt = t + 0.046
        }
      } else if (f.ribbon) f.ribbon.visible = false
      f.trail(actor, t, !reduced && stroke > 0.088 && stroke < 0.773, reset || reduced)
    }
    skills.update(game, dt, reduced)
    shadows.instanceMatrix.needsUpdate = true
    dust.step(dt, reset || reduced)
    stars.step(dt, reset || reduced)
  }
  update.impact = skills.impact
  update.landing = (p) => {
    dust.burst(p, 22, 0.09, 3.1)
    stars.burst(p, 7, 0.22, 1.28)
  }
  update.hide = () => {
    fx.visible = false
  }
  return update
}
