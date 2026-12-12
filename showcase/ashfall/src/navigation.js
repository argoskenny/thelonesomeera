import { Vector3 } from 'three'

const EPS = 1e-7
const { abs, min, max, sqrt } = Math

function collider({ x, z, w, d, h, yaw = 0 }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), a = w / 2, b = d / 2
  return { x, z, h, c, s, a, b, ex: abs(c)*a + abs(s)*b, ez: abs(s)*a + abs(c)*b }
}

// In the obstacle's frame the two horizontal axes point along (c,-s) and (s,c).
function overlap(box, x, z, radius) {
  const { c, s, a, b } = box
  const u = c*(x-box.x) - s*(z-box.z), v = s*(x-box.x) + c*(z-box.z)
  const du = u - max(-a, min(a, u)), dv = v - max(-b, min(b, v))
  const d2 = du*du + dv*dv
  if (d2 >= radius*radius) return null
  if (d2 > 0) {
    const d = sqrt(d2)
    return { x: (c*du+s*dv)/d, z: (c*dv-s*du)/d, depth: radius-d }
  }
  // Handle a spawn inside a solid, including exactly on its center line.
  if (a-abs(u) < b-abs(v)) {
    const side = u < 0 ? -1 : 1
    return { x: c*side, z: -s*side, depth: radius+a-abs(u) }
  }
  const side = v < 0 ? -1 : 1
  return { x: s*side, z: c*side, depth: radius+b-abs(v) }
}

// A moving disk meets either an offset face or a quarter-circle at a corner.
// Check the whole segment, including thin obstacles between its endpoints.
function sweep(box, x, z, dx, dz, r) {
  const { a, b, c, s } = box
  const u = c*(x-box.x) - s*(z-box.z), v = s*(x-box.x) + c*(z-box.z)
  const du = c*dx - s*dz, dv = s*dx + c*dz
  if (abs(du) > EPS) {
    const nx = du > 0 ? -1 : 1
    const t = (nx*(a+r) - u)/du
    if (t >= -EPS && t <= 1 && abs(v+dv*t) <= b)
      return { t: max(0,t), x: nx*c, z: -nx*s }
  }
  if (abs(dv) > EPS) {
    const nz = dv > 0 ? -1 : 1
    const t = (nz*(b+r) - v)/dv
    if (t >= -EPS && t <= 1 && abs(u+du*t) <= a)
      return { t: max(0,t), x: nz*s, z: nz*c }
  }
  const speed2 = du*du + dv*dv
  if (speed2 < EPS*EPS || r <= 0) return null
  for (let i = -1; i <= 1; i += 2) for (let j = -1; j <= 1; j += 2) {
    const px = u-i*a, pz = v-j*b, dot = px*du + pz*dv
    if (dot >= 0) continue
    const disc = dot*dot - speed2*(px*px + pz*pz - r*r)
    if (disc <= 0) continue
    const t = (-dot - sqrt(disc))/speed2
    if (t < -EPS || t > 1) continue
    const nx = px+du*t, nz = pz+dv*t
    if (nx*i >= 0 && nz*j >= 0)
      return { t: max(0,t), x: (nx*c+nz*s)/r, z: (nz*c-nx*s)/r }
  }
  return null
}

function raycast(boxes, origin, dir, maxDist) {
  let best = maxDist, normal = null
  if (dir.y < 0 && origin.y >= 0) {
    const t = -origin.y/dir.y
    if (t <= best) { best = t; normal = new Vector3(0, 1, 0) }
  }
  boxes: for (const { x, z, a, b, h, c, s } of boxes) {
    const dx = origin.x-x, dz = origin.z-z
    let enter = -Infinity, exit = Infinity, nearFace = 0, farFace = 0
    for (let axis = 1; axis <= 3; axis++) {
      const o = axis === 1 ? c*dx-s*dz : axis === 2 ? origin.y-h*.5 : s*dx+c*dz
      const d = axis === 1 ? c*dir.x-s*dir.z : axis === 2 ? dir.y : s*dir.x+c*dir.z
      const half = axis === 1 ? a : axis === 2 ? h*.5 : b
      if (abs(d) < 1e-12) {
        if (abs(o) > half) continue boxes
        continue
      }
      const sign = d > 0 ? 1 : -1
      const t0 = (-half*sign-o)/d, t1 = (half*sign-o)/d
      if (t0 > enter) { enter = t0; nearFace = -axis*sign }
      if (t1 < exit) { exit = t1; farFace = axis*sign }
      if (enter > exit || exit < 0 || enter > best) continue boxes
    }
    const t = enter >= 0 ? enter : exit
    if (t > best) continue
    const face = enter >= 0 ? nearFace : farFace
    best = t
    normal ??= new Vector3()
    if (abs(face) === 1) normal.set(c, 0, -s)
    else if (abs(face) === 2) normal.set(0, 1, 0)
    else normal.set(s, 0, c)
    if (face < 0) normal.negate()
  }
  if (!normal) return null
  return { distance: best, point: new Vector3().copy(origin).addScaledVector(dir, best), normal }
}

const STEP = .5, W = 81, H = 145, COUNT = W*H
const cellX = i => (i % W)*STEP-20
const cellZ = i => Math.floor(i/W)*STEP-40
const jumps = [1,-1,W,-W,W+1,-W-1,W-1,-W+1]

// Bake each undirected link once, then flood from a shared destination only
// when it changes cells. The disk sweep also rejects diagonal corner cuts.
function makeField(boxes, r, blocked) {
  const open = new Uint8Array(COUNT).fill(1), edges = new Uint8Array(COUNT)
  for (const box of boxes) {
    const left = max(0, Math.ceil((box.x-box.ex-r+20)/STEP))
    const right = min(W-1, Math.floor((box.x+box.ex+r+20)/STEP))
    const top = max(0, Math.ceil((box.z-box.ez-r+40)/STEP))
    const bottom = min(H-1, Math.floor((box.z+box.ez+r+40)/STEP))
    for (let row = top; row <= bottom; row++) for (let col = left; col <= right; col++) {
      const i = row*W + col
      if (overlap(box, cellX(i), cellZ(i), r)) open[i] = 0
    }
  }
  for (let i = 0; i < COUNT; i++) {
    if (!open[i]) continue
    const x = cellX(i), z = cellZ(i)
    for (let dir = 0; dir < 8; dir += 2) {
      const j = i + jumps[dir]
      if (!open[j] || abs(cellX(j)-x) > STEP || blocked(x, z, cellX(j)-x, cellZ(j)-z, r)) continue
      edges[i] |= 1 << dir
      edges[j] |= 1 << (dir+1)
    }
  }
  const next = new Int32Array(COUNT), queue = new Int32Array(COUNT)
  let goal = -1
  function nearest({x, z}, reachable) {
    const col = Math.round((x+20)/STEP), row = Math.round((z+40)/STEP)
    let best = -1, distance = Infinity
    for (let v = max(0,row-2); v <= min(H-1,row+2); v++) {
      for (let u = max(0,col-2); u <= min(W-1,col+2); u++) {
        const i = v*W+u
        if (!open[i] || (reachable && next[i] < 0)) continue
        const dx = cellX(i)-x, dz = cellZ(i)-z, d = dx*dx+dz*dz
        if (d >= distance || blocked(x,z,dx,dz,r)) continue
        best = i
        distance = d
      }
    }
    return best
  }
  return (from, to) => {
    const target = nearest(to, false)
    if (target < 0) return { x: 0, z: 0 }
    if (target !== goal) {
      goal = target
      next.fill(-1)
      next[goal] = queue[0] = goal
      let end = 1
      for (let start = 0; start < end; start++) {
        const i = queue[start]
        for (let d = 0; d < 8; d++) {
          if (!(edges[i] & (1 << d))) continue
          const j = i+jumps[d]
          if (next[j] >= 0) continue
          next[j] = i
          queue[end++] = j
        }
      }
    }
    let waypoint = nearest(from, true)
    if (waypoint < 0) return { x: 0, z: 0 }
    // Skip intermediate grid centers until the next bend.
    for (let step = 0; step < 10 && waypoint !== goal; step++) {
      const j = next[waypoint]
      if (blocked(from.x,from.z,cellX(j)-from.x,cellZ(j)-from.z,r)) break
      waypoint = j
    }
    return direction(cellX(waypoint)-from.x, cellZ(waypoint)-from.z)
  }
}

function direction(x,z) {
  const d = Math.hypot(x,z)
  return d > EPS ? { x: x/d, z: z/d } : { x: 0, z: 0 }
}

export function navigation(solids) {
  const boxes = solids.map(collider), fields = new Map()
  function cast(x, z, dx, dz, r, first = false) {
    const mx = x+dx*.5, mz = z+dz*.5, w = abs(dx)*.5+r, d = abs(dz)*.5+r
    let hit = null
    for (const box of boxes) {
      if (abs(mx-box.x) > w+box.ex || abs(mz-box.z) > d+box.ez) continue
      const h = sweep(box,x,z,dx,dz,r)
      if (!h) continue
      if (first) return h
      if (!hit || h.t < hit.t) hit = h
    }
    return hit
  }
  function move(pos, dx, dz, radius = .36) {
    let {x,z} = pos
    for (let i = 0; i < 5; i++) {
      let push = null
      for (const box of boxes) {
        if (abs(x-box.x) > radius+box.ex || abs(z-box.z) > radius+box.ez) continue
        const p = overlap(box,x,z,radius)
        if (p && (!push || p.depth > push.depth)) push = p
      }
      if (!push) break
      x += push.x*(push.depth+EPS)
      z += push.z*(push.depth+EPS)
    }
    for (let i = 0; i < 5 && dx*dx+dz*dz > EPS*EPS; i++) {
      const hit = cast(x,z,dx,dz,radius)
      if (!hit) { x += dx; z += dz; break }
      x += dx*hit.t + EPS*hit.x
      z += dz*hit.t + EPS*hit.z
      const normal = dx*hit.x + dz*hit.z
      dx = (dx-normal*hit.x)*(1-hit.t)
      dz = (dz-normal*hit.z)*(1-hit.t)
    }
    pos.x = x
    pos.z = z
    return pos
  }
  function chase(from, to, radius = .36) {
    // The player can have a smaller radius and stand closer to cover. Aim at
    // the nearest legal center instead of oscillating around a blocked goal.
    const goal = move({ x: to.x, z: to.z },0,0,radius)
    const dx = goal.x-from.x, dz = goal.z-from.z
    if (!cast(from.x,from.z,dx,dz,radius,true)) return direction(dx,dz)
    if (!fields.has(radius)) fields.set(radius, makeField(boxes, radius, cast))
    return fields.get(radius)(from,goal)
  }
  return { move, chase, ray: (origin, dir, maxDist = 100) => raycast(boxes, origin, dir, maxDist) }
}
