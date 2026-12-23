import * as T from 'three'

// Dimensions in centimetres for the reference myna, scaled separately by species and age.
// Thoracic lofts encode sternum, mantle, nape and rump. Individual feather strips are
// parameterized in two spaces: folded against the flank, and extended in the air.
export const species = [
  //            size, aspect, width, bill, hz, speed
  { name: '家八哥', size: 1, span: 1, girth: 1, bill: 1, beat: 6.4, speed: 8.7 },
  {
    name: '白尾八哥',
    size: 0.99,
    span: 1,
    girth: 0.98,
    bill: 0.96,
    beat: 6.8,
    speed: 9.2,
  },
  {
    name: '樹麻雀',
    size: 0.56,
    span: 0.96,
    girth: 1.14,
    bill: 0.56,
    beat: 13,
    speed: 10.2,
  },
  {
    name: '野鴿',
    size: 1.28,
    span: 1.36,
    girth: 1.13,
    bill: 0.64,
    beat: 5.7,
    speed: 11.5,
  },
  {
    name: '珠頸斑鳩',
    size: 1.14,
    span: 1.06,
    girth: 0.94,
    bill: 0.71,
    beat: 7.3,
    speed: 9.2,
  },
  { name: '白頭翁', size: 0.74, span: 1, girth: 0.99, bill: 0.72, beat: 8.6, speed: 8.3 },
]
const colors = [
  // mantle, breast, hood, coverts, primaries, tail, beak, feet, iris
  [0x68503d, 0x84634a, 0x22232a, 0x584435, 0x26242a, 0x30292b, 0xffb70d, 0xf6ab1e, 0xc28135],
  [0x22272f, 0x38383d, 0x161a21, 0x242934, 0x1a1b23, 0x23242b, 0xf5b420, 0xf5a12b, 0xf1b62a],
  [0x915c36, 0xdbc9ad, 0xa0572f, 0x875432, 0x503d33, 0x5f4736, 0x352629, 0xb46e53, 0x452b20],
  [0x77818d, 0x6a6b79, 0x4b5362, 0x9ba3ac, 0x373d4c, 0x4a5364, 0x372939, 0xc94e63, 0xe97b27],
  [0x9f806b, 0xc89781, 0xa49898, 0x957460, 0x655554, 0x6d5754, 0x453839, 0xc65c59, 0xb63c2a],
  [0x6c723c, 0xd6dbb9, 0x262328, 0x696e30, 0x454832, 0x514d35, 0x292226, 0x4e4041, 0x493126],
]
type P = [number, number, number]
type Ring = [number, number, number, number]
const ivory = 0xeeeade,
  charcoal = 0x211e20,
  pi = Math.PI
export function makeBird(s: number, lod: number) {
  const sp = species[s],
    [mantle, chest, head, cover, primary, tail, bill, foot, iris] = colors[s]
  const fine = lod === 0,
    far = lod === 2,
    detail = !far
  const pos: number[] = [],
    rest: number[] = [],
    col: number[] = [],
    index: number[] = [],
    bone: number[] = []
  const color = new T.Color()
  // Species proportions. A long-backed dove and a stout sparrow should remain
  // distinct when silhouetted. The bill and globe coordinates share the skull frame.
  const skull = [1, 0.98, 1.103, 0.925, 0.912, 0.998][s],
    nape = [0, 0.13, -0.49, 0.73, 0.26, 0.03][s]
  const leg = [0, -0.11, -1.57, -0.78, -0.83, -1.07][s],
    sternum = [1, 1, 1.06, 1.07, 0.96, 0.98][s]
  const length = [1, 1, 0.928, 1.048, 1.09, 0.967][s]
  const offset = [0, -0.1, 0.42, 0.28, -0.26, 0.05][s]
  const form: number[] = []
  function anatomy(p: P, j: number): P {
    const [x, y, z] = p
    if (j === 1 || j === 4)
      return [x * skull, leg + nape + 5.2 + (y - 5.2) * skull, offset - 5.86 + (z + 5.86) * skull]
    if (Math.abs(j) === 3) return [x, y + leg * Math.max(0, (y + 10) / 7), z]
    if (j === 0) return [x, y * sternum + leg, z * length]
    return [x, y + leg, z * length]
  }
  function vertex(p: P, c: number, shade: number, joint: number, open = p) {
    const i = bone.length
    pos.push(...anatomy(p, joint))
    rest.push(...anatomy(open, joint))
    bone.push(joint)
    form.push([-0.12, 0.02, -0.22, 1.08, 0.23, -0.01][s], leg)
    color.setHex(c).multiplyScalar(shade)
    col.push(color.r, color.g, color.b)
    return i
  }
  function quad(a: number, b: number, c: number, d: number, reverse = false) {
    if (reverse) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  function loft(
    rows: Ring[],
    n: number,
    joint: number,
    tint: (i: number, sn: number, cs: number) => number,
    x = 0,
    f = 1,
  ) {
    const base = bone.length
    for (let i = 0; i < rows.length; i++) {
      const [z, y, w, h] = rows[i]
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * pi) / n,
          cs = Math.cos(a),
          sn = Math.sin(a),
          k = i * n + j + base,
          l = i * n + ((j + 1) % n) + base
        vertex([x + w * cs, y + h * sn, z], tint(i, sn, cs), f * (0.92 + 0.08 * sn), joint)
        if (i) quad(k - n, l - n, l, k)
      }
    }
  }
  // Joint 0 trunk • 1 neck • 2 / -2 remiges • 3 / -3 legs • 4 eye
  const w = sp.girth,
    n = fine ? 22 : far ? 6 : 10
  const rows: Ring[] = [
    [-7.93, 1.69, 0.07, 0.07],
    [-7.52, 1.17, 1.72 * w, 2.17],
    [-6.79, 0.87, 2.52 * w, 3.38],
    [-5.53, 0.61, 3.18 * w, 4.36],
    [-3.52, 0.36, 3.72 * w, 4.89],
    [-1.08, 0.02, 3.91 * w, 4.85],
    [1.27, -0.22, 3.62 * w, 4.34],
    [3.4, -0.42, 3.14 * w, 3.61],
    [5.12, -0.47, 2.58 * w, 2.89],
    [6.91, -0.57, 1.86, 1.88],
    [8.91, -0.81, 0.37, 0.29],
  ]
  const profile = fine
    ? rows
    : far
      ? [rows[0], rows[3], rows[5], rows[8], rows[10]]
      : [rows[0], rows[2], rows[3], rows[5], rows[7], rows[8], rows[10]]
  loft(profile, n, 0, (i, y) => {
    const z = profile[i][0]
    if (z <= -5.5) {
      if (s < 2 && y > -0.27 - (z < -7.4 ? 0.21 : 0)) return head
      if (s === 3) return y > -0.31 ? 0x305450 : 0x664a60
      if (s === 2 && y > 0.09) return charcoal
    }
    if (z > 5 && y < -0.44 && s < 2) return s === 1 ? ivory : 0xccbc9e
    if (y < -0.69 && (s === 2 || s === 5 || s === 4)) return s === 4 ? 0xdfc1ab : 0xede4cc
    return y < 0.12 ? chest : mantle
  })
  const hRows: Ring[] = [
    [-9.14, 5.28, 0.04, 0.04],
    [-8.86, 5.41, 1.36, 1.38],
    [-8.23, 5.31, 2.04, 2.44],
    [-7.42, 5.27, 2.59, 3.02],
    [-6.28, 5.04, 2.88, 3.54],
    [-5.13, 4.96, 2.876, 3.63],
    [-4.11, 4.79, 2.68, 3.46],
    [-3.29, 4.42, 2.29, 2.98],
    [-2.47, 4.02, 1.48, 2.12],
    [-1.69, 3.42, 0.13, 0.19],
  ]
  const skullProfile = fine
    ? hRows
    : far
      ? [hRows[0], hRows[3], hRows[6], hRows[9]]
      : [hRows[0], hRows[2], hRows[4], hRows[6], hRows[8], hRows[9]]
  loft(skullProfile, n, 1, (i, y) => {
    const z = skullProfile[i][0]
    if (s === 2) return y > 0.22 ? head : z < -8.2 || y < -0.73 ? charcoal : ivory
    if (s === 5) return y < -0.12 || (y > 0.41 && z > -5.9) ? ivory : head
    if (s === 4 && z > -5.12 && y < 0.28) return charcoal
    if (s === 3 && y < -0.54) return 0x305952
    return head
  })
  // The neck changes length while feeding. Each cross-section has a different
  // weight shared by the skull and torso joints, preserving the connected profile.
  if (detail) {
    const sections = fine ? 6 : 3,
      k = bone.length
    for (let i = 0; i < sections; i++) {
      const t = i / (sections - 1)
      for (let j = 0; j < n; j++) {
        const ang = (j * 2 * pi) / n,
          a = Math.sin(ang),
          x = Math.cos(ang)
        const width = (3.33 - 0.94 * t) * w,
          depth = 3.31 - 1.03 * t
        const color =
          s === 3
            ? t < 0.23
              ? 0x614153
              : a > 0
                ? 0x37554d
                : 0x425863
            : s === 4
              ? t > 0.31 && a > 0.02
                ? charcoal
                : chest
              : s === 5 || s === 2
                ? a < -0.43
                  ? s === 2
                    ? charcoal
                    : ivory
                  : mantle
                : t < 0.21 && a > 0.17
                  ? mantle
                  : head
        const first = k + i * n + j,
          next = k + i * n + ((j + 1) % n)
        vertex(
          [x * width, 0.11 + t * (5.1 + nape), -4.25 - t * (1.39 - offset) + depth * a],
          color,
          0.88 + 0.06 * a,
          10 + t,
        )
        if (i) quad(first - n, first, next, next - n)
      }
    }
  }
  const tip = -8.6 - 3.65 * sp.bill,
    bh = 5.16
  const beak: Ring[] = [
    [tip, bh - 0.41, 0.026, 0.052],
    [tip + 0.39, bh - 0.23, 0.29, 0.24],
    [tip + (tip + 8) * -0.53, bh - 0.099, 0.67, 0.54],
    [-8.76, bh, 0.99, s === 2 ? 1.09 : 0.93],
    [-7.98, bh, 1.15, 0.81],
  ]
  loft(
    fine ? beak : beak.filter((_, i) => i !== 1),
    fine ? 12 : far ? 4 : 6,
    1,
    (i, y) => (s === 3 && y > 0.29 && i > 1 ? ivory : bill),
    0,
    0.98,
  )
  function oval(
    side: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    len: number,
    c: number,
    joint = 1,
  ) {
    loft(
      [
        [z - len, y, 0.01, 0.01],
        [z - len * 0.48, y, w * 0.85, h * 0.82],
        [z, y, w, h],
        [z + len * 0.48, y, w * 0.85, h * 0.82],
        [z + len, y, 0.01, 0.01],
      ],
      fine ? 8 : 5,
      joint,
      () => c,
      side * x,
    )
  }
  function stalk(a: P, b: P, r: number, r2: number, c: number, joint: number) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const d = new T.Vector3(1, 0, 0).cross(v).normalize(),
      e = v.cross(d)
    const k = bone.length,
      m = fine ? 5 : 3
    for (let j = 0; j < m; j++) {
      const angle = (2 * pi * j) / m,
        dx = d.x * Math.cos(angle) + e.x * Math.sin(angle),
        dy = d.y * Math.cos(angle) + e.y * Math.sin(angle),
        dz = d.z * Math.cos(angle) + e.z * Math.sin(angle)
      vertex([a[0] + dx * r, a[1] + dy * r, a[2] + dz * r], c, 1, joint)
      vertex([b[0] + dx * r2, b[1] + dy * r2, b[2] + dz * r2], c, 0.87, joint)
      const u = k + j * 2,
        v = k + ((j + 1) % m) * 2
      quad(u, v, v + 1, u + 1)
    }
  }
  if (fine && s === 1)
    for (let j = -2; j <= 2; j++)
      stalk([j * 0.34, 7.1, -7.3], [j * 0.56, 9.15 - 0.27 * Math.abs(j), -8.55], 0.53, 0.025, head, 1)
  for (const side of [-1, 1]) {
    if (detail) {
      if (s === 0) {
        // Bare orbital skin, with the characteristic tapered extension behind the eye.
        const edge: P[] = [
          [2.17, 5.4, -8.19],
          [2.38, 6.35, -7.8],
          [2.72, 6.85, -6.45],
          [3.04, 6.39, -5.55],
          [2.85, 6.43, -4.12],
          [2.96, 5.7, -5.13],
          [2.91, 5.12, -4.71],
          [2.92, 5.3, -5.9],
          [2.59, 5.2, -7.44],
        ]
        const k = vertex([3.03 * side, 5.97, -6.44], 0xffbd13, 1, 1)
        for (let j = 0; j < edge.length; j++) {
          const p = edge[j]
          vertex([p[0] * side, p[1], p[2]], 0xffb714, 1, 1)
          const a = k + 1 + j,
            b = k + 1 + ((j + 1) % edge.length)
          if (side > 0) index.push(k, a, b)
          else index.push(k, b, a)
        }
      }
      if (s === 2) oval(side, 2.84, 4.83, -5.22, 0.17, 0.56, 0.62, charcoal)
      if (fine && s === 4)
        for (let i = 0; i < 8; i++)
          oval(
            side,
            2.91 - (i % 4) * 0.15,
            4.26 + Math.floor(i / 4) * 0.49,
            -4.99 + (i % 4) * 0.45,
            0.18,
            0.119,
            0.15,
            ivory,
          )
      oval(side, 2.73, bh + 0.75, -6.91, 0.41, 0.52, 0.57, fine ? 0x1c1820 : 0x0b0910, 4)
      if (fine) {
        oval(side, 3.065, bh + 0.75, -6.91, 0.135, 0.405, 0.425, iris, 4)
        oval(side, 3.17, bh + 0.75, -6.91, 0.1, 0.304, 0.322, 0x090910, 4)
        oval(side, 3.26, bh + 0.92, -7.06, 0.074, 0.104, 0.104, 0xffffff, 4)
        stalk(
          [0.87 * side, bh - 0.21, -8.73],
          [0.14 * side, bh - 0.32, tip + 0.05],
          0.064,
          0.026,
          0x764221,
          1,
        )
        oval(side, 0.824, bh + 0.35, -8.83, 0.053, 0.097, 0.24, 0x49321b)
      }
    }
    const hip: P = [side * 1.24, -2.81, -0.89],
      hock: P = [side * 1.46, -6.7, 0.97],
      claw: P = [side * 1.58, -9.82, -1.09]
    if (fine) {
      const shin: P = [side * 1.43, -5.48, 0.39]
      stalk(hip, shin, 1.32, 0.814, chest, 3 * side)
      stalk(shin, hock, 0.814, 0.32, chest, 3 * side)
      for (let i = 0; i < 6; i++) {
        const v = i / 6,
          vv = v + 0.085
        const a: P = [hock[0], hock[1] - 3.12 * v, hock[2] - 2.06 * v]
        const b: P = [hock[0], hock[1] - 3.12 * vv, hock[2] - 2.06 * vv]
        stalk(a, b, 0.241 - 0.049 * v, 0.241 - 0.049 * v, foot, side * 3)
      }
    } else stalk(hip, hock, 1.18, 0.29, chest, 3 * side)
    stalk(hock, claw, 0.229, 0.157, foot, 3 * side)
    if (detail)
      for (let j = 0; j < (fine ? 4 : 1); j++) {
        const toe: P = [claw[0] + [0, -1.42, 1.27, 0.18][j], -9.97, [-3.7, -2.52, -2.45, 0.9][j]]
        stalk(claw, toe, 0.158, 0.059, foot, 3 * side)
        if (fine)
          stalk(toe, [toe[0], -10, toe[2] + (j === 3 ? 0.32 : -0.33)], 0.084, 0.013, 0x49352c, 3 * side)
      }
    // Mantle to wrist and overlapping pennaceous coverts. The profile narrows to
    // separate flexible fingers at the outer primaries.
    function wingVertex(u: number, v: number, h: number, c: number, shade: number) {
      const arc = Math.sin(pi * v)
      const shoulder = 0.67 + 0.33 * Math.sin(Math.min(1, u * 2.3) * pi)
      const x =
        side *
        (w * (3.24 + 0.18 * Math.sin(u * pi * 1.82) - 2.22 * u * u) + (0.86 * arc + h) * (1 - 0.58 * u))
      const y = 0.74 + (0.5 - v) * (6.69 - 4.39 * u) * shoulder - 2.18 * u * u
      const z = -4.92 + 14.78 * u + 1.24 * v
      const open: P = [
        side * (1.91 + 21.8 * u * sp.span),
        1.84 + 0.74 * arc - 0.31 * v + h,
        -3.75 - 2.42 * Math.sin(3.61 * u) + 10.6 * v * (1 - 0.39 * u),
      ]
      return vertex([x, y, z], c, shade, side * 2, open)
    }
    const U = fine ? 13 : far ? 4 : 7,
      V = fine ? 5 : far ? 2 : 3
    function wingColor(u: number, v: number) {
      if (s < 2 && u > 0.57 && u < 0.83 && v > 0.21 && v < 0.71) return ivory
      if (s === 3 && ((u > 0.42 && u < 0.49) || (u > 0.61 && u < 0.69)) && v > 0.11) return primary
      if (s === 2 && v > 0.76) return 0x48332b
      if (s === 4 && v > 0.57) return 0x785a4e
      return u > 0.72 || v > 0.76 ? primary : cover
    }
    for (let i = 0; i <= U; i++)
      for (let j = 0; j <= V; j++) {
        const u = (0.935 * i) / U,
          v = (0.035 + (0.859 * j) / V) * (1 - 0.59 * u ** 5)
        const k = wingVertex(u, v, 0, wingColor(u, v), 0.69 + 0.16 * Math.sin(pi * v))
        if (i && j) quad(k - V - 2, k - V - 1, k, k - 1, side < 0)
      }
    // Skewed, smoothly tapered primaries, median coverts, greater coverts.
    const strips = (count: number, layer: number) => {
      for (let i = 0; i < count; i++) {
        const q = (i + 0.5) / count,
          start = 0.05 + q * 0.62,
          end = q * (0.953 - 0.084 * layer) + 0.045,
          endV = 0.98 - 0.6 * q ** 6
        const r = fine ? 5 : far ? 1 : 2,
          rows = fine ? 3 : 2
        for (let j = 0; j <= r; j++) {
          const a = fine ? [0, 0.31, 0.62, 0.84, 0.963, 1][j] : j / r
          const v = (0.03 + 0.04 * layer) * (1 - a) + a * (endV * (1 - 0.28 * layer))
          const u = start * (1 - a) + end * a
          const ww = (0.65 / count) * (j === r ? 0.41 : j === 0 ? 0.68 : 1)
          let c = wingColor(u, v)
          if (s === 2 && layer > 0) c = a > 0.96 ? 0xe8c48c : i % 3 === 0 ? 0x49322b : 0x835633
          if (s === 4 && layer > 0) c = a > 0.94 ? 0xbd9b7a : i % 2 ? 0x946d5c : 0x785949
          if (s === 5 && a > 0.94 && layer > 0) c = 0x88905a
          for (let l = 0; l < rows; l++) {
            const center = l / (rows - 1) - 0.5
            const shade =
              (0.76 + 0.24 * a - (0.09 * (i % 3)) / 3) * (l === 0 ? 0.72 : l === rows - 1 ? 0.96 : 1.17)
            const k = wingVertex(
              u + 2 * center * ww,
              v + center * 0.023,
              0.129 + layer * 0.106 + 0.068 * (1 - 2 * Math.abs(center)) + 0.038 * a,
              c,
              shade,
            )
            if (j && l) quad(k - rows - 1, k - rows, k, k - 1, side > 0)
          }
        }
      }
    }
    strips(fine ? 15 : far ? 6 : 10, 0)
    if (fine) {
      strips(13, 1)
      strips(10, 2)
    } else if (detail) strips(7, 1)
  }
  // Tail fan, with white terminal band on mynas and outside dove rectrices.
  const count = fine ? 10 : far ? 3 : 6
  for (let i = 0; i < count; i++) {
    const q = ((i + 0.5) / count) * 2 - 1,
      end = (s === 4 ? 16.52 : s === 5 ? 16.28 : s === 2 ? 15.57 : 14.42) - Math.abs(q) * 1.3
    const m = fine ? 6 : 4
    for (let j = 0; j < m; j++)
      for (let l = 0; l < 2; l++) {
        const a = fine ? [0, 0.5, 0.79, 0.85, 0.965, 1][j] : [0, 0.72, 0.87, 1][j]
        const dx = ((l * 2 - 1) * (j === m - 1 ? 0.62 : 1) * 3.29) / count
        let c = (s < 2 && a > 0.8) || (s === 4 && Math.abs(q) > 0.52 && a > 0.95) ? ivory : tail
        if (s === 3 && a > 0.72) c = 0x2c2c39
        const k = vertex(
          [
            q * (1.54 + 0.85 * a) + dx,
            0.75 - (s === 2 ? 1.01 : 2.51) * a - 0.29 * q * q,
            5.1 + (end - 5.1) * a,
          ],
          c,
          l ? 0.76 : 1,
          5,
        )
        if (j && l) quad(k - 3, k - 2, k, k - 1)
      }
  }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(rest, 3))
  g.computeVertexNormals()
  g.setAttribute('wingNormal', g.getAttribute('normal').clone())
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  g.setAttribute('wingRest', new T.Float32BufferAttribute(rest, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setAttribute('form', new T.Float32BufferAttribute(form, 2))
  g.setAttribute('joint', new T.Float32BufferAttribute(bone, 1))
  return g
}
