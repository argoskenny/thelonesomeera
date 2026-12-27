import {
  Bone,
  Matrix4,
  Quaternion,
  MathUtils,
  Skeleton,
  SkinnedMesh,
  Float32BufferAttribute,
  Uint16BufferAttribute,
} from 'three'
import { Turn } from './motion.js'

// Coordinates are the tailor's bind pose, in cm from the pelvis. The arms
// are solved after the clavicles move, so reaching starts in the chest.
export function dressSpine(torso, skull, width) {
  const garments = torso.children.filter((o) => o.isMesh)
  const bones = [],
    inverses = []
  function make(parent, name, x, y, z = 0) {
    const bone = new Bone()
    bone.name = name
    bone.position.set(x, y, z)
    const rest = bone.position.clone()
    if (parent !== torso) bone.position.sub(parent.userData.rest)
    bone.userData.rest = rest
    parent.add(bone)
    bones.push(bone)
    inverses.push(new Matrix4().makeTranslation(-x, -y, -z))
    return bone
  }
  const base = make(torso, 'pelvis', 0, 0)
  const lumbar = make(base, 'lumbar', 0, 9)
  const chest = make(lumbar, 'thorax', 0, 29)
  const collar = [-1, 1].map((side) => make(chest, side < 0 ? 'right clavicle' : 'left clavicle', side * 5, 46, 1))
  const skeleton = new Skeleton(bones, inverses)
  const turns = bones.map(() => new Turn())
  for (const fabric of garments) {
    const g = fabric.geometry,
      pos = g.attributes.position
    const joints = new Uint16Array(4 * pos.count)
    const weights = new Float32Array(4 * pos.count)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i)
      const waist = MathUtils.smoothstep(y, 6, 24)
      const ribs = MathUtils.smoothstep(y, 21, 40)
      const outer = MathUtils.smoothstep(Math.abs(x), 8.5, width)
      const shoulder = outer * MathUtils.smoothstep(y, 33, 48)
      joints.set([0, 1, 2, x < 0 ? 3 : 4], i * 4)
      // Each transition takes weight from the joint below it. Even in
      // overlapping ramps the total must stay at one to avoid puffed seams.
      weights.set([1 - waist, waist - ribs, ribs - shoulder, shoulder], i * 4)
    }
    g.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
    const cloth = new SkinnedMesh(g, fabric.material)
    cloth.castShadow = fabric.castShadow
    cloth.receiveShadow = fabric.receiveShadow
    cloth.frustumCulled = false
    cloth.bind(skeleton, new Matrix4())
    torso.remove(fabric)
    torso.add(cloth)
  }
  skull.position.y -= 29
  chest.add(skull)
  const matrix = new Matrix4()
  const orientation = new Quaternion()
  const shoulders = collar.map(() => new Matrix4())
  function turn(index, pitch, yaw, roll, rate, dt, reset) {
    const bone = bones[index]
    bone.rotation.set(pitch, yaw, roll, 'YXZ')
    bone.quaternion.copy(turns[index].step(bone.quaternion, dt, reset, rate, 3.8))
    bone.updateMatrix()
  }
  function move(p) {
    const {
      lean,
      twist,
      tilt,
      breath,
      dt,
      reset,
      primary,
      guard,
      stroke,
      load,
      receive,
      cheer,
      effort,
      beckon,
      step,
      flurry,
      brace,
      pressure,
    } = p
    // Lumbar follows hips. The rib cage unwinds last and expands a little
    // with breathing. The two shoulders can move independently of the neck.
    turn(1, lean * 0.46, twist * 0.37, tilt * 0.48, 34, dt, reset)
    chest.scale.set(1 + 0.004 * breath, 1 + 0.005 * breath, 1 + 0.014 * breath)
    turn(2, lean * 0.54 + 0.011 * breath, twist * 0.63, tilt * 0.52, 25, dt, reset)
    matrix.multiplyMatrices(torso.matrix, lumbar.matrix).multiply(chest.matrix)
    orientation.copy(torso.quaternion).multiply(lumbar.quaternion).multiply(chest.quaternion)
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1
      const lead = primary === side
      const arm = lead ? stroke - 0.81 * load - 0.32 * receive : -0.48 * stroke + 0.32 * load
      const reach =
        0.056 +
        0.106 * guard +
        0.12 * arm +
        0.083 * brace +
        0.051 * pressure +
        0.082 * (lead ? 1 : -1) * flurry +
        0.041 * step * side
      const raise =
        0.023 * breath + 0.067 * guard + 0.073 * effort + 0.04 * arm + 0.135 * cheer + 0.13 * beckon * (lead ? 0.48 : 1)
      turn(j + 3, 0, -side * reach, side * raise, 32, dt, reset)
      shoulders[j].multiplyMatrices(matrix, collar[j].matrix)
    }
  }
  function socket(side, out) {
    return out.set(side * (width - 5), 4, -1).applyMatrix4(shoulders[side < 0 ? 0 : 1])
  }
  return { move, socket, matrix, orientation }
}
