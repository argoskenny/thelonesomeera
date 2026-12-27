import * as T from 'three'
import { ballColors, createModel, createUnicycle } from './prop-models.js'
import { createEffects } from './prop-effects.js'

const { sin, cos, min, max, random, abs, PI } = Math
const V = T.Vector3
const G = 9.81
const offset = new V(),
  axis = new V(),
  wick = new V(),
  normal = new V(),
  velocity = new V()
const still = new V()

// The player tracks a grip point. Once free, a dropped object rotates about
// its centre of mass instead. Each hull entry is a local Y and a sphere radius.
const bodies = {
  ball: { mass: 0.15, center: 0, bounce: 0.48, hull: [[0, 0.082]] },
  tea: {
    mass: 0.65,
    center: 0.04,
    bounce: 0.24,
    hull: [
      [-0.002, 0.051],
      [0.092, 0.069],
      [0.245, 0.007],
    ],
  },
  club: {
    mass: 0.31,
    center: 0.17,
    bounce: 0.45,
    hull: [
      [-0.08, 0.024],
      [0.206, 0.061],
      [0.35, 0.036],
    ],
  },
  torch: {
    mass: 0.4,
    center: 0.156,
    bounce: 0.39,
    hull: [
      [-0.08, 0.024],
      [0.25, 0.035],
      [0.34, 0.045],
    ],
  },
  melon: {
    mass: 2.5,
    center: 0,
    bounce: 0.13,
    hull: [
      [0.017, 0.144],
      [-0.017, 0.144],
    ],
  },
  sandal: {
    mass: 0.12,
    center: 0,
    bounce: 0.16,
    hull: [
      [-0.09, 0.049],
      [0.081, 0.065],
    ],
  },
  rice: { mass: 3, center: 0.041, bounce: 0.26, hull: [[0.042, 0.109]] },
  lid: { mass: 0.25, center: 0.113, bounce: 0.55, hull: [[0.115, 0.115]] },
  slice: { mass: 0.23, center: 0, bounce: 0.48, hull: [[0, 0.067]] },
  chicken: {
    mass: 0.24,
    center: 0.081,
    bounce: 0.29,
    hull: [
      [0.048, 0.095],
      [0.134, 0.095],
    ],
  },
  pineapple: {
    mass: 1,
    center: 0.07,
    bounce: 0.32,
    hull: [
      [0.043, 0.092],
      [0.11, 0.092],
      [0.258, 0.048],
    ],
  },
}

for (const body of Object.values(bodies)) {
  body.r = max(...body.hull.map((h) => h[1]))
  const reach = max(...body.hull.map(([y, r]) => abs(y - body.center) + r))
  body.moment = (reach * reach + body.r * body.r) / 3
}

function shapeKey(kind, id) {
  return kind === 'ball' ? kind + id : kind
}

// A local, short-lived trail bends along actual recorded positions. Resets on
// teleports, discontinuities and changes of prop, so a miss never draws a chord.
function trail(scene) {
  const length = 18
  const data = new T.BufferAttribute(new Float32Array(length * 6), 3).setUsage(T.DynamicDrawUsage)
  const rgba = new T.BufferAttribute(new Float32Array(length * 8), 4)
  const geo = new T.BufferGeometry()
  const indices = []
  for (let i = 0; i < length; i++) {
    for (let side = 0; side < 2; side++) rgba.setXYZW(i * 2 + side, 1, 1, 1, 1 - i / (length - 1))
    if (!i) continue
    const j = 2 * i
    indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
  }
  geo.setAttribute('position', data)
  geo.setAttribute('color', rgba)
  geo.setIndex(indices)
  const strip = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  strip.frustumCulled = false
  strip.visible = false
  scene.add(strip)
  const paths = Array.from({ length }, () => new V())
  const age = new Float32Array(length)
  let count = 0
  function clear() {
    count = 0
    strip.visible = false
  }
  function draw(p, dt, color, combo) {
    if (dt <= 0) return
    if (count && p.distanceToSquared(paths[0]) > 0.3) clear()
    count = min(length, count + 1)
    for (let i = count - 1; i >= 1; i--) {
      paths[i].copy(paths[i - 1])
      age[i] = age[i - 1] + dt
    }
    paths[0].copy(p)
    while (count > 1 && age[count - 1] > 0.119) count--
    strip.visible = count > 2
    if (!strip.visible) return
    strip.material.color.setHex(color)
    strip.material.opacity = 0.16 + min(combo, 30) * 0.005
    for (let i = 0; i < count; i++) {
      const a = paths[i],
        b = paths[min(i + 1, count - 1)]
      const nx = a.y - b.y,
        ny = b.x - a.x
      const k = (0.033 * (1 - age[i] / 0.12)) / max(0.005, Math.hypot(nx, ny))
      data.setXYZ(2 * i, a.x + nx * k, a.y + ny * k, a.z - 0.015)
      data.setXYZ(2 * i + 1, a.x - nx * k, a.y - ny * k, a.z - 0.015)
    }
    geo.setDrawRange(0, (count - 1) * 6)
    data.needsUpdate = true
  }
  return { draw, clear }
}

function setPose(model, o) {
  model.position.set(o.x, o.y, o.z)
  model.rotation.set(0, o.spin || 0, o.angle || 0, 'ZYX')
  if (o.kind === 'sandal') {
    // Present the sole on the palm, then show the straps during the flip.
    const flat = T.MathUtils.smoothstep(abs(o.vy ?? 5), 2.5, 4.05)
    model.rotation.set(-PI * 0.5 * flat, o.spin || 0, o.angle || 0, 'XYZ')
    model.position.y -= 0.025 * flat
  }
}

function fireAt(effects, model, v, strength) {
  wick.set(0, 0.354, 0).applyQuaternion(model.quaternion).multiplyScalar(model.scale.x).add(model.position)
  effects.burn(wick, v, strength)
}

function aim(b, x, y, z, t) {
  b.v.set((x - b.p.x) / t, (y - b.p.y) / t + 0.5 * G * t, (z - b.p.z) / t)
}

// Project the supporting point onto the ground normal. A club landing on its
// end has a very different angular response from the same club on its side.
function support(b) {
  const { kind, body, angle } = b
  if (kind === 'rice' || kind === 'lid') {
    const base = kind === 'rice' ? 0.091 : 0.021
    const top = kind === 'rice' ? 0.055 : 0.047
    const height = cos(angle) > 0 ? base : top
    b.arm = sin(angle) * height - Math.sign(sin(angle)) * cos(angle) * body.r
    return abs(cos(angle)) * height + abs(sin(angle)) * body.r
  }
  if (kind === 'sandal') {
    // Roll over onto the sole.
    const roll = abs(cos(b.tilt))
    b.arm = 0
    return roll * (0.142 * abs(cos(angle)) + 0.057 * abs(sin(angle))) + 0.015
  }
  let bottom = -Infinity
  for (const [y, r] of body.hull) {
    const d = y - body.center
    const depth = r - d * cos(angle)
    if (depth > bottom) {
      bottom = depth
      b.arm = -sin(angle) * d
    }
  }
  return bottom
}

function collide(a, b) {
  if (a.target > 0 || b.target > 0 || a.gone || b.gone || a.kind === 'slice' || b.kind === 'slice') return
  normal.subVectors(a.p, b.p)
  const d = normal.length(),
    r = a.body.r + b.body.r
  if (d >= r || d < 0.001) return
  normal.multiplyScalar(1 / d)
  const massSum = a.body.mass + b.body.mass
  const ra = b.body.mass / massSum,
    rb = 1 - ra
  a.p.addScaledVector(normal, ra * (r - d))
  b.p.addScaledVector(normal, -rb * (r - d))
  const approach = velocity.subVectors(a.v, b.v).dot(normal)
  if (approach >= 0) return
  const kick = -approach * (1 + min(a.body.bounce, b.body.bounce))
  a.v.addScaledVector(normal, ra * kick)
  b.v.addScaledVector(normal, -rb * kick)
  a.omega += normal.x * ra * kick * 2
  b.omega -= normal.x * rb * kick * 2
}

export function createProps(scene, onImpact = () => {}) {
  const effects = createEffects(scene)
  const { rig, tire, axle, pedals } = createUnicycle()
  rig.visible = false
  scene.add(rig)
  const pool = new Map()
  const flying = new Map()
  const falling = []
  let lift = 0,
    scorch = 0,
    scorchSide = 1,
    wheelCrash = Infinity

  function obtain(kind, id = 0) {
    const key = shapeKey(kind, id)
    if (!pool.has(key)) pool.set(key, [])
    const cache = pool.get(key)
    let model = cache.find((m) => !m.visible)
    if (!model) {
      model = cache.length ? cache[0].clone() : createModel[kind](id)
      if (kind === 'rice' && !cache.length) {
        const lid = createModel.lid()
        lid.name = 'pot-lid'
        model.add(lid)
      }
      model.traverse((child) => {
        if (child.isMesh) child.castShadow = true
      })
      cache.push(model)
      scene.add(model)
    }
    if (kind === 'rice') model.getObjectByName('pot-lid').visible = true
    model.visible = true
    model.scale.setScalar(1)
    return model
  }

  function drop(o, gag, side = 1, scatter = false) {
    const { kind, id } = o
    const body = bodies[kind]
    if (!body) return
    const model = obtain(kind, id)
    setPose(model, o)
    const b = {
      body,
      kind,
      gag,
      side,
      model,
      scatter,
      p: new V(0, body.center, 0).applyQuaternion(model.quaternion).add(model.position),
      v: new V(o.vx || 0, o.vy || 0, o.vz || 0),
      angle: o.angle || 0,
      spin: o.spin || 0,
      omega: o.omega || -side * (2 + random() * 5),
      tilt: model.rotation.x,
      age: 0,
      life: scatter ? 1.05 + random() * 0.13 : kind === 'ball' ? 1.24 : 2.3 + random() * 0.6,
      hit: false,
      gone: false,
      target: 0,
      arm: 0,
    }
    if (gag === 'bonk') {
      b.target = 0.315
      aim(b, 0.018 * side, 1.789 + lift + body.r, 0.134, b.target)
    } else if (kind === 'sandal' && !scatter) {
      b.target = 0.7
      aim(b, 2.17, 0.019, -1.95, b.target)
      b.life = 1.19
    } else if (gag === 'burn') {
      b.target = 0.246
      aim(b, side * 0.235, 0.874 + lift, 0.02, b.target)
    } else if (gag === 'slip') {
      // Land at the performer's leading shoe, inside the field of view.
      aim(b, side * 0.324, body.r, 0.245, 0.326)
    } else {
      b.v.y = T.MathUtils.clamp(b.v.y, -4.6, 3.8)
      b.v.x += side * (random() * 0.58 + 0.15)
      b.v.z += 0.31 + random() * 0.64
    }
    falling.push(b)
    return b
  }

  function impact(b) {
    b.hit = true
    if (b.scatter) return
    const { kind, gag, p, side } = b
    if (kind !== 'slice') onImpact({ kind, gag, x: p.x, y: p.y, z: p.z })
    if (kind === 'tea' || kind === 'melon' || kind === 'rice' || kind === 'chicken' || kind === 'pineapple') {
      effects.burst(p, kind)
    }
    if (kind === 'melon') {
      b.gone = true
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3 + random() * 0.6
        const chunk = drop({ kind: 'slice', x: p.x, y: p.y, z: p.z, angle: a }, '', side)
        chunk.v.set(cos(a) * (1 + random()), 1 + random() * 2.25, sin(a) * 1.25)
        chunk.omega = 4 + random() * 10
      }
    } else if (kind === 'rice') {
      b.model.getObjectByName('pot-lid').visible = false
      const lid = drop({ kind: 'lid', x: p.x, y: p.y + 0.042, z: p.z, angle: b.angle }, '', side)
      lid.v.set(-side * (0.8 + random() * 1.5), 3.6 + random() * 2, 0.41 + random() * 0.6)
      lid.omega = side * (9 + random() * 13)
    } else if (kind === 'sandal') {
      b.v.set(0, 0, 0)
      b.omega = 0
    } else if (kind === 'tea') {
      b.omega += side * 11
    }
  }

  function integrate(b, dt) {
    const { p, v, body, kind } = b
    b.age += dt
    b.life -= dt
    if (b.life <= 0 || p.z > 3.7 || abs(p.x) > 5) {
      b.gone = true
      return
    }
    p.addScaledVector(v, dt)
    p.y -= 0.5 * G * dt * dt
    v.y -= G * dt
    b.angle += b.omega * dt
    if (kind === 'sandal') b.tilt += (-PI * 0.5 - b.tilt) * min(1, dt * 9)
    else b.spin += b.omega * 0.22 * dt
    if (b.target > 0) {
      b.target -= dt
      if (b.target > 0) return
      if (b.gag === 'bonk') {
        onImpact({ kind, gag: b.gag, x: p.x, y: p.y, z: p.z })
        v.set(-b.side * (1.1 + random()), 0.82 + random() * 0.92, 0.51 + random() * 0.69)
        b.omega = b.side * (10 + random() * 8)
        return
      }
      if (b.gag === 'burn') {
        scorch = 0.98
        scorchSide = b.side
        v.set(b.side * 1.4, 0.68, 1.06)
        b.omega = -b.side * 14
        return
      }
    }
    const depth = support(b)
    const suitcase = p.x < -1.02 && p.x > -1.87 && abs(p.z - 0.04) < 0.27
    const hat = (p.x - 1.12) ** 2 + (p.z - 0.6) ** 2 < 0.033
    const ground = suitcase ? 0.266 : hat ? 0.125 : 0
    if (p.y > depth + ground) return
    p.y = depth + ground
    if (!b.hit) impact(b)
    if (b.gone) return
    const approach = v.y + b.arm * b.omega
    if (approach < 0) {
      const bounce = approach < -0.38 ? body.bounce : 0
      const impulse = (-(1 + bounce) * approach) / (1 + (b.arm * b.arm) / body.moment)
      v.y += impulse
      b.omega += (b.arm * impulse) / body.moment
    }
    const friction = Math.exp(-(kind === 'ball' ? 1.6 : 6) * dt)
    v.x *= friction
    v.z *= friction
    b.omega *= Math.exp(-5 * dt)
    if (abs(v.y) < 0.18 && kind === 'ball') b.omega = -v.x / body.r
  }

  function react(e) {
    if (e.type === 'sync') for (const b of falling) b.life = min(b.life, 0.17)
    if (e.type === 'reset') {
      for (const b of falling) b.model.visible = false
      falling.length = 0
      for (const slot of flying.values()) {
        if (slot.active) slot.model.visible = false
        slot.active = false
        slot.path.clear()
      }
      effects.clear()
      scorch = 0
      wheelCrash = Infinity
      return
    }
    if (!e.object || !bodies[e.object.kind]) return
    if (e.type === 'miss') {
      drop(e.object, e.gag, e.side)
      if (e.gag === 'trip') wheelCrash = 0
    } else if (e.type === 'scatter') {
      drop(e.object, '', e.side, true)
    } else if (e.type === 'rescue' || (e.type === 'hit' && e.grade === 'Perfect')) {
      const { x, y, z } = e.object
      effects.glints(new V(x, y, z), e.type === 'rescue' ? 0x28dfec : 0xffcc5a, e.type === 'rescue' ? 20 : 10)
    }
  }

  function update(dt, time, state, hip) {
    const { objects, quality = 1, combo = 0, lean = 0 } = state
    lift = state.lift || 0
    effects.begin(dt, time, quality)
    rig.visible = lift > 0.02
    if (rig.visible) {
      wheelCrash += dt
      const crash =
        T.MathUtils.smoothstep(wheelCrash, 0.32, 0.64) * (1 - T.MathUtils.smoothstep(wheelCrash, 0.89, 1.39))
      rig.rotation.z = -0.104 * lean + 0.78 * crash
      rig.position.set(0.36 * crash, (lift - 0.036) * cos(rig.rotation.z) + 0.036, 0.21 * crash + state.wheelZ)
      tire.rotation.z = axle.rotation.x = state.pedal - crash * 1.04
      for (let i = 0; i < 2; i++) {
        const side = 1 - 2 * i
        pedals[i].position.set(
          side * 0.15,
          -side * 0.116 * sin(axle.rotation.x),
          side * 0.116 * cos(axle.rotation.x),
        )
      }
      effects.contact(rig.position, 0.145)
    }
    for (const slot of flying.values()) slot.used = false
    for (const o of objects) {
      if (!bodies[o.kind]) continue
      const key = shapeKey(o.kind, o.id)
      let slot = flying.get(o.id)
      if (!slot) {
        slot = { path: trail(scene), last: new V() }
        flying.set(o.id, slot)
      }
      if (!slot.active || slot.key !== key) {
        if (slot.model && slot.active) slot.model.visible = false
        slot.key = key
        slot.model = obtain(o.kind, o.id)
        slot.path.clear()
        slot.last.set(o.x, o.y, o.z)
      }
      slot.active = slot.used = true
      const m = slot.model
      m.scale.setScalar(o.scale ?? 1)
      setPose(m, o)
      axis.set(0, bodies[o.kind].center, 0).applyQuaternion(m.quaternion).add(m.position)
      effects.contact(axis, bodies[o.kind].r * 1.5)
      if (o.kind === 'torch') {
        wick
          .set(0, 0.354 * m.scale.x, 0)
          .applyQuaternion(m.quaternion)
          .add(m.position)
        velocity.subVectors(wick, slot.last).multiplyScalar(dt > 0 ? 1 / dt : 0)
        if (m.scale.x > 0.46) effects.burn(wick, velocity, m.scale.x)
        slot.last.copy(wick)
      } else if (quality > 0) {
        slot.path.draw(axis, dt, o.kind === 'ball' ? ballColors[o.id] : 0xffdd99, combo)
      } else slot.path.clear()
    }
    for (const slot of flying.values()) {
      if (slot.used || !slot.active) continue
      slot.model.visible = false
      slot.active = false
      slot.path.clear()
    }
    // Substep the impacts, including collisions with objects still on the pavement.
    let remaining = min(0.15, dt)
    while (remaining > 0) {
      const h = min(remaining, 1 / 120)
      remaining -= h
      for (let i = falling.length - 1; i >= 0; i--) {
        const b = falling[i]
        if (b.gone) continue
        integrate(b, h)
        for (let j = 0; j < i; j++) collide(b, falling[j])
      }
    }
    for (let i = falling.length - 1; i >= 0; i--) {
      const b = falling[i]
      const m = b.model
      if (b.gone) {
        m.visible = false
        falling.splice(i, 1)
        continue
      }
      const k = min(1, b.life / 0.26)
      m.scale.setScalar(k)
      m.rotation.set(b.tilt, b.spin, b.angle, b.kind === 'sandal' ? 'XYZ' : 'ZYX')
      offset.set(0, b.body.center * k, 0).applyQuaternion(m.quaternion)
      m.position.copy(b.p).sub(offset)
      if (b.hit && k < 1) m.position.y -= support(b) * (1 - k)
      if (b.kind === 'torch') fireAt(effects, m, b.v, k)
      effects.contact(b.p, b.body.r * k * 1.5)
    }
    if (scorch > 0) {
      scorch -= dt
      wick.set(scorchSide * (0.166 + 0.027 * sin(23 * time)), 0, 0.111).add(hip)
      effects.burn(wick, still, min(1, scorch * 3))
    }
    effects.end()
  }
  // Create the first copy of each act's props while loading. Reuse the
  // pool during play, including at the one-minute act transitions.
  for (const kind of Object.keys(createModel)) {
    if (kind === 'ball') continue
    obtain(kind).visible = false
  }
  rig.traverse((node) => {
    if (node.isMesh) node.castShadow = true
  })
  return { react, update }
}
