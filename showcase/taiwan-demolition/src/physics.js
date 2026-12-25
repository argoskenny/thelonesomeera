import { limits } from './street-layout.js'
import { fracture, fragmentLimit } from './fracture.js'
import R from '@dimforge/rapier3d-compat'
import { Vector3, Quaternion, Box3 } from 'three'
import { frame, stress } from './frame.js'

export const initialize = () => R.init()
export const stepSize = 1 / 60
export const tools = [
  { power: 52, radius: 0.45, reach: 2.8, duration: 0.64 },
  { power: 24, radius: 0.54, reach: 2.8, duration: 0.16 },
  { power: 255, radius: 2.75, reach: 12, duration: 1.10 },
  { power: 430, radius: 4.95, reach: 17, duration: 1.75 }
]
// Residual strength, effective bulk density kg/m³, restoration cost
const materials = {
  planter: [14, 115, 450], cone: [9, 21, 160], barrier: [31, 6, 1250], fence: [58, 38, 1050],
  sign: [39, 34, 2200], cover: [35, 2350, 1300],
  scooter: [46, 60, 18000], tree: [62, 290, 3600], pole: [94, 820, 8500],
  column: [136, 2320, 6500], beam: [114, 2230, 4300], slab: [178, 2110, 9600],
  wall: [73, 1420, 2800], prop: [41, 310, 1800], glass: [16, 155, 1400], metal: [48, 420, 2400]
}
const thin = new Set(['prop','metal','sign'])
const bumpable = new Set(['planter','cone','barrier','fence','scooter'])
export const canBump = (p,heavy) => p.kind === 'cone' || (heavy && bumpable.has(p.kind))
const cap = (v, max) => Math.min(v, max)
const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const up = vec(0,1,0)
const rot = new Quaternion()
const temp = vec()
const kick = vec()
// Bill direct chips immediately, then only the unpaid balance when a
// neighbouring member lets go. A fallen piece can never be charged twice.
export function compensation(p) {
  if (!p.offsite || p.fragment) return 0
  const amount = Math.round(2*p.value * (p.loose ? 1 : 1-p.hp/p.max))
  const due = Math.max(0,amount-p.billed)
  p.billed += due
  return due
}

export class Site {
  constructor(parts, obstacles = [], onEvent = () => {}) {
    this.parts = parts
    this.obstacles = obstacles
    this.event = onEvent
    this.bumpers = parts.filter(p => bumpable.has(p.kind))
    const blocks = []
    for (const p of parts) if (!p.street) (blocks[p.building] ??= []).push(p)
    this.structures = blocks.map(frame)
    this.goal = parts.filter(p => !p.offsite).length
    this.contractCount = blocks.filter(group => !group[0].offsite).length
    this.reset()
  }

  reset() {
    this.world?.free()
    this.queue?.free()
    this.world = new R.World({ x: 0, y: -9.81, z: 0 })
    this.world.timestep = stepSize
    this.driver = this.head = null
    this.ground = this.world.createRigidBody(R.RigidBodyDesc.fixed())
    this.falling = new Set()
    this.blasts = []
    this.destroyed = { tree: 0, pole: 0, scooter: 0, wire: 0, splitTrees: 0, branches: 0,
      planter: 0, cone: 0, barrier: 0, fence: 0, sign: 0, cover: 0 }
    this.lines?.reset()
    this.world.numSolverIterations = 4
    this.queue = new R.EventQueue(true)
    this.map = new Map()
    this.limbs = new Map()
    this.moving = new Set()
    this.clearing = []
    this.cleanupTime = 0
    this.fragments = []
    this.shattered = 0
    this.time = this.tick = this.count = 0
    this.fallen = Array(this.contractCount).fill(0)
    this.totals = Array(this.contractCount).fill(0)
    this.collateral = 0
    this.ties = new Set()
    this.dirty = new Set()
    for (const { x, z, w, d, h, y = h / 2 } of [
      { x: 0, z: (limits.south+limits.north)/2, w: 2*(limits.x+50), d: limits.south-limits.north+100, h: 1, y: -0.5 }, ...this.obstacles
    ]) {
      this.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z).setFriction(0.86))
    }
    for (const p of this.parts) {
      const [max, density, value] = materials[p.kind]
      const { x, y, z, w, h, d } = p
      if (!p.offsite) this.totals[p.building]++
      p.tiltX = p.tiltZ = 0
      p.scar = null
      p.billed = 0
      p.half = vec(w, h, d).multiplyScalar(0.5)
      p.pos = vec(x, y, z)
      p.box = new Box3().setFromCenterAndSize(p.pos, vec(w, h, d))
      p.mass = Math.max(p.street || p.kind === 'sign' ? 3 : 16,
        w * h * d * density * (p.stall && p.kind !== 'sign' ? .17 : 1))
      if (p.kind === 'sign') p.mass = Math.min(145,p.mass)
      p.max = p.hp = max
      p.value = value
      p.loose = p.hidden = p.bent = p.cleared = false
      p.fade = 0
      p.quat = new Quaternion().setFromAxisAngle(vec(0,1,0),p.yaw || 0)
      if (p.pieces) {
        p.hinge = null
        if (p.stump) {
          p.mass = p.pieces.reduce((m,q) => q.branch ? m : m+q.mass,0)
          p.stump.hidden = true
          p.stump.cleared = false
          p.stump.fade = 0
          p.stump.body = p.stump.collider = null
        }
        for (const q of p.pieces) {
          q.hidden = true
          q.cleared = false
          q.fade = 0
          q.body = q.collider = null
        }
      }
      p.still = p.contactAfter = p.speedSq = 0
      this.attach(p, true)
    }
    this.world.step()
  }

  attach(p, fixed) {
    const desc = fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic()
    p.body = this.world.createRigidBody(desc.setTranslation(p.pos.x, p.pos.y, p.pos.z)
      .setRotation(p.quat).setLinearDamping(0.18).setAngularDamping(0.47))
    const { x, y, z } = p.half
    let box
    if (p.kind === 'fence') {
      // Adjacent sheets share a post. Do not shrink the ends like rubble.
      box = R.ColliderDesc.cuboid(x,y,z)
    } else if (p.kind === 'cone') {
      // A broad, weighted base and a light tapered top let cones tumble
      // instead of sliding around on the side of a rectangular hull.
      box = R.ColliderDesc.cuboid(x,.043,z).setTranslation(0,-.369,0)
    } else if (p.kind === 'barrier' && !p.fragment) {
      box = R.ColliderDesc.cuboid(.055,.295,z).setTranslation(0,.28,0)
    } else if ((p.kind === 'cover' && p.round) || (p.kind === 'planter' && !p.fragment)) {
      box = R.ColliderDesc.cylinder(y,x)
    } else if (p.wheel) {
      box = R.ColliderDesc.cylinder(x,y).setRotation(new Quaternion().setFromAxisAngle(vec(0,0,1),Math.PI/2))
    } else if (p.stump) {
      // The upper crown is made from independently hittable boughs.
      box = R.ColliderDesc.capsule(p.trunkHeight/2-x,x).setTranslation(0,p.trunkHeight/2-y,0)
    } else if (p.axis) {
      box = p.root ? R.ColliderDesc.cylinder(y*.89,x) :
        R.ColliderDesc.capsule(Math.max(.025,y-x),x).setRotation(rot.setFromUnitVectors(up,p.axis))
    } else if (p.kind === 'pole' || p.kind === 'tree') {
      box = R.ColliderDesc.capsule(y-x,x)
    }
    if (p.cell && p.kind !== 'glass') {
      const hull = new Float32Array(3*p.cell.hull.length)
      p.cell.hull.forEach((v,i) => temp.copy(v).multiply(p.scale).toArray(hull,3*i))
      box = R.ColliderDesc.convexHull(hull)
    }
    box ??= R.ColliderDesc.cuboid(x*.96,y*.97,z*.96)
    box.setMass(p.mass).setRestitution(0.08).setFriction(0.74)
    p.collider = this.world.createCollider(box, p.body)
    this.map.set(p.collider.handle, p)
    if (p.kind === 'cone' || (p.kind === 'barrier' && !p.fragment)) {
      p.extras = []
      const attach = desc => {
        const c = this.world.createCollider(desc,p.body)
        this.map.set(c.handle,p)
        p.extras.push(c)
      }
      if (p.kind === 'cone') attach(R.ColliderDesc.cone(.37,.19).setTranslation(0,.045,0).setMass(.8))
      else for (const dz of [-1.4,1.4]) {
        attach(R.ColliderDesc.cuboid(.405,.042,.135).setTranslation(0,-.537,dz).setMass(3))
        attach(R.ColliderDesc.cuboid(.05,.52,.05).setTranslation(0,-.01,dz).setMass(1))
      }
    }
    if (fixed && p.kind === 'pole') {
      const top = R.ColliderDesc.cuboid(.28,.19,1.21)
      p.top = this.world.createCollider(top.setTranslation(0,4.66,0).setMass(120),p.body)
      this.map.set(p.top.handle,p)
    }
    if (p.branch) {
      // A light springy contact at the leafy end keeps it above the asphalt.
      const end = p.axis.clone().multiplyScalar(p.half.y*.91)
      const leaf = R.ColliderDesc.ball(.32).setTranslation(end.x,end.y,end.z)
        .setMass(0).setRestitution(.16).setFriction(.93)
      const c = this.world.createCollider(leaf,p.body)
      this.map.set(c.handle,p)
      p.extras = [c]
    }
    if (p.stump) {
      p.extras = []
      for (const q of p.pieces) {
        if (!q.branch) continue
        // Compound colliders preserve the mass and leverage of each fork.
        const arm = R.ColliderDesc.capsule(q.half.y*.8,q.half.x+.075)
          .setRotation(rot.setFromUnitVectors(up,q.axis))
          .setTranslation(q.offset.x,q.offset.y,q.offset.z).setMass(q.mass-3)
        const tuft = R.ColliderDesc.ball(p.h*.061).setTranslation(q.end.x,q.end.y,q.end.z).setMass(3)
        q.sockets = [arm,tuft].map(shape => {
          const c = this.world.createCollider(shape.setFriction(.47)
            .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(3500),p.body)
          this.map.set(c.handle,p)
          this.limbs.set(c.handle,q)
          p.extras.push(c)
          return c
        })
      }
    }
    if (p.street && p.kind !== 'cover') {
      p.collider.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
      p.collider.setContactForceEventThreshold(2400)
    }
  }

  remove(p) {
    this.untie(p)
    if (p.top) this.map.delete(p.top.handle)
    if (p.extras) for (const c of p.extras) {
      this.map.delete(c.handle)
      this.limbs.delete(c.handle)
    }
    this.map.delete(p.collider.handle)
    this.moving.delete(p)
    this.world.removeRigidBody(p.body)
    p.hidden = true
    p.body = p.collider = null
  }

  get canClear() {
    return !this.clearing.length && (this.moving.size > 0 || !!this.lines?.hasDebris)
  }

  // Take a snapshot. Retire colliders immediately so the fading pile can't
  // be hit, re-fracture or block the next swing. Keep its last render pose.
  clearDebris() {
    if (!this.canClear) return false
    const retire = p => {
      this.falling.delete(p)
      this.remove(p)
      p.hinge = null
      p.cleared = true
      p.fade = .001
      this.clearing.push(p)
    }
    // Sleeping bodies stay in moving. A severed stump can still be fixed.
    for (const p of this.moving) retire(p)
    for (const p of this.parts) if (p.stump?.body) retire(p.stump)
    this.lines?.clearDebris(this.clearing)
    this.cleanupTime = 0
    return true
  }

  get cleanupProgress() {
    return Math.min(1,this.cleanupTime / 1.1)
  }

  advanceCleanup(dt) {
    if (!this.clearing.length) return
    this.cleanupTime += dt
    const t = this.cleanupProgress
    const fade = t*t*(3-2*t)
    for (const p of this.clearing) {
      p.fade = t === 1 ? 0 : Math.max(.001,fade)
      if (p.kind === 'wire') this.lines.fadeWire(p,fade)
    }
    if (t === 1) {
      this.fragments = this.fragments.filter(p => !p.cleared)
      this.clearing.length = 0
    }
  }

  // Test the actual accepted movement, never a spawn, tool change or
  // rejected move. A kick can tip a cone, only machines ram the other props.
  bump(position, direction, heavy) {
    const radius = heavy ? 1.63 : .31
    for (const p of this.bumpers) {
      if (p.loose || !canBump(p,heavy) || Math.abs(p.x-position.x) > radius+p.half.x ||
          Math.abs(p.z-position.z) > radius+p.half.z) continue
      const at = p.box.clampPoint(position,vec())
      at.y = position.y
      const normal = vec().subVectors(at,position)
      if (normal.lengthSq() > radius*radius || normal.dot(direction)<=0) continue
      normal.normalize()
      at.y = Math.min(p.y,.51)
      this.damage(p,heavy ? 64 : 13,at,normal,true)
    }
  }

  // A kinematic hull keeps falling walls off the driving position. Moving
  // the hull via the next pose gives rubble a finite contact velocity.
  placeDriver(position, heavy) {
    const centre = temp.copy(position)
    centre.y += heavy ? 1.23 : 0.88
    if (!this.driver || this.heavy !== heavy) {
      if (this.driver) this.world.removeRigidBody(this.driver)
      this.heavy = heavy
      const desc = R.RigidBodyDesc.kinematicPositionBased().setTranslation(centre.x, centre.y, centre.z)
      this.driver = this.world.createRigidBody(desc)
      const hull = heavy ? R.ColliderDesc.roundCylinder(1.07, 1.47, 0.12) : R.ColliderDesc.capsule(0.61, 0.26)
      this.world.createCollider(hull.setFriction(0.45), this.driver)
    }
    const now = this.driver.translation()
    if (Math.abs(centre.x - now.x) + Math.abs(centre.z - now.z) > 0.00001) {
      this.driver.setNextKinematicTranslation(centre)
    }
  }

  // Keep the directed blow at the locked aim point. Other light objects
  // caught in the path of a moving tool can still get knocked aside.
  sweep(tool, centre, target) {
    if (this.head && (!centre || tool !== this.headTool)) {
      this.world.removeRigidBody(this.head)
      this.head = null
    }
    if (!centre) return
    const radius = tool === 2 ? .64 : 1.01
    if (!this.head) {
      this.headTool = tool
      this.head = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(centre.x, centre.y, centre.z))
      this.world.createCollider(R.ColliderDesc.ball(radius)
        .setRestitution(0.09).setFriction(0.53), this.head)
    }
    const current = this.head.translation()
    temp.copy(centre).sub(current).clampLength(0, 14 * stepSize).add(current)
    this.head.setNextKinematicTranslation(temp)
    if (temp.y > 1.5+radius || temp.distanceToSquared(current)<.0001) return
    const next = temp.clone()
    for (const p of this.bumpers) {
      if (p === target || p.loose || p.box.distanceToPoint(next) >= radius) continue
      const dir = vec().subVectors(next,current).normalize()
      const at = p.box.clampPoint(next,vec())
      if (at.sub(next).dot(dir) <= 0) continue
      this.damage(p,tools[tool].power*.46,at.add(next),dir,true)
    }
  }

  ray(origin, dir, distance, fixedOnly = false, includeWires = true) {
    const ray = new R.Ray(origin, dir)
    const hit = this.world.castRayAndGetNormal(ray, distance, true,
      R.QueryFilterFlags.EXCLUDE_KINEMATIC | (fixedOnly ? R.QueryFilterFlags.EXCLUDE_DYNAMIC : 0))
    if (includeWires && this.lines) {
      const wire = this.lines.ray(origin,dir,hit?.timeOfImpact ?? distance)
      if (wire) return wire
    }
    if (!hit) return null
    return {
      part: this.map.get(hit.collider.handle),
      limb: this.limbs.get(hit.collider.handle),
      point: vec().copy(ray.pointAt(hit.timeOfImpact)),
      normal: vec().copy(hit.normal),
      distance: hit.timeOfImpact
    }
  }

  // Radial transfer is measured to the nearest face, not the piece centre.
  // A hit near a joint loads the adjoining members as well as the target.
  strike(tool, hit, dir) {
    if (!hit?.part || hit.part.hidden || (hit.limb && (!hit.limb.hidden || hit.limb.cleared))) return false
    const { power } = tools[tool]
    const { point, part } = hit
    // Loose roadside objects cannot transmit a blow like a connected frame.
    // The blast wave and physical contacts handle subsequent damage.
    const radius = part.street ? Math.min(tools[tool].radius,1.1) : tools[tool].radius
    const strength = power * (0.78 + 0.22 * Math.abs(hit.normal.dot(dir)))
    this.event('hit', part, point, strength)
    if (part.kind === 'wire') return this.lines.sever(part,hit.segment,this)
    this.lines?.impact(point, radius*.55, this)
    if (hit.limb) {
      this.snap(part,hit.limb,dir,strength)
      this.damage(part,Math.min(16,strength*.12),point,dir,true)
      return true
    }
    if (part.stump && !part.loose) part.scar = point.clone().sub(part.pos)
    if (part.loose) {
      if (part.root && part.body.isFixed()) {
        this.fling(part,point,dir,strength)
        return true
      }
      if (part.kind === 'tree' && !part.fragment) {
        this.split(part,false,dir,strength)
        return true
      }
      this.push(part, point, dir, strength)
      if (!part.street && !part.fragment && part.mass > 100 && !thin.has(part.kind)) {
        this.shatter(part, point, dir, strength)
      }
    }
    for (const p of this.parts) {
      if (p.loose) continue
      if (p !== part && (Math.abs(point.x-p.x) > radius+p.half.x || Math.abs(point.z-p.z) > radius+p.half.z)) continue
      const r = p === part ? 0 : p.box.distanceToPoint(point)
      if (r >= radius) continue
      const force = p === part ? strength : strength * (1 - r / radius) ** 1.35 * 0.82
      // A separate building has no continuous reinforcement to carry the blow.
      const transfer = p === part || (!part.street && (p.street || part.building === p.building)) ? 1 : .18
      this.damage(p, force * transfer, point, dir, p === part)
    }
    return true
  }

  damage(p, force, point, dir, direct = false) {
    // Recessed road plates have to be struck directly to pry them out.
    if (p.loose || force <= 0 || (p.kind === 'cover' && !direct)) return
    p.hp = Math.max(0, p.hp - force)
    if (point && !p.offsite && (direct || !p.scar)) {
      p.scar = p.box.clampPoint(point,vec()).sub(p.pos)
      if (p.yaw) p.scar.applyQuaternion(rot.copy(p.quat).invert())
    }
    if (!p.street) this.dirty.add(p.building)
    if (p.hp === 0) this.release(p, point, dir, force, direct)
    else if (direct) this.event('crack', p, point, force)
  }

  push(p, point, dir, force) {
    const v = Math.min(12, force * 28 / (230 + p.mass * 0.46))
    kick.copy(dir).multiplyScalar(v * p.mass)
    kick.y += p.mass * cap(v * 0.16, 1.6)
    temp.copy(point).sub(p.pos).clampLength(0, p.half.length()).add(p.pos)
    p.body.applyImpulseAtPoint(kick, temp, true)
    p.still = 0
    p.speedSq = v * v
    this.moving.add(p)
  }

  release(p, point, dir, force, direct) {
    p.loose = true
    if (p.offsite) this.collateral++
    else {
      this.count++
      this.fallen[p.building]++
    }
    this.event('break', p, p.pos, force)
    if (p.street || p.kind === 'sign') {
      this.destroyed[p.kind]++
      if (p.kind === 'scooter') {
        this.split(p,true)
        this.blasts.push({ at: p.pos.clone(), due: this.time+.14 })
      } else if (p.kind === 'pole' || p.kind === 'tree') {
        this.topple(p,point,dir)
        if (p.marker) this.damage(p.marker,100,p.marker.pos,dir)
      } else if (p.kind === 'planter' || (p.kind === 'barrier' && force >= 48)) {
        this.split(p,false,dir,force)
      } else this.fling(p,point,dir,force)
      return
    }
    if (p.kind === 'glass' || ((direct || force > 1.32*p.max) && !thin.has(p.kind))) {
      this.shatter(p, point ?? p.pos, dir ?? vec(0, -0.5, 0.5), force ?? 16)
      return
    }
    p.bent = p.kind === 'metal'
    p.body.setBodyType(R.RigidBodyType.Dynamic, true)
    p.collider.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
    p.collider.setContactForceEventThreshold(Math.max(4800, p.mass * 34))
    p.released = this.time
    this.moving.add(p)
    if (point && dir) this.push(p, point, dir, force)
    else {
      // Eccentricity between mass and remaining bearings produces the tilt.
      const supports = (p.corners || p.ends || p.peers || p.anchors || []).filter(q => !q.loose)
      const lean = vec(p.tiltX, 0, p.tiltZ)
      for (const q of supports) lean.add(temp.copy(p.pos).sub(q.pos))
      lean.y = 0
      if (lean.lengthSq() < 0.01) lean.set(Math.sin(p.x * 7) * .32, 0, Math.cos(p.z * .8 + p.x * .07))
      lean.normalize()
      p.body.setLinvel({ x: lean.x * 0.68, y: -0.22, z: lean.z * 0.68 }, true)
      p.body.setAngvel({ x: lean.z * 0.85, y: 0.17 * lean.x, z: -lean.x * 0.85 }, true)
      // Adjacent panels released together share a moving edge until it
      // shears. Never attach a moving deck to an intact, fixed floor.
      if (p.neighbors) for (const q of p.neighbors) {
        if (!q.loose || q.hidden || this.time - q.released > .095) continue
        const a = vec().subVectors(q.pos, p.pos).multiplyScalar(.5)
        const b = a.clone().negate().applyQuaternion(rot.copy(q.quat).invert())
        const joint = this.world.createImpulseJoint(R.JointData.spherical(a,b), p.body, q.body, true)
        this.ties.add({ p, q, joint })
      }
    }
  }

  fling(p,point,dir,force) {
    p.body.setBodyType(R.RigidBodyType.Dynamic,true)
    p.body.enableCcd(true)
    p.released = this.time
    p.bent = (p.kind === 'sign' || p.kind === 'fence') && force > 100
    this.moving.add(p)
    const outward = dir ? vec(dir.x,0,dir.z) : vec(0,0,p.z>10 ? -1 : 1)
    const speed = Math.min(10,Math.sqrt(force*28/(p.mass+10)))
    const v = outward.normalize().multiplyScalar(speed)
    v.y = p.kind === 'cover' ? 4.6 : Math.min(4.7,speed*.54)
    // Add torque from the actual contact offset, including off-centre hits.
    const arm = point ? vec().subVectors(point,p.pos).clampLength(0,1) : vec()
    const spin = arm.cross(v).add(vec(v.z,.26*speed,-v.x)).clampLength(0,13)
    p.body.setLinvel(v,true)
    p.body.setAngvel(spin,true)
    p.speedSq = v.lengthSq()
    if (p.kind === 'cover') {
      p.pos.y = .09
      p.body.setTranslation(p.pos,true)
    }
  }

  // Release a bough in its current pose and inherit the velocity of its
  // attachment point, whether the tree is upright or already falling.
  snap(tree,q,dir,force) {
    if (!q.hidden || q.cleared || tree.hidden) return
    const spin = vec().copy(tree.body.angvel())
    const arm = q.offset.clone().applyQuaternion(tree.quat)
    const speed = vec().crossVectors(spin,arm).add(tree.body.linvel())
    tree.extras = tree.extras.filter(c => !q.sockets.includes(c))
    for (const c of q.sockets) {
      this.map.delete(c.handle)
      this.limbs.delete(c.handle)
      this.world.removeCollider(c,true)
    }
    q.sockets = []
    const axis = q.axis.clone().applyQuaternion(tree.quat)
    const launch = dir ? Math.min(6,Math.sqrt(force*4/q.mass)) : 1.4
    speed.addScaledVector(dir || axis,launch)
    speed.y += .48
    spin.addScaledVector(temp.crossVectors(axis,dir || up),launch).addScaledVector(axis,.86)
    this.dropWood(tree,q,arm,speed,spin)
    this.event('branch',q,q.start.clone().applyQuaternion(tree.quat).add(tree.pos))
  }

  dropWood(tree,q,arm,speed,spin) {
    q.quat.copy(tree.quat)
    q.pos.copy(tree.pos).add(arm)
    const axis = temp.copy(q.axis).applyQuaternion(q.quat)
    const clearance = q.half.x+Math.abs(axis.y)*(q.half.y-q.half.x)
    q.pos.y = Math.max(q.pos.y,clearance)
    q.hidden = false
    q.still = q.contactAfter = 0
    q.released = this.time
    q.shed = false
    this.attach(q,false)
    q.body.setLinvel(speed,true)
    q.body.setAngvel(spin,true)
    q.body.enableCcd(true)
    q.speedSq = speed.lengthSq()
    this.moving.add(q)
    if (q.branch) this.destroyed.branches++
  }

  topple(p, point, dir) {
    // A short-lived pivot at the base converts the blow into rotation.
    // The free end can collide with other structures on its way down.
    const lean = vec(dir?.x || 0,0,dir?.z || 0)
    if (lean.lengthSq() < .01) lean.set(.48,0,p.z > 9 ? -1 : 1)
    lean.normalize()
    p.body.setBodyType(R.RigidBodyType.Dynamic,true)
    // Pivot through the centre of the rounded foot to keep the base from
    // penetrating the ground and kicking the pole back up as it tilts.
    if (p.stump) {
      const root = p.stump
      root.hidden = false
      root.pos.copy(p.pos).add(root.offset)
      root.quat.identity()
      root.speedSq = root.still = root.contactAfter = 0
      this.attach(root,true)
      const length = p.trunkHeight-p.cutHeight
      p.collider.setHalfHeight(length/2-p.half.x)
      p.collider.setTranslationWrtParent(vec(0,p.cutHeight+length/2-p.half.y,0))
    }
    const base = vec(p.x,p.half.x+(p.cutHeight || 0),p.z)
    p.hinge = this.world.createImpulseJoint(R.JointData.spherical(base,vec(0,base.y-p.half.y,0)),this.ground,p.body,true)
    p.body.setAngularDamping(.13)
    const rate = p.stump ? .72+Math.min(.34,(point?.y || 0)*.061) : .79
    p.body.setAngvel(vec(lean.z,0,-lean.x).multiplyScalar(rate),true)
    p.body.setLinvel(lean.multiplyScalar((p.half.y-base.y)*rate),true)
    p.released = this.time
    this.falling.add(p)
    this.moving.add(p)
    if (p.kind === 'pole') this.lines?.disconnect(p,this)
    this.event(p.kind === 'tree' ? 'timber' : 'arc',p,point || base)
  }

  split(p, blast, dir, force) {
    if (p.hidden) return
    const velocity = vec().copy(p.body.linvel())
    const spin = vec().copy(p.body.angvel())
    p.pos.copy(p.body.translation())
    p.quat.copy(p.body.rotation())
    this.falling.delete(p)
    this.remove(p)
    const timber = p.kind === 'tree'
    if (timber) {
      p.splitTime = this.time
      this.destroyed.splitTrees++
    }
    for (const [i,q] of p.pieces.entries()) {
      if (!q.hidden || q.cleared) continue
      const arm = q.offset.clone().applyQuaternion(p.quat)
      if (timber) {
        const axis = q.axis.clone().applyQuaternion(p.quat)
        const speed = vec().crossVectors(spin,arm).add(velocity).multiplyScalar(.67)
        speed.addScaledVector(axis,q.branch ? 1.36 : (i-1.5)*.5)
        speed.y += .44+.46*Math.abs(Math.sin(i*4))
        if (dir) speed.addScaledVector(dir,Math.min(4,force*.01))
        const turn = vec().crossVectors(axis,up).multiplyScalar(q.branch ? 2.2 : .83).add(spin)
        this.dropWood(p,q,arm,speed,turn)
        continue
      }
      q.pos.copy(p.pos).add(arm)
      q.pos.y = Math.max(q.pos.y,q.wheel ? .3 : .08)
      q.quat.copy(p.quat)
      if (q.localRotation) q.quat.multiply(q.localRotation)
      if (q.angle) q.quat.multiply(rot.setFromAxisAngle(vec(0,1,0),q.angle))
      q.hidden = false
      q.still = q.contactAfter = 0
      this.attach(q,false)
      const v = vec().crossVectors(spin,arm).add(velocity)
      if (blast) {
        v.set(i%2 ? -2.8 : 2.8,i===0 ? 4.3 : 6.4, i<2 ? i*3-1 : i===2 ? 4.2 : -4.2)
          .applyQuaternion(p.quat)
      } else {
        const speed = Math.min(8,Math.sqrt(force)*.59)
        if (dir) v.set(dir.x,0,dir.z).normalize().multiplyScalar(speed)
        v.addScaledVector(arm.normalize(),2.65)
        v.y += 1.6 + Math.abs(Math.sin(i*4))*2
        q.body.enableCcd(true)
      }
      q.body.setLinvel(v,true)
      q.body.setAngvel(vec(1+i,1.7-i,i%2 ? -2 : 2).multiplyScalar(blast ? 2.5 : .72),true)
      q.speedSq = v.lengthSq()
      this.moving.add(q)
    }
    this.event(blast ? 'blast' : timber ? 'splinter' : 'scatter',p,p.pos)
  }

  shock(at) {
    this.lines?.impact(at,3.2,this)
    for (const p of this.parts) {
      if (p.loose) continue
      const gap = p.box.distanceToPoint(at)
      if (gap >= 3.7) continue
      const dir = vec().subVectors(p.pos,at).normalize()
      this.damage(p, (p.street ? 110 : 63)*(1-gap/3.7),at,dir)
    }
    for (const p of this.moving) {
      if (p.street || p.mass > 2800) continue
      const dir = vec().subVectors(p.pos,at)
      const d = dir.length()
      if (d < 4) this.push(p,at,dir.normalize(),80*(1-d/4))
    }
  }

  stepStreet() {
    while (this.blasts.length && this.blasts[0].due <= this.time) this.shock(this.blasts.shift().at)
    for (const p of this.falling) {
      const tip = vec(0,p.half.y,0).applyQuaternion(p.quat).add(p.pos)
      const t = this.time-p.released
      if (t > .7 && p.hinge) {
        this.world.removeImpulseJoint(p.hinge,true)
        p.hinge = null
      }
      if (p.stump) {
        for (const q of p.pieces) {
          if (!q.branch || !q.hidden || q.cleared) continue
          if (temp.copy(q.end).applyQuaternion(p.quat).y+p.pos.y < p.h*.068) this.snap(p,q)
        }
        if (tip.y < p.h*.11 || (t > 1.3 && p.speedSq < .35)) this.split(p,false)
      } else if (p.kind === 'pole' && !p.hinge && (tip.y < .8 || t > 4)) this.falling.delete(p)
    }
  }

  untie(piece) {
    for (const tie of this.ties) {
      if (tie.p !== piece && tie.q !== piece) continue
      this.world.removeImpulseJoint(tie.joint, true)
      this.ties.delete(tie)
    }
  }

  // Use the impact's local coordinate to choose the position of the fracture.
  // Each cut inherits linear and angular motion from the original member.
  shatter(p, point, dir, force) {
    // Read the post-solver transform before replacing a moving panel.
    p.pos.copy(p.body.translation())
    p.quat.copy(p.body.rotation())
    const spin = vec().copy(p.body.angvel())
    const v = vec().copy(p.body.linvel())
    const cells = fracture(p, point)
    if (p.pieces?.length) {
      // The boards and the remaining glass share the assembly's original mass.
      const boards = p.pieces.reduce((sum,q) => sum+q.mass,0)
      for (const cell of cells) cell.mass *= 1-boards/p.mass
      this.split(p,false,dir,force)
    } else this.remove(p)
    if (p.kind !== 'glass') this.shattered++
    for (const q of cells) {
      if (this.fragments.length === fragmentLimit) {
        // Prefer spent glass and small resting chips over structural rubble.
        let best = Infinity, at = 0
        for (let i=0; i<this.fragments.length; ++i) {
          const piece = this.fragments[i]
          if (piece.cleared) { at = i; break }
          const rank = (piece.kind === 'glass' ? 0 : 5) + (piece.still >= 3 ? 0 : 4) +
            Math.min(4,piece.mass*.002) + i*.004
          if (rank < best) { at = i; best = rank }
          if (rank < 1) break
        }
        const old = this.fragments.splice(at,1)[0]
        if (!old.cleared) {
          this.remove(old)
          this.event('recycle', old)
        }
      }
      this.fragments.push(q)
      this.attach(q, false)
      const arm = q.pos.clone().sub(p.pos)
      const velocity = vec().crossVectors(spin,arm).add(v)
      const impulse = Math.min(3.3,force*.012)
      const away = arm.normalize()
      velocity.addScaledVector(away, impulse)
      q.body.setLinvel(velocity, true)
      q.body.setAngvel(kick.crossVectors(away,dir).multiplyScalar(impulse).add(spin), true)
      this.push(q, point, dir, Math.max(6, force * q.mass/p.mass))
      this.event('fragment', q)
    }
  }

  step() {
    this.tick++
    this.time += stepSize
    this.stepStreet()
    if (this.tick % 3 === 0) {
      for (const index of this.dirty) {
        let changed = false
        stress(this.structures[index], stepSize * 3, (p, ratio) => {
          this.damage(p, p.max * ratio)
          changed = true
        })
        if (!changed) this.dirty.delete(index)
      }
    }
    this.world.step(this.queue)
    const impacts = [], snaps = new Map()
    this.queue.drainContactForceEvents(e => {
      const magnitude = e.totalForceMagnitude() * stepSize
      const a = this.map.get(e.collider1()), b = this.map.get(e.collider2())
      if (magnitude < 20) return
      const [falling, other] = a?.loose && (!b?.loose || a.mass > b.mass) ? [a, b] : [b, a]
      if (!falling?.loose) return
      if (falling.stump && this.time-falling.released > .28) {
        const limb = this.limbs.get(a === falling ? e.collider1() : e.collider2())
        if (limb && magnitude > 66) {
          snaps.set(limb,falling)
          return
        }
      }
      if (other?.stump && !other.loose && falling.speedSq > 4 && magnitude > 75) {
        const limb = this.limbs.get(a === other ? e.collider1() : e.collider2())
        if (limb) {
          snaps.set(limb,other)
          return
        }
      }
      if (other?.street && !other.loose && other.kind !== 'cover' && falling.speedSq > 4) {
        impacts.push([falling,other,magnitude])
        return
      }
      if (magnitude < 430 || falling.speedSq < 3 || magnitude / falling.mass < 1.15 ||
          falling.contactAfter > this.time) return
      falling.contactAfter = this.time + 0.14
      impacts.push([falling, other, magnitude])
    })
    for (const [limb,tree] of snaps) {
      tree.quat.copy(tree.body.rotation())
      tree.pos.copy(tree.body.translation())
      this.snap(tree,limb)
      if (!tree.loose) this.damage(tree,8,limb.pos,null,true)
    }
    for (const [falling, other, impulse] of impacts) {
      if (falling.hidden) continue
      const at = falling.pos.clone()
      at.y = Math.max(0.05, at.y - falling.half.y)
      if (other && !other.loose) {
        other.box.clampPoint(falling.pos, at)
        const towards = vec().subVectors(other.pos, falling.pos).normalize()
        const transfer = other.street ? (bumpable.has(other.kind) ? .23 : .074) :
          other.building === falling.building ? .012 : .0022
        this.damage(other, Math.min(215, impulse*transfer), at, towards)
      }
      if (falling.kind === 'tree' && !falling.fragment && this.time-falling.released > .42 && impulse > 610) {
        this.split(falling,false)
        continue
      }
      if (impulse > falling.mass*1.6) this.untie(falling)
      if (impulse > 1300) this.event('land', falling, at, impulse)
      const rupture = falling.kind === 'slab' ? 2.1 : falling.kind === 'wall' ? 2.7 : 3.7
      if (impulse > Math.max(1400,falling.mass * rupture) && !falling.fragment && this.time - falling.released > .19 &&
          ['slab', 'beam', 'column', 'wall'].includes(falling.kind) && (this.fragments.length < fragmentLimit || falling.kind === 'slab' || impulse > 9800)) {
        this.shatter(falling, at.clone(), vec(0, -1, 0), Math.min(128, impulse / 108))
      }
    }
    for (const p of this.moving) {
      const body = p.body
      if (body.isSleeping()) continue
      p.pos.copy(body.translation())
      p.quat.copy(body.rotation())
      p.speedSq = temp.copy(body.linvel()).lengthSq()
      if (p.branch && !p.shed && p.speedSq > 2 &&
          p.pos.y+temp.copy(p.axis).applyQuaternion(p.quat).y*p.half.y < .5) {
        p.shed = true
        this.event('brush',p,p.pos)
      }
      if (this.tick % 3 === 0 && p.speedSq > 5 && p.mass > 95 && p.pos.y > 2.4) {
        this.lines?.impact(p.pos,Math.min(1.25,p.half.length()*.7),this)
      }
      if (this.tick % 12 !== 0) continue
      const speed = p.speedSq + temp.copy(body.angvel()).lengthSq()
      p.still = speed < 0.06 ? p.still + 1 : 0
      if (p.still >= 5) body.sleep()
    }
  }
}
