import * as T from 'three'
const { abs, exp, sin, cos, PI, sign } = Math
const bell = (x) => exp(-x * x)
const wave = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const mix = T.MathUtils.lerp

// Baking normals as well as positions is important on the lid and the
// vermilion border. A static highlight makes even a moving lip look rigid.
export function blendNormals(mesh) {
  const g = mesh.geometry
  const source = g.attributes.normal
  const surface = new T.BufferGeometry()
  surface.setIndex(g.index)
  g.morphAttributes.normal = g.morphAttributes.position.map((pos) => {
    surface.setAttribute('position', pos)
    surface.computeVertexNormals()
    const dst = surface.attributes.normal.clone()
    const n = new T.Vector3(),
      original = new T.Vector3()
    for (let i = 0; i < dst.count; i++) {
      n.fromBufferAttribute(dst, i)
      original.fromBufferAttribute(source, i)
      if (n.dot(original) < 0.08) dst.setXYZ(i, original.x, original.y, original.z)
    }
    return dst
  })
  mesh.updateMorphTargets()
}

// Each shape is evaluated in head space. Left/right asymmetry, control of
// the eyelid aperture and corrugator motion are kept independent.
export function eyeShapes({ ranges, eyeSection, inner, width }) {
  const shape = (kind) => (x, y, i, z) => {
    const ax = abs(x),
      side = sign(x)
    const range = ranges.find((r) => i >= r.start && i < r.end)
    if (!range) {
      const u = wave(ax, 1.32, 6.4)
      const body = bell((ax - 3.44) / 3.25)
      const up = 0.31 + 0.72 * body
      switch (kind) {
        case 0:
          return [x, y - 0.044 * body]
        case 1:
          return [x - 0.208 * side * (1 - u), y - 0.71 + 0.81 * u, -0.012]
        case 2:
          return [x + 0.047 * side, y + up, 0.257 * body]
        case 3:
          return [x, y + side * 0.68 * body, 0.125 * side]
        case 4:
          return [x, y - 0.22 * body]
        default:
          return [x, y]
      }
    }
    const u = T.MathUtils.clamp((ax - inner) / width, 0, 1)
    const { center, half, arc } = eyeSection(u)
    const white = i < range.lids
    const fold = i >= range.lids && i < range.lash
    const upper = y > center
    const rim = center + (upper ? half : -half)
    const tension = white ? 1 : Math.max(0, 1 - Math.abs(y - rim) / (upper ? 1.14 : 0.95))
    const arcWeight = Math.pow(arc, 0.69)
    const v = white ? T.MathUtils.clamp((y - center) / (2 * half + 1e-4) + 0.5, 0, 1) : +upper
    if (kind === 0) {
      const closed = center - arcWeight * 0.173
      if (white) return [x, closed, -0.17 * arc]
      // Skin rolls over the cornea and meets the lower rim. The outer
      // boundary rolls back into the orbit, not through the brow.
      const distance = y - rim
      const depth = arc * (fold ? 0.155 * tension - 0.029 : 0.281)
      return [x, closed + distance * (fold ? 1 + (upper ? 0.51 : 0.31) : 0.8), depth]
    }
    if (kind < 4) return [x, y]
    const relative = kind === 4 ? mix(0.61, -0.38, v) : kind === 5 ? mix(-0.126, 0.395, v) : 0.281
    const delta = relative * arcWeight * tension
    return [x, y + delta, kind === 4 ? 0.083 * arc * tension : 0]
  }
  return [0, 1, 2, 3, 4, 5, 6].map(shape)
}

export function skinShapes(complexion) {
  const pos = complexion.geometry.attributes.position
  complexion.geometry.morphAttributes.position = [0, 1, 2, 3].map((kind) => {
    const attr = pos.clone()
    for (let i = 0; i < attr.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const front = wave(z, 0.91, 7.4)
      if (!front || y > 22) continue
      const side = sign(x),
        ax = abs(x)
      let dx = 0,
        dy = 0,
        dz = 0
      if (kind === 0) {
        const pull = bell((ax - 4.66) / 2.21) * bell((y - 7.59) / 2.61)
        const cheek = bell((ax - 5.46) / 2.82) * bell((y - 9.73) / 2.47)
        const lid = bell((ax - 4.72) / 2.31) * bell((y - 11.87) / 0.56)
        const corner = bell((ax - 3.81) / 0.66) * bell((y - 6.54) / 0.54)
        dx = side * (0.32 * pull + 0.156 * cheek)
        dy = 0.59 * pull + 0.47 * cheek + 0.086 * lid
        dz = 0.29 * cheek + 0.11 * lid - 0.144 * corner - 0.108 * bell((ax - 3.25) / 0.46) * bell((y - 8.37) / 1.11)
      } else if (kind === 1) {
        const jaw = 1 - wave(y, 2.9, 6.05)
        const corner = bell((ax - 4.09) / 1.13) * bell((y - 5.91) / 1.82)
        dx = -side * (0.117 * corner + 0.101 * jaw)
        dy = -1.03 * jaw - 0.184 * corner
        dz = -0.27 * jaw - 0.18 * corner
      } else if (y > 13.87) {
        const brow = bell((ax - 3.7) / 2.92) * bell((y - 15.67) / 1.16)
        const ridge = bell((ax - 0.65) / 0.53) * bell((y - 16.08) / 1.11)
        const forehead = bell(ax / 5.6) * bell((y - 18.42) / 1.74)
        if (kind === 2) {
          dy = 0.628 * brow + 0.195 * forehead
          dz = 0.14 * brow + 0.059 * cos(y * 5.82 + 0.77 * sin(0.67 * x)) * forehead
        } else {
          dx = -side * 0.19 * brow
          dy = -0.47 * brow
          dz = 0.21 * ridge + 0.047 * brow
        }
      }
      attr.setXYZ(i, x + dx * front, y + dy * front, z + dz * front)
    }
    return attr
  })
  blendNormals(complexion)
}

export function oralSurface({ skin, lip, woman, surface }) {
  const paints = new Map()
  const color = (n) => {
    if (!paints.has(n)) paints.set(n, new T.Color(n))
    return paints.get(n)
  }
  const tint = (a, b, k) =>
    color(a)
      .clone()
      .lerp(color(b), T.MathUtils.clamp(k, 0, 1))
  // Separate the curve of the lip seal from the actual mouth opening.
  // The rested face has a subtle closed smile. Corners can lift with no
  // teeth showing, and the mandible opens without stretching the smile.
  return function contour(u, v, layer, grin = 0, gape = 0, purse = 0, asym = 0) {
    const a = 2 * u - 1,
      ax = abs(a)
    const h = Math.max(0.0001, 1 - a * a) ** 0.704
    const x = a * ((woman ? 2.891 : 3.14) + 0.693 * grin - 0.276 * gape - 1.32 * purse)
    const bow = bell((ax - 0.233) / 0.168)
    const cupid = 0.098 * bow - 0.047 * bell(a / 0.131)
    const corner = wave(ax, 0.68, 1)
    const curve =
      6.129 + (woman ? -0.058 : 0.053) * a + 0.037 * sin(5.39 * a + 0.35) + 0.097 * a * a - 0.143 * corner
    const seal =
      curve +
      0.019 * bow -
      0.014 * bell(a / 0.21) +
      (0.72 * grin - 0.21 * purse) * a * a +
      asym * (0.297 * a + 0.15 * a ** 3)
    const top = seal + h * (0.13 * grin + 0.18 * gape + 0.29 * cupid - 0.14 * purse)
    const opening = h * (0.018 + 1.683 * gape) * (1 + 0.092 * a * a - 0.41 * a ** 6)
    const bottom = top - opening
    const base = 0.076 + h * 0.217 - 0.051 * corner + 0.321 * purse * h
    let y, z, c
    if (layer === 0) {
      y = mix(bottom, top, v)
      z = 0.069 + h * 0.034
      c = tint(0x773b33, 0x2c131a, 0.19 + 0.59 * h + 0.16 * v)
    } else if (layer === 1) {
      // Tooth centres are not equidistant. The incisors are wider, the
      // canines shorter and the last two teeth shaded by the cheeks.
      const tooth = 3.24 * a + 0.94 * a ** 3
      const seam = bell((tooth - Math.round(tooth)) / 0.073)
      const line = 0.056 * seam + 0.036 * sin(tooth * PI * 0.99 + 0.31) + 0.059 * corner
      y = top - opening * (1 - v) * (0.77 - 0.32 * gape - 0.315 * ax ** 2 - line)
      z = 0.026 + h * (0.038 + 0.006 * cos(PI * (2 * tooth - 1)) - 0.008 * seam) + gape * (0.118 + 0.205 * h)
      c = tint(0xfff8ed, 0x5c2521, 0.148 + 0.896 * ax ** 1.82 + 0.173 * seam + 0.29 * v ** 2 + 0.084 * (1 - v) ** 6)
    } else if (layer === 2) {
      y = bottom + opening * v * (0.25 - 0.12 * ax)
      z = 0.085 + h * 0.059
      c = tint(0xb86663, 0x49141f, 0.4 + 0.41 * ax + 0.097 * v + 0.086 * bell(a / 0.19))
    } else {
      const upper = layer === 3
      const fullness = woman ? 1.11 : 1
      const bulge = sin(v * PI) ** 0.82
      const thick = upper ? 0.49 + cupid + 0.069 * bow : 0.58 + 0.112 * bell(a / 0.51)
      const offset = (thick * fullness + 0.124 * purse - 0.041 * grin) * v - 0.013
      y = upper ? top + h * offset : bottom - h * offset
      const crease = 1 - 0.057 * sin(101 * a + 1.85 * v) - 0.031 * sin(161 * a - 2.7 * v)
      z = mix(base, -0.088, v * v) + h * (upper ? 0.188 + 0.065 * bow : 0.301) * bulge * crease
      const saturation = woman ? 0.684 : 0.269
      c = tint(upper ? 0xab6256 : 0xd48576, lip, saturation)
      c.lerp(color(skin), 0.099 + 0.73 * v ** 3)
      c.lerp(color(0x631e1d), 0.16 * (1 - h) + 0.32 * (1 - v) ** 4)
      c.multiplyScalar(1.024 + 0.064 * sin(124 * a + 2.1 * v) * bulge - 0.08 * corner)
      if (!upper) c.lerp(color(0xffc5b7), 0.156 * bell((a + 0.11) / 0.32) * bell((v - 0.37) / 0.156))
    }
    return [x, y - 6.4, surface(x, y) + z, c]
  }
}
