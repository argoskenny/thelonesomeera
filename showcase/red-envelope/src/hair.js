import * as T from 'three'
import { sweptHair } from './coiffure.js'

const { sin, cos, PI, abs, exp, sqrt } = Math
const tau = 2 * PI
const g = (x) => exp(-x * x)
const blend = T.MathUtils.lerp
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
let fibre

// Strand coordinates follow each lock, so the comb marks and specular
// breakup stay in the same place through a head turn.
function hairMaterial() {
  if (fibre) return fibre
  const w = 512,
    h = 128
  const albedo = new Uint8Array(w * h * 4),
    normals = new Uint8Array(w * h * 4)
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) {
      const x = (tau * i) / w,
        y = (tau * j) / h
      const a = x + 0.012 * cos(y + 9 * x) + 0.004 * cos(3 * y + 8 * x)
      const cut = sin(87 * a) + 0.55 * cos(157 * a + 2.05 * sin(13 * x - y)) + 0.36 * cos(202 * a - y)
      const glint = sin(23 * a + 2.53 * cos(4 * x)) * sin(y + 13 * x)
      const k = T.MathUtils.clamp(166 + 44 * cut + 29 * glint + 12 * sin(4 * y + 14 * x), 45, 255)
      const p = 4 * (i + j * w)
      albedo.set([k, k, k, 255], p)
      const nx = 0.38 * cos(87 * a) - 0.26 * sin(157 * a + 2.05 * sin(13 * x - y)) - 0.12 * sin(202 * a - y)
      normals.set([127 + 123 * nx, 127 + 6 * glint, 127 + 127 * sqrt(1 - nx * nx), 255], p)
    }
  function tex(data) {
    const t = new T.DataTexture(data, w, h)
    t.wrapT = t.wrapS = T.RepeatWrapping
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  }
  fibre = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: tex(albedo),
    normalMap: tex(normals),
    roughness: 0.552,
    normalScale: new T.Vector2(0.48, 0.31),
  })
  fibre.name = 'Combed hair'
  return fibre
}

const V = (x, y, z) => new T.Vector3(x, y, z)
export function hairStyle(parent, style, Parts, profile, rand) {
  const locks = new Parts(true),
    ends = new Parts(true)
  const solid = new T.Color(style.hair)
  const light = new T.Color(style.woman ? 0x8f5b44 : 0xb5a598)
  const color = (k) => solid.clone().lerp(light, k)
  if (style.role !== 'aunt' && !style.uncle) sweptHair(parent, style, Parts, profile, rand, locks, ends)
  else if (style.uncle) {
    const skin = new T.Color(style.skin)
    // Follow the head cross sections, sweeping from a short sideburn
    // at the temple around the ear down to the nape.
    function scalp(u, v, s, r = 0) {
      const front = 1.178 + 0.268 * v - 0.073 * sin(v * PI) + 0.19 * v ** 5
      const a = blend(front, PI, u)
      const base = 12.27 + 1.77 * g((a - 1.67) / 0.284) - 1.81 * g((a - 1.17) / 0.082) - 7.37 * smooth(a, 1.77, 2.6)
      const top =
        18.32 +
        5.07 * smooth(a, 1.51, 2.78) +
        (0.28 * sin(a * 7.3) + s * 0.17) * (1 - smooth(a, 2.6, PI)) +
        0.19 * sin(52 * u) * sin(PI * u)
      const y = blend(base, top, v) + 0.12 * sin(a * 18 + 3 * v) * v ** 3
      const [w, d, f] = profile(y)
      const layer = Math.max(0, sin(v * PI))
      const depth = -0.014 + (0.81 + 0.028 * sin(24 * v + 4 * a)) * layer ** 0.63 * smooth(u, -0.017, 0.093) + r
      return [(w + depth) * sin(a) * s, y, (d + depth) * cos(a) + f]
    }
    locks.patch(152, 49, (p, v) => {
      const u = 1 - abs(2 * p - 1),
        s = p < 0.5 ? -1 : 1
      const gray = 0.047 + 0.22 * g((v - 0.25) / 0.35) * g(u / 0.27)
      const fade = 0.56 * g(v / 0.069) + 0.48 * g((v - 1) / 0.067) + 0.43 * g(u / 0.024)
      return [
        ...scalp(u, v, s),
        color(gray).lerp(skin, fade * 0.38),
        1.38 * v - 0.118 * sin(5 * u) + 0.21 * u,
        2.93 * p,
      ]
    })
    for (const s of [-1, 1]) {
      const cap = (u, v, h) => scalp(u, v, s, h)
      for (let i = 0; i < 473; i++) {
        const u = rand() ** 1.61 * 0.96 - 0.018
        const v = i < 68 ? 1 + 0.023 * rand() : i < 108 ? -0.025 * rand() : rand()
        const length = 0.05 + 0.14 * rand()
        const tilt = 0.051 - 0.134 * smooth(u, 0.23, 0.72) + 0.054 * (rand() - 0.5) - 0.087 * smooth(v, 0.82, 1)
        const salt = rand() ** 4
        const hue = color(0.009 + salt * (0.18 + 0.54 * g(u / 0.212)))
        ends.stroke(
          hue,
          (t) => 0.002 + (0.027 + 0.009 * salt) * sin(PI * t) ** 0.58,
          (t) => {
            const rise = v + tilt * t + 0.028 * sin(t * PI)
            return cap(u + t * length, Math.min(1.031, Math.max(-0.032, rise)), 0.024 + 0.095 * sin(PI * t))
          },
          7,
          3,
        )
      }
      // Taper and stagger the sparse wisps across the crown. Shorter,
      // lighter ends keep the silhouette from forming dark parallel bars.
      for (let i = 0; i < 19; i++) {
        const start = 1.75 + rand() * 0.95,
          len = 0.47 + rand() * 0.487
        const k = 0.18 + rand() * 0.47,
          off = rand() * 0.264
        ends.stroke(
          color(k),
          (t) => 0.002 + 0.016 * sin(PI * t) ** 0.44,
          (t) => {
            const y = 18.21 + 8.05 * sin(len * t * 1.56)
            const [w, d, f] = profile(y)
            const a = start - 0.28 * t + off * sin(PI * t)
            const r = 0.021 + 0.096 * sin(t * PI) - 0.065 * t ** 9
            return [s * (w + r) * sin(a), y + 0.038 * sin(PI * t), f + (d + r) * cos(a)]
          },
          17,
          3,
        )
      }
    }
  } else {
    // A swept, side-parted perm. The hairline and every guide use the same
    // scalp coordinates: azimuth, latitude from the hairline, and lift.
    const cap = (a, t, lift = 0) => {
      const h = 6.62 + 12.72 * (0.5 + 0.5 * cos(a)) ** 1.21 + 0.63 * sin(2 * a + 0.19) + 1.3 * g((a + 0.25) / 0.34)
      const lat = blend(Math.asin((h - 14.43) / 12), 1.57, t)
      const y = 14.43 + 12 * sin(lat)
      const [w, d, z] = profile(y)
      const out = 1.74 + lift
      return V((w + out * cos(lat)) * sin(a), y + out * sin(lat), z + (d + out * cos(lat)) * cos(a))
    }
    locks.patch(
      66,
      38,
      (u, v) => {
        const a = (u - 0.5) * tau
        return [...cap(a, v, -0.21).toArray(), color(0.012), u * 5, v * 2]
      },
      solid,
      true,
    )

    // Use a separate sequence for the fine strands. Altering a wisp
    // shouldn't change the cut or direction of the rest of the perm.
    let seed = 3612
    const fine = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    function wave(points, width, thick, handed, steps = 24) {
      const spline = new T.CatmullRomCurve3(points.map((p) => cap(...p)))
      const twist = (rand() * 0.74 + 0.23) * handed,
        spin = rand() * tau
      const tone = 0.058 + rand() ** 1.23 * 0.147
      const rings = []
      // The frame follows the tangent around the bend. Re-project the
      // previous normal so curls can turn back under the preceding row.
      let last
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          p = spline.getPoint(t),
          dir = spline.getTangent(t)
        const radial = V(p.x, p.y - 14.4, p.z + 0.8).normalize()
        if (last) radial.lerp(last, 0.72)
        const left = V().crossVectors(radial, dir).normalize()
        const n = V().crossVectors(dir, left).normalize()
        last = n.clone()
        const turn = twist * (t - 0.31) + 0.18 * sin(t * tau + spin)
        left.applyAxisAngle(dir, turn)
        n.applyAxisAngle(dir, turn)
        const taper = 0.069 + 0.931 * sin(PI * t) ** 0.581
        rings.push({ p, left, n, taper })
      }
      const at = (i, angle, offset = 0) => {
        const { p, left, n, taper } = rings[i]
        const d = taper * (1 + 0.077 * sin(5 * angle + spin + i * 0.1) + 0.046 * cos(9 * angle - i * 0.13))
        return p
          .clone()
          .addScaledVector(left, sin(angle) * width * d)
          .addScaledVector(n, cos(angle) * thick * d + offset * taper)
          .toArray()
      }
      locks.patch(
        16,
        steps,
        (u, t) => {
          const i = Math.round(t * steps)
          const ang = (u - 0.5) * tau
          const highlight = 0.047 * (0.5 + 0.5 * sin(ang * 6 + spin)) + 0.04 * sin(PI * t)
          const c = color(tone + highlight)
          c.multiplyScalar((0.38 + 0.98 * rings[i].taper) * (0.755 + 0.32 * cos(ang)))
          return [...at(i, ang), c, u + 0.037 * sin(5 * t + spin), t + spin]
        },
        solid,
        true,
      )
      // Separate narrow fans of hair above the guide surface. The roots
      // disappear into the lock while the tips split and curl out of it.
      // These are tapered, double-sided ribbons in the same draw call.
      const fringe = points[0][0] < 1.78 && points[0][0] > -1.78
      const count = fringe ? 13 : 4
      for (let k = 0; k < count; k++) {
        const start = fine() * 0.27,
          end = 0.71 + fine() * 0.28
        const theta = ((k + fine()) / count - 0.5) * 3.45
        const swing = (fine() - 0.5) * 1.18
        const height = 0.12 + 0.34 * fine() ** 1.46
        const radius = (0.026 + 0.108 * fine() ** 1.35) / width
        const phase = tau * fine()
        const hue = color(0.023 + 0.29 * fine() ** 2 + (k % 6 === 0 ? 0.226 : 0))
        locks.patch(1, fringe ? 19 : 12, (u, v) => {
          const t = blend(start, end, v),
            arch = sin(PI * v)
          const wind = theta + swing * (t - 0.35) + 0.077 * sin(9 * t + phase) + 0.06 * v * v * sin(18 * t + spin)
          const a = wind + (2 * u - 1) * radius * arch ** 0.6
          const h = height * (arch ** 0.57 + 0.31 * sin(PI * v * 3)) - 0.13 + 0.059 * sin(24 * t + phase)
          const i = Math.floor(steps * t)
          const p = at(i, a, h),
            q = at(i + 1, a, h)
          const shade = hue.clone().multiplyScalar(0.66 + 0.49 * arch + 0.13 * cos(17 * t + wind))
          return [...p.map((x, j) => blend(x, q[j], steps * t - i)), shade, phase + u * radius * 0.38, t + phase]
        })
      }
      for (let j = 0; j < 6; j++) {
        const a = rand() * 2.92 - 1.46,
          delta = (rand() - 0.5) * 1.23
        const height = (j === 0 ? 0.37 : 0.109) + 0.126 * rand()
        const c = color(tone + rand() ** 3 * 0.434)
        const radius = 0.013 + rand() * 0.017
        ends.stroke(
          c,
          (t) => 0.002 + radius * sin(PI * t) ** 0.64,
          (t) => {
            const arc = a + delta * (t - 0.4) + 0.059 * sin(7 * t + spin)
            const real = t * steps
            const i = Math.min(steps - 1, Math.floor(real))
            const h = height - 0.112 * (2 * t - 1) ** 4
            const A = at(i, arc, h),
              B = at(i + 1, arc, h)
            return A.map((v, k) => blend(v, B[k], real - i))
          },
          14,
          3,
        )
      }
    }
    // Break up the silhouette at the forehead. Shorter wisps start under
    // each cowlick and turn back into the neighbouring lock. Keep them
    // on the same scalp coordinates as the underlying hairline.
    function fringe(a, span, dip, lean) {
      for (let k = 0; k < 36; k++) {
        const phase = fine() * tau
        const fly = k % 7 === 0
        const w = span * (0.76 + 0.28 * fine())
        const low = dip * (0.47 + 0.396 * fine() + (fly ? 0.095 : 0))
        const lift = (fly ? 0.47 : 0.29) + fine() * 0.786
        const start = a - 0.5 * w + 0.048 * (fine() - 0.5)
        const len = 0.072 + 0.061 * fine()
        const radius = (fly ? 0.008 : 0.014) + fine() * 0.016
        const hue = color(0.046 + 0.18 * fine() ** 3)
        ends.stroke(
          hue,
          (t) => 0.001 + radius * sin(PI * t) ** 0.59,
          (t) => {
            const d = t + lean * 0.097 * sin(t * PI)
            const theta = start + w * d + 0.014 * sin(t * 8 + phase)
            const height =
              len * (2 * t - 1) ** 2 - low * sin(PI * t) + 0.008 * cos(t * 9 + phase) + lean * 0.085 * (t - 0.48)
            return cap(theta, height, lift + 0.36 * sin(PI * t + phase) - 0.43 * (2 * t - 1) ** 4).toArray()
          },
          13,
          3,
        )
      }
    }
    fringe(-0.725, 0.51, 0.181, -1)
    fringe(-0.394, 0.56, 0.184, -1)
    fringe(-0.023, 0.6, 0.204, 1)
    fringe(0.431, 0.58, 0.172, 1)
    fringe(0.812, 0.539, 0.128, 1)
    // Shingled rows curl over the nape and around the ears.
    for (let row = 0; row < 4; row++) {
      const count = [14, 13, 11, 8][row]
      for (let i = 0; i < count; i++) {
        const a = blend(0.825, tau - 0.825, (i + 0.37 * rand()) / count)
        const s = a < PI ? 1 : -1
        const t = row * 0.192 + 0.071 * rand()
        const spread = 0.158 + rand() * 0.121
        const lift = rand() * 0.62
        wave(
          [
            [a + s * 0.11, t + 0.39, -0.62],
            [a - s * 0.1, t + 0.29, 1.18 + lift],
            [a + s * 0.016, t + 0.142, 1.48 + lift],
            [a + s * spread, t + 0.065, 1.27],
            [a + s * spread * 1.53, t + 0.018, 0.473],
            [a + s * spread * 1.62, t + 0.068, -0.42],
          ],
          2.31 + rand() * 0.7,
          1.2 + rand() * 0.58,
          s,
        )
      }
    }
    // Offset the part, with more volume on the long side.
    for (const s of [-1, 1]) {
      for (let row = 4; row >= 0; row--) {
        const r = row * 0.14
        const k = s > 0 ? 1 : 0.73
        const height = 1.26 + 0.21 * row
        wave(
          [
            [-0.24, r + 0.22, -0.61],
            [-0.24 + s * 0.232 * k, r + 0.24, height],
            [-0.24 + s * 0.569 * k, r + 0.086, 2.19],
            [-0.24 + s * 0.943 * k, r + 0.031, 1.81],
            [-0.24 + s * 1.226 * k, r + 0.14, 1.31],
            [-0.24 + s * 1.391 * k, r + 0.248, 0.18],
          ],
          2.03 + rand() * 0.454,
          1.34 + 0.24 * rand(),
          s,
          32,
        )
      }
      for (let j = 0; j < 3; j++) {
        const a = 1.14 + j * 0.256,
          k = s > 0 ? 0 : 0.059
        wave(
          [
            [s * (a - 0.3), 0.427, 0.1],
            [s * (a - 0.23), 0.314, 1.98],
            [s * (a + 0.09), 0.161, 1.61],
            [s * a, 0.061 + k, 1.042],
            [s * (a - 0.179), 0.023, 0.46],
            [s * (a - 0.265), 0.109, -0.39],
          ],
          1.85,
          1.15,
          -s,
        )
      }
    }
    // The small return curls are loops, each turning down, across and
    // back into the deeper mass. The lower edge follows the brow arch.
    function curl(a, t, s, w, h, lift, size) {
      wave(
        [
          [a - s * w * 0.67, t + h * 1.56, lift - 0.86],
          [a + s * w * 0.53, t + h * 1.02, lift + 0.47],
          [a + s * w, t + h * 0.11, lift + 0.58],
          [a + s * w * 0.39, t - h * 0.94, lift + 0.46],
          [a - s * w * 0.74, t - h * 0.86, lift + 0.43],
          [a - s * w * 0.89, t + h * 0.06, lift + 0.53],
          [a - s * w * 0.16, t + h * 0.36, lift + 0.54],
          [a + s * w * 0.29, t - h * 0.23, lift - 0.89],
        ],
        size,
        0.751 * size,
        s,
        28,
      )
    }
    curl(0.048, -0.008, 1, 0.202, 0.108, 1.37, 1.33)
    wave(
      [
        [-0.31, 0.141, -0.68],
        [-0.245, 0.147, 1.66],
        [-0.084, 0.063, 2.39],
        [0.103, -0.019, 2.64],
        [0.229, 0.002, 1.99],
        [0.31, 0.018, 0.47],
      ],
      0.79,
      0.62,
      1,
      24,
    )
    curl(0.458, 0.021, 1, 0.182, 0.121, 1.62, 1.27)
    curl(-0.41, 0.004, -1, 0.193, 0.111, 1.53, 1.28)
    curl(-0.773, 0.04, -1, 0.156, 0.104, 1.18, 1.11)
    for (const s of [-1, 1]) {
      curl(0.865 * s, 0.065, s, 0.157, 0.113, 1.65, 1.16)
      curl(1.206 * s, 0.143, s, 0.156, 0.113, 1.97, 1.17)
      curl(1.468 * s, 0.327, -s, 0.22, 0.096, 2.21, 1.21)
      curl(1.258 * s, 0.515, -s, 0.264, 0.111, 1.92, 1.36)
      curl(0.859 * s, 0.352, s, 0.183, 0.125, 2.51, 1.14)
      curl(1.69 * s, 0.122, s, 0.165, 0.077, 1.61, 1.23)
      for (let i = 0; i < 3; i++) {
        curl((1.95 + i * 0.419) * s, 0.153 + rand() * 0.12, s, 0.165, 0.068, 1.48 + rand() * 0.55, 1.22)
        curl((2.11 + i * 0.404) * s, 0.508 + rand() * 0.081, -s, 0.208, 0.082, 2.14, 1.29)
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      wave(
        [
          [a - 0.81, 0.63, -0.2],
          [a - 0.47, 0.772, 1.42],
          [a, 0.89, 1.71],
          [a + 0.87, 0.98, 1.35],
          [a + 2.76, 0.91, -0.14],
        ],
        2.86,
        1.41,
        1,
      )
    }
  }
  locks.attach(parent, hairMaterial()).name = 'Swept locks'
  ends.attach(
    parent,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide }),
    false,
  ).name = 'Hair wisps'
}
