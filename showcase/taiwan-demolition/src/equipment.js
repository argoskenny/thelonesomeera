import { enamel } from './finishes.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = v(0, 1, 0)
const rightAngle = Math.PI / 2
const sides = [-1, 1]
const yellow = 0xffb51a, ochre = 0xdc8611, steel = 0x627078, dark = 0x272c31, black = 0x15191e
const nickel = 0xbac6cc, orange = 0xef561c, white = 0xffffff, denim = 0x35404d
const { clamp, lerp, smoothstep } = T.MathUtils

// One shared finish atlas keeps paint, worn edges, tread, anti-slip and lettering
// together. The green and blue channels of the second map are roughness and metalness.
function finishes() {
  if (typeof document === 'undefined') return new T.MeshStandardMaterial({ vertexColors: true })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const rma = canvas.cloneNode()
  const ctx = canvas.getContext('2d')
  const surface = rma.getContext('2d')
  let seed = 873
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  for (let i = 0; i < 16; i++) {
    for (const c of [ctx, surface]) {
      c.save()
      c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
      c.beginPath()
      c.rect(0, 0, 256, 256)
      c.clip()
    }
    const metal = i === 1 || i === 9 || i === 10
    surface.fillStyle = i === 3 ? '#00285c' : metal ? (i === 1 ? '#005893' : '#00916b') : i === 2 || i === 11 ? '#00d012' : '#00862c'
    surface.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(0, 0, 256, 256)
    if (i === 3) {
      const reflections = ctx.createLinearGradient(0, 200, 44, 0)
      for (const [t, color] of [[0, '#172126'], [0.35, '#213337'], [0.4, '#34474b'], [0.6, '#364a4a'], [1, '#738782']]) {
        reflections.addColorStop(t, color)
      }
      ctx.fillStyle = reflections
      ctx.fillRect(0, 0, 256, 256)
      ctx.fillStyle = '#d2faf513'
      for (let k = 0; k < 40; k++) ctx.fillRect(rnd() * 256, 0, rnd() * 4, 256)
    }
    if (i === 4 || i === 12 || i === 14) {
      ctx.fillStyle = i === 4 ? '#ffc614' : '#f7f4dc'
      ctx.fillRect(0, 0, 256, 256)
      ctx.fillStyle = i === 4 ? '#191e22' : i === 12 ? '#cc3723' : '#b8be76'
      ctx.save()
      ctx.transform(1, 0, -0.24, 1, 0, 0)
      for (let x = -64; x < 384; x += 64) ctx.fillRect(x, 0, 32, 256)
      ctx.restore()
    }
    if ([5, 6, 8, 13, 15].includes(i)) {
      ctx.fillStyle = i === 8 ? '#ffd231' : i === 15 ? '#e6480b' : '#182023'
      ctx.fillRect(0, 0, 256, 256)
      ctx.fillStyle = i === 8 ? '#171a1b' : '#fffbe7'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (i === 8) {
        ctx.font = 'bold 135px sans-serif'
        ctx.fillText('⚠', 128, 80)
        ctx.font = '900 48px sans-serif'
        ctx.fillText('迴轉危險', 128, 192)
      } else {
        ctx.save()
        ctx.translate(128, 126)
        ctx.scale(1, i === 6 ? 1.6 : 3.2)
        ctx.font = i === 6 ? 'italic 900 110px sans-serif' : '900 58px "PingFang TC", sans-serif'
        ctx.fillText(i === 6 ? '320' : i === 13 ? '耐震重工' : '永安拆除', 0, 2, 230)
        ctx.restore()
      }
      ctx.fillStyle = i === 8 ? '#15181a' : '#feb818'
      ctx.fillRect(0, 234, 256, 12)
    }
    if (i === 7) {
      for (let y = 0; y < 256; y += 16) {
        ctx.fillStyle = '#121719'
        ctx.fillRect(0, y, 256, 14)
        ctx.fillStyle = '#374146'
        ctx.fillRect(0, y, 256, 5)
      }
    }
    if (i === 2 || i === 11) {
      ctx.fillStyle = '#20181124'
      for (let j = 0; j < 256; j += 4) ctx.fillRect(0, j, 256, 1.3)
    }
    // Scuffed enamel, grease speckling, abraded steel and darkened corners.
    if (i !== 3) {
      for (let j = 0; j < 4200; j++) {
        const x = rnd() * 256, y = rnd() * 256
        const edge = Math.min(x, y, 256 - x, 256 - y)
        const wear = i === 10 || i === 9 || edge < 8
        ctx.fillStyle = wear ? (rnd() < 0.28 ? '#8a4b267a' : '#1e100c40') : '#27190f13'
        ctx.fillRect(x, y, rnd() * (wear ? 5 : 2), rnd() * (wear ? 3 : 2))
      }
      for (let j = 0; j < 85; j++) {
        ctx.fillStyle = rnd() < 0.68 ? '#110f0d19' : '#fffbe145'
        ctx.save()
        ctx.translate(rnd() * 256, rnd() * 256)
        ctx.rotate(i === 1 ? 0 : rnd() * 2 - 1)
        ctx.fillRect(0, 0, 3 + rnd() * 42, 0.3 + rnd() * 0.9)
        ctx.restore()
      }
    }
    ctx.restore()
    surface.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const rough = new T.CanvasTexture(rma)
  return new T.MeshStandardMaterial({
    map, roughnessMap: rough, roughness: 1, metalnessMap: rough, metalness: 1, vertexColors: true,
  })
}

// Collect rigidly mounted details into one draw per moving assembly.
class Assembly {
  parts = []
  add(geometry, color, position, rotation, tile = 0) {
    const { uv, position: vertices } = geometry.attributes
    const rgb = new T.Color(color)
    const colors = new Float32Array(vertices.count * 3)
    for (let i = 0; i < vertices.count; i++) {
      rgb.toArray(colors, i * 3)
      uv.setXY(i,
        ((tile % 4) * 256 + 3 + clamp(uv.getX(i), 0, 1) * 250) / 1024,
        (768 - Math.floor(tile / 4) * 256 + 3 + clamp(uv.getY(i), 0, 1) * 250) / 1024,
      )
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (Array.isArray(rotation)) geometry.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
    else if (rotation) geometry.applyQuaternion(rotation)
    if (position) geometry.translate(...position)
    this.parts.push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  box(p, size, c, tile = 0, radius = 0, rotation) {
    this.add(radius ? new RoundedBoxGeometry(...size, 1, radius) : new T.BoxGeometry(...size), c, p, rotation, tile)
  }
  cyl(p, r, height, c, tile = 1, rotation, n = 12, top = r) {
    this.add(new T.CylinderGeometry(top, r, height, n), c, p, rotation, tile)
  }
  ellipsoid(p, size, c, tile = 0, rotation, n = 12) {
    this.add(new T.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(...size), c, p, rotation, tile)
  }
  plate(p, w, h, tile, yaw = 0, angle = 0) {
    this.add(new T.PlaneGeometry(w, h), white, p, [angle, yaw, 0], tile)
  }
  bar(from, to, width, c, tile = 0, n = 8) {
    const axis = v(...to).sub(v(...from))
    const center = v(...from).addScaledVector(axis, 0.5)
    const height = axis.length()
    const rot = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
    if (Array.isArray(width)) this.box(center, [width[0], height, width[1]], c, tile, 0, rot)
    else this.cyl(center, width, height, c, tile, rot, n)
  }
  pipe(points, radius, color = black) {
    const path = new T.CatmullRomCurve3(points.map(p => v(...p)))
    this.add(new T.TubeGeometry(path, points.length * 3, radius, 6), color, null, null, 2)
  }
  finish(parent, material) {
    const geometry = mergeGeometries(this.parts)
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    this.parts.length = 0
    return mesh
  }
}

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

const across = [0, 0, rightAngle]
const forward = [rightAngle, 0, 0]

function carrier(parent, mat) {
  const rig = group(parent)
  const s = new Assembly()
  // Two sets of rollers, reduction hubs, undercarriage and continuous track shoes.
  s.box([0, 0.57, 0], [2.5, 0.57, 2.64], dark, 9, 0.09)
  for (const sign of sides) {
    const x = 1.13 * sign
    s.box([x, 0.57, 0], [0.55, 0.78, 3.28], black, 9, 0.12)
    for (const z of [-1.58, 1.58]) {
      s.cyl([x, 0.55, z], 0.451, 0.57, dark, 9, across, 24)
      s.cyl([x + sign * 0.294, 0.55, z], 0.366, 0.035, steel, 9, across, 20)
      s.cyl([x + sign * 0.316, 0.55, z], 0.193, 0.07, dark, 1, across, 16)
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4
        s.cyl([x + sign * 0.35, 0.55 + 0.24 * Math.sin(a), z + 0.24 * Math.cos(a)], 0.026, 0.06, nickel, 1, across, 6)
      }
    }
    for (let k = -2; k <= 2; k++) {
      s.cyl([x, 0.338, k * 0.45], 0.228, 0.592, dark, 9, across)
      s.cyl([x + sign * 0.303, 0.338, k * 0.45], 0.111, 0.053, steel, 9, across)
    }
    s.box([x, 0.744, 0], [0.648, 0.207, 2.43], dark, 9)
  }
  s.cyl([0, 1.04, 0], 1.14, 0.32, dark, 9, null, 36)
  s.cyl([0, 1.116, 0], 1.17, 0.082, steel, 9, null, 36)
  s.box([0, 1.334, 0.085], [2.86, 0.302, 3.64], ochre, 0, 0.08)
  s.box([0, 1.471, 0.085], [2.86, 0.056, 3.6], dark, 9, 0.023)
  // Counterweight, engine cover, cooling louvres, stacks and handrails.
  s.box([0, 1.936, 1.45], [2.9, 1.163, 1.36], yellow, 0, 0.24)
  s.box([0, 1.993, 2.096], [2.49, 0.558, 0.147], dark, 0, 0.068)
  s.plate([0, 1.991, 2.172], 1.49, 0.469, 5)
  s.plate([0, 1.542, 2.133], 2.36, 0.094, 4)
  s.box([0.568, 2.046, 0.647], [1.691, 1.111, 1.55], yellow, 0, 0.091)
  s.box([0.316, 2.568, 1.121], [1.782, 0.18, 1.06], dark, 9, 0.055)
  s.cyl([0.83, 2.854, 1.222], 0.104, 0.494, steel, 9)
  s.cyl([0.83, 3.154, 1.222], 0.071, 0.297, dark, 9)
  s.bar([0.83, 3.281, 1.222], [0.83, 3.334, 1.418], 0.078, dark, 9)
  s.cyl([0.276, 2.861, 1.305], 0.078, 0.438, black, 2)
  s.cyl([0.276, 3.054, 1.305], 0.138, 0.123, dark, 9)
  for (const sign of sides) {
    s.plate([sign * 1.453, 1.968, 1.39], 0.863, 0.48, 6, sign * rightAngle)
    s.box([sign * 1.037, 1.977, 2.181], [0.209, 0.151, 0.036], 0xd52b21, 0, 0.014)
    s.box([1.365 * sign, 2.62, 1.592], [0.075, 0.356, 0.071], black)
    s.bar([1.365 * sign, 2.39, 0.7], [1.365 * sign, 2.773, 0.7], 0.028, black)
    s.bar([1.365 * sign, 2.773, 0.7], [1.365 * sign, 2.773, 1.61], 0.027, black)
    s.bar([1.365 * sign, 2.773, 1.61], [1.365 * sign, 2.495, 1.85], 0.028, black)
  }
  s.plate([1.417, 2.018, 0.446], 0.737, 0.691, 7, rightAngle)
  s.plate([1.418, 2.319, 0.961], 0.177, 0.177, 8, rightAngle)
  s.box([-0.786, 1.648, -0.477], [1.263, 0.383, 2.343], yellow, 0, 0.082)
  s.box([-0.865, 1.846, -1.372], [1.1, 0.271, 0.465], dark, 9, 0.034)
  for (const x of [-1.207, -0.358]) s.box([x, 1.891, -1.617], [0.19, 0.129, 0.037], 0xffedd5, 1)
  s.plate([-0.773, 1.552, -1.654], 0.977, 0.095, 4, Math.PI)
  for (const z of [0.13, -0.19, -0.51, -0.83, -1.15]) {
    s.box([-1.487, 1.487, z], [0.196, 0.081, 0.24], steel, 9)
  }
  s.finish(rig, mat)
  const cab = new Assembly()
  cab.box([-0.778, 2.534, -0.481], [1.171, 1.683, 2.07], dark, 2, 0.104)
  cab.box([-0.778, 3.357, -0.488], [1.273, 0.156, 2.184], yellow, 0, 0.071)
  cab.box([-0.778, 2.642, -0.48], [1.185, 1.278, 2.114], white, 3, 0.088)
  for (const sign of sides) {
    const x = -0.778 + 0.586 * sign
    for (const z of [-1.481, -0.26, 0.517]) cab.box([x, 2.638, z], [0.066, 1.495, 0.061], black, 2)
    cab.box([x, 2.395, -0.482], [0.067, 0.037, 2.057], dark)
    cab.box([x, 2.155, -0.397], [0.12, 0.045, 0.21], nickel, 1)
    cab.cyl([x, 3.459, -1.438], 0.097, 0.147, dark, 2, forward)
    cab.cyl([x, 3.459, -1.52], 0.08, 0.026, 0xfff5dc, 1, forward)
  }
  for (const z of [-1.32, 0.375]) cab.bar([-1.49, 1.501, z], [-1.49, 2.62, z], 0.026, yellow)
  cab.bar([-1.49, 2.62, 0.375], [-1.49, 2.62, -1.32], 0.026, yellow)
  cab.bar([-1.294, 2.03, -1.577], [-0.571, 2.704, -1.577], 0.014, black)
  cab.bar([-1.02, 2.704, -1.578], [-0.328, 2.704, -1.578], 0.016, black)
  cab.cyl([-0.767, 3.492, 0.211], 0.116, 0.117, black, 2)
  cab.cyl([-0.767, 3.609, 0.211], 0.101, 0.17, 0xff6810, 0, null, 14, 0.077)
  cab.plate([-1.369, 1.927, -0.841], 0.833, 0.187, 5, -rightAngle)
  const shell = cab.finish(rig, mat)

  const shoe = new Assembly()
  shoe.box([0, 0, 0], [0.696, 0.08, 0.2], 0x434546, 9)
  shoe.box([0, -0.054, 0], [0.695, 0.044, 0.057], steel, 9)
  const tread = shoe.finish(rig, mat)
  rig.remove(tread)
  const count = 44
  const shoes = new T.InstancedMesh(tread.geometry, mat, count * 2)
  shoes.castShadow = shoes.receiveShadow = true
  shoes.frustumCulled = false
  shoes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rig.add(shoes)
  const m = new T.Matrix4()
  const radius = 0.475, flat = 3.16, half = flat + Math.PI * radius
  let travel = 0
  function roll(speed, dt) {
    travel = (travel + speed * dt) % (half * 2)
    for (let i = 0; i < count; i++) {
      const distance = (i * 2 * half / count + travel + 2 * half) % (2 * half)
      const s = distance >= half ? -1 : 1
      const d = distance % half
      const angle = Math.max(0, (d - flat) / radius)
      const z = (Math.min(flat, d) - flat / 2 + Math.sin(angle) * radius) * s
      const y = 0.55 - s * Math.cos(angle) * radius
      m.makeRotationX(-angle - (s < 0 ? Math.PI : 0))
      shoes.setMatrixAt(i, m.setPosition(1.13, y, z))
      shoes.setMatrixAt(i + count, m.setPosition(-1.13, y, z))
    }
    shoes.instanceMatrix.needsUpdate = true
  }
  roll(0, 0)
  return { rig, shell, roll }
}

// Dynamic rods keep the hydraulic ram and chrome piston concentric across the
// whole stroke. Both endpoints are defined on the links they are bolted to.
function span(mesh, from, to) {
  mesh.position.copy(from)
  const axis = offset.subVectors(to, from)
  mesh.scale.y = Math.max(0.001, axis.length())
  mesh.quaternion.setFromUnitVectors(up, axis.normalize())
}
const offset = v()

function ram(link, from, child, to, r, mat) {
  const parts = new Assembly()
  parts.cyl([0, 0.3, 0], r, 0.6, ochre, 0)
  parts.cyl([0, 0.59, 0], r * 1.18, 0.049, dark, 9)
  parts.cyl([0, 0.79, 0], r * 0.67, 0.42, 0xdde4e6)
  parts.cyl([0, 0, 0], r * 1.1, r * 2.4, yellow, 0, across)
  parts.cyl([0, 0.995, 0], r, r * 2.4, steel, 1, across)
  const piston = parts.finish(link, mat)
  const p = v(...from), q = v(...to), dest = v()
  return () => {
    child.updateMatrix()
    span(piston, p, dest.copy(q).applyMatrix4(child.matrix))
  }
}

function hinge(a, y, z, size, width) {
  a.cyl([0, y, z], size, width, yellow, 0, across, 18)
  a.cyl([0, y, z], size * 0.63, width + 0.052, dark, 9, across, 16)
  a.cyl([0, y, z], size * 0.41, width + 0.074, nickel, 1, across, 8)
}

function excavator(rig, mat) {
  const pivot = group(rig, 0.619, 1.71, -0.722)
  const first = 5.81, second = 5.17, reach = 1.52
  const boom = group(pivot)
  const stick = group(boom, 0, 0, -first)
  const scoop = group(stick, 0, 0, -second)
  const a = new Assembly()
  a.bar([0, -0.025, 0.06], [0, 0.76, -2.146], [0.564, 0.715], yellow)
  a.bar([0, 0.77, -1.917], [0, 0.055, -first], [0.569, 0.653], yellow)
  a.bar([0, 1.056, -2.035], [0, 0.357, -first], [0.574, 0.043], ochre)
  a.box([0, 0.226, -5.448], [0.421, 0.213, 0.497], steel, 1)
  hinge(a, 0, 0, 0.36, 0.76)
  hinge(a, 0.712, -2.01, 0.386, 0.669)
  hinge(a, 0, -first, 0.345, 0.715)
  for (const s of sides) {
    a.plate([s * 0.288, 0.435, -3.67], 1.949, 0.413, 5, s * rightAngle, 0.179)
    a.plate([s * 0.288, 0.314, -0.927], 0.305, 0.31, 8, s * rightAngle, -0.36)
    for (const x of [s * 0.17, s * 0.236]) {
      a.pipe([[x, 0.414, 0.2], [x, 0.771, -0.355], [x, 1.21, -1.992],
        [x, 1.138, -2.625], [x, 0.747, -4.717], [x, 0.565, -5.647], [x, 0.18, -first - 0.15]], 0.034)
    }
    a.bar([s * 0.285, 0.932, -2.6], [s * 0.285, 0.466, -5.105], 0.022, steel, 1)
  }
  for (const z of [-2.614, -3.88, -5.046]) {
    a.box([0, 1.193 + (z + 2.614) * 0.19, z], [0.537, 0.038, 0.071], dark)
  }
  a.finish(boom, mat)
  a.bar([0, 0, 0.799], [0, 0, -second], [0.449, 0.539], yellow)
  a.bar([0, -0.262, 0.161], [0, -0.262, -second + 0.288], [0.465, 0.035], ochre)
  hinge(a, 0, 0.78, 0.267, 0.505)
  hinge(a, 0, -second, 0.274, 0.627)
  a.box([0, 0.337, -1.086], [0.29, 0.249, 0.402], yellow, 0, 0.044)
  for (const s of sides) {
    a.plate([s * 0.227, 0, -3.071], 0.911, 0.289, 4, s * rightAngle)
    a.pipe([[s * 0.164, 0.42, 0.11], [s * 0.164, 0.35, -1.832],
      [s * 0.164, 0.36, -3.819], [s * 0.164, 0.089, -4.17]], 0.034)
    a.bar([s * 0.267, 0, -4.466], [s * 0.267, 0.65, -4.812], 0.082, yellow, 0)
  }
  a.finish(stick, mat)

  // Curved steel bucket with thick side plates, wear runners and five teeth.
  const profile = [[-0.08, 0.02], [0.028, 0.46], [0.387, 0.855], [0.927, 0.893], [1.248, 0.549], [1.289, 0.025]]
  for (let i = 1; i < profile.length; i++) {
    const [z, y] = profile[i - 1], [z1, y1] = profile[i]
    a.bar([0, y, -z], [0, y1, -z1], [1.33, 0.125], steel, 9)
    for (const x of [-0.53, 0, 0.53]) {
      a.bar([x, y + 0.058, -z], [x, y1 + 0.058, -z1], [0.112, 0.094], dark, 9)
    }
  }
  const shape = new T.Shape(profile.map(([z, y]) => new T.Vector2(z, y)))
  for (const s of sides) {
    const geo = new T.ExtrudeGeometry(shape, { depth: 0.073, bevelEnabled: false })
    geo.rotateY(rightAngle)
    a.add(geo, steel, [s * 0.643 - 0.036, 0, 0], null, 9)
    a.bar([s * 0.237, 0, 0], [s * 0.237, 0.675, -0.225], [0.096, 0.281], dark, 9)
  }
  a.cyl([0, 0.675, -0.225], 0.117, 0.721, steel, 1, across)
  a.box([0, 0.067, -1.264], [1.419, 0.195, 0.181], steel, 9)
  for (let i = -2; i <= 2; i++) {
    a.cyl([i * 0.302, 0.047, -1.395], 0.046, 0.305, nickel, 1, forward, 5, 0.133)
    a.cyl([i * 0.302, 0.135, -1.276], 0.044, 0.099, dark, 1, null, 6)
  }
  a.finish(scoop, mat)
  const hydraulics = [
    ...sides.map(s => ram(pivot, [s * 0.39, -0.144, -0.82], boom, [s * 0.39, 0.72, -2.011], 0.116, mat)),
    ram(boom, [0, 1.215, -2.39], stick, [0, 0, 0.78], 0.121, mat),
    ram(stick, [0, 0.45, -1.086], scoop, [0, 0.675, -0.225], 0.102, mat),
  ]
  const delta = v(), origin = v(), joint = v(), hand = v(), centre = v()
  function pose(target, stroke, windup) {
    delta.subVectors(target, pivot.position)
    delta.x += (1 - stroke) * 1.36
    const xz = Math.max(1.4, Math.hypot(delta.x, delta.z) - (1 - stroke) * 0.74)
    const y = Math.max(-1.415, delta.y) + (1 - stroke) * 1.338 + windup * 0.861
    const alpha = Math.atan2(y, xz)
    const dist = Math.max(0.1, Math.hypot(xz, y))
    const curl = (1 - stroke) * 1.203 + stroke * clamp((12 - dist) * 0.178, 0, 0.668)
    const wristX = xz - reach * Math.cos(alpha - curl)
    const wristY = y - reach * Math.sin(alpha - curl)
    const d = clamp(Math.hypot(wristX, wristY), first - second + 0.02, first + second - 0.01)
    const a0 = Math.atan2(wristY, wristX) + Math.acos(clamp((d * d + first * first - second * second) / (2 * first * d), -1, 1))
    const a1 = -Math.acos(clamp((d * d - first * first - second * second) / (2 * first * second), -1, 1))
    pivot.rotation.y = Math.atan2(-delta.x, -delta.z)
    boom.rotation.x = a0
    stick.rotation.x = a1
    scoop.rotation.x = alpha - curl - a0 - a1
    for (const fit of hydraulics) fit()

    // The street cables follow the pose without steering the arm.
    pivot.getWorldPosition(origin)
    stick.getWorldPosition(joint)
    scoop.getWorldPosition(hand)
    scoop.localToWorld(centre.set(0, 0.38, -0.89))
    return { centre, segments: [[origin, joint, .38], [joint, hand, .30]] }
  }
  return { pivot, pose }
}

function crane(rig, mat) {
  const pivot = group(rig, 0.58, 1.687, -0.87)
  const boom = group(pivot)
  const a = new Assembly()
  // A telescopic box boom, twin leads, head sheave and hoist drum.
  a.cyl([0, 0, 0], 0.496, 1.026, steel, 9, across, 24)
  a.cyl([0, 0, 0], 0.316, 1.172, yellow, 0, across)
  for (const s of sides) {
    a.cyl([s * 0.456, 0, 0], 0.594, 0.14, yellow, 0, across, 24)
    a.cyl([s * 0.545, 0, 0], 0.132, 0.125, steel, 1, across, 8)
  }
  a.finish(pivot, mat)
  for (let i = 0; i < 4; i++) {
    const w = 0.904 - 0.144 * i, z = -1.895 - 3.88 * i
    a.box([0, 0, z], [w, w * 1.141, 4.008], i === 0 ? yellow : i === 3 ? nickel : steel, i === 0 ? 0 : 1, 0.044)
    a.box([0, 0, z - 1.84], [w + 0.092, w * 1.141 + 0.115, 0.23], i ? dark : ochre, 9, 0.039)
    for (const s of sides) {
      a.plate([s * (w / 2 + 0.004), 0, z], 2.895, w * 0.627, i === 0 ? 5 : 4, s * rightAngle)
      a.bar([s * 0.165, 0.6, -0.02], [s * 0.165, 0.403, -15.484], 0.031, dark, 9)
    }
  }
  hinge(a, 0, -15.5, 0.411, 0.701)
  a.box([0, -0.083, -15.244], [0.667, 0.693, 0.705], yellow, 0, 0.066)
  a.finish(boom, mat)
  const hydraulic = ram(pivot, [0, -0.222, -1.024], boom, [0, -0.542, -4.213], 0.169, mat)

  a.cyl([0, 0.5, 0], 0.029, 1, dark, 9)
  for (let k = 0; k < 36; k++) {
    const chainLink = new T.TorusGeometry(0.067, 0.023, 5, 8).scale(1, 0.047, 1)
    a.add(chainLink, steel, [0, (k + 0.5) / 36, 0], [0, k % 2 ? 1.43 : 0.16, 0], 9)
  }
  const cable = a.finish(pivot, mat)
  a.ellipsoid([0, 0, 0], [1.023, 1.023, 1.023], 0x53545a, 10, null, 38)
  for (const i of sides) {
    a.add(new T.TorusGeometry(1.007, 0.026, 6, 48), 0x71665b, [0, 0.162 * i, 0], forward, 9)
    a.cyl([0.088 * i, 1.08, 0], 0.089, 0.256, steel, 9)
  }
  a.cyl([0, 1, 0], 0.321, 0.181, dark, 9, null, 12, 0.237)
  a.add(new T.TorusGeometry(0.166, 0.055, 7, 14), steel, [0, 1.184, 0], null, 1)
  const ball = a.finish(pivot, mat)
  const tip = v(), delta = v()
  const origin = v(), pulley = v(), centre = v()
  function pose(target, phase, time) {
    delta.subVectors(target, pivot.position)
    const d = Math.max(1, Math.hypot(delta.x, delta.z))
    const y = Math.max(1.064 - pivot.position.y, delta.y)
    const swing = smoothstep(phase, 0.135, 0.62) - smoothstep(phase, 0.62, 1)
    const windup = Math.sin(Math.PI * clamp(phase / 0.4, 0, 1))
    const arm = Math.max(2.32, d - Math.min(d * 0.3, 3.9))
    const height = Math.max(10.25, y + 4.535)
    const arc = Math.hypot(height - y, d - arm)
    pivot.rotation.y = Math.atan2(-delta.x, -delta.z) - (1 - swing) * 0.311
    pivot.getWorldPosition(origin)
    tip.set(0, height, -arm)
    boom.rotation.x = Math.atan2(height, arm)
    boom.scale.z = Math.hypot(arm, height) / 15.5
    const contact = Math.atan2(d - arm, height - y)
    const resting = 0.081 * Math.sin(time * 1.41) - 0.131 - 0.191 * windup
    const angle = lerp(resting, contact, swing)
    const tether = Math.min(arc - (1 - swing) * 1.049, (height + pivot.position.y - 1.037) / Math.cos(angle))
    ball.position.set(0, height - tether * Math.cos(angle), -arm - Math.sin(angle) * tether)
    ball.rotation.x = angle
    ball.rotation.y = time * 0.282
    span(cable, tip, ball.position)
    hydraulic()
    pivot.localToWorld(pulley.copy(tip))
    ball.getWorldPosition(centre)
    return { centre, segments: [[origin, pulley, .43], [pulley, centre, .076]] }
  }
  return { pivot, pose }
}

function glove(a, x, y, z, left) {
  const sign = left ? -1 : 1
  a.ellipsoid([x + sign * 0.033, y, z], [0.053, 0.081, 0.064], 0xcd8348, 2, null, 16)
  a.box([x + sign * 0.076, y, z], [0.027, 0.102, 0.078], 0x543d2e, 2, 0.013)
  a.ellipsoid([x + sign * 0.032, y - 0.01, z + 0.044], [0.054, 0.075, 0.048], dark, 2)
  for (let k = 0; k < 4; k++) {
    a.box([x, y + 0.044 - k * 0.031, z - 0.032], [0.099 - k * 0.005, 0.031, 0.068], 0xab683a, 2, 0.014)
  }
  a.ellipsoid([x - sign * 0.033, y + 0.025, z + 0.024], [0.031, 0.049, 0.026], 0xc48046, 2, [0.39, 0, sign * -0.63])
}

function sledge(root, mat) {
  const a = new Assembly()
  a.cyl([0, 0.237, 0], 0.032, 0.908, 0xc67c34, 11, null, 16, 0.046)
  a.cyl([0, 0.001, 0], 0.041, 0.406, dark, 2, null, 16)
  a.cyl([0, -0.214, 0], 0.049, 0.036, yellow, 0)
  a.cyl([0, 0.201, 0], 0.042, 0.038, yellow, 0)
  a.cyl([0, 0.49, 0], 0.05, 0.151, dark, 2)
  for (let j = 0; j < 9; j++) a.cyl([0, 0.424 + j * 0.017, 0], 0.051, 0.006, steel, 9)
  a.box([0, 0.644, 0], [0.164, 0.176, 0.334], 0x515659, 9, 0.022)
  for (const s of sides) {
    a.cyl([0, 0.644, s * 0.157], 0.091, 0.103, steel, 9, forward, 8)
    a.cyl([0, 0.644, s * 0.206], 0.083, 0.039, nickel, 1, forward, 8)
    a.cyl([0, 0.644, s * 0.184], 0.093, 0.022, yellow, 0, forward, 8)
    a.plate([s * 0.083, 0.644, 0], 0.231, 0.077, 13, s * rightAngle)
  }
  a.cyl([0, 0.725, 0], 0.046, 0.025, 0xa96730, 11)
  a.box([0, 0.738, 0], [0.012, 0.006, 0.065], nickel, 1)
  glove(a, 0, 0, 0, false)
  glove(a, 0, 0.298, 0, true)
  return a.finish(root, mat)
}

function breaker(root, mat) {
  const a = new Assembly()
  const scarlet = 0xdc3918
  for (const sign of sides) {
    a.bar([sign * 0.098, 0.173, 0], [sign * 0.189, 0.125, 0], 0.032, scarlet)
    a.bar([sign * 0.189, 0.125, 0], [sign * 0.189, -0.131, 0], 0.034, dark, 2)
    a.cyl([sign * 0.189, -0.139, 0], 0.038, 0.029, black, 2)
    a.box([sign * 0.151, 0.064, 0.016], [0.023, 0.068, 0.035], yellow, 0, 0.007)
    glove(a, sign * 0.189, 0, 0, sign < 0)
  }
  a.box([0, 0.198, 0], [0.229, 0.349, 0.231], scarlet, 0, 0.047)
  a.box([0, 0.065, 0], [0.239, 0.107, 0.236], dark, 9, 0.037)
  a.box([0, 0.365, 0], [0.213, 0.081, 0.211], steel, 9, 0.013)
  a.plate([0, 0.239, 0.116], 0.188, 0.064, 13)
  for (const s of sides) {
    a.plate([0.115 * s, 0.258, 0], 0.141, 0.104, 7, s * rightAngle)
    for (const x of sides) {
      a.cyl([0.075 * x, 0.423, s * 0.075], 0.013, 0.087, nickel, 1, null, 6)
      a.cyl([0.075 * x, 0.154, s * 0.114], 0.009, 0.012, nickel, 1, forward, 6)
    }
  }
  a.cyl([0, 0.46, 0], 0.102, 0.134, steel, 1, null, 14, 0.063)
  for (let i = 0; i < 7; i++) a.cyl([0, 0.52 + i * 0.015, 0], 0.069 - i * 0.002, 0.012, dark, 2)
  a.cyl([0, 0.641, 0], 0.061, 0.078, steel, 9, null, 14)
  a.cyl([0, 0.766, 0], 0.026, 0.22, nickel, 1, null, 6)
  a.cyl([0, 0.905, 0], 0.026, 0.058, steel, 1, null, 6, 0.002)
  a.pipe([[0, 0.028, -0.091], [0, -0.03, -0.144], [0.04, -0.199, -0.21], [0.21, -0.361, -0.135]], 0.015)
  return a.finish(root, mat)
}

function worker(root, mat) {
  const body = group(root)
  const waist = group(body, 0, 0.886, 0)
  const a = new Assembly()
  a.ellipsoid([0, 0.034, 0], [0.213, 0.152, 0.155], denim, 2)
  a.cyl([0, 0.273, 0], 0.187, 0.429, orange, 2, null, 18, 0.234)
  a.ellipsoid([0, 0.429, 0], [0.272, 0.12, 0.189], orange, 2)
  a.cyl([0, 0.072, 0], 0.202, 0.077, dark, 2)
  a.box([-0.173, 0.031, 0.113], [0.145, 0.139, 0.091], 0x70503b, 11, 0.027)
  for (const s of sides) {
    a.bar([s * 0.086, 0.159, 0.178], [s * 0.126, 0.467, 0.194], [0.045, 0.018], 0xfff362)
    a.ellipsoid([s * 0.235, 0.431, 0], [0.094, 0.094, 0.089], denim, 2)
  }
  a.cyl([0, 0.177, 0], 0.206, 0.059, 0xfaff88, 0, null, 16, 0.214)
  a.box([0, 0.361, 0.206], [0.263, 0.101, 0.058], orange, 2, 0.016)
  a.plate([0, 0.361, 0.236], 0.251, 0.088, 15)
  a.cyl([0, 0.562, 0], 0.082, 0.194, 0xab6644, 2)
  a.ellipsoid([0, 0.695, -0.019], [0.129, 0.162, 0.137], 0xbc7a56, 2)
  a.ellipsoid([0, 0.731, 0.025], [0.141, 0.134, 0.128], black, 2)
  for (const s of sides) {
    a.ellipsoid([s * 0.121, 0.672, -0.031], [0.022, 0.042, 0.021], 0xbf8053)
    a.bar([s * 0.133, 0.766, -0.079], [s * 0.088, 0.549, -0.071], 0.011, dark)
  }
  a.ellipsoid([0, 0.79, 0], [0.163, 0.127, 0.172], yellow)
  a.ellipsoid([0, 0.767, -0.023], [0.174, 0.028, 0.212], yellow)
  a.ellipsoid([0, 0.796, 0], [0.061, 0.136, 0.171], yellow)
  a.cyl([0, 0.78, 0], 0.168, 0.013, white)
  a.finish(waist, mat)
  const legs = sides.map(s => {
    const leg = group(body, s * 0.117, 0.861, 0)
    a.cyl([0, -0.221, 0], 0.085, 0.451, denim, 2, null, 10, 0.113)
    a.cyl([0, -0.558, 0.026], 0.075, 0.368, denim, 2, [-0.134, 0, 0], 10, 0.093)
    a.ellipsoid([0, -0.409, 0], [0.093, 0.094, 0.101], denim, 2)
    a.cyl([0, -0.679, 0.05], 0.084, 0.192, dark, 9)
    a.box([0, -0.777, -0.008], [0.165, 0.127, 0.303], 0x44392f, 9, 0.046)
    a.box([0, -0.836, -0.008], [0.173, 0.046, 0.315], dark, 9, 0.017)
    a.finish(leg, mat)
    return leg
  })
  return { body, legs, waist }
}

function sleeves(root, mat) {
  return sides.map(sign => {
    const a = new Assembly()
    a.cyl([0, 0.505, 0], 0.084, 1.034, denim, 2, null, 12, 0.071)
    a.cyl([0, 0.58, 0], 0.083, 0.119, 0x313946, 2, null, 12, 0.076)
    a.ellipsoid([0, 0.989, 0], [0.079, 0.194, 0.079], denim, 2)
    const upper = a.finish(root, mat)
    a.cyl([0, 0.437, 0], 0.079, 0.943, 0x455265, 2, null, 14, 0.059)
    a.cyl([0, 0.614, 0], 0.075, 0.065, 0x344055, 2)
    a.cyl([0, 0.842, 0], 0.066, 0.222, black, 2)
    a.cyl([0, 0.967, 0], 0.069, 0.071, 0xde8e37, 2)
    const lower = a.finish(root, mat)
    const shoulder = v(), elbow = v(), wrist = v()
    return (third, tool, matrix, bend) => {
      wrist.set(sign * (tool ? 0.221 : 0.038), sign === -1 && !tool ? 0.289 : 0, 0.062).applyMatrix4(matrix)
      upper.visible = third
      lower.castShadow = third
      if (third) {
        shoulder.set(sign * 0.236, 1.308, -bend)
        elbow.lerpVectors(shoulder, wrist, 0.503)
        elbow.y -= 0.192
        elbow.x += sign * 0.082
        span(upper, shoulder, elbow)
      } else {
        elbow.set(sign * 0.385, -0.574, -0.091)
      }
      span(lower, elbow, wrist)
    }
  })
}

export function createEquipment(scene, camera) {
  const mat = enamel(finishes())
  const { rig, shell, roll } = carrier(scene, mat)
  const digger = excavator(rig, mat)
  const ball = crane(rig, mat)
  const hands = group(scene)
  const hammer = sledge(hands, mat)
  const breakerTool = breaker(hands, mat)
  const { body, legs, waist } = worker(hands, mat)
  const arms = sleeves(hands, mat)
  const local = v(), aim = v()
  let step = 0, previous = -1
  rig.visible = hands.visible = false
  function update({ tool, third, position, yaw, pitch, target, phase = 0, time, speed = 0, dt = 0 }) {
    let pose = null
    rig.visible = tool >= 2
    hands.visible = tool < 2
    const stroke = smoothstep(phase, 0.226, 0.62) - smoothstep(phase, 0.62, 1)
    const windup = Math.sin(Math.PI * clamp(phase / 0.41, 0, 1))
    step += speed * dt * 2.949
    if (rig.visible) {
      rig.position.copy(position)
      rig.rotation.y = yaw
      shell.visible = third
      digger.pivot.visible = tool === 2
      ball.pivot.visible = tool === 3
      if (speed !== 0) roll(speed, dt)
      if (target) {
        local.copy(target).sub(position).applyAxisAngle(up, -yaw)
      } else local.set(0, 2, -8)
      // Idle tracking damps discontinuities as the reticle crosses depth edges.
      // At impact the implement follows the actual hit, with no lag.
      const follow = previous !== tool || !dt ? 1 : 1 - Math.exp(-9 * dt) * (1 - stroke)
      aim.lerp(local, follow)
      pose = tool === 2 ? digger.pose(aim, stroke, windup) : ball.pose(aim, phase, time)
    } else {
      hammer.visible = tool === 0
      breakerTool.visible = tool === 1
      body.visible = third
      const active = tool === 0 ? hammer : breakerTool
      active.castShadow = third
      const sway = Math.min(1, Math.abs(speed) / 3)
      const kick = tool === 1 && phase > 0 ? Math.cos(phase * Math.PI * 2) : 0
      const bend = stroke * 0.172
      if (third) {
        hands.position.copy(position)
        hands.rotation.set(0, yaw, 0)
        waist.rotation.x = -0.064 - bend * 1.941 + windup * 0.142
        for (let i = 0; i < 2; i++) legs[i].rotation.x = sides[i] * (0.155 + Math.sin(step) * sway * 0.511 + bend)
        active.position.set(0.087, 1.181 + Math.sin(pitch) * 0.456, -0.451 - bend - kick * 0.037)
        active.rotation.set(
          tool ? -1.355 + pitch - 0.111 * stroke : -0.584 + pitch + 0.621 * windup - 0.986 * stroke,
          0, -0.163 * (1 - stroke),
        )
      } else {
        camera.getWorldPosition(hands.position)
        camera.getWorldQuaternion(hands.quaternion)
        const bob = Math.sin(step * 2) * sway * 0.022 + Math.sin(time * 2.456) * 0.005
        if (!tool) {
          active.position.set(0.255 - 0.202 * stroke, -0.368 + bob + 0.181 * stroke, -0.559 - 0.174 * stroke)
          active.rotation.set(-0.538 + 0.524 * windup - 0.771 * stroke, -0.132, -0.21 + 0.308 * stroke)
        } else {
          active.position.set(0.136 - 0.068 * stroke, -0.247 + bob + kick * 0.005, -0.501 - 0.066 * stroke + kick * 0.021)
          active.rotation.set(-1.382 + 0.057 * stroke + kick * 0.009, 0.064, 0.041)
        }
        active.position.x += Math.sin(step) * sway * 0.017
      }
      active.updateMatrix()
      for (const pose of arms) pose(third, tool, active.matrix, bend)
    }
    previous = tool
    return pose
  }
  return { update }
}
