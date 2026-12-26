import * as T from 'three'
import { instruments } from './displays'
import { Tooling, type Trim } from './trim'

type Instruments = ReturnType<typeof instruments>
type Point = [number, number]
type Position = [number, number, number]
const mirror = (path: Point[], s: number): Point[] => path.map(([x, y]) => [x * s, y])

// Oval grip sections sweep around a flattened rim. Both the palm swell
// and the thumb rests change depth along the spline.
function rim(part: Tooling, m: Trim) {
  const side: Position[] = [
    [0, 105, 0],
    [56, 104, 0],
    [93, 96, 0],
    [126, 76, 0],
    [146, 53, 1],
    [155, 28, 4],
    [158, -4, 3],
    [152, -40, 1],
    [133, -75, 0],
    [108, -99, 0],
    [77, -109, 0],
  ]
  const path = new T.CatmullRomCurve3(
    [
      ...side,
      [0, -110, 0],
      ...side
        .slice(1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
    true,
  )
  const length = path.getLength()
  const normal = new T.Vector3(),
    tangent = new T.Vector3(),
    p = new T.Vector3()
  function point(t: number, a: number, extra = 0): Position {
    path.getPointAt(t, p)
    path.getTangentAt(t, tangent)
    normal.set(-tangent.y, tangent.x, 0).normalize()
    const swell = Math.exp(-((Math.abs(p.x) - 156) ** 2 + (p.y - 30) ** 2) / 730)
    const rx = 14.7 + 2.4 * Math.abs(normal.x) + 6 * swell
    const rz = 16.3 + 2 * Math.abs(normal.x) + 2 * swell
    p.addScaledVector(normal, Math.cos(a) * (rx + extra))
    p.z += (rz + extra) * Math.sin(a)
    return [p.x, p.y, p.z]
  }
  function sweep(from: number, to: number, material: T.Material, extra = 0) {
    const n = Math.ceil((to - from) * 248),
      sides = 36
    const v: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = T.MathUtils.lerp(from, to, i / n)
      for (let j = 0; j <= sides; j++) {
        v.push(...point(t, (2 * Math.PI * j) / sides, extra))
        uv.push((t * length) / 30, (4 * j) / sides)
        const q = i * (sides + 1) + j
        if (i < n && j < sides) idx.push(q, q + 1, q + sides + 1, q + sides + 1, q + 1, q + sides + 2)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    part.add(material, g)
  }
  sweep(0, 1, m.carbon)
  for (const s of [0, 0.5]) {
    sweep(s + 0.132, s + 0.363, m.suede, 0.6)
    for (const edge of [0.132, 0.363]) sweep(s + edge - 0.002, s + edge + 0.002, m.dark, 0.91)
    for (let i = 0; i < 49; i++) {
      const t = s + 0.135 + i * 0.00455
      for (const a of [2.04, 2.21])
        part.pipe(
          m.stitch,
          [point(t, a, 0.86), point(t + 0.0017, a, 0.87), point(t + 0.0033, a, 0.86)],
          0.45,
          3,
          5,
        )
    }
  }
  sweep(0, 0.009, m.copper, 0.37)
  sweep(0.991, 1, m.copper, 0.37)
}

export function steering(m: Trim, screens: Instruments) {
  const p = new Tooling()
  rim(p, m)
  const hub: Point[] = [
    [-58, 30],
    [-40, 44],
    [40, 44],
    [58, 30],
    [52, -16],
    [20, -51],
    [-20, -51],
    [-52, -16],
  ]
  const scale = (k: number): Point[] => hub.map(([x, y]) => [x * k, y * k])
  p.inset(m.matte, scale(1.04), -48, 45, 3, 16)
  p.inset(m.bright, hub, 4, 3, 1.4, 14)
  p.inset(m.recess, scale(0.97), 7, 2, 1, 14)
  p.inset(m.leather, scale(0.89), 9, 7, 3.6, 13)
  p.label('A I R B A G', 0, -29, 19.75, 27, 4)
  for (const s of [-1, 1]) {
    p.inset(
      m.bright,
      mirror(
        [
          [22, 14],
          [0.85, -3],
          [0.85, -10],
          [6, -5],
        ],
        s,
      ),
      19.6,
      1,
      0.41,
      0.5,
    )
    p.inset(
      m.carbon,
      mirror(
        [
          [12, -38],
          [60, -2],
          [123, -32],
          [63, -62],
          [34, -108],
          [13, -108],
          [38, -60],
        ],
        s,
      ),
      -11,
      13,
      2.4,
      5,
    )
    p.inset(
      m.alloy,
      mirror(
        [
          [18, -44],
          [51, -19],
          [130, -21],
          [66, -49],
          [35, -61],
          [25, -80],
          [29, -58],
        ],
        s,
      ),
      2,
      2.2,
      0.8,
      4,
    )
    p.disc(m.dark, s * 61, -38, 4.33, 3.95, 1.2)
    p.disc(m.bright, s * 61, -38, 5.1, 3, 0.5)
    p.add(m.matte, new T.CylinderGeometry(1.86, 1.86, 1, 6).rotateX(Math.PI / 2).translate(s * 61, -38, 5.55))
    p.inset(
      m.matte,
      mirror(
        [
          [34, 18],
          [146, 36],
          [152, 1],
          [75, -32],
          [38, -14],
        ],
        s,
      ),
      -9,
      16,
      3,
      9,
    )
    p.inset(
      m.dark,
      mirror(
        [
          [47, 20],
          [127, 31],
          [136, 8],
          [98, -8],
          [51, -14],
        ],
        s,
      ),
      8,
      4,
      1.4,
      8,
    )
    p.inset(
      m.glass,
      mirror(
        [
          [48, 19],
          [126, 29],
          [132, 10],
          [96, -5],
          [50, -12],
        ],
        s,
      ),
      13,
      2,
      0.9,
      8,
    )
    p.dial(m, s * 88, -25, 4, 17, 15, s === 1 ? screens.mode : m.matte, s === 1 ? m.copper : m.bright)
    if (s === -1) {
      p.label('START', -88, -22, 20.5, 22, 5)
      p.label('STOP', -88, -29, 20.5, 20, 4.6)
    }
    p.disc(m.dark, 113 * s, 13, 16, 10, 5)
    p.disc(m.bright, 113 * s, 13, 18.8, 9, 0.8, 8)
    p.disc(m.matte, 113 * s, 13, 19.5, 7.8, 1)
    p.label(s === 1 ? 'OK' : 'M', 113 * s, 13, 20.1, 11, 6)
    p.label(s === 1 ? '›' : '‹', 96 * s, 10, 16.2, 8, 12, 0.15 * s)
    p.label(s === 1 ? '◀' : '▶', 65 * s, 6, 16.2, 9, 7, 0.15 * s)
    p.disc(m.dark, 80 * s, 8, 16, 7, 3)
    for (let i = -3; i <= 3; i++) p.box(m.bright, 0.85, 7, 2, 80 * s + i * 1.36, 8, 17.5, 0.25, 0.1)
    // Recovery paddles sit behind the rim on their own alloy stalks.
    p.inset(
      m.dark,
      mirror(
        [
          [28, 8],
          [90, 57],
          [116, 72],
          [133, 56],
          [116, 12],
          [113, -52],
          [96, -59],
          [75, 4],
          [41, -15],
        ],
        s,
      ),
      -46,
      8,
      2,
      6,
    )
    p.inset(
      m.alloy,
      mirror(
        [
          [87, 43],
          [115, 70],
          [131, 55],
          [113, 12],
          [111, -49],
          [98, -56],
          [93, 5],
        ],
        s,
      ),
      -38,
      1,
      1,
      5,
    )
    p.inset(
      m.carbon,
      mirror(
        [
          [91, 43],
          [114, 66],
          [126, 54],
          [109, 14],
          [99, 16],
        ],
        s,
      ),
      -36,
      1,
      0.6,
      4,
    )
    p.label(s === 1 ? '+' : '−', s * 109, 47, -34.1, 16, 18)
  }
  p.inset(
    m.matte,
    [
      [-45, -105],
      [-52, -91],
      [52, -91],
      [45, -105],
    ],
    5,
    10,
    1,
    4,
  )
  p.label('A E R A', 0, -99, 16.3, 45, 8.5)
  const group = p.finish()
  group.position.set(0, 608, -885)
  group.rotation.x = -0.395
  return group
}

export function binnacle(m: Trim, screens: Instruments) {
  const p = new Tooling()
  const profile: Point[] = [
    [-219, 51],
    [-214, 61],
    [214, 61],
    [219, 51],
    [200, -61],
    [-200, -61],
  ]
  const scale = (k: number): Point[] => profile.map(([x, y]) => [k * x, y * k])
  p.inset(m.matte, scale(1.08), -111, 98, 6, 19)
  p.inset(m.carbon, scale(1.04), -12, 8, 4, 14)
  p.inset(m.bright, profile, -3, 3, 1.1, 12)
  p.inset(m.glass, scale(0.985), 1, 1.5, 1.25, 11)
  p.add(screens.dash, new T.PlaneGeometry(390, 97.5).translate(0, 0, 3.9))
  const g = p.finish()
  g.position.set(0, 795, -1085)
  g.rotation.x = -0.197
  return g
}

export function consoleSpine(m: Trim, screens: Instruments) {
  const p = new Tooling()
  const hull: Point[] = [
    [-98, 174],
    [98, 174],
    [92, 4],
    [79, -157],
    [52, -216],
    [-52, -216],
    [-79, -157],
    [-92, 4],
  ]
  const scale = (k: number): Point[] => hull.map(([x, y]) => [x * k, y * k])
  p.inset(m.matte, scale(1.06), -87, 69, 8, 24)
  p.inset(m.bright, scale(1.017), -16, 5, 3, 20)
  p.inset(m.recess, hull, -10, 4, 3, 20)
  p.inset(m.carbon, scale(0.99), -6, 6, 3, 19)
  const glass: Point[] = [
    [-84, 163],
    [84, 163],
    [80, -39],
    [-80, -39],
  ]
  p.inset(m.dark, glass, 3, 2, 1, 11)
  p.inset(
    m.glass,
    glass.map(([x, y]) => [x * 0.983, y * 0.985 + 1]),
    6,
    2,
    1,
    10,
  )
  p.add(screens.pad, new T.PlaneGeometry(146, 182.5).translate(0, 62, 9.1))
  p.box(m.recess, 138, 29, 9, 0, -69, 5, 4)
  for (let i = -2; i <= 2; i++) {
    const x = i * 27
    p.box(m.dark, 24.5, 24, 11, x, -69, 10, 3)
    p.box(m.bright, 23.5, 6, 9, x, -77, 14, 2)
    p.box(m.matte, 23, 12, 2, x, -66, 15.5, 1)
    if (i === 0) {
      p.pipe(
        m.copper,
        [
          [-5, -70, 17],
          [0, -62, 17],
          [5, -70, 17],
        ],
        0.8,
        6,
      )
      p.box(m.copper, 10, 1.6, 1, 0, -70, 17)
    } else p.label(['P', 'R', '', 'N', 'D'][i + 2], x, -66, 16.7, 12, 9)
  }
  p.dial(m, 0, -132, 4, 33, 22, m.glass)
  p.disc(m.ambient, 0, -132, 27.5, 22, 1)
  p.disc(m.matte, 0, -132, 28.2, 20, 1.3)
  for (const s of [-1, 1])
    p.inset(
      m.bright,
      mirror(
        [
          [11, -126],
          [0.6, -134],
          [0.6, -138],
          [3, -136],
        ],
        s,
      ),
      29,
      0.36,
      0.19,
      0.35,
    )
  for (const s of [-1, 1]) {
    p.dial(m, 53 * s, -126, 4, 13, 10, m.matte, m.dark)
    p.label(s === 1 ? '+' : '−', 53 * s, -126, 15.5, 15, 14)
    p.pipe(
      m.ambient,
      [
        [s * 96, 151, 2],
        [s * 92, 6, 1],
        [s * 79, -150, 0],
        [s * 58, -195, 1],
      ],
      1.2,
    )
    p.pipe(
      m.dark,
      [
        [s * 69, -159, 4],
        [s * 54, -177, 4],
        [s * 37, -188, 4],
      ],
      1.7,
    )
  }
  p.label('V É L O R A', 0, -194, 3.4, 70, 9)
  // A console that rises out of the sill and leans in towards the centre seat.
  p.inset(m.matte, scale(0.88), -226, 143, 9, 16)
  const g = p.finish()
  g.position.set(323, 539, -735)
  g.rotation.set(-0.679, -0.612, 0, 'YXZ')
  return g
}
