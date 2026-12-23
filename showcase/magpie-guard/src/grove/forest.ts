import * as T from 'three'
import type { Wood } from '../wood'
import {
  initShade,
  baseShade,
  limbShade,
  bushShade,
  canopyShade,
  palmShade,
  parkShade,
  applyShade,
} from './shade'
import { height, path, pond, deck, type Obstacle } from '../terrain'
import {
  Batch,
  vec,
  dir,
  offset,
  rgb,
  seedRng,
  tau,
  up,
  type C,
  type V,
  type Section,
} from './batch'
const { sin, cos, sqrt, abs, max, min, hypot } = Math
type Tree = {
  p: V
  h: number
  w: number
  r: number
  kind: 'banyan' | 'camphor' | 'palm'
  hero: boolean
}
type RNG = () => number
const light = vec(-12, 21, -16).normalize()
const atlas = [
  [7, 8, 667, 1009],
  [690, 8, 664, 1009],
  [1032, 1544, 496, 496],
  [1544, 1544, 496, 496],
  [76, 1124, 177, 874],
  [303, 1036, 175, 761],
  [717, 1126, 159, 820],
  [1118, 1232, 150, 204],
  [1362, 1223, 146, 199],
  [1242, 1035, 138, 199],
  [2051, 3, 1018, 1018],
  [3075, 3, 1018, 1018],
  [2051, 1027, 1018, 1018],
  [3075, 1027, 1018, 1018],
]
// Tilt individual leaf sprays around their own stem. A luminance ramp from
// branch socket to tip approximates the uneven sky visibility inside a crown.
function spray(
  b: Batch,
  p: V,
  yaw: number,
  len: number,
  rise: number,
  width: number,
  roll: number,
  id: number,
  color: C,
  sway: number,
  detail = false,
  sag = 0,
) {
  const axis = dir(yaw, len, rise)
  const cross = dir(yaw + Math.PI / 2).applyAxisAngle(axis.clone().normalize(), roll)
  const n = vec().crossVectors(cross, axis).normalize()
  if (n.y < 0) n.negate()
  const rim = n.dot(light)
  const radiance = 0.63 + max(rim, 0) * 0.83 + max(0, -rim) * 0.25
  const [x, y, w, h] = atlas[id],
    rows = sag ? 3 : 1
  const tint = color.clone(),
    point = vec()
  const pivot = id >= 10 ? 0.5 : id < 2 ? 0.5 : id < 4 ? 0.46 : 0.55
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    for (let side = 0; side <= 1; side++) {
      point
        .copy(p)
        .addScaledVector(axis, t)
        .addScaledVector(cross, (side - pivot) * width)
      point.y += sag * t * (1 - t)
      tint.copy(color).multiplyScalar((0.23 + 1.05 * t) * radiance)
      b.vert(point, n, tint, (x + w * side) / 2048, 1 - (y + (1 - t) * h) / 2048, sway * t)
    }
    const k = b.wind.length
    if (j) b.quad(k - 4, k - 3, k - 1, k - 2, detail)
  }
}
function herb(b: Batch, p: V, r: number, rng: RNG, size = 10) {
  const tone = rgb(0xc1de98, 0.6 + rng() * 0.55)
  const t = 4 + Math.floor(rng() * 3)
  for (let i = 0; i < size; i++) {
    const a = i * 2.4 + rng() * 0.42,
      len = r * (0.21 + rng() * 0.64)
    spray(
      b,
      p,
      a,
      len,
      r * 0.96 - len * 0.96,
      len * 0.3 + 0.078,
      rng() - 0.5,
      t,
      tone,
      0.028,
      true,
      r * 1.4,
    )
  }
}
function shrub(b: Batch, p: V, r: number, rng: RNG) {
  // Preserve the footway where the southern entrance meets the grass.
  if (p.z > 12 && p.z < 17 && Math.abs(p.x - 1.3) < 2.35) {
    p.x = p.x < 1.1 ? -3.08 : 5.65
    p.y = height(p.x, p.z) - 0.03
    r *= 0.68
  }
  bushShade(p, r)
  const hue = [0xb7d9a7, 0x889675, 0xd1c665, 0xb5c593, 0xc8c469, 0x75a67b][Math.floor(rng() * 6)]
  const tone = rgb(hue, 0.8 + rng() * 0.65)
  const id = rng() < 0.71 ? 2 : 3
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399 + rng() * 0.8,
      len = r * (0.17 + 0.73 * rng())
    const at = offset(p, a, len * 0.2, -0.11)
    spray(
      b,
      at,
      a,
      len,
      r * (0.68 + 0.58 * rng()) - len * 0.46,
      r * 1.22,
      rng() * 2.26 - 1.13,
      i % 2 === 0 ? 10 + ((i / 2) % 4) : id,
      tone,
      0.032,
      i > 7,
    )
    if (i % 3 === 0) {
      const top = offset(at, a, len * 0.64, r * 0.5)
      spray(
        b,
        top,
        a + 0.3,
        len * 0.54,
        r * 0.36,
        r * 0.43,
        rng() * 1.85 - 1,
        id,
        tone,
        0.027,
        true,
      )
    }
    if (i < 8) {
      const top = offset(at, a, len * 0.95, r * 0.61)
      spray(
        b,
        top,
        a,
        r * 0.14,
        r * 0.062,
        r * 0.12,
        rng() - 0.5,
        7 + Math.floor(rng() * 3),
        tone.clone().multiplyScalar(0.58),
        0.039,
        true,
        0.12,
      )
    }
  }
}
function roots(wood: Batch, leaves: Batch, t: Tree, joint: V, rng: RNG, c: C) {
  const { p, r, hero, kind } = t
  const many = hero ? 25 : kind === 'banyan' ? 12 : 6
  for (let i = 0; i < many; i++) {
    const a = ((i + rng() * 0.61) * tau) / many
    const length = r * (1.85 + rng() * (hero ? 4.2 : 2.8))
    const turn = a + rng() * 0.84 - 0.42
    const foot = offset(p, a, 0.81 * r, r * 0.35)
    const bend = offset(p, turn, r + (length - r) * 0.38, r * 0.12)
    const end = offset(bend, a, length * 0.56)
    end.y = height(end.x, end.z) - 0.09
    bend.y = height(bend.x, bend.z) + 0.019
    const thick = r * (0.13 + rng() * 0.34)
    const top = offset(joint, a, 0.21 * r, r * 0.16)
    const shoulder = offset(foot, a, -0.11 * r, r * (0.6 + rng() * 0.94))
    wood.sweep(
      [
        [top, thick * 0.4, 0.81],
        [shoulder, thick * 0.69],
        [foot, thick, 0.76],
        [bend, thick * 0.46, 0.84],
        [end, thick * 0.06, 0.56],
      ],
      hero ? 9 : 5,
      c,
      0.09,
      !hero && i % 2 === 0,
    )
    if (hero && i % 2 === 0) {
      const fork = offset(bend, turn + 0.89, length * 0.23)
      wood.sweep(
        [
          [bend, thick * 0.41],
          [fork, thick * 0.26],
          [offset(fork, turn, r, -0.18), 0.012],
        ],
        5,
        c,
        0.09,
        true,
      )
    }
    if (i % 3 === 0 || hero) herb(leaves, bend, 0.13 + rng() * 0.29, rng, 6)
  }
}
// Multiple coalesced aerial roots attach to the underside of mature
// horizontal limbs. Some have hit earth and thickened into secondary trunks.
function aerial(wood: Batch, leaves: Batch, p: V, rng: RNG, c: C, hero: boolean) {
  const floor = height(p.x, p.z)
  const n = hero ? 8 : 4
  const pillar = hypot(p.x, p.z) > 3.2 && path(p.x, p.z) > 0 && rng() < 0.27
  const drop = pillar ? p.y - floor + 0.15 : min(p.y - floor - 0.56, 0.62 + rng() * 2.24)
  for (let i = 0; i < n; i++) {
    const w = i === 0 && pillar ? 0.093 : 0.007 + rng() * 0.018
    const top = offset(p, tau * rng(), rng() * 0.139)
    const d = pillar ? drop : drop * (0.52 + rng() * 0.49)
    const end = offset(top, tau * rng(), rng() * 0.22, -d)
    const mid = offset(top.clone().lerp(end, 0.46), tau * rng(), rng() * 0.142)
    wood.sweep(
      [
        [top, w * 1.32, 0.39],
        [mid, w, 0.76],
        [end, w * (pillar ? 0.85 : 0.14), 0.57],
      ],
      w > 0.03 ? 6 : hero ? 5 : 3,
      c,
      0.094,
      i > 1,
    )
    if (hero && i === 0) {
      const vine = seedRng(Math.floor(314 * top.x - 412 * top.z))
      const col = rgb(0x69945c, 0.76)
      for (let count = 0; count < 7; count++) {
        const q = count / 12
        const stem = top.clone().lerp(mid, q)
        const az = count * 2.4 + top.x * 0.7
        const size = 0.08 + vine() * 0.129
        spray(
          leaves,
          stem,
          az,
          size,
          size * (0.54 - vine()),
          size * 0.87,
          vine() - 0.5,
          7 + (count % 3),
          col,
          0.027,
          true,
          0.21,
        )
      }
    }
    if (pillar && i === 0) herb(leaves, end, 0.73, rng)
  }
}
function broadleaf(wood: Batch, leaves: Batch, t: Tree, rng: RNG) {
  const { p, h, r, w, kind, hero } = t,
    banyan = kind === 'banyan'
  wood.curved = hero
  const trunkC = rgb(banyan ? 0xc0bdac : 0xb7b9a3, 0.56 + 0.52 * rng())
  const twist = rng() * tau
  const knee = offset(p, twist, r * 0.43, h * (banyan ? 0.19 : 0.31))
  const crown = offset(knee, twist + 1.57, r * 1.2, h * (banyan ? 0.27 : 0.28))
  const trunkTop = offset(crown, twist - 1.97, r * 0.8, h * 0.21)
  const base = offset(p, 0, 0, -0.19)
  limbShade(base, crown, r * 0.76)
  wood.sweep(
    [
      [base, r * 1.49, 0.41],
      [p, r * 1.24, 0.56],
      [p.clone().lerp(knee, 0.29), r],
      [knee, r * 0.78],
      [crown, r * 0.48],
      [trunkTop, 0.08],
    ],
    hero ? 19 : 10,
    trunkC,
    0.096,
  )
  roots(wood, leaves, t, knee, rng, trunkC)
  const hue = (
    banyan ? [0xb0c795, 0x99b5b4, 0x91af91, 0xa6b786] : [0xdaca98, 0xc8d88f, 0xcacc76, 0x9fbb97]
  )[Math.floor(rng() * 4)]
  const tint = rgb(hue, 1.01 + rng() * 0.72)
  const tiers = hero ? 24 : banyan ? 15 : 13
  const bits = hero ? 5 : 3
  for (let i = 0; i < tiers; i++) {
    const j = i / (tiers - 1)
    // Spiral phyllotaxis, irregular tip heights and gently sagging forks.
    const a = i === 0 && hero ? -2.99 : twist + i * 2.39996 + (rng() - 0.5) * 0.9
    const angle = a + (rng() - 0.5) * 0.74
    const anchor =
      j < 0.61
        ? knee.clone().lerp(crown, j / 0.61)
        : crown.clone().lerp(trunkTop, (j - 0.61) / 0.39)
    // Leave space for a live nest, its perch and a flight corridor on the eastern side.
    const margin = hero ? Math.max(0, Math.cos(a)) ** 0.6 : 0
    const reach = w * (0.81 + rng() * 0.3) * (1 - 0.76 * j * j) * (1 - 0.51 * margin)
    if (margin) anchor.lerp(trunkTop, 0.54 * margin)
    const rise = h * ((banyan ? 0.11 : 0.17) + rng() * 0.11 - 0.058 * j)
    const crook = offset(anchor, a, reach * 0.33, rise * 0.54)
    const elbow = offset(crook, angle, reach * 0.31, rise * 0.07)
    const tip = offset(elbow, a, reach * 0.36, rise * 0.39)
    limbShade(anchor, tip, r * (0.21 - 0.13 * j))
    const thick = r * (0.24 + 0.27 * (1 - j)) * (0.84 + rng() * 0.41)
    wood.sweep(
      [
        [anchor, thick, 0.75],
        [crook, thick * 0.71],
        [elbow, thick * 0.47],
        [tip, 0.029],
      ],
      hero ? 10 : 6,
      trunkC,
      0.076,
    )
    if (banyan && j < 0.66) {
      aerial(wood, leaves, crook, rng, trunkC, hero)
      if (hero || rng() < 0.39) aerial(wood, leaves, elbow, rng, trunkC, hero)
      if (hero || rng() < 0.42) herb(leaves, crook, 0.38 + rng() * 0.5, rng)
    }
    const count = hero ? 5 : 3
    for (let k = 0; k < count; k++) {
      const f = k / (count - 1)
      const origin = k === count - 1 ? tip : crook.clone().lerp(elbow, 0.04 + f)
      const phi = (k % 2 ? 1 : -1) * (0.64 + rng() * 0.83) + a
      const lateral = w * (0.14 + rng() * 0.28) * (1 - 0.46 * j)
      const above = h * (0.048 + rng() * 0.104)
      const fork = offset(origin, phi, lateral * 0.64, above * 0.45)
      const end = offset(fork, phi - 0.52, lateral * 0.36, above * 0.55)
      const r0 = thick * (0.4 - f * 0.21)
      wood.sweep(
        [
          [origin, r0],
          [fork, r0 * 0.52],
          [end, 0.012],
        ],
        hero ? 5 : 3,
        trunkC,
        0,
        k === 1,
      )
      const scale = max(2, w * (hero ? 0.48 : 0.624)) * (0.81 + rng() * 0.41)
      canopyShade(end, scale * 0.69)
      // Central spray, two asymmetrical outriggers and small edge twigs.
      for (let l = 0; l < bits; l++) {
        const yaw = phi + l * 2.4 + rng() * 0.55
        const gain = scale * (0.76 + rng() * 0.38)
        const upness = l === 0 ? 0.69 + rng() * 0.28 : (rng() - 0.37) * 1.14
        const stem = l === 0 ? fork : end
        const id = banyan || rng() < 0.51 ? 0 : 1
        const len = gain * sqrt(1 - upness * upness)
        const tone = tint
          .clone()
          .multiplyScalar((0.52 + 0.57 * j + 0.21 * rng()) * (0.91 + rng() * 0.44))
        const lobed = l < 2 || (l === 2 && hero)
        const atlasID = lobed ? 10 + ((i + 2 * k + l) % 4) : id
        const y = upness * gain
        spray(
          leaves,
          stem,
          yaw,
          len,
          y,
          gain * (0.82 + rng() * 0.37),
          rng() * 2.84 - 1.42,
          atlasID,
          tone,
          0.073 + rng() * 0.071,
          l >= 2,
        )
        if (l === 1 && j < 0.7 && end.y > 5.2) {
          const hanging = offset(stem, yaw, len * 0.33, y * 0.21)
          spray(
            leaves,
            hanging,
            yaw + 1.5,
            gain * 0.5,
            -gain * 0.56,
            gain * 0.74,
            -0.87,
            10 + ((i + 1) % 4),
            tone.clone().multiplyScalar(0.68),
            0.11,
            k > 0,
          )
        }
        if (hero || l === 0) {
          const twig = offset(stem, yaw, len * 0.64, gain * upness * 0.64)
          spray(
            leaves,
            twig,
            yaw - 0.94,
            gain * 0.46,
            gain * (rng() - 0.5) * 0.65,
            gain * 0.55,
            rng() - 0.5,
            id + 2,
            tone,
            0.118,
            true,
          )
        }
      }
    }
  }
}
function palm(wood: Batch, leaves: Batch, t: Tree, rng: RNG) {
  const { p, h, r, w } = t
  const trunkC = rgb(0xb7af95)
  const a = tau * rng()
  const sections: Section[] = []
  for (let i = 0; i <= 14; i++) {
    const f = i / 14
    sections.push([
      offset(p, a, 0.74 * sin(2 * f), h * f - 0.11),
      r * (i === 0 ? 1.54 : 1 - f * 0.24),
      i < 1 ? 0.64 : 0.88,
    ])
  }
  wood.sweep(sections, 8, trunkC, 0.04)
  const heart = sections[14][0]
  limbShade(p, heart, r)
  canopyShade(heart, w * 1.1)
  palmShade(heart, w)
  const c = rgb(0xd2dd99, 1.12)
  for (let i = 0; i < 17; i++) {
    const az = a + 2.4 * i
    const len = w * (0.84 + rng() * 0.36)
    const d = i / 17
    const spine = (x: number) =>
      offset(heart, az, len * x * (1 - 0.63 * d * d), len * (x * 1.04 - x * x * (1.86 - 1.55 * d)))
    const frond = [0, 0.25, 0.5, 0.75, 1].map((x) => [spine(x), 0.052 * (1 - x) + 0.008] as Section)
    wood.sweep(frond, 3, i < 3 ? rgb(0xa4703a) : rgb(0x9c9544), 0)
    const green =
      i < 3 ? rgb(0x8b602e) : new T.Color(0.14, 0.27, 0.043).multiplyScalar(0.72 + rng())
    for (const sign of [-1, 1]) {
      for (let j = 1; j < 25; j++) {
        const x = j / 25,
          length = len * sqrt(1 - x) * (0.2 + rng() * 0.12)
        const p = spine(x),
          end = offset(p, az + sign * 0.89, length, -length * (0.32 + 0.54 * rng()))
        const n = dir(az + sign * 1.61, 0.6, 0.8),
          k = leaves.wind.length
        const tone = green.clone().multiplyScalar(0.82 + rng() * 0.68)
        const uv = (v: V, s: number, z: number, flex: number) =>
          leaves.vert(v, n, tone, 0.572 + s * 0.008, 0.36 + z * 0.01, flex)
        uv(p, 0, 0, 0.013)
        uv(spine(x + 0.056), 1, 0, 0.014)
        uv(end, 1, 1, 0.13)
        uv(offset(end, az, -0.03), 0, 1, 0.13)
        leaves.quad(k, k + 1, k + 2, k + 3, i % 3 === 0)
      }
    }
    if (i < 5) spray(leaves, heart, az, 0.61, -0.71, 0.49, 0.23, 4, c, 0.04, true)
  }
}

// A ragged rush fringe marks the wet soil line. Vary the stem density in
// groups to leave clear channels at both ends of the boardwalk.
function rushes(wood: Batch, leaf: Batch, rng: RNG) {
  for (let cluster = 0; cluster < 37; cluster++) {
    const a = (tau * (cluster + rng())) / 37
    if (rng() < 0.23) continue
    const dx = cos(a) / 0.787,
      dz = sin(a) / 1.15
    let r = 8.75
    for (let step = 0; step < 5; step++) r -= pond(20 + dx * r, -14 + dz * r)
    const size = 0.45 + 0.89 * rng()
    for (let i = 0; i < 11; i++) {
      const x = 20 + r * dx + 1.36 * (rng() - 0.5),
        z = -14 + r * dz + 1.36 * (rng() - 0.5)
      const edge = pond(x, z)
      if (deck(x, z) || path(x, z) < 0.2 || edge < -0.17 || edge > 1.22) continue
      const p = vec(x, height(x, z) - 0.048, z)
      if (edge > 0.48 && rng() < 0.42) {
        herb(leaf, p, size * (0.44 + rng() * 0.51), rng, 13)
        continue
      }
      const h = size * (0.56 + rng() * 0.34)
      const hue = rgb(0xe2d290, 1.12 + rng() * 1.18)
      bushShade(p, h * 0.52)
      for (let j = 0; j < 23; j++) {
        const yaw = j * 2.4
        const len = h * (0.13 + 0.65 * rng())
        const rise = h * (1.21 - (0.84 * len) / h)
        const width = 0.011 + rng() * 0.017
        const n = dir(yaw, -0.8, 0.6)
        const start = offset(p, yaw, 0.16 * rng())
        for (let k = 0; k <= 3; k++) {
          const u = k / 3
          const center = offset(start, yaw, len * u * u, rise * u + 0.39 * u * (1 - u))
          const m = leaf.wind.length,
            tone = hue.clone().multiplyScalar(0.19 + 0.79 * u)
          for (const s of [-1, 1])
            leaf.vert(
              offset(center, yaw + 1.571, s * width * (1 - u * u)),
              n,
              tone,
              0.576 + s * 0.004,
              0.369 + u * 0.031,
              u * u * 0.06,
            )
          if (k) leaf.quad(m - 2, m - 1, m + 1, m, j > 7)
        }
      }
      if (i % 2 === 0 && h > 0.49) {
        const head = offset(p, a, 0.18, h * 1.1)
        wood.sweep(
          [
            [p, 0.008],
            [head, 0.005],
          ],
          4,
          rgb(0x98a260),
          0,
          true,
        )
        wood.sweep(
          [
            [head, 0.016],
            [offset(head, a, 0.021, 0.123), 0.017],
            [offset(head, a, 0.029, 0.142), 0.002],
          ],
          5,
          rgb(0x8d4c28),
          0,
          true,
        )
      }
    }
  }
}
function plantPlan(obs: Obstacle[], rng: RNG) {
  const trees: Tree[] = []
  function add(x: number, z: number, kind: Tree['kind'], hero = false) {
    const palm = kind === 'palm',
      old = kind === 'banyan'
    const h = hero ? 9.6 : palm ? 9 + rng() * 8 : old ? 8 + rng() * 5.7 : 8 + rng() * 9
    const w = hero ? 4.3 : palm ? 2.29 + rng() * 0.7 : old ? 5 + rng() * 2.61 : 3.1 + rng() * 1.63
    const r = hero ? 0.68 : palm ? 0.192 : old ? 0.38 + rng() * 0.36 : 0.236 + rng() * 0.18
    const p = vec(x, height(x, z), z)
    trees.push({ p, h, w, r, kind, hero })
    if (hypot(x, z) < 58)
      obs.push({
        x,
        z,
        r: r * 1.1,
        bottom: p.y - 0.24,
        top: p.y + h * (palm ? 0.94 : 0.69),
        kind: 'tree',
        profiled: true,
      })
  }
  add(-7.28, 4.68, 'banyan', true)
  add(10.58, -3.7, 'banyan')
  add(10.7, 5.6, 'camphor')
  add(16.9, -28.2, 'camphor')
  add(19.7, -36.2, 'banyan')
  add(-5.3, -33.6, 'banyan')
  add(-11.6, -29.7, 'camphor')
  add(-10.4, -8.75, 'palm')
  add(-8.6, -10.6, 'palm')
  add(9.2, -9.75, 'palm')
  add(7.1, -11.74, 'palm')
  for (let i = 0; i < 9; i++) add(-2.32, 20.35 + i * 4.86, 'palm')
  for (let i = 0; i < 3200 && trees.length < 226; i++) {
    const a = tau * rng(),
      radius = sqrt(14 ** 2 + rng() * (80 ** 2 - 14 ** 2))
    const x = radius * cos(a),
      z = radius * sin(a)
    if (path(x, z) < 0.94 || pond(x, z) < 1.65) continue
    if (z < 0 && Math.abs(x - (5 - z) * 0.212) < 6.5 + (5 - z) * 0.077) continue
    const kind = rng() < 0.34 ? 'banyan' : rng() < 0.09 ? 'palm' : 'camphor'
    const d = kind === 'banyan' ? 5.61 : kind === 'palm' ? 2.82 : 4.22
    if (trees.some(({ p, w }) => (p.x - x) ** 2 + (p.z - z) ** 2 < (0.82 * (d + w)) ** 2)) continue
    if (obs.some((o) => hypot(o.x - x, o.z - z) < o.r + 1.52)) continue
    add(x, z, kind)
  }
  // Shorter windbreak along the northern edge, below the tower sightline.
  for (let i = 0; i < 12; i++) {
    const x = -1.86 + i * 2.73,
      z = -64 + Math.sin(i * 4.44) * 6.54
    trees.push({
      p: vec(x, height(x, z), z),
      h: 5.45 + 1.5 * Math.cos(i * 1.8),
      w: 2.56,
      r: 0.3,
      kind: 'camphor',
      hero: false,
    })
  }
  return trees
}
async function woodMaterials() {
  const loader = new T.TextureLoader()
  const [map, normalMap, arm, leaf, detail, crown, moss] = await Promise.all(
    ['camphor-diff', 'camphor-nor_gl', 'camphor-arm', 'leaf', 'leaf-surface', 'crown', 'moss'].map(
      (n) => loader.loadAsync('./park/' + n + '.webp'),
    ),
  )
  for (const t of [map, arm, normalMap, moss]) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
  }
  moss.colorSpace = crown.colorSpace = map.colorSpace = leaf.colorSpace = T.SRGBColorSpace
  leaf.anisotropy = 3
  crown.anisotropy = 4
  const bark = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap: arm,
    vertexColors: true,
    roughness: 1,
    normalScale: new T.Vector2(1.07, 1.07),
  })
  bark.onBeforeCompile = (s) => {
    s.uniforms.moss = { value: moss }
    s.uniforms.treeShadow = { value: parkShade }
    s.vertexShader =
      'varying vec3 barkP; varying float north;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      barkP=position;
      north=.53*normal.y+.22*normal.z+.24*normal.x;
    `,
      )
    s.fragmentShader =
      'uniform sampler2D moss,treeShadow; varying vec3 barkP; varying float north;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 plane=(barkP.xz+vec2(.71,-.225)*barkP.y)*.94;
      vec3 tufts=texture2D(moss,plane).rgb;
      float moisture=texture2D(moss,plane*.38).g;
      float cavities=texture2D(roughnessMap,vMapUv).r;
      float crack=texture2D(map,vMapUv*1.77).r;
      float cover=smoothstep(.49,.97,moisture+tufts.g*.81+north*.65+.62*exp(-max(0.,barkP.y)*.78)+crack*.61);
      vec3 lichen=tufts*vec3(.47,.56,.77);
      diffuseColor.rgb=mix(diffuseColor.rgb,lichen,cover*.92);
      float light=texture2D(treeShadow,(barkP.xz+barkP.y*vec2(.571,.762))/180.+.5).r;
      diffuseColor.rgb*=(.33+.67*cavities)*(.51+1.4*crack)*mix(vec3(.54,.66,.81),vec3(1.18),light);
    `,
      )
  }
  const green = new T.MeshBasicMaterial({
    map: leaf,
    alphaTest: 0.315,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map: leaf,
    side: T.DoubleSide,
    alphaTest: 0.39,
  })
  const clock = { value: 0 }
  for (const m of [green, depth]) {
    m.onBeforeCompile = (s) => {
      s.uniforms.elapsed = clock
      s.uniforms.lobes = { value: crown }
      s.fragmentShader =
        'uniform sampler2D lobes; varying float leafView;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
          vec4 diffuseLeaf;
          if(vMapUv.x>1.) diffuseLeaf=texture2D(lobes,vMapUv-vec2(1.,0.));
          else diffuseLeaf=texture2D(map,vMapUv);
          diffuseColor *= diffuseLeaf; diffuseColor.a *= leafView;
      `,
        )
      s.vertexShader =
        'uniform float elapsed; attribute float flutter; varying float leafView;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        leafView = smoothstep(.095,.36,abs(dot(normalize(cameraPosition-position),normal)));
        float phase = dot(position.xz,vec2(.93,.54))-elapsed*2.13;
        float gust = sin(phase)*.57 + .34*sin(phase*1.72+position.y*1.43+elapsed*.45);
        transformed += flutter*vec3(gust, .28*cos(position.x*3.1+elapsed*4.2), gust*.65);
      `,
        )
      if (m === green) {
        s.uniforms.surface = { value: detail }
        s.uniforms.treeShadow = { value: parkShade }
        s.vertexShader =
          'uniform sampler2D treeShadow;varying vec3 filteredSun;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
          vec3 sunlight=normalize(vec3(-12.,21.,-16.));
          float backlit=pow(max(0.,dot(sunlight,normalize(position-cameraPosition))),4.);
          float through=texture2D(treeShadow,(position.xz+position.y*vec2(.571,.762))/180.+.5).r;
          float sky=mix(through,1.,smoothstep(1.4,10.,position.y));
          filteredSun=mix(vec3(.49,.6,.76),vec3(1.28,1.11,.93),sky);
          filteredSun+=vec3(.81,.56,.13)*backlit*(.19+sky);
          `,
          )
        s.fragmentShader =
          'uniform sampler2D surface;varying vec3 filteredSun;\n' +
          s.fragmentShader.replace(
            '#include <color_fragment>',
            `
          #include <color_fragment>
          if(gl_FragCoord.w > .41){float fade=smoothstep(1.36,2.43,1./gl_FragCoord.w);if(fade<fract(dot(gl_FragCoord.xy,vec2(.7549,.5698))))discard;}
          vec3 leafNormal=texture2D(surface,fract(vMapUv)).rgb*2.-1.;
          float sunfleck=dot(leafNormal.xy,vec2(-.44,.36));
          diffuseColor.rgb *= (1.+sunfleck)*filteredSun;
          diffuseColor.rgb += vec3(.14,.12,.03)*max(sunfleck-.17,0.);
        `,
          )
      }
    }
  }
  return { clock, bark, green, depth }
}
export async function plant(scene: T.Scene, obs: Obstacle[], solid: Wood) {
  const { clock, bark, green, depth } = await woodMaterials()
  const rng = seedRng(331923)
  initShade(obs)
  const all = plantPlan(obs, rng)
  const layers: { mesh: T.Mesh; near: T.BufferAttribute; far: T.BufferAttribute; p: V }[] = []
  const bins = new Map<number, Tree[]>()
  for (const t of all) {
    const k = Math.floor((t.p.z + 80) / 32) * 5 + Math.floor((t.p.x + 80) / 32)
    if (!bins.has(k)) bins.set(k, [])
    bins.get(k)!.push(t)
  }
  for (const [, trees] of bins) {
    const wood = new Batch(),
      leaf = new Batch()
    wood.solid = (rings, flute) => solid.add(rings, flute)
    for (const t of trees) {
      baseShade(t.p, t.r, t.w)
      if (t.kind === 'palm') palm(wood, leaf, t, rng)
      else broadleaf(wood, leaf, t, rng)
      wood.curved = false
      const { p, w, hero } = t
      if (!hero && rng() < 0.17) continue
      const a = rng() * tau,
        amount = hero ? 5 : 8 + Math.floor(rng() * 12)
      for (let i = 0; i < amount; i++) {
        const q = offset(p, a + i * 0.34, w * (0.32 + 0.35 * rng()))
        if (path(q.x, q.z) < 0.53 || pond(q.x, q.z) < 0.5 || hypot(q.x, q.z) < 14) continue
        q.y = height(q.x, q.z) - 0.027
        if (i % 4 === 2) herb(leaf, q, 0.47 + rng() * 0.62, rng, 13)
        else shrub(leaf, q, 0.74 + rng() * 1.24, rng)
      }
    }
    if (trees.some((t) => t.hero)) {
      rushes(wood, leaf, seedRng(43342))
      const edge = seedRng(132)
      for (let i = 0; i < 34; i++) {
        const x = 3.8 + edge() * 6,
          z = -24.2 - edge() * 3.8
        if (pond(x, z) < 0.56 || path(x, z) < 0.67) continue
        shrub(leaf, vec(x, height(x, z) - 0.048, z), 0.76 + edge() * 1.17, edge)
      }
    }
    for (const b of [wood, leaf]) {
      const foliage = b === leaf
      const g = b.geom(foliage),
        mesh = new T.Mesh(g, foliage ? green : bark)
      const lo = new T.BufferGeometry().setIndex(b.lo).index!
      layers.push({ mesh, near: g.index!, far: lo, p: g.boundingSphere!.center })
      mesh.name = foliage ? '樹冠 · 灌木與附生蕨' : '榕樹 · 樟樹與椰子樹'
      mesh.receiveShadow = !foliage
      if (foliage) mesh.customDepthMaterial = depth
      scene.add(mesh)
    }
  }
  applyShade()
  return (time: number, camera: T.PerspectiveCamera, low: boolean) => {
    clock.value = time
    for (const { mesh, p, near, far } of layers) {
      const d = camera.position.distanceToSquared(p)
      mesh.castShadow = d < (low ? 33 : 43) ** 2
      mesh.geometry.setIndex(d < (low ? 23 : 37) ** 2 ? near : far)
      mesh.visible = !low || d < 115 ** 2
    }
  }
}
