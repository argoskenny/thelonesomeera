import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createModel } from './prop-models.js'
import { sew, costume } from './wardrobe.js'
import { skeletonPose } from './pose.js'
import { performer } from './performer.js'

const files = ['female-02', 'male-01', 'senior-female-01', 'male-02', 'female-01', 'senior-male-01', 'male-03']
const { sin, cos, abs, PI, max, min } = Math
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b))
const mix = T.MathUtils.lerp
const v = (...a) => new T.Vector3(...a)
const temp = v()
const palette = [
  0x96b8bf, 0xede0cf, 0xb2642c, 0xdc8b98, 0x43737c, 0x8a4677, 0x44495d, 0xaca87e, 0x598c96, 0x98443e, 0x9c755a,
  0x406886, 0xe2c19f, 0x5e7357, 0x995769, 0xea844c, 0x283c57, 0xb95835, 0x9e8b5d, 0xaebfb9,
]
const cast = [
  // body, face, trim, height multiplier, accessory
  [5, 5, 'specs', 0.993],
  [0, 0, 'bag', 1.01, 'tea'],
  [3, 3, '', 1.055, 'phone'],
  [4, 6, 'cap', 1.04],
  [6, 1, 'bag', 1.01],
  [0, 10, 'specs', 0.97, 'phone'],
  [1, 7, 'specs', 0.981],
  [4, 0, '', 0.78, 'tea'],
  [2, 2, 'specs', 1.03],
  [3, 9, 'specs', 0.987],
  [6, 3, 'cap', 1.05, 'phone'],
  [2, 8, '', 0.975],
  [0, 4, '', 1.02, 'tea'],
  [5, 11, 'cap', 1.02],
  [4, 10, 'bag', 1.065],
  [1, 3, 'bag', 0.983, 'phone'],
  [6, 1, '', 1.02],
  [2, 2, 'specs', 1.02],
  [4, 6, 'specs', 1.024, 'phone'],
  [5, 7, '', 1.007],
  // Passing pedestrians have their own styling, so the front row does
  // not appear to walk through the show while also watching it.
  [3, 11, 'bag', 1.023],
  [4, 4, 'specs', 0.97, 'phone'],
  [1, 1, '', 0.952],
  [0, 6, 'cap', 1.012],
  [2, 10, '', 1.036, 'tea'],
  [6, 5, 'specs', 1.041],
  [4, 8, 'bag', 0.941],
  [5, 3, '', 1.002],
]
const streetPalette = [0x414359, 0x50708a, 0x8f6742, 0x703743, 0x775638, 0x303749, 0x69706b, 0x48506a]
const spots = [
  [2.17, -1.95],
  [-1.81, -2.22],
  [1.36, -2.51],
  [-2.49, -1.73],
  [-1.04, -2.64],
  [2.79, -1.4],
  [0.671, -2.69],
  [-0.61, -2.15],
  [-3.07, -1.09],
  [0.045, -2.78],
  [3.31, -0.961],
  [-1.46, -3.22],
  [1.112, -3.33],
  [-2.261, -2.898],
  [2.688, -2.493],
  [-0.31, -3.64],
  [1.923, -3.052],
  [-2.973, -2.331],
  [0.442, -3.641],
  [-0.914, -3.51],
]

function contactShadow(sole = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d'),
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#0a0710e6')
  grad.addColorStop(0.416, sole ? '#110718d9' : '#11071882')
  grad.addColorStop(1, '#12071b00')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  return new T.Mesh(
    new T.PlaneGeometry(1.19, 0.76).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      color: 0x17121f,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
      opacity: sole ? 0.73 : 0.41,
    }),
  )
}

function phone() {
  const parts = []
  function add(geometry, color, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const c = new T.Color(color)
    const data = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let k = 0; k < data.count; k++) data.setXYZ(k, c.r, c.g, c.b)
    g.setAttribute('color', data)
    parts.push(g.translate(x, y, z))
  }
  add(new RoundedBoxGeometry(0.078, 0.161, 0.014, 2, 0.008), 0x3d4048, 0, 0, 0)
  add(new T.BoxGeometry(0.069, 0.149, 0.002), 0xadcfde, 0, 0, -0.007)
  add(new RoundedBoxGeometry(0.035, 0.036, 0.005, 1, 0.003), 0x8ea0a9, -0.016, 0.055, 0.007)
  for (const y of [0.048, 0.062])
    add(new T.CylinderGeometry(0.006, 0.006, 0.004, 16).rotateX(PI / 2), 0x10131b, -0.024, y, 0.01)
  add(new T.CylinderGeometry(0.004, 0.004, 0.005, 10).rotateX(PI / 2), 0xffcf73, -0.008, 0.056, 0.01)
  return new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.24, roughness: 0.33 }),
  )
}

function gratuities(scene) {
  const coin = new T.Mesh(
    new T.CylinderGeometry(0.028, 0.028, 0.006, 20),
    new T.MeshStandardMaterial({ color: 0xffbc43, metalness: 0.62, roughness: 0.22, emissive: 0x873c02 }),
  )
  const note = new T.Mesh(new T.BoxGeometry(0.175, 0.078, 0.002), new T.MeshStandardMaterial({ color: 0xf19891 }))
  const pool = Array.from({ length: 12 }, (_, i) => {
    const mesh = (i % 5 === 2 ? note : coin).clone()
    scene.add(mesh)
    mesh.visible = false
    return { mesh, from: v(), velocity: v(), t: 2 }
  })
  let index = 0
  return {
    toss(start) {
      const flight = pool[index++ % pool.length]
      const dx = 1.12 + (Math.random() - 0.5) * 0.095,
        dz = 0.6 + (Math.random() - 0.5) * 0.095
      const duration = 0.758 + 0.16 * Math.random()
      flight.t = 0
      flight.mesh.visible = true
      flight.from.copy(start)
      flight.velocity
        .set(dx - start.x, 0.071 - start.y + 4.905 * duration ** 2, dz - start.z)
        .divideScalar(duration)
    },
    move(dt) {
      for (const obj of pool) {
        if (!obj.mesh.visible) continue
        const { mesh, from, velocity } = obj,
          t = (obj.t += dt)
        mesh.position.copy(from).addScaledVector(velocity, t)
        mesh.position.y -= 4.905 * t * t
        mesh.rotation.set(18 * t, 12 * t, 8 * t)
        if (mesh.position.y < 0.068) mesh.visible = false
      }
    },
  }
}

function spectator(actor, i, items, tips, passer = false) {
  const { root, pose: p, expression, shadow } = actor
  const archetype = cast[i % cast.length],
    senior = archetype[0] === 5 || archetype[0] === 2
  const isChild = archetype[3] < 0.85,
    scale = root.scale.x
  const prop = archetype[4],
    item = prop ? items[prop].clone() : null
  if (item) root.add(item)
  const [x, z] = spots[i % spots.length],
    seed = 1.22 + i * 3.786
  const side = x > 0 ? 1 : -1
  const standYaw = Math.atan2(-x, -z)
  const walkSide = i % 2 === 0 ? 1 : -1
  const speed = senior ? 0.87 : 1.14 + 0.19 * cos(seed)
  const departure = i % 3 === 1 ? 4.97 : 5.77
  const distance = Math.hypot(departure - abs(x), 1.36)
  const sandal = !passer && i === 0 ? items.sandal : null
  if (sandal) {
    root.add(sandal)
    sandal.visible = false
    sandal.rotation.x = -PI / 2
    sandal.scale.setScalar(1.18)
  }
  let position = 1,
    travel = seed,
    elapsed = -99,
    tip = -3,
    act = '',
    pickup = -99,
    delay = 0,
    applause = 0,
    face = 0
  let yaw = standYaw,
    active = false,
    next = 0,
    start = true
  function react(e) {
    if (passer) return
    if (e.type === 'reset') {
      position = 1
      active = false
      pickup = -99
      tip = -3
      elapsed = -99
      act = ''
      start = true
      delay = 0
      applause = 0
      return
    }
    if (!active || position > 0.24) return
    if (e.type === 'miss' && e.kind === 'sandal' && sandal) pickup = 0
    if (e.type === 'tip' && tip < 0) {
      tip = 1.12
      return
    }
    if (elapsed > -0.4 && elapsed < 0.88) return
    const chance = Math.random()
    if (e.type === 'miss') {
      act =
        prop === 'phone' && chance < 0.6
          ? 'record'
          : chance < 0.32
            ? 'jumpBack'
            : chance < (e.comedy ? 0.89 : 0.52)
              ? 'laugh'
              : 'shake'
    } else if (e.type === 'hit' || e.type === 'rescue') {
      if (chance > 0.69 && e.type !== 'rescue') return
      act = prop === 'phone' ? 'record' : isChild || chance < 0.09 ? 'hop' : 'clap'
    } else return
    elapsed = -0.08 - 0.44 * Math.random()
  }
  function update(dt, t, state, frame) {
    pickup = pickup < 0 || pickup > 8.9 ? -99 : pickup + dt
    const happy = state.mood * 0.01
    const walk = passer || i >= state.crowd || (pickup > 1.9 && pickup < 5.5)
    if (!passer) {
      if (start) {
        active = !walk
        position = walk ? 1 : 0
        start = false
      }
      if (walk === active) {
        active = !walk
        delay = Math.random() * 0.34
      }
      delay -= dt
      if (delay <= 0) {
        const factor = 0.28 + 0.72 * smooth(0, 0.078, position)
        position = clamp(position + (factor * speed * dt * (walk ? 1 : -1)) / distance)
      }
      root.visible = position < 1
    } else root.visible = i - 20 < [3, 6, 8][state.quality]
    if (!root.visible) return
    elapsed += dt
    tip -= dt
    const a = elapsed,
      life = smooth(0, 0.23, a) * (1 - smooth(0.85, 1.46, a))
    const flinch = act === 'jumpBack' ? life : 0
    const laugh = act === 'laugh' ? life : 0
    const shake = act === 'shake' ? life : 0
    const hop = act === 'hop' ? life : 0
    const crouch = smooth(0.6, 1.14, pickup) * (1 - smooth(1.2, 1.73, pickup))
    const pot = smooth(0.1, 0.4, tip) * (1 - smooth(0.83, 1.12, tip))
    const pulse = sin(t * 1.4 + seed)
    const pace = passer ? 1 : smooth(0, 0.09, position)
    const step = dt * speed * pace
    travel += step / (p.stride * scale)
    if (passer) {
      const lane = (i - 20) % 4
      const u = ((t * speed + (i - 20) * 7.9 + lane * 1.44) % 23) - 11.5
      root.position.set(u * walkSide, 0, -4.58 - 0.65 * lane - (i >= 24 ? 0.27 : 0))
      yaw = PI * 0.5 * walkSide
    } else {
      // Step back from stray props. Ease into the final standing spot.
      const f = position
      root.position.set(x + f * (side * departure - x) + side * flinch * 0.188, 0, z - f * 1.36 - 0.224 * flinch)
      const heading = walk
        ? side * (PI / 2 + Math.atan2(1.36, departure - abs(x)))
        : -side * Math.atan2(departure - abs(x), 1.36)
      const goal = standYaw + (heading - standYaw) * pace
      yaw += Math.atan2(sin(goal - yaw), cos(goal - yaw)) * min(1, dt * 8)
    }
    root.rotation.y = yaw + 0.056 * pulse
    const bounce = max(0, sin(t * 13 + seed)) * hop * 0.115
    root.position.y = bounce
    // Applause takes a moment to trail off when the combo breaks.
    const inTime = state.combo >= 9 && act !== 'laugh' ? smooth(6, 13, state.combo) * (0.86 + 0.14 * pulse) : 0
    applause = T.MathUtils.damp(applause, inTime, 13, dt)
    shadow.position.set(0, 0.007 - bounce / scale, 0)
    if (sandal) {
      sandal.visible = pickup >= 1.15 && pickup < 5.6
      sandal.position.copy(p.legs[0].goal)
      sandal.position.y += 0.022 - p.legs[0].sole
      sandal.position.z += 0.047
    }
    // Defer off-beat bystanders to every second or third frame on low quality.
    if (frame % [3, 2, 1][state.quality] !== i % [3, 2, 1][state.quality] && tip < 0 && pickup < 0 && t < next)
      return
    next = t + 0.102
    p.breath = sin(t * 2.36 + seed)
    p.travel = travel
    p.pace = pace
    p.stance = 0.1 + 0.018 * cos(seed)
    p.x = 0.018 * pulse
    p.y = -laugh * 0.038 - 0.42 * crouch + 0.012 * hop
    p.z = -0.09 * crouch
    const clap =
      !passer && pace < 0.1 && !prop && tip <= 0 && crouch <= 0 ? max(act === 'clap' ? life : 0, applause) : 0
    p.bend =
      0.026 +
      senior * 0.079 +
      laugh * (0.28 + 0.073 * sin(t * 18 + seed)) -
      0.25 * flinch +
      0.861 * crouch +
      0.125 * pot
    p.yaw = 0.08 * pulse + 0.11 * shake
    p.lean = 0.034 * cos(t * 0.95 + seed) + laugh * 0.079
    p.pitch =
      0.037 +
      0.032 * pulse -
      0.072 * happy +
      smooth(0.3, 0.8, crouch) * 0.99 +
      shake * 0.23 -
      laugh * 0.22 -
      0.239 * hop
    p.turn = 0.144 * cos(t * 0.834 + seed) + shake * 0.41 * sin(t * 15) + 0.067 * life
    p.roll = 0.034 * sin(t * 0.83 + seed) + shake * 0.17
    face += (life * (laugh + clap + 0.61 * hop - 0.44 * shake) + 0.29 * happy - face) * min(1, dt * 8)
    expression.set(1 - smooth(0.01, 0.108, abs(((t + seed) % 3.17) - 1.5)), sin(t + seed), face, max(laugh, hop))
    const record = act === 'record' ? life : 0
    const sip =
      prop === 'tea' && !passer ? smooth(0.828, 0.971, sin(0.766 * t + seed)) * (1 - life) * (1 - pace) : 0
    p.pitch += 0.147 * sip
    for (let j = 0; j < 2; j++) {
      const sign = 1 - 2 * j,
        h = p.hands[j],
        d = p.directions[j],
        up = p.normals[j]
      d.set(0, 0, 0)
      const level = p.arms[j].a.at.y
      const offset = (i % 7) * 0.047
      const cycle =
        state.combo >= 9
          ? ((state.time ?? t) * PI) / (state.beat ?? 0.47) + offset
          : t * (7.19 + 0.6 * cos(seed)) + seed
      if (prop && j === 1) {
        const film = prop === 'phone'
        h.set(
          -0.112 + 0.038 * sip,
          level - (film ? 0.184 : 0.257) + 0.015 * p.breath + (film ? 0.272 * record : 0.258 * sip),
          0.303 - 0.077 * sip,
        )
        d.set(0.25, 0.77, 0.54)
        up.set(1, -0.1, 0.012)
      } else if (j === 0 && tip > 0) {
        h.set(0.176, level - 0.426 + 0.5 * sin(clamp((1.12 - tip) * 1.99) * PI * 0.69), 0.179 + pot * 0.243)
        d.set(-0.14, 0.17, 0.88)
        up.set(0, 1, 0)
      } else if (j === 0 && crouch > 0.01) {
        h.set(0.111, level - 0.44 - crouch * 0.799, 0.037 + crouch * 0.105)
        d.set(0.02, -1, 0.379)
        up.set(-1, 0, 0)
      } else if (clap > 0.03 || (life > 0.03 && (hop || flinch || laugh))) {
        const pull = max(clap, hop, flinch, laugh)
        const reach = 0.028 + 0.11 * sin(cycle) ** 2
        const chest = level - 0.146 + 0.042 * sin(cycle * 0.65 + seed)
        h.set(sign * mix(0.233, reach, pull), mix(level - 0.532, chest, pull), mix(0.12, 0.35, pull))
        if (hop || flinch) h.set(sign * mix(0.233, 0.359, pull), level - 0.555 + 0.943 * pull, 0.12 + 0.048 * pull)
        if (laugh)
          h.set(
            sign * mix(0.233, j ? 0.049 : 0.126, pull),
            level - 0.555 + (j ? 0.69 : 0.243) * pull,
            0.12 + 0.177 * pull,
          )
        // Keep the fingers aligned with the forearm while the hands
        // rise. The lower hand cradles the stomach during a laugh.
        const raise = smooth(level - 0.55, level - 0.13, h.y)
        const angle = mix(-1.17, 0.99, raise)
        d.set(-sign * (laugh && !j ? 0.87 * pull : 0.29 * raise), sin(angle), cos(angle))
        up.set(-sign, 0, 0)
      }
    }
    p.commit()
    if (item) {
      item.position
        .copy(p.arms[1].contact)
        .add(temp.set(prop === 'tea' ? 0.043 : 0.018, prop === 'tea' ? -0.036 : 0.042, 0.02))
      item.rotation.x = prop === 'tea' ? -0.09 - 0.339 * sip : 0.318 - 0.27 * record
    }
    if (tip <= 0.59 && tip + dt > 0.59) {
      temp.copy(p.arms[0].contact).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position)
      tips.toss(temp)
    }
  }
  return { react, update, canTip: () => active && position < 0.04 && tip < 0 && !passer }
}

// Ground the shoes separately from the broad, soft body shadow. All the
// contacts share a single draw. A raised shoe casts a wider, fainter patch.
function footprints(scene, source) {
  const patches = new T.InstancedMesh(source.geometry, source.material, 58)
  patches.frustumCulled = false
  patches.instanceMatrix.setUsage(T.DynamicDrawUsage)
  patches.renderOrder = 1
  scene.add(patches)
  const mat = new T.Matrix4(),
    turn = new T.Quaternion(),
    where = v(),
    size = v(),
    vertical = v(0, 1, 0)
  return (actors) => {
    let count = 0
    for (const { root, pose } of actors) {
      if (!root.visible) continue
      const scale = root.scale.x
      for (let i = 0; i < 2; i++) {
        const foot = pose.legs[i]
        const elevation = Math.max(0, root.position.y + (foot.goal.y - foot.sole) * scale)
        if (elevation > 0.21) continue
        where.copy(foot.goal)
        where.z += (foot.toe - foot.heel) * 0.5
        where.multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position)
        where.y = 0.011
        turn.setFromAxisAngle(vertical, root.rotation.y + (i ? -0.13 : 0.13))
        const fade = (1 - smooth(0.01, 0.21, elevation)) * scale
        size.set(0.265 * fade, 1, 0.63 * fade)
        patches.setMatrixAt(count++, mat.compose(where, turn, size))
      }
    }
    patches.count = count
    patches.instanceMatrix.needsUpdate = true
  }
}

export async function createPeople(scene) {
  const loader = new GLTFLoader()
  const [atlas, ...templates] = await Promise.all([
    new T.TextureLoader().loadAsync('./people/xinyi.png'),
    ...files.map((file) => loader.loadAsync('./people/' + file + '.glb')),
  ])
  atlas.colorSpace = T.SRGBColorSpace
  atlas.flipY = false
  atlas.anisotropy = 4
  const blob = contactShadow(),
    garments = new Map(),
    castShadows = footprints(scene, contactShadow(true)),
    bodies = []
  function dress(profile, i) {
    const [id, face, variant, scale] = profile
    const root = clone(templates[id].scene)
    const hero = variant === 'star'
    let mesh
    root.traverse((node) => {
      if (node.isSkinnedMesh) mesh = node
    })
    const pose = skeletonPose(root, mesh)
    const key = id + '-' + variant
    if (!garments.has(key)) garments.set(key, sew(mesh, id, variant))
    mesh.geometry = garments.get(key)
    mesh.castShadow = hero || i < 5
    mesh.receiveShadow = true
    mesh.frustumCulled = !hero
    const clothes = costume(mesh, id, atlas, face, i >= 20 ? streetPalette[i - 20] : palette[i], hero)
    if (scale < 0.85) mesh.skeleton.getBoneByName('Head').scale.multiplyScalar(1.145)
    const shadow = blob.clone()
    root.add(shadow)
    root.name = hero ? 'Ringmaster' : 'Spectator ' + i
    root.scale.setScalar(scale)
    scene.add(root)
    const actor = { root, pose, shadow, ...clothes }
    bodies.push(actor)
    return actor
  }
  const hero = performer(dress([1, 9, 'star', 1.032], 0))
  const items = { phone: phone(), tea: createModel.tea(), sandal: createModel.sandal() }
  items.tea.scale.setScalar(0.84)
  const tips = gratuities(scene)
  const actors = Array.from({ length: 28 }, (_, i) => {
    const profile = cast[i % cast.length]
    return spectator(dress(profile, i), i, items, tips, i >= 20)
  })
  let frame = 0
  return {
    hands: hero.hands,
    hip: hero.hip,
    react(e) {
      if (e.type === 'tip') {
        const available = actors.filter((a) => a.canTip())
        available[Math.floor(Math.random() * available.length)]?.react(e)
      } else {
        hero.react(e)
        actors.forEach((a) => a.react(e))
      }
    },
    update(dt, t, state) {
      frame++
      hero.update(dt, t, state)
      for (const actor of actors) actor.update(dt, t, state, frame)
      tips.move(dt)
      castShadows(bodies)
    },
  }
}
