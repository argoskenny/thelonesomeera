import * as T from 'three'
import { Batch, vec, dir, offset, up, rgb, seedRng, tau, type V, type C } from './batch'

// Four differently weathered façades. Each tile contains four bays by ten
// storeys including balconies, barred windows, AC units and rain stains.
function windows() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1280
  const ctx = c.getContext('2d')!,
    rng = seedRng(5093)
  function box(x: number, y: number, w: number, h: number, fill: string) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
  }
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.translate(i * 512, 0)
    box(0, 0, 512, c.height, ['#d9c7bd', '#dbdbcb', '#d2b0a0', '#d2d7d1'][i])
    for (let y = 0; y < 1280; y += 6) box(0, y, 512, 1, '#75554733')
    for (let x = 0; x < 512; x += 15) box(x, 0, 1, 1280, '#65534930')
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 4; k++) {
        ctx.save()
        ctx.translate(128 * k, 128 * j)
        const balcony = i === 0 || (i === 2 && (k === 0 || k === 1))
        const highrise = i === 3,
          w = highrise ? 107 : 90
        if (balcony) box(0, 0, 128, 112, '#534943a7')
        box(8, 12, w + 3, 76, '#463d36')
        box(10, 15, w, 72, '#b0ab98')
        box(
          12,
          17,
          w - 5,
          68,
          ['#34525f', '#3f5462', '#496067', '#648594', '#63737d', '#30414a'][Math.floor(rng() * 6)],
        )
        if (rng() < 0.52) box(16, 22, (w - 14) * rng(), 59, '#c3b6a499')
        box(11, 16, w - 4, 6, '#21222466')
        for (let l = 1; l < 3; l++) box(10 + (w * l) / 3, 16, 3, 69, '#c0bdb0')
        box(10, 39, w, 2, '#baa99b')
        if (highrise) {
          box(9, 12, w + 2, 13, '#aac5cc55')
          box(9, 93, w + 2, 29, '#46737d')
        } else if (rng() < 0.39) {
          for (let x = 8; x < w + 9; x += 6) box(x, 8, 1.6, 87, '#88867e')
          box(6, 42, w + 7, 3, '#8c877c')
          box(6, 89, w + 7, 3, '#4c4942')
        }
        if (balcony) {
          for (let l = 0; l < 3; l++)
            if (rng() < 0.54)
              box(
                l * 34 + 8,
                40,
                27,
                51,
                ['#7b9688', '#7583a7', '#d5d5cd', '#b56759'][Math.floor(rng() * 4)],
              )
          box(0, 100, 128, 26, '#b7a599')
          box(0, 117, 128, 7, '#d5d0bf')
          box(0, 83, 128, 5, '#363f40')
          for (let x = 0; x < 128; x += 7) box(x, 86, 2, 16, '#4e5558')
        }
        if (rng() < 0.7 && !highrise) {
          const x = 80 + rng() * 10,
            y = 60 + rng() * 23
          box(x + 2, y + 3, 35, 25, '#201d1b88')
          box(x, y, 35, 25, '#d9d7c9')
          ctx.fillStyle = '#6d7774'
          ctx.beginPath()
          ctx.arc(x + 21, y + 12, 10, 0, tau)
          ctx.fill()
          for (let h = 0; h < 21; h += 4) box(x + 1, h + y + 1, 33, 1, '#fdfbf2ab')
        }
        if (rng() < 0.45 && !highrise)
          box(0, 1, 115, 10, ['#4c6966', '#9a6651', '#71534b', '#395a48'][Math.floor(rng() * 4)])
        box(0, 0, 128, 2, '#66554888')
        for (let l = 0; l < 8; l++) box(rng() * 125, 92, 1 + rng() * 4, rng() * 32, '#30272310')
        ctx.restore()
      }
    ctx.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.wrapT = T.RepeatWrapping
  return tex
}

function face(b: Batch, p: V, q: V, r: V, s: V, c: C, id = -1, h = 1) {
  const k = b.wind.length,
    n = vec().crossVectors(q.clone().sub(p), s.clone().sub(p)).normalize()
  const u = id < 0 ? 0 : id * 0.25 + 0.001,
    v = id < 0 ? 1 : (id + 1) * 0.25 - 0.001
  b.vert(p, n, c, u, 0)
  b.vert(q, n, c, v, 0)
  b.vert(r, n, c, v, h)
  b.vert(s, n, c, u, h)
  b.quad(k, k + 1, k + 2, k + 3, true)
}
const concrete = rgb(0xcac3b5)
function block(
  b: Batch,
  p: V,
  w: number,
  d: number,
  h: number,
  a: number,
  c: C,
  id = -1,
  taper = 1,
  top: Batch = b,
) {
  const axis = dir(a, w / 2),
    side = dir(a + Math.PI / 2, d / 2)
  const center = p.clone().addScaledVector(up, h)
  const points = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ].map(([x, z]) => axis.clone().multiplyScalar(x).addScaledVector(side, z))
  const base = points.map((q) => q.clone().add(p))
  const roof = points.map((q) => q.multiplyScalar(taper).add(center))
  for (let i = 0; i < 4; i++)
    face(b, base[i], base[(i + 1) % 4], roof[(i + 1) % 4], roof[i], c, id, h / 31)
  face(top, roof[0], roof[1], roof[2], roof[3], concrete)
}
function landmark(b: Batch) {
  const base = vec(38, 0, -173)
  const dark = rgb(0x315f64),
    glass = rgb(0x508e9b),
    jade = rgb(0x86b7b3),
    trim = rgb(0x93bdb7)
  const a = 0.86
  const tier = (y: number, w: number, h: number, c: C, taper = 1) =>
    block(b, base.clone().addScaledVector(up, y), w, w, h, a, c, -1, taper)
  tier(0, 17, 23, dark, 0.73)
  tier(23, 12.8, 1, trim)
  for (let i = 1; i < 21; i++) tier(i, 17.45 - i * 0.217, 0.07, trim)
  for (let k = 0; k < 4; k++) {
    const theta = a + (k * tau) / 4
    for (const sign of [-1, 1]) {
      b.sweep(
        [
          [offset(offset(base, theta, 8.6), theta + 1.571, sign * 5.4), 0.36],
          [offset(offset(base, theta, 6.3, 23), theta + 1.571, sign * 4), 0.23],
        ],
        6,
        jade,
      )
    }
  }
  for (let j = 0; j < 8; j++) {
    const y = 24 + 6.12 * j
    tier(y, 11, 5.52, glass, 1.21)
    for (let k = 1; k <= 7; k++) {
      tier(y + k * 0.67, 11.18 + k * 0.28, 0.067, jade)
    }
    tier(y + 5.45, 13.63, 0.36, trim)
    tier(y + 5.81, 11.8, 0.31, dark)
    for (let k = 0; k < 4; k++) {
      const theta = a + (k * tau) / 4
      for (let h = -4; h <= 4; h++) {
        const pt = offset(offset(base, theta, 5.535, y), theta + Math.PI * 0.5, h * 1.083)
        const qt = offset(offset(base, theta, 6.731, y + 5.52), theta + Math.PI * 0.5, h * 1.31)
        b.sweep(
          [
            [pt, 0.029],
            [qt, 0.029],
          ],
          3,
          jade,
        )
      }
      const point = offset(base, theta, 5.62, y)
      b.sweep(
        [
          [point, 0.24],
          [offset(point, theta, 1.14, 5.5), 0.24],
        ],
        5,
        trim,
      )
      const edge = offset(base, theta + Math.PI / 4, 7.73, y)
      b.sweep(
        [
          [edge, 0.19],
          [offset(edge, theta + Math.PI / 4, 1.69, 5.5), 0.19],
        ],
        5,
        dark,
      )
      const bracket = offset(base, theta, 6.7, y + 5.25)
      b.sweep(
        [
          [bracket, 0.6],
          [offset(bracket, theta, 0.73, 0.52), 0.32],
        ],
        6,
        jade,
      )
    }
  }
  tier(72.96, 8.28, 0.7, dark)
  tier(73.66, 6.23, 5.4, glass, 1.14)
  tier(79.06, 7.66, 0.68, trim)
  tier(79.74, 4.32, 2.31, glass)
  b.sweep(
    [
      [base.clone().addScaledVector(up, 82), 0.95],
      [base.clone().addScaledVector(up, 85), 0.41],
      [base.clone().addScaledVector(up, 91), 0.12],
    ],
    8,
    trim,
  )
}
export function city(scene: T.Scene) {
  const wall = new Batch(),
    trim = new Batch(),
    tower = new Batch()
  const rng = seedRng(1102)
  for (const [count, radius] of [
    [35, 99],
    [47, 132],
    [42, 164],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.21 * rng()) * tau) / count
      const p = dir(a, radius + rng() * 5.7, -2.3)
      if (p.z < 0 && Math.abs(p.x + p.z * 0.219) < 8 && radius > 120) continue
      const w = 10 + rng() * 7,
        d = 10 + rng() * 6
      const frontage = radius > 110 && rng() < 0.42 ? 3 : Math.floor(rng() * 3)
      const floors = 4 + Math.floor(rng() * (radius < 100 ? 6 : frontage === 3 ? 15 : 11))
      const h =
        p.z < 0 && Math.abs(p.x + p.z * 0.215) < radius * 0.147
          ? Math.min(3.1 * floors, radius * (0.051 + rng() * 0.042))
          : floors * 3.1
      const yaw = Math.round((a + Math.PI / 2) * 6) / 6
      const color = rgb(0xffffff, 0.69 + rng() * 0.31)
      block(wall, p, w, d, h, yaw, color, frontage, 1, trim)
      const roof = p.clone().addScaledVector(up, h)
      block(trim, roof, w + 0.36, d + 0.36, 0.4, yaw, rgb(0xb3ada4))
      block(trim, roof, w * 0.42, d * 0.56, 2.66, yaw, concrete)
      if (frontage !== 3) {
        for (let k = 0; k < 3; k++) {
          const at = offset(offset(roof, yaw, -w * 0.27 + k * 2), yaw + Math.PI / 2, d * 0.35, 0.41)
          trim.sweep(
            [
              [at, 0.62],
              [at.clone().addScaledVector(up, 1.81), 0.62],
              [at.clone().addScaledVector(up, 2), 0.04],
            ],
            7,
            rgb(0xa1aaad),
          )
        }
        if (rng() < 0.5)
          trim.sweep(
            [
              [roof, 0.066],
              [roof.clone().addScaledVector(up, 5 + rng() * 3), 0.036],
            ],
            4,
            concrete,
          )
      } else {
        for (let j = 1; j < floors; j += 4)
          block(trim, p.clone().addScaledVector(up, 3.1 * j), w + 0.42, d + 0.42, 0.22, yaw, concrete)
      }
    }
  }
  // A recessed city floor, dual carriageway and receding foothills fill the
  // interstices between buildings when the player climbs above the trees.
  const road = rgb(0x535658),
    shoulder = rgb(0x8c9088),
    stripe = rgb(0xbcb599)
  face(
    trim,
    vec(-288, -1.5, 288),
    vec(288, -1.5, 288),
    vec(288, -1.5, -288),
    vec(-288, -1.5, -288),
    road,
  )
  for (let i = 0; i < 192; i++) {
    const a = (i * tau) / 192,
      next = ((i + 1) * tau) / 192
    const band = (r1: number, r2: number, y: number, color: C, end = next) => {
      face(trim, dir(a, r1, y), dir(end, r1, y), dir(end, r2, y), dir(a, r2, y), color)
    }
    band(78, 86.81, -0.594, shoulder)
    band(86.8, 91.55, -0.591, road)
    band(87.08, 87.18, -0.57, stripe)
    band(89.17, 89.29, -0.57, stripe, 0.4 * a + 0.6 * next)
    band(91.56, 106, -0.56, shoulder)
    const peak = (t: number, j: number) => {
      const h =
        12.5 +
        6 * Math.sin(t * 4 + j) +
        3 * Math.sin(t * 13) +
        1.6 * Math.sin(t * 22) +
        0.9 * Math.sin(t * 46)
      return dir(t, 214 + 22 * j, h + j * 3.9)
    }
    for (let j = 0; j < 2; j++) {
      const hue = rgb(j === 0 ? 0x3f614f : 0x527783, 1 + Math.sin(a * 12 + j) * 0.14)
      face(trim, dir(a, 188 + 22 * j, -2), dir(next, 188 + 22 * j, -2), peak(next, j), peak(a, j), hue)
    }
  }
  // Low blocks beneath the tower make a continuous urban horizon in flight.
  for (let i = 0; i < 13; i++) {
    const p = vec(1.5 + 8 * i, -2.3, -126 - rng() * 27)
    block(wall, p, 10, 12, 9 + 6 * rng(), 0.1, rgb(0xc9c4b7), i % 3, 1, trim)
  }
  block(wall, vec(38, -2.3, -173), 16, 18, 7, 0.58, rgb(0xc2d6da), 3, 1, trim)
  landmark(tower)
  const glass = windows()
  for (const b of [wall, trim, tower]) {
    const mat = new T.MeshLambertMaterial({
      map: b === wall ? glass : null,
      side: T.DoubleSide,
      vertexColors: true,
    })
    const density = b === tower ? 0.438 : 0.79
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        T.ShaderChunk.fog_fragment.replaceAll('fogDensity', '(fogDensity * ' + density + ')'),
      )
    }
    mat.customProgramCacheKey = () => String(density)
    const mesh = new T.Mesh(b.geom(), mat)
    if (b === tower) {
      mesh.scale.set(0.39, 0.448, 0.39)
      mesh.position.set(38 * 0.61, 0, -173 * 0.61)
    }
    mesh.name = b === tower ? '臺北 · 竹節高塔' : b === trim ? '水塔與屋頂' : '臺北街廓 · 陽臺與鐵窗'
    scene.add(mesh)
  }
}
