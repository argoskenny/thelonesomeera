import * as T from 'three'
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const color = (n: number, gain = 1) => new T.Color(n).multiplyScalar(gain)
export const tau = Math.PI * 2
export const { sin, cos, abs, sqrt, pow, max, min } = Math
export const sat = (t: number) => max(0, min(1, t))
export const smooth = (t: number) => {
  const a = sat(t)
  return a * a * (3 - 2 * a)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export type V = T.Vector3
export type C = T.Color
export type Skin = number | ((p: V) => [number, number, number])
export type Profile = [number, number, number, number?, number?, number?]
export type Line = [number, number, number, number?]
export const blend =
  (a: number, b: number, low: number, high: number): Exclude<Skin, number> =>
  (p) => [a, b, smooth((p.y - low) / (high - low))]

// Coordinates are in the skeleton's common bind space. Contour rings are
// stitched without duplicate seam vertices, so a winding fold in a shirt,
// cheek, shoe or umbrella has a continuous normal in the final mesh.
export class Forms {
  surface = 0
  surfaces: number[] = []
  pos: number[] = []
  tint: number[] = []
  faces: number[] = []
  joints: number[] = []
  weights: number[] = []
  skin: Skin = 0
  get size() {
    return this.pos.length / 3
  }
  point(p: V, c: C, light = 1) {
    this.surfaces.push(this.surface)
    this.pos.push(p.x, p.y, p.z)
    this.tint.push(c.r * light, c.g * light, c.b * light)
    if (typeof this.skin === 'number') {
      this.joints.push(this.skin, 0, 0, 0)
      this.weights.push(1, 0, 0, 0)
    } else {
      const [a, b, t] = this.skin(p)
      this.joints.push(a, b, 0, 0)
      this.weights.push(1 - t, t, 0, 0)
    }
  }
  stitch(n: number) {
    const k = this.size - 2 * n
    for (let i = 0; i < n; i++) {
      const a = k + i,
        b = k + ((i + 1) % n)
      this.faces.push(a, b, b + n, a, b + n, a + n)
    }
  }
  rings(rows: Profile[], c: C, n = 16, edit?: (p: V, a: number, j: number) => number) {
    const p = v()
    rows.forEach(([y, w, d, z = 0, x = 0, lum = 1], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n
        p.set(x + w * sin(a), y, z + d * cos(a))
        const gain = edit ? edit(p, a, j) : 1
        this.point(p, c, lum * gain)
      }
      if (j) this.stitch(n)
    })
  }
  oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: C,
    n = 10,
    m = 6,
    turn = 0,
  ) {
    const rows: Profile[] = []
    for (let j = 0; j <= m; j++) {
      const a = Math.PI * (j / m - 0.5)
      rows.push([y + h * sin(a), w * cos(a), d * cos(a), z, x, 0.91 + 0.09 * sin(a)])
    }
    this.rings(
      rows,
      c,
      n,
      turn
        ? (p) => {
            const dx = p.x - x,
              dz = p.z - z
            p.x = x + dx * cos(turn) + dz * sin(turn)
            p.z = z + dz * cos(turn) - dx * sin(turn)
            return 1
          }
        : undefined,
    )
  }
  pipe(rows: Line[], radius: number, c: C, n = 6) {
    const pts = rows.map((r) => v(r[0], r[1], r[2]))
    const u = v(),
      b = v(),
      d = v(),
      p = v()
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j][3] ?? radius
      d.subVectors(pts[min(rows.length - 1, j + 1)], pts[max(0, j - 1)]).normalize()
      if (!j) u.set(abs(d.x) < 0.85 ? 1 : 0, 0, abs(d.x) < 0.85 ? 0 : 1)
      b.crossVectors(d, u).normalize()
      u.crossVectors(b, d).normalize()
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        p.copy(pts[j])
          .addScaledVector(u, r * cos(a))
          .addScaledVector(b, r * sin(a))
        this.point(p, c)
      }
      if (j) this.stitch(n)
    }
  }
  mesh(skinned = true) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    if (skinned) {
      g.setAttribute('surface', new T.Uint8BufferAttribute(this.surfaces, 1))
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    }
    g.computeBoundingSphere()
    return g
  }
}
export type PersonKind = 'walker' | 'runner' | 'student' | 'umbrella'
export interface Outfit {
  kind: PersonKind
  index: number
  longHair: boolean
  specs: boolean
  skin: C
  hair: C
  shirt: C
  pants: C
  accent: C
  bag: C
  cap: C
  stature: number
  width: number
}
export function style(i: number, kind: PersonKind): Outfit {
  const n = Math.abs(i)
  const choose = (p: number[], k = 1) => color(p[(n * k) % p.length])
  const runner = kind === 'runner',
    student = kind === 'student',
    shade = kind === 'umbrella'
  const longHair = shade ? n % 3 !== 2 : student ? n % 3 !== 2 : runner ? n % 3 === 0 : n % 3 === 2
  return {
    kind,
    index: n,
    longHair,
    specs: !runner && (student ? n % 3 !== 2 : n % 3 === 1),
    skin: choose([0xd19974, 0xeab68e, 0xbc8661, 0xe7ae88, 0xd9a481, 0xc98e68, 0xeebd9d], 3),
    hair: choose([0x241e1a, 0x382921, 0x161718, 0x2e2422, 0x383333], 3),
    shirt: student
      ? choose([0xf1eee3, 0xbcd8e4, 0xe9eae2])
      : runner
        ? choose([0x226f85, 0xdb6945, 0x3e658a, 0x14796d, 0xa44451])
        : shade
          ? choose([0xe6cf9d, 0xf4eee3, 0xc19586, 0xb7d5c9, 0xe4d1bf])
          : choose([0xbf9163, 0x47766d, 0x8ca7b9, 0xb66645, 0x335667, 0xc9bdaa, 0x99b0a6], 2),
    pants: student
      ? color(0x24384a)
      : choose([0x283342, 0x434240, 0x283c49, 0x3b4145, 0x54473c], 3),
    accent: choose([0xf1b058, 0xe5e1d4, 0xcade8c, 0xf4b990, 0x7ed0c0, 0xeee4ce]),
    bag: choose([0x364a4d, 0xab603e, 0x444556, 0x9c6c45, 0x6a7357]),
    cap: choose([0xb84c35, 0xe7e3d4, 0x29334a, 0x426695, 0x58746e]),
    stature: (longHair ? 0.973 : 1.006) + ((n * 37) % 7) * 0.007,
    width: (longHair ? 0.939 : 1.015) + ((n * 19) % 5) * 0.014,
  }
}
