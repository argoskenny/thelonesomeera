import { Ray, Vector3, Box3 } from 'three'

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const point = (x, z) => ({ x, z })

// The walkable surface is a connected mesh of 40 cm square polygons.
// Keep the same inflated floor plan for pathfinding and swept movement.
export class Floor {
  constructor(obstacles) {
    this.blocks = obstacles
    this.boxes = obstacles.map(
      ({ x, z, w, d, h }) =>
        new Box3(new Vector3(x - w / 2, 0, z - d / 2), new Vector3(x + w / 2, h, z + d / 2)),
    )
    this.ray = new Ray()
    this.hit = new Vector3()
    this.cells = []
    const grid = new Map()
    for (let i = -26; i <= 26; i++)
      for (let j = -26; j <= 26; j++) {
        const cell = { x: i * 0.4, z: j * 0.4, links: [] }
        if (!this.free(cell, 0.34)) continue
        for (const k of [i * 100 + j - 1, i * 100 + j - 100]) {
          const neighbor = grid.get(k)
          if (neighbor) {
            neighbor.links.push(cell)
            cell.links.push(neighbor)
          }
        }
        grid.set(i * 100 + j, cell)
        this.cells.push(cell)
      }
  }

  free(p, r = 0.275) {
    if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 10.94 - r) return false
    return !this.blocks.some((b) =>
      b.r ? dist(b, p) < b.r + r : Math.abs(p.x - b.x) < b.w / 2 + r && Math.abs(p.z - b.z) < b.d / 2 + r,
    )
  }

  rayDistance(a, b) {
    this.ray.origin.copy(a)
    this.ray.direction.subVectors(b, a).normalize()
    let distance = a.distanceTo(b)
    for (const box of this.boxes) {
      if (this.ray.intersectBox(box, this.hit)) distance = Math.min(distance, a.distanceTo(this.hit))
    }
    return distance
  }

  visible(a, b) {
    const start = new Vector3(a.x, a.seated ? 1.22 : 1.57, a.z)
    const end = new Vector3(b.x, b.crouch ? 0.89 : b.seated ? 1.14 : 1.39, b.z)
    return this.rayDistance(start, end) >= start.distanceTo(end) - 0.03
  }

  move(a, dx, dz, people = []) {
    // Split long steps so a dash cannot skip a screen or a relative.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1))
    for (let i = 0; i < n; i++) {
      for (const key of ['x', 'z']) {
        const p = point(a.x, a.z)
        p[key] += (key === 'x' ? dx : dz) / n
        if (this.free(p) && !people.some((b) => b !== a && dist(b, p) < 0.51 && dist(b, p) < dist(b, a)))
          a[key] = p[key]
      }
    }
  }

  nearest(p) {
    let min = Infinity,
      best
    for (const c of this.cells) {
      const d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2
      if (d < min) {
        min = d
        best = c
      }
    }
    return best
  }

  path(p, target, avoid = []) {
    const start = this.nearest(p),
      end = this.nearest(target)
    const costs = new Map([[start, 0]]),
      came = new Map(),
      open = new Set([start])
    while (open.size) {
      let current,
        min = Infinity
      for (const c of open) {
        const f = costs.get(c) + dist(c, end)
        if (f < min) {
          min = f
          current = c
        }
      }
      if (current === end) {
        const result = []
        while (current !== start) {
          result.unshift(point(current.x, current.z))
          current = came.get(current)
        }
        if (this.free(target)) result.push(point(target.x, target.z))
        return result
      }
      open.delete(current)
      for (const c of current.links) {
        const cost = costs.get(current) + 0.4 + (avoid.some((a) => a !== p && dist(a, c) < 0.59) ? 2 : 0)
        if (cost >= (costs.get(c) ?? Infinity)) continue
        costs.set(c, cost)
        came.set(c, current)
        open.add(c)
      }
    }
    return []
  }
}
