// Adapted from the Ximending Busker and Taiwan Railway solvers. PLATEAU armatures have different
// lengths and bind axes. Solve each pose in the model's unscaled Y-up frame.
import * as T from 'three'
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))
const ease = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const { sin, cos, PI, sqrt } = Math,
  tau = 2 * PI
const vec = (...args) => new T.Vector3(...args)
const quat = () => new T.Quaternion()
const X = vec(1, 0, 0),
  Y = vec(0, 1, 0),
  Z = vec(0, 0, 1)
function step(phase, stride, run) {
  const contact = 0.57 - run * 0.19,
    airborne = 1 - contact
  const t = phase - Math.floor(phase)
  const swing = clamp((t - contact) / airborne)
  const advance = stride * (0.5 * contact - t + swing * swing * (3 - 2 * swing))
  // Roll off the ball of the foot, clear the surface, then lead with
  // the heel. Both the angle and its derivative match across phase zero.
  const pitch =
    0.39 * ease(0.39, 0.63, t) * (1 - ease(0.63, 0.91, t)) - 0.115 * (ease(0.81, 0.972, t) + 1 - ease(0, 0.131, t))
  const lift = (0.068 + run * 0.19) * sin(PI * swing) ** 2
  return { advance, pitch, lift }
}

function joint(bone) {
  return {
    bone,
    at: bone.getWorldPosition(vec()),
    basis: bone.getWorldQuaternion(quat()),
    inverse: bone.parent.getWorldQuaternion(quat()).invert(),
  }
}

function apply(j, parent, rotation) {
  j.bone.quaternion.copy(parent).invert().premultiply(j.inverse).multiply(rotation).multiply(j.basis)
}

function chain(a, b, c) {
  const upper = b.at.clone().sub(a.at),
    lower = c.at.clone().sub(b.at)
  const u = upper.length(),
    v = lower.length()
  return {
    a,
    b,
    c,
    u,
    v,
    upper: upper.normalize(),
    lower: lower.normalize(),
    base: vec(),
    goal: vec(),
    elbow: vec(),
    actual: vec(),
    end: quat(),
  }
}
const reach = vec(),
  bend = vec(),
  dir = vec(),
  above = quat(),
  below = quat(),
  temp = quat()
function solve(limb, parent, x, y, z) {
  const { a, b, c, u, v, upper, lower, base, goal } = limb
  reach.subVectors(goal, base)
  const d = clamp(reach.length(), Math.abs(u - v) + 0.001, u + v - 0.0005)
  reach.normalize()
  bend.set(x, y, z)
  bend.addScaledVector(reach, -bend.dot(reach)).normalize()
  const along = (u * u + d * d - v * v) / (2 * d)
  const off = sqrt(Math.max(0, u * u - along * along))
  above.setFromUnitVectors(upper, dir.copy(reach).multiplyScalar(along).addScaledVector(bend, off).normalize())
  below.setFromUnitVectors(
    lower,
    dir
      .copy(reach)
      .multiplyScalar(d - along)
      .addScaledVector(bend, -off)
      .normalize(),
  )
  apply(a, parent, above)
  apply(b, above, below)
  if (limb.end) apply(c, below, limb.end)
  limb.elbow.copy(base).addScaledVector(reach, along).addScaledVector(bend, off)
  limb.actual.copy(reach).multiplyScalar(d).add(base)
}

// Read the support polygon from each shoe, including its own heel height.
function shoe(mesh, leg, toe) {
  const { position, skinWeight, skinIndex } = mesh.geometry.attributes
  const foot = mesh.skeleton.bones.indexOf(leg.c.bone)
  const front = mesh.skeleton.bones.indexOf(toe.bone)
  let floor = Infinity,
    min = Infinity,
    max = -Infinity
  for (let i = 0; i < position.count; i++) {
    for (let j = 0; j < 4; j++) {
      const id = skinIndex.getComponent(i, j)
      if ((id !== foot && id !== front) || skinWeight.getComponent(i, j) < 0.33) continue
      floor = Math.min(floor, position.getY(i))
      max = Math.max(max, position.getZ(i))
      min = Math.min(min, position.getZ(i))
    }
  }
  leg.sole = leg.c.at.y - floor
  leg.heel = leg.c.at.z - min
  leg.toe = max - leg.c.at.z
  leg.pivot = toe
}

export function skeletonPose(root, mesh, background) {
  root.updateMatrixWorld(true)
  const bones = {}
  for (const bone of mesh.skeleton.bones) bones[bone.name] = joint(bone)
  const { Hips: hip, Spine: spine, Spine2: chest, Neck: neck } = bones
  const hipsFrame = hip.bone.parent.matrixWorld.clone().invert()
  const chestFrame = chest.bone.parent === hip.bone ? hip.bone.matrixWorld.clone().invert() : null
  const legs = [],
    arms = []
  for (const side of ['Left', 'Right']) {
    const leg = chain(bones[side + 'UpLeg'], bones[side + 'Leg'], bones[side + 'Foot'])
    shoe(mesh, leg, bones[side + 'ToeBase'])
    legs.push(leg)
    const arm = chain(bones[side + 'Arm'], bones[side + 'ForeArm'], bones[side + 'Hand'])
    const sign = side === 'Left' ? 1 : -1
    arm.bindPalm = basis(vec(sign * 0.34, -1, 0.27), vec(-sign, 0, 0)).invert()
    arm.clavicle = bones[side + 'Shoulder']
    arm.restClavicle = arm.clavicle.bone.position.clone()
    arm.clavicleScale = arm.clavicle.bone.parent.getWorldScale(vec())
    arm.nominal = vec(sign * 0.032, -0.077, 0.016)
    if (!background) {
      arm.bindPalm = basis(Z, vec(0, -1, 0)).invert()
      arm.nominal.set(0, -0.023, 0.103)
    }
    arm.contact = vec()
    arms.push(arm)
  }
  const pelvis = quat(),
    torso = quat(),
    head = quat(),
    shift = vec(),
    pivot = vec()
  const nominal = legs[0].sole - legs[0].c.at.y
  const stride = (legs[0].u + legs[0].v) * 1.54
  const left = vec(),
    right = vec()
  const hands = [left, right]
  const feet = [vec(), vec()]
  const normals = [vec(), vec()]
  const directions = [vec(), vec()]
  const pose = {
    hands,
    feet,
    normals,
    directions,
    arms,
    legs,
    stride,
    stepX: 0,
    stepZ: 1,
    breath: 0,
    yaw: 0,
    bend: 0,
    lean: 0,
    turn: 0,
    pitch: 0,
    roll: 0,
    tilt: 0,
    hip: 0,
    x: 0,
    y: 0,
    z: 0,
    travel: 0,
    pace: 0,
    reachAdjust: 0,
    stance: 0.11,
    run: 0,
    nominal: nominal - 0.023,
    hipAt: hip.at,
    projectFace(point, out) {
      return out
        .copy(point)
        .sub(neck.at)
        .applyQuaternion(head)
        .add(dir.copy(neck.at).sub(spine.at).applyQuaternion(torso))
        .add(pivot)
    },
    commit(prepareHands) {
      const wave = cos(tau * (pose.travel - 0.026)) * pose.pace
      const support = sin(tau * (pose.travel - 0.029)) * pose.pace
      pelvis
        .setFromAxisAngle(Y, pose.hip - 0.069 * wave)
        .multiply(temp.setFromAxisAngle(Z, pose.tilt - 0.034 * support))
      shift.set(pose.x + 0.023 * support, nominal - 0.023 - 0.017 * wave * wave + 0.002 * pose.breath + pose.y, pose.z)
      for (let i = 0; i < 2; i++) {
        const leg = legs[i],
          side = 1 - 2 * i
        const strideAt = step(pose.travel + i * 0.5, pose.stride, pose.run)
        const a = strideAt.pitch * pose.pace
        const rise = pose.pace * strideAt.lift + Math.max(0, sin(a)) * leg.toe + Math.max(0, -sin(a)) * leg.heel
        leg.goal
          .set(
            side * pose.stance + strideAt.advance * pose.pace * pose.stepX,
            leg.sole * cos(a) + rise,
            strideAt.advance * pose.pace * pose.stepZ - 0.036 + side * (1 - pose.pace) * 0.042,
          )
          .add(feet[i])
        leg.base.copy(leg.a.at).sub(hip.at).applyQuaternion(pelvis).add(hip.at)
        const dx = leg.base.x + shift.x - leg.goal.x,
          dz = leg.base.z + shift.z - leg.goal.z
        const ceiling = leg.goal.y + sqrt(Math.max(0, (leg.u + leg.v - 0.003) ** 2 - dx * dx - dz * dz)) - leg.base.y
        shift.y = Math.min(shift.y, ceiling)
        leg.end.setFromAxisAngle(X, a)
      }
      hip.bone.position.copy(hip.at).add(shift).applyMatrix4(hipsFrame)
      hip.bone.quaternion.copy(hip.inverse).multiply(pelvis).multiply(hip.basis)
      for (let i = 0; i < 2; i++) {
        const leg = legs[i]
        leg.base.add(shift)
        solve(leg, pelvis, (1 - 2 * i) * (0.114 + pose.stance * 0.56), 0, 1)
      }
      torso
        .setFromAxisAngle(Y, pose.yaw + 0.104 * wave)
        .multiply(temp.setFromAxisAngle(X, pose.bend + 0.042 * pose.pace + 0.012 * pose.breath))
        .multiply(temp.setFromAxisAngle(Z, pose.lean - 0.019 * support))
      apply(spine, pelvis, torso)
      pivot.copy(spine.at).sub(hip.at).applyQuaternion(pelvis).add(hip.at)
      if (chestFrame) {
        // The oldest female scan parents the upper torso directly to hips.
        apply(chest, pelvis, torso)
        chest.bone.position
          .copy(chest.at)
          .sub(spine.at)
          .applyQuaternion(torso)
          .add(pivot)
          .sub(hip.at)
          .applyQuaternion(temp.copy(pelvis).invert())
          .add(hip.at)
          .applyMatrix4(chestFrame)
      }
      pivot.add(shift)
      head
        .setFromAxisAngle(Y, pose.turn)
        .multiply(temp.setFromAxisAngle(X, pose.pitch))
        .multiply(temp.setFromAxisAngle(Z, pose.roll))
      apply(neck, torso, head)
      prepareHands()
      for (let i = 0; i < 2; i++) {
        const arm = arms[i],
          side = 1 - 2 * i
        arm.base.copy(arm.a.at).sub(spine.at).applyQuaternion(torso).add(pivot)
        if (directions[i].lengthSq() > 0.001) {
          // The target is a palm centre. Subtract the offset from the wrist
          // after accounting for the final hand orientation, not before.
          arm.end = basis(directions[i], normals[i], arm.end || quat()).multiply(arm.bindPalm)
          dir.copy(arm.nominal).applyQuaternion(arm.end)
          arm.goal.copy(hands[i]).sub(dir)
          // Allow a small shoulder extension when the card reader is just beyond reach.
          reach.subVectors(arm.goal, arm.base)
          const protract = clamp(reach.length() - arm.u - arm.v + 0.018, 0, 0.084 + pose.reachAdjust)
          reach.setLength(protract)
          arm.base.add(reach)
          arm.clavicle.bone.position
            .copy(arm.restClavicle)
            .add(
              reach
                .applyQuaternion(temp.copy(torso).invert())
                .applyQuaternion(arm.clavicle.inverse)
                .divide(arm.clavicleScale),
            )
        } else {
          arm.clavicle.bone.position.copy(arm.restClavicle)
          arm.end = null
          const depth = 0.065 - side * cos(tau * (pose.travel - 0.064)) * pose.pace * 0.19 + 0.016 * pose.breath
          const drop = sqrt(Math.max(0.001, (arm.u + arm.v - 0.008) ** 2 - depth ** 2 - 0.003))
          arm.goal.set(arm.base.x + side * (0.052 + 0.008 * pose.breath), arm.base.y - drop, arm.base.z + depth)
        }
        solve(arm, torso, side * 0.49, -0.77, -0.64)
        if (!arm.end) apply(arm.c, below, below)
        arm.contact
          .copy(arm.nominal)
          .applyQuaternion(arm.end || below)
          .add(arm.actual)
      }
    },
  }
  return pose
}

const frame = new T.Matrix4(),
  tangent = vec(),
  normal = vec(),
  cross = vec()
function basis(fingers, palm, result = quat()) {
  tangent.copy(fingers).normalize()
  cross.crossVectors(tangent, palm).normalize()
  normal.crossVectors(cross, tangent)
  return result.setFromRotationMatrix(frame.makeBasis(tangent, normal, cross))
}
