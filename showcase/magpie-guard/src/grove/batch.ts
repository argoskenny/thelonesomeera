import * as T from 'three'
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const tau = Math.PI * 2
export const up = vec(0, 1, 0)
export const dir = (a: number, r = 1, h = 0) => vec(Math.cos(a) * r, h, Math.sin(a) * r)
export const offset = (p: T.Vector3, a: number, r: number, h = 0) => dir(a, r, h).add(p)
export const rgb = (hex: number | string, bright = 1) => new T.Color(hex).multiplyScalar(bright)
export const seedRng = (seed: number) => () =>
  ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
export type V = T.Vector3
export type C = T.Color
export type Section = [V, number, number?]
const u = vec(),
  v = vec(),
  axis = vec(),
  normal = vec(),
  pt = vec(),
  shade = new T.Color()
// Coarse and detailed meshes share all vertex attributes. The optional second
// index omits root filaments and secondary sprays and simplifies axial sweeps.
export class Batch {
  curved = false
  solid?: (points: Section[], flute: number) => void
  pos: number[] = []
  uv: number[] = []
  norm: number[] = []
  tint: number[] = []
  wind: number[] = []
  hi: number[] = []
  lo: number[] = []
  vert(p: V, n: V, c: C, x = 0, y = 0, flex = 0) {
    this.pos.push(p.x, p.y, p.z)
    this.norm.push(n.x, n.y, n.z)
    this.uv.push(x, y)
    this.tint.push(c.r, c.g, c.b)
    this.wind.push(flex)
  }
  quad(a: number, b: number, c: number, d: number, detail = false) {
    this.hi.push(a, b, d, b, c, d)
    if (!detail) this.lo.push(a, b, d, b, c, d)
  }
  geom(flex = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (flex) g.setAttribute('flutter', new T.Float32BufferAttribute(this.wind, 1))
    g.setIndex(this.hi)
    g.computeBoundingSphere()
    return g
  }
  // Parallel transport of the ring tangent prevents the bark from twisting at
  // the elbow of a limb. The third value at each ring controls cavity light.
  sweep(nodes: Section[], sides: number, c: C, flute = 0, detail = false) {
    if (this.curved && nodes.length >= 3 && sides >= 5) {
      const curve = new T.CatmullRomCurve3(nodes.map((s) => s[0]))
      const rings: Section[] = []
      for (let i = 0; i < nodes.length - 1; i++) {
        const [, r0, l0 = 1] = nodes[i],
          [, r1, l1 = 1] = nodes[i + 1]
        for (let j = 0; j < 3; j++) {
          const q = j / 3
          const mid = curve.getPoint((i + q) / (nodes.length - 1))
          const r = r0 * (1 - q) + r1 * q
          const recess = 1 + 0.046 * Math.sin(mid.y * 5 + mid.x * 8.1)
          rings.push([mid, r * recess, (l0 * (1 - q) + l1 * q) * recess])
        }
      }
      rings.push(nodes[nodes.length - 1])
      nodes = rings
    }
    this.solid?.(nodes, flute)
    const repeats = Math.max(1, Math.round((tau * nodes[0][1]) / 1.45))
    const offset = this.wind.length,
      last = nodes.length - 1
    const fu = (nodes[0][0].x * 1.81) % 1,
      fv = (nodes[0][0].z * 0.74) % 1
    let dist = 0
    for (let j = 0; j <= last; j++) {
      const [center, r, light = 1] = nodes[j]
      if (j) dist += center.distanceTo(nodes[j - 1][0]) * 0.65
      axis.subVectors(nodes[Math.min(j + 1, last)][0], nodes[Math.max(j - 1, 0)][0]).normalize()
      if (!j) u.set(Math.abs(axis.x) < 0.83 ? 1 : 0, 0, Math.abs(axis.x) < 0.83 ? 0 : 1)
      v.crossVectors(axis, u).normalize()
      u.crossVectors(v, axis).normalize()
      for (let i = 0; i <= sides; i++) {
        const a = (tau * i) / sides
        const rib = flute * (Math.cos(a * 5 + dist * 0.4) + 0.62 * Math.cos(a * 3 - fv))
        normal.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
        pt.copy(center).addScaledVector(normal, r * (1 + rib))
        const k = this.wind.length
        this.vert(
          pt,
          normal,
          shade.copy(c).multiplyScalar(light * (1 + rib * 1.65)),
          fu + (repeats * i) / sides,
          fv + dist,
        )
        if (i && j) this.quad(k - sides - 2, k - sides - 1, k, k - 1, true)
      }
    }
    if (!detail) {
      const stride = sides + 1,
        radial = sides >= 6 ? 2 : 1,
        axial = last >= 4 ? 2 : 1
      for (let j = 0; j < last; j += axial) {
        const k = offset + j * stride,
          l = offset + Math.min(j + axial, last) * stride
        for (let i = 0; i < sides; i += radial) {
          const m = Math.min(i + radial, sides)
          this.lo.push(k + i, k + m, l + i, k + m, l + m, l + i)
        }
      }
    }
  }
}
