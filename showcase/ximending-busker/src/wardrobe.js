// Adapted from the local Taipei Bus bind-space tailoring tools.
// Bind-space modelling in metres. Subdivide only the near LOD, once per
// source. Preserve UV splits and transfer up to four influences to each new
// vertex. Material details share the skinned draw and its motion vectors.
import * as T from 'three'
import { Vector3, MathUtils } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const vec = (...v) => new T.Vector3(...v)
const { sin, cos, PI } = Math
const sides = [-1, 1]

function refine(g) {
  const { position: p, normal: n, uv, skinIndex: joint, skinWeight: w } = g.attributes
  const count = p.count,
    indices = g.index.array
  const pos = Array.from(p.array),
    normals = Array.from(n.array),
    tex = Array.from(uv.array)
  const bones = Array.from(joint.array),
    weights = Array.from(w.array)
  const faces = [],
    edge = new Map()
  const a = vec(),
    b = vec(),
    na = vec(),
    nb = vec(),
    e = vec()
  // Midpoint of the cubic joining the two tangent planes. Clamp at hard
  // folds (collars, fingers, shoes) where a full smooth fit would overshoot.
  function split(i, j) {
    const key = i < j ? i * count + j : j * count + i
    let idx = edge.get(key)
    if (idx != null) return idx
    idx = pos.length / 3
    edge.set(key, idx)
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, j)
    na.fromBufferAttribute(n, i)
    nb.fromBufferAttribute(n, j)
    e.subVectors(b, a)
    const c = 0.119 * T.MathUtils.smoothstep(na.dot(nb), -0.45, 0.41)
    a.lerp(b, 0.5)
      .addScaledVector(na, -c * e.dot(na))
      .addScaledVector(nb, c * e.dot(nb))
    pos.push(a.x, a.y, a.z)
    na.add(nb).normalize()
    normals.push(na.x, na.y, na.z)
    tex.push((uv.getX(i) + uv.getX(j)) * 0.5, (uv.getY(i) + uv.getY(j)) * 0.5)
    const start = bones.length
    for (let k = 0; k < 4; k++) {
      bones.push(joint.getComponent(i, k))
      weights.push(w.getComponent(i, k))
    }
    for (let k = 0; k < 4; k++) {
      const inc = w.getComponent(j, k)
      if (!inc) continue
      const id = joint.getComponent(j, k)
      let least = start,
        found = false
      for (let l = start; l < start + 4; l++) {
        if (bones[l] === id) {
          weights[l] += inc
          found = true
          break
        }
        if (weights[l] < weights[least]) least = l
      }
      if (!found && weights[least] < inc) {
        bones[least] = id
        weights[least] = inc
      }
    }
    const sum = weights[start] + weights[start + 1] + weights[start + 2] + weights[start + 3]
    for (let k = start; k < start + 4; k++) weights[k] /= sum || 1
    return idx
  }
  for (let k = 0; k < indices.length; k += 3) {
    const i = indices[k],
      j = indices[k + 1],
      l = indices[k + 2]
    const ij = split(i, j),
      jl = split(j, l),
      li = split(l, i)
    faces.push(i, ij, li, ij, j, jl, li, jl, l, li, ij, jl)
  }
  // Small radial gathers at the elbows and knees. Motion is carried by the
  // same blend of joints as the underlying scan, including the inside bend.
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]),
      y = pos[i + 1],
      z = pos[i + 2]
    const crease = Math.exp(-(((y - (x > 0.185 ? 1.105 : 0.465)) / 0.104) ** 2))
    if (crease < 0.01 || (x < 0.18 && y > 0.8)) continue
    const depth = crease * (0.0038 * sin(109 * y + 28 * x + 19 * z) + 0.0015 * sin(194 * y - 18 * z))
    for (let j = 0; j < 3; j++) pos[i + j] += normals[i + j] * depth
  }
  return { pos, normals, tex, bones, weights, faces }
}

function atelier(mesh, hero) {
  const { position, normal, uv, skinIndex, skinWeight } = mesh.geometry.attributes
  const data = hero
    ? refine(mesh.geometry)
    : {
        pos: Array.from(position.array),
        normals: Array.from(normal.array),
        tex: Array.from(uv.array),
        bones: Array.from(skinIndex.array),
        weights: Array.from(skinWeight.array),
        faces: Array.from(mesh.geometry.index.array),
      }
  if (hero) sculpt(data, 1)
  const { pos, normals, tex, bones, weights, faces } = data
  const accent = new Array((pos.length / 3) * 4).fill(0)
  const color = new T.Color()
  let bone = 0
  const bind = (name) => {
    bone = mesh.skeleton.bones.findIndex((b) => b.name === name)
  }
  function add(g, ink, rough = 0.55) {
    const start = pos.length / 3
    color.setHex(ink)
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i))
      normals.push(n.getX(i), n.getY(i), n.getZ(i))
      tex.push(p.getX(i), p.getY(i))
      accent.push(color.r, color.g, color.b, rough)
      bones.push(bone, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
    if (g.index) for (const i of g.index.array) faces.push(start + i)
    else for (let i = 0; i < p.count; i++) faces.push(start + i)
  }
  function pipe(points, r, ink, rough, n = 5, steps = points.length * 2) {
    const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    add(new T.TubeGeometry(path, steps, r, n), ink, rough)
  }
  function box(x, y, z, w, h, d, ink, rough = 0.54, angle = 0, tilt = 0) {
    const r = Math.min(w, h, d) * 0.17
    add(new RoundedBoxGeometry(w, h, d, 1, r).rotateX(tilt).rotateZ(angle).translate(x, y, z), ink, rough)
  }
  function stud(x, y, z, r, d, ink, rough = 0.25) {
    add(new T.CylinderGeometry(r, r, d, 14).rotateX(PI / 2).translate(x, y, z), ink, rough)
  }
  // Double-sided curved strip. Used for turned lapels, leather straps, and
  // tapered locks. Each row describes centre and a half-width vector.
  function sheet(rows, ink, rough = 0.64) {
    const points = [],
      tri = []
    for (const [x, y, z, w, h = 0, d = 0] of rows) {
      const a = points.length / 3
      points.push(x - w, y - h, z - d, x + w, y + h, z + d)
      if (a) tri.push(a - 2, a, a + 1, a - 2, a + 1, a - 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex(tri)
    g.computeVertexNormals()
    add(g, ink, rough)
    tri.reverse()
    g.setIndex(tri)
    g.computeVertexNormals()
    add(g, ink, rough)
  }
  function finish() {
    const g = new T.BufferGeometry()
    const attr = (name, values, size) => g.setAttribute(name, new T.Float32BufferAttribute(values, size))
    attr('position', pos, 3)
    attr('normal', normals, 3)
    attr('uv', tex, 2)
    attr('skinWeight', weights, 4)
    attr('tailoring', accent, 4)
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
    g.setIndex(faces)
    g.computeBoundingBox()
    return g
  }
  return { bind, add, sheet, pipe, box, stud, finish }
}

function spectacles(t, x, y, z, ink) {
  t.bind('Head')
  for (const side of sides) {
    const frame = []
    for (let i = 0; i <= 32; i++) {
      const a = (i * PI) / 16
      frame.push([x + side * (0.035 + 0.026 * cos(a)), y + 0.019 * sin(a) + 0.0023 * cos(a), z - 0.009 * cos(a)])
    }
    t.pipe(frame, 0.00122, ink, 0.24, 7, 36)
    t.pipe(frame.slice(1, 15), 0.00156, 0x382720, 0.38, 6, 19)
    t.pipe(
      [
        [x + side * 0.062, y + 0.006, z - 0.008],
        [x + side * 0.071, y + 0.006, z - 0.016],
        [x + side * 0.079, y + 0.004, z - 0.06],
        [x + side * 0.08, y - 0.012, z - 0.11],
      ],
      0.0022,
      ink,
      0.25,
    )
    t.stud(x + side * 0.063, y + 0.006, z - 0.006, 0.0019, 0.002, 0xd9bc87)
  }
  t.pipe(
    [
      [x - 0.009, y + 0.005, z + 0.008],
      [x, y + 0.008, z + 0.012],
      [x + 0.009, y + 0.005, z + 0.008],
    ],
    0.0015,
    0xb49569,
    0.21,
  )
}

function office(t) {
  t.bind('Spine2')
  for (const s of sides) {
    const x = 0.007
    const edge = [
      [x + s * 0.068, 1.344, 0.047],
      [x + s * 0.083, 1.317, 0.072],
      [x + s * 0.104, 1.296, 0.08],
      [x + s * 0.086, 1.291, 0.09],
      [x + s * 0.105, 1.284, 0.083],
      [x + s * 0.093, 1.261, 0.104],
      [x + s * 0.073, 1.221, 0.12],
      [x + s * 0.059, 1.185, 0.118],
    ]
    t.pipe(edge, 0.0015, 0x59484b, 0.74)
    t.pipe(
      edge.map(([a, b, c]) => [a - 0.002 * s, b, c + 0.0005]),
      0.00075,
      0x967d79,
      0.75,
    )
    const ribbon = [
      [x + s * 0.053, 1.374, 0.021, 0.006],
      [x + s * 0.057, 1.337, 0.056, 0.006],
      [x + s * 0.045, 1.29, 0.088, 0.006],
      [x + s * 0.034, 1.244, 0.116, 0.006],
      [x + s * 0.025, 1.209, 0.126, 0.006],
      [x + s * 0.004, 1.123, 0.127, 0.005],
    ]
    t.sheet(ribbon, 0x153334)
    t.pipe(
      ribbon.map(([a, b, c]) => [a + s * 0.004, b, c + 0.0005]),
      0.00075,
      0x5c9192,
    )
    for (let i = 0; i < 5; i++)
      t.box(x + s * (0.042 - 0.0044 * i), 1.278 - i * 0.019, 0.101 + i * 0.008, 0.005, 0.001, 0.001, 0xc1bd98)
  }
  for (let j = 0; j < 3; j++) t.stud(0.009, 1.27 - 0.056 * j, j ? 0.12 : 0.096, 0.004, 0.003, 0xc8b7a6)
  t.stud(0.01, 1.12, 0.129, 0.008, 0.006, 0xa78e64)
  t.box(0.01, 1.098, 0.132, 0.013, 0.033, 0.007, 0x242328)
  t.box(0.01, 1.043, 0.13, 0.063, 0.095, 0.005, 0x244845)
  t.box(0.01, 1.042, 0.133, 0.057, 0.085, 0.002, 0xeee7d9)
  t.box(0.01, 1.072, 0.135, 0.057, 0.013, 0.001, 0x177269)
  t.box(-0.001, 1.048, 0.135, 0.022, 0.028, 0.001, 0x76818b)
  t.stud(-0.001, 1.05, 0.136, 0.006, 0.002, 0xf1cb9e)
  for (let j = 0; j < 3; j++) t.box(0.01, 1.023 - j * 0.006, 0.135, 0.036 - j * 0.003, 0.002, 0.002, 0x353739)
  // Shoulder strap with a doubled leather edge and brass adjuster.
  const strap = [
    [0.134, 1.284, -0.118],
    [0.127, 1.377, -0.083],
    [0.13, 1.389, -0.026],
    [0.138, 1.353, 0.047],
    [0.142, 1.301, 0.062],
    [0.148, 1.23, 0.087],
    [0.152, 1.14, 0.097],
    [0.171, 1.01, 0.122],
    [0.19, 0.923, 0.096],
  ]
  t.sheet(
    strap.map((p) => [...p, 0.013, 0, -0.004]),
    0x382720,
    0.49,
  )
  for (const side of sides)
    t.pipe(
      strap.map(([x, y, z]) => [x + 0.011 * side, y, z - 0.004 * side]),
      0.0014,
      0x855a3b,
    )
  t.box(0.15, 1.19, 0.091, 0.031, 0.024, 0.008, 0xc5a674, 0.25, -0.055)
  t.box(0.15, 1.19, 0.096, 0.022, 0.017, 0.002, 0x402c25)
  t.bind('Hips')
  t.box(0.2, 0.87, 0.045, 0.083, 0.19, 0.201, 0x3c2720)
  t.box(0.2, 0.893, 0.139, 0.084, 0.108, 0.025, 0x5b3a2a)
  t.stud(0.2, 0.875, 0.154, 0.009, 0.005, 0xc49f62)
}

// Elliptical panelled crown, bill, piping and covered top button.
function cap(t, x, y, z, ink) {
  t.bind('Head')
  const ring = (a, u) => [x + 0.104 * cos(a) * cos(u), y + 0.108 * sin(u), z + 0.122 * sin(a) * cos(u)]
  for (let j = 0; j < 32; j++) {
    const a = (j * PI) / 16
    const rows = []
    for (let k = 0; k <= 8; k++) {
      const u = (k * PI) / 16
      const p = ring(a, u),
        q = ring(a + PI / 16, u)
      rows.push([...p.map((n, i) => (n + q[i]) / 2), ...p.map((n, i) => (n - q[i]) / 2)])
    }
    t.sheet(rows, ink)
    if (j % 8 === 0)
      t.pipe(
        rows.map((row) => row.slice(0, 3)),
        0.001,
        0x52483c,
      )
  }
  const bill = []
  for (let j = -12; j <= 12; j++) {
    const u = j / 12
    bill.push([
      x + u * 0.095,
      y - 0.005 - 0.017 * u * u,
      z + 0.129 - 0.054 * u * u,
      0,
      0.006,
      -0.066 + 0.047 * u * u,
    ])
  }
  t.sheet(bill, ink)
  t.pipe(
    bill.map(([x, y, z, , , d]) => [x, y - 0.006, z - d]),
    0.002,
    0x927961,
  )
  t.add(new T.SphereGeometry(0.007, 10, 6).translate(x, y + 0.11, z), ink)
}

function backpack(t, id) {
  t.bind('Spine2')
  const z = id === 6 ? 0.157 : 0.115
  const h = id === 6 ? 1.477 : 1.491
  for (const s of sides) {
    const x = s * 0.13
    const line = [
      [x, h - 0.068, z - 0.241],
      [x, h - 0.008, z - 0.168],
      [x, h - 0.026, z - 0.072],
      [x, h - 0.086, z - 0.019],
      [x, h - 0.19, z],
      [x * 1.18, h - 0.32, z - 0.018],
      [x * 1.47, h - 0.388, z - 0.081],
    ]
    t.sheet(
      line.map((p) => [...p, 0.018, 0, -s * 0.006]),
      0x242525,
    )
    t.pipe(
      line.map(([a, b, c]) => [a + s * 0.015, b, c - 0.004]),
      0.0013,
      0x786454,
    )
    t.box(x, h - 0.19, z + 0.004, 0.042, 0.02, 0.008, 0x474546, 0.38)
  }
  const base = id === 6 ? -0.132 : -0.205
  const fabric = id === 6 ? 0x685642 : 0x28353a
  t.box(0, 1.195, base, 0.304, 0.394, 0.15, fabric)
  t.box(0, 1.132, base - 0.081, 0.261, 0.196, 0.065, fabric)
  t.box(0, 1.193, base - 0.115, 0.258, 0.009, 0.006, 0x17191a)
  t.box(0.071, 1.174, base - 0.122, 0.009, 0.039, 0.008, 0x9a8970, 0.22, -0.16)
  t.box(-0.062, 1.136, base - 0.117, 0.071, 0.033, 0.006, 0xaf8551)
  t.pipe(
    [
      [-0.045, 1.36, base],
      [0, 1.415, base],
      [0.045, 1.36, base],
    ],
    0.008,
    0x232629,
  )
}

// Style tapered clumps on the actual head surface. A small angular depth
// grid is shared by all strands of a haircut, generated once per near LOD.

function groom(t, mesh, id) {
  const [cx, cy, eye, , , z] = landmarks[id]
  const grey = id === 2 || id === 5,
    bob = id === 0 || id === 4
  const x = cx * 0.001,
    y = cy * 0.001 + 0.019,
    depth = z * 0.001 - 0.112
  const points = mesh.geometry.getAttribute('position')
  const head = []
  for (let i = 0; i < points.count; i++) {
    const p = new Vector3().fromBufferAttribute(points, i)
    if (p.y > y - 0.1 && Math.abs(p.x - x) < 0.154) head.push(p.sub(new Vector3(x, y, depth)))
  }
  const { sin, cos, PI } = Math,
    lookup = new Map()
  const dir = (a, h) => new Vector3(sin(h) * sin(a), cos(h), sin(h) * cos(a))
  function distance(i, j) {
    const key = 10000 * (i + 100) + j
    if (lookup.has(key)) return lookup.get(key)
    const d = dir(i * 0.085, j * 0.085)
    let height = 0
    for (const p of head) {
      const k = p.dot(d)
      if (k > height) height = Math.max(height, k - 30 * Math.max(0, p.lengthSq() - k * k))
    }
    lookup.set(key, height)
    return height
  }
  function skin(a, h) {
    const u = a / 0.085,
      v = h / 0.085,
      i = Math.floor(u),
      j = Math.floor(v)
    const lerp = MathUtils.lerp
    return lerp(
      lerp(distance(i, j), distance(i + 1, j), u - i),
      lerp(distance(i, j + 1), distance(i + 1, j + 1), u - i),
      v - j,
    )
  }
  const shades = grey
    ? [0x84807b, 0xbcb4ab, 0x5b5654, 0xcdc5bf, 0x736f70]
    : [0x120f10, 0x2d2422, 0x19171a, 0x403031, 0x211919, 0x161418]
  let state = id * 311 + 987
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  t.bind('Head')
  for (const side of [-1, 1]) {
    for (let i = 0; i < 132; i++) {
      const rows = []
      const start = i * 0.019 + random() * 0.027
      const part = id === 1 ? -0.39 : id === 4 ? 0.38 : -0.11
      const fly = i % 8 === 0,
        size = (fly ? 0.00022 : 0.00052) + random() ** 3 * 0.00139
      const fringe = 1 - MathUtils.smoothstep(start, 0, 0.85)
      const length = (bob ? 1.82 : 1.59) - 0.63 * fringe + 0.22 * random()
      const crown = 0.11 + 0.33 * random()
      for (let j = 0; j <= 12; j++) {
        const u = j / 12
        const h = crown + u * (length - crown)
        const a =
          part * (1 - u) +
          side * (start * (0.44 + 0.61 * u) + 0.36 * sin(PI * u) + 0.15 * u + 0.045 * sin(5 * u + i)) +
          0.06 * sin(2 * u)
        const arc = sin(PI * u)
        // Let the fine ends turn back into the hairline. Floating
        // subpixel tips against bright skin sparkle when the head moves.
        const inward = fringe * MathUtils.smoothstep(u, 0.66, 0.94)
        const p = dir(a, h).multiplyScalar(
          skin(a, h) - 0.002 + arc * ((fly ? 0.01 : 0.005) + 0.0017 * sin(i * 0.69 + u * 6)) - 0.013 * inward,
        )
        const r = size * (0.11 + arc * 0.97)
        rows.push([x + p.x, y + p.y, depth + p.z, r * cos(a), 0.18 * r, -r * sin(a)])
      }
      t.sheet(rows, shades[i % shades.length], 0.424)
    }
  }
}

// Refine the volume around the eyelids, nose wings, philtrum and lower lip.
// Use bind coordinates on both sides of every UV seam.
function sculpt(data, id) {
  const [x, y, spacing, nose, mouth, z] = landmarks[id]
  const { pos, normals } = data
  const gauss = (k) => Math.exp(-k * k)
  function profile(a, b) {
    const eye = (a - spacing) / 16,
      u = b - 0.12 * (a - spacing)
    return (
      gauss(eye) * (2.65 * gauss(u / 6) - 1.22 * gauss((u - 8) / 4) + 1.12 * gauss((u - 15) / 7)) +
      gauss((a - 11) / 5) * gauss((b + nose + 1) / 5) * 1.8 +
      gauss(a / 8) * gauss((b + nose - 9) / 9) * 1.85 +
      gauss(a / 18) *
        (1.29 * gauss((b + mouth - 4) / 4) + 1.84 * gauss((b + mouth + 5) / 5) - 0.9 * gauss((b + mouth) / 2))
    )
  }
  const normal = new Vector3()
  for (let i = 0; i < pos.length; i += 3) {
    const a = pos[i] * 1000 - x,
      b = pos[i + 1] * 1000 - y
    if (Math.abs(a) > 61 || b > 38 || b < -mouth - 24 || pos[i + 2] * 1000 < z - 34) continue
    const d = profile(Math.abs(a), b)
    pos[i + 2] += 0.001 * d
    normal.fromArray(normals, i)
    normal.x -= (profile(Math.abs(a + 1), b) - d) * 0.63
    normal.y -= (profile(Math.abs(a), b + 1) - d) * 0.63
    normal.normalize().toArray(normals, i)
  }
}

// Measurements of the seven bind-pose heads. Eye centre, half interocular
// distance, nose and mouth heights, and depth of the corneas, in millimetres.
const landmarks = [
  [10, 1545, 31, 40, 65, 114],
  [-6, 1634, 33, 44, 74, 116],
  [-2, 1440, 33, 42, 67, 99],
  [7, 1628, 33, 46, 75, 117],
  [5, 1436, 34, 44, 73, 94],
  [0, 1593, 35, 42, 70, 100],
  [-9, 1614, 31, 41, 69, 159],
]
const portraits = [
  [184, 136, 68, 240, 287],
  [546, 116, 70, 218, 271],
  [906, 127, 68, 231, 285],
  [183, 472, 72, 582, 637],
  [545, 478, 67, 583, 634],
  [911, 467, 76, 578, 636],
  [184, 851, 72, 962, 1010],
  [543, 835, 74, 949, 1003],
  [908, 853, 66, 960, 1015],
  [184, 1204, 73, 1314, 1365],
  [545, 1214, 71, 1326, 1381],
  [909, 1205, 73, 1314, 1377],
]

const gold = 0xf3ba5d,
  ink = 0x151722
function ringmaster(t) {
  t.bind('Head')
  const hat = (shape, colour, finish = 0.84) => {
    t.add(shape.scale(1, 1, 1.144).rotateZ(0.108).rotateX(-0.092).translate(-0.008, 1.699, 0.013), colour, finish)
  }
  const lathe = (points) =>
    new T.LatheGeometry(
      points.map((p) => new T.Vector2(...p)),
      52,
    )
  hat(
    lathe([
      [0, -0.005],
      [0.11, -0.005],
      [0.14, -0.002],
      [0.16, 0.004],
      [0.16, 0.009],
      [0.125, 0.005],
      [0.111, 0.003],
      [0.107, 0.066],
      [0.11, 0.096],
      [0.108, 0.106],
      [0.102, 0.11],
      [0.092, 0.105],
      [0.084, 0.098],
      [0, 0.095],
    ]),
    ink,
  )
  hat(
    lathe([
      [0.11, 0.008],
      [0.113, 0.011],
      [0.11, 0.035],
      [0.109, 0.036],
    ]),
    0x9d1024,
    0.55,
  )
  hat(
    lathe([
      [0.113, 0.011],
      [0.114, 0.013],
      [0.114, 0.015],
    ]),
    gold,
    0.26,
  )
  hat(
    lathe([
      [0.16, 0.003],
      [0.161, 0.005],
      [0.16, 0.008],
    ]),
    0x824f25,
    0.26,
  )
  for (const s of sides) {
    t.bind('Spine2')
    const pleats = [
      [-0.004, 1.406, 0.083],
      [s * 0.038, 1.41, 0.088],
      [s * 0.056, 1.421, 0.088],
    ]
    const bow = pleats.map(([x, y, z], j) => [x, y - 0.006 * j, z + 0.001 * j, 0, 0.012 + j * 0.009, -0.009])
    t.sheet(bow, ink, 0.42)
    t.pipe(
      bow.map(([x, y, z, , h, d]) => [x, y + h, z + d]),
      0.0024,
      gold,
      0.32,
    )
    const seam = [
      [s * 0.065, 1.437, 0.051],
      [s * 0.076, 1.382, 0.082],
      [s * 0.1, 1.34, 0.105],
      [s * 0.082, 1.331, 0.114],
      [s * 0.1, 1.318, 0.111],
      [s * 0.065, 1.246, 0.132],
      [s * 0.047, 1.175, 0.135],
      [s * 0.027, 1.112, 0.146],
      [s * 0.009, 1.059, 0.147],
    ]
    t.sheet(
      seam.map(([x, y, z]) => [x - 0.013 * s, y, z + 0.003, 0.014, 0, 0.004 * s]),
      ink,
      0.46,
    )
    t.pipe(seam, 0.0028, gold, 0.32)
    const shoulder = [
      [s * 0.084, 1.453, -0.013],
      [s * 0.126, 1.444, -0.027],
      [s * 0.172, 1.429, -0.038],
      [s * 0.2, 1.408, -0.042],
    ]
    t.sheet(
      shoulder.map(([x, y, z]) => [x, y, z, 0, 0.003, 0.044]),
      ink,
    )
    t.pipe(
      shoulder.map(([x, y, z]) => [x, y + 0.004, z + 0.042]),
      0.005,
      gold,
      0.28,
    )
    t.bind('Spine1')
    for (let i = 0; i < 4; i++)
      t.stud(s * (0.056 + i * 0.01), 1.053 + 0.049 * i, 0.145 - 0.005 * i, 0.008, 0.007, gold)
    t.bind('Hips')
    t.pipe(
      [
        [s * 0.067, 0.95, 0.145],
        [s * 0.109, 0.945, 0.121],
        [s * 0.163, 0.921, 0.092],
      ],
      0.003,
      gold,
      0.29,
    )
  }
  t.bind('Spine2')
  t.box(-0.004, 1.405, 0.094, 0.025, 0.029, 0.017, 0x311531, 0.42)
  t.stud(-0.004, 1.405, 0.104, 0.008, 0.004, gold)
  t.pipe(
    [
      [0.07, 1.224, 0.127],
      [0.105, 1.179, 0.132],
      [0.138, 1.214, 0.093],
    ],
    0.002,
    gold,
    0.27,
  )
  t.stud(0.122, 1.244, 0.114, 0.021, 0.008, 0x14101d)
  t.stud(0.122, 1.244, 0.12, 0.017, 0.008, gold)
  t.stud(0.122, 1.244, 0.124, 0.01, 0.008, 0xd42528)
}

export function sew(mesh, id, style) {
  const t = atelier(mesh, style === 'star')
  if (style === 'star') {
    groom(t, mesh, id)
    ringmaster(t)
  } else if (style === 'bag') {
    if (id === 0) office(t)
    else backpack(t, id)
  } else if (style === 'cap') {
    const [x, y, , , , z] = landmarks[id]
    cap(t, x * 0.001, y * 0.001 + 0.06, z * 0.001 - 0.094, 0x383556)
  } else if (style === 'specs') {
    const [x, y, , , , z] = landmarks[id]
    spectacles(t, x * 0.001, y * 0.001 + 0.003, z * 0.001 + 0.021, 0x40302d)
  }
  return t.finish()
}

// Surface detail is evaluated before skinning, so the face, gloves and gold
// embroidery follow the anatomy through a full turn or a fall.
export function costume(mesh, id, atlas, face, dye, hero) {
  const mat = mesh.material.clone()
  mat.side = T.FrontSide
  mat.map.anisotropy = 4
  const [x, y, eye, nose, mouth, z] = landmarks[id],
    [u, v, width, base, lip] = portraits[face]
  const expression = new T.Vector4(),
    reaction = new T.Vector4(0, 0, 0, 0),
    grip = new T.Vector2(),
    coat = new T.Color(dye)
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      expression: { value: expression },
      reaction: { value: reaction },
      grip: { value: grip },
      coat: { value: coat },
      faces: { value: atlas },
      style: {
        value: new T.Vector4(
          [0.92, 0.926, 0.89, 0.92, 0.84, 0.98, 0.96][id],
          hero ? 1 : 0,
          face % 3,
          Math.floor(face / 3),
        ),
      },
      origin: { value: new T.Vector4(x, y, z, eye) },
      features: { value: new T.Vector4(nose, mouth, (base - v) / nose, (lip - base) / (mouth - nose)) },
      portrait: { value: new T.Vector3(u, v, width / eye) },
    })
    const common = `
      uniform vec4 origin, features, expression, reaction, style;
      varying vec3 p0;
      varying vec4 trim;
    `
    shader.vertexShader =
      common +
      'uniform vec2 grip; attribute vec4 tailoring;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        p0=position*1000.;
        trim=tailoring;
        vec3 a=p0-origin.xyz;
        if(trim.w==0. && a.y > -126. && a.z > -42.) {
          float jaw=(1.-smoothstep(0.,40.,abs(a.x)))*(1.-smoothstep(-16.,0.,a.y+features.y));
          transformed.y-=jaw*expression.w*(.011+.006*reaction.x);
          transformed.z-=jaw*expression.w*.004;
        }
        if(style.y>.5 && trim.w==0. && abs(p0.x)>314. && p0.y<825.) {
          // Curl individual gloves around vertical torch or club handles.
          // Keep the thumb at the opposite side of the handle.
          float finger=clamp((825.-p0.y)*.0125,0.,1.);
          float curled=(p0.x<0.?grip.x:grip.y)*smoothstep(330.,350.,abs(p0.x));
          float radius=.029+clamp((abs(p0.x)-(p0.x<0.?365.:385.))*.001,-.009,.009);
          float arc=finger*2.61;
          transformed.x-=sign(p0.x)*mix(finger*finger*(.018+.018*max(0.,expression.z)),radius*(1.-cos(arc)),curled);
          transformed.y+=mix(finger*finger*.012,finger*.08-radius*sin(arc),curled);
        }
      `,
      )
    shader.fragmentShader =
      common +
      'uniform vec3 coat, portrait; uniform sampler2D faces;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec3 a=p0-origin.xyz;
        vec3 c=diffuseColor.rgb;
        float value=dot(c,vec3(.25,.64,.11));
        float portraitMix=0., iris=0.;
        float sleeve=step(230.,abs(p0.x));
        float cloth=(1.-smoothstep(-175.,-145.,a.y))*smoothstep(style.x*1000.-23.,style.x*1000.,p0.y+52.*sleeve);
        float skin=smoothstep(-178.,-128.,a.y)*smoothstep(.035,.18,value);
        vec3 thread=coat*(value+.43*sqrt(value));
        // Retain skin colour down to the shirt, plus the white collars of
        // business outfits. Never tint palms when changing jackets.
        float bib=(1.-smoothstep(48.,93.,abs(p0.x)))*smoothstep(-241.,-155.,a.y);
        cloth*=(1.-smoothstep(.025,.075,c.r-c.g)*bib);
        thread=mix(thread,c,bib*.94);
        if(p0.y<853. && abs(p0.x)>260.) cloth=0.;
        if(style.y>.5) {
          // Follow the actual lapel and jacket UV seams. Bind-space height
          // thresholds alone clip the neck, folded shirt and jacket tails.
          vec2 texel=vMapUv*2048.;
          float upper=max(step(955.,texel.x)*smoothstep(815.,834.,p0.y),max(sleeve,smoothstep(871.,924.,p0.y)));
          float width=clamp((p0.y-1040.)*.248,0.,70.);
          float shirt=step(26.,p0.z)*(1.-smoothstep(width-2.,width+2.,abs(p0.x))) * step(1050.,p0.y);
          float collar=smoothstep(63.,79.,abs(p0.x))*(1.-smoothstep(1487.,1511.,p0.y));
          float neck=max(smoothstep(1452.,1470.,p0.y),step(1350.,p0.y)*smoothstep(.018,.059,c.r-c.g))*(1.-collar);
          cloth=upper*(1.-neck);
          if(abs(p0.x)<245. && p0.y<940.) c=vec3(.069,.072,.105)*(.16+value*2.);
          float stripe=pow(max(0.,cos(.472*p0.x+.11*p0.z)),10.);
          thread=coat*(.12+value*1.84)*(.97+.085*stripe+.038*cos(1.68*p0.y));
          thread=mix(thread,vec3(.99,.953,.894)*(.22+.78*value),shirt);
          thread=mix(thread,vec3(.035,.022,.031),(1.-smoothstep(839.,842.,p0.y))*(1.-sleeve));
          if(abs(p0.x)>270. && p0.y<917.) {
            thread=vec3(.021,.015,.041);
            if(abs(p0.y-901.)<4.) thread=vec3(.72,.408,.063);
            if(p0.y<859.) { c=vec3(1.,.935,.766)*(.35+.96*value); cloth=0.; }
          }
        }
        diffuseColor.rgb=mix(c,thread,cloth);
        if(a.y>-134. && a.z>-48. && trim.w==0.) {
          float nearFront=smoothstep(-46.,-24.,a.z);
          float radius=length(a.xy*vec2(.95,.58));
          float cheek=(1.-smoothstep(46.,71.,radius))*nearFront;
          cheek*=(1.-smoothstep(features.y+18.,features.y+38.,-a.y))*(1.-smoothstep(32.,56.,a.y));
          portraitMix=cheek*max(1.-smoothstep(.79,1.,max(abs(a.x)/54.,a.y/37.)),smoothstep(.024,.215,value));
          vec2 q=a.xy;
          float dx=abs(q.x)-origin.w;
          float lid=expression.x*(1.-smoothstep(14.,21.,abs(dx)));
          float h=q.y+.85-.004*dx*dx;
          float eye=(1.-smoothstep(8.,15.,abs(h)))*(1.-smoothstep(13.,19.,abs(dx)));
          // Bind-space offsets in mm. Move the brow independently of the
          // eyelid, so a surprised stare can relax into a one-sided squint.
          float brow=smoothstep(3.,12.,h)*(1.-smoothstep(21.,33.,h))*(1.-smoothstep(12.,25.,abs(dx)));
          q.y-=brow*(6.4*reaction.x+sign(q.x)*reaction.y*4.3-.13*dx*reaction.z);
          float height=(h+2.*lid)/max(.037,(1.-lid*.996)*(1.+.46*reaction.x));
          iris=eye*(1.-smoothstep(5.,12.,abs(dx)))*(1.-smoothstep(2.,6.,abs(height)));
          q.y+=eye*(clamp(height,-10.,10.)-h);
          q.x-=iris*(3.3*expression.y-sign(q.x)*reaction.z*2.55);
          q.y-=iris*reaction.z*1.83;
          float mouth=q.y+features.y;
          float labial=1.-smoothstep(6.,18.,abs(mouth));
          float corner=smoothstep(4.,24.,abs(q.x));
          q.y+=labial*(1.36-6.9*corner)*expression.z;
          q.y+=expression.w*labial*clamp(-mouth*1.6,0.,8.);
          vec2 sampleAt=portrait.xy+vec2(q.x*portrait.z,min(-q.y,features.x)*features.z+max(0.,-q.y-features.x)*features.w);
          vec2 frame=vec2(textureSize(faces,0)), tile=frame/vec2(3.,4.);
          vec2 uvHead=clamp(sampleAt,tile*style.zw+3.,tile*(style.zw+1.)-3.)/frame;
          vec3 look=texture2D(faces,uvHead,-.85).rgb;
          look*=1.-.66*exp(-abs(h+2.)*1.5)*eye*lid;
          float blush=1.-smoothstep(4.,24.,length(vec2(dx+2.,a.y+24.)));
          look*=vec3(1.,1.-.31*reaction.w*blush,1.-.19*reaction.w*blush);
          float lipHeight=mouth+4.*expression.w-5.8*corner*expression.z;
          float lips=length(vec2(q.x/(21.+4.*expression.z-6.*reaction.x),lipHeight/max(.25,8.2*expression.w)));
          float opening=(1.-smoothstep(.74,1.,lips))*smoothstep(.04,.47,expression.w);
          vec3 inner=mix(vec3(.023,.004,.008),vec3(.28,.048,.06),smoothstep(0.,7.,-lipHeight));
          float grin=smoothstep(.25,.68,expression.z)*smoothstep(-1.,1.4,lipHeight+1.);
          look=mix(look,mix(inner,vec3(.75,.69,.59),grin),opening);
          // Keep eyelid, iris and lip detail through the temporal resolve.
          look=max(vec3(0.),(look-.28)*1.12+.28);
          diffuseColor.rgb=mix(diffuseColor.rgb,look*vec3(.93,.905,.90),portraitMix);
        }
        if(trim.w>0.) diffuseColor.rgb=trim.rgb;
        // Lower the contrast behind the stage without muting the spotlight
        // or the warm reflections on the performer.
        float farCrowd = smoothstep(6.,10.8,vViewPosition.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.55,.66)+vec3(.016,.012,.026),farCrowd);
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        roughnessFactor=trim.w>0.?trim.w:mix(mix(.78,.62,style.y),.52,skin);
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor*=mix(1.,texelRoughness.g*1.16,1.-skin*.78);
        #endif
        roughnessFactor=mix(roughnessFactor,.23,iris*portraitMix);
        metalnessFactor=trim.w>0.&&trim.w<=.32?.67:0.;
      `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.71,.5)*(.033+.098*skin);
        reflectedLight.indirectSpecular+=rim*(.027*cloth+.045*skin)*vec3(.98,.9,.81);
      `,
        )
  }
  mesh.material = mat
  return { expression, reaction, grip, coat }
}
