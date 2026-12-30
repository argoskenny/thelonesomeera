import { Vector3, Quaternion, MathUtils } from 'three'
const { lerp, clamp, smoothstep } = MathUtils
const { sin, cos, PI } = Math
const turn = PI * 2
const tap = new Vector3(0, 1.161, -8.115)
const beat = (time, a, b, c, d) => smoothstep(time, a, b) * (1 - smoothstep(time, c, d))

// One motion track per fighter. All beats are driven by the simulation clocks,
// so the card passes the shoulder during the actual collision window.
export function fightPose(actor, id) {
  const left = id === 'dad'
  const sign = left ? 1 : -1
  const height = id === 'granny' ? 1.13 : id === 'aunt' ? 1.245 : 1.356
  const target = new Vector3()
  const desired = actor.cardFrame.clone()
  const axis = new Vector3()
  const offset = new Vector3()
  const roll = new Quaternion()
  const hip = id === 'granny' ? 0.76 : id === 'aunt' ? 0.83 : 0.89
  const motion = {}
  const pose = { combat: motion, cardFrame: actor.cardFrame, [left ? 'leftTarget' : 'target']: target }
  let prevX, prevZ, yaw, lastSpeed, gait, stepX, stepZ, dash, recoil, shoveX, shoveZ
  return (p, dt, t, state, reset) => {
    if (reset) {
      prevX = p.x
      prevZ = p.z
      yaw = p.yaw
      lastSpeed = gait = stepX = dash = recoil = shoveX = shoveZ = 0
      stepZ = 1
    }
    const stunned = p.stun > 0
    const f = p.flight
    const air = f ? Math.min(1, f.age / f.duration) : 0
    const recovery = f ? clamp((f.age - f.duration) / f.recovery, 0, 1) : 0
    const big = f?.heavy && !state.opts?.reduced
    const lift = f ? smoothstep(air, 0, 0.23) * (1 - smoothstep(recovery, 0, 0.81)) : 0
    const flail = lift * (big ? 1 : 0.32)
    const catchStep = big ? beat(recovery, 0.19, 0.63, 0.71, 1) : 0
    const spinning = p.spin > 0
    const spin = spinning ? clamp(1 - p.spin / 0.56, 0, 1) : 0
    const arc = lerp(spin, smoothstep(spin, 0, 1), 0.57)
    const wind = beat(spin, 0, 0.16, 0.79, 1)
    const stroke = p.swing
    const hit = smoothstep(stroke, 0.18, 0.59)
    const drive = beat(stroke, 0, 0.2, 0.59, 1)
    const impact = beat(stroke, 0.19, 0.41, 0.51, 0.86)
    const load = beat(stroke, 0, 0.17, 0.19, 0.4)
    const pay = p.dash || spinning || stunned || stroke ? 0 : p.reach
    const delta = p.yaw - yaw
    yaw += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * (p.dash ? 58 : stroke ? 32 : 21)))
    const rotation = yaw + arc * turn
    const c = cos(rotation),
      s = sin(rotation)
    const dx = p.x - prevX,
      dz = p.z - prevZ
    const d = Math.hypot(dx, dz)
    prevX = p.x
    prevZ = p.z
    // Plant the pivot leg during a spin. A stagger pulls centre of mass
    // along the impact, then the leading boot catches the returning weight.
    if (stunned && recoil < 0.1) {
      const scale = Math.max(0.001, Math.hypot(p.kx, p.kz))
      shoveX = (p.kx * c - p.kz * s) / scale
      shoveZ = (p.kx * s + p.kz * c) / scale
    }
    recoil = lerp(recoil, stunned ? 1 : 0, 1 - Math.exp(-dt * (stunned ? 29 : 14)))
    dash = lerp(dash, p.dash ? 1 : 0, 1 - Math.exp(-dt * (p.dash ? 36 : 15)))
    const travel = Math.min(d, dt * 5.3) * (1 - wind) * (f ? 0 : 1 - 0.72 * recoil)
    const v = dt > 0 ? travel / dt : 0
    const stride = 1 - Math.exp(-dt * 24)
    lastSpeed = lerp(lastSpeed, v, stride)
    if (d > 0.0005) {
      stepX = lerp(stepX, clamp((dx * c - dz * s) / d, -0.53, 0.53), stride)
      stepZ = lerp(stepZ, (dx * s + dz * c) / d, stride)
    }
    gait += travel * 3.46
    const run = smoothstep(lastSpeed, 0.55, 3.85)
    const breath = sin(t * 2.8 + p.index)
    const stumble = recoil * (1 - smoothstep(p.stun, 0.1, 0.42))
    const force = (recoil - 0.76 * stumble) * (1 - 0.83 * flail)
    motion.airborne = !!f
    motion.flail = flail
    motion.kick = f ? sin(air * 9 + p.index * 1.8) : 0
    motion.distance = travel
    motion.stepX = stepX
    motion.stepZ = stepZ
    motion.pay = pay
    motion.twist =
      sign * drive * lerp(0.54, -0.76, hit) +
      0.45 * sin(arc * turn) * wind +
      sign * 0.38 * dash -
      0.31 * shoveX * force
    motion.hip = motion.twist * 0.43 - 0.16 * dash
    motion.bend =
      0.12 * impact - 0.074 * load + 0.49 * dash + 0.35 * force * shoveZ + 0.2 * stumble + 0.11 * wind
    motion.bend += 0.19 * flail + 0.45 * catchStep
    motion.lean =
      -0.35 * shoveX * force + 0.14 * sign * (hit - 0.5) * drive - 0.23 * wind - sign * dash * 0.13
    motion.nod = -0.22 * force + 0.11 * impact + 0.21 * dash - 0.25 * flail + 0.31 * catchStep
    motion.dip = 0.061 * drive + 0.163 * dash + 0.078 * wind + 0.104 * stumble - 0.047 * force
    motion.dip += 0.205 * catchStep
    motion.sway = 0.066 * shoveX * force + sign * 0.062 * drive * (1 - 2 * hit)
    // Shift the torso onto the other foot so the player can see the reach.
    motion.sway -= sign * pay * 0.116
    motion.lean += sign * pay * 0.234
    motion.twist -= (sign * 0.255 + 0.165) * pay
    motion.stance = 0.049 * drive + 0.072 * recoil - 0.049 * wind
    motion.lunge = sign * (0.13 * drive + 0.117 * dash + 0.14 * recoil) * (1 - 0.85 * run)
    motion.lift = sin(turn * arc) * 0.19 * wind + sign * 0.1 * force
    motion.spread = Math.max(wind * 0.93, recoil)
    motion.brace = Math.max(dash, drive, pay * 0.44)
    pose.speed = lastSpeed
    pose.look = 0.084 * breath * (1 - run) + 0.58 * wind + sign * (0.14 - 0.47 * hit) * drive
    pose.talk = state.speaker === id || wind > 0.4 || force > 0.5 || flail > 0.32
    pose.smile = 0.13 - 0.52 * recoil + 0.35 * wind
    actor.root.position.set(p.x, 0, p.z)
    actor.root.rotation.set(0, rotation, 0)
    let x = sign * (0.167 + 0.036 * breath)
    let h = height + 0.024 * breath + run * (0.104 * sin(gait) - 0.06)
    let z = 0.44 + run * (0.105 * sin(gait) + 0.047)
    let pitch = 0.6 + 0.126 * breath
    let swivel = sign * 0.14
    let bank = sign * 0.31
    if (spinning) {
      x = lerp(x, sign * 0.616, wind)
      z = lerp(z, 0.555, wind)
      h = lerp(h, height + 0.146 + 0.21 * sin(arc * turn), wind)
      pitch += 0.84 * wind
      swivel += sign * 0.92 * wind
      bank += sign * 0.34 * wind
    } else if (stroke) {
      const angle = sign * lerp(1.19, -0.82, hit)
      const radius = 0.646 + impact * 0.174
      x = lerp(x, sin(angle) * radius, drive)
      z = lerp(z, cos(angle) * radius, drive)
      h = lerp(h, height + 0.228 - 0.31 * hit, drive)
      pitch += drive * 0.73
      swivel = lerp(swivel, angle, drive)
      bank += sign * 0.42 * drive
    } else if (stunned) {
      x += sign * (0.42 * recoil + 0.1 * flail)
      h += (0.27 + 0.19 * cos(13 * p.stun)) * recoil + 0.21 * flail * motion.kick - 0.42 * catchStep
      z -= 0.253 * recoil
      swivel += sign * 0.95 * recoil
      bank += sign * 0.7 * recoil
    }
    h -= dash * 0.255
    z += dash * 0.184
    pitch += dash * 0.71
    target.set(p.x + x * c + z * s, h, p.z + z * c - x * s).lerp(tap, pay)
    desired.setFromEuler(actor.cardAngles.set(lerp(pitch, PI / 2, pay), swivel * (1 - pay), bank * (1 - pay)))
    actor.cardFrame.slerp(desired, reset ? 1 : 1 - Math.exp(-dt * 39))
    actor.update(dt, t, pose)
    if (f) {
      // Solve both arms in the standing frame first. Then rotate the complete
      // rig, including the card and both wrists, around the moving pelvis.
      const tuck = big ? smoothstep(air, 0.79, 1) * (1 - smoothstep(recovery, 0, 0.54)) : 0
      const rebound = big ? 0.145 * Math.sin(Math.min(1, recovery / 0.47) * PI) : 0
      const flip = big && f.kind === 'spin' ? turn * smoothstep(air, 0.12, 0.96) : 0
      const tilt = (big ? 1.43 : 0.36) * lift + flip
      const height = state.opts?.reduced ? 0.18 * Math.sin(PI * air) : f.height
      axis.set(f.z, 0, -f.x).normalize()
      roll.setFromAxisAngle(axis, tilt)
      actor.root.rotation.y += (p.index % 2 ? 1 : -1) * sin(PI * air) * flail * 0.87
      actor.root.quaternion.premultiply(roll)
      offset.set(0, hip, 0).applyQuaternion(roll)
      actor.root.position.y += hip + height - tuck * (hip - 0.435) + rebound
      actor.root.position.sub(offset)
    }
    return rotation
  }
}
