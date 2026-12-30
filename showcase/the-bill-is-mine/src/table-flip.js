import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { contactShadow } from './cast-props.js'
import { seeded } from './restaurant-kit.js'

const { cuboid, cylinder } = RAPIER.ColliderDesc

// Dimensions are half-extents in each movable mesh's local frame.
function shape(world, body, kind) {
  function attach(desc, mass, y, z = 0) {
    desc.setTranslation(0, y, z).setMass(mass).setFriction(0.69).setRestitution(0.23)
    world.createCollider(desc, body)
  }
  switch (kind) {
    case 'table':
      attach(cylinder(0.049, 0.957), 7.5, 0.758)
      attach(cylinder(0.32, 0.26), 2.1, 0.412)
      attach(cylinder(0.066, 0.517), 2.7, 0.067)
      break
    case 'chair':
      attach(cuboid(0.244, 0.052, 0.228), 1.53, 0.415)
      attach(cuboid(0.232, 0.283, 0.038), 0.78, 0.755, -0.233)
      attach(cuboid(0.22, 0.18, 0.21), 0.54, 0.18)
      break
    case 'pot':
      attach(cylinder(0.131, 0.193), 0.89, 0.137)
      break
    case 'plate':
      attach(cylinder(0.022, 0.187), 0.24, 0.022)
      break
    case 'food':
      attach(cylinder(0.047, 0.137), 0.14, 0.052)
      break
    case 'bowl':
      attach(cylinder(0.046, 0.087), 0.125, 0.046)
      break
    case 'cup':
      attach(cylinder(0.047, 0.046), 0.102, 0.048)
      break
    case 'sticks':
      attach(cuboid(0.014, 0.009, 0.114), 0.029, 0)
      break
  }
}

export function tableFlips(scene, world, settings) {
  const parts = settings.map(({ loose }) =>
    loose.children.map((mesh) => ({
      mesh,
      home: mesh.position.clone(),
      rotation: mesh.quaternion.clone(),
      body: null,
    })),
  )
  const shade = contactShadow()
  const shadows = new T.InstancedMesh(shade.geometry, shade.material, settings.length * 9)
  shadows.frustumCulled = false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const stamp = new T.Object3D()
  scene.add(shadows)
  let active = 0

  function clear() {
    for (const [i, list] of parts.entries()) {
      settings[i].intact.visible = true
      settings[i].loose.visible = false
      for (const o of list) {
        if (o.body) world.removeRigidBody(o.body)
        o.body = null
        o.mesh.visible = true
        o.mesh.position.copy(o.home)
        o.mesh.quaternion.copy(o.rotation)
      }
    }
    active = 0
    sync()
  }
  function crash({ index, x, z, speed }, reduced) {
    const { origin, intact, loose } = settings[index]
    if (!intact.visible) return
    intact.visible = false
    loose.visible = true
    active++
    const rnd = seeded(984 + index * 97 + Math.round(141 * speed))
    const force = T.MathUtils.clamp(speed / 8.4, 0.84, 1.18)
    for (const o of parts[index]) {
      const { mesh, home, rotation } = o
      const kind = mesh.name
      const table = kind === 'table',
        chair = kind === 'chair'
      const lift = table ? 3.3 : chair ? 1.9 + rnd() * 1.65 : 3.5 + rnd() * 2.7
      const push = table ? 2.48 : chair ? 2.4 + rnd() : 1.35 + rnd() * 1.84
      const scatter = table ? 0 : chair ? 1.92 : 2.62
      const roll = table ? 6.36 : chair ? 5.3 + rnd() * 5.1 : 6.1 + rnd() * 10
      const factor = reduced && !table ? 0.55 : 1
      // The near-left table has very little clearance next to the fish
      // tank. Its far side catches on the tank and pitches along the glass.
      const glass = index === 2 && table && x < -0.56
      const slide = z > 0 ? 1 : -1
      const dx = push * force * (glass ? -0.22 : x) + scatter * home.x
      const dz = push * force * (glass ? slide * 0.95 : z) + scatter * home.z
      const axis =
        (glass ? Math.atan2(-0.16, slide) : Math.atan2(x, z)) + (rnd() - 0.5) * (table ? 0.21 : 2.7)
      const desc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(home.x + origin.position.x, home.y, home.z + origin.position.z)
        .setRotation(rotation)
        .setLinvel(dx * factor, lift * factor, dz * factor)
        .setAngvel({
          x: Math.cos(axis) * roll * factor,
          y: (rnd() - 0.5) * (table ? 1 : 6),
          z: -Math.sin(axis) * roll * factor,
        })
        .setAngularDamping(table ? 0.41 : 0.8)
        .setLinearDamping(0.35)
        .setCcdEnabled(kind === 'sticks' || kind === 'plate')
      o.body = world.createRigidBody(desc)
      shape(world, o.body, kind)
    }
  }
  function sync() {
    shadows.count = 0
    for (const [i, list] of parts.entries()) {
      const offset = settings[i].origin.position
      for (const { mesh, body } of list) {
        if (body && !body.isSleeping()) {
          mesh.position.copy(body.translation()).sub(offset)
          mesh.quaternion.copy(body.rotation())
        }
        const table = mesh.name === 'table'
        if (!table && mesh.name !== 'chair') continue
        // Project the centre of mass, not the origin (at the feet), to
        // keep the contact darkening underneath an overturned piece.
        stamp.position
          .set(0, table ? 0.54 : 0.44, 0)
          .applyQuaternion(mesh.quaternion)
          .add(mesh.position)
          .add(offset)
        const r = (table ? 2.88 : 0.91) * (1 + Math.max(0, stamp.position.y - 0.56) * 0.2)
        stamp.position.y = 0.008
        stamp.scale.set(r, 1, r * 1.16)
        stamp.updateMatrix()
        shadows.setMatrixAt(shadows.count++, stamp.matrix)
      }
    }
    shadows.instanceMatrix.needsUpdate = true
  }
  clear()
  return {
    clear,
    crash,
    sync,
    get active() {
      return active
    },
  }
}
