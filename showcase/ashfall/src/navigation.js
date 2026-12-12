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
  const mx = origin.x+dir.x*best*.5, mz = origin.z+dir.z*best*.5
  const w = abs(dir.x)*best*.5, d = abs(dir.z)*best*.5
  boxes: for (const { x, z, a, b, h, c, s, ex, ez } of boxes) {
    if (abs(x-mx)>w+ex || abs(z-mz)>d+ez) continue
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

const STEP = .5
const CACHE_SIZE = 48

// Keep enough room for small obstacle-only scenes. On larger maps the outer
// walls set the limits; adding a margin would create routes outside the town.
function bounds(boxes) {
  function axis(key, extent) {
    let lo = Infinity, hi = -Infinity
    for (const box of boxes) {
      lo = min(lo, box[key]-box[extent])
      hi = max(hi, box[key]+box[extent])
    }
    if (!boxes.length) lo = hi = 0
    const pad = max(0,(32 - (hi-lo))*.5)
    const start = Math.floor((lo-pad)/STEP)
    return [start*STEP, Math.ceil((hi+pad)/STEP)-start+1]
  }
  const [left, width] = axis('x', 'ex'), [top, height] = axis('z', 'ez')
  return { left, top, width, height }
}

// Small sweeps account for most movement and grid queries. A margin means
// a sweep crossing a bin edge still needs only one lookup at its midpoint.
function broadphase(boxes, { left, top, width, height }) {
  const size = 5, margin = 1.6
  const cols = Math.ceil(width*STEP/size), rows = Math.ceil(height*STEP/size)
  const bins = Array.from({length:cols*rows}, () => [])
  const col = x => Math.floor((x-left)/size)
  const row = z => Math.floor((z-top)/size)
  for (const b of boxes) {
    const x0 = max(0,col(b.x-b.ex-margin)), x1 = min(cols-1,col(b.x+b.ex+margin))
    const z0 = max(0,row(b.z-b.ez-margin)), z1 = min(rows-1,row(b.z+b.ez+margin))
    for (let z=z0; z<=z1; z++) for (let x=x0; x<=x1; x++) bins[z*cols+x].push(b)
  }
  return (x,z,w,d) => {
    if (w > margin || d > margin) return boxes
    const u = col(x), v = row(z)
    return u<0 || u>=cols || v<0 || v>=rows ? boxes : bins[v*cols+u]
  }
}

function makeField(boxes, r, blocked, {left, top, width, height}) {
  const count = width*height
  const cellX = i => (i%width)*STEP+left
  const cellZ = i => Math.floor(i/width)*STEP+top
  const jumps = [1,-1,width,-width,width+1,-width-1,width-1,-width+1]
  const open = new Uint8Array(count).fill(1), edges = new Uint8Array(count)
  const near = new Uint8Array(count)
  for (const box of boxes) {
    const u0 = max(0, Math.ceil((box.x-box.ex-r-left)/STEP)-1)
    const u1 = min(width-1, Math.floor((box.x+box.ex+r-left)/STEP)+1)
    const v0 = max(0, Math.ceil((box.z-box.ez-r-top)/STEP)-1)
    const v1 = min(height-1, Math.floor((box.z+box.ez+r-top)/STEP)+1)
    for (let v=v0; v<=v1; v++) for (let u=u0; u<=u1; u++) {
      const i = v*width+u
      near[i] = 1
      if (overlap(box, cellX(i), cellZ(i), r)) open[i] = 0
    }
  }
  // Only edges touching expanded obstacle bounds need a continuous sweep.
  for (let i=0; i<count; i++) {
    if (!open[i]) continue
    const x = cellX(i), z = cellZ(i)
    for (let dir=0; dir<8; dir+=2) {
      const j = i + jumps[dir]
      if (!open[j] || abs(cellX(j)-x)>STEP) continue
      if (near[i] && blocked(x,z,cellX(j)-x,cellZ(j)-z,r,true)) continue
      edges[i] |= 1 << dir
      edges[j] |= 1 << (dir+1)
    }
  }
  function nearest({x,z}) {
    const col = Math.round((x-left)/STEP), row = Math.round((z-top)/STEP)
    let best = -1, distance = Infinity
    for (let v=max(0,row-2); v<=min(height-1,row+2); v++) {
      for (let u=max(0,col-2); u<=min(width-1,col+2); u++) {
        const i = v*width+u
        if (!open[i]) continue
        const dx=cellX(i)-x, dz=cellZ(i)-z, d=dx*dx+dz*dz
        if (d>=distance || blocked(x,z,dx,dz,r,true)) continue
        best=i
        distance=d
      }
    }
    return best
  }

  // Each goal holds one byte of reverse directions per cell and only its
  // pending BFS frontier. Nearby chasers share a partial search; alternating
  // objectives resume from their own frontier instead of reflooding the map.
  const queue = new Int32Array(count), routes = new Map()
  function search(start, goal) {
    let route = routes.get(goal)
    if (route) routes.delete(goal)
    else {
      if (routes.size===CACHE_SIZE) {
        const oldest = routes.keys().next().value
        route = routes.get(oldest)
        routes.delete(oldest)
        route.parent.fill(0)
      } else route = { parent:new Uint8Array(count) }
      route.parent[goal] = 9
      route.front = [goal]
    }
    routes.set(goal,route)
    const {parent,front} = route
    if (parent[start] || !front.length) return parent
    queue.set(front)
    let head = 0, tail = front.length
    while (head<tail && !parent[start]) {
      const i = queue[head++]
      for (let mask=edges[i]; mask; mask&=mask-1) {
        const d = 31-Math.clz32(mask & -mask)
        const j = i+jumps[d]
        if (parent[j]) continue
        parent[j] = (d^1)+1
        queue[tail++] = j
      }
    }
    route.front = queue.slice(head,tail)
    return parent
  }

  return (from,to) => {
    const start = nearest(from), goal = nearest(to)
    if (start<0 || goal<0) return null
    const parent = search(start,goal)
    if (!parent[start]) return null
    const visible = i => !blocked(from.x,from.z,cellX(i)-from.x,cellZ(i)-from.z,r,true)
    let i = start
    while (i!==goal) {
      // Skip whole straight runs. A single long boulevard should cost one
      // sweep instead of recasting every half metre along its length.
      const step = jumps[parent[i]-1]
      let j = i+step
      while (parent[j]===parent[i]) j+=step
      if (!visible(j)) {
        // Keep the last directly walkable point before the bend.
        let lo = 0, hi = (j-i)/step
        while (hi-lo>1) {
          const mid = (lo+hi)>>1
          if (visible(i+mid*step)) lo=mid
          else hi=mid
        }
        i+=lo*step
        break
      }
      i = j
    }
    return { x:cellX(i), z:cellZ(i) }
  }
}

function direction(x,z) {
  const d = Math.hypot(x,z)
  return d > EPS ? { x: x/d, z: z/d } : { x: 0, z: 0 }
}

export function navigation(solids) {
  const boxes = solids.map(collider), fields = new Map()
  const area = bounds(boxes)
  const candidates = broadphase(boxes,area)
  function cast(x, z, dx, dz, r, first = false) {
    const mx = x+dx*.5, mz = z+dz*.5, w = abs(dx)*.5+r, d = abs(dz)*.5+r
    let hit = null
    for (const box of candidates(mx,mz,w,d)) {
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
      for (const box of candidates(x,z,radius,radius)) {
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
  function prepare(radius=.36) {
    if (!fields.has(radius)) fields.set(radius,makeField(boxes,radius,cast,area))
    return fields.get(radius)
  }
  function guide(from,to,radius=.365) {
    const {x,z} = to
    for (const box of candidates(x,z,radius,radius)) {
      if (overlap(box,x,z,radius)) return null
    }
    if (!cast(from.x,from.z,x-from.x,z-from.z,radius,true)) return {x,z}
    return prepare(radius)(from,to)
  }
  function chase(from, to, radius = .36) {
    // The player can have a smaller radius and stand closer to cover. Aim at
    // the nearest legal center instead of oscillating around a blocked goal.
    const goal = move({ x: to.x, z: to.z },0,0,radius)
    const point = guide(from,goal,radius)
    return point ? direction(point.x-from.x,point.z-from.z) : { x:0,z:0 }
  }
  return { move, chase, guide, prepare, ray: (origin, dir, maxDist = 100) => raycast(boxes, origin, dir, maxDist) }
}
