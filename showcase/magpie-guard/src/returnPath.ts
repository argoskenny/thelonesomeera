import { Vector3 } from 'three'
import { Flight, cylinder } from './flight.ts'
import { floorAt, clamp } from './terrain.ts'

const ray = new Vector3()
export function blocked(a: Vector3, b: Vector3, p: Flight) {
  ray.subVectors(b, a)
  const len = ray.length()
  if (len < 1e-7) return false
  ray.divideScalar(len)
  if (p.wood.trace(a, ray, len) <= len) return true
  for (const o of p.obs) {
    // Tree cylinders are still useful in the flock and pedestrian systems.
    // For a bird-sized body check the actual shape of the trunk and limbs.
    if (
      o.profiled ||
      o.top < Math.min(a.y, b.y) - 0.1 ||
      o.bottom > Math.max(a.y, b.y) + 0.1 ||
      Math.abs(o.x - a.x) > len + o.r + 0.1 ||
      Math.abs(o.z - a.z) > len + o.r + 0.1
    )
      continue
    if (cylinder(a, ray, len, o, 0.094) <= len) return true
  }
  return false
}
const right = new Vector3(),
  sample = new Vector3()
export class ReturnPath {
  private trail: Vector3[] = []
  private points: Vector3[] = []
  private dist: number[] = []
  length = 0
  reset(home: Vector3) {
    this.trail = [home.clone()]
    this.points.length = this.dist.length = 0
  }
  // Store bends in the outbound route, particularly the small gaps a bird
  // has used to get under a canopy. Straight stretches cost just two points.
  remember(p: Flight, previous: Vector3) {
    const last = this.trail.at(-1)
    if (!last || last.distanceToSquared(p.pos) < 1e-8) return
    if (last.distanceToSquared(p.pos) < 1 && !blocked(last, p.pos, p)) return
    const n = this.trail.length
    if (
      n > 1 &&
      !blocked(this.trail[n - 2], previous, p) &&
      this.trail[n - 2].distanceToSquared(previous) < 36
    )
      last.copy(previous)
    else if (last.distanceToSquared(previous) > 1e-8) this.trail.push(previous.clone())
  }
  private add(v: Vector3) {
    if (this.points.length) this.length += v.distanceTo(this.points.at(-1)!)
    this.points.push(v.clone())
    this.dist.push(this.length)
  }
  private start(v: Vector3) {
    this.points.length = this.dist.length = 0
    this.length = 0
    this.add(v)
  }
  plan(p: Flight, home: Vector3) {
    const len = p.pos.distanceTo(home)
    const n = Math.ceil(clamp(len * 1.55, 18, 110))
    const lift = Math.min(4, 1.13 + 0.037 * len)
    right.subVectors(home, p.pos).setY(0).normalize()
    right.set(-right.z, 0, right.x)
    // Store and play exactly the line segments that were swept here. The
    // final approach and the underside of the first limb are part of the test.
    for (const height of [lift, 0.6, 6, 13, 21]) {
      for (const side of [0, 1.75, -1.75, 3.5, -3.5, 6, -6]) {
        this.start(p.pos)
        for (let i = 1; i <= n; i++) {
          const t = i / n,
            u = 4 * t * (1 - t)
          sample.lerpVectors(p.pos, home, t).addScaledVector(right, side * u)
          sample.y += height * u
          if (blocked(this.points.at(-1)!, sample, p)) break
          this.add(sample)
          if (i === n) return true
        }
      }
    }
    // No clear arch. Retrace the outward path, skipping waypoints only
    // if the whole shortcut (including ground clearance) is clear.
    this.start(p.pos)
    let k = this.trail.length
    while (k > 0) {
      const from = this.points.at(-1)!
      let j = Math.max(0, k - 64)
      for (; j < k; j++) {
        const to = this.trail[j]
        if (blocked(from, to, p)) continue
        let clear = true
        const steps = Math.ceil(from.distanceTo(to) / 0.4)
        if (Math.min(from.y, to.y) < 1)
          for (let i = 1; i < steps; i++) {
            sample.lerpVectors(from, to, i / steps)
            if (sample.y < floorAt(sample.x, sample.z) + 0.11) {
              clear = false
              break
            }
          }
        if (clear) break
      }
      if (j >= k) return false
      this.add(this.trail[j])
      k = j
    }
    return this.points.at(-1)!.distanceToSquared(home) < 1e-8
  }
  sample(f: number, out: Vector3) {
    const d = f * this.length
    let i = 1
    while (i < this.dist.length - 1 && this.dist[i] < d) i++
    const span = this.dist[i] - this.dist[i - 1]
    return out.lerpVectors(
      this.points[i - 1],
      this.points[i],
      span > 0 ? (d - this.dist[i - 1]) / span : 1,
    )
  }
}
