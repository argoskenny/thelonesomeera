import { Batch, vec, dir, up, rgb, type V, type C } from './batch'

// Local frame for street furniture, signage, people and pavilion interiors.
// All vertices with a shared surface are submitted in a single draw.
export class Frame {
  p: V
  x: V
  z: V
  constructor(p = vec(), angle = Math.PI * 0.5) {
    this.p = p
    this.z = dir(angle)
    this.x = dir(angle - Math.PI * 0.5)
  }
  at(x: number, y: number, z: number) {
    return this.p.clone().addScaledVector(this.x, x).addScaledVector(up, y).addScaledVector(this.z, z)
  }
  box(b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, c: C, lean = 0) {
    const v = this.at(x, y, z),
      a = this.x.clone().multiplyScalar(w / 2)
    const m = up
      .clone()
      .applyAxisAngle(this.x, lean)
      .multiplyScalar(h / 2)
    const n = this.z
      .clone()
      .applyAxisAngle(this.x, lean)
      .multiplyScalar(d / 2)
    const side = (s: V, t: V, q: V, occlusion: number) => {
      const p = v.clone().add(s)
      const normal = s.clone().normalize()
      const corners = [
        p.clone().sub(t).sub(q),
        p.clone().add(t).sub(q),
        p.clone().add(t).add(q),
        p.clone().sub(t).add(q),
      ]
      face(
        b,
        corners[0],
        corners[1],
        corners[2],
        corners[3],
        c.clone().multiplyScalar(occlusion),
        normal,
      )
    }
    side(a, m, n, 0.94)
    side(m, n, a, 1)
    side(n, a, m, 0.98)
    side(a.clone().negate(), n, m, 0.93)
    side(m.clone().negate(), a, n, 0.53)
    side(n.clone().negate(), m, a, 0.86)
  }
  post(b: Batch, x: number, z: number, y0: number, y1: number, r: number, c: C, n = 9, r2 = r) {
    b.sweep(
      [
        [this.at(x, y0, z), r, 0.74],
        [this.at(x, y1, z), r2],
        [this.at(x, y1 + 0.004, z), 0.001],
      ],
      n,
      c,
    )
  }
  panel(b: Batch, w: number, h: number, y: number, z: number, id: number) {
    const p = this.at(-w / 2, y - h / 2, z)
    const q = this.at(w / 2, y - h / 2, z)
    const r = this.at(w / 2, y + h / 2, z)
    const t = this.at(-w / 2, y + h / 2, z)
    const k = b.wind.length,
      c = rgb(0xffffff),
      u = id * 0.25 + 0.001,
      v = (id + 1) * 0.25 - 0.001
    b.vert(p, this.z, c, u, 0.003)
    b.vert(q, this.z, c, v, 0.003)
    b.vert(r, this.z, c, v, 0.997)
    b.vert(t, this.z, c, u, 0.997)
    b.quad(k, k + 1, k + 2, k + 3, true)
  }
}
export function face(b: Batch, p: V, q: V, r: V, t: V, c: C, n?: V) {
  const normal = n ?? vec().crossVectors(q.clone().sub(p), t.clone().sub(p)).normalize()
  const k = b.wind.length
  b.vert(p, normal, c, 0, 0)
  b.vert(q, normal, c, 1, 0)
  b.vert(r, normal, c, 1, 1)
  b.vert(t, normal, c, 0, 1)
  b.quad(k, k + 1, k + 2, k + 3, true)
}
