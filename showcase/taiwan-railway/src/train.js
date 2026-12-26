// All dimensions are metres. The car origin is between the bogies at rail level.
// Layout in local coordinates: the observation end faces -Z, the doors open to +X.
import * as THREE from 'three'
import { microFinish, surface } from './surfaces.js'
import { point } from './route.js'

const PI = Math.PI
const body = 0xf4f3ee
const lip = 0xbcc0bc
const gasket = 0x0e1216
const mask = 0x192127
const vermilion = 0xcc261d
const steel = 0x647176
const frame = 0x303638
const shadow = 0x1a2023
const stages = new WeakMap()
const palette = new Map()

function rgb(colour) {
  if (Array.isArray(colour)) return colour
  if (!palette.has(colour)) palette.set(colour, new THREE.Color(colour).toArray())
  return palette.get(colour)
}

function mix(a, b, t) {
  return a + (b - a) * t
}

// Build indexed sections directly. There is one mesh per finish on a car,
// regardless of the number of seats, folds in the shell, vents and fasteners.
class Skin {
  constructor() {
    this.p = []
    this.c = []
    this.uv = []
    this.indices = []
  }

  add(p, c, u = 0, v = 0) {
    const i = this.p.length / 3
    this.p.push(...p)
    this.c.push(...rgb(c))
    this.uv.push(u, v)
    return i
  }

  patch(colour, nx, ny, pos, flip = false, atlasRow = -1) {
    const first = this.p.length / 3
    for (let iy = 0; iy <= ny; iy++) {
      const v = iy / ny
      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx
        const c = typeof colour === 'function' ? colour(u, v) : colour
        this.add(pos(u, v), c, u, atlasRow < 0 ? v : 1 - (atlasRow + 0.99 - v * 0.98) / 8)
        if (ix && iy) {
          const a = first + (nx + 1) * (iy - 1) + ix - 1
          const b = a + 1
          const d = a + nx + 1
          const e = d + 1
          if (flip) this.indices.push(a, e, b, a, d, e)
          else this.indices.push(a, b, e, a, e, d)
        }
      }
    }
  }

  quad(c, a, b, d, e) {
    const i = this.add(a, c)
    this.add(b, c)
    this.add(d, c)
    this.add(e, c)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  box(c, x, y, z, w, h, d) {
    const a = x - w / 2, b = x + w / 2
    const lo = y - h / 2, hi = y + h / 2
    const l = z - d / 2, r = z + d / 2
    this.quad(c, [a, lo, l], [a, hi, l], [b, hi, l], [b, lo, l])
    this.quad(c, [a, lo, r], [b, lo, r], [b, hi, r], [a, hi, r])
    this.quad(c, [a, lo, l], [a, lo, r], [a, hi, r], [a, hi, l])
    this.quad(c, [b, lo, r], [b, lo, l], [b, hi, l], [b, hi, r])
    this.quad(c, [a, hi, r], [b, hi, r], [b, hi, l], [a, hi, l])
    this.quad(c, [a, lo, l], [b, lo, l], [b, lo, r], [a, lo, r])
  }

  tube(c, start, end, radius, n = 7, caps = true) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end)
    const axis = b.clone().sub(a).normalize()
    const e = new THREE.Vector3(Math.abs(axis.x) < 0.9 ? 1 : 0, 0, Math.abs(axis.x) < 0.9 ? 0 : 1)
    e.cross(axis).normalize().multiplyScalar(radius)
    const f = new THREE.Vector3().crossVectors(axis, e)
    const at = (u, v, r = 1) => a.clone().lerp(b, v)
      .addScaledVector(e, r * Math.cos(2 * PI * u))
      .addScaledVector(f, r * Math.sin(2 * PI * u)).toArray()
    this.patch(c, n, 1, at)
    if (caps) {
      for (const end of [0, 1]) {
        const center = this.add(at(0, end, 0), c)
        for (let k = 0; k < n; k++) this.add(at(k / n, end), c)
        for (let k = 0; k < n; k++) {
          const i = center + 1 + k, j = center + 1 + (k + 1) % n
          this.indices.push(center, end ? i : j, end ? j : i)
        }
      }
    }
  }

  // Rounded, recessed side lites and tapered headlight bezels.
  panel(c, width, height, rad, pos, flip = false, quality = 3) {
    const x = width / 2, y = height / 2
    const center = this.add(pos(0, 0), c)
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i <= quality; i++) {
        const a = (j + i / quality) * PI / 2
        this.add(pos((j === 0 || j === 3 ? 1 : -1) * (x - rad) + rad * Math.cos(a),
          (j < 2 ? 1 : -1) * (y - rad) + rad * Math.sin(a)), c)
      }
    }
    const count = (quality + 1) * 4
    for (let i = 0; i < count; i++) {
      const a = center + 1 + i, b = center + 1 + (i + 1) % count
      this.indices.push(center, flip ? b : a, flip ? a : b)
    }
  }

  mount(group, mat) {
    if (!this.indices.length) return
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    geom.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    if (mat.map) geom.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    else if (mat.normalMap) {
      const tex = []
      for (let i = 0; i < this.p.length; i += 3) {
        const x = this.p[i], y = this.p[i + 1], z = this.p[i + 2]
        tex.push(.71 * z + .84 * x, .87 * y - .19 * z + .25 * x)
      }
      geom.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2))
    }
    geom.setIndex(this.indices)
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    const obj = new THREE.Mesh(geom, mat)
    obj.castShadow = !mat.transparent && !mat.isMeshBasicMaterial
    obj.receiveShadow = !mat.isMeshBasicMaterial
    group.add(obj)
  }
}

function signage(opposing) {
  // Real-world inscriptions stay bilingual in both interface languages.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const label = (text, x, y, size, colour, width, weight = 600) => {
    ctx.font = weight + ' ' + size + 'px "PingFang TC","Noto Sans TC",sans-serif'
    ctx.fillStyle = colour
    ctx.fillText(text, x, y, width)
  }
  const terminal = opposing ? '青 崖' : '海 岬'
  const english = opposing ? 'QINGYA' : 'HAIJIA'
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = '#080c0c'
    ctx.fillRect(0, 128 * i, 1024, 128)
    if (!i) {
      label('自 強', 138, 67, 96, '#f35831', 250)
      label(terminal, 450, 67, 102, '#ffd880', 300)
      label(english, 805, 68, 80, '#ffd880', 375)
    } else {
      label(opposing ? '276' : '275', 116, 195, 107, '#fff2d9', 230)
      label('新自強', 377, 195, 87, '#ff5a37', 250)
      label(terminal + '   ' + english, 772, 195, 83, '#ffd880', 470)
    }
    ctx.fillStyle = '#080e1033'
    for (let x = 0; x < 1024; x += 6) ctx.fillRect(x, i * 128, 1, 128)
    for (let y = 0; y < 128; y += 6) ctx.fillRect(0, i * 128 + y, 1024, 1)
  }
  label('臺 灣 鐵 路', 512, 299, 81, '#223644', 978, 800)
  label('T A I W A N    R A I L W A Y S', 512, 364, 35, '#223644', 990)
  label(opposing ? '45ED3046' : '45ED3045', 512, 453, 106, '#f1f2ec', 980)
  label('高 壓 危 險    DANGER   25kV', 512, 575, 87, '#b12516', 1004)
  label('EMU  3000', 512, 706, 110, '#2e4652', 1018)
  label('T A I W A N     R A I L W A Y S', 512, 837, 91, '#e8ebec', 1018)
  label('小 心 月 台 間 隙     MIND THE GAP', 512, 959, 81, '#24333a', 994)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function finishes(opposing) {
  const enamel = (metalness, roughness, opts) => new THREE.MeshStandardMaterial({
    vertexColors: true, metalness, roughness, ...opts,
  })
  const letters = signage(opposing)
  const glow = (c, n) => enamel(0.28, 0.2, {emissive: c, emissiveIntensity: n})
  return {
    body: new THREE.MeshPhysicalMaterial({
      vertexColors: true, metalness: .18, roughness: .34, ...microFinish(.08),
      clearcoat: .73, clearcoatRoughness: .205, ior: 1.49,
    }),
    gear: enamel(.57, .68, surface('metal', .24)),
    glass: new THREE.MeshPhysicalMaterial({
      vertexColors: true, metalness: .09, roughness: .112, ...microFinish(.017),
      clearcoat: .92, clearcoatRoughness: .076, ior: 1.52,
      transparent: true, opacity: .71, depthWrite: true, userData: {glazing: true},
    }),
    decal: enamel(0.1, 0.46, {map: letters, ...microFinish(.04), alphaTest: 0.3}),
    sign: new THREE.MeshBasicMaterial({vertexColors: true, map: letters, alphaTest: 0.25}),
    bulbs: glow(0xfff4d9, 2.6),
    marker: glow(0xf20c05, 1.75),
    cabin: glow(0xffefcc, 0.5),
    halo: new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    }),
  }
}

// Cross-section shared by the extruded shell, side door leaves and end loft.
function halfWidth(y) {
  if (y < 1.16) return 1.455 - 0.34 * (1.16 - y) ** 2
  if (y < 2.63) return 1.455
  if (y < 3.16) return 1.455 - 0.098 * (y - 2.63) ** 2
  return 0.85 + 0.578 * Math.sqrt(Math.max(0, 1 - ((y - 3.16) / 0.58) ** 2))
}

function nose(a, y, protrusion = 0) {
  const rake = Math.max(0, y - 1.28)
  const chin = Math.max(0, 1.28 - y)
  const z = -10 + 0.184 * rake ** 2 + 0.099 * rake + 0.28 * chin ** 2
  const fillet = 0.74 + 0.2 * rake
  return [(halfWidth(y) + protrusion) * Math.sin(a), y, z + fillet * (1 - Math.cos(a)) - protrusion * Math.cos(a)]
}

function profile(a, band) {
  const q = (a * 2 / PI) ** 4
  return [0.48, 0.6, 0.86, 1.15 + 0.53 * q, 1.205 + 0.53 * q, 1.219 + 0.53 * q,
    2.035 + 0.028 * q, 2.112 + 0.028 * q, 3.235 - 0.44 * q, 3.407 - 0.428 * q,
    3.52 - 0.298 * q, 3.602, 3.697, 3.74][band]
}

function leadShell(skins, detail, tail) {
  const {body: shell, gear, glass, sign, decal} = skins
  const fine = detail === 0
  const far = detail === 2
  const n = far ? 7 : fine ? 22 : 12
  const colours = [frame, lip, body, vermilion, 0xfa6a25, mask, gasket, mask, gasket, body, body, body, body]
  const cut = -6.38
  for (let band = 0; band < colours.length; band++) {
    const colour = colours[band]
    const level = (a, v) => mix(profile(a, band), profile(a, band + 1), v)
    const steps = far ? 1 : band === 7 ? 9 : band === 10 ? 5 : 2
    for (const dir of [-1, 1]) {
      // Centre glass, corner pillar and side return are adjacent watertight strips.
      for (const [start, end] of [[0, 1.018], [1.018, PI / 2]]) {
        const lite = band === 7 && start === 0 && !far
        const layer = lite ? glass : shell
        layer.patch(lite ? 0x324850 : colour, start ? Math.ceil(n / 2) : n, steps, (u, v) => {
          const a = dir * mix(start, end, u)
          return nose(a, level(a, v))
        }, dir > 0)
      }
      const a = dir * PI / 2
      shell.patch(colour, 1, steps, (u, v) => {
        const y = level(a, v)
        return [dir * halfWidth(y), y, mix(nose(a, y)[2], cut, u)]
      }, dir > 0)
    }
  }
  shell.patch(body, n * 2, 1, (u, v) => {
    const [x, y, z] = nose((u - 0.5) * PI, 3.74)
    return [x, y, mix(z, cut, v)]
  }, true)
  shell.box(frame, 0, 0.535, -7.848, 2.42, 0.096, 3.04)
  // A close-coupled automatic coupler shroud with the centre service hatch.
  for (const dir of [-1, 1]) {
    shell.patch(0x44494a, 6, 1, (u, v) => nose(dir * 0.347 * u, 0.55 + 0.565 * v, 0.012), dir > 0)
    shell.patch(0xd5d5d0, 6, 2, (u, v) => nose(dir * 0.339 * u, 0.574 + 0.524 * v, 0.022), dir > 0)
    if (!far) {
      gear.tube(steel, [dir * 0.43, 0.946, -10.01], [dir * 0.43, 0.946, -9.94], 0.014)
      shell.patch(0x303439, 4, 1, (u, v) => nose(dir * (0.58 + 0.47 * u), 0.728 + 0.079 * v + 0.108 * u, 0.018), dir > 0)
    }
    // Cab quarter light. Keep the glazing slightly inset in a rubber lip.
    const lite = (x, y, d) => [dir * (halfWidth(y + 2.428) + d), y + 2.428, -7.375 + x - 0.244 * y]
    shell.panel(gasket, 1.178, 0.894, 0.128, (x, y) => lite(x, y, 0.013), dir > 0)
    shell.panel(0x344953, 1.087, 0.805, 0.106, (x, y) => lite(x, y, 0.023), dir > 0)
    if (!far) {
      // Cantrail and wipers are swept along the curved windshield rather than flat decals.
      for (let k = 0; k < 10; k++) {
        const joint = (t, d) => nose(dir * (0.91 - 0.816 * t), 2.135 + 0.112 * t + 0.035 * Math.sin(t * PI) + d, 0.033)
        gear.tube(gasket, joint(k / 10, 0), joint((k + 1) / 10, 0), 0.013, 5, false)
      }
      gear.tube(gasket, nose(dir * 0.18, 2.026, 0.052), nose(dir * 0.579, 2.211, 0.055), 0.016)
      gear.tube(steel, nose(dir * 0.18, 2.026, 0.066), nose(dir * 0.18, 2.026), 0.036)
      gear.patch(gasket, 1, 8, (u, v) => nose(dir * (1.015 + 0.047 * u), mix(2.05, 3.26, v), 0.019), dir > 0)
    }
  }
  // Cab recess, anti-glare console, sun shade and driver's high-backed seat.
  if (!far) {
    gear.box(shadow, 0, 2.49, -6.64, 2.72, 1.74, 0.09)
    gear.box(shadow, 0, 3.27, -7.856, 1.98, 0.22, 1.24)
    gear.box(0x4c5353, 0, 2.041, -8.84, 2.21, 0.235, 1.31)
    gear.box(0x1b2124, 0.54, 2.133, -8.777, 0.868, 0.225, 0.5)
    gear.box(0x344246, 0.424, 2.248, -7.397, 0.662, 1.236, 0.204)
    gear.box(shadow, 0, 2.382, -7.128, 0.116, 1.606, 0.106)
    gear.patch(gasket, 14, 2, (u, v) => nose((u - 0.5) * 0.667, 3.005 + v * 0.212, -0.046), true)
    sign.patch(0xffffff, 12, 2, (u, v) => nose((0.5 - u) * 0.623, 3.043 + v * 0.131, -0.022), false, 0)
    decal.patch(0xffffff, 7, 1, (u, v) => nose((0.5 - u) * 0.28, 1.397 + v * 0.064, 0.017), false, 3)
    decal.patch(0xffffff, 12, 1, (u, v) => nose((0.5 - u) * 0.434, 1.833 + v * 0.064, 0.018), false, 6)
  }
  headlights(skins, tail, fine)
}

function headlights(skins, tail, fine) {
  const {gear, bulbs, marker, halo} = skins
  for (const side of [-1, 1]) {
    const wing = (x, y, depth) => nose(side * (0.741 + x), 1.772 + 0.365 * x + y, depth)
    // Raked black nacelles, satin alloy reflector trim and individual projector lenses.
    for (const [size, h, offset, colour] of [[0.371, 0.162, 0.015, gasket], [0.351, 0.143, 0.022, steel], [0.335, 0.13, 0.034, 0x1a2229]]) {
      gear.patch(colour, 16, 2, (u, v) => {
        const x = u * 2 - 1
        return wing(x * size, (v * 2 - 1) * h * Math.sqrt(Math.max(0, 1 - x ** 6)), offset)
      }, side > 0)
    }
    for (const [x, r] of [[-0.175, 0.081], [0.005, 0.071], [0.184, 0.049]]) {
      const housing = wing(x, 0, 0)
      const lens = wing(x, 0, 0.091)
      const lamp = tail ? (x > 0.15 ? marker : gear) : (x > 0.15 ? gear : bulbs)
      if (fine) {
        gear.tube(0x727e85, housing, wing(x, 0, 0.081), r * 1.25, 14)
        gear.tube(0x242a31, housing, wing(x, 0, 0.088), r * 1.085, 14)
      }
      lamp.tube(lamp === gear ? 0x373537 : 0xc9c9bd, housing, lens, r, fine ? 14 : 9)
    }
    const strips = tail ? marker : bulbs
    strips.patch(0xdddfe3, 15, 1, (u, v) => {
      const x = u * 0.55 - 0.289
      return wing(x, -0.112 + 0.031 * v + 0.115 * x * x, 0.051)
    }, side > 0)
    if (!tail) {
      const [x, y, z] = wing(-0.135, 0, 0.135)
      halo.patch((u, v) => [1.0, 0.863, 0.652].map(k => k * (1 - v) ** 4 * 0.52),
        18, 6, (u, v) => [x + Math.cos(u * PI * 2) * v * 0.59, y + Math.sin(u * PI * 2) * v * 0.44, z])
    }
  }
}

function doorLeaf(skins, side, z, fine) {
  const {body: shell, gear, decal} = skins
  const at = (x, y, depth = 0) => [side * (halfWidth(y) + 0.023 + depth), y, z + x]
  const bands = [[1.096, lip], [1.123, body], [1.68, vermilion], [1.735, 0xfa6a25], [1.749, mask], [2.979, body], [3.058]]
  for (let i = 0; i < bands.length - 1; i++) {
    const [low, c] = bands[i]
    shell.patch(c, 1, 1, (u, v) => at(1.022 * (u - 0.5), mix(low, bands[i + 1][0], v)), side > 0)
  }
  shell.panel(gasket, 0.566, 0.972, 0.104, (x, y) => at(x, y + 2.365, 0.008), side > 0)
  shell.panel(0x364c52, 0.475, 0.894, 0.082, (x, y) => at(x, y + 2.365, 0.018), side > 0)
  for (const k of [-1, 1]) gear.box(gasket, side * 1.47, 2.074, z + k * 0.518, 0.019, 1.938, 0.018)
  if (fine) {
    gear.box(steel, side * 1.478, 1.89, z + 0.403, 0.012, 0.248, 0.056)
    decal.patch(0xffffff, 1, 1, (u, v) => at((0.5 - u) * side * 0.78, 1.217 + v * 0.057, 0.009), false, 7)
    shell.box(0xf8bb1b, side * 1.497, 1.126, z, 0.017, 0.027, 0.997)
  }
}

const lower = [[0.772, 0x70777a], [0.884, lip], [1.014, 0xa0a29e], [1.034, body], [1.096]]
const sides = [[1.096, body], [1.68, vermilion], [1.735, 0xfa6a25], [1.749, mask], [1.864]]
const upper = [[2.848, mask], [2.979, body], [3.058]]
const eaves = [[3.058, body], [3.16, body], [3.3, body], [3.44, body], [3.54, body], [3.628, body],
  [3.689, body], [3.721, body], [3.738, body], [3.74]]

function sideWall(skins, side, start, end, detail, cab, moving, materials) {
  const {body: shell, gear, glass, decal, sign, cabin} = skins
  const fine = detail === 0, far = detail === 2
  const at = (z, y, d = 0) => [side * (halfWidth(y) + d), y, z]
  const ribbon = (c, a, b, bottom, top, d = 0, layer = shell) => {
    layer.patch(c, 1, 1, (u, v) => at(mix(a, b, u), mix(bottom, top, v), d), side > 0)
  }
  const bands = (table, a, b) => {
    for (let i = 0; i < table.length - 1; i++) ribbon(table[i][1], a, b, table[i][0], table[i + 1][0])
  }
  const doors = cab ? [8.283] : [-8.283, 8.283]
  const left = cab ? start : doors[0] + 0.545
  const right = doors.at(-1) - 0.545
  bands(lower, start, end)
  bands(eaves, start, end)
  for (const [a, b] of [[start, left - 1.09], [left, right], [right + 1.09, end]]) {
    if (b <= a) continue
    bands(sides, a, b)
    bands(upper, a, b)
    if (a !== left) ribbon(mask, a, b, 1.864, 2.848)
  }
  const first = left + 0.83
  const pitch = (right - left - 1.66) / 8
  ribbon(mask, left, first, 1.864, 2.848)
  ribbon(mask, right - 0.83, right, 1.864, 2.848)
  for (let i = 0; i < 8; i++) {
    const z = first + pitch * (i + 0.5)
    const a = z - pitch / 2, b = a + pitch
    const edge = 0.107
    ribbon(mask, a, a + edge, 1.864, 2.848)
    ribbon(mask, b - edge, b, 1.864, 2.848)
    ribbon(far ? 0x2e444d : 0x233a43, a + edge - 0.012, b - edge + 0.012, 1.85, 2.856, -0.009, far ? shell : glass)
    if (!far) {
      ribbon(gasket, a + edge - 0.023, a + edge + 0.014, 1.86, 2.86, 0.004, gear)
      ribbon(gasket, b - edge - 0.014, b - edge + 0.023, 1.86, 2.86, 0.004, gear)
      for (const xDir of [-1, 1]) {
        for (const yDir of [-1, 1]) {
          const y = 2.356 + yDir * 0.492
          const x = z + xDir * (pitch / 2 - edge)
          shell.patch(mask, fine ? 4 : 2, 1, (u, v) =>
            at(x - xDir * 0.105 * (1 - Math.cos(u * PI / 2)) * v,
              y - yDir * 0.105 * (1 - Math.sin(u * PI / 2)) * v, 0.002), xDir * yDir * side > 0)
        }
      }
    }
  }
  for (const z of doors) {
    gear.box(0x323539, side * 1.418, 1.075, z, 0.134, 0.061, 1.144)
    for (const k of [-1, 1]) gear.box(gasket, side * 1.386, 2.066, z + k * 0.531, 0.146, 1.956, 0.036)
    gear.box(gasket, side * 1.41, 3.046, z, 0.046, 0.033, 1.082)
    if (moving && !far) {
      const leaf = layers(materials)
      doorLeaf(leaf, side, z, fine)
      const part = assemble(leaf, materials)
      part.userData.leaf = -Math.sign(z)
      moving.add(part)
    } else doorLeaf(skins, side, z, fine)
    if (!far) {
      // Vestibule step, threshold, through door and grab poles.
      gear.box(0xebe2c5, 0, 2.012, z, 0.071, 1.865, 1.568)
      gear.box(0x596367, side * 0.044, 2.302, z, 0.022, 0.889, 0.809)
      gear.box(0xdec12a, side * 1.395, 1.129, z, 0.157, 0.023, 1.033)
      for (const k of [-1, 1]) gear.tube(lip, [side * 1.21, 1.23, z + k * 0.47], [side * 1.21, 2.75, z + k * 0.47], 0.018)
      cabin.box(0xffb64a, side * 1.435, 3.13, z, 0.01, 0.039, 0.139)
      const next = z - Math.sign(z) * 1.063
      ribbon(gasket, next - 0.445, next + 0.445, 3.053, 3.239, 0.017, gear)
      sign.patch(0xffffff, 1, 1, (u, v) => at(next + (0.5 - u) * side * 0.839, 3.084 + v * 0.13, 0.024), false, 1)
    }
  }
  if (far) return
  // Cill seam, cable soffit and weather strip, plus a subtly inset service hatch.
  ribbon(0x717b7b, start, end, 1.01, 1.032, 0.004)
  ribbon(lip, start, end, 3.284, 3.31, 0.005)
  ribbon(0x384143, start, end, 0.797, 0.812, 0.006)
  ribbon(gasket, left, right, 1.837, 1.871, 0.012, gear)
  ribbon(gasket, left, right, 2.835, 2.861, 0.012, gear)
  decal.patch(0xffffff, 1, 1, (u, v) => at(0.365 + (0.5 - u) * side * 1.556, 1.276 + v * 0.27, 0.008), false, 2)
  decal.patch(0xffffff, 1, 1, (u, v) => at(right - 1.16 + (0.5 - u) * side * 0.645, 1.283 + v * 0.104, 0.006), false, 5)
  if (cab) {
    for (const z of [-6.455, -5.475]) {
      gear.patch(0x5a6064, 1, 4, (u, v) => at(z + 0.015 * u, 1.102 + 2.024 * v, 0.011), side > 0)
    }
    for (const y of [1.103, 3.126]) ribbon(0x5a6064, -6.455, -5.458, y, y + 0.014, 0.012)
    gear.box(gasket, side * 1.469, 1.568, -5.579, 0.019, 0.166, 0.064)
    gear.box(steel, side * 1.498, 1.553, -5.579, 0.037, 0.032, 0.081)
    gear.box(0x404349, side * 1.436, 1.083, -5.989, 0.131, 0.036, 1.018)
    gear.box(0x404349, side * 1.331, 0.855, -5.954, 0.131, 0.048, 0.711)
    gear.box(steel, side * 1.483, 1.822, -5.361, 0.028, 0.752, 0.028)
    gear.box(gasket, side * 1.457, 2.34, -5.932, 0.024, 1.026, 0.939)
    shell.panel(0x334952, 0.61, 0.788, 0.098, (x, y) => at(-5.958 + x, 2.356 + y, 0.027), side > 0)
  }
  if (fine) {
    for (let z = start + 0.28; z < end - 0.3; z += 2.152) {
      ribbon(0x72797b, z, z + 0.012, 0.794, 1.01, 0.005)
      for (let k = 0; k < 2; k++) gear.box(frame, side * 1.445, 0.939, z + 0.078 + k * 0.144, 0.015, 0.033, 0.081)
    }
  }
}

function saloon(skins, cab, detail) {
  const {gear, cabin} = skins
  const start = cab ? -6.36 : -9.727
  const center = (start + 9.727) / 2, length = 9.727 - start
  gear.box(0x6f6d66, 0, 1.044, center, 2.85, 0.13, length)
  gear.box(0x8a8983, 0, 2.997, center, 2.838, 0.074, length)
  for (const side of [-1, 1]) {
    gear.box(0xb8afa0, side * 1.374, 1.45, cab ? 0.655 : 0, 0.057, 0.817, cab ? 14.01 : 15.41)
    cabin.box(0xe2d6b8, side * 0.734, 2.941, center, 0.063, 0.053, length - 0.326)
    gear.box(0xa6a69e, side * 1.17, 2.798, center, 0.418, 0.057, length)
    const startSeat = cab ? -4.75 : -6.718
    for (let z = startSeat; z < 7.102; z += 1.033) {
      const split = detail === 0
      const width = split ? 0.431 : 0.93
      for (let index = 0; index < (split ? 2 : 1); index++) {
        const x = side * (split ? 0.615 + index * 0.505 : 0.883)
        gear.box(0x27444e, x, 1.839, z, width, 0.821, 0.137)
        gear.box(0xd9d5bc, x, 2.194, z + 0.018, width * 0.812, 0.145, 0.165)
        if (split) gear.box(0x234048, x, 1.571, z - 0.235, 0.442, 0.119, 0.431)
      }
    }
  }
}

function underframe(gear, cab, detail) {
  const fine = detail === 0
  gear.box(shadow, 0, 0.839, cab ? 0.319 : 0, 2.637, 0.288, cab ? 18.673 : 19.311)
  for (const end of [-1, 1]) {
    const z = end * 6.971
    gear.box(shadow, 0, 0.545, z, 1.802, 0.369, 3.542)
    for (const side of [-1, 1]) {
      gear.box(frame, side * 0.899, 0.509, z, 0.214, 0.312, 2.667)
      if (detail !== 2) {
        gear.box(steel, side * 1.019, 0.529, z, 0.043, 0.135, 2.304)
        gear.tube(steel, [side * 1.024, 0.356, z - 0.446], [side * 1.024, 0.74, z + 0.409], 0.055)
        gear.tube(frame, [side * 1.028, 0.356, z - 0.446], [side * 1.028, 0.577, z], 0.084)
      }
    }
    for (const ax of [-1, 1]) {
      const axle = z + ax * 1.072
      if (fine) gear.tube(frame, [-0.993, 0.415, axle], [0.993, 0.415, axle], 0.103)
      for (const side of [-1, 1]) {
        const disc = (x, depth, r, c) => gear.tube(c,
          [side * x, 0.415, axle], [side * (x + depth), 0.415, axle], r, fine ? 20 : 10)
        disc(0.47, 0.139, 0.415, frame)
        if (detail === 2) continue
        disc(0.997, 0.142, 0.143, frame)
        if (!fine) continue
        disc(0.454, 0.018, 0.441, steel)
        disc(0.603, 0.02, 0.328, shadow)
        disc(0.662, 0.048, 0.254, steel)
        disc(1.133, 0.033, 0.104, steel)
        for (let i = 0; i < 5; i++) {
          const y = 0.479 + 0.058 * i
          gear.tube(0x69665c, [side * 1.102, y, axle - ax * 0.211], [side * 1.102, y + 0.032, axle - ax * 0.211], 0.083, 8)
        }
        gear.box(steel, side * 1.053, 0.677, axle, 0.203, 0.072, 0.822)
      }
    }
    if (cab && end === -1) continue
    // Recessed end wall, compressed bellows, inter-car drawbar and trainline.
    gear.box(0x8d9290, 0, 2.117, 9.683 * end, 2.733, 2.675, 0.122)
    gear.box(shadow, 0, 2.164, 9.869 * end, 1.873, 2.654, 0.326)
    gear.box(frame, 0, 0.633, 9.807 * end, 0.508, 0.259, 0.486)
    gear.box(steel, 0, 3.48, 9.673 * end, 2.118, 0.391, 0.081)
    if (detail !== 2) {
      for (let i = 0; i < 4; i++) gear.box(0x43484b, 0, 2.164, end * (9.779 + 0.058 * i), 1.992, 2.707, 0.029)
      for (const side of [-1, 1]) {
        gear.tube(gasket, [side * 0.613, 0.811, 9.671 * end], [side * 0.613, 0.438, 10.006 * end], 0.053)
        gear.tube(steel, [side * 1.181, 1.23, 9.748 * end], [side * 1.181, 2.858, 9.748 * end], 0.024)
      }
    }
  }
  for (const [i, z] of [-4.198, -2.112, 0, 2.095, 4.2].entries()) {
    if (i !== 3) gear.box(i % 2 ? frame : 0x404342, 0, 0.544, z, 2.277 - i * 0.045, 0.484, 2.019)
    else {
      for (const sign of [-1, 1]) gear.tube(frame, [sign * 0.59, 0.52, z - 0.79], [sign * 0.59, 0.52, z + 0.79], 0.235, 12)
    }
    if (!fine) continue
    for (const side of [-1, 1]) {
      gear.box(steel, side * 1.137, 0.583, z - 0.879, 0.047, 0.43, 0.079)
      if (i % 2) continue
      for (let n = 0; n < 6; n++) gear.box(shadow, side * (1.143 - i * 0.022), 0.394 + n * 0.055, z - 0.114, 0.025, 0.027, 1.295)
    }
  }
}

function roof(skins, cab, pantograph, detail) {
  const {gear, body: shell, decal} = skins
  const start = cab ? -6.38 : -9.731
  const fine = detail === 0
  shell.patch(0xe5e4d9, 1, 1, (u, v) => [1.7 * (u - 0.5), 3.74, mix(start, 9.731, v)], true)
  for (const side of [-1, 1]) {
    gear.box(0xb9b7af, side * 0.775, 3.763, (start + 9.672) / 2, 0.054, 0.057, 9.672 - start)
    for (const z of [-3.419, 3.419]) {
      // Flush rooftop air handling plant, radiators and vertical louvres.
      gear.box(0xb9b9b1, side * 0.443, 3.831, z, 0.884, 0.179, 4.291)
      if (detail === 2) continue
      gear.box(0x424b4c, side * 0.411, 3.924, z, 0.667, 0.032, 2.556)
      gear.box(0xd4d2c7, side * 0.878, 3.926, z, 0.04, 0.047, 4.206)
      if (!fine) continue
      for (let i = -10; i <= 10; i++) gear.box(0x899190, side * 0.411, 3.951, z + i * 0.121, 0.689, 0.016, 0.037)
      for (let i = -4; i <= 4; i++) gear.box(steel, side * 0.89, 3.854, z + i * 0.082, 0.023, 0.094, 0.037)
    }
    if (detail !== 2) {
      gear.tube(steel, [side * 0.946, 3.76, start], [side * 0.946, 3.76, 9.606], 0.024, 6)
      for (let z = start; z < 9.6; z += 1.16) gear.box(0x9d9e98, side * 0.916, 3.724, z, 0.171, 0.079, 0.054)
    }
  }
  if (cab) {
    gear.box(lip, 0, 3.803, -6.673, 0.276, 0.133, 0.58)
    gear.tube(steel, [0, 3.84, -6.719], [0, 4.133, -6.64], 0.021)
    gear.box(steel, 0, 3.796, -5.92, 0.706, 0.11, 0.105)
  }
  if (!pantograph) return
  // Single-arm collector. The carbon strip contacts the 5.2 m wire.
  const p = (x, y, z) => [x, y, pantograph * (7.57 + z)]
  const line = (c, a, b, r) => gear.tube(c, p(...a), p(...b), r, fine ? 9 : 5)
  for (const side of [-1, 1]) {
    for (const k of [-1, 1]) {
      line(0x674b38, [side * 0.514, 3.752, k * 0.66], [side * 0.514, 4.097, k * 0.66], 0.063)
      if (fine) for (let i = 0; i < 5; i++) {
        line(0x735745, [side * 0.514, 3.793 + i * 0.055, k * 0.66], [side * 0.514, 3.817 + i * 0.055, k * 0.66], 0.122)
      }
    }
    gear.box(frame, ...p(side * 0.508, 4.1, 0), 0.103, 0.115, 1.569)
    line(frame, [0.095 * side, 4.129, 0.723], [0.12 * side, 4.594, -0.981], 0.067)
    line(steel, [0.487 * side, 4.138, -0.387], [0.089 * side, 4.528, -0.826], 0.027)
    line(frame, [0.106 * side, 4.595, -0.974], [0.345 * side, 5.059, 0.276], 0.043)
    line(steel, [0.128 * side, 4.551, -0.971], [0.342 * side, 4.97, 0.279], 0.021)
    for (const k of [-1, 1]) {
      const z = 0.287 + k * 0.16
      line(frame, [side * 0.344, 5.026, 0.268], [side * 0.651, 5.163, z], 0.026)
      line(frame, [side * 0.697, 5.163, z], [side * 0.946, 5.036, z], 0.023)
    }
    gear.box(frame, ...p(0, 5.169, 0.287 + side * 0.16), 1.439, 0.052, 0.094)
    gear.box(steel, ...p(0, 4.109, side * 0.624), 1.158, 0.091, 0.092)
    if (fine) decal.patch(0xffffff, 1, 1, (u, v) => p((u - 0.5) * 0.779, 3.751, side * 1.047 - 0.143 * v * pantograph), false, 4)
  }
  line(steel, [-0.2, 4.589, -0.971], [0.2, 4.589, -0.971], 0.107)
  line(0x79433b, [0.514, 4.123, -0.659], [0.911, 3.794, -1.712], 0.041)
}

function layers(materials) {
  return Object.fromEntries(Object.keys(materials).map(key => [key, new Skin()]))
}

function assemble(skins, materials, group = new THREE.Group()) {
  for (const [key, skin] of Object.entries(skins)) skin.mount(group, materials[key])
  return group
}

function carriage(materials, cab, tail, collector) {
  const lod = new THREE.LOD()
  for (const [detail, distance] of [0, 44, 150].entries()) {
    const group = new THREE.Group()
    const skins = layers(materials)
    if (cab) leadShell(skins, detail, tail)
    for (const side of [-1, 1]) {
      const opening = side === (tail ? -1 : 1)
      sideWall(skins, side, cab ? -6.38 : -9.731, 9.731, detail, cab, opening ? group : null, materials)
    }
    if (detail !== 2) saloon(skins, cab, detail)
    underframe(skins.gear, cab, detail)
    roof(skins, cab, collector, detail)
    assemble(skins, materials, group)
    lod.addLevel(group, distance, 0.075)
  }
  return lod
}

function library(scene) {
  if (stages.has(scene)) return stages.get(scene)
  const materials = finishes(false)
  const trailer = carriage(materials, false, false, 0)
  const motor = carriage(materials, false, false, 1)
  const models = [
    carriage(materials, true, false, 0), motor, trailer, trailer,
    carriage(materials, false, false, -1), carriage(materials, true, true, 0),
  ]
  const bank = {models, materials}
  stages.set(scene, bank)
  return bank
}

export function createTrain(scene, {opposing = false} = {}) {
  const group = new THREE.Group()
  group.name = opposing ? 'Qingya • 3046' : 'Haijia • 3045'
  const {models, materials} = library(scene)
  const finishesByDirection = opposing ? finishes(true) : materials
  const dir = opposing ? -1 : 1
  const offset = opposing ? -4.2 : 0
  const leaves = []
  const cars = models.map((model, index) => {
    const car = model.clone()
    car.userData.motionGroup = true
    car.name = group.name + ' / ' + (index + 1)
    car.traverse(node => {
      if (node.userData.leaf) leaves.push({node, side: index === 5 ? -1 : 1})
      if (opposing && node.isMesh) {
        const key = Object.keys(materials).find(k => node.material === materials[k])
        node.material = finishesByDirection[key]
      }
    })
    group.add(car)
    return car
  })
  scene.add(group)
  let prevS, prevT, prevDoor
  const forward = new THREE.Vector3()
  function update(s, door = 0, headlights = true, time = 0, cabMode = false) {
    group.visible = opposing || !cabMode
    if (!group.visible) return
    const m = finishesByDirection
    m.bulbs.emissiveIntensity = headlights ? 4.1 : 0
    m.bulbs.color.set(headlights ? 0xffffff : 0x424b54)
    m.halo.visible = headlights
    if (door !== prevDoor) {
      const protrusion = 0.064 * Math.min(1, door * 8)
      const slide = Math.max(0, door - 0.105) / 0.895
      for (const {node, side} of leaves) {
        node.position.set(side * protrusion, 0, node.userData.leaf * slide * 1.058)
      }
      prevDoor = door
    }
    // The chord of the two bogie pivots locates the rigid car body. Each car
    // rides its own chord, which keeps the wheelsets on both rails in a bend.
    const speed = time > prevT ? Math.min(1, Math.abs(s - prevS) / ((time - prevT) * 29)) : 0
    prevS = s
    prevT = time
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i], center = s - dir * (10 + i * 20)
      const travel = i === 5 ? -dir : dir
      const a = point(center + travel * 6.971, offset)
      const b = point(center - travel * 6.971, offset)
      car.position.lerpVectors(a, b, 0.5)
      forward.subVectors(a, b)
      const bank = 0.0031 * Math.sin(center * 0.331 + time * 0.47) + 0.0017 * Math.sin(center * 0.728)
      car.rotation.set(Math.atan2(forward.y, Math.hypot(forward.x, forward.z)),
        Math.atan2(-forward.x, -forward.z), speed * bank, 'YXZ')
      car.position.y += speed * 0.0037 * Math.sin(center * 1.911)
    }
  }
  return {group, update}
}
