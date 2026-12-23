import * as T from 'three'
import { Batch, vec as v, rgb, tau, seedRng, type C, type V, type Section } from './grove/batch'

const { sin, cos, abs, pow, sqrt, max, min, PI } = Math
function mix(a: number, b: number, u: number) {
  return a + (b - a) * u
}
function ramp(a: number, b: number, u: number) {
  const t = max(0, min(1, (u - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// All measurements below are in millimetres. The nest group scales them to metres.
const axisY = v(0, 1, 0)

// A single, mipmapped barb field is shared by all the curved vanes. The shaft is
// narrow on the distal half. The barbs sweep out roughly parallel to the rachis.
function vaneMap() {
  const n = 128,
    pixels = new Uint8Array(n * n * 4),
    rng = seedRng(774221)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x / n) * 2 - 1,
        t = y / n,
        d = abs(u + 0.03 * sin(t * 6)),
        k = (x + y * n) * 4
      const z = t * 15 - d * 4.2 - d * d * 2 + sin(t * 9 + u * 3) * 0.25
      const g =
        0.785 +
        0.088 * sin(z * 6.28) +
        0.059 * sin(z * 13.04) +
        0.093 * (rng() - 0.5) +
        0.165 * ramp(0.08, 0.02, d) -
        0.096 * d
      pixels[k] = pixels[k + 1] = pixels[k + 2] = 255 * min(1, g)
      pixels[k + 3] = 255
    }
  const tex = new T.DataTexture(pixels, n, n)
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 2
  tex.needsUpdate = true
  return tex
}

function surface(b: Batch, m: number, n: number, fn: (u: number, t: number) => [V, C, V?], map = false) {
  const start = b.wind.length
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= m; i++) {
      const [p, c, norm] = fn(i / m, j / n)
      const k = b.wind.length
      b.vert(p, norm || axisY, c, map ? i / m : 0, map ? j / n : 0)
      if (i && j) {
        const a = k - m - 2,
          d = k - 1
        const q = v().fromArray(b.pos, 3 * a)
        const normal = v().fromArray(b.norm, 3 * a)
        const cross = v()
          .fromArray(b.pos, 3 * (a + 1))
          .sub(q)
          .cross(
            v()
              .fromArray(b.pos, 3 * d)
              .sub(q),
          )
        if (cross.dot(normal) > 0) b.quad(a, a + 1, k, d)
        else b.quad(a, d, k, a + 1)
      }
    }
  return start
}

type Profile = [number, number, number, number] // height, half-width, half-depth, longitudinal centre
function shell(b: Batch, rows: Profile[], color: (p: V, n: V) => C, coarse: boolean) {
  const curves = rows.map((r) => new T.Vector4(...r))
  function at(a: number, t: number) {
    const z = Math.min(curves.length - 1.000001, max(0, t) * (curves.length - 1))
    const l = Math.floor(z),
      s = z - l,
      q = curves[l],
      r = curves[l + 1],
      j = curves[max(l - 1, 0)],
      h = curves[min(curves.length - 1, l + 2)]
    const cubic = (a: number, b: number, c: number, d: number) =>
      b + 0.5 * s * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)))
    return v(
      sin(a) * cubic(j.y, q.y, r.y, h.y),
      cubic(j.x, q.x, r.x, h.x),
      cos(a) * cubic(j.z, q.z, r.z, h.z) + cubic(j.w, q.w, r.w, h.w),
    )
  }
  function sample(a: number, t: number): [V, C, V] {
    const p = at(a, t)
    if (rows[0][0] > -50) p.z -= 12 * ramp(16, 30, p.z) * ramp(16.5, 7.2, abs(p.y + 4.5))
    const n = at(a + 0.01, t)
      .sub(at(a - 0.01, t))
      .cross(at(a, t + 0.002).sub(at(a, t - 0.002)))
      .normalize()
    return [p, color(p, n), n]
  }
  surface(b, coarse ? 14 : 32, (rows.length - 1) * (coarse ? 1 : 2), (u, t) => sample(u * tau, t))
  return sample
}

function vane(b: Batch, p: V, n: V, d: V, width: number, length: number, c: C, wing = false) {
  const side = d.clone().cross(n).normalize()
  const dir = n.clone().cross(side)
  const count = wing ? 6 : 3
  surface(
    b,
    wing ? 4 : 2,
    count,
    (u, t) => {
      const a = u * 2 - 1
      const w = width * (wing ? pow(sin(PI * t), 0.36) : sin(PI * t * 0.91) ** 0.6)
      const h = wing ? 2.2 : 1.19
      const arch = h * (sin(t * 2.7) - 0.34 * a * a) - 0.63 + t * (wing ? 2 : 1.28)
      const pos = p
        .clone()
        .addScaledVector(side, w * a)
        .addScaledVector(dir, length * t)
        .addScaledVector(n, arch)
      const normal = n
        .clone()
        .addScaledVector(side, a * 0.28)
        .addScaledVector(dir, (t - 0.4) * 0.21)
        .normalize()
      return [
        pos,
        c.clone().multiplyScalar((0.87 + 0.26 * ramp(0, 0.83, t)) * (1 - 0.055 * abs(a))),
        normal,
      ]
    },
    true,
  )
}
function fibre(b: Batch, p: V, d: V, n: V, len: number, c: C, w: number, r: number) {
  const side = n.clone().cross(d).normalize()
  const q = p.clone().addScaledVector(n, -0.65)
  const mid = q
    .clone()
    .addScaledVector(d, len * 0.56)
    .addScaledVector(n, 1.9)
  const tip = q
    .clone()
    .addScaledVector(d, len)
    .addScaledVector(n, 1.4 + r)
    .addScaledVector(side, r * 0.36)
  const k = b.wind.length
  b.vert(q, n, c)
  b.vert(mid.clone().addScaledVector(side, w), n, c)
  b.vert(tip, n, c.clone().multiplyScalar(1.6))
  b.vert(mid.addScaledVector(side, -w), n, c)
  b.quad(k, k + 3, k + 2, k + 1)
}

function plumage(b: Batch, face: boolean, variant: number, coarse: boolean) {
  const rand = seedRng(4920 + variant * 47 + (face ? 59 : 0))
  const belly = rgb([0xb5c1cb, 0xadb9c8, 0xb5c1d4][variant])
  const blue = rgb([0x315989, 0x2b5686, 0x39639d][variant])
  const hood = rgb([0x585f6d, 0x515d71, 0x647181][variant])
  const mask = rgb(0x2d3646)
  const faceRings: Profile[] = [
    [-27, 1, 2, -4],
    [-24, 16, 18, -4],
    [-19, 24, 24, -3],
    [-12, 29, 29, -3],
    [-4, 31, 32, -2],
    [5, 30, 33, -2],
    [13, 28, 31, -3],
    [21, 23, 25, -4],
    [27, 15, 17, -5],
    [30, 7, 8, -6],
    [30.7, 0.5, 0.5, -6],
  ]
  const breast: Profile[] = [
    [-69, 2, 3, -28],
    [-58, 23, 32, -23],
    [-43, 36, 45, -17],
    [-29, 40, 47, -13],
    [-15, 39, 40, -6],
    [-3, 34, 36, -1],
    [10, 29, 30, 3],
    [19, 25, 25, 5],
    [28, 24, 22, 6],
    [36, 17, 16, 7],
    [39, 2, 2, 9],
  ]
  const sample = shell(
    b,
    face ? faceRings : breast,
    (p, n) => {
      if (face) {
        const orbit = Math.hypot((abs(p.x) - 23.6) * 0.85, p.y - 4, p.z - 19)
        const c = hood.clone().lerp(mask, 0.76 * ramp(25, 7, orbit))
        c.lerp(belly, 0.54 * ramp(1, -16, p.y) * ramp(-18, 16, p.z))
        return c.multiplyScalar(0.63 + 0.52 * ramp(-23, 16, p.y))
      }
      const c = blue.clone().lerp(belly, ramp(0.15, 0.83, n.z) * 0.92)
      c.lerp(hood, 0.45 * ramp(-2, 22, p.y))
      return c.multiplyScalar(0.46 + 0.56 * ramp(-47, 1, p.y) - 0.27 * ramp(2, 22, p.y))
    },
    coarse,
  )
  if (coarse) return
  for (let j = 0; j < (face ? 1470 : 1410); j++) {
    const a = (j * 0.61803398875 + rand() * 0.036) * tau,
      t = 0.115 + rand() * 0.84
    const [p, c, n] = sample(a, t)
    if (
      face &&
      (Math.hypot(abs(p.x) - 23.6, p.y - 4, p.z - 19) < 8.35 || (p.z > 13 && p.y < 11.5 && p.y > -17))
    )
      continue
    const d = v(
      rand() * 0.48 - 0.24,
      -0.85 + 0.54 * n.y + 0.17 * rand(),
      -0.85 - 0.41 * n.y + 0.25 * rand(),
    )
    d.addScaledVector(n, -d.dot(n)).normalize()
    const w = face ? 0.9 : 1.12,
      len = (5 + rand() * 5) * w
    c.multiplyScalar(0.79 + 0.46 * rand())
    if (j % 3 === 1) vane(b, p, n, d, w * (1.52 + rand() * 1.34), len, c)
    else {
      const tuft = j % 13 === 0
      if (tuft) c.lerp(belly, 0.31)
      fibre(
        b,
        p,
        d,
        n,
        len * (tuft ? 1.23 : 0.8),
        c.multiplyScalar(1.08),
        0.1 + rand() * 0.28,
        tuft ? 1.3 + 3.65 * rand() : rand(),
      )
    }
  }
  // Lay fine streaks over the broader vanes to break up smooth stretches on the bib.
  for (let i = 0; i < (face ? 500 : 830); i++) {
    const [p, c, n] = sample((rand() - 0.5) * (face ? 5.96 : 3.1), 0.24 + rand() * 0.58)
    if (
      face &&
      ((p.z > 13 && p.y < 14 && p.y > -15) || Math.hypot(abs(p.x) - 23, p.y - 4, p.z - 19) < 7.3)
    )
      continue
    const d = v((rand() - 0.5) * 0.36, -1 + 0.44 * n.y, -0.94 - 0.52 * n.y)
    d.addScaledVector(n, -d.dot(n)).normalize()
    fibre(
      b,
      p.addScaledVector(n, 0.32),
      d,
      n,
      (face ? 4 : 6) + rand() * 5,
      c.multiplyScalar(0.64 + 0.74 * rand()),
      0.26 + rand() * 0.37,
      0.17,
    )
  }
  if (face) return
  // Short, still-growing remiges and three irregular overlapping rows of coverts.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      for (let j = 0; j < 9; j++) {
        const u = j / 8,
          a = side * (1.36 + u * 0.99 + rand() * 0.085)
        const [p, , n] = sample(a, 0.53 + row * 0.043 - 0.057 * u)
        const dir = v(0.13 * side, -0.89 + 0.36 * u, -0.82 - 0.7 * u)
        const color = blue.clone().lerp(rgb(0x1e334d), row === 0 ? 0.63 : 0.18)
        color.multiplyScalar(0.71 + rand() * 0.52)
        vane(b, p, n, dir, 6.2 - rand(), (42 - row * 8) * (1.04 - 0.13 * u) + rand() * 4, color, true)
      }
    }
  }
}

function eyeDetails(skin: Batch, eyes: Batch) {
  const lids: { k: number; centre: V; up: V; outward: V; side: V; x: number; y: number; t: number }[] =
    []
  for (const s of [-1, 1]) {
    const outward = v(s * 0.795, 0.04, 0.604).normalize()
    const side = v(0.604, 0, -s * 0.795)
    const up = outward.clone().cross(side).normalize()
    const centre = v(22.2 * s, 4, 19.14)
    const pos = (x: number, y: number, z: number) =>
      centre
        .clone()
        .addScaledVector(side, 0.822 * x)
        .addScaledVector(up, 0.785 * y)
        .addScaledVector(outward, 0.73 * z)
    surface(skin, 30, 7, (a, t) => {
      const k = t * (14.3 + sin(4 * tau * a) * 0.8 + sin(9 * tau * a) * 0.52),
        x = k * cos(tau * a),
        y = k * sin(tau * a) * 0.88
      const h = 2.99 - 0.017 * k * k + 0.9 * Math.exp(-((k - 7.35) ** 2))
      const tint = rgb(0x171f2e)
        .lerp(rgb(0x4a515d), ramp(4, 13, k))
        .multiplyScalar(1 + 0.25 * sin(tau * a))
      return [
        pos(x, y, h),
        tint,
        outward
          .clone()
          .addScaledVector(side, x * 0.047)
          .addScaledVector(up, y * 0.047)
          .normalize(),
      ]
    })
    // Cornea, black pupil, fine copper iris and lower reflected skylight.
    surface(eyes, 36, 12, (a, t) => {
      const x = 7.12 * t * cos(tau * a),
        y = 6.67 * t * sin(tau * a)
      const h = 2.61 + 3.05 * sqrt(1 - 0.935 * t * t)
      const tint = rgb(0x070a10)
      tint.lerp(
        rgb(0x76563f),
        (0.5 + 0.22 * sin(79 * a)) * (1 - 0.09 * y) * ramp(0.61, 0.751, t) * ramp(0.98, 0.86, t),
      )
      tint.lerp(rgb(0x596d80), 0.52 * ramp(1.5, 5, y) * ramp(1, 0.82, t))
      return [
        pos(x, y, h),
        tint,
        outward
          .clone()
          .addScaledVector(side, x * 0.13)
          .addScaledVector(up, y * 0.15)
          .normalize(),
      ]
    })
    for (const [x, y, r, brightness] of [
      [-1.85 * s, 2.6, 1.22, 2.6],
      [2.25 * s, 1.61, 0.54, 1.35],
      [-3.32 * s, -3.2, 0.46, 0.7],
    ]) {
      surface(eyes, 10, 2, (a, t) => {
        const X = x + t * r * cos(a * tau),
          Y = y + t * r * sin(a * tau)
        return [
          pos(X, Y, 2.79 + 3.05 * sqrt(1 - 0.935 * ((X / 7.12) ** 2 + (Y / 6.67) ** 2))),
          rgb(0xf2faff, brightness),
          outward,
        ]
      })
    }
    for (const u of [-1, 1]) {
      const lid: Section[] = []
      for (let j = 0; j <= 18; j++) {
        const a = (PI * j) / 18
        lid.push([pos(7.29 * cos(a), u * 6.8 * sin(a), 3.65), 0.31 + 0.33 * sin(a)])
      }
      skin.sweep(lid, 5, rgb(u === 1 ? 0x353c42 : 0x605853))
      // Thin opposing eyelids slide over the cornea, with the lower lid travelling farther.
      surface(eyes, 18, 7, (a, t) => {
        const x = 7.17 * cos(a * PI),
          y = u * 6.77 * sin(a * PI)
        lids.push({ k: eyes.wind.length, centre, up, outward, side, x, y, t })
        return [
          pos(x, y, 3.48 + 0.21 * t),
          rgb(t > 0.93 ? 0x4e4e50 : 0x282d37),
          outward
            .clone()
            .addScaledVector(side, x * 0.09)
            .normalize(),
        ]
      })
    }
  }
  let last = -1
  return (coords: T.BufferAttribute | T.InterleavedBufferAttribute, f: number) => {
    const blink = f < 0.009 ? 0 : min(1, f * 1.12)
    if (blink === last) return
    last = blink
    for (const { k, centre, up, outward, side, x, y, t } of lids) {
      const h = y * (1 - blink * t * (y > 0 ? 0.84 : 1.24))
      const z = 0.73 * (3.28 + 3.05 * sqrt(max(0, 1 - 0.935 * ((x / 7.12) ** 2 + (h / 6.67) ** 2))))
      const l = x * 0.822,
        m = h * 0.785
      coords.setXYZ(
        k,
        centre.x + l * side.x + m * up.x + z * outward.x,
        centre.y + l * side.y + m * up.y + z * outward.y,
        centre.z + l * side.z + m * up.z + z * outward.z,
      )
    }
    coords.needsUpdate = true
  }
}

// The hinge sits under the lores, well inside the cheek. Dorsal and ventral
// shells meet the same curved rictal flange. The tongue follows the lower jaw.
const hinge = v(0, -4.5, 14)
function beak(upper: boolean) {
  const b = new Batch(),
    sign = upper ? 1 : -1
  function plate(x: number, t: number, inside = false) {
    const w = 21.8 * pow(1 - t, 0.83) + 0.47
    const z = 1 + t * (upper ? 43.5 : 42.2)
    const lip = -0.23 + 1.32 * t - 4.21 * t ** 4
    const a = (upper ? 13.6 : 8.1) * pow(1 - t, 0.91) + 0.28
    const h = inside ? 0.32 + 1.16 * sin(t * PI) : a
    return v(x * w, lip + sign * (0.38 + sqrt(max(0, 1 - x * x)) * h), z)
  }
  for (const inside of [false, true]) {
    surface(b, 20, 17, (u, t) => {
      const x = 2 * u - 1,
        p = plate(x, t, inside)
      const base = inside
        ? rgb(0x8e2636).lerp(rgb(0xff9283), ramp(0.19, 0.92, t))
        : rgb(0xff9f45).lerp(rgb(upper ? 0x7e422e : 0xbc6a4b), ramp(0.18, 0.96, t))
      base.lerp(rgb(0xffc441), ramp(0.7, 0.99, abs(x)))
      const n = v(x * 0.64, sign * (inside ? -1 : 1), inside ? -0.12 : 0.2).normalize()
      return [p, base.multiplyScalar(0.59 + 0.46 * ramp(0.04, 0.6, t)), n]
    })
  }
  for (const s of [-1, 1]) {
    const flange: Section[] = []
    for (let k = 0; k <= 18; k++) {
      const t = k / 18,
        p = plate(s, t)
      flange.push([p, 2.9 * (1 - t) ** 2 + 0.46 + 0.58 * sin(t * PI)])
    }
    b.sweep(flange, 8, rgb(0xffbd33))
    if (upper) {
      surface(b, 14, 4, (u, t) => {
        const x = s * (0.635 + 0.105 * t * cos(u * tau)),
          a = 0.497 + t * sin(u * tau) * 0.064
        const p = plate(x, a)
        p.y += 0.36
        return [p, rgb(t < 0.76 ? 0x4e2522 : 0xe6985d), v(0.6 * s, 1, 0.1).normalize()]
      })
    }
  }
  if (!upper) {
    surface(b, 16, 17, (u, t) => {
      const x = 2 * u - 1,
        w = 8 * pow(1 - t, 0.52) + 0.1
      const floor = plate(
        (x * w) / (21.8 * pow(1 - (9 + t * 24) / 42.2, 0.83) + 0.47),
        (9 + t * 24) / 42.2,
        true,
      )
      const p = floor.clone()
      p.y += sin(t * PI) ** 0.72 * (1 - x * x) * (4.15 - 0.45 * Math.exp(-22 * x * x)) - 0.21
      const color = rgb(0xa02734).lerp(rgb(0xff6a76), ramp(0.18, 0.84, t))
      return [p, color.multiplyScalar(0.92 + 0.25 * abs(x)), v(x * 0.47, 1, 0.12).normalize()]
    })
  }
  return b
}

function throat() {
  const b = new Batch()
  // Fold the cheek membrane back along each mandibular edge. The outer
  // flanges and pink lining are one continuous U-shaped patch.
  surface(b, 36, 9, (u, t) => {
    const x = u * 2 - 1
    const corner = ramp(0.64, 0.98, abs(x))
    const z = 12.91 + 5.8 * ramp(0.08, 0.62, abs(x)) - 18.8 * corner
    const w = 21.8 * pow(1 - max(0, z - 1) / 43.5, 0.83) + 0.47
    const side = min(1, abs(x) / 0.647)
    const p = v(Math.sign(x) * side * (w + 2.15 * corner), t, z)
    const c = rgb(0x530c1d).lerp(rgb(0xec4852), ramp(0.13, 0.63, abs(x)))
    c.lerp(rgb(0xffb739), ramp(0.56, 0.68, abs(x)))
    c.multiplyScalar((0.68 + 0.31 * sin(t * PI)) * (0.57 + 0.58 * ramp(0.21, 0.72, abs(x))))
    return [p, c, v(-x * 0.81, 0.26 - 0.27 * t, 1).normalize()]
  })
  return b
}
function articulateMouth(m: T.Mesh) {
  const coords = m.geometry.getAttribute('position')
  const rest = coords.clone()
  return (upper: number, lower: number) => {
    const ux = sin(upper),
      uy = cos(upper),
      lx = sin(lower),
      ly = cos(lower)
    for (let i = 0; i < rest.count; i++) {
      const f = rest.getY(i),
        z = rest.getZ(i),
        x = rest.getX(i),
        t = max(0, (z - 1) / 43.5)
      const lip = -0.23 + 1.32 * t - 4.21 * t ** 4
      const depth = 0.77 + 2.05 * ramp(15, 9, abs(x))
      const p = mix((lip + depth) * uy - z * ux, (lip - depth) * ly - z * lx, f)
      const q = mix((lip + depth) * ux + z * uy, (lip - depth) * lx + z * ly, f)
      const bend = sin(PI * f) * (0.35 + lower - upper)
      coords.setXYZ(
        i,
        x * (1 + 0.043 * bend * ramp(12, 19, abs(x))),
        p,
        q - bend * (1.17 - 1.37 * ramp(8, 17, abs(x))),
      )
    }
    coords.needsUpdate = true
  }
}

function broodMember(
  i: number,
  mat: T.Material,
  eyeMat: T.Material,
  billMat: T.Material,
  lining: T.Material,
) {
  const lod = new T.LOD()
  lod.name = ['長雛', '次雛', '幼雛'][i]
  lod.position.set((i - 1) * 0.087, 0, [0.026, -0.055, 0.029][i])
  lod.rotation.y = [1.07, 0.72, 0.98][i]
  const scale = [0.99, 1.03, 0.93][i] * 0.001
  lod.scale.setScalar(scale)
  const detailed = new T.Group(),
    medium = new T.Group()
  lod.addLevel(detailed, 0)
  lod.addLevel(medium, 3.4, 0.1)
  lod.addLevel(new T.Group(), 13, 0.1)
  const torso = new Batch(),
    face = new Batch(),
    eyes = new Batch(),
    smallFace = new Batch(),
    smallBody = new Batch()
  const mesh = (batch: Batch, parent: T.Object3D, material = mat) => {
    const m = new T.Mesh(batch.geom(), material)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  plumage(torso, false, i, false)
  plumage(face, true, i, false)
  plumage(smallBody, false, i, true)
  plumage(smallFace, true, i, true)
  const closeLids = eyeDetails(face, eyes)
  const head = new T.Group(),
    mini = new T.Group()
  detailed.add(head)
  medium.add(mini)
  const body = mesh(torso, detailed),
    bodyLite = mesh(smallBody, medium)
  mesh(face, head)
  const smallBill: Section[] = [
    [v(0, -5, 19), 15],
    [v(0, -5, 40), 9],
    [v(0, -6, 58), 0.2],
  ]
  smallFace.sweep(smallBill, 6, rgb(0xe89859))
  mesh(smallFace, mini)
  const eyeballs = mesh(eyes, head, eyeMat)
  const lens = eyeballs.geometry.getAttribute('position')
  const top = mesh(beak(true), head, billMat),
    bottom = mesh(beak(false), head, billMat)
  const palate = mesh(throat(), head, lining)
  for (const p of [top, bottom, palate]) p.position.copy(hinge)
  const flex = articulateMouth(palate)
  // Maintain an unbroken throat by extending the upper neck underneath the head.
  ;[body, bodyLite].forEach(({ geometry }) => {
    const source = geometry.getAttribute('position')
    const lift = source.clone()
    for (let j = 0; j < source.count; j++) {
      const w = ramp(-24, 31, source.getY(j))
      lift.setXYZ(j, 0, 31 * w, 5 * w)
    }
    geometry.morphTargetsRelative = true
    geometry.morphAttributes.position = [lift]
    geometry.computeBoundingSphere()
  })
  body.updateMorphTargets()
  bodyLite.updateMorphTargets()
  const phase = [0.41, 1.36, 2.72],
    pace = [1.03, 1, 0.955]
  const callAt = (j: number, time: number) => {
    const t = time * pace[j] + phase[j]
    return pow(max(0, cos((t + 0.135 * sin(t * 0.59)) * 2.13 - PI)), 3)
  }
  return {
    root: lod,
    update(time: number, disturb: number) {
      const t = time * pace[i] + phase[i]
      const callTime = t + sin(t * 0.59) * 0.135
      const beg = callAt(i, time)
      // An adjacent chick turns to the caller and answers with a short delay.
      const neighbour = i === 2 ? 1 : i + 1
      const reply = callAt(neighbour, time - 0.34 - i * 0.046) * (1 - beg)
      const turn = reply * (neighbour - i)
      const pulse = 0.66 + 0.34 * cos(15 * callTime + phase[i])
      const awake = 1 - disturb
      const gape = (0.003 + 0.93 * beg + 0.16 * reply + 0.19 * pow(max(0, sin(3.26 * t)), 9)) * awake
      const stretch = awake * (0.24 + 0.62 * beg + 0.094 * sin(t * 3.7) + 0.062 * beg * pulse)
      const lift = 27.2 + stretch * 31
      const sway = sin(1.41 * t) * 0.052
      const step = Math.tanh(5 * sin(2.43 * t + 0.5 * sin(t)))
      const glance = 0.17 * sin(0.78 * t) + 0.175 * step + 0.13 * cos(1.37 * t)
      const blink = pow(max(0, cos(2.7 * t + 0.56 * sin(t * 1.41))), 71)
      const lid = max(blink, 0.92 * disturb)
      const open = 0.95 * gape * (0.74 + 0.32 * pulse)
      const gapeWide = 0.005 + open
      detailed.position.y = medium.position.y = 2.85 * sin(t * 3.65) + 4.4 * beg - 38 * disturb
      detailed.rotation.z = medium.rotation.z = sway
      head.position.set(2 * step + turn * 3.3, lift + reply * 1.15, 8 + 5 * stretch)
      head.rotation.set(
        -0.23 - 0.41 * beg + 0.085 * sin(4.4 * t) - 0.075 * pulse + 0.28 * disturb,
        glance + beg * (0.49 - i * 0.022) + 0.34 * turn,
        0.084 * step + 0.087 * sin(t * 1.65) + 0.13 * turn,
        'YXZ',
      )
      mini.position.copy(head.position)
      mini.rotation.copy(head.rotation)
      body.morphTargetInfluences![0] = bodyLite.morphTargetInfluences![0] = stretch
      if (detailed.visible) closeLids(lens, lid)
      top.rotation.x = -0.44 * gapeWide
      bottom.rotation.x = 0.66 * gapeWide
      if (detailed.visible) flex(top.rotation.x, bottom.rotation.x)
    },
  }
}

export function addChicks(base: T.Group) {
  const down = new T.MeshStandardMaterial({
    map: vaneMap(),
    roughness: 0.81,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const cornea = new T.MeshStandardMaterial({ roughness: 0.14, vertexColors: true, side: T.DoubleSide })
  const bill = new T.MeshStandardMaterial({ roughness: 0.59, vertexColors: true, side: T.DoubleSide })
  const lining = new T.MeshStandardMaterial({
    roughness: 1,
    vertexColors: true,
    side: T.DoubleSide,
    envMapIntensity: 0.12,
  })
  // The feather tips catch scattered light. Inside the woven cup they fall into shade.
  down.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 plumageP; varying vec3 localP;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
      plumageP=(modelMatrix*vec4(transformed,1.)).xyz; localP=position;`,
      )
    s.fragmentShader =
      'varying vec3 plumageP; varying vec3 localP;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      float depth=smoothstep(3.532,3.603,plumageP.y);
      float frost=sin(localP.x*8.2+localP.z*4.85+sin(localP.y*.9)*3.)*.04;
      diffuseColor.rgb*=.29+depth*.84+frost;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float rim=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=vec3(.095,.112,.144)*pow(max(0.,rim),3.)*depth;
        #include <opaque_fragment>`,
        )
  }
  bill.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 keratin;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      keratin=position;`,
      )
    s.fragmentShader =
      'varying vec3 keratin;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float pore=fract(sin(dot(floor(keratin*8.4),vec3(51.93,67.43,24.83)))*782.1);
      float line=sin(keratin.z*2.+.59*keratin.y+sin(keratin.x*.41))*.045;
      diffuseColor.rgb*=.78+line+.09*pore+.13*smoothstep(2.,30.,keratin.z);
      `,
      )
  }
  const family = [0, 1, 2].map((i) => broodMember(i, down, cornea, bill, lining))
  for (const c of family) base.add(c.root)
  return (time: number, disturb: number) => {
    for (const c of family) c.update(time, disturb)
  }
}
