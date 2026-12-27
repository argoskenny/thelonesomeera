import * as T from 'three'
import { blendNormals, eyeShapes, oralSurface, skinShapes } from './expressions.js'
import { eyelids, facialPerformance } from './performance.js'
import { sandal } from './sandals.js'
import { wristwear } from './jewellery.js'
import { fabric, finishOutfit } from './outfits.js'
import { opponents } from './roster.js'
import { hairStyle } from './hair.js'
import { structure, skinTone } from './portrait.js'
import { dressSpine } from './spine.js'
import { skinFinish } from './surface.js'
import { Footwork } from './footwork.js'
import { createHand, palmScale, wristDepth, wristRadius, wristSegments } from './hands.js'
import { Follow, Turn } from './motion.js'

// Geometry in tailoring centimetres. One indexed mesh per moving part, including
// all the little things (hair, hems, earrings, knuckles). No object per curl.
const { PI, sin, cos, sqrt, abs, exp } = Math
const tau = 2 * PI
const V = (...p) => new T.Vector3(...p)
const sat = (x) => Math.min(1, Math.max(0, x))
const lerp = (a, b, k) => a + (b - a) * k
const bell = (v) => exp(-v * v)
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
const wave = (x, from, to) => smooth((x - from) / (to - from))
const pulse = (p, a, b, c, d) => wave(p, a, b) * wave(p, d, c)
const palettes = new Map()
function rgb(hex) {
  if (!palettes.has(hex)) palettes.set(hex, new T.Color(hex))
  return palettes.get(hex)
}
function mix(a, b, x) {
  return rgb(a).clone().lerp(rgb(b), x)
}
function noise(seed) {
  let n = seed
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Fine woven jacquard, cached once. The normal variation is deliberately
// subdued so the fighters stay legible at the widest camera angle.
let weave
function cotton() {
  if (weave) return weave
  const n = 128,
    pixels = new Uint8Array(n * n * 4),
    rng = noise(752)
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = (i / n) | 0,
      f = sin(x * PI * 0.5 + sin(y * PI * 0.5))
    const ny = sin(y * PI * 0.5 + cos(x * PI))
    pixels.set([128 + f * 44 + rng() * 16, 128 + ny * 39 - rng() * 16, 235, 255], i * 4)
  }
  const tex = new T.DataTexture(pixels, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.repeat.set(5, 5)
  tex.needsUpdate = true
  weave = new T.MeshStandardMaterial({
    normalMap: tex,
    normalScale: new T.Vector2(0.45, 0.45),
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.88,
  })
  return weave
}
const matte = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.73 })
const complexionMaterial = skinFinish(matte)
let brocade
function flowers() {
  if (brocade) return brocade
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d'),
    rand = noise(753)
  ctx.fillStyle = '#145561'
  ctx.fillRect(0, 0, 512, 512)
  const petals = ['#f1806c', '#f9ead4', '#fbb13c', '#ec6371', '#fff1cd']
  for (let i = 0; i < 100; i++) {
    const x = ((i % 10) + rand() * 0.8) * 51.2
    const y = (Math.floor(i / 10) + rand() * 0.8) * 51.2
    const r = 4 + rand() ** 2 * 11,
      phase = rand() * tau
    const hue = petals[Math.floor(rand() * petals.length)]
    for (let dx of [-512, 0, 512])
      for (let dy of [-512, 0, 512]) {
        ctx.save()
        ctx.translate(x + dx, y + dy)
        ctx.rotate(phase)
        for (let j = 0; j < 3; j++) {
          ctx.fillStyle = ['#73a48a', '#669578', '#36695d'][j]
          ctx.beginPath()
          ctx.ellipse(2 * r, 0, r, 0.37 * r, -0.55, 0, tau)
          ctx.fill()
          ctx.rotate(1.2)
        }
        for (let j = 0; j < 6; j++) {
          ctx.fillStyle = hue
          ctx.beginPath()
          ctx.ellipse(r * 0.73, 0, r * 0.75, r * 0.46, 0.18, 0, tau)
          ctx.fill()
          ctx.rotate(PI / 3)
        }
        ctx.fillStyle = '#ae393c'
        ctx.beginPath()
        ctx.arc(0, 0, 0.49 * r, 0, tau)
        ctx.fill()
        ctx.fillStyle = '#ffcf63'
        ctx.beginPath()
        ctx.arc(0.12 * r, 0, 0.31 * r, 0, tau)
        ctx.fill()
        ctx.restore()
      }
  }
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  brocade = new T.MeshStandardMaterial({
    map: tex,
    normalMap: cotton().normalMap,
    normalScale: new T.Vector2(0.44, 0.44),
    vertexColors: true,
    roughness: 0.85,
    side: T.DoubleSide,
  })
  return brocade
}

// Interpolate a tailor's cross-section table (height, half width, half depth,
// forward displacement). Clamp at the ends to preserve cuffs and waistbands.
function section(rows, y) {
  let i = 0
  while (i < rows.length - 2 && y > rows[i + 1][0]) i++
  const a = rows[i],
    b = rows[i + 1]
  const k = sat((y - a[0]) / (b[0] - a[0]))
  const out = []
  for (let j = 1; j <= 3; j++) {
    const l = rows[i - 1] || a,
      r = rows[i + 2] || b
    const slope = (p, q) => (((q[j] || 0) - (p[j] || 0)) / (q[0] - p[0])) * (b[0] - a[0])
    out.push(lerp(a[j] || 0, b[j] || 0, smooth(k)) + k * (1 - k) * ((1 - k) * slope(l, b) - k * slope(a, r)))
  }
  return out
}

class Parts {
  constructor(hero) {
    this.hero = hero
    this.xyz = []
    this.clr = []
    this.uv = []
    this.idx = []
    this.seams = []
  }
  patch(cols, rows, shape, color, closed = false) {
    const base = this.xyz.length / 3,
      stride = cols + 1
    for (let j = 0; j <= rows; j++) {
      if (closed) this.seams.push(base + stride * j, base + stride * j + cols)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows
        const [x, y, z, col = color, su = u, sv = v] = shape(u, v)
        const c = typeof col === 'object' ? col : rgb(col)
        this.xyz.push(x, y, z)
        this.clr.push(c.r, c.g, c.b)
        this.uv.push(su, sv)
        if (i && j) {
          const b = base + j * stride + i
          this.idx.push(b - stride - 1, b - stride, b, b - stride - 1, b, b - 1)
        }
      }
    }
  }
  egg(color, x, y, z, w, h, d, angle = 0, n = this.hero ? 12 : 8) {
    const s = sin(angle),
      c = cos(angle)
    this.patch(
      n,
      Math.max(4, Math.ceil(0.63 * n)),
      (u, v) => {
        const a = tau * u,
          b = PI * (v - 0.5)
        const dx = sin(a) * cos(b) * w,
          dy = sin(b) * h
        return [x + c * dx - s * dy, y + c * dy + s * dx, z + d * cos(a) * cos(b)]
      },
      color,
      true,
    )
  }
  loft(rows, color, sculpt, cols = this.hero ? 32 : 16, count = rows.length * 2) {
    const cache = new Map()
    this.patch(
      cols,
      count,
      (u, v) => {
        const y = lerp(rows[0][0], rows.at(-1)[0], v),
          a = tau * (u - 0.5)
        if (!cache.has(y)) cache.set(y, section(rows, y))
        const [w, d, f] = cache.get(y)
        const x = sin(a) * w,
          z = cos(a) * d + f
        return sculpt ? sculpt(x, y, z, a, u, v) : [x, y, z]
      },
      color,
      true,
    )
  }
  // Tapered strokes use parallel transport so the bevel stays smooth at bends.
  stroke(color, radius, curve, steps = this.hero ? 10 : 7, sides = this.hero ? 6 : 4) {
    const fn =
      typeof curve === 'function'
        ? curve
        : (() => {
            const path = new T.CatmullRomCurve3(curve.map((p) => V(...p)))
            return (t) => path.getPoint(t).toArray()
          })()
    let right, up, point, r
    this.patch(
      sides,
      steps,
      (u, v) => {
        if (!u) {
          point = V(...fn(v))
          const dir = V(...fn(sat(v + 0.001)))
            .sub(V(...fn(sat(v - 0.001))))
            .normalize()
          if (!right) right = abs(dir.y) < 0.95 ? V(0, 1, 0) : V(1, 0, 0)
          up = V().crossVectors(dir, right).normalize()
          right.crossVectors(up, dir).normalize()
          r = typeof radius === 'function' ? radius(v) : radius
        }
        const a = cos(tau * u) * r,
          b = sin(tau * u) * r
        return [
          point.x + a * right.x + b * up.x,
          point.y + a * right.y + b * up.y,
          point.z + a * right.z + b * up.z,
        ]
      },
      color,
      true,
    )
  }
  geometry() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.clr, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.idx)
    geo.computeVertexNormals()
    const n = geo.attributes.normal
    const a = V(),
      b = V()
    for (let i = 0; i < this.seams.length; i += 2) {
      const l = this.seams[i],
        r = this.seams[i + 1]
      a.fromBufferAttribute(n, l).add(b.fromBufferAttribute(n, r)).normalize()
      n.setXYZ(l, a.x, a.y, a.z)
      n.setXYZ(r, a.x, a.y, a.z)
    }
    return geo
  }
  attach(group, material = matte, shadow = true) {
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.castShadow = shadow
    mesh.receiveShadow = this.hero
    group.add(mesh)
    return mesh
  }
}
function group(parent) {
  const child = new T.Group()
  parent.add(child)
  return child
}

const faces = [
  [-1, 0.2, 0.5, 3.2],
  [0, 4.4, 5.7, 2.6],
  [1.6, 6.8, 8.5, 0.9],
  [4.5, 8.7, 9.8, 0.2],
  [8, 9.7, 10.5, 0.2],
  [11, 10.1, 10.8, 0],
  [14, 10.1, 10.8, -0.25],
  [18, 10, 11.1, -0.6],
  [21.5, 9.2, 10.6, -0.94],
  [24, 7.3, 8.7, -1.1],
  [25.7, 4.2, 5.5, -1.2],
  [26.5, 0.1, 0.1, -1.2],
]
function headModel(parent, style) {
  const { hero, woman, kid, grandma, skin, hair, uncle } = style
  const lin = style.role === 'lin',
    ho = style.role === 'ho',
    senior = style.role === 'matriarch'
  let face = new Parts(hero)
  const eyes = new Parts(hero),
    mouth = new Parts(hero),
    metal = new Parts(hero)
  const random = noise(woman ? 9 : 86),
    pores = noise(46)
  const rose = woman ? 0xdb625a : 0xd36750
  const lip = lin ? 0xc74d4d : senior ? 0x91333f : woman ? 0xa13646 : 0xab594b
  const crease = woman ? 0xb86c57 : 0xa95838
  const brow = senior ? 0x665753 : ho ? 0x41352c : grandma ? 0x706865 : 0x351e18
  const dye = grandma ? 0xebddcd : woman ? 0x614035 : 0x78665a
  const taper =
    (r, m = 0.02) =>
    (t) =>
      m + r * sin(PI * t)
  const profile = !hero
    ? faces
    : [
        [-1, 0.1, 0.12, 3.36],
        [-0.52, lin ? 3.05 : ho ? 4.88 : woman ? 3.58 : 4.33, 3.64, 2.68],
        [0.32, woman ? 4.59 : 5.16, 6.48, 1.81],
        [1.76, lin ? 5.62 : ho ? 7.59 : senior ? 6.93 : woman ? 6.46 : 7.21, 8.78, 0.69],
        [4.78, lin ? 7.56 : ho ? 9.14 : senior ? 8.83 : woman ? 8.26 : 8.93, 9.71, 0.21],
        [7.88, lin ? 8.95 : ho ? 9.47 : senior ? 9.68 : woman ? 9.47 : 9.94, 10.38, 0.22],
        [10.86, 10.21, 10.76, 0.01],
        ...faces.slice(6),
      ]
  function relief(x, y) {
    if (hero) return structure(x, y, woman, style.role)
    x = abs(x)
    return (
      1.04 * bell((x - 5.4) / 2.8) * bell((y - 9.9) / 2.2) -
      1.04 * bell((x - 4) / 3.1) * bell((y - 13.1) / 1.5) +
      0.41 * bell((x - 3.4) / 3.9) * bell((y - 15.7) / 1.32) +
      (woman ? 1.19 : 1.42) * bell(x / 1.34) * bell((y - 11.65) / 3.4) +
      0.34 * bell(x / 3) * bell((y - 2) / 1.3) +
      0.34 * bell(x / 2.6) * bell((y - 6.7) / 1.15)
    )
  }
  function surface(x, y) {
    const [w, d, f] = section(profile, y)
    return f + d * sqrt(Math.max(0.001, 1 - (x * x) / (w * w))) + relief(x, y)
  }
  // Give the nose, lower eyelids and mouth a much finer grid than
  // the scalp. Place both sides of the texture seam behind the head.
  face.patch(
    hero ? 216 : 32,
    hero ? 189 : 24,
    (u, v) => {
      const angle = tau * (u - 0.5)
      const a = hero ? angle - 0.52 * sin(angle) : angle
      const y = -1 + 27.5 * v + (hero ? 1.44 * (sin(tau * v + 0.31) - sin(0.31)) : 0)
      const [w, d, f] = section(profile, y)
      const x = sin(a) * w,
        z = cos(a) * d + f
      const front = smooth(cos(a) * 2.7)
      let color = rgb(skin).clone()
      if (hero) skinTone(color, rgb(rose), rgb(0x635953), x, y, front, woman, pores, style.role)
      else {
        const cheeks = bell((abs(x) - 6.3) / 2) * bell((y - 9.8) / 2.4)
        const sockets = bell((abs(x) - 4) / 3.2) * bell((y - 13) / 1.95)
        const ao =
          0.21 * bell((y - 8.6) / 1.1) * bell(x / 2.8) +
          0.12 * bell((y - 4.3) / 0.7) * bell(x / 3.7) +
          0.14 * bell((abs(x) + 0.62 * y - 8.3) / 0.36) * bell((y - 7.3) / 2.8) +
          0.16 * bell((abs(x) - 8.94) / 1.75)
        color
          .lerp(rgb(rose), cheeks * (woman ? 0.68 : 0.54) * front)
          .multiplyScalar((1 - (0.28 * sockets + ao) * front) * (1 - 0.37 * bell(y / 1.7)))
      }
      return [x, y, z + (front ? relief(x, y) * front : 0), color]
    },
    skin,
    true,
  )
  const nose = mix(skin, rose, 0.34)
  const eyeRanges = []
  const eyeWidth = lin ? 4.08 : senior ? 3.41 : ho ? 3.57 : woman ? 3.79 : 3.63
  const inner = 3.82 - eyeWidth * 0.5
  function eyeSection(u) {
    const arc = Math.max(0, sin(PI * u))
    const x = inner + u * eyeWidth
    const center = 12.97 + (senior ? -0.14 : lin ? 0.229 : 0.162) * u + 0.093 * arc + 0.034 * sin(2 * PI * u)
    const half =
      (lin ? 0.792 : senior ? 0.517 : ho ? 0.555 : woman ? 0.642 : 0.58) * arc ** 0.66 * (1 + 0.12 * cos(PI * u))
    return { x, center, half, arc }
  }
  if (!hero) face.egg(nose, 0, 9.93, 12.05, woman ? 1.57 : 1.83, 1.34, woman ? 1.52 : 1.84, 0, 10)
  for (let side of [-1, 1]) {
    const s = side
    if (hero) {
      face.patch(19, 7, (u, v) => {
        const x = 0.633 + 1.14 * u
        const y = 8.821 + 0.177 * u + 0.104 * sin(u * PI) + 0.357 * (v - 0.5) * sin(PI * u) ** 0.69
        const q = sin(PI * u) * sin(PI * v)
        return [s * x, y, surface(x, y) + 0.054, mix(0x3e1a19, crease, 0.9 * (1 - q) ** 2)]
      })
    } else {
      face.egg(mix(skin, rose, 0.2), s * 1.43, 9.43, 11.36, 0.92, 0.82, 1.22)
      face.egg(0x753025, s * 1.25, 8.95, 12.19, 0.49, 0.235, 0.38, s * 0.2)
    }
    if (hero) {
      // Model the concavity behind the helix as well as the face of the
      // ear. A player circling the opponent sees both sides of this rim.
      face.patch(
        23,
        15,
        (u, v) => {
          const a = tau * u,
            b = PI * (v - 0.5)
          const h = sin(b),
            outer = sin(a) * cos(b),
            forward = cos(a) * cos(b)
          const rim = bell((outer - 0.84 + 0.25 * h * h) / 0.125)
          const back = wave(forward, 0, -0.49)
          const x = 10.02 + 1.95 * outer * (1 + 0.09 * h) + 0.44 * h
          const y = 10.73 + 3.33 * h - 0.23 * outer
          const z = -0.72 + 1.36 * forward + back * (0.39 * rim - 0.16 * h)
          const color = mix(skin, rose, 0.19 * back + 0.13 * rim)
          return [s * x, y, z, color.multiplyScalar(1 - back * (0.19 * rim + 0.26 * (1 - outer)))]
        },
        skin,
        true,
      )
    } else face.egg(skin, s * 10.02, 10.73, -0.72, 1.95, 3.33, 1.36, -s * 0.14)
    face.egg(mix(skin, crease, 0.65), s * 10.7, 11.08, 0.25, 0.92, 2.25, 0.45, -s * 0.11)
    face.stroke(
      skin,
      0.26,
      [
        [s * 10, 9, 0.44],
        [s * 11.12, 11, 0.72],
        [s * 10.33, 12.35, 0.72],
      ],
      7,
    )
    if (hero) {
      face.stroke(
        mix(skin, rose, 0.16),
        taper(0.215, 0.074),
        [
          [s * 10.08, 12.42, 0.77],
          [s * 10.68, 13.56, 0.46],
          [s * 11.6, 12.98, 0.26],
          [s * 11.92, 11.46, -0.02],
          [s * 11.36, 9.36, 0.11],
          [s * 10.45, 8.11, 0.23],
        ],
        19,
        7,
      )
      face.egg(mix(skin, 0x7f3527, 0.79), s * 10.4, 10.89, 0.688, 0.49, 0.74, 0.15, 0.2 * s, 9)
      face.egg(mix(skin, rose, 0.21), s * 10.03, 10.55, 0.72, 0.39, 0.58, 0.34, -0.3 * s, 10)
      face.egg(mix(skin, rose, 0.16), s * 10.44, 8.6, 0.035, 0.91, 1.15, 0.64, -0.28 * s, 11)
    }
    if (lin || senior) {
      const y = senior ? 7.28 : 7.68
      face.egg(0xffcc60, s * 10.57, 8.02, 0.92, 0.41, 0.41, 0.38)
      if (lin)
        face.stroke(
          0xfbc16e,
          0.128,
          (t) => [s * (10.64 + 1.04 * cos(t * tau)), 6.91 + 1.19 * sin(t * tau), 0.63 + 0.39 * cos(t * tau)],
          28,
          6,
        )
      else {
        face.egg(0x167c63, s * 10.55, y - 0.64, 0.81, 0.61, 1.22, 0.64, -s * 0.063, 17)
        face.egg(0x97e4bb, s * 10.36, y - 0.33, 1.41, 0.15, 0.38, 0.088)
      }
    } else if (woman) {
      const gold = hero ? metal : face
      gold.egg(0xffbf50, s * 10.58, 8, 0.47, 0.59, 0.59, 0.56)
      if (hero) {
        gold.stroke(
          0xfda238,
          0.126,
          (t) => [s * (10.58 + 0.77 * cos(t * tau)), 7.12 + 1.07 * sin(t * tau), 0.54],
          16,
        )
        face.egg(0xfff8ed, s * 10.24, 7.18, 1.03, 0.18, 0.21, 0.12)
      }
      face.egg(0xffeebf, s * 10.58, 6.95, 0.47, 0.76, 0.89, 0.72)
    }
    const line = (part, color, thickness, get, steps) =>
      part.stroke(
        color,
        taper(thickness),
        (t) => {
          const [x, y, dz = 0.05] = get(t)
          return [x * s, y, surface(x, y) + dz]
        },
        steps,
      )
    if (hero) {
      const arch = (u, v) => {
        const x = 1.16 + u * 5.84
        const shape = sin(PI * u) ** 0.54
        const h = (lin ? 0.682 : ho ? 0.997 : senior ? 0.472 : woman ? 0.554 : 0.812) * (1.16 - 0.64 * u) * shape
        const y =
          (woman ? 15.28 : 15.12) +
          s * 0.097 +
          (senior ? -0.31 * u : lin ? 0.104 : 0) +
          ((lin ? 0.327 : ho ? 0.372 : senior ? 0.69 : 0.546) + 0.087 * s) * sin(u * PI * 0.94) * (0.73 + u) -
          0.245 * u +
          0.037 * cos(9 * u) +
          h * (v - 0.5)
        return [s * x, y, surface(x, y) + 0.082 + 0.099 * shape * sin(v * PI)]
      }
      eyes.patch(32, 6, (u, v) => {
        const power = sin(PI * v) ** 0.53 * wave(u, 0, 0.23) * wave(u, 1, 0.71)
        return [...arch(u, v), mix(mix(skin, crease, 0.42).getHex(), brow, 0.09 + 0.83 * power)]
      })
      for (let i = 0; i < (woman ? 69 : 101); i++) {
        const start = random() * 0.91,
          v0 = random() ** 1.43 * 0.79
        const len = 0.059 + random() * 0.15,
          rise = 0.46 + random() * 0.55
        const pigment = mix(brow, uncle ? 0xbda496 : 0x69402d, random() ** 6 * 0.51)
        eyes.stroke(
          pigment,
          taper(woman ? 0.022 : 0.032, 0.003),
          (t) => {
            const u = start + t * Math.min(1 - start, len * (0.46 + start))
            const v = v0 + rise * t * (0.91 - 1.21 * u) + 0.14 * sin(PI * t)
            const [x, y, z] = arch(u, v)
            return [x, y, z + 0.025 + 0.052 * sin(t * PI)]
          },
          4,
          3,
        )
      }
    } else
      line(
        eyes,
        brow,
        woman ? 0.25 : 0.36,
        (t) => [1.32 + t * 6.23, 15.94 + s * 0.136 + 0.83 * sin(t * PI) + 0.15 * t, 0.23],
        15,
      )
    // Almond-shaped eye surface. Colour bands for iris and pupil are sampled
    // in the same surface as the white, so no clipping through the eyelids.
    const lid = (u, v) => {
      if (hero) {
        const { x, center, half, arc } = eyeSection(u)
        const y = center + half * (2 * v - 1)
        const depth = 0.047 + 0.198 * arc + 0.137 * arc * sin(v * PI)
        return [s * x, y, surface(x, y) + depth]
      }
      const x = 1.64 + 5.1 * u,
        q = sin(PI * u)
      const y = 12.77 + 0.29 * u + 0.395 * q + (v - 0.5) * (woman ? 1.82 : 1.68) * q ** 0.77
      return [x * s, y, surface(x, y) + 0.261 + 0.66 * q * sin(PI * v)]
    }
    const range = { start: eyes.xyz.length / 3 }
    eyeRanges.push(range)
    eyes.patch(hero ? 40 : 15, hero ? 12 : 6, (u, v) => {
      const pt = lid(u, v)
      if (hero) {
        const shadow = 0.654 * v ** 2.17 + 0.55 * (1 - sin(PI * u)) ** 1.31 + 0.158 * (1 - v) ** 3
        return [...pt, mix(0xd7cec3, 0x692e29, sat(0.098 + shadow))]
      }
      const d = Math.hypot(abs(pt[0]) - 3.86, pt[1] - 13.52)
      return [...pt, d < 0.58 ? 0x140f11 : d < 0.96 ? 0x542b1a : d < 1.16 ? 0x261816 : 0xfff3df]
    })
    range.lids = eyes.xyz.length / 3
    if (hero) {
      for (const edge of [0, 1]) {
        eyes.patch(40, 12, (u, v) => {
          const [x, y] = lid(u, edge)
          const arc = sin(PI * u)
          const yy = y + (edge ? 1.064 : -0.865) * v * arc ** 0.55
          const bulge = edge
            ? 0.126 * bell((v - 0.18) / 0.197) - 0.082 * bell((v - 0.55 - 0.069 * sin(u * PI * 2)) / 0.124)
            : 0.119 * bell((v - 0.3) / 0.26) - 0.123 * bell((v - 0.74 + 0.101 * u) / 0.13)
          const depth = lerp(0.084 + 0.197 * arc, -0.041, v) + bulge * arc
          const c = mix(
            skin,
            edge ? 0x8f4037 : 0xa55548,
            0.164 + 0.44 * (1 - v) ** 4 + (edge ? 0.369 : 0.238) * bell((v - 0.59) / 0.109) + 0.176 * (1 - arc),
          )
          c.multiplyScalar(0.84 + 0.071 * bell((v - 0.26) / 0.14) + 0.06 * v)
          return [x, yy, surface(x, yy) + depth, c]
        })
      }
      range.lash = eyes.xyz.length / 3
      for (let i = 0; i < (woman ? 22 : 11); i++) {
        const u = 0.24 + i * (woman ? 0.032 : 0.062),
          [x, y, z] = lid(u, 1)
        const k = (woman ? 0.289 : 0.163) * (0.6 + random() * 0.51) * (0.76 + 0.3 * u)
        eyes.stroke(
          0x38201d,
          (t) => 0.032 * (1 - t * t),
          (t) => [x + s * t * k * (u + 0.08), y + k * t * t * 0.76, z + t * k * 0.89],
          4,
          3,
        )
      }
      eyes.stroke(woman ? 0x422220 : 0x502720, taper(woman ? 0.075 : 0.056, 0.012), (u) => lid(u, 1), 28)
      eyes.stroke(0xb57265, taper(0.057, 0.007), (u) => lid(u, 0), 26)
      eyes.stroke(
        0xffdfc7,
        taper(0.024, 0.002),
        (t) => {
          const [x, y, z] = lid(0.12 + 0.74 * t, 0)
          return [x, y + 0.023, z + 0.077]
        },
        16,
        4,
      )
      const [x, y, z] = lid(0.04, 0.48)
      eyes.egg(0xb56c5e, x, y, z + 0.013, 0.123, 0.098, 0.09, 0, 8)
    } else {
      eyes.stroke(brow, taper(woman ? 0.155 : 0.12, 0.04), (u) => lid(u, 1), 16)
      eyes.stroke(crease, taper(0.082), (u) => lid(u, 0), 14)
    }
    range.glint = eyes.xyz.length / 3
    if (!hero) {
      const pt = lid(s === 1 ? 0.394 : 0.48, 0.64)
      eyes.egg(0xffffff, pt[0], pt[1], pt[2] + 0.07, 0.187, 0.19, 0.125, 0, 8)
    }
    range.crease = eyes.xyz.length / 3
    if (!hero) line(eyes, crease, 0.055, (t) => [1.96 + t * 4.72, 13.11 + 0.29 * t + 1.37 * sin(PI * t), 0.17], 16)
    range.end = eyes.xyz.length / 3
    if (!kid && !hero) {
      line(face, mix(skin, crease, 0.55), 0.047, (t) => [2.65 + t * 3.7, 11.5 + 0.36 * t - 0.22 * sin(PI * t)])
      line(face, mix(skin, crease, 0.362), 0.047, (t) => [
        2.43 + t * 2.94 + 0.39 * sin(PI * t),
        9.46 - 4.6 * t + 0.33 * sin(PI * t),
      ])
      line(face, mix(skin, 0xffcead, 0.09), 0.043, (t) => [
        2.81 + t * 2.93 + 0.39 * sin(PI * t),
        9.46 - 4.6 * t + 0.33 * sin(PI * t),
      ])
      for (let i = 0; i < 2; i++)
        line(
          face,
          mix(skin, crease, 0.438),
          0.048,
          (t) => [6.64 + t * 1.56, 12.9 - 0.56 * i + (0.16 - 0.58 * i) * t],
          5,
        )
    }
  }
  // Independent lip ribbons stay on the cheek surface while closing,
  // spreading and rounding. The top teeth stay anchored to the maxilla.
  const lipSamples = []
  let insideMouth = 0,
    outerLips = 0
  const contour = oralSurface({ skin, lip, woman, surface })
  if (hero) {
    for (const layer of [0, 1, 2, 3, 4]) {
      mouth.patch(layer === 1 ? 134 : 94, layer > 2 ? 13 : 6, (u, v) => {
        lipSamples.push([u, v, layer])
        return contour(u, v, layer)
      })
    }
  } else {
    // Lip and tooth strips follow the smile around the muzzle.
    const smile = (u, v) => {
      const x = (u - 0.5) * 9.2,
        q = sin(PI * u) ** 0.69
      const y = 7.03 - 1.32 * q + (v - 0.5) * q * 2.45
      return [x, y - 6.4, surface(x, y) + 0.36 + 0.32 * q]
    }
    for (const [color, lower, upper] of [
      [0x5e1922, 0, 1],
      [0xc45154, 0.04, 0.27],
      [0xfff4dc, 0.48, 0.975],
    ]) {
      mouth.patch(hero ? 32 : 14, 4, (u, v) => {
        const p = smile(u, lerp(lower, upper, v))
        const teeth = color === 0xfff4dc
        if (teeth) p[1] += (1 - v) * 0.065 * cos(tau * 8 * u)
        if (lower > 0) p[2] += 0.067 + lower * 0.14
        return [
          ...p,
          mix(
            color,
            0x4e151b,
            0.61 * (1 - sin(PI * u)) ** 2 + (teeth ? 0.08 * (1 + cos(tau * 8 * u)) ** 2 * 0.49 : 0),
          ),
        ]
      })
      if (!lower) insideMouth = mouth.xyz.length / 3
    }
    outerLips = mouth.xyz.length / 3
    mouth.stroke(
      lip,
      (u) => 0.028 + (0.276 - 0.115 * bell((u - 0.5) / 0.051)) * sin(PI * u),
      (u) => smile(u, 1),
      32,
    )
    mouth.stroke(mix(lip, 0xf49482, 0.24), taper(0.36), (u) => smile(u, 0), 29)
    if (hero)
      mouth.stroke(
        mix(lip, 0xffacca, 0.35),
        taper(0.052, 0.001),
        (t) => {
          const [x, y, z] = smile(0.32 + 0.29 * t, 0)
          return [x, y + 0.093, z + 0.38 - 0.068 * (1 - sin(t * PI))]
        },
        17,
      )
  }
  const complexion = hero ? face.attach(parent, skinFinish(matte, style.role)) : null
  if (hero) face = new Parts(hero)
  // Hair follows the skull from the hairline around to the nape.
  const hairPoint = (a, t, dz = 0) => {
    const h = 10.57 + 9.55 * cos(a)
    const y = lerp(Math.max(2, Math.min(h, 26.42)), 26.45, t)
    const [w, d, z] = section(profile, y)
    const r = 1.8 + dz
    return [sin(a) * (w + r), y + r * 0.48, z + (d + r) * cos(a)]
  }
  if (hero) {
    hairStyle(parent, style, Parts, (y) => section(profile, y), noise(uncle ? 983 : 1597))
  } else if (!grandma) {
    face.patch(30, 14, (u, v) => hairPoint(tau * u, v), hair, true)
    face.egg(hair, 0, 25, -1, 7, 3.77, 7)
    if (kid) {
      // A backwards baseball cap with a contrasting band and top button.
      face.patch(
        24,
        12,
        (u, v) => {
          const a = u * tau,
            b = v * PI * 0.5
          return [
            13.3 * sin(a) * cos(b),
            17.18 + 14 * sin(b),
            14.32 * cos(a) * cos(b) - 0.51,
            u > 0.33 && u < 0.67 ? 0x327b88 : 0x18538e,
          ]
        },
        hair,
        true,
      )
      face.egg(0xf5a51b, 0, 31.13, -0.41, 1.16, 0.63, 1.12)
      face.egg(0x14557d, 0, 17.1, -13.25, 11.5, 0.98, 8.76, 0, 15)
      face.stroke(0xf9c048, 0.58, (t) => [13.3 * sin(t * tau), 17.57, 14.28 * cos(t * tau) - 0.51], 28)
      face.egg(0xffd472, 0, 20.99, 13.17, 2.77, 2.67, 0.36)
    } else if (woman) {
      face.egg(hair, 0, 18, -13, 7.53, 6.7, 7.66)
      face.egg(0xb51931, 0, 13, -15, 4.94, 1.63, 5.24)
      face.egg(hair, 0, 4.86, -17, 4.9, 9.47, 4.68)
      for (let i = 0; i < 9; i++) {
        const x = -8 + i * 2
        face.stroke(
          hair,
          (t) => 1.45 - 0.77 * t,
          [
            [x * 0.51, 24, 9],
            [x, 20.47, 11 - 0.064 * x * x],
            [x * 1.02 + 2, 18.95, 10.42 - 0.057 * x * x],
          ],
          6,
        )
      }
    } else {
      face.egg(hair, -2, 22, 5.58, 7.78, 4.44, 6.84, 0.23, 13)
      for (const s of [-1, 1]) {
        const frame = [
          [1, 14.98, 11.83],
          [8.22, 14.84, 11.05],
          [8.43, 11.72, 11.15],
          [1.69, 11.45, 11.88],
          [1, 14.98, 11.83],
        ]
        face.stroke(
          0x261f23,
          0.27,
          frame.map(([x, y, z]) => [s * x, y, z]),
          20,
        )
        face.stroke(
          0x261f23,
          0.31,
          [
            [8.22 * s, 14.34, 11.04],
            [10.15 * s, 13.13, 5],
            [10.4 * s, 13, -0.46],
          ],
          6,
        )
      }
      face.stroke(
        0x261f23,
        0.27,
        [
          [-1, 13.85, 11.86],
          [0, 14.11, 11.88],
          [1, 13.85, 11.86],
        ],
        4,
      )
    }
  } else {
    face.patch(22, 14, (u, v) => hairPoint(tau * u, v), hair, true)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.37 * j + random() * 0.55) / 12) * tau
        const [x, y, z] = hairPoint(a, j / 3)
        const r = 2.31 + random() * 1.23
        face.egg(mix(hair, dye, random() * 0.34), x, y, z, r * 1.08, r * 1.24, r, a, 7)
      }
    face.egg(hair, 0, 26, -1, 6.8, 3.15, 6.5, 0, 16)
  }
  if (ho) {
    for (const s of [-1, 1]) {
      const moustache = (u, v) => {
        const x = s * (0.115 + 2.9 * u)
        const y = 7.86 - 0.267 * u - 0.52 * u ** 3 + 0.91 * (v - 0.5) * (0.3 + 0.71 * sin(u * PI) ** 0.47)
        return [x, y, surface(x, y) + 0.107 + 0.223 * sin(PI * v) * sin(u * PI) ** 0.51]
      }
      face.patch(32, 9, (u, v) => [...moustache(u, v), mix(0x35251f, 0x857365, 0.36 * v + 0.19 * sin(u * 23))])
      for (let k = 0; k < 99; k++) {
        const p = random() * 0.918
        const color = mix(0x392922, 0xd0c6b9, random() ** 4 * 0.82)
        const lean = random() * 0.093 + 0.042
        face.stroke(
          color,
          (t) => 0.002 + 0.029 * sin(PI * t) ** 0.46,
          (t) => {
            const [x, y, z] = moustache(sat(p + lean * t), 0.91 - 0.91 * t)
            return [x, y - t ** 3 * 0.152, z + 0.132 * sin(PI * t)]
          },
          6,
          3,
        )
      }
    }
  }
  if (style.role === 'aunt' || ho) {
    const lenses = new Parts(true)
    for (const s of [-1, 1]) {
      // The bridge, curved lenses, bevels and hinges share an optical axis.
      function lens(t, r = 1) {
        const shape = (n) => (ho ? Math.sign(n) * abs(n) ** 0.547 : n)
        const u = r * shape(cos(t * tau)),
          v = r * shape(sin(t * tau))
        if (ho)
          return [
            s * (4.776 + 3.81 * u + 0.07 * v),
            12.67 + 2.23 * v + 0.163 * u,
            12.06 - 0.61 * u + 0.249 * (1 - r * r),
          ]
        return [
          s * (4.72 + 3.84 * u + 0.156 * v),
          12.35 + 2.94 * v + 0.18 * u,
          11.97 - 0.61 * u + 0.317 * (1 - r * r),
        ]
      }
      lenses.patch(56, 10, (t, r) => lens(t, r), 0xffffff, true)
      metal.stroke(ho ? 0x332722 : 0xb77a35, ho ? 0.206 : 0.117, (t) => lens(t), 56, 8)
      if (ho)
        face.stroke(
          0x261a18,
          (t) => 0.24 + 0.071 * sin(t * PI),
          (t) => lens(0.5 * t),
          35,
          8,
        )
      metal.stroke(
        ho ? 0x8c796e : 0xffd88b,
        0.039,
        (t) => {
          const [x, y, z] = lens(t, 0.987)
          return [x, y, z + 0.108]
        },
        56,
        5,
      )
      metal.stroke(
        0xbb8f52,
        0.084,
        [
          [s * 0.91, 12.12, 12.52],
          [s * 1.288, 12.04, 12.19],
          [s * 1.467, 11.71, 11.97],
        ],
        9,
      )
      face.egg(0xe8c09e, s * 1.38, 11.73, 11.918, 0.211, 0.49, 0.175, -s * 0.36, 14)
      const hinge = [
        [s * 8.55, 12.71, 11.37],
        [s * 9.09, 12.82, 11.21],
        [s * 9.41, 12.88, 10.62],
        [s * 9.96, 13.06, 6.8],
      ]
      metal.stroke(0xd09a55, 0.154, hinge, 21, 8)
      const arm = [
        [s * 9.96, 13.05, 6.94],
        [s * 10.2, 13.18, 4.61],
        [s * 10.34, 13.35, 1.88],
        [s * 10.26, 12.73, -0.96],
      ]
      face.stroke(0x4b281c, (t) => 0.187 + 0.053 * sin(t * PI), arm, 17, 8)
      for (let i = 0; i < 3; i++) {
        const z = 8.93 + 0.493 * i
        const x = s * (9.45 + 0.146 * (10.48 - z))
        metal.egg(i === 1 ? 0x805032 : 0xe5c076, x, 12.96, z, 0.221, 0.212, 0.288, 0, 11)
      }
      metal.egg(0xe0ac59, s * 8.775, 12.736, 11.38, 0.333, 0.259, 0.164, -s * 0.19, 16)
      metal.egg(0x926532, s * 8.832, 12.736, 11.516, 0.123, 0.127, 0.058, 0, 12)
      metal.stroke(
        0xffdb89,
        0.024,
        [
          [s * 8.744, 12.694, 11.568],
          [s * 8.921, 12.779, 11.568],
        ],
        3,
      )
      if (!ho)
        for (let i = 0; i < 8; i++) {
          const a = PI * (0.155 + (0.69 * i) / 7)
          metal.egg(0xe4ab5d, s * (10.58 + 0.62 * cos(a)), 6.91 + 0.78 * sin(a), 0.995, 0.102, 0.132, 0.107, 0, 8)
        }
    }
    if (ho)
      face.stroke(
        0x3b2b23,
        0.232,
        [
          [-1, 12.64, 12.59],
          [0, 13.11, 13.04],
          [1, 12.64, 12.59],
        ],
        14,
      )
    if (!ho)
      metal.stroke(
        0xd29948,
        0.142,
        [
          [-0.9, 12.21, 12.583],
          [0, 12.67, 12.787],
          [0.9, 12.21, 12.583],
        ],
        15,
        8,
      )
    metal.attach(
      parent,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.211,
        metalness: 0.688,
        envMapIntensity: 1.25,
      }),
      false,
    )
    const optical = new T.MeshStandardMaterial({
      color: 0xe8f5ff,
      transparent: true,
      opacity: 0.04,
      roughness: 0.104,
      metalness: 0.49,
      side: T.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.68,
    })
    optical.forceSinglePass = true
    optical.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        diffuseColor.a=clamp(.017+.174*edge+.096*length(reflectedLight.indirectSpecular+reflectedLight.directSpecular),.014,.29);
        #include <opaque_fragment>
      `,
      )
    }
    lenses.attach(parent, optical, false).name = 'Reading lenses'
  }
  if (face.idx.length) face.attach(parent)
  // Use an eye-local texture on the lid aperture. Translation keeps the
  // pupil and iris together behind both lid margins through blinks.
  let eyeMaterial = matte,
    irisMap
  if (hero) {
    const res = 192
    const pixels = new Uint8Array(res * res * 4)
    for (let row = 0; row < res; row++)
      for (let col = 0; col < res; col++) {
        const x = (col / res - 0.5) * 8,
          y = (row / res - 0.5) * 8
        const r = Math.hypot(x, y) * (woman ? 1.372 : 1.412),
          a = Math.atan2(y, x)
        const j = (row * res + col) * 4
        let c = rgb(0xffffff)
        if (r < 1.24) {
          const strand = sin(41 * a + 0.34 * cos(9 * r)) * 0.44 + 0.27 * cos(83 * a + 2 * r) + 0.21 * sin(16 * a)
          const ring = bell((r - 0.718) / 0.212)
          c = mix(0x201614, 0x92532e, ring * (0.62 + 0.39 * strand - 0.34 * y))
          c.lerp(rgb(0x160e14), wave(r, 0.548, 0.431))
          c.lerp(rgb(0x150f14), wave(r, 0.871, 1.017))
          c.lerp(rgb(0xffffff), wave(r, 1.079, 1.158))
          const glint =
            0.94 * bell((x + 0.274) / 0.109) * bell((y - 0.174) / 0.117) +
            0.86 * bell(Math.hypot(x + 0.119, y - 0.21) / 0.064) +
            0.29 * bell(Math.hypot(x - 0.364, y + 0.268) / 0.081)
          c.lerp(rgb(0xffffff), sat(glint))
        }
        pixels[j] = Math.round(c.r * 255)
        pixels[j + 1] = Math.round(c.g * 255)
        pixels[j + 2] = Math.round(c.b * 255)
        pixels[j + 3] = 255
      }
    irisMap = new T.DataTexture(pixels, res, res)
    irisMap.magFilter = T.LinearFilter
    irisMap.anisotropy = 4
    irisMap.minFilter = T.LinearMipmapLinearFilter
    irisMap.generateMipmaps = true
    irisMap.needsUpdate = true
    for (let i = 0; i < eyes.uv.length / 2; i++) {
      const cornea = eyeRanges.find((r) => i >= r.start && i < r.lids)
      const x = eyes.xyz[i * 3]
      eyes.uv[i * 2] = cornea ? 0.5 + (x - Math.sign(x) * 3.82) / 8 : 0
      eyes.uv[i * 2 + 1] = cornea ? 0.5 + (eyes.xyz[i * 3 + 1] - 13.192) / 8 : 0
    }
    eyeMaterial = matte.clone()
    eyeMaterial.roughness = 0.446
    eyeMaterial.map = irisMap
    // Project from the moving lid aperture. The catchlight and iris keep
    // their shape as the eyelids pass over them instead of being squeezed.
    irisMap.userData.convergence = { value: 0 }
    eyeMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.convergence = irisMap.userData.convergence
      shader.vertexShader =
        'uniform float convergence;\n' +
        shader.vertexShader.replace(
          '#include <morphtarget_vertex>',
          `
        #include <morphtarget_vertex>
        if(uv.x>0.001){
          vec2 pupil=vec2(sign(position.x)*(3.767-convergence),13.179);
          vMapUv=(mapTransform*vec3(0.5+(transformed.xy-pupil)*0.125,1.0)).xy;
        }
      `,
        )
    }
  }
  const eye = eyes.attach(parent, eyeMaterial, false)
  const lipMesh = mouth.attach(parent, matte, false)
  lipMesh.position.y = 6.4
  // Blend shapes preserve the curve of the face, even while pursing the
  // lips or squinting. Brows can move independently from blinking lids.
  function expressions(mesh, targets) {
    const g = mesh.geometry,
      pos = g.attributes.position
    g.morphAttributes.position = targets.map((fn) => {
      const attr = pos.clone()
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i)
        const [nx, ny, dz = 0] = fn(x, y, i, z)
        const dy = mesh === lipMesh ? 6.4 : 0
        attr.setXYZ(i, nx, ny, z + surface(nx, ny + dy) - surface(x, y + dy) + dz)
      }
      return attr
    })
    mesh.updateMorphTargets()
  }
  if (hero) {
    expressions(eye, eyeShapes({ ranges: eyeRanges, eyeSection, inner, width: eyeWidth }))
    blendNormals(eye)
  } else
    expressions(eye, [
      (x, y, i, z) => {
        // Close the lids over the iris, preserving the volume of the eyelid.
        const r = eyeRanges.find((part) => i >= part.start && i < part.end)
        if (!r) return [x, y - 0.28]
        const u = sat((abs(x) - 1.64) / 5.1),
          q = sin(PI * u)
        const closed = 12.77 + 0.29 * u + 0.29 * q
        if (i < r.lids || (i >= r.glint && i < r.crease)) return [x, closed, surface(x, y) + 0.19 - z]
        if (i >= r.crease) return [x, y - 0.46 * q, 0.25 * q]
        return [x, closed + (y - 13.43) * 0.092, 0.19 * q]
      },
      (x, y) => (y > 15 ? [x, y - 1.65 + abs(x) * 0.235] : [x, 13.29 + (y - 13.29) * 0.65 + 0.09 * (abs(x) - 4)]),
    ])
  if (!hero) {
    expressions(lipMesh, [
      (x, y) => [x * 0.91, y - 0.13 - 0.88 * smooth((-0.28 - y) * 0.82)],
      (x, y, i) => [
        x * 0.81,
        -0.12 + y * 0.115 - 0.032 * x * x,
        i < insideMouth ? -0.12 : i < outerLips ? -0.96 : -0.023,
      ],
    ])
    return { eye, lipMesh }
  }
  // Skin follows jaw, cheek and mouth corner movement. Restrict to the
  // front of the face so earrings, ears, glasses and hair stay anchored.
  skinShapes(complexion)
  complexion.name = 'facial skin'
  lipMesh.name = 'articulated lips'
  eye.name = 'eyelids and brows'
  lipMesh.geometry.morphAttributes.position = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, 0, 1],
  ].map((shape) => {
    const attr = lipMesh.geometry.attributes.position.clone()
    for (let i = 0; i < attr.count; i++) {
      const [x, y, z] = contour(...lipSamples[i], ...shape)
      attr.setXYZ(i, x, y, z)
    }
    return attr
  })
  blendNormals(lipMesh)
  const animateFace = facialPerformance({ eye, lipMesh, complexion, irisMap, woman, role: style.role })
  return { eye, lipMesh, animateFace }
}

function bodyModel(parent, style) {
  const { hero, woman, uncle, kid, skin, shirt, pants, trim, floral } = style
  // The polo knit and the sleeve share a yarn pattern per centimetre. Keep
  // the diffuse contrast much softer than the weave under raking light.
  if (uncle && !bodyModel.pique) {
    const random = noise(1514)
    const n = 128
    const pixels = new Uint8Array(n * n * 4)
    for (let y = 0; y < n; y++) {
      const grain = random() * 4
      for (let x = 0; x < n; x++) {
        const wale = sin((PI * x) / 2) * cos((PI * y) / 2)
        const pick = sin(((x + y) * PI) / 4) * sin(((x - y) * PI) / 4)
        const shade = Math.min(255, Math.round(232 + 16 * random() + 9 * wale + 10 * pick + grain))
        pixels.set([shade, shade, shade, 255], 4 * (y * n + x))
      }
    }
    const map = new T.DataTexture(pixels, n, n)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.anisotropy = 4
    map.repeat.set(3, 3)
    map.needsUpdate = true
    const pique = cotton().clone()
    pique.normalScale.set(0.37, 0.37)
    pique.roughness = 0.94
    pique.map = map
    bodyModel.pique = pique
  }
  const chest = new Parts(hero),
    detail = new Parts(hero)
  const { role } = style
  const outfit = role === 'ho' || role === 'matriarch' || role === 'lin'
  const cloth = floral || role === 'ho' || role === 'matriarch' ? 0xffffff : shirt
  const width =
    role === 'lin' ? 0.873 : role === 'matriarch' ? 0.94 : role === 'ho' ? 0.946 : woman ? 0.9 : uncle ? 1 : 0.89
  const outline = [
    ...(floral || outfit
      ? [
          [-1.45, 19.9, 15, 0.4],
          [-0.85, 22.65, 17.45, 0.5],
          [0.45, 23.32, 17.9, 0.61],
          [5, 22.76, 17.42, 1.14],
        ]
      : [
          [1, 17, 13, 1],
          [5, 19, 15, 2],
        ]),
    [9, 22.5, 17.8, 2.1],
    [12, 22.1, 17.5, 2.4],
    [19, 23.7, 19.3, 3],
    [28, 23.5, 18.3, 2.5],
    [36, 22.8, 17.1, 1.2],
    [42, 23.8, 16.8, 0.6],
    [49, hero ? 25.57 : 24.6, 14.7, 0.6],
    [53, hero ? 24.69 : 23, 12.9, 0.6],
    [56, hero ? 20.3 : 18, 10.4, 1],
    [58, hero ? 11.2 : 10, 8.1, 2],
    [59, 5.5, 5, 2.5],
  ].map(([y, w, d, z]) => [
    y,
    w * width,
    d * width +
      (woman ? 2.2 * bell((y - 36) / 8) : 0) -
      (role === 'lin' ? 2.8 : role === 'ho' ? 1.2 : 0) * bell((y - 20) / 13),
    z,
  ])
  // Angled compression folds rise from the waistband and underarms.
  // Sample the same folds on every stitched-on piece of fabric.
  const folds = (a, y) => {
    const b = y + sin(a * 3 + 0.8) * 2 + cos(5 * a + y * 0.23)
    const ripples = 0.52 * bell((b - 11) / 1.2) - 0.64 * bell((b - 14) / 1.35) + 0.52 * bell((b - 16) / 1.4)
    const side = abs(sin(a))
    const pinch = y - 33 - 12 * side ** 2 + 1.5 * sin(a)
    const tuck = y - 24 + 11 * side ** 2 + 1.7 * sin(5 * a)
    const ridge = (t) => 0.76 * bell(t / 1.16) - 0.65 * bell((t + 1.47) / 1.06)
    const back = Math.max(0, -cos(a))
    const gather = bell((y - 12) / 6.6) * (0.32 * sin(22 * a + y * 0.21) + 0.21 * cos(11 * a - y * 0.31))
    // Long furrows fan out from the shoulder blades. Short diagonals meet
    // at the side seams as the fabric bunches above the waistband.
    const rear = back * (0.43 * bell((y - 35) / 10) * cos(9 * a + 0.071 * y) + 0.37 * ridge(y - 39 + 9.4 * side))
    const crease = 0.58 * ridge(y - 7 + 3.3 * sin(a * 4 + 0.5)) * side
    return (
      0.36 * sin(17 * a + 0.1 * y) * (bell((y - 15) / 6) + bell((y - 45) / 9)) +
      0.77 * bell((y - 41 - 4 * cos(2 * a)) / 2) * side ** 2 +
      ripples +
      (hero
        ? gather +
          rear +
          crease +
          (ridge(pinch) + 0.64 * ridge(pinch + 5) + 0.83 * ridge(tuck)) * side ** 1.35 +
          0.32 * sin(12 * a + 0.076 * y) * bell((y - 32) / 10)
        : 0)
    )
  }
  const front = (x, y) => {
    const [w, d, z] = section(outline, y)
    const drape = folds(Math.asin(Math.min(1, Math.max(-1, x / w))), y)
    return z + (d + drape) * sqrt(Math.max(0.001, 1 - (x / (w + drape)) ** 2))
  }
  chest.loft(
    outline,
    cloth,
    (x, y, z, a, u, v) => {
      const drape = folds(a, y)
      const shadow =
        uncle && cos(a) > 0
          ? 0.28 * bell((y - 50) / 7) * bell((abs(x) - 8) / 5) +
            0.23 * bell((abs(x) - 1.71) / 0.52) * bell((y - 44) / 7)
          : 0
      const color = rgb(cloth)
        .clone()
        .multiplyScalar(0.94 + drape * 0.14 - 0.24 * bell((y - 5) / 2) - shadow)
      if (hero) {
        const side = abs(sin(a))
        const armpit = side ** 5 * bell((y - 38) / 10)
        const seam = bell((abs(a) - PI * 0.495) / 0.064) * wave(y, 45, 30)
        const tuck = abs(sin(9 * a + 0.12 * y)) * bell((y - 9) / 4.6)
        color.multiplyScalar(1 - 0.32 * armpit - 0.15 * seam - 0.085 * tuck)
        if (floral) {
          const hem = wave(y, 0.18, -0.62)
          color.lerp(rgb(0x529999), hem * 0.79)
          color.multiplyScalar(1 - 0.29 * bell((y - 0.66) / 0.51))
        }
      }
      // Distribute the print over the steep shoulder slope instead of
      // stretching the final flower row into the neck opening.
      const rise = floral ? 0.066 * wave(y, 51, 57) + 0.143 * wave(y, 54, 59) : 0
      return [x + sin(a) * drape, y, z + cos(a) * drape, color, u * 3, v * 1.38 + rise]
    },
    hero ? 76 : 18,
    hero ? 82 : 19,
  )
  chest.attach(
    parent,
    floral ? flowers() : role === 'ho' || role === 'matriarch' ? fabric(role) : hero ? bodyModel.pique : matte,
  )
  // The two main characters' trousers join at the centre seam and
  // follow the pelvis. Spectators keep a simpler, fixed waistband.
  if (hero) style.waist = parent
  else
    detail.loft(
      [
        [-11, 0.2, 0.1],
        [-9, 12, 6, -1],
        [-6, 18, 9, -1],
        [-2, 19, 12],
        [4, 19.5, 15.2, 1],
      ],
      pants,
      (x, y, z) => [
        x,
        y,
        z,
        rgb(pants)
          .clone()
          .multiplyScalar(1 + 0.42 * bell((y + 6) / 4)),
      ],
    )
  detail.loft(
    [
      [49, 10, 9, 2],
      [55, 9.4, 8.5, 2.2],
      [60, 7.2, 7.3, 2.8],
      [67, 7.5, 8.3, 3.45],
    ],
    skin,
    (x, y, z) => [
      x,
      y,
      z,
      rgb(skin)
        .clone()
        .multiplyScalar(0.69 - 0.34 * bell((y - 62) / 2)),
    ],
  )
  if (outfit) finishOutfit(detail, style, front)
  else if (uncle) {
    // Back yoke and folded collar. Evaluate stitches on the same draped
    // surface as the shirt so the seam follows the body when it twists.
    const back = (x, y) => {
      const [w, d, z] = section(outline, y)
      const a = PI - Math.asin(T.MathUtils.clamp(x / w, -1, 1))
      const amount = folds(a, y)
      return z - (d + amount) * sqrt(Math.max(0.001, 1 - (x / (w + amount)) ** 2))
    }
    const yoke = (t, delta) => {
      const x = 44 * t - 22
      const y = 46.3 + 1.6 * (x / 22) ** 2 + delta
      return [x, y, back(x, y) - 0.095]
    }
    detail.stroke(0xad130f, 0.109, (t) => yoke(t, 0), 45, 4)
    detail.stroke(0xf14b31, 0.063, (t) => yoke(t, 0.31), 45, 4)
    const collarBack = (u, v) => {
      const x = (2 * u - 1) * (7.12 + 3.22 * v)
      const y = 59.4 - 4.72 * v - 0.85 * (2 * u - 1) ** 2
      const edge = 2.5 - 8.66 * sqrt(Math.max(0, 1 - (x / 9.01) ** 2))
      return [
        x,
        y,
        Math.min(back(x, y), edge) - 0.51 - 0.66 * sin(v * PI),
        mix(0xa50d13, 0xe82a18, 0.74 * sin(v * PI) + 0.18 * u),
      ]
    }
    detail.patch(22, 8, collarBack, shirt)
    detail.stroke(0xffc870, 0.156, (t) => collarBack(t, 1).slice(0, 3), 27)
    detail.stroke(0xeca160, 0.076, (t) => collarBack(t, 0.88).slice(0, 3), 27)
    // Collar stand wraps around the neck, opening into the button band.
    detail.patch(14, 9, (u, v) => {
      const x = (u - 0.5) * 10 * v,
        y = 54.43 + 5.86 * v
      const neck = 2.68 + 7.83 * sqrt(1 - (x / 7.82) ** 2)
      return [
        x,
        y,
        Math.max(front(x, y) + 0.36, neck),
        rgb(skin)
          .clone()
          .multiplyScalar(0.39 + 0.35 * v + 0.08 * sin(PI * u)),
      ]
    })
    detail.loft(
      [
        [54.8, 10.5, 9.7, 2],
        [58, 10.14, 9.1, 2],
        [60.48, 8.36, 8.16, 2.66],
      ],
      0xa90e12,
      (x, y, z, a) => [x, y - 6.1 * bell(a / 0.36), z],
    )
    detail.stroke(
      0xe94b32,
      0.18,
      (t) => {
        const a = t * tau - PI
        return [8.4 * sin(a), 60.47 - 6.1 * bell(a / 0.36), 2.66 + 8.19 * cos(a)]
      },
      39,
    )
    detail.loft(
      [
        [1.4, 19.8, 15.6, 0.44],
        [1.8, 20.4, 16, 0.48],
        [5.6, 20.2, 16.4, 1],
        [6.1, 19.8, 16.3, 1],
      ],
      0x37251c,
    )
    for (const y of [2.14, 5.26])
      detail.stroke(
        0x906043,
        0.071,
        (t) => [20.42 * sin(tau * t), y, (y > 4 ? 1 : 0.61) + (y > 4 ? 16.48 : 16.18) * cos(tau * t)],
        52,
        4,
      )
    for (let i = 0; i < 3; i++) {
      const x = 4.22 + i * 1.64
      detail.egg(0x170d09, x, 3.67, 0.86 + 16.39 * sqrt(1 - (x / 20.4) ** 2), 0.23, 0.23, 0.13, 0, 7)
    }
    detail.stroke(
      0xe9b55b,
      0.54,
      [
        [-3, 2.1, 17.21],
        [3, 2.1, 17.21],
        [3, 5.55, 17.83],
        [-3, 5.55, 17.83],
        [-3, 2.1, 17.21],
      ],
      28,
    )
    detail.stroke(
      0xf6de9e,
      0.2,
      [
        [0.3, 3.6, 17.6],
        [3.26, 3.6, 17.6],
      ],
      2,
    )
    for (let s of [-1, 1]) {
      // Sewn belt tabs stand slightly proud of the leather at the centre.
      for (const angle of [0.48, 1.54, 2.56]) {
        detail.patch(
          5,
          8,
          (u, v) => {
            const a = s * (angle + 0.112 * (u - 0.5))
            const lip = sin(PI * v) ** 0.55
            const ridge = 0.09 * cos(4 * PI * u)
            const lift = 0.34 * lip + ridge - 0.55 * bell((v - 0.02) / 0.125) - 1.17 * bell((v - 0.98) / 0.133)
            return [
              (20.52 + lift) * sin(a),
              0.94 + 5.65 * v,
              0.44 + 0.68 * v + (16.21 + 0.31 * v + lift) * cos(a),
              rgb(pants)
                .clone()
                .multiplyScalar(1 + ridge + 0.27 * bell((v - 0.82) / 0.065)),
            ]
          },
          pants,
        )
      }
      detail.stroke(
        0xb71a12,
        0.24,
        (v) => {
          const x = s * 5.14 * v,
            y = 54.43 + 5.86 * v
          return [x, y, Math.max(front(x, y) + 0.44, 2.68 + 7.83 * sqrt(1 - (x / 7.82) ** 2))]
        },
        12,
      )
      // Folded polo collar with cream piping and a placket.
      const fold = (u, v) => {
        const x = s * (0.37 + 10 * u + v * (5.7 - 3 * u)),
          y = 54.4 + 3.3 * u - v * (9.8 - 3.5 * u)
        return [
          x,
          y,
          front(x, y) + 1 + 1.21 * sin(PI * v) + 0.52 * sin(PI * u),
          mix(0xa20c0c, 0xe12816, 0.74 * sin(v * PI) + 0.19 * u),
        ]
      }
      detail.patch(12, 10, fold, 0xb11912)
      const edge = (u, v) => fold(u, v).slice(0, 3)
      detail.stroke(0x9f1512, 0.19, (v) => edge(0, v))
      detail.stroke(0xe34228, 0.22, (u) => edge(u, 0))
      detail.stroke(0xf9ae63, 0.104, (u) => edge(u, 0.925))
      detail.stroke(0xffd78e, 0.21, (u) => edge(u, 1))
      detail.stroke(0xf64a2b, 0.27, (u) => edge(1, u))
      detail.stroke(
        0xe94a32,
        0.11,
        (v) => {
          const y = 37 + 17.5 * v
          return [1.5 * s, y, front(1.5 * s, y) + 0.58]
        },
        15,
      )
    }
    detail.patch(
      4,
      12,
      (u, v) => {
        const x = (u - 0.5) * 3.4,
          y = 37 + 17.5 * v
        return [x, y, front(x, y) + 0.56 + 0.13 * sin(PI * u)]
      },
      0xb91a14,
    )
    for (let y of [39.4, 44.7, 49.9]) {
      const z = front(0, y) + 0.86
      detail.egg(0xffe7c1, 0, y, z, 0.59, 0.59, 0.26)
      detail.stroke(0xe7b77a, 0.073, (t) => [0.46 * cos(t * tau), y + 0.46 * sin(t * tau), z + 0.18], 14, 4)
      for (const sign of [-1, 1]) detail.egg(0x673e26, sign * 0.18, y, z + 0.24, 0.086, 0.094, 0.063, 0, 6)
    }
    detail.patch(13, 11, (u, v) => {
      const x = -16.87 + 10.12 * u,
        y = 33 + 9.76 * v - 1.94 * sin(PI * u) * (1 - v)
      return [x, y, front(x, y) + 0.19 + 0.26 * sin(PI * u), mix(0xbf1814, shirt, 0.82 * v)]
    })
    const seam = [
      [-17, 43],
      [-14, 42.7],
      [-7, 42.7],
      [-6.5, 33],
      [-11, 31],
      [-16.5, 33],
      [-17, 43],
    ]
    const edgePath = new T.CatmullRomCurve3(seam.map(([x, y]) => V(x, y, 0)))
    detail.stroke(
      0xac1715,
      0.18,
      (t) => {
        const { x, y } = edgePath.getPoint(t)
        return [x, y, front(x, y) + 0.45]
      },
      36,
    )
    detail.stroke(
      0xffdd83,
      0.22,
      [
        [-16.5, 42],
        [-12, 41.7],
        [-7, 41.7],
      ].map(([x, y]) => [x, y, front(x, y) + 0.45]),
    )
    // Embroidered five-petal plum blossom on the chest pocket.
    detail.egg(0xffda75, -11.5, 37.3, front(-11.5, 37.3) + 0.57, 0.52, 0.48, 0.15)
    detail.stroke(
      0xf4d175,
      0.17,
      (t) => {
        const radius = 1.84 + 0.53 * cos(5 * t * tau)
        const x = -11.5 + radius * sin(t * tau),
          y = 37.3 + radius * cos(t * tau)
        return [x, y, front(x, y) + 0.57]
      },
      45,
    )
  } else {
    detail.loft(
      [
        [56.6, 11.35, 9, 1.9],
        [58, 10, 8.68, 2],
        [60, 8.6, 8.3, 2.5],
      ],
      trim,
    )
    if (woman) {
      if (hero) {
        for (const [y, w, d, z] of [
          [59.83, 8.83, 8.41, 2.46],
          [57.33, 11.42, 9.64, 1.95],
        ])
          detail.stroke(0xf7bd54, 0.139, (t) => [w * cos(t * tau), y, d * sin(t * tau) + z], 44)
      }
      detail.stroke(
        trim,
        0.43,
        (t) => {
          const y = 57.35 - t * 47,
            x = -6 * sin(PI * 0.51 * t)
          return [x, y, front(x, y) + 0.52]
        },
        27,
      )
      for (let i = 0; i < 5; i++) {
        const y = 54 - i * 8.7,
          x = -6 * sin((PI * 0.51 * (57.35 - y)) / 47)
        detail.egg(0xfdbb50, x, y, front(x, y) + 0.76, 0.64, 0.64, 0.51)
        if (hero)
          for (const s of [-1, 1]) {
            detail.stroke(
              0xf9c363,
              0.131,
              (t) => {
                const xx = x + s * (0.56 + 1.56 * (1 - cos(t * tau))),
                  yy = y + 0.67 * sin(t * tau)
                return [xx, yy, front(xx, yy) + 0.72]
              },
              15,
              5,
            )
            detail.egg(trim, x + s * 1.06, y, front(x + s * 1.06, y) + 0.55, 0.38, 0.56, 0.36, 0, 8)
          }
      }
      detail.stroke(
        0xffcf6e,
        0.21,
        (t) => {
          const x = 10.3 * cos(PI * t),
            y = 57.3 - 13.4 * sin(PI * t)
          return [x, y, front(x, y) + 0.96]
        },
        30,
      )
      detail.egg(0xffc04b, 0, 43, front(0, 43) + 1, 0.98, 1.43, 0.42)
      detail.egg(0x53bf9d, 0, 43, front(0, 43) + 1.41, 0.55, 0.92, 0.2)
      if (hero) {
        detail.egg(0xb1ffe4, -0.17, 43.31, front(0, 43) + 1.61, 0.118, 0.236, 0.062, 0.13, 7)
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const a = 0.15 + i * 0.18,
              x = s * 10.3 * sin(a),
              y = 57.3 - 13.4 * cos(a)
            detail.egg(i === 1 ? 0xffeac9 : 0xffbb48, x, y, front(x, y) + 0.97, 0.356, 0.347, 0.385, 0, 8)
          }
      }
    }
    if (kid) {
      detail.egg(0x185b95, 0, 31, -18, 17, 20, 9, 0, 12)
      detail.egg(0xfc9627, 0, 26, -25, 13, 10, 4.15, 0, 12)
      for (let s of [-1, 1])
        detail.stroke(
          0x207bb6,
          2.47,
          [
            [s * 13, 37, -18],
            [s * 15, 56, 0],
            [s * 15, 36, 12],
            [s * 15, 19, 8],
            [s * 13, 18, -18],
          ],
          14,
        )
    }
  }
  detail.attach(parent)
}

// Both limbs are continuous skinned surfaces across the elbow or knee.
// The analytical two-bone solve keeps wrists attached to moving world targets.
function limb(parent, style, arm, side) {
  const { hero, woman, skin, pants, shirt, trim, floral } = style
  const upper = arm ? 30.5 : 41,
    lower = arm ? 27.5 : 40.6
  const part = new Parts(hero)
  const adjust = woman ? 0.91 : 1
  const a = new T.Bone(),
    b = new T.Bone()
  a.add(b)
  b.position.y = -upper
  parent.add(a)
  const inverse = [new T.Matrix4(), new T.Matrix4().makeTranslation(0, upper, 0)]
  // The forearm rolls into the palm over a short transition near the
  // carpus. Keep the bracelets rigid on the forearm side of the joint.
  const wrist = arm && hero ? new T.Bone() : null
  if (wrist) {
    wrist.position.y = -lower
    b.add(wrist)
    inverse.push(new T.Matrix4().makeTranslation(0, upper + lower, 0))
  }
  const pelvis = !arm && hero ? style.waist.children.find((child) => child.name === 'pelvis') : null
  if (pelvis) inverse.push(new T.Matrix4().makeTranslation(10.45 * side, -1.98, 0))
  const auxiliary = wrist || pelvis
  const bones = new T.Skeleton(auxiliary ? [a, b, auxiliary] : [a, b], inverse)
  let cuffEnd = 0
  const skinMesh = (src, material, fixed = false) => {
    const geo = src.geometry()
    if (wrist && src === part) {
      // Boundary vertices coincide with the matching row on the palm.
      geo.userData.cuff = cuffEnd / 3
      for (let i = 0; i <= wristSegments; i++) {
        const t = (tau * i) / wristSegments - PI
        geo.attributes.normal.setXYZ(cuffEnd / 3 + i, sin(t), 0, cos(t))
      }
    }
    const w = [],
      n = []
    for (let i = 1; i < src.xyz.length; i += 3) {
      const along = -src.xyz[i] - upper
      let k = smooth(0.5 + along / (arm ? 14 : 18))
      if (fixed || i < cuffEnd) k = 0
      else if (hero) {
        // Inner folds run out of space before the outer elbow or patella.
        // Spread compression over more rows there, while retaining the
        // round projection of the joint on the outside of a bend.
        const foldedSide = wave(src.xyz[i + 1] * (arm ? 1 : -1), -1, arm ? 4.8 : 7)
        const span = arm ? lerp(11.2, 26, foldedSide) : lerp(12.4, 31, foldedSide)
        const u = sat(0.5 + along / span)
        k = lerp(smooth(u), u, 0.55 * foldedSide)
      }
      const bend = wrist && src === part ? wave(-src.xyz[i], 54, 58) : 0
      const hip = pelvis
        ? lerp(
            wave(src.xyz[i], -20, -7.98),
            wave(src.xyz[i], -18.05, 3.41),
            wave(abs(src.xyz[i - 1] + 10.45 * side), 0, 8.7),
          )
        : 0
      n.push(0, 1, auxiliary ? 2 : 0, 0)
      w.push(1 - k - hip, k - bend, bend + hip, 0)
    }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(n, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4))
    const mesh = new T.SkinnedMesh(geo, material)
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.receiveShadow = hero
    mesh.bind(bones, new T.Matrix4())
    if (geo.userData.cuff) mesh.name = 'articulated forearm'
    if (pelvis) mesh.name = 'articulated trouser'
    parent.add(mesh)
  }
  if (arm) {
    const sleeve = hero ? new Parts(hero) : part
    const sleeveColor =
      floral || style.role === 'matriarch'
        ? 0xffffff
        : style.role === 'ho'
          ? 0xe4e7db
          : style.role === 'lin'
            ? 0xffedcd
            : shirt
    sleeve.loft(
      [
        [-23.6, 5.6, 5.6],
        [-22.7, 7.6, 7.8],
        [-21, 7.6, 7.7],
        [-15, 8.07, 8.25],
        [-8, 8.72, 9.16],
        [-3, 8.98, 9.64],
        [0, 8.9, 9.51],
        [2.8, 7.66, 8.08],
        [4.87, 5.68, 6.42],
        [6.23, 2.85, 3.37],
        [6.84, 0, 0],
      ],
      sleeveColor,
      (x, y, z, a, u, v) => {
        const outer = sin(a) * side
        const sideFold = y + 14.3 + 3.05 * cos(a) + 0.95 * outer + 0.55 * sin(3 * a + y * 0.28)
        const roll = (d) => 0.049 * bell(d / 1.63) - 0.056 * bell((d + 1.36) / 1.13)
        const pull = roll(sideFold) + 0.75 * roll(sideFold + 3.29 - 1.93 * outer)
        const crease = 0.58 * roll(y + 8 - 3.68 * sin(a * 2)) * wave(y, -2, -10)
        const gather = bell((y + 15) / 7.6) * (0.022 * sin(8 * a + y * 0.12) + 0.011 * sin(14 * a - 0.069 * y))
        const r = adjust + (pull * (0.76 + 0.21 * outer) + crease + gather) * wave(y, -21, -18)
        // A set-in sleeve has a shallow, sloped cap under the shirt yoke.
        // Bias its crown toward the neckline to overlap the clavicle.
        const cap = wave(y, -10, 6.84)
        const join = bell((y - 2.4 + 1.2 * cos(a)) / 0.94)
        const tone =
          1 -
          0.27 * bell((y + 20) / 1.07) +
          1.88 * (r - adjust) -
          0.08 * join -
          0.26 * wave(-outer, 0.1, 0.92) * bell((y + 9) / 11.8) -
          0.17 * wave(y, -22.8, -23.61)
        return [
          x * r - side * cap * 3.42,
          y - cap * x * side * 0.21,
          z * r,
          rgb(sleeveColor).clone().multiplyScalar(tone),
          u * 1.24,
          v * 0.76,
        ]
      },
      hero ? 36 : 14,
      hero ? 39 : 15,
    )
    if (hero)
      skinMesh(sleeve, floral ? flowers() : style.role === 'matriarch' ? fabric(style.role) : bodyModel.pique, true)
    const band = (y, r, w, c) =>
      part.stroke(c, w, (t) => [r * sin(tau * t) * adjust, y, r * cos(tau * t) * adjust], hero ? 26 : 16)
    band(-22.5, 7.64, 0.48, trim)
    if (style.role === 'lin' || style.role === 'ho') {
      band(-21.57, 7.76, 0.32, shirt)
      band(-20.81, 7.66, 0.21, trim)
    } else if (hero) {
      band(-21.31, 7.72, 0.157, 0xffd382)
      band(-20.83, 7.71, 0.066, 0xec9754)
    }
    cuffEnd = part.xyz.length
    part.loft(
      [
        ...(hero
          ? []
          : [
              [-61.8, 0.38, 0.42],
              [-60.2, 2.23, 2.41],
            ]),
        [-58, 2.75, 2.91],
        [-56.4, 2.97, 3.23],
        [-50, 3.8, 4.25],
        [-44, 4.59, 4.86],
        [-39.3, 5.18, 5.31],
        [-35.4, 5.2, 5.48],
        [-32.2, 5.03, 5.02, -0.16],
        [-30.4, 5.04, 4.83, -0.34],
        [-28.4, 5.14, 4.96, -0.19],
        [-25.2, 5.38, 5.43],
        [-21, 6.15, 6.29],
        [-13, 6.5, 6.48],
      ],
      skin,
      (x, y, z, angle) => {
        const color = rgb(skin).clone()
        let width = adjust
        if (hero) {
          const outer = sin(angle) * side
          const tendon = cos(6 * angle + side * y * 0.054) * bell((y + 51) / 6.8)
          const elbow = bell((y + 30.5) / 4.1)
          const fold = bell((y + 30.6 - 0.26 * sin(angle * 2)) / 1.13) * Math.max(0, cos(angle))
          const vein = bell((cos(angle * 2.0 + 0.162 * sin(y * 0.51)) - 0.48) / 0.14) * bell((y + 46) / 8.6)
          const ridge = bell((y + 40.8) / 7.2) * cos(3 * angle + 0.052 * y + side * 0.64)
          const crease = bell((y + 56.99 + 0.32 * cos(2 * angle)) / 0.38) * Math.max(0, cos(angle))
          width += 0.025 * tendon + 0.046 * outer * bell((y + 39) / 5) - 0.011 * fold + 0.007 * vein
          width += 0.019 * ridge + 0.067 * elbow * outer * outer - 0.014 * crease
          color.lerp(rgb(0xc05438), elbow * 0.18).lerp(rgb(0x6b785f), 0.11 * vein)
          color.multiplyScalar(1 + 0.054 * tendon - 0.056 * fold + 0.048 * outer + 0.039 * ridge - 0.091 * crease)
        }
        if (hero && side === (style.uncle ? -1 : 1)) {
          const occlusion = woman
            ? 0.22 * bell((y + 52) / 1.2) + 0.23 * bell((y + 54.7) / 1.27)
            : 0.32 * bell((y + 52) / 1.86)
          color.multiplyScalar(1 - occlusion)
        }
        const seam = hero ? wave(y, -55.96, -58) : 0
        const r = wristRadius * palmScale(woman)
        return [
          lerp(x * width, r * sin(angle), seam),
          y,
          lerp(z * width, r * cos(angle), seam),
          color
            .multiplyScalar(1 - 0.38 * bell((y + 22.5) / 3.3) - 0.081 * bell((y + 57) / 3))
            .lerp(rgb(skin), seam),
        ]
      },
      hero ? wristSegments : 12,
      hero ? 68 : 13,
    )
    if (hero && side === (style.uncle ? -1 : 1)) wristwear(Parts, b, style, upper)
  } else {
    part.loft(
      [
        [-80, 4, 3],
        [-79, 7.03, 7.24],
        [-76, 7.09, 7.58],
        [-73, 7.06, 7.36],
        [-69, 7.18, 7.28],
        [-61, 7.39, 7.66, -0.36],
        [-53, 7.76, 8.18, -0.48],
        [-47, 7.61, 7.91],
        [-41, 7.35, 7.86, 0.47],
        [-36, 7.64, 8.42, 0.41],
        [-27, 8.46, 9.31, 0.21],
        [-19, 9.35, 10.67, 0.11],
        [-13, 9.74, 11.24],
        [-9, 9.92, 11.46, -0.23],
        [-5, 9.85, 11.38, -0.4],
        [-1, 9.2, 10.17, -0.25],
        [3, 7.22, 7.59],
        [6, 0.1, 0.1],
      ],
      pants,
      (x, y, z, a) => {
        const outer = sin(a) * side
        const rear = Math.max(0, -cos(a))
        const fold = (t) => 0.39 * bell(t / 1.7) - 0.31 * bell((t + 1.43) / 1.2)
        const knee = (0.52 + 0.73 * rear) * (fold(y + 43.6 - 2.85 * outer) + 0.82 * fold(y + 38.1 + 2.27 * outer))
        const hem = fold(y + 70.6 + 1.66 * sin(2 * a)) + 0.68 * fold(y + 74 - 1.18 * outer)
        const pressed = 0.34 * bell(a / 0.156) * wave(y, -8, -19) * wave(y, -80, -77)
        const diagonal = y + 14.05 + 5.6 * outer + 1.15 * sin(a * 2)
        const thigh = 0.9 * fold(diagonal) + 0.53 * fold(diagonal + 4.8) + 0.76 * rear * fold(y + 15 - 3 * outer)
        const seam = bell((a - (side * PI) / 2) / 0.095)
        const r =
          wave(y, 1, -8) *
          (0.14 * sin(7 * a + 0.08 * y) + 0.12 * sin(4 * a - 0.11 * y) + 0.09 * seam + knee + hem + thigh + pressed)
        const c = rgb(pants)
          .clone()
          .multiplyScalar(
            1 +
              r * 0.46 -
              0.24 * bell((y + 77.6) / 0.64) -
              0.13 * seam -
              0.22 * wave(-outer, 0.4, 1) * wave(y, -29, -7) -
              0.19 * wave(y, -11, -0.6),
          )
        const grade = adjust + (woman ? 0.063 * wave(y, -34, -10) : 0)
        const legX = (x + r * sin(a)) * grade,
          legZ = z + r * cos(a)
        if (!pelvis || y < -22) return [legX, y, legZ, c]
        // A thigh ring grows into half a waistband. Extend the rear
        // panel out over the seat, then tuck it back under the belt.
        const t = (side * a + 2.25 * PI) % tau
        const frontEdge = 1.5 * PI
        const angle = t <= frontEdge ? (t * 2) / 3 : PI + 2 * (t - frontEdge)
        const entry = wave(y, -18.8, -7.98)
        const trim = wave(y, -8, 6)
        const crown = bell((y + 1.55) / 5.38)
        const width = (20.38 - 0.83 * trim + 0.54 * crown) * (woman ? 0.963 : 1)
        const depth = (13.32 + 2.15 * trim + 0.97 * crown) * (woman ? 0.93 : 1)
        const waistX = width * Math.max(0, sin(angle))
        const dart = bell((y + 5.8 - 0.156 * waistX) / 0.91) * Math.max(0, cos(angle))
        const slit =
          bell((y + 2.8 + 0.044 * waistX) / 0.59) *
          wave(waistX, 3, 6) *
          wave(waistX, 17, 14) *
          Math.max(0, -cos(angle))
        const seamShade = bell(waistX / 0.86)
        const waistZ =
          lerp(-0.27, 0.95, trim) +
          depth * cos(angle) -
          0.18 * dart +
          0.22 * slit -
          0.14 * seamShade * cos(angle) +
          0.08 * sin(15 * angle) * wave(y, 4, -5)
        c.lerp(
          rgb(pants)
            .clone()
            .multiplyScalar(
              1 -
                0.25 * seamShade -
                0.24 * dart -
                0.42 * slit -
                0.27 * wave(y, 0.47, 4) -
                0.36 * wave(t, frontEdge, frontEdge + 0.12),
            ),
          entry,
        )
        return [lerp(legX, side * (waistX - 10.45), entry), y, lerp(legZ, waistZ, entry), c]
      },
      hero ? 32 : 14,
      hero ? 68 : 22,
    )
  }
  if (pelvis) {
    // Remove the internal faces above the inseam. The matching border
    // vertices of each trouser leg now have identical pelvis weights.
    const idx = []
    for (let j = 0; j < part.idx.length; j += 3) {
      const tri = part.idx.slice(j, j + 3)
      if (tri.some((v) => part.xyz[v * 3 + 1] < -7.98 || abs(part.xyz[v * 3] + 10.45 * side) > 0.00001))
        idx.push(...tri)
    }
    part.idx = idx
  }
  skinMesh(part, !arm && hero ? cotton() : matte)
  const axis = V(),
    bend = V(),
    joint = V(),
    end = V()
  const x = V(),
    y = V(),
    z = V(),
    matrix = new T.Matrix4()
  function align(quaternion, p, q) {
    y.subVectors(p, q).normalize()
    // Use the same hinge across both segments to avoid twisting the
    // skinned mesh when a wrist swings past a shoulder.
    x.crossVectors(axis, bend)
      .multiplyScalar(arm ? 1 : -1)
      .normalize()
    z.crossVectors(x, y).normalize()
    quaternion.setFromRotationMatrix(matrix.makeBasis(x, y, z))
  }
  const down = V(0, -1, 0)
  const inverseLower = new T.Quaternion()
  const wristFrame = new T.Quaternion()
  const fromHand = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2)
  function solve(start, target, pole, direction) {
    axis.subVectors(target, start)
    const length = Math.max(axis.length(), abs(upper - lower) + 0.05)
    const reach = upper + lower - 2.5
    const dist = length < reach ? length : reach + 2.4 * Math.tanh((length - reach) / 2.4)
    axis.normalize()
    bend.copy(pole).addScaledVector(axis, -axis.dot(pole)).normalize()
    const along = (dist * dist + upper * upper - lower * lower) / (2 * dist)
    joint
      .copy(start)
      .addScaledVector(axis, along)
      .addScaledVector(bend, sqrt(Math.max(0, upper ** 2 - along ** 2)))
    end.copy(start).addScaledVector(axis, dist)
    a.position.copy(start)
    align(a.quaternion, start, joint)
    align(b.quaternion, joint, end)
    if (wrist && direction) {
      z.copy(direction).normalize().applyQuaternion(inverseLower.copy(b.quaternion).invert())
      // The bisector of forearm and hand gives both sides the same
      // cross section without pinching the crease at the wrist.
      z.add(down)
      if (z.lengthSq() < 1e-6) z.copy(down)
      wrist.quaternion.setFromUnitVectors(down, z.normalize())
      wristFrame.copy(b.quaternion).multiply(wrist.quaternion).multiply(fromHand)
    }
    b.quaternion.premultiply(a.quaternion.clone().invert())
    return end
  }
  return { solve, end, joint, wristFrame }
}

function spectatorHand(parent, style, side) {
  const { skin, woman } = style
  const hand = group(parent)
  const palm = new Parts(false)
  const nail = woman ? 0xb63838 : mix(skin, 0xffd1b5, 0.56)
  const s = -side
  hand.scale.setScalar(woman ? 0.9 : 0.966)
  palm.egg(skin, 0, 0, -0.87, 2.21, 4.14, 6.2, 0, 9)
  palm.egg(skin, 0, 0, -4.92, 2.56, 3.16, 3.63, 0, 8)
  palm.egg(skin, s * 0.95, 1, -1.15, 1.72, 2.63, 3.94, 0, 9)
  palm.stroke(
    skin,
    (t) => 1.51 - 0.54 * t,
    [
      [0, 1.6, -3],
      [s * 2.3, 3.21, -0.8],
      [s * 3.28, 3.5, 2.82],
      [s * 2.98, 3.8, 5.1],
    ],
    5,
  )
  palm.egg(skin, s * 2.98, 3.8, 4.96, 0.97, 1, 1.06, 0, 8)
  palm.egg(nail, s * 3.1, 4.59, 4.91, 0.53, 0.23, 0.79, 0, 7)
  if (style.grandma && side === 1) {
    palm.egg(0x211c1c, 1, 2.48, 8.78, 0.57, 0.39, 1.25)
  }
  for (let i = 0; i < 4; i++) {
    const y = 2.75 - 1.8 * i,
      len = [6.87, 7.66, 7.2, 5.74][i]
    const finger = (t) => [s * (0.12 + 2.14 * t * t), y * (1.04 + 0.081 * t), 2.5 + len * t]
    palm.stroke(skin, (t) => 0.99 - 0.21 * t + 0.05 * cos(t * PI * 4), finger, 4, 5)
    const [x, b, z] = finger(1)
    palm.egg(skin, x, b, z, 0.78, 0.77, 0.74, 0, 7)
  }
  palm.attach(hand)
  return { hand }
}

function footModel(parent, style, side) {
  const foot = group(parent)
  if (style.hero) return sandal(foot, style, side, Parts, complexionMaterial)
  const skin = new Parts(false),
    shoe = new Parts(false)
  const hue = style.skin,
    tone = style.woman ? 0xda4743 : 0x17485a
  skin.egg(hue, 0, 2, 0, 3.83, 8.75, 4.22)
  skin.egg(hue, 0, -3.72, 3.79, 4.58, 3.78, 9.68)
  skin.egg(hue, 0, -4.78, 9.18, 5.25, 2.57, 6.25)
  for (let i = 0; i < 5; i++) {
    skin.egg(hue, (i - 2) * 1.92 * side, -5.4, 15.5 - i * 0.83, 1.35 - i * 0.12, 1.54 - i * 0.14, 2.68 - i * 0.14)
  }
  skin.attach(foot)
  shoe.loft(
    [
      [-9, 0.2, 0.5, 5.5],
      [-8.93, 5.98, 13.31, 5.7],
      [-8.72, 6.45, 14, 5.7],
      [-7.55, 6.49, 14, 5.7],
      [-7, 6.25, 13.94, 5.7],
      [-6.94, 0.1, 0.1, 5.7],
    ],
    tone,
    null,
    14,
    15,
  )
  shoe.patch(19, 13, (u, v) => {
    const a = PI * (u - 0.5)
    const color = v < 0.09 || v > 0.91 ? 0xf4deac : tone
    return [sin(a) * 6.15, -7.5 + (8.7 - 2.55 * v) * cos(a), 4 + 9.55 * v - 0.74 * sin(PI * u), color]
  })
  const slipper = shoe.attach(foot)
  return { foot, slipper }
}

function snackPlate(parent) {
  const parts = new Parts(false),
    rng = noise(809)
  parts.loft(
    [
      [-1.94, 0.1, 0.1],
      [-1.44, 6.72, 6.72],
      [0.77, 10.4, 10.4],
      [1.08, 10.4, 10.4],
    ],
    0xfaf0cd,
    undefined,
    20,
  )
  parts.egg(0xece7da, 0, 0, 0, 10.34, 0.96, 10.34, 0, 21)
  parts.stroke(0x3477a3, 0.39, (t) => [sin(t * tau) * 10.28, 1.05, cos(t * tau) * 10.28], 24)
  for (let i = 0; i < 31; i++) {
    const a = tau * rng(),
      d = sqrt(rng()) * 8.19
    parts.egg(i % 2 ? 0x24212b : 0x4a3326, d * sin(a), 0.81 + rng() * 0.59, d * cos(a), 0.6, 0.49, 1.14, a, 6)
  }
  return parts.attach(parent, matte, false)
}

const contactMat = new T.MeshBasicMaterial({
  transparent: true,
  vertexColors: true,
  depthWrite: false,
  side: T.DoubleSide,
  toneMapped: false,
})
function footprint(parent) {
  // Two soft contact patches in one mesh. Keep them flat on the floor even as
  // the feet lift and rotate, and tighten their opacity at each planted step.
  const geo = new T.BufferGeometry(),
    colors = [],
    indices = []
  const steps = 14
  for (let foot = 0; foot < 2; foot++) {
    const base = colors.length / 4
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < steps; i++) {
        colors.push(0.013, 0.006, 0.002, [0.71, 0.46, 0][ring])
        if (ring) {
          const a = base + ring * steps + i,
            b = base + ring * steps + ((i + 1) % steps)
          indices.push(a, b, a - steps, b, b - steps, a - steps)
        }
      }
  }
  const pos = new T.Float32BufferAttribute(new Float32Array((colors.length / 4) * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const color = new T.Float32BufferAttribute(colors, 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', color)
  geo.setIndex(indices)
  const mesh = new T.Mesh(geo, contactMat)
  mesh.frustumCulled = false
  parent.add(mesh)
  return (foot, index) => {
    const dir = foot.rotation.y,
      falloff = sat((24 - foot.position.y) / 15)
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < steps; i++) {
        const j = (index * 3 + ring) * steps + i,
          angle = (i / steps) * tau
        const w = ring === 0 ? 0 : ring === 1 ? 0.57 : 1
        const x = sin(angle) * w * 10.7,
          z = 6 + cos(angle) * w * 18.6
        pos.setXYZ(
          j,
          foot.position.x + x * cos(dir) + z * sin(dir),
          0.34,
          foot.position.z - x * sin(dir) + z * cos(dir),
        )
        color.setW(j, falloff * (ring === 0 ? 0.75 : ring === 1 ? 0.47 : 0))
      }
    pos.needsUpdate = true
    color.needsUpdate = true
  }
}

const roles = {
  uncle: [1, 0xe0a07b, 0x261f1b, 0xf32919, 0x363446, 0x9e1317],
  lin: [0.955, 0xf1b38e, 0x3f2220, 0xe79924, 0x293547, 0x223547],
  ho: [1.009, 0xd2956e, 0x45403c, 0x153867, 0x343237, 0x10213d],
  matriarch: [0.903, 0xe1a581, 0xaaa19a, 0x6f1e47, 0x272333, 0x481131],
  aunt: [0.93, 0xecad8b, 0x291a1a, 0x17595f, 0x231f2b, 0x0b3939],
  kid: [0.665, 0xf3b48c, 0x2b2124, 0xffbc32, 0x1a497a, 0xa04919],
  brother: [1.02, 0xd89062, 0x2e2722, 0x4473a1, 0x2d353b, 0x1f3651],
  grandma: [0.91, 0xe7ac87, 0x948681, 0x942843, 0x3a2832, 0x621730],
  cousin: [0.94, 0xefac84, 0x462b27, 0xf37b46, 0x41405a, 0xbe3823],
}

export function createActor(role) {
  const [size, skin, hair, shirt, pants, trim] = roles[role]
  const hero = role === 'uncle' || opponents.some((o) => o.role === role)
  const woman = ['grandma', 'cousin', 'aunt', 'lin', 'matriarch'].includes(role)
  const kid = role === 'kid',
    uncle = role === 'uncle'
  const style = {
    role,
    hero,
    woman,
    kid,
    uncle,
    skin,
    hair,
    shirt,
    pants,
    trim,
    floral: role === 'aunt',
    grandma: role === 'grandma',
  }
  const root = new T.Group()
  root.name = role
  const model = group(root),
    torso = group(model),
    skull = group(torso)
  model.scale.setScalar(0.01 * size)
  bodyModel(torso, style)
  const { eye, lipMesh, animateFace } = headModel(skull, style)
  skull.position.set(0, 59.7, 4.95)
  skull.scale.setScalar(kid ? 1.29 : woman ? 0.984 : 1.035)
  if (role === 'lin') skull.scale.multiply(V(0.93, 1.006, 0.96))
  if (role === 'ho') skull.scale.multiply(V(0.963, 1.048, 1.012))
  if (role === 'matriarch') skull.scale.multiply(V(1.062, 0.973, 1.01))
  if (role === 'cousin') skull.scale.x *= 0.91
  if (role === 'grandma') skull.scale.y *= 0.96
  const spine = hero ? dressSpine(torso, skull, woman ? 19.4 : 21.8) : null
  const neck = new T.Quaternion(),
    gaze = V()
  const contacts = footprint(model)
  const bowl = style.grandma ? snackPlate(model) : null
  const primarySide = uncle || role === 'kid' ? -1 : 1
  const gait = hero ? new Footwork(size, primarySide) : null
  const limbs = [primarySide, -primarySide].map((side) => ({
    side,
    aim: V(),
    armFollow: new Follow(),
    handTurn: new Turn(),
    arm: limb(model, style, true, side),
    leg: limb(model, style, false, side),
    ...(hero ? createHand(model, style, side, Parts, complexionMaterial) : spectatorHand(model, style, side)),
    ...footModel(model, style, side),
  }))
  if (hero)
    model.traverse((o) => {
      if (o.material === matte && o !== lipMesh) o.material = complexionMaterial
    })
  const bagPoint = kid ? V() : null
  const primary = V(),
    secondary = V(),
    headPoint = V(),
    torsoPoint = V()
  const phone = new T.Group()
  if (!hero) {
    const cover = new T.Mesh(new T.BoxGeometry(8.3, 16, 1.4), new T.MeshStandardMaterial({ color: 0x24232d }))
    const screen = new T.Mesh(new T.PlaneGeometry(7.56, 14.9), new T.MeshBasicMaterial({ color: 0xffeab4 }))
    screen.position.z = -0.76
    screen.rotation.y = PI
    phone.add(cover, screen)
    model.add(phone)
  }
  const inverse = new T.Matrix4()
  const hip = V(),
    ankle = V(),
    pole = V(),
    shoulder = V(),
    palm = V(),
    wrist = V(),
    offset = V()
  const position = V(),
    prior = V(),
    stride = V()
  let step = 0,
    seatMix,
    tLast,
    pace = 0,
    breathing = 0,
    breathTime = 0
  const lastTorso = V(),
    hips = new Follow(),
    bodyTurn = new Turn(),
    headTurn = new Turn()
  let voice = 0,
    attention = 0,
    followUp = 0
  function pose(p) {
    const {
      action = 'idle',
      time = 0,
      dt = 1 / 60,
      speed = 0,
      seed = 0,
      talk = 0,
      progress = 0,
      seated = action === 'sit' || action === 'eat',
    } = p
    const t = time + seed,
      u = sat(progress)
    const title = action === 'title',
      tug = action === 'tug',
      guard = action === 'guard'
    const dodge = action === 'dodge',
      hit = action === 'stun',
      run = action === 'run'
    const punch = ['attack', 'heavy', 'parry', 'kid', 'shake', 'palm'].includes(action)
    const flurry = action === 'palm' ? pulse(u, 0.03, 0.19, 0.7, 0.98) : 0
    const alternate = flurry * sin((u - 0.013) * PI * 10)
    const beckon = action === 'family' ? pulse(u, 0, 0.21, 0.5, 0.85) : 0
    const thrust =
      action === 'kid'
        ? pulse(u, 0.16, 0.5, 0.72, 0.99)
        : action === 'family'
          ? pulse(u, 0.46, 0.68, 0.76, 0.97)
          : punch
            ? pulse(u, 0.03, action === 'parry' ? 0.24 : 0.38, 0.55, 0.96)
            : 0
    const windup = action === 'charge' ? smooth(u) : action === 'heavy' ? 1 - smooth(u / 0.31) : 0
    const feint = action === 'feint' ? sin(u * PI) : 0
    const serious = p.serious || action === 'threat'
    const win = action === 'win',
      lost = action === 'lose'
    const stun = hit ? (1 - smooth((u - 0.08) / 0.89)) * (1 - 0.22 * sin(u * PI)) : 0
    const evade = dodge ? sin(PI * u) : 0
    const reset = p.reset || tLast === undefined || time < tLast || time - tLast > 0.25
    tLast = time
    const ease = reset ? 1 : 1 - exp(-Math.max(0, dt) * 15)
    seatMix = reset ? +seated : lerp(seatMix, +seated, 1 - exp(-dt * 9))
    const sit = seatMix
    model.updateWorldMatrix(true, false)
    inverse.copy(model.matrixWorld).invert()
    position.setFromMatrixPosition(model.matrixWorld)
    const amount = smooth(speed / 2.3)
    pace = lerp(pace, amount, ease)
    if (!reset && dt > 0) {
      const dx = position.distanceTo(prior)
      if (dx > 0.0001 && dx < 0.2 && amount > 0.15) {
        stride.subVectors(position, prior).transformDirection(inverse)
        step += (dx * 4.84) / size
      } else step += dt * (run ? 12 : 8)
    } else {
      stride.set(0, 0, 1)
      step = seed
    }
    prior.copy(position)
    breathing = lerp(breathing, pace, ease * 0.22)
    breathTime = reset ? t * 2.95 : breathTime + dt * (2.95 + breathing * 2.47)
    const puff = sin(breathTime) * (0.68 + 0.46 * breathing)
    const pull = tug ? sin(22 * t) * 0.76 + 0.14 : 0
    const bounce = title ? 0.88 * sin(8 * t) : 0
    const cheer = action === 'cheer' || win
    const motion = gait?.update({
      matrixWorld: model.matrixWorld,
      inverse,
      dt,
      reset,
      action,
      progress: u,
      windup,
      evade,
      thrust,
      stun,
    })
    const footwork = motion?.swing ?? sin(step) * pace
    const stoop = p.stoop || 0
    const brace = +(title || tug)
    const receive = p.receive || 0
    const pressure = p.pressure || 0
    const rush = action === 'attack' || action === 'heavy'
    const leadIn = rush ? pulse(u, 0, 0.075, 0.09, 0.235) : 0
    const load = windup + 0.32 * leadIn
    const stroke = thrust * (action === 'shake' ? 0.42 : 1)
    const effort = sat(0.57 * windup + 0.64 * stun + 0.37 * evade + 0.41 * stroke + 0.29 * brace + 0.22 * pressure)
    const ahead = motion?.ahead ?? pace
    const lateral = motion?.lateral || 0
    const setBack = hit ? pulse(u, 0.13, 0.32, 0.42, 0.96) : 0
    const settle = evade ? pulse(u, 0.49, 0.69, 0.74, 0.98) : 0
    const crouch =
      7.5 * stoop +
      6.4 * load +
      6.7 * evade +
      4 * settle +
      3.8 * stroke +
      4.5 * setBack +
      4 * feint +
      (guard ? 2.4 : 0)
    const rest = hero ? 0.77 * sin(t * 1.64) + 0.47 * sin(t * 2.71 + 0.16) : 0
    const sway =
      (motion?.sway ?? pace * 2.85 * sin(step - 0.27)) +
      primarySide * (rest + 3 * evade + 2 * stun - 1.72 * load + 2.1 * stroke)
    const height = hero ? (title ? 86.9 : 87.6 - 1.45 * pace) : 84.1
    const baseY = lerp(
      height +
        0.42 * puff +
        (motion?.bob ?? 3.2 * pace * (abs(cos(step)) - 0.91)) -
        crouch +
        0.48 * bounce -
        0.75 * pressure,
      52 / size,
      sit,
    )
    const lean =
      0.054 +
      0.177 * stoop +
      0.079 * brace +
      0.063 * pressure +
      0.115 * stroke -
      0.06 * beckon -
      0.102 * load -
      0.187 * stun +
      0.093 * setBack +
      0.129 * ahead +
      0.026 * pull +
      0.154 * evade +
      0.017 * puff +
      0.185 * feint -
      0.085 * receive +
      (lost ? 0.24 : 0) -
      (win ? 0.057 : 0)
    // In local +Z, yawing in the opposite direction from the reaching
    // shoulder brings that shoulder forwards. Hips initiate a throw.
    const drive = rush ? pulse(u, 0.065, 0.25, 0.44, 0.83) : stroke
    const pelvisYaw = (motion?.hipYaw || 0) + primarySide * (0.068 * load - 0.055 * drive + 0.068 * brace)
    const tilt =
      primarySide * (-0.12 * evade - 0.103 * stun + 0.064 * feint - 0.052 * stroke + 0.028 * load) -
      0.036 * footwork -
      0.15 * lateral
    const twist =
      primarySide *
        ((title ? 0.152 : 0.052) -
          0.144 * stroke +
          0.17 * load +
          0.019 * puff -
          0.122 * alternate -
          0.2 * beckon +
          0.075 * receive -
          0.05 * pressure) -
      0.135 * footwork
    torso.position.set(
      sway * (1 - sit),
      baseY,
      pull * 1.8 + drive * 3.63 - load * 3.4 - 2.5 * receive + pressure * 1.66 + evade * 1.76,
    )
    torso.rotation.set(
      hero ? lean * 0.25 : lean,
      hero ? pelvisYaw : -0.14 * footwork,
      hero ? (motion?.hipTilt || 0) + 0.21 * tilt : tilt,
      'YXZ',
    )
    torso.position.copy(hips.step(lastTorso, torso.position, dt, reset, 36, 132))
    torso.quaternion.copy(bodyTurn.step(torso.quaternion, dt, reset, 32, 3.8))
    if (motion) {
      let drop = 0
      for (const foot of motion.feet) {
        hip
          .set(foot.side * 10.45, -1.98, 0)
          .applyQuaternion(torso.quaternion)
          .add(torso.position)
        const v = offset.subVectors(hip, foot.position)
        drop = Math.max(drop, v.y - Math.sqrt(Math.max(0, 79.6 ** 2 - v.x * v.x - v.z * v.z)))
      }
      torso.position.y -= Math.min(4, drop)
    }
    torso.updateMatrix()
    spine?.move({
      lean: lean * 0.95,
      twist,
      tilt: tilt * 0.85,
      breath: puff,
      dt,
      reset,
      primary: primarySide,
      guard: +guard,
      stroke,
      load,
      receive,
      cheer: +cheer,
      effort,
      beckon,
      step: footwork,
      flurry: alternate,
      brace,
      pressure,
    })
    const chestMatrix = spine?.matrix || torso.matrix
    if (bagPoint) bagPoint.set(0, 46, -22).applyMatrix4(chestMatrix).applyMatrix4(model.matrixWorld)
    voice = lerp(voice, +!!talk, ease)
    const phrase = 0.54 + 0.26 * sin(23 * t + 0.9 * sin(7 * t)) + 0.14 * cos(39 * t) + 0.063 * sin(9 * t)
    const speech = p.phonation?.open ?? voice * phrase
    const characterBeat = role === 'lin' ? 0.76 : role === 'ho' ? -0.36 : role === 'matriarch' ? -0.51 : 0
    const glanceDown = hero
      ? sat(
          0.12 +
            0.24 * bell(sin(t * 1.38) / 0.33) +
            0.46 * stoop +
            0.24 * load +
            0.29 * stroke +
            0.15 * receive +
            0.23 * feint,
        )
      : 0
    // The eyes lead a turn and the head catches up. Balance the neck
    // against the current rib orientation instead of the requested pose.
    const glance = p.glance || 0
    const pitch = hero
      ? (uncle ? 0.128 : role === 'ho' ? 0.11 : role === 'lin' ? 0.035 : role === 'matriarch' ? -0.057 : -0.028) +
        glanceDown * 0.33 +
        0.19 * stoop -
        0.074 * stun
      : 0.025 * puff
    // A listener dips the chin once as the other person starts to speak.
    // The slower response settles into a slight tilt, leaving the jaw free
    // to lead the next line. No speech oscillator on voiced dialogue.
    const listening = hero ? (p.listening ?? 0) * (1 - pressure) : 0
    attention = lerp(attention, listening, reset ? 1 : 1 - exp(-10 * dt))
    followUp = lerp(followUp, attention, reset ? 1 : 1 - exp(-4.2 * dt))
    const assent = Math.max(0, attention - followUp)
    const nod =
      (1 + 0.57 * characterBeat) * 0.026 * sin((3.57 + characterBeat) * t) +
      0.109 * assent +
      0.029 * speech +
      0.036 * pressure
    const headYaw =
      primarySide *
      ((title ? 0.554 : 0.115) + 0.035 * sin(2.73 * t) - 0.15 * beckon + 0.063 * feint + 0.06 * glanceDown)
    skull.rotation.set(
      pitch + nod + (lost ? 0.24 : win ? -0.14 : 0),
      headYaw + glance,
      primarySide * (0.036 * sin(t * 2.15) - 0.084 * stun + 0.018 * voice + 0.044 * feint - 0.037 * followUp),
      'YXZ',
    )
    if (spine) skull.quaternion.premultiply(neck.copy(spine.orientation).invert())
    skull.quaternion.copy(headTurn.step(skull.quaternion, dt, reset, 24, 3.35))
    skull.updateMatrix()
    headPoint.set(0, 12, 2).applyMatrix4(skull.matrix).applyMatrix4(chestMatrix).applyMatrix4(model.matrixWorld)
    const blinkPhase = (t + 0.28 * sin(0.74 * t) + 0.13 * sin(1.8 * t)) % 3.94
    const blink = hero
      ? Math.max(eyelids(t, woman), 0.38 * setBack, 0.29 * evade)
      : Math.max(
          bell((blinkPhase - 2.37) / 0.092),
          0.83 * bell((blinkPhase - 2.66) / 0.068) * smooth(sin(t * 0.74)),
          0.55 * setBack,
        )
    lipMesh.position.y = 6.4
    if (hero && animateFace) {
      const smile = serious
        ? 0.035
        : win
          ? 0.91
          : lost
            ? 0.18
            : sat(
                0.464 +
                  0.074 * characterBeat +
                  0.235 * brace +
                  0.077 * sin(t * 2.13) +
                  0.16 * voice +
                  0.19 * stroke +
                  0.09 * feint -
                  0.17 * stun,
              )
      let lookX = 0,
        lookY = 0
      if (p.partner) {
        gaze.copy(p.partner)
        if (p.parcel) gaze.lerp(p.parcel, glanceDown * 0.75)
        gaze
          .sub(headPoint)
          .transformDirection(inverse)
          .applyQuaternion(neck.copy(spine.orientation).multiply(skull.quaternion).invert())
        lookX = T.MathUtils.clamp(gaze.x * 1.06, -0.51, 0.51)
        lookY = T.MathUtils.clamp(gaze.y * 1.2 - 0.083, -0.54, 0.4)
      }
      animateFace({
        time: t,
        dt,
        reset,
        smile,
        speech,
        blink,
        frown: +serious,
        lookX,
        lookY,
        effort,
        phonation: p.phonation,
        speechDt: p.speechDt,
        talk,
        win,
        lost,
        glanceDown,
        surprise: sat(0.94 * stun + 0.53 * receive + 0.76 * setBack + 0.41 * evade),
        appeal: sat(0.63 * feint + 0.52 * beckon + 0.32 * voice + 0.28 * guard + 0.24 * (p.listening || 0)),
      })
    } else {
      const frown = lerp(eye.morphTargetInfluences[1], serious ? 1 : 0, ease)
      eye.morphTargetInfluences[0] = blink * (1 - frown)
      eye.morphTargetInfluences[1] = frown
      lipMesh.morphTargetInfluences[0] = speech * (1 - 0.85 * frown)
      lipMesh.morphTargetInfluences[1] = frown
    }
    phone.visible = action === 'film'
    const snack = smooth((cos(t * 2.29) + 0.19) * 1.23)
    if (bowl) {
      bowl.visible = action === 'eat'
      bowl.position.set(-5, baseY + 15 + puff, 35)
      lipMesh.morphTargetInfluences[0] = 0.38 + 0.28 * cos(t * 12.3)
    }
    for (let i = 0; i < 2; i++) {
      const { side: s, arm, leg, foot, hand, slipper, aim, armFollow, handTurn, articulate } = limbs[i]
      const phase = step + (s === -1 ? PI : 0)
      const stepPose = motion?.feet[i]
      const forward = stepPose?.forward ?? sin(phase) * pace,
        lift = Math.max(0, cos(phase)) * pace
      const stance = s === primarySide ? 1 : -1
      const z = lerp(stance * (11 + 5 * windup) * (1 - pace) + stride.z * forward * 25, 43, sit)
      hip.set(s * 10.45, -1.98, 0).applyMatrix4(torso.matrix)
      if (stepPose) ankle.copy(stepPose.position)
      else ankle.set(s * 15.45 + stride.x * forward * 15, 9 + lift * (run ? 17 : 12), z)
      pole.set(s * 0.135 + (stepPose?.rotation.y || 0) * 0.45, 0, 1)
      leg.solve(hip, ankle, pole)
      foot.position.copy(leg.end)
      if (stepPose) foot.rotation.copy(stepPose.rotation)
      else foot.rotation.set(lift * 0.47 - 0.095 * forward, s * 0.12, 0)
      slipper.visible = p.slipper !== false || i === 1
      if (!slipper.visible) foot.position.y -= 1.6
      limbs[i].bendAnkle?.(leg)
      contacts(foot, i)
      if (spine) spine.socket(s, shoulder)
      else shoulder.set(s * (woman ? 19.4 : 21.8), 50, 0).applyMatrix4(torso.matrix)
      const target = i ? p.otherHand : p.hand
      const grip = i ? p.otherGrip || 0 : p.grip || 0
      const approach = i ? p.otherGrip || p.handshake : p.approach
      const bind = i ? p.fixedGrip : p.primaryBind
      const open = (p.carrying ? i * 0.58 : i ? 0.44 : 0.82) * (1 - pace)
      const explain = open * (0.42 + 0.28 * sin(2.06 * t + 1.7 * i) + 0.3 * voice)
      // Alternate a palm-out refusal with a small gesture back towards
      // the chest. The hands are out of phase, even when standing still.
      const freeHand = hero && (action === 'idle' || action === 'walk') ? (1 - pace) * (1 - grip) : 0
      const phrasePhase = t * ((woman ? 2.16 : 1.8) + 0.67 * characterBeat) + (woman ? 0.97 : 0)
      const refuse = i || p.carrying ? 0 : freeHand * smooth(0.36 + 0.58 * sin(phrasePhase) + 0.27 * voice)
      const beckoning = !i ? 0 : freeHand * smooth(0.45 + 0.39 * cos(phrasePhase + 0.52) + 0.3 * voice)
      const withdraw = i && !p.carrying ? freeHand * (0.55 + 0.32 * sin(phrasePhase - 0.56)) : 0
      if (target && approach === 1) {
        palm.copy(target).applyMatrix4(inverse)
      } else {
        const x = s * (20.3 + 3.4 * sin(t * 1.92 + i) + 5.7 * explain)
        palm.set(
          x,
          baseY + 14 + 6 * (1 - i) + 1.4 * puff + 13 * explain + 1.6 * sin(t * 3.14 + i * 2),
          29 + 9 * explain + 2.1 * cos(t * 2.43 + i),
        )
        if (!title) {
          palm.y -= 5 * pace + forward * 9
          palm.z -= forward * 20 + pace * 7
          palm.x += s * pace * 8
        }
        if (title || guard || tug) {
          const brace = guard ? Math.sin(t * 7.43 + i * 1.74) : 0
          palm.set(
            s * (14 + 4 * i + 1.97 * brace),
            baseY + 35 + 6 * i + puff + pull + 1.85 * brace,
            (i ? 31 : 42) + pull + 1.42 * brace,
          )
        } else if (action === 'family') {
          const wave = beckon * (i ? 1 : 0.56)
          palm.set(s * (19 + 21 * wave), baseY + 28 + (57 + 7 * sin(14 * t)) * wave, 35 - 19 * wave)
        } else if (punch) {
          const strike = (i ? -1 : 1) * alternate
          const reach = flurry ? 7 * flurry + strike * 19 : (i ? -10 : 23) * thrust
          palm.set(
            s * (19 - 4 * thrust + 3 * strike + (i ? 6 : 0) * thrust),
            baseY + 21 + 8 * i + 5 * thrust + 3.6 * strike + puff,
            34 + reach,
          )
          if (i && action === 'heavy') palm.add(offset.set(3 * s, 3, 9).multiplyScalar(windup))
        } else if (windup || evade || hit) {
          palm.set(
            s * (24 + 14 * stun + 6 * evade),
            baseY + 24 + stun * 22 + 7 * windup - evade * (i ? 12 : -6),
            29 + 10 * windup - (i ? 22 : -6) * evade,
          )
        } else if (feint) {
          palm.y -= feint * 16
          palm.z -= feint * 12
        } else if (serious) {
          palm.set(s * (i ? 17 : 27), baseY + (i ? 41 : 6), i ? 40 : 14)
        } else if (cheer) {
          palm.set(s * (39 + sin(t * 8) * 10), baseY + 94 + sin(t * 10 + i) * 8, 16)
        } else if (lost) {
          palm.set(s * 15, baseY + 53, 42)
        } else if (action === 'clap') {
          palm.set(s * (2.3 + abs(sin(8 * t)) * 13), baseY + 32 + puff, 42)
        } else if (action === 'eat') {
          if (i) palm.set(-9, baseY + 11 + puff, 34)
          else palm.set(2, baseY + 20 + puff + 35 * snack, 34 - 10 * snack)
        } else if (action === 'film') {
          palm.set(s * 6.1, baseY + 52 + puff, 39)
          phone.position.set(0, palm.y + 1, 39.62)
        } else if (seated) {
          palm.set(s * 16, baseY + 12 + puff, 36)
        } else if (!hero) {
          palm.set(s * (31 + sin(t + i)), baseY - 7 - 4 * forward, 15 - 29 * forward)
        }
        if (freeHand) {
          palm.x += s * (refuse * (4.33 * cos(t * 7.16) + 1.64) - withdraw * 11.7 - 3.1 * beckoning)
          palm.y += refuse * (9.2 + 2.33 * sin(t * 7.23)) + withdraw * 18.53 + beckoning * 6.1
          palm.z += refuse * (3.24 + 2.63 * sin(t * 7.36)) - withdraw * 10.41 + beckoning * 4.5
        }
        if (target && approach) palm.lerp(offset.copy(target).applyMatrix4(inverse), smooth(approach))
      }
      if (hero && !i && p.carrying && !title && !tug) {
        const loose = (1 - Math.max(receive, thrust, stoop, load)) * (1 - evade)
        palm.z -= forward * 6 * loose
        palm.y += ((motion?.bob || 0) - forward * 3.5) * loose
      }
      palm.copy(
        armFollow.step(
          aim,
          palm,
          dt,
          reset,
          target && approach ? 30 + 16 * approach : flurry ? 45 : punch ? 35 : 27,
          flurry ? 455 : hero ? 295 : 265,
        ),
      )
      // Once both characters are holding on, the paper supplies the
      // shared trajectory. Independent filters would pull the fingers
      // through opposite sides as the paper shakes.
      if (!i && p.support) {
        // Keep the free motion along the paper. Constrain only the palm's
        // depth so the two hands can arrive from different directions.
        offset.copy(p.support).applyMatrix4(inverse).sub(palm)
        const normal = wrist.copy(p.planeNormal).transformDirection(inverse)
        palm.addScaledVector(normal, normal.dot(offset) * bind)
        // Slide the palm just far enough along the short axis for the
        // thumb to wrap the edge. Preserve the arc up and down the paper.
        if (p.edgeAxis) {
          const axis = wrist.copy(p.edgeAxis).transformDirection(inverse)
          palm.addScaledVector(axis, 1.79 * Math.tanh(axis.dot(offset) / 1.79) * bind)
        }
      }
      if (p.fixedGrip && target) {
        palm.lerp(offset.copy(target).applyMatrix4(inverse), p.fixedGrip)
        aim.copy(palm)
      }
      // Let the open hand follow the forearm rather than pointing along
      // the shoulder-to-hand line. A first solve estimates the elbow;
      // the final solve pins the wrist after rotation and finger posing.
      pole.set(s * (0.39 + 0.15 * grip + 0.14 * effort), -1, -1.03)
      if (hero && grip < 1) {
        arm.solve(shoulder, palm, pole)
        offset.subVectors(palm, arm.joint).normalize()
      } else offset.subVectors(palm, shoulder).normalize()
      const pitch = Math.asin(T.MathUtils.clamp(offset.y, -0.96, 0.96))
      const yaw = Math.atan2(offset.x, Math.max(0.3, offset.z)) * 0.84
      const push = flurry
      const palmOut = guard ? 1 : Math.max(push, refuse * 0.86)
      const relax = 0.087 + 0.094 * forward - 0.23 * explain
      hand.rotation.set(
        lerp(
          -pitch * 0.78 + relax + 0.046 * puff - 0.12 * beckoning,
          -1.25 + 0.17 * i + 0.104 * sin(t * 6.56 + i),
          palmOut,
        ),
        lerp(yaw - s * 0.57 * withdraw, -s * (0.18 + 0.27 * i + 0.135 * sin(7.91 * t)), palmOut),
        s *
          lerp(
            0.102 - 0.81 * explain + 0.106 * forward - 0.58 * beckoning + 0.79 * withdraw,
            1.28 - 0.26 * i + 0.102 * sin(t * 5.9),
            palmOut,
          ),
        'YXZ',
      )
      const socket = i ? p.otherRotation : p.gripRotation
      if (socket && grip) hand.quaternion.slerp(socket, grip)
      if (!hero)
        hand.rotation.set(
          -pitch * 0.84 + relax + 0.046 * puff,
          yaw,
          s * (0.14 + 0.77 * explain + 0.106 * forward),
          'YXZ',
        )
      if (action === 'film') hand.rotation.set(-1.15, 0, -s * 0.85)
      if (action === 'clap') hand.rotation.set(-0.67, 0, 0)
      if (action === 'eat') hand.rotation.set(i ? 0 : 0.61 - 2.55 * snack, 0, i ? 1.4 : 0.07)
      const rotation = handTurn.step(hand.quaternion, dt, reset, 36, 9)
      hand.quaternion.copy(rotation)
      // Converge onto the socket without a wrist snap on a broken guard.
      if (socket && grip)
        hand.quaternion.rotateTowards(socket, Math.min(hand.quaternion.angleTo(socket) * smooth(grip), dt * 5.1))
      if (socket && bind && title) hand.quaternion.copy(socket)
      else if (socket && bind)
        hand.quaternion.rotateTowards(socket, Math.min(bind * hand.quaternion.angleTo(socket), dt * 2.42))
      // Feed the corrected pose back into the wrist filter. Otherwise
      // at high refresh rates the next tick restarts from the lagging
      // unconstrained orientation and the thumb cuts into the paper.
      if (socket && grip) {
        rotation.copy(hand.quaternion)
        handTurn.lead.slerp(rotation, smooth(grip))
      }
      offset.set(0, 0, wristDepth * hand.scale.x).applyQuaternion(hand.quaternion)
      wrist.copy(palm).sub(offset)
      const endpoint = arm.solve(shoulder, wrist, pole, offset)
      hand.position.copy(endpoint).add(offset)
      articulate?.({
        wristFrame: arm.wristFrame,
        dt,
        reset,
        time: t,
        grip,
        block: guard ? 1 : refuse * 0.8,
        point: +(serious && i === 1),
        push,
        curl: 0.42 * pace + 0.4 * load + 0.25 * (1 - open),
        offer: explain + beckoning * 0.33,
        release: i ? 0 : p.release,
        pinch: (i ? p.fixedGrip : bind) || 0,
        held: +!!(grip && (title || tug || (!i && p.carrying))),
        stress: effort,
        title,
        shaking: i ? p.handshake || 0 : 0,
        spread: Math.max(stun, evade, feint, +cheer),
      })
      const center = i ? secondary : primary
      center.copy(hand.position).applyMatrix4(model.matrixWorld)
    }
    torsoPoint
      .set(0, spine ? 4 : 33, 1)
      .applyMatrix4(chestMatrix)
      .applyMatrix4(model.matrixWorld)
  }
  return {
    root,
    pose,
    primary,
    secondary,
    slipper: hero ? limbs[0].slipper : null,
    headPoint,
    torsoPoint,
    bagPoint,
    handScale: size * limbs[0].hand.scale.x,
  }
}
