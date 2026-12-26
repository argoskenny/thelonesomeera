import * as T from 'three'
import { Spray, V, leaf, pulp, rind, silk, tau, wood, type Point, type Skin } from './plant-surface'

const { sin, cos, PI, abs, max, pow } = Math
const { smoothstep, lerp } = T.MathUtils
type Family = 'vine' | 'rose' | 'citrus' | 'vanilla'

export function blade(s: Spray, from: Point, delta: Point, half: number, roll: number, kind: Family, drops = 0) {
  const phase = s.random() * tau
  const direction = delta.clone().normalize()
  const edge = V(delta.y, -delta.x, 0).normalize().applyAxisAngle(direction, roll)
  const front = V().crossVectors(edge, direction)
  const rose = kind === 'rose',
    vine = kind === 'vine'
  const material = vine ? s.skin.cuts.pepperLeaf : s.skin.cuts.foliage
  const position = (u: number, t: number) => {
    const x = u * 2 - 1
    const wave = sin(t * PI)
    const serration = rose ? 0.061 * ((t * 23) % 1) : 0.016 * sin(27 * t + phase)
    const width = (0.006 + pow(max(0, wave), vine ? 0.74 : 0.8)) * half * (1 + serration)
    const sag = half * (0.48 * wave - 0.31 * t * sin(5 * t + phase))
    const pleat = 0.15 * abs(x) + 0.21 * x * x - 0.076 * Math.exp(-abs(x * 24))
    const tuck = 0.043 * cos(31 * t - abs(x) * 3.6 + phase) * x * x + 0.52 * x * (t - 0.4)
    return from
      .clone()
      .addScaledVector(delta, t)
      .addScaledVector(edge, width * (x * (vine ? 1.31 - t * 0.7 : 1) + 0.22 * sin(3 * t + phase)))
      .addScaledVector(front, sag + width * (pleat + tuck))
  }
  s.bend(from, from.clone().add(delta), 0.72 + 0.22 * delta.length())
  s.grid(material, leaf, 24, rose ? 69 : 38, (u, t, uv, col) => {
    const x = 2 * u - 1
    uv.x = 0.5 + 0.5 * x * (0.21 + 0.79 * sin(PI * t))
    col.setHex(vine ? 0xf2d18f : kind === 'citrus' ? 0x9adccf : 0xa4b385)
    col.multiplyScalar((0.31 + 1.01 * t + 0.29 * x * x) * (1 + 0.044 * cos(t * 48 - 4 * abs(x))))
    return position(u, t)
  })
  s.droplets(position, drops, half * 0.095)
  const spine = new T.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => position(0.5, (0.89 * i) / 11)))
  s.stem(spine, 0.0085, material)
  s.rigid()
}

// Alternating whorls on a tapering, curved pepper spike. Individual grains
// carry irregular, displaced skins rather than sharing a sphere silhouette.
export function spike(s: Spray, path: Point[], scale: number) {
  const arch = new T.CatmullRomCurve3(path)
  const { pepperLeaf, berry } = s.skin.cuts
  s.bend(path[0], path[path.length - 1], 0.53)
  s.stem(arch, 0.024 * scale, pepperLeaf)
  const count = Math.ceil(arch.getLength() / (0.033 * scale))
  for (let i = 0; i < count; i++) {
    const t = 0.13 + (0.86 * (i + 0.5)) / count
    const angle = i * 2.39996 + s.random() * 0.14
    const axis = arch.getTangent(t)
    const a = V(axis.y, -axis.x, 0).normalize()
    const b = V().crossVectors(a, axis)
    const taper = scale * (1.13 - 0.2 * t - 0.47 * smoothstep(t, 0.86, 1))
    const p = arch
      .getPoint(t)
      .addScaledVector(a, cos(angle) * 0.104 * taper)
      .addScaledVector(b, sin(angle) * 0.104 * taper)
    s.bead(p, (0.064 + 0.016 * s.random()) * taper, berry, i % 8 === 0 ? 0xffbd7a : 0xc9cad8)
  }
  s.rigid()
}

function splinter(s: Spray, foot: Point, end: Point, width: number) {
  const axis = end.clone().sub(foot)
  const cross = V(axis.y, -axis.x, 0).normalize()
  const phase = s.random() * tau
  s.grid(s.skin.cuts.timber, wood, 60, 29, (u, t, uv, col) => {
    const a = u * tau
    const grain = sin(13 * a + 7 * sin(9 * a + phase) + t * 1.4)
    const crack = 0.18 * grain + 0.19 * sin(7 * a + t + phase)
    const taper = 0.08 + pow(sin(t * PI), 0.23) * (1.1 - 0.55 * t)
    const f = t + t * t * (0.106 * grain + 0.096 * sin(a * 7)) + 0.094 * sin(a * 4.3) * pow(1 - t, 3)
    uv.set(0.5 + 0.48 * cos(a) + 0.014 * sin(t * tau), t)
    const r = width * taper * (0.78 + crack + 0.45 * s.skin.elevation(wood, uv.x, t))
    col.setScalar(0.59 + 0.35 * grain + t * 0.35)
    return foot
      .clone()
      .addScaledVector(axis, f)
      .addScaledVector(cross, r * cos(a) + width * 0.28 * sin(4 * t))
      .add(V(0, 0, r * sin(a) * 0.72))
  })
}

function noir(s: Spray, right: boolean) {
  if (right) {
    const base = V(-0.18, -0.12, 0)
    blade(s, base, V(1.26, 1.02, -0.1), 0.355, -0.54, 'vine', 11)
    blade(s, base, V(1.17, 0.28, 0.15), 0.21, 0.41, 'vine', 6)
    blade(s, base, V(0.69, 1.25, -0.22), 0.198, 0.32, 'vine')
    spike(s, [base, V(0.54, 0.49, 0.33), V(0.96, 0.31, 0.27), V(1.24, 0.15, 0.18)], 0.84)
    return
  }
  const base = V(0.5, 0.06, -0.26)
  blade(s, base, V(-1.49, 0.79, 0), 0.35, -0.4, 'vine', 14)
  blade(s, base, V(-1.47, -0.41, 0.18), 0.22, -0.58, 'vine', 5)
  blade(s, base, V(-0.8, 0.88, -0.15), 0.27, 0.46, 'vine', 5)
  splinter(s, V(0.37, -0.38, 0.11), V(-0.89, 0.32, 0.09), 0.24)
  splinter(s, V(0.41, -0.38, 0.0), V(-0.57, 0.47, 0.14), 0.125)
  splinter(s, V(0.38, -0.32, 0.38), V(-0.64, 0.28, 0.29), 0.108)
  spike(s, [V(0.24, 0.4, 0.43), V(-0.06, 0.26, 0.56), V(-0.29, -0.16, 0.65), V(-0.71, -0.35, 0.59)], 1.05)
  for (const p of [V(-1.17, -0.21, 0.4), V(-0.96, -0.49, 0.73), V(-0.78, 0.86, -0.14)]) {
    s.bead(p, 0.065 + s.random() * 0.032, s.skin.cuts.berry)
  }
}

// Spiral corolla. The sepals and outside petals unfurl first. The inner
// petals remain cupped around the heart, with one rim tucked under the next.
function damask(s: Spray, center: Point, size: number, tilt: number, bud: boolean) {
  const rotation = new T.Euler(bud ? -0.72 : -0.32, tilt, bud ? 0.55 : -0.64, 'YXZ')
  const count = bud ? 21 : 42
  for (let i = 0; i < count; i++) {
    const age = 1 - i / count
    const offset = 2.39996 * i + s.random() * 0.32
    const phase = s.random() * tau
    const flare = pow(age, 1.5) * (bud ? 0.5 : 1)
    const spread = lerp(1.68, 0.83, age) + 0.16 * s.random()
    const core = 0.04 + 0.96 * pow(age, 1.23)
    const lip = 0.42 + 0.27 * sin(2.2 * age) - 0.51 * flare + 0.095 * s.random()
    const shade = 0.79 + 0.26 * s.random()
    const petal = (u: number, t: number) => {
      const x = u * 2 - 1
      const span = 0.31 + 0.69 * sin(1.58 * t)
      const a = offset + spread * x * span + 0.36 * (1 - t) + 0.09 * sin(4 * x + phase) * t
      const curl =
        0.34 * (1 - flare) * sin(PI * t) + (0.036 * sin(4 * x + phase) + 0.02 * cos(9 * x - phase)) * t * t
      const reflex = smoothstep(t, 0.74, 1) * (0.27 + 0.06 * x) * flare
      const r =
        core * (0.065 + (0.76 + 0.063 * x) * t + curl + reflex) * (bud ? 0.78 : 1) * (1 - 0.22 * x * x * t)
      const ripple =
        (0.042 * sin(6 * x + phase) + 0.017 * cos(13 * x + phase) + 0.014 * sin(22 * x - phase)) *
        pow(t, 5) *
        (0.33 + 0.67 * age)
      const z =
        lerp(-0.42, lip, t) +
        0.25 * sin(PI * t) * flare +
        0.087 * x * t -
        0.255 * x * x * t * t +
        ripple -
        0.046 * Math.exp(-80 * x * x) * t * t * age -
        0.068 * reflex
      return V(r * cos(a), r * sin(a), z)
        .multiplyScalar(size)
        .applyEuler(rotation)
        .add(center)
    }
    s.bend(petal(0.5, 0), petal(0.5, 1), (bud ? 0.12 : 0.23) * age * age)
    s.grid(s.skin.cuts.petal, silk, age > 0.42 ? 30 : 21, 15, (u, v, uv, col) => {
      uv.x = 0.5 + (u - 0.5) * (0.34 + 0.65 * v)
      const rim = smoothstep(v, 0.867, 1)
      const blush = 0.036 + 0.82 * pow(v, 3.4) + 0.42 * rim
      col.setRGB(0.89, 0.18 + 3.8 * rim, 0.58 + 4.6 * rim).multiplyScalar(blush * shade * (0.64 + 0.53 * age))
      return petal(u, v)
    })
    if (i < 14 && i % 3 === 0) s.droplets(petal, bud ? 3 : 9, size * 0.048)
    s.rigid()
  }
}

function rose(s: Spray, right: boolean) {
  const p = V(0, 0, -0.22)
  if (right) {
    blade(s, p, V(1.2, 0.19, -0.21), 0.21, 0.2, 'rose', 11)
    blade(s, p, V(0.64, 1.08, -0.15), 0.17, -0.38, 'rose')
    blade(s, p, V(0.13, 0.85, 0.24), 0.15, 0.46, 'rose')
    s.stem(new T.CatmullRomCurve3([V(-0.22, -0.26, -0.08), p, V(0.51, 0.61, 0)]), 0.026)
    damask(s, V(0.51, 0.58, 0.09), 0.56, -0.38, true)
    return
  }
  blade(s, p, V(-1.19, 0.25, 0.09), 0.26, 0.22, 'rose', 9)
  blade(s, p, V(-0.62, 1.13, -0.16), 0.24, -0.71, 'rose', 8)
  blade(s, p, V(0.05, 1.02, 0.16), 0.17, 0.43, 'rose', 2)
  blade(s, p, V(-0.98, -0.45, 0.05), 0.165, 0.42, 'rose', 8)
  damask(s, V(0, 0.006, 0.25), 0.687, 0.36, false)
}

function citrus(s: Spray) {
  // A whole hemisphere of oil glands, with a separate torn pith and a
  // tessellated, displaced section through the juice cells at the cut.
  const rot = new T.Euler(0.28, -0.78, -0.29)
  const center = V(0.04, 0.05, 0.32)
  const skin = (a: number) => 1 + 0.009 * sin(a * 7) + 0.013 * cos(a * 5.1) + 0.006 * sin(a * 17)
  const orient = (v: Point) => v.multiplyScalar(0.61).applyEuler(rot).add(center)
  s.grid(s.skin.cuts.citrus, rind, 86, 39, (u, t, uv, col) => {
    const a = tau * u,
      b = t * PI * 0.5
    uv.set(0.5 + 0.49 * sin(a) * sin(b), 0.04 + 0.95 * cos(b))
    const size = sin(b) * skin(a) * (1 + 0.062 * (s.skin.elevation(rind, uv.x, uv.y) - 0.42))
    col.setRGB(0.55 + 0.17 * t, 0.67 + 0.14 * t, 0.46)
    return orient(V(size * cos(a), size * sin(a), -1.09 * cos(b) + 0.003))
  })
  const face = (u: number, t: number) => {
    const a = u * tau,
      r = t * skin(a)
    const light = s.skin.elevation(pulp, 0.5 + 0.5 * t * cos(a), 0.5 + 0.5 * t * sin(a))
    const depth =
      0.108 * (light - 0.45) +
      0.024 * abs(sin(5 * a)) * smoothstep(t, 0, 0.12) * (1 - smoothstep(t, 0.77, 0.91))
    return orient(V(r * cos(a), r * sin(a), 0.012 + depth - 0.026 * smoothstep(t, 0.91, 1)))
  }
  s.grid(s.skin.cuts.flesh, pulp, 134, 62, (u, t, uv, col) => {
    const a = u * tau
    uv.set(0.5 + 0.5 * t * cos(a), 0.5 + 0.5 * t * sin(a))
    col.setRGB(1.15, 0.87, 0.6).multiplyScalar(0.79 + 0.22 * sin(a) + 0.11 * cos(3 * a))
    return face(u, t)
  })
  s.droplets(face, 16, 0.021)
}

export function blossom(s: Spray, center: Point, size: number, orchid: boolean) {
  const tilt = new T.Euler(orchid ? 0.08 : -0.17, orchid ? 0.29 : -0.54, orchid ? -0.29 : 0.22)
  const place = (p: Point) => p.multiplyScalar(size).applyEuler(tilt).add(center)
  for (let i = 0; i < 5; i++) {
    const phase = 0.9 * i + s.random()
    const a = PI / 2 + (tau * i) / 5
    const span = orchid ? (i === 1 || i === 4 ? 0.345 : 0.217) : 0.308
    const length = orchid ? 1.05 + 0.11 * cos(3 * i) : 0.92 + 0.12 * sin(i * 7)
    const surface = (u: number, v: number) => {
      const x = u * 2 - 1,
        w = span * (0.032 + pow(max(0, sin(v * PI)), 0.64)) * (0.76 + 0.53 * v)
      const r = v * length + w * 0.13 * cos(11 * x + phase) * x * x * v
      const side = x * w + 0.085 * sin(4 * v) * sin(phase)
      const z =
        0.28 * x * x * w +
        0.28 * sin(PI * v) +
        (1.12 * x * w + 0.15 * sin(phase * 4)) * v +
        0.025 * sin(9 * x + phase + v * 2) * v -
        0.115 * pow(v, 4)
      return place(V(r * cos(a) - side * sin(a), r * sin(a) + side * cos(a), z))
    }
    s.bend(center, surface(0.5, 1), size * (orchid ? 0.52 : 0.4))
    s.grid(s.skin.cuts.porcelain, silk, 19, 22, (u, v, uv, col) => {
      uv.x = 0.5 + 0.94 * (u - 0.5) * sin(v * PI)
      col.setRGB(0.92, 0.64 + 0.3 * v, 0.28 + 0.62 * v).multiplyScalar(0.38 + 0.48 * v)
      return surface(u, v)
    })
    if (orchid) s.droplets(surface, 6, 0.028 * size)
    s.rigid()
  }
  if (orchid) {
    s.grid(s.skin.cuts.porcelain, silk, 84, 33, (u, t, uv, col) => {
      const a = tau * u
      const skirt = pow(t, 4)
      const r = 0.105 + 0.093 * t + 0.186 * skirt + (0.013 * sin(15 * a) + 0.021 * cos(21 * a)) * t * t
      const y = -0.06 - 0.37 * t + r * sin(a) - 0.096 * skirt + 0.1 * cos(2 * a) * skirt
      col.setRGB(1, 0.21 + 0.46 * t + 0.21 * cos(15 * a) * sin(2 * t), 0.012 + 0.3 * skirt)
      if (t > 0.91) col.lerp(new T.Color(0xffebbc), smoothstep(t, 0.91, 1))
      return place(V(r * cos(a), y, 0.13 + 0.54 * t + 0.058 * cos(15 * a) * skirt))
    })
    s.bead(place(V(0, -0.24, 0.47)), size * 0.092, s.skin.cuts.porcelain, 0xffbf3b)
  } else {
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16
      const end = place(V(0.24 * cos(a), 0.24 * sin(a), 0.41 + 0.09 * cos(7 * a)))
      s.stem(new T.LineCurve3(place(V(0, 0, 0.06)), end), size * 0.017, s.skin.cuts.porcelain, 0.69)
      s.bead(end, size * 0.053, s.skin.cuts.porcelain, 0xffbb18)
    }
  }
}

function azur(s: Spray, right: boolean) {
  const p = V(0.07, 0.05, -0.24)
  if (right) {
    blade(s, p, V(1.18, 0.76, -0.1), 0.285, 0.07, 'citrus', 17)
    blade(s, p, V(0.34, 1.06, 0.38), 0.18, 0.48, 'citrus', 8)
    blade(s, p, V(1.16, 0.05, 0.0), 0.19, -0.5, 'citrus')
    blossom(s, V(0.37, 0.38, 0.16), 0.37, false)
    blossom(s, V(0.82, 0.13, 0.15), 0.221, false)
    return
  }
  blade(s, p, V(-1.32, 0.27, -0.02), 0.27, 0.32, 'citrus', 14)
  blade(s, p, V(-0.75, 1.24, -0.14), 0.29, -0.22, 'citrus', 12)
  blade(s, p, V(0.12, 1.04, 0.16), 0.21, 0.65, 'citrus', 6)
  citrus(s)
  blossom(s, V(-0.395, -0.24, 0.52), 0.262, false)
}

function ambre(s: Spray, right: boolean) {
  const p = V(0.09, 0.04, -0.27)
  if (right) {
    blade(s, p, V(1.11, 0.79, -0.27), 0.22, -0.42, 'vanilla', 8)
    blade(s, p, V(0.51, 1.0, 0.02), 0.16, 0.42, 'vanilla', 7)
    blossom(s, V(0.49, 0.4, 0.04), 0.435, true)
    return
  }
  blade(s, p, V(-1.29, 0.2, 0.09), 0.23, 0.44, 'vanilla', 9)
  blade(s, p, V(-0.72, 0.94, 0.17), 0.24, -0.39, 'vanilla', 9)
  for (let i = 0; i < 3; i++) {
    const curve = new T.CatmullRomCurve3([
      V(-0.19 + i * 0.2, -0.42, -0.1),
      V(-0.34, 0.24, 0.04),
      V(-0.45 + i * 0.18, 0.77, -0.04),
      V(-0.82 + i * 0.33, 1.31 - 0.06 * i, -0.17),
      V(-0.99 + i * 0.37, 1.38 - 0.08 * i, -0.28),
    ])
    s.bend(curve.getPoint(0), curve.getPoint(1), 0.48 + 0.09 * i)
    s.stem(curve, 0.058, s.skin.cuts.bean, 0.83, true)
    s.rigid()
  }
  blossom(s, V(0.01, 0.035, 0.27), 0.635, true)
}

export function arrangement(skin: Skin, edition: number, fine: boolean) {
  const parts = [noir, rose, azur, ambre]
  const sprig = new Spray(skin, fine, 212 + edition * 10)
  parts[edition](sprig, false)
  const main = sprig.group(['Oud and black pepper', 'Damask rose', 'Bergamot', 'Vanilla orchid'][edition])
  parts[edition](sprig, true)
  const accent = sprig.group(['Pepper vine', 'Rosebud', 'Citrus blossom', 'Vanilla flower'][edition])
  return { main, accent }
}

// A one-byte visibility value per vertex is enough for the small-scale
// contact shadows. The moving key and rim lights are evaluated at run time.
export function stillLifes(skin: Skin, fine: boolean, visibility: Uint8Array) {
  let cursor = 0
  const sets = [0, 1, 2, 3].map((i) => {
    const set = arrangement(skin, i, fine)
    for (const part of [set.main, set.accent]) {
      for (const mesh of part.children as T.Mesh[]) {
        const colors = mesh.geometry.getAttribute('color')
        for (let v = 0; v < colors.count; v++) {
          const sky = visibility[cursor++] / 255
          const a = 0.21 + 1.07 * sky
          colors.setXYZ(v, colors.getX(v) * a, colors.getY(v) * a, colors.getZ(v) * a)
        }
      }
    }
    return set
  })
  if (cursor !== visibility.length) throw new Error('Rebake the botanical meshes using tools/bake.ts')
  return sets
}

export async function occlusion(fine: boolean) {
  const file = fine ? 'botanical.bin' : 'botanical-mobile.bin'
  const res = await fetch(import.meta.env.BASE_URL + 'images/' + file)
  if (!res.ok) throw new Error(file)
  return new Uint8Array(await res.arrayBuffer())
}
