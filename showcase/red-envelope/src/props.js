import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
const V = T.Vector3
export const initPhysics = () => RAPIER.init()

// Share the detailed mesh, materials and left/right outline with the
// worn sandal. Rapier's origin is the middle of the sole, in metres.
function slipper(actor) {
  const shoe = new T.Group()
  const size = actor.slipper.parent.parent.scale.x
  const mesh = actor.slipper.clone()
  mesh.scale.setScalar(size)
  mesh.position.set(0, 8.04 * size, -5.92 * size)
  mesh.visible = true
  shoe.add(mesh)
  return shoe
}

// Contact solvers allow a little overlap. At impact use the bottom of
// the actual tilted mesh, including piping and tread, for floor contact.
function restOnFloor(shoe) {
  if (shoe.position.y > 0.18) return
  const mesh = shoe.children[0]
  const { x, y, z, w } = shoe.quaternion
  const i = 2 * (x * y + z * w),
    j = 1 - 2 * (x * x + z * z),
    k = 2 * (y * z - x * w)
  const p = mesh.geometry.attributes.position.array
  let lowest = Infinity
  for (let a = 0; a < p.length; a += 3) lowest = Math.min(lowest, i * p[a] + j * p[a + 1] + k * p[a + 2])
  const bottom = lowest * mesh.scale.x + mesh.position.y * j + mesh.position.z * k
  shoe.position.y = Math.max(shoe.position.y, 0.0001 - bottom)
}
export class Props {
  constructor(scene, room, fighters) {
    this.scene = scene
    this.list = [{ mesh: room.chair, kind: 'chair' }, ...room.items]
    for (const [id, actor] of fighters.entries()) {
      this.list.push({ mesh: new T.Group(), kind: 'slipper', id })
      this.fitSlipper(id, actor)
    }
    for (const o of this.list) {
      o.home = o.mesh.position.clone()
      o.rot = o.mesh.quaternion.clone()
    }
    this.reset()
  }
  fitSlipper(id, actor) {
    const item = this.list.find((o) => o.kind === 'slipper' && o.id === id)
    const mesh = slipper(actor)
    this.scene.remove(item.mesh)
    this.scene.add(mesh)
    item.mesh = mesh
    const shoe = mesh.children[0]
    item.hull = Float32Array.from(
      shoe.geometry.userData.hull,
      (v, j) => v * shoe.scale.x + shoe.position.getComponent(j % 3),
    )
  }
  reset() {
    this.world?.free()
    const w = (this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }))
    w.timestep = 1 / 120
    const C = RAPIER.ColliderDesc
    w.createCollider(C.cuboid(6, 0.1, 6).setTranslation(0, -0.1, 0).setFriction(0.68))
    w.createCollider(C.cuboid(0.825, 0.032, 0.38).setTranslation(0, 0.432, -1.52))
    w.createCollider(C.cuboid(5, 1, 0.1).setTranslation(0, 1, -2.38))
    w.createCollider(C.cuboid(5, 1, 0.1).setTranslation(0, 1, 2.42))
    for (const x of [-4, 4]) w.createCollider(C.cuboid(0.1, 1, 3).setTranslation(x, 1, 0))
    this.acc = 0
    this.active = false
    for (const o of this.list) {
      o.mesh.position.copy(o.home)
      o.mesh.quaternion.copy(o.rot)
      o.mesh.visible = o.kind !== 'slipper'
      o.flying = false
      const body = (o.body = w.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(...o.home.toArray())
          .setRotation(o.rot)
          .setLinearDamping(0.24)
          .setAngularDamping(0.69)
          .setCcdEnabled(true),
      ))
      const r = o.radius || 0.042
      if (o.kind === 'chair') {
        w.createCollider(C.cuboid(0.165, 0.028, 0.165).setTranslation(0, 0.415, 0), body)
        for (const x of [-0.128, 0.128])
          for (const z of [-0.128, 0.128]) {
            w.createCollider(C.cuboid(0.02, 0.19, 0.02).setTranslation(x, 0.19, z), body)
          }
      } else if (o.kind === 'slipper') {
        w.createCollider(C.convexHull(o.hull).setRestitution(0.415).setFriction(0.735), body)
      } else {
        const shape = o.kind === 'seed' ? C.cuboid(r * 0.5, r * 0.36, r) : C.ball(r)
        w.createCollider(shape.setRestitution(0.44).setFriction(0.65), body)
      }
      body.setEnabled(false)
    }
  }
  launch(o, v, spin) {
    this.active = true
    o.flying = true
    o.mesh.visible = true
    o.body.setEnabled(true)
    o.body.setLinvel(v, true)
    o.body.setAngvel(spin, true)
  }
  event(type, a) {
    if (type === 'table') {
      for (const o of this.list) {
        if (!['orange', 'seed'].includes(o.kind) || o.flying) continue
        this.launch(
          o,
          new V(Math.random() * 3 - 1.5, 1.5 + Math.random() * 1.5, 1.35 + Math.random() * 2),
          new V(8, 3, 6),
        )
      }
    } else if (type === 'slipper') {
      const o = this.list.find((s) => s.id === a.id)
      o.body.setTranslation(new V(a.x, 0.09, a.z), true)
      this.launch(o, new V(-a.kx * 0.31, 3.68, -a.kz * 0.31 + 0.18), new V(13, 1, 3))
    }
  }
  step(dt, players) {
    const seat = this.list[0]
    let hit = false
    for (const a of players) {
      const d = new V().set(a.x, 0, a.z).sub(seat.mesh.position)
      d.y = 0
      if (d.length() < 0.47 && !seat.flying) {
        hit = true
        d.normalize().multiplyScalar(-2.5)
        this.launch(seat, new V(d.x, 1.7, d.z), new V(d.z * 3.6, 0.8, -d.x * 3.6))
      }
      if (seat.flying && d.length() < 0.37 && seat.body.isSleeping()) {
        seat.body.setLinvel(new V(-d.x * 4, 1, -d.z * 4), true)
      }
    }
    if (!this.active) return hit
    this.acc += dt
    while (this.acc >= 1 / 120) {
      this.world.step()
      this.acc -= 1 / 120
    }
    for (const o of this.list)
      if (o.flying) {
        o.mesh.position.copy(o.body.translation())
        o.mesh.quaternion.copy(o.body.rotation())
        if (o.kind === 'slipper') restOnFloor(o.mesh)
      }
    return hit
  }
  capture() {
    return this.list.map((o) => (o.flying ? [...o.mesh.position.toArray(), ...o.mesh.quaternion.toArray()] : null))
  }
  restore(frame) {
    frame.forEach((v, i) => {
      const o = this.list[i]
      o.mesh.visible = !!v || o.kind !== 'slipper'
      if (v) {
        o.mesh.position.fromArray(v)
        o.mesh.quaternion.fromArray(v, 3)
        if (o.kind === 'slipper') restOnFloor(o.mesh)
      } else {
        o.mesh.position.copy(o.home)
        o.mesh.quaternion.copy(o.rot)
      }
    })
  }
}
