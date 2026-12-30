import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { tableFlips } from './table-flip.js'

export const ready = () => RAPIER.init()
const v = (...a) => new T.Vector3(...a)
function box(root, color, x, y, z, w, h, d, metalness = 0.18, r = 0.004) {
  const m = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, r),
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.29 }),
  )
  m.position.set(x, y, z)
  root.add(m)
  return m
}
function print(root, w, d, x, y, z, paint) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round((512 * d) / w)
  const g = c.getContext('2d')
  paint(g, c.height)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, toneMapped: false }))
  m.rotation.x = -Math.PI / 2
  m.position.set(x, y, z)
  root.add(m)
  return m
}
export function card(kind = 0, reverse = false) {
  const g = new T.Group(),
    s = reverse ? -1 : 1
  if (kind === 1) {
    for (let i = 0; i < 4; i++)
      box(g, 0x548fb7, 0, 0.001 * i, 0.03 * s, 0.08, 0.0008, 0.146, 0).rotation.y = 0.13 * (i - 3)
    print(g, 0.077, 0.144, 0, 0.00355, 0.03 * s, (c, h) => {
      c.fillStyle = '#adcbdd'
      c.fillRect(0, 0, 512, h)
      c.strokeStyle = '#56709c'
      for (let i = 0; i < 64; i++) {
        c.beginPath()
        c.ellipse(256, h / 2, 206, 322, i * 0.12, 0, Math.PI * 2)
        c.stroke()
      }
      c.fillStyle = '#233f70'
      c.font = 'bold 86px serif'
      c.fillText('1000', 40, 100)
      c.fillText('道具鈔', 115, h / 2)
    })
  } else if (kind > 1) {
    box(g, 0x25232b, 0, 0, s * 0.035, 0.077, 0.01, 0.152, 0.72, 0.008)
    print(g, 0.07, 0.138, 0, 0.0051, 0.035 * s, (c, h) => {
      c.fillStyle = '#12332e'
      c.fillRect(0, 0, 512, h)
      c.fillStyle = '#a9ebaf'
      c.font = 'bold 70px sans-serif'
      c.fillText('金滿樓', 140, 132)
      c.fillStyle = 'white'
      c.fillRect(66, 250, 380, 380)
      c.fillStyle = 'black'
      for (let x = 0; x < 23; x++)
        for (let z = 0; z < 23; z++)
          if (Math.sin(x * 32 + 3 * z * z) > 0) c.fillRect(84 + 15 * x, 268 + 15 * z, 15, 15)
      c.fillStyle = '#ffe3aa'
      c.fillText('PAY', 188, 830)
    })
  } else {
    box(g, 0xc99943, 0, 0, s * 0.036, 0.096, 0.0018, 0.061, 0.8)
    print(g, 0.094, 0.059, 0, 0.00096, 0.036 * s, (c, h) => {
      const bg = c.createLinearGradient(0, 0, 500, 300)
      bg.addColorStop(0, '#310812')
      bg.addColorStop(0.46, '#aa2729')
      bg.addColorStop(1, '#320406')
      c.fillStyle = bg
      c.fillRect(0, 0, 512, h)
      c.strokeStyle = '#e5ad526a'
      for (let j = 0; j < 35; j++) {
        c.beginPath()
        c.arc(520, 150, 80 + j * 7, 0, 7)
        c.stroke()
      }
      c.fillStyle = '#ffe5a0'
      c.font = 'bold 33px serif'
      c.fillText('金滿樓   •   金卡', 33, 53)
      c.font = '23px monospace'
      c.fillText('8888  1688  8888  0018', 36, 237)
      c.font = 'bold italic 21px serif'
      c.fillText('THE BILL IS MINE', 274, 294)
    })
    // Recessed contact pads. The same metal inlay catches the room lights
    // while the card turns in the cashier's close-up.
    const chip = box(g, 0xffdd8e, -0.032, 0.0013, s * 0.031, 0.014, 0.00055, 0.011, 0.48, 0.0003)
    const ink = document.createElement('canvas')
    ink.width = 256
    ink.height = 196
    const pad = ink.getContext('2d')
    const metal = pad.createLinearGradient(0, 196, 256, 0)
    for (const [x, tint] of [
      [0, '#b77537'],
      [0.33, '#fff5ce'],
      [0.65, '#eab458'],
      [1, '#fff1a2'],
    ])
      metal.addColorStop(x, tint)
    pad.fillStyle = metal
    pad.fillRect(0, 0, 256, 196)
    pad.strokeStyle = '#694522'
    pad.lineWidth = 5
    pad.beginPath()
    pad.roundRect(81, 32, 94, 132, 22)
    for (const x of [0, 256]) {
      const end = x ? 175 : 81
      for (const y of [67, 129]) {
        pad.moveTo(x, y)
        pad.lineTo(end, y)
      }
      pad.moveTo(end, 0)
      pad.lineTo(end, 74)
      pad.moveTo(end, 196)
      pad.lineTo(end, 113)
    }
    pad.stroke()
    chip.material.map = new T.CanvasTexture(ink)
    chip.material.map.colorSpace = T.SRGBColorSpace
    chip.material.color.set(0xfff8e8)
    chip.material.emissive.set(0x412109)
  }
  return g
}
export function terminal(scene) {
  const root = new T.Group()
  scene.add(root)
  root.position.set(0, 1.035, -8.125)
  box(root, 0x201c20, 0, 0.043, 0, 0.197, 0.083, 0.254, 0.3, 0.019)
  function standby(c, h, english = false) {
    c.fillStyle = '#103139'
    c.fillRect(0, 0, 512, h)
    c.fillStyle = '#cde89e'
    c.font = 'bold 54px sans-serif'
    c.textAlign = 'center'
    c.fillText(english ? 'TAP TO PAY' : '感應付款', 256, 83)
    c.font = '56px monospace'
    c.fillText('NT$ 16,880', 256, 164)
    c.lineWidth = 8
    c.strokeStyle = '#fffce6'
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(212, 265, 18 + i * 21, -1, 1)
      c.stroke()
    }
  }
  const screen = print(root, 0.164, 0.123, 0, 0.085, -0.034, standby)
  const zh = screen.material.map
  const english = zh.image.cloneNode()
  standby(english.getContext('2d'), english.height, true)
  const en = new T.CanvasTexture(english)
  en.colorSpace = zh.colorSpace
  en.anisotropy = zh.anisotropy
  box(root, 0x705943, 0, 0.082, 0, 0.189, 0.004, 0.226, 0.72)
  box(root, 0x1a191a, 0, 0.084, 0.067, 0.169, 0.002, 0.073)
  for (let i = 0; i < 12; i++)
    box(
      root,
      i % 4 === 3 ? [0xb42319, 0xd2942a, 0x137856][Math.floor(i / 4)] : 0x333033,
      ((i % 4) - 1.5) * 0.041,
      0.088,
      0.042 + Math.floor(i / 4) * 0.022,
      0.034,
      0.009,
      0.017,
    )
  const legends = print(root, 0.164, 0.066, 0, 0.09265, 0.064, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff8e5'
    c.font = 'bold 33px sans-serif'
    Array.from('123×456←789✓').forEach((text, i) => {
      c.fillText(text, (0.5 + (i % 4)) * 128, 36 + Math.floor(i / 4) * 68.69)
    })
  })
  legends.material.transparent = true
  legends.material.depthWrite = false
  box(root, 0x583322, -0.19, 0.009, 0, 0.168, 0.018, 0.15, 0.32, 0.013)
  box(root, 0x1d1a1a, 0.204, 0.043, 0, 0.137, 0.085, 0.158)
  box(root, 0x40d3ba, 0.204, 0.087, 0, 0.117, 0.004, 0.128)
  return { screen, en, zh }
}

// Short-lived rigid bodies bounce against the counter, floor, and each other.
export function physics(scene, settings) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  const objects = []
  const wall = (x, y, z, w, h, d) =>
    world.createCollider(RAPIER.ColliderDesc.cuboid(w, h, d).setTranslation(x, y, z))
  wall(0, -0.2, 0, 11, 0.2, 11)
  wall(0, 3.78, 0, 11, 0.12, 11)
  wall(0, 0.515, -8.6, 2.25, 0.515, 0.575)
  wall(-6, 1.06, 0, 0.675, 1.06, 2.125)
  for (const side of [-1, 1]) {
    wall(side * 3.75, 0.54, -3.4, 1.35, 0.54, 0.09)
    wall(side * 2.86, 0.32, -8.51, 0.36, 0.32, 0.36)
    wall(side * 3.68, 0.32, 2.139, 0.36, 0.32, 0.36)
    wall(side * 11, 2, 0, 0.075, 2, 11)
    wall(0, 2, side * 11, 11, 2, 0.075)
  }
  const tables = tableFlips(scene, world, settings)
  // Guests keep control of their movement while their legs can still kick
  // a fallen chair or scatter the crockery on the way back to the reader.
  const guests = new Map()
  const goal = v()
  function moveGuests(cast, ticks) {
    for (const p of cast) {
      const y = 0.63 + (p.flight?.height || 0)
      let body = guests.get(p)
      if (!body) {
        body = world.createRigidBody(
          RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, y, p.z),
        )
        world.createCollider(RAPIER.ColliderDesc.capsule(0.36, 0.245).setFriction(0.28), body)
        guests.set(p, body)
      }
      // Interpolate over substeps, limiting the impulse after a dropped frame.
      const from = body.translation()
      goal
        .set(p.x - from.x, y - from.y, p.z - from.z)
        .multiplyScalar(1 / ticks)
        .clampLength(0, 0.14)
        .add(from)
      body.setNextKinematicTranslation(goal)
    }
  }
  let elapsed = 0
  const spawn = (p, i) => {
    const mesh = card(i % 2)
    mesh.scale.setScalar(1.5)
    scene.add(mesh)
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(p.x, 1.22, p.z)
        .setLinvel((Math.random() - 0.5) * 3, 2.5 + Math.random(), 1.5 * Math.random() - 0.6)
        .setAngvel(v(6, 3, 7))
        .setCcdEnabled(true),
    )
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.046, 0.002, 0.038).setRestitution(0.38), body)
    objects.push({ body, mesh, age: 0 })
  }
  return {
    crash: tables.crash,
    clear() {
      for (const body of guests.values()) world.removeRigidBody(body)
      guests.clear()
      tables.clear()
      for (const o of objects) o.age = 4
      this.step(1 / 120)
      elapsed = 0
    },
    toss(p) {
      if (objects.length > 27) return
      for (let i = 0; i < 3; i++) spawn(p, i)
    },
    step(dt, cast) {
      if (!objects.length && !tables.active) return
      // Keep plates above the floor during low-FPS collisions.
      const tick = 1 / 90
      world.timestep = tick
      elapsed += Math.min(dt, 0.1)
      while (elapsed >= tick) {
        if (cast && tables.active) moveGuests(cast, Math.floor(elapsed / tick))
        world.step()
        elapsed -= tick
      }
      if (tables.active) tables.sync()
      for (let i = objects.length - 1; i >= 0; i--) {
        const o = objects[i]
        o.mesh.position.copy(o.body.translation())
        o.mesh.quaternion.copy(o.body.rotation())
        if ((o.age += dt) > 1.55) {
          world.removeRigidBody(o.body)
          scene.remove(o.mesh)
          objects.splice(i, 1)
          o.mesh.traverse((m) => {
            m.geometry?.dispose()
            m.material?.map?.dispose()
            m.material?.dispose()
          })
        }
      }
    },
  }
}
