import { Vector3 } from 'three'
import { clamp } from './terrain.ts'

// The solid wood and the visible bark share the same curved ring centres.
// A spatial grid keeps the narrow phase local, including on long return flights.
type Limb = {
  start: Vector3
  axis: Vector3
  length: number
  radius: number
  clearance: number
  visit: number
}
type Ring = [Vector3, number, number?]
const a = new Vector3(),
  b = new Vector3(),
  delta = new Vector3(),
  normal = new Vector3()
const origin = new Vector3(),
  step = new Vector3(),
  tmp = new Vector3()
const cell = (v: number) => Math.floor(v / 2)
const key = (x: number, y: number, z: number) => x + 256 * z + 65536 * y
const gap = 0.002
export const wingRoom = 0.506

// Entry time for a unit ray against a capsule. Include both rounded caps,
// even for a ray parallel to the limb or moving directly into the end grain.
function hit(o: Limb, p: Vector3, d: Vector3, pad: number, limit: number) {
  const r = o.radius + Math.min(pad, o.clearance)
  delta.subVectors(p, o.start)
  const u = delta.dot(o.axis),
    w = d.dot(o.axis)
  const axisPoint = clamp(u, 0, o.length)
  const dist2 = delta.lengthSq() - 2 * axisPoint * u + axisPoint ** 2
  if (dist2 > (limit + r) ** 2) return Infinity
  const q = delta.dot(d),
    c = delta.lengthSq() - r * r
  if (dist2 < r * r + 1e-10) return q - w * axisPoint < -1e-9 ? 0 : Infinity
  const aa = 1 - w * w,
    bb = q - u * w,
    disc = bb * bb - aa * (c - u * u)
  if (aa > 1e-10 && disc >= 0) {
    const t = (-bb - Math.sqrt(disc)) / aa
    const y = u + t * w
    if (t >= 0 && y >= 0 && y <= o.length) return t
  }
  const front = q * q - c,
    backQ = q - w * o.length
  const back = backQ * backQ - (c + o.length * (o.length - 2 * u))
  return Math.min(
    front >= 0 && q < 0 ? -q - Math.sqrt(front) : Infinity,
    back >= 0 && backQ < 0 ? -backQ - Math.sqrt(back) : Infinity,
  )
}
export class Wood {
  private grid = new Map<number, Limb[]>()
  private pass = 0
  count = 0
  // offset is used only by the local-space perch. Leave the exact landing
  // surface accessible to the feet, with full clearance on its thicker base.
  add(rings: Ring[], flute = 0, offset?: Vector3) {
    for (let i = 1; i < rings.length; i++) {
      const [p, r0] = rings[i - 1],
        [q, r1] = rings[i]
      const thick = Math.max(r0, r1)
      if (thick < 0.035 || Math.min(p.y, q.y) > 24) continue
      if (!offset && Math.hypot(p.x, p.z) > 64) continue
      const n = Math.max(1, Math.ceil(Math.abs(r1 - r0) / 0.068))
      for (let j = 0; j < n; j++) {
        a.lerpVectors(p, q, j / n)
        b.lerpVectors(p, q, (j + 1) / n)
        let clearance = wingRoom
        if (offset) {
          if (Math.max(a.x, b.x) > -0.34) clearance = 0.102
          else if (Math.max(a.x, b.x) > -1.42) clearance = 0.29
          a.add(offset)
          b.add(offset)
        } else if (Math.max(a.y, b.y) < 0.46 && thick < 0.31) {
          clearance = 0.214
        }
        const length = a.distanceTo(b)
        if (length < 0.00001) continue
        const radius = (r0 + ((r1 - r0) * (j + Number(r1 > r0))) / n) * (1 + flute * 1.62)
        const limb: Limb = {
          start: a.clone(),
          axis: b.clone().sub(a).normalize(),
          length,
          radius,
          clearance,
          visit: 0,
        }
        this.count++
        const r = radius + clearance + 0.003
        for (let x = cell(Math.min(a.x, b.x) - r); x <= cell(Math.max(a.x, b.x) + r); x++)
          for (let z = cell(Math.min(a.z, b.z) - r); z <= cell(Math.max(a.z, b.z) + r); z++)
            for (let y = cell(Math.min(a.y, b.y) - r); y <= cell(Math.max(a.y, b.y) + r); y++) {
              const id = key(x, y, z)
              if (!this.grid.has(id)) this.grid.set(id, [])
              this.grid.get(id)!.push(limb)
            }
      }
    }
  }
  trace(p: Vector3, d: Vector3, len: number, pad = wingRoom, out?: Vector3) {
    if (!this.count || Math.min(p.y, p.y + d.y * len) > 25) return Infinity
    const pass = ++this.pass
    let near = Infinity,
      selected: Limb | undefined
    const x0 = cell(p.x),
      x1 = cell(p.x + d.x * len)
    const y0 = cell(p.y),
      y1 = cell(p.y + d.y * len)
    const z0 = cell(p.z),
      z1 = cell(p.z + d.z * len)
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
          const section = this.grid.get(key(x, y, z))
          if (!section) continue
          for (const limb of section) {
            if (limb.visit === pass) continue
            limb.visit = pass
            const t = hit(limb, p, d, pad, Math.min(near, len))
            if (t >= 0 && t <= len && t < near) {
              near = t
              selected = limb
            }
          }
        }
    if (selected && out) {
      tmp.copy(p).addScaledVector(d, near).sub(selected.start)
      out
        .copy(tmp)
        .addScaledVector(selected.axis, -clamp(tmp.dot(selected.axis), 0, selected.length))
        .normalize()
    }
    return near
  }
  // Sweep and slide. Discard only the component into the bark so tangential
  // steering is still available when the player is right against a trunk.
  slide(start: Vector3, end: Vector3, velocity: Vector3) {
    if (!this.count || Math.min(start.y, end.y) > 25) return false
    origin.copy(start)
    let collided = false
    for (let i = 0; i < 4; i++) {
      step.subVectors(end, origin)
      const length = step.length()
      if (length < 1e-8) return collided
      step.divideScalar(length)
      const t = this.trace(origin, step, length, wingRoom, normal)
      if (t === Infinity) return collided
      collided = true
      origin.addScaledVector(step, Math.max(0, t - gap))
      velocity.addScaledVector(normal, -Math.min(0, velocity.dot(normal)))
      step.addScaledVector(normal, -step.dot(normal))
      end.copy(origin).addScaledVector(step, length - t)
    }
    end.copy(origin)
    return collided
  }
}
