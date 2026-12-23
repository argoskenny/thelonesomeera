import * as T from 'three'
import { height, pond, type Obstacle } from '../terrain'
import { Batch, vec, dir, offset, rgb, tau, type V, type C, type Section } from './batch'
import { Frame, face } from './kit'
import { signTexture } from './signs'
import { seated, walkers } from './people'
import { parkShade } from './shade'

const teal = rgb(0x24584d),
  cream = rgb(0xd5d0bd),
  iron = rgb(0x3b4241)
const tile = rgb(0x335f5b),
  red = rgb(0x974336),
  sienna = rgb(0x6c412e)
const { sin, cos, PI } = Math

function bench(b: Batch, stone: Batch, f: Frame, index: number, elder = false) {
  const a = index % 2 === 0
  for (const side of [-1, 1]) {
    const x = side * 0.732
    f.box(stone, x, 0.156, 0, 0.148, 0.57, 0.436, rgb(0xaea598))
    f.box(stone, x, 0.079, 0, 0.22, 0.12, 0.48, rgb(0x99958d))
    for (let j = 0; j < 2; j++) f.post(b, x, 0.13 - j * 0.27, 0.067, 0.12, 0.021, iron)
    if (a) {
      f.box(b, x, 0.571, -0.263, 0.074, 0.63, 0.076, teal, -0.14)
      b.sweep(
        [
          [f.at(x, 0.44, 0.179), 0.021],
          [f.at(x, 0.593, 0.134), 0.021],
          [f.at(x, 0.62, 0.083), 0.021],
          [f.at(x, 0.62, -0.26), 0.021],
        ],
        7,
        teal,
      )
    }
  }
  const edge = a ? rgb(0xb8ada2) : rgb(0xc9baa6)
  f.box(stone, 0, 0.403, 0, 2.02, 0.09, 0.518, edge)
  f.box(stone, 0, 0.409, 0, 2.04, 0.064, 0.533, edge)
  f.box(stone, 0, 0.444, 0, 2.014, 0.018, 0.513, cream)
  if (a) {
    for (let j = 0; j < 3; j++) {
      f.box(
        b,
        0,
        0.582 + j * 0.108,
        -0.222 - j * 0.021,
        2.012,
        0.095,
        0.041,
        rgb([0x8b5638, 0x72452f, 0x834e35][j]),
        -0.166,
      )
      for (const s of [-1, 1])
        f.box(b, s * 0.732, 0.58 + j * 0.108, -0.196 - j * 0.021, 0.016, 0.016, 0.01, iron, -0.166)
    }
  }
  if (elder) seated(b, f)
}
function lamp(b: Batch, glass: Batch, f: Frame) {
  const copper = rgb(0xab9361)
  f.post(b, 0, 0, -0.19, 0.16, 0.22, teal, 8, 0.168)
  f.post(b, 0, 0, 0.14, 0.51, 0.155, teal, 8, 0.113)
  f.post(b, 0, 0, 0.45, 0.51, 0.124, copper)
  f.post(b, 0, 0, 0.49, 3.76, 0.081, teal, 9, 0.054)
  f.post(b, 0, 0, 3.36, 3.471, 0.099, teal, 9, 0.082)
  f.post(b, 0, 0, 3.55, 3.606, 0.089, copper)
  f.post(b, 0, 0, 3.72, 3.86, 0.076, teal, 12, 0.18)
  const cols: [number, number][] = [
    [3.858, 0.178],
    [3.918, 0.204],
    [4.126, 0.23],
    [4.202, 0.21],
  ]
  glass.sweep(
    cols.map(([y, r]) => [f.at(0, y, 0), r]),
    12,
    rgb(0xeae8d8),
  )
  for (let i = 0; i < 6; i++) {
    const s = (i * tau) / 6
    b.sweep(
      cols.map(([y, r]) => [f.at(cos(s) * r, y, sin(s) * r), 0.012]),
      5,
      teal,
    )
  }
  f.post(b, 0, 0, 4.191, 4.224, 0.253, teal, 12)
  f.post(b, 0, 0, 4.224, 4.339, 0.25, teal, 12, 0.057)
  f.post(b, 0, 0, 4.33, 4.41, 0.037, copper)
}
function pavilion(b: Batch, stone: Batch, f: Frame) {
  const loc = (a: number, r: number, h: number) => offset(f.p, a, r, h)
  f.post(stone, 0, 0, -0.47, 0.12, 3.4, rgb(0x968f83), 8)
  f.post(stone, 0, 0, 0.115, 0.274, 3.13, rgb(0xb8b1a2), 8)
  f.post(stone, 0, 0, 0.27, 0.297, 3.08, rgb(0xcdc4b0), 8)
  const top = [0.18, 0.48, 1.27, 2.08, 2.81, 3.23, 3.41]
  const elev = [5.06, 4.89, 4.21, 3.69, 3.39, 3.31, 3.36]
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      next = a + tau / 8
    const post = (r: number, y0: number, y1: number, w0: number, w1: number, c: C) =>
      b.sweep(
        [
          [loc(a, r, y0), w0, 0.76],
          [loc(a, r, y1), w1],
        ],
        10,
        c,
      )
    post(2.44, 0.27, 0.407, 0.208, 0.208, cream)
    post(2.44, 0.408, 0.502, 0.196, 0.142, cream)
    post(2.44, 0.49, 2.774, 0.124, 0.104, red)
    post(2.44, 2.736, 2.836, 0.132, 0.132, rgb(0x225247))
    post(2.44, 2.82, 2.95, 0.138, 0.21, red)
    post(2.44, 2.95, 3.164, 0.21, 0.205, sienna)
    const section = new Frame(loc(a + PI / 8, 2.25, 0), a + PI / 8 + PI)
    section.box(b, 0, 3.039, 0, 2.126, 0.183, 0.16, sienna)
    section.box(b, 0, 3.172, 0, 2.162, 0.089, 0.218, teal)
    section.box(b, 0, 2.918, 0.012, 2.051, 0.039, 0.124, rgb(0xcd9f60))
    for (const side of [-1, 1]) {
      b.sweep(
        [
          [section.at(side * 0.92, 2.36, 0), 0.047],
          [section.at(side * 0.714, 2.698, 0), 0.066],
          [section.at(side * 0.4, 2.951, 0), 0.066],
        ],
        6,
        sienna,
      )
    }
    if (i % 2 === 0) {
      section.box(b, 0, 0.669, 0.089, 1.841, 0.111, 0.467, rgb(0x875232))
      section.box(b, 0, 0.927, -0.157, 1.844, 0.108, 0.082, sienna)
      for (const side of [-1, 1])
        section.box(b, side * 0.652, 0.461, 0.061, 0.131, 0.406, 0.305, sienna)
    }
    const curve = (j: number, t: number) => {
      const r = top[j],
        h = elev[j]
      const p = loc(a, r, h).lerp(loc(next, r, h), t)
      p.y += (2 * t - 1) ** 4 * 0.34 * (j / 6) ** 1.7
      return p
    }
    for (let j = 1; j < top.length; j++) {
      for (let k = 0; k < 14; k++) {
        const t = k / 14,
          s = (k + 1) / 14
        const tone = tile.clone().multiplyScalar(k % 3 ? 0.72 : 0.92)
        face(b, curve(j - 1, t), curve(j - 1, s), curve(j, s), curve(j, t), tone)
      }
    }
    for (let k = 0; k < 15; k++) {
      const ring = top.map((_, j) => [curve(j, k / 14), k === 0 ? 0.089 : 0.023 + j * 0.003] as Section)
      b.sweep(ring, 5, k === 0 ? rgb(0x49776c) : tile)
      if (k < 14)
        b.sweep(
          [
            [curve(6, k / 14), 0.072],
            [curve(6, (k + 1) / 14), 0.072],
          ],
          5,
          teal,
        )
    }
    b.sweep(
      [
        [curve(5, 0), 0.086],
        [curve(6, 0), 0.082],
        [loc(a, 3.64, 3.914), 0.016],
      ],
      7,
      rgb(0x65877a),
    )
  }
  f.post(b, 0, 0, 4.98, 5.24, 0.265, tile, 8, 0.132)
  f.post(b, 0, 0, 5.23, 5.473, 0.164, tile, 8, 0.151)
  f.post(b, 0, 0, 5.46, 5.724, 0.144, rgb(0xb5915e), 8, 0.012)
}
function gym(b: Batch, f: Frame, mode: number) {
  const blue = rgb(0x20698d),
    yellow = rgb(0xe5a932),
    rubber = rgb(0x303335)
  function pipe(points: number[][], r: number, c: C) {
    b.sweep(
      points.map(([x, y, z]) => [f.at(x, y, z), r]),
      7,
      c,
    )
  }
  if (mode === 0) {
    f.post(b, 0, 0, -0.134, 1.31, 0.082, blue)
    f.post(b, 0, 0, 1.31, 1.39, 0.083, yellow)
    pipe(
      [
        [-0.59, 1.28, 0],
        [0.59, 1.28, 0],
      ],
      0.049,
      blue,
    )
    for (const s of [-1, 1]) {
      const x = s * 0.521
      pipe(
        [
          [x, 1.28, 0],
          [x, 1.28, 0.17],
        ],
        0.056,
        yellow,
      )
      for (let j = 0; j < 5; j++)
        pipe(
          [
            [x, 1.28, 0.14],
            [x + 0.41 * cos((j * tau) / 5), 1.28 + 0.41 * sin((j * tau) / 5), 0.14],
          ],
          0.017,
          blue,
        )
      pipe(
        Array.from({ length: 27 }, (_, j) => [
          x + 0.411 * cos((j * tau) / 26),
          1.28 + 0.411 * sin((j * tau) / 26),
          0.14,
        ]),
        0.027,
        yellow,
      )
      pipe(
        [
          [x + 0.39, 1.28, 0.14],
          [x + 0.39, 1.28, 0.255],
        ],
        0.033,
        rubber,
      )
    }
  } else {
    for (const s of [-1, 1]) {
      const x = 0.419 * s
      f.post(b, x, 0, -0.21, 1.124, 0.062, blue)
      f.post(b, x, 0, 1.09, 1.212, 0.061, yellow)
      for (const d of [-1, 1]) {
        const z = d * 0.176
        pipe(
          [
            [x, 0.945, z],
            [x * 0.821, 0.912, z],
            [x * 0.821, 0.255, z],
            [x * 0.41, 0.191, z],
          ],
          0.038,
          yellow,
        )
        pipe(
          [
            [x, 0.941, 0],
            [x, 0.941, z],
          ],
          0.04,
          blue,
        )
      }
      f.box(b, x * 0.5, 0.19, 0, 0.192, 0.063, 0.461, blue)
      for (let j = 0; j < 9; j++)
        f.box(b, x * 0.5, 0.228, -0.18 + j * 0.046, 0.166, 0.018, 0.012, rubber)
    }
    pipe(
      [
        [-0.42, 1.119, 0],
        [-0.42, 1.217, 0.139],
        [-0.342, 1.23, 0.205],
        [0.342, 1.23, 0.205],
        [0.42, 1.217, 0.139],
        [0.42, 1.119, 0],
      ],
      0.03,
      yellow,
    )
  }
}
function sign(b: Batch, signs: Batch, f: Frame, id: number) {
  const w = id === 0 ? 1.86 : 1.22,
    h = w * 0.625,
    y = h * 0.5 + 0.661
  for (const side of [-1, 1]) {
    f.post(b, side * w * 0.46, 0, -0.23, y + h * 0.5 + 0.089, 0.048, teal)
    f.post(
      b,
      side * w * 0.46,
      0,
      y + h * 0.5 + 0.088,
      y + h * 0.5 + 0.135,
      0.061,
      rgb(0x977950),
      7,
      0.014,
    )
  }
  f.box(b, 0, y, 0.049, w + 0.057, h + 0.062, 0.057, iron)
  f.panel(signs, w, h, y, 0.08, id)
}

export function amenities(scene: T.Scene, obs: Obstacle[]) {
  const structure = new Batch(),
    stone = new Batch(),
    signs = new Batch(),
    glass = new Batch()
  const block = (f: Frame, r: number, h: number, x = 0, z = 0, perch?: V) => {
    const p = f.at(x, 0, z)
    const o: Obstacle & { perch?: V } = {
      x: p.x,
      z: p.z,
      r,
      bottom: p.y - 0.164,
      top: p.y + h,
      kind: 'prop',
    }
    if (perch) o.perch = perch
    obs.push(o)
  }
  function local(x: number, z: number, a: number) {
    return new Frame(vec(x, height(x, z), z), a)
  }
  function onRing(a: number, d: number, faceIn: boolean) {
    const p = dir(a, d)
    return local(p.x, p.z, faceIn ? a + PI : a)
  }
  for (let i = 0; i < 19; i++) {
    const outer = i >= 8
    const a = ((i + 0.54) * tau) / (outer ? 11 : 8)
    const f = onRing(a, outer ? 43.12 : 18.47, true)
    if (pond(f.p.x, f.p.z) < 0.81 || Math.abs(f.p.x) < 1.37 || Math.abs(f.p.z) < 1.37) continue
    lamp(structure, glass, f)
    block(f, 0.132, 4.416, 0, 0, f.at(0, 4.415, 0))
  }
  for (let i = 0; i < 14; i++) {
    const outer = i >= 7
    const a = ((i + 0.78) * tau) / 7
    const f = onRing(a, outer ? 38.91 : 14.37, false)
    if (pond(f.p.x, f.p.z) < 1.71 || Math.abs(f.p.x) < 1.66 || Math.abs(f.p.z) < 1.66) continue
    bench(structure, stone, f, i, i === 2 || i === 4 || i === 9)
    for (let j = -1; j <= 1; j++) {
      const perch = i % 2 === 0 ? f.at(0.675 * j, 0.847, -0.265) : f.at(0.675 * j, 0.453, 0.046)
      block(f, 0.37, i % 2 === 0 ? 0.847 : 0.454, 0.675 * j, 0, j === 0 ? undefined : perch)
    }
  }
  const gazebo = local(-9.8, -21.7, 0)
  pavilion(structure, stone, gazebo)
  block(gazebo, 3.3, 0.301)
  for (let i = 0; i < 8; i++) {
    const q = dir((i * tau) / 8, 2.44)
    block(gazebo, 0.191, 3.1, q.x, q.z)
  }
  obs.push({
    x: gazebo.p.x,
    z: gazebo.p.z,
    r: 3.2,
    bottom: 3 + gazebo.p.y,
    top: 4.16 + gazebo.p.y,
    kind: 'prop',
  })
  for (let i = 0; i < 6; i++) {
    const f = local(-24.1 - (i % 2) * 3.3, 4.4 + Math.floor(i / 2) * 2.8, i % 2 === 0 ? 0 : PI)
    gym(structure, f, i % 2)
    block(f, 0.819, 1.64)
  }
  const panels = [
    local(-3.92, -14.06, 1.23),
    local(9.28, -7.18, 2.55),
    local(4.41, 18.25, 4.55),
    local(-21.7, 3.81, -0.7),
  ]
  panels.forEach((f, i) => {
    sign(structure, signs, f, i)
    for (const x of [-0.51, 0.51])
      block(
        f,
        0.18,
        (i === 0 ? 1.86 : 1.22) * 0.625 + 0.796,
        x,
        0,
        f.at(x, 0.692 + (i === 0 ? 1.86 : 1.22) * 0.625, 0.049),
      )
  })
  const terrazzo = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 })
  terrazzo.onBeforeCompile = (s) => {
    s.uniforms.treeShade = { value: parkShade }
    s.vertexShader =
      'varying vec3 aggregate;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      aggregate=position;
    `,
      )
    s.fragmentShader =
      'varying vec3 aggregate;uniform sampler2D treeShade;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 cell=fract((floor(aggregate*119.)+11.)*vec3(.1431,.3646,.2925));
      cell+=dot(cell,cell.yzx+28.46);
      float id=fract((cell.x+cell.y)*cell.z);
      float nearStone=1.-smoothstep(1.,8.,length(vViewPosition));
      diffuseColor.rgb *= mix(1.,.65+.55*id,nearStone);
      diffuseColor.rgb *= 1.-.73*nearStone*step(.92,id);
      vec2 uvShade=(aggregate.xz+aggregate.y*vec2(.571,.762))/180.+.5;
      float skylight=texture2D(treeShade,uvShade).r;
      diffuseColor.rgb *= mix(vec3(.37,.42,.49),vec3(.95),skylight);
    `,
      )
  }
  const paint = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.68 })
  paint.onBeforeCompile = (s) => {
    s.uniforms.treeShade = { value: parkShade }
    s.vertexShader =
      'uniform sampler2D treeShade;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
       float sky=texture2D(treeShade,(position.xz+position.y*vec2(.571,.762))/180.+.5).r;
       sky=mix(sky,1.,smoothstep(.8,3.4,position.y));
       vColor.rgb*=mix(vec3(.48,.55,.66),vec3(1.),sky);
       vColor.rgb*=.83+.17*normal.y;
      `,
      )
  }
  const cover = new T.MeshStandardMaterial({ emissive: 0x605d49, vertexColors: true, roughness: 0.36 })
  const board = new T.MeshLambertMaterial({ map: signTexture() })
  for (const [b, m, name] of [
    [structure, paint, '公園設施與涼亭'],
    [stone, terrazzo, '磨石子座椅'],
    [glass, cover, '步道燈'],
    [signs, board, '公園告示'],
  ] as const) {
    const mesh = new T.Mesh(b.geom(), m)
    mesh.name = name
    mesh.receiveShadow = true
    mesh.castShadow = b !== signs
    scene.add(mesh)
  }
  return walkers(scene)
}
