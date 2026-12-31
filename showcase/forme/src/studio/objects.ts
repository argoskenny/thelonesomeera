import { CatmullRomCurve3, Group, MeshStandardMaterial, type Material, type Object3D } from 'three'
import { clamp, mix } from '../score'
import {
  child,
  contact,
  grid,
  legShape,
  mesh,
  piping,
  rod,
  signed,
  TAU,
  turn,
  V,
  type Point,
  type Section,
} from './geometry'
import { type Palette } from './finishes'

type PillowOptions = {
  seam?: boolean
  seed?: number
  shape?: number
  puff?: number
  small?: boolean
  tuck?: boolean
  wrap?: number
}

// Lamé cross-sections sampled by angle rather than latitude. Extra fabric
// gathers towards the four corners; local vertex colour darkens seam returns.
function upholstery(parent: Object3D, mat: Material, size: Point, at: Point, o: PillowOptions = {}) {
  const { seam = true, seed = 0, shape = 4.9, puff = 3.85, small = false, tuck = false, wrap = 0 } = o
  const [w, h, d] = size.map((x) => x * 0.5)
  const surface = (s: number, t: number) => {
    const z = (s - 0.5) * Math.PI
    const H = Math.sin(z),
      r = Math.cos(z)
    const q1 = Math.pow(Math.abs(H) ** puff + Math.abs(r) ** puff, -1 / puff)
    const a = t * TAU
    const xx = Math.cos(a),
      zz = Math.sin(a)
    const q2 = Math.pow(Math.abs(xx) ** shape + Math.abs(zz) ** shape, -1 / shape)
    const x = xx * q2 * r * q1,
      y = H * q1
    const v = zz * q2 * r * q1
    const l = Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(y), 6)
    const crease =
      0.45 * Math.sin(24 * x + 17 * y + seed) +
      0.35 * Math.sin(48 * x + v + seed) +
      0.2 * Math.cos(65 * x + 12 * y * y + seed)
    const crown = (1 - 0.88 * Math.abs(y) ** 12) * (0.33 + 0.67 * Math.abs(v))
    const gather = crown * clamp(l - 0.06) * (0.5 + 0.5 * Math.sin(x * 9 + seed)) ** 2 * crease
    const fold = clamp(l) * (0.55 * Math.cos(31 * v + seed + y * 4) + 0.3 * Math.sin(14 * v - 2 * y))
    const press = tuck ? 0.044 * Math.exp(-x * x * 2 - y * y * 4) : 0
    const edge = seam ? 0.006 * Math.exp(-(y * y) * 1100) : 0
    const pointed = tuck ? 1 + 0.11 * (x * x + y * y - 0.8) : 1
    return V(
      w * x * (1 + 0.016 * fold - edge) * pointed,
      h * y * (1 + 0.042 * gather + 0.017 * Math.cos(x * 5 + seed) - 0.035 * (1 - l)) * pointed +
        0.009 * Math.sin(seed + x * 4) * r,
      d * v * (1 + 0.106 * gather - press - edge) + wrap * x * x,
    )
  }
  const n = small ? 56 : 112
  const geo = grid(small ? 24 : 50, n, (s, t) => {
    const p = surface(s, t)
    const depth = clamp(-p.y / h + 0.3)
    const sides = clamp((Math.abs(p.x / w) - 0.68) / 0.32)
    const ambient = 0.99 - 0.34 * depth - 0.14 * sides - 0.13 * clamp(-p.z / d)
    return [p, p.x, p.z + p.y, ambient]
  })
  const cushion = child(parent, 'Upholstery')
  mesh(cushion, geo, mat)
  if (seam) {
    const pts = Array.from({ length: n }, (_, i) => surface(0.5, i / n))
    piping(cushion, mat, pts, tuck ? 0.003 : 0.0027, 5)
  }
  cushion.position.set(...at)
  return cushion
}

// Two cloth panels meet on a soft perimeter cord. Pulling the corners away
// from the filling gives each loose cushion a pair of characteristic ears.
function loosePillow(parent: Group, mat: Material, side: number, fine: boolean) {
  const pad = child(parent, 'Piped cushion')
  const shape = (x: number, y: number, face: number) => {
    const corner = x * x * y * y
    const tx = 1 - x * x,
      ty = 1 - y * y
    const tension = Math.pow(Math.max(0, tx * ty), 0.43)
    const gather = Math.exp(-ty * 3.4)
    const wrinkle =
      Math.cos(x * 17 + 2.1 * y + side) * 0.55 +
      Math.sin(x * 34 - y * 7 + side) * 0.31 +
      Math.sin(68 * x + 13 * y + 2 * side) * 0.14
    const tuck = 0.022 * Math.exp(-((x - 0.59 * side) ** 2 * 33 + ty * 4))
    const width = 0.267 * x * (0.979 + 0.083 * y * y + 0.026 * corner) + 0.008 * Math.cos(3 * y + side)
    const height = 0.219 * y * (0.926 + 0.146 * x * x + 0.022 * corner) + 0.008 * Math.sin(9 * x + side) * ty
    const cotton = 0.178 * tension * (0.98 + 0.16 * gather * wrinkle)
    return V(
      width,
      height,
      face * cotton + 0.042 * x * x + 0.022 * y * y + 0.021 * wrinkle * gather - 0.009 * corner - tuck,
    )
  }
  const n = fine ? 52 : 27
  for (const face of [1, -1]) {
    mesh(
      pad,
      grid(
        n,
        n,
        (s, t) => {
          const x = face * (s * 2 - 1),
            y = t * 2 - 1
          const relief = 0.94 - 0.24 * Math.max(0, -y) ** 2 - 0.28 * Math.max(0, side * x) ** 3
          return [shape(x, y, face), s, t, relief]
        },
        false,
      ),
      mat,
    )
  }
  const seam = []
  for (let i = 0; i < n * 4; i++) {
    const t = ((i % n) / n) * 2 - 1
    const [x, y] = [
      [t, -1],
      [1, t],
      [-t, 1],
      [-1, -t],
    ][Math.floor(i / n)]
    seam.push(shape(x, y, 1))
  }
  piping(pad, mat, seam, 0.0034, 5)
  pad.position.set(side * 0.224, 0.539, 0.116)
  pad.rotation.set(-0.396, -side * 0.574, -side * 0.285)
}

export function riva(p: Palette, fine = true, styled = false) {
  const g = new Group()
  g.name = 'Riva'
  const soft = p.soft.mat,
    small = !fine
  mesh(
    g,
    turn(
      [
        [0.012, 0.0001, 0.0001],
        [0.012, 1.38, 0.394],
        [0.021, 1.396, 0.411],
        [0.055, 1.406, 0.413],
        [0.069, 1.408, 0.414],
        [0.074, 0.001, 0.001],
      ],
      fine ? 144 : 88,
      0.26,
    ),
    p.wood.mat,
  )
  for (let i = -1; i <= 1; i++) {
    const module = child(g, 'Module')
    for (const z of [-0.33, 0.33]) rod(g, p.ink, [i * 1.185, 0, z], [i * 1.185, 0.016, z], 0.041)
    module.position.set(i * 0.862, 0, Math.abs(i) * 0.033)
    module.rotation.y = -i * 0.058
    upholstery(module, soft, [0.912, 0.384, 0.958], [0, 0.237, 0.023], {
      shape: 5.9,
      puff: 4.75,
      seam: false,
      seed: i + 2,
      small,
    })
    const back = upholstery(module, soft, [0.947, 0.655, 0.346], [0, 0.432, -0.357], {
      shape: 4.8,
      puff: 4.2,
      seam: false,
      seed: 7 * i,
      small,
    })
    back.rotation.x = -0.131
    const pillow = upholstery(module, soft, [0.908, 0.456, 0.289], [0, 0.583, -0.165], {
      seed: 12 * i,
      small,
      tuck: true,
      shape: 4.45,
      puff: 4.6,
      seam: false,
      wrap: 0.034,
    })
    pillow.rotation.set(-0.212, i * 0.04, i * 0.031)
    if (i === 0) continue
    const arm = upholstery(module, soft, [0.386, 0.559, 0.994], [i * 0.515, 0.325, -0.016], {
      shape: 3.3,
      puff: 2.9,
      seed: 4 * i,
      small,
      seam: false,
    })
    arm.rotation.set(-0.054, -i * 0.081, -0.03 * i)
    loosePillow(module, styled ? p.fixed(i < 0 ? 'clay' : 'olive') : soft, i, fine)
  }
  contact(g, 0, 0.02, 3.87, 1.49, 0.42, 0.97)
  contact(g, 0, 0.02, 3.36, 1.14, 0.89, 0.98)
  return g
}

export function piana(p: Palette, fine = true) {
  const g = new Group()
  g.name = 'Piana'
  const sides = fine ? 192 : 96
  const top = turn(
    [
      [0.665, 0.0001, 0.0001],
      [0.665, 0.968, 0.416],
      [0.669, 1.035, 0.443],
      [0.679, 1.109, 0.478],
      [0.694, 1.168, 0.505],
      [0.708, 1.193, 0.517],
      [0.715, 1.2, 0.52],
      [0.728, 1.2, 0.52],
      [0.736, 1.195, 0.518],
      [0.74, 1.18, 0.51],
      [0.74, 0.001, 0.001],
    ],
    sides,
    0.76,
  )
  mesh(g, top, p.soft.mat)
  for (const i of [-1, 1]) {
    const leg = child(g, 'Fluted pier')
    leg.position.x = i * 0.62
    leg.rotation.y = i * 0.286
    const geo = grid(fine ? 45 : 25, fine ? 264 : 144, (s, t) => {
      const a = t * TAU
      const relief = 0.5 + 0.5 * Math.cos(44 * a)
      const band = Math.sqrt(0.018 + relief)
      const knee = 0.72 + 0.13 * Math.cos(s * TAU) + 0.095 * (1 - s)
      const c = 0.93 + 0.072 * band
      const r = 0.008 * band
      const x = (0.178 * knee + r) * signed(Math.cos(a), 0.79),
        z = (0.408 * knee + r) * signed(Math.sin(a), 0.79)
      const y = 0.024 + 0.626 * s
      return [
        V(x + 0.047 * i * (0.5 - s), y, z),
        y,
        t * 2,
        0.91 * c * (0.73 + 0.27 * Math.sin(s * Math.PI)) * (0.58 + 0.42 * band),
      ]
    })
    mesh(leg, geo, p.wood.mat)
    for (const [y, w, d] of [
      [0.011, 0.172, 0.392],
      [0.646, 0.156, 0.35],
    ]) {
      mesh(
        leg,
        turn(
          [
            [y - 0.009, 0.001, 0.001],
            [y - 0.009, w * 0.945, d * 0.945],
            [y - 0.002, w, d],
            [y + 0.019, w, d],
            [y + 0.023, 0.001, 0.001],
          ],
          88,
          0.78,
        ),
        p.wood.mat,
        y > 0.05 ? -i * 0.023 : i * 0.023,
      )
    }
    contact(leg, 0, 0, 0.59, 1.05, 0.82, 0.42)
    contact(leg, 0, 0, 0.88, 1.39, 0.29, 0.38)
  }
  contact(g, 0, 0, 2.74, 1.52, 0.25, 0.32)
  return g
}

export function nodo(p: Palette, fine = true) {
  const g = new Group()
  g.name = 'Nodo'
  const rings = [
    [0.004, 0.0001],
    [0.004, 0.173],
    [0.008, 0.178],
    [0.016, 0.179],
    [0.049, 0.173],
    [0.085, 0.161],
    [0.148, 0.128],
    [0.201, 0.091],
    [0.234, 0.078],
    [0.25, 0.076],
    [0.263, 0.077],
    [0.28, 0.082],
    [0.306, 0.098],
    [0.352, 0.142],
    [0.388, 0.174],
    [0.421, 0.196],
    [0.445, 0.208],
    [0.467, 0.216],
    [0.481, 0.22],
    [0.487, 0.22],
    [0.49, 0.216],
    [0.49, 0.207],
    [0.481, 0.2],
    [0.477, 0.195],
    [0.474, 0.185],
    [0.474, 0.001],
  ]
  const body = turn(
    rings.map(([y, r]): Point => [y, r, r]),
    fine ? 144 : 72,
    1,
    true,
  )
  const uv = body.getAttribute('uv'),
    pos = body.getAttribute('position')
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    if (y > 0.47 && x * x + z * z < 0.041) uv.setXY(i, x, z * 2)
  }
  mesh(g, body, p.wood.mat)
  rod(g, p.ink, [0, 0, 0], [0, 0.005, 0], 0.167)
  rod(g, p.metal, [0, 0.238, 0], [0, 0.242, 0], 0.0782, 0.0779, 80)
  contact(g, 0, 0, 0.599, 0.599, 0.79)
  contact(g, 0, 0, 0.81, 0.81, 0.29)
  return g
}

export function lume(p: Palette, fine = true) {
  const g = new Group()
  g.name = 'Lume'
  const light = new MeshStandardMaterial({
    color: '#ffedd1',
    roughness: 0.96,
    emissive: '#ffbb6e',
    emissiveIntensity: 0.63,
    vertexColors: true,
  })
  const shade = grid(fine ? 172 : 108, fine ? 68 : 40, (s, t) => {
    const a = t * TAU,
      lat = (s - 0.5) * 2.76
    const edge = Math.sin(lat),
      y = 0.241 * edge
    const hoop = 0.5 + 0.5 * Math.cos((y * 50 - t) * TAU)
    const r = 0.279 * Math.cos(lat) * (1 + 0.0037 * Math.cos(a * 7)) + 0.00095 * hoop
    const grain = Math.sin(y * 752 + Math.cos(a * 24)) * 0.017
    return [V(r * Math.cos(a), y, r * Math.sin(a)), t, s, 0.86 - 0.4 * hoop ** 3 - 0.21 * edge ** 2 + grain]
  })
  mesh(g, shade, light, 0, 1.382, 0)
  const ribs = Array.from({ length: fine ? 696 : 330 }, (_, i) => {
    const t = i / (fine ? 695 : 329)
    const a = t * TAU * 23
    const y = (t - 0.5) * 0.46
    const r = 0.279 * Math.sqrt(1 - (y / 0.241) ** 2) + 0.001
    return V(r * Math.cos(a), 1.382 + y, r * Math.sin(a))
  })
  const wicker = new MeshStandardMaterial({
    color: '#845839',
    emissive: '#8c4b27',
    emissiveIntensity: 0.39,
    roughness: 0.85,
  })
  piping(g, wicker, ribs, 0.00145, 4, false)
  for (const dir of [-1, 1]) {
    const y = 1.382 + 0.236 * dir
    rod(g, p.ink, [0, y - 0.003, 0], [0, y + 0.003, 0], 0.057, 0.057, 64)
  }
  rod(g, p.metal, [0, 1.104, 0], [0, 1.155, 0], 0.029, 0.028)
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3 + 0.4
    const x = 0.235 * Math.cos(a),
      z = 0.235 * Math.sin(a)
    rod(g, p.wood.mat, [x, 0.012, z], [x * 0.068, 1.125, z * 0.068], 0.011, 0.0079)
    rod(g, p.metal, [x, 0.001, z], [x, 0.03, z], 0.012)
    contact(g, x, z, 0.076, 0.076, 0.45)
    const x1 = 0.162 * Math.cos(a),
      z1 = 0.162 * Math.sin(a)
    rod(
      g,
      p.wood.mat,
      [x1, 0.376, z1],
      [0.162 * Math.cos(a + TAU / 3), 0.376, 0.162 * Math.sin(a + TAU / 3)],
      0.004,
    )
  }
  rod(g, p.ink, [0.043, 0.734, 0], [0.043, 1.148, 0], 0.001)
  rod(g, p.metal, [0.043, 0.694, 0], [0.043, 0.734, 0], 0.005)
  contact(g, 0, 0, 0.78, 0.72, 0.17)
  return { root: g, light }
}

export function onda(p: Palette, fine = true) {
  const g = new Group()
  g.name = 'Onda'
  const rail = new CatmullRomCurve3([
    V(-0.889, 0.595, 0),
    V(-0.75, 0.504, 0),
    V(-0.492, 0.289, 0),
    V(-0.281, 0.232, 0),
    V(-0.065, 0.268, 0),
    V(0.207, 0.327, 0),
    V(0.451, 0.321, 0),
    V(0.855, 0.215, 0),
  ])
  const strip = (s: number, offset: number, z: number) => {
    const q = rail.getPointAt(s),
      t = rail.getTangentAt(s)
    return V(q.x - t.y * offset, q.y + t.x * offset, z)
  }
  // A single catenary supports a separate channel-quilted leather sling.
  for (const side of [-1, 1]) {
    const geo = grid(fine ? 122 : 70, 20, (u, v) => {
      const a = -v * TAU
      const s = clamp((u - 0.027) / 0.946)
      const k = 0.0001 + 0.9999 * Math.sqrt(clamp(1 - ((s * 0.946 + 0.027 - u) / 0.027) ** 2))
      const y = 0.04 * signed(Math.cos(a), 0.56) * k,
        z = 0.334 * side + 0.023 * signed(Math.sin(a), 0.65) * k
      const pt = strip(s, y, z)
      if (s === 0 || s === 1) pt.addScaledVector(rail.getTangentAt(s), (u - 0.027 - 0.946 * s) * 0.98)
      return [pt, u * 2.05, v * 0.36]
    })
    mesh(g, geo, p.wood.mat)
    for (const end of [1, -1]) {
      const x = end > 0 ? 0.482 : -0.514,
        at = end > 0 ? 0.795 : 0.226,
        fx = x + end * 0.17
      const q = strip(at, -0.022, side * 0.334)
      const controls: Section[] = [
        [fx, 0.003, side * 0.318, 0.001, 0.001, 0],
        [fx, 0.005, side * 0.318, 0.049, 0.021, 0],
        [fx - end * 0.012, 0.036, side * 0.319, 0.047, 0.021, 0],
        [mix(fx, q.x, 0.53), q.y * 0.56, side * 0.321, 0.036, 0.02, 0],
        [q.x, q.y, side * 0.333, 0.047, 0.021, 0],
        [q.x, q.y + 0.01, side * 0.333, 0.001, 0.001, 0],
      ]
      mesh(g, legShape(controls, 32, 20, 0.13), p.wood.mat)
      rod(g, p.metal, [q.x, q.y, side * 0.349], [q.x, q.y, side * 0.36], 0.009)
      contact(g, fx, side * 0.32, 0.28, 0.127, 0.62)
    }
    const path = Array.from({ length: 80 }, (_, i) => strip(0.021 + (i / 79) * 0.958, 0.064, side * 0.335))
    piping(g, p.soft.mat, path, 0.004, 5, false)
  }
  const leather = grid(fine ? 186 : 102, fine ? 48 : 28, (u, v) => {
    const a = -TAU * v
    const r = Math.sqrt(Math.max(0.0001, 1 - clamp(1 - Math.min(u, 1 - u) / 0.021) ** 2))
    const z = signed(Math.sin(a), 0.41) * 0.336 * r
    const crease = (0.5 + 0.5 * Math.cos(u * TAU * 9)) ** 7
    const y = 0.056 + (0.064 - 0.008 * crease) * signed(Math.cos(a), 0.42) * r
    const pt = strip(u, y, z)
    return [pt, u * 2, v, 1 - 0.23 * crease - 0.34 * clamp(-Math.cos(a))]
  })
  mesh(g, leather, p.soft.mat)
  for (let i = 1; i < 7; i++) {
    const q = strip(i / 7, -0.024, 0)
    rod(g, p.wood.mat, [q.x, q.y, -0.333], [q.x, q.y, 0.333], 0.019)
  }
  const bolster = upholstery(g, p.soft.mat, [0.26, 0.17, 0.644], [-0.678, 0.666, 0], {
    shape: 2.2,
    puff: 2.15,
    small: !fine,
  })
  bolster.rotation.z = -0.64
  contact(g, 0, 0, 2.19, 1.06, 0.33, 0.46)
  return g
}
