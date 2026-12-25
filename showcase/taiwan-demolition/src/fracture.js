// Centred convex cells shared by the renderer and Rapier. A panel fractures
// across its broad face. Beam cross-cuts slide along the actual impact axis.
import { Vector3, Matrix4, Quaternion } from 'three'
const vec = (x, y, z) => new Vector3(x,y,z)
const basis = [vec(1,0,0), vec(0,1,0), vec(0,0,1)]
const neg = new Quaternion().setFromAxisAngle(basis[2], Math.PI)
export const fragmentLimit = 512

function voronoi(seeds) {
  return seeds.map(([x, y], k) => {
    let cell = [[-1,-1],[1,-1],[1,1],[-1,1]]
    for (const [i,[a,b]] of seeds.entries()) {
      if (k === i) continue
      const edge = ([s,t]) => (s-(x+a)*.5)*(a-x) + (t-(y+b)*.5)*(b-y)
      const out = []
      for (let j = 0; j < cell.length; j++) {
        const p = cell[j], q = cell[(j+1)%cell.length]
        const l = edge(p), r = edge(q)
        if (l <= 0) out.push(p)
        if ((l <= 0) !== (r <= 0)) {
          const f = l/(l-r)
          out.push([p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f])
        }
      }
      cell = out
    }
    let area = 0
    const origin = vec(0,0,0)
    for (let j = 0; j < cell.length; j++) {
      const [u,v] = cell[j], [a,b] = cell[(j+1)%cell.length]
      const c = u*b-v*a
      area += c
      origin.x += c*(u+a)
      origin.y += c*(v+b)
    }
    origin.divideScalar(3*area)
    const hull = []
    // Cut down the face edge on both sides. Offset the exposed seam at
    // mid-depth so the detached chunk has a splintered lip and a bevel.
    for (let j = 0; j < cell.length; ++j) {
      const [u,v] = cell[j], [a,b] = cell[(j+1)%cell.length]
      const p = vec(u-origin.x,v-origin.y,0)
      const noise = .5+.5*Math.sin(k*153.9+j*81.3)
      hull.push(vec(p.x*.987,p.y*.987,noise-.5))
      for (const side of [-1,1]) {
        const t = side > 0 ? noise : 1-noise
        const s = .80+t*.14
        hull.push(vec((p.x+(a-u)*.12)*s, (p.y+(b-v)*.12)*s, side*(.89+t*.10)))
      }
    }
    return { origin, hull, fraction: area/8 }
  })
}
const plates = [
  voronoi([[-.69,-.53],[-.31,.32],[-.79,.64],[.06,-.09],[.74,.62],[.62,-.28],[.23,-.76],[.2,.76]]),
  voronoi([[-.67,.67],[-.60,-.28],[.02,.37],[.31,-.66],[.62,.48],[.7,-.19]])
]
const beams = Array.from({length:4}, (_,i) => {
  const hull = []
  for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) {
    const t = .5+.5*Math.sin(173*i+82*x+468*y+39*z)
    const u = .5+.5*Math.cos(128*i+61*x+46*y-21*z)
    hull.push(vec(x*(.70+.21*t),.98*y,.93*z))
    hull.push(vec(x*(.88+.11*u),(.49+.32*t)*y,.98*z))
    hull.push(vec(x*(.85+.12*t),.98*y,(.47+.31*u)*z))
  }
  return { hull }
})
export const cells = [...plates.flat(), ...beams]
for (const cell of cells) {
  const half = vec(0,0,0)
  for (const p of cell.hull) half.max(vec(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z)))
  cell.half = half
}

export function fracture(p, point) {
  const dims = p.half.toArray()
  const [i,j,k] = [0,1,2].sort((a,b) => dims[b]-dims[a])
  const basisZ = vec().crossVectors(basis[i], basis[j])
  const orientation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(basis[i], basis[j], basisZ))
  const rotation = p.quat.clone().multiply(orientation)
  const local = point.clone().sub(p.pos).applyQuaternion(rotation.clone().invert())
  const scale = vec(dims[i],dims[j],dims[k])
  const glass = p.kind === 'glass'
  const plate = scale.y/scale.x > .35 && !glass
  const list = plate ? plates[Number(local.x * local.y < 0)] : beams
  if (plate && local.x < 0) rotation.multiply(neg)
  const t = Math.max(.24,Math.min(.76,.5+.5*local.x/scale.x))
  const cuts = [0,t-.16,t,t+.16,1]
  return list.map((cell,n) => {
    const fraction = cell.fraction ?? cuts[n+1]-cuts[n]
    const origin = cell.origin ?? vec(cuts[n]+cuts[n+1]-1,0,0)
    const pos = origin.clone().multiply(scale).applyQuaternion(rotation).add(p.pos)
    const size = scale.clone()
    if (!plate) size.x *= fraction
    if (glass) size.multiplyScalar(.46)
    return {
      fragment: true, loose: true, kind: p.kind, building: p.building, offsite: p.offsite,
      pos, quat: rotation.clone(), cell, scale: size, half: size.clone().multiply(cell.half),
      mass: p.mass*fraction, still: 0, speedSq: 0, contactAfter: 0
    }
  })
}
