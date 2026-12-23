import * as T from 'three'
import {
  Forms,
  v,
  tau,
  sin,
  cos,
  abs,
  sqrt,
  max,
  min,
  mix,
  smooth,
  sat,
  style,
  type PersonKind,
  type V,
} from './pedestrianForms'
import {
  body,
  arm,
  leg,
  shoulder,
  hip,
  armY,
  elbowY,
  wristY,
  palmY,
  hipY,
  kneeY,
  ankleY,
  type Limb,
} from './pedestrianBody'
import { portrait } from './pedestrianFace'
import { umbrella } from './pedestrianUmbrella'

import { material } from './pedestrianMaterial'
export type { PersonKind }
const down = v(0, -1, 0)
const poseEuler = new T.Euler(),
  D = v(),
  B = v(),
  P = v(),
  J = v()
// Solve a two-link chain analytically, including the unbent limiting case.
// A configurable pole steers the knee forwards or the elbow outwards.
function reach(r: Limb, bones: T.Bone[], base: V, end: V, pole: V, a: number, b: number) {
  const proximal = bones[r.upper],
    distal = bones[r.lower],
    tip = bones[r.end]
  D.subVectors(end, base)
  const length = max(0.001, D.length())
  D.multiplyScalar(1 / length)
  const d = min(a + b - 0.00001, max(abs(a - b) + 0.00001, length))
  B.copy(pole).addScaledVector(D, -pole.dot(D)).normalize()
  const near = (a * a + d * d - b * b) / (2 * d),
    bias = sqrt(max(0, a * a - near * near))
  J.copy(base).addScaledVector(D, near).addScaledVector(B, bias)
  proximal.position.copy(base)
  distal.position.copy(J)
  // The third joint keeps the contour round through deep bends. Its axis
  // bisects the two limb directions and shares their anatomical pivot.
  const middle = bones[r.middle]
  middle.position.copy(J)
  middle.quaternion.setFromUnitVectors(down, D)
  tip.position.copy(base).addScaledVector(D, d)
  // Parallel-transport the twist of the middle joint into both halves.
  // Independent "down" alignments would spin the raised forearm by 180°.
  proximal.quaternion
    .setFromUnitVectors(D, P.subVectors(J, base).normalize())
    .multiply(middle.quaternion)
  distal.quaternion
    .setFromUnitVectors(D, P.subVectors(tip.position, J).normalize())
    .multiply(middle.quaternion)
}

function movePoint(p: V, joint: T.Bone, pivot: V, output: V) {
  return output.copy(p).sub(pivot).applyQuaternion(joint.quaternion).add(joint.position)
}

export function createPedestrian(index: number, kind: PersonKind) {
  const o = style(index, kind),
    b = new Forms(),
    bones: T.Bone[] = [],
    bind: V[] = []
  const root = new T.Group(),
    figure = new T.Group()
  root.name = '訪客 ' + index + ' · ' + kind
  root.add(figure)
  const bone = (name: string, x: number, y: number, z = 0) => {
    const j = new T.Bone()
    j.name = name
    j.position.set(x, y, z)
    bind.push(j.position.clone())
    bones.push(j)
    return bones.length - 1
  }
  const pelvis = bone('Pelvis', 0, hipY)
  const chest = bone('Spine', 0, 1.014)
  const skull = bone('Neck', 0, 1.453, 0.009)
  const eyelids = bone('Blink', 0, 1.55, 0.103)
  const jaw = bone('Jaw', 0, 1.485, 0.1)
  const brow = bone('Brow', 0, 1.566, 0.106)
  const mouth = bone('Mouth', 0, 1.486, 0.105)
  const ponytail = bone('Ponytail', 0, 1.592, -0.135)
  const limbs: { s: number; arm: Limb; leg: Limb; ankle: V; footTilt: number }[] = []
  body(b, o, pelvis, chest, skull)
  for (const s of [-1, 1]) {
    const suffix = s === 1 ? '.L' : '.R'
    const a = {
      upper: bone('Arm' + suffix, s * shoulder, armY),
      lower: bone('Elbow' + suffix, s * shoulder, elbowY),
      middle: bone('Elbow bend' + suffix, s * shoulder, elbowY),
      end: bone('Hand' + suffix, s * shoulder, wristY),
      fingers: bone('Fingers' + suffix, s * shoulder, palmY - 0.01),
    }
    const l = {
      upper: bone('Thigh' + suffix, s * hip, hipY),
      lower: bone('Knee' + suffix, s * hip, kneeY),
      middle: bone('Knee bend' + suffix, s * hip, kneeY),
      end: bone('Foot' + suffix, s * hip, ankleY),
    }
    arm(b, o, a, s, chest)
    leg(b, o, l, s)
    limbs.push({ s, arm: a, leg: l, ankle: v(), footTilt: 0 })
  }
  const faceBegin = b.size
  portrait(b, o, skull, eyelids, jaw, brow, mouth, ponytail)
  // Store crown samples in bind space. The highest point of the deformed
  // head or cap doubles as the target anchor in the local space of root.
  const crown: V[] = []
  for (let i = faceBegin; i < b.size; i++) {
    if (b.joints[i * 4] === skull && b.pos[3 * i + 1] > 1.525)
      crown.push(v().fromArray(b.pos, i * 3))
  }
  const skin = new T.SkinnedMesh(b.mesh(), material)
  skin.name = '行人 · 全身蒙皮'
  skin.castShadow = skin.receiveShadow = true
  skin.boundingSphere = new T.Sphere(v(0, 1.02, 0), 1.38)
  // Joints are expressed in figure space so the solver stays independent
  // of the caller's world transform, yaw and scene graph updates.
  skin.add(...bones)
  skin.bind(new T.Skeleton(bones))
  figure.add(skin)
  figure.scale.setScalar(o.stature)
  const shade = kind === 'umbrella' ? umbrella(o) : null
  if (shade) figure.add(shade)
  const head = v(),
    temp = v(),
    base = v(),
    goal = v(),
    pole = v(),
    aux = v(),
    cover = v(),
    heading = new T.Matrix4()
  const pelvisBone = bones[pelvis],
    spine = bones[chest],
    neck = bones[skull]
  let clock = index * 2.17,
    phase = (index * 0.372) % 1
  const side = index % 2 ? 1 : -1
  const expression = [eyelids, jaw, brow, mouth, ponytail]
  function update(dt: number, speed: number, fright: number, shield: number, reaction = 0) {
    clock += dt
    // Sample the hit timeline directly. This preserves the short impact pose
    // through slow frames and lets a second hit interrupt any previous escape.
    const t = 2.15 * (1 - sat(fright))
    const recoil = 1 - smooth(t / 0.13)
    const panic = smooth((t + 0.018) / 0.096) * smooth((2.15 - t) / 0.48)
    const curl = smooth((t + 0.02) / 0.214) * smooth((0.98 - t) / 0.37)
    const hunch = reaction === 0 ? curl : 0
    const crouch = reaction === 1 ? smooth((t + 0.036) / 0.308) * smooth((1.54 - t) / 0.415) : 0
    const pop = reaction === 2 ? sat((t - 0.055) / 0.414) : 0
    const hop = 4 * pop * (1 - pop)
    const flail = reaction === 2 ? smooth((t + 0.02) / 0.125) * smooth((0.875 - t) / 0.57) : 0
    const stumble = reaction === 2 ? smooth((t - 0.355) / 0.15) * smooth((1.15 - t) / 0.62) : 0
    const land = stumble * (0.5 + 0.5 * cos((t - 0.52) * 21))
    const sprint = reaction === 3 ? panic : 0
    const launch = sprint * smooth((0.42 - t) / 0.27)
    const peek =
      side *
      sprint *
      (0.96 * smooth((t - 0.318) / 0.23) * smooth((1.05 - t) / 0.39) -
        0.58 * smooth((t - 1.11) / 0.27) * smooth((1.78 - t) / 0.31))
    const tremor = sin(31 * t + index) * (0.6 * hunch + crouch)
    const guard = reaction === 0 || reaction === 1 ? panic : 0
    const screen = guard * smooth((2.04 - t) / 0.65)
    const rate = max(0, speed) / o.stature
    const jog = smooth(
      (rate - (kind === 'runner' ? 1.05 : 1.35)) / (kind === 'runner' ? 0.94 : 1.02),
    )
    const moving = smooth(rate / 0.57)
    const cadence = 0.72 + rate * 0.216 + 0.192 * sprint
    phase = (phase + dt * cadence * moving) % 1
    const swing = sin(tau * phase),
      twist = cos(tau * phase)
    const shielded = sat(shield)
    const support = mix(0.563, 0.347, jog)
    const stride = min(0.711, (rate * support) / cadence)
    let height = 0.882 - 0.014 * moving + 0.056 * jog * abs(swing)
    for (const l of limbs) {
      const u0 = (phase + (l.s === 1 ? 0.5 : 0)) % 1
      const air = u0 > support
      const u = air ? (u0 - support) / (1 - support) : u0 / support
      const arc = air ? sin(u * Math.PI) : 0
      const roll = air ? arc * (1.29 - u * 1.96) : max(0, u - 0.77) * 1.24 - max(0, 0.24 - u) * 0.76
      const lead = l.s === side
      l.footTilt =
        roll * moving * (0.54 + jog * 0.62) +
        hop * (lead ? -0.21 : 0.78) +
        launch * (lead ? -0.17 : 0.36)
      const z =
        stride * (air ? smooth(u) - 0.5 : 0.5 - u) +
        (lead ? 1 : -1) * (0.069 * guard + 0.151 * hop + 0.18 * launch)
      const y =
        ankleY +
        arc * moving * (0.086 + 0.146 * jog + 0.057 * sprint) +
        max(-sin(l.footTilt) * 0.071, sin(l.footTilt) * 0.174) +
        hop * (lead ? 0.346 : 0.283) +
        launch * (lead ? 0.134 : 0)
      l.ankle.set(
        l.s * (hip + 0.01 + 0.044 * hunch + 0.09 * crouch + 0.087 * hop + 0.11 * stumble),
        y,
        z,
      )
      height = min(height, y + sqrt(max(0.01, 0.811 ** 2 - z * z)) - 0.004)
    }
    const slip = side * stumble * sin(18 * t - 6.5)
    const sink =
      0.142 * hunch + 0.461 * crouch + 0.116 * land + 0.053 * launch + 0.04 * recoil - 0.208 * hop
    pelvisBone.position.set(
      -0.023 * moving * swing + 0.063 * slip,
      height - sink + 0.009 * tremor,
      -0.069 * hunch - 0.192 * crouch - 0.037 * land,
    )
    pelvisBone.rotation.set(
      0.145 * crouch,
      0.076 * moving * twist + 0.14 * side * flail,
      0.033 * moving * swing + 0.061 * slip,
    )
    movePoint(bind[chest], pelvisBone, bind[pelvis], spine.position)
    const lean =
      0.018 +
      0.041 * moving +
      0.139 * jog +
      0.009 * sin(clock * 2.6) +
      0.15 * recoil +
      0.705 * hunch +
      0.71 * crouch +
      0.152 * screen -
      0.31 * flail +
      0.356 * land +
      0.316 * launch +
      0.129 * sprint +
      0.029 * tremor
    const sway =
      -twist * moving * (0.104 + 0.073 * jog + 0.078 * sprint) +
      0.365 * peek +
      side * (0.13 * flail + 0.095 * guard)
    spine.rotation.set(
      lean,
      sway,
      0.031 * moving * swing -
        0.21 * slip +
        0.058 * tremor +
        side * (0.087 * flail - 0.12 * launch),
      'YXZ',
    )
    movePoint(bind[skull], spine, bind[chest], neck.position)
    const glance = 0.136 * sin(clock * 0.97) + 0.077 * sin(clock * 1.67)
    neck.rotation.set(
      0.012 +
        0.046 * jog +
        0.032 * sin(clock * 1.49) -
        0.163 * (1 - moving) * (1 - panic) +
        0.396 * recoil +
        0.843 * hunch +
        0.64 * crouch +
        0.204 * screen -
        0.278 * flail +
        0.269 * land +
        0.083 * tremor -
        0.124 * abs(peek) +
        0.17 * launch,
      glance * (1 - 0.64 * jog) +
        sway * 0.46 +
        1.18 * peek +
        side * (0.27 * stumble - 0.29 * flail + 0.19 * guard * sin(t * 9)),
      0.035 * sin(clock * 2.19) +
        side * (0.17 * recoil - 0.133 * flail + 0.119 * guard) +
        0.072 * tremor -
        0.28 * slip,
      'YXZ',
    )
    // Blink on contact, then open eyes and jaw in two pulses as the victim
    // yells and gasps. The lower lip moves with the mandible, not the nose.
    const blink = clock % 3.29
    const shock = smooth((t + 0.02) / 0.128) * smooth((1.31 - t) / 0.68)
    const squint = max(recoil, guard * (0.58 + 0.41 * sin(t * 18)), land)
    const gape =
      panic * (0.21 + 0.091 * sin(t * 21)) + shock * (0.56 + 0.13 * sin(t * 12)) + 0.18 * flail
    for (const i of expression) {
      const j = bones[i]
      movePoint(bind[i], neck, bind[skull], j.position)
      j.quaternion.copy(neck.quaternion)
      if (i === eyelids)
        j.scale.y = max(
          0.05,
          (1 + 0.38 * shock + 0.16 * panic) *
            (1 - squint) *
            mix(min(1, abs(blink - 0.084) / 0.084), 1, panic),
        )
      if (i === brow)
        j.position.add(
          temp
            .set(0, 0.011 * shock + 0.004 * panic - 0.004 * squint, 0.002 * shock)
            .applyQuaternion(neck.quaternion),
        )
      if (i === jaw)
        j.position.add(temp.set(0, -0.025 * gape, -0.002 * gape).applyQuaternion(neck.quaternion))
      if (i === mouth) {
        j.scale.y = 1 + 7.5 * gape
        j.scale.x = 1 + 0.12 * gape
      }
      if (i === ponytail) {
        j.rotateX(
          0.23 * moving * sin(phase * tau * 2) +
            0.43 * hop -
            0.24 * land -
            0.32 * recoil +
            0.22 * guard,
        )
        j.rotateZ(0.19 * moving * swing + 0.13 * tremor)
      }
    }
    const m = heading.makeRotationFromQuaternion(neck.quaternion).elements
    let top = -Infinity,
      highest = crown[0]
    for (const p of crown) {
      const y = p.x * m[1] + p.y * m[5] + p.z * m[9]
      if (y > top) {
        top = y
        highest = p
      }
    }
    movePoint(highest, neck, bind[skull], head)
    for (const l of limbs) {
      const { s, arm: a, leg: g } = l
      movePoint(bind[g.upper], pelvisBone, bind[pelvis], base)
      reach(
        g,
        bones,
        base,
        l.ankle,
        pole.set(s * (0.066 + 0.24 * crouch + 0.27 * hop + 0.11 * hunch), 0, 1),
        hipY - kneeY,
        kneeY - ankleY,
      )
      bones[g.end].rotation.set(l.footTilt, s * (0.088 + 0.31 * crouch + 0.17 * stumble), 0, 'YXZ')
      movePoint(bind[a.upper], spine, bind[chest], base)
      const carry = shade && s === 1
      // Arms swing opposite to the legs. The forearm bends into a higher
      // running guard and the free hand folds over the struck side of the head.
      const move = -s * twist * moving
      const upper = mix(
        0.127 + 0.467 * jog + move * (0.423 + 0.221 * jog + 0.219 * sprint),
        s === side ? 1.53 : -0.59,
        launch,
      )
      const lower = upper - mix(0.34 + 1.19 * jog + 0.137 * sprint, 1.67, launch)
      goal.copy(base)
      goal.x += s * (0.068 - 0.03 * jog)
      goal.y -= 0.284 * cos(upper) + 0.25 * cos(lower)
      goal.z -= 0.284 * sin(upper) + 0.25 * sin(lower)
      pole.set(s * 0.31, -0.027, -1)
      const wrist = bones[a.end]
      wrist.quaternion.setFromEuler(poseEuler.set(lower, 0.09 * s, s * 0.07))
      if (carry && shade) {
        const lifting = smooth((shielded - 0.024) / 0.484)
        const spread = smooth((shielded - 0.207) / 0.566)
        const raised = 1.261 + 0.018 * moving * swing
        goal.set(
          0.317 - 0.109 * lifting + base.x - s * shoulder,
          mix(0.889 + height - 0.87, raised + height - 0.86, lifting) - sink + 0.094 * panic,
          0.108 + 0.118 * lifting + 0.123 * sin(Math.PI * lifting) + base.z,
        )
        pole.set(0.48, -1, -0.61)
        wrist.quaternion.setFromEuler(poseEuler.set(-1.01 - 0.35 * lifting, 0.09, 0.198))
        shade.morphTargetInfluences![0] = spread
        shade.rotation.set(
          (2.69 - 0.917 * crouch - 0.376 * panic) * (1 - lifting) -
            0.18 * lifting +
            0.026 * moving * swing,
          0.093 * sin(clock * 1.3),
          -0.261 + 0.477 * lifting,
          'ZXY',
        )
      } else {
        const coverWeight = screen * smooth((t + (s === side ? 0.015 : -0.014)) / 0.137)
        if (coverWeight > 0) {
          temp.set(s * 0.105, 1.626 + s * 0.005, 0.021 + s * 0.019)
          movePoint(temp, neck, bind[skull], cover)
          goal.lerp(cover, coverWeight)
          goal.x += s * 0.156 * sin(coverWeight * Math.PI)
          goal.z += 0.211 * sin(coverWeight * Math.PI)
          pole.lerp(aux.set(s * 0.881, -0.14, 1).applyQuaternion(neck.quaternion), coverWeight)
          temp
            .set(-s * 0.105, 0.056, -0.028)
            .normalize()
            .applyQuaternion(neck.quaternion)
          wrist.quaternion.slerp(quat.setFromUnitVectors(down, temp), coverWeight)
        }
        if (flail + stumble > 0) {
          const raised = s === side
          const intensity = max(flail, stumble)
          const flutter = sin(t * 23 + s) * 0.062
          cover.copy(base)
          cover.x += s * (0.249 + 0.169 * stumble + flutter)
          cover.y += (raised ? 0.413 : 0.33) * flail + 0.27 * slip * s + flutter
          cover.z += raised ? 0.095 : 0.198
          goal.lerp(cover, intensity)
          pole.lerp(aux.set(s * 0.86, -0.54, -0.43), intensity)
          temp.set(s * (0.27 + flutter), 0.91 - 0.8 * stumble, 0.16).normalize()
          wrist.quaternion.slerp(quat.setFromUnitVectors(down, temp), intensity)
        }
      }
      reach(a, bones, base, goal, pole, armY - elbowY, elbowY - wristY)
      if (a.fingers !== undefined) {
        const fingers = bones[a.fingers]
        movePoint(bind[a.fingers], wrist, bind[a.end], fingers.position)
        fingers.quaternion.copy(wrist.quaternion)
        if (!carry) {
          fingers.scale.z = 1 + 0.46 * flail + 0.31 * stumble + 0.16 * screen
          fingers.rotateZ(
            s * (0.39 * flail + 0.26 * stumble - 0.29 * screen - 0.67 * sprint - 0.27 * jog),
          )
        }
      }
      if (carry && shade) {
        shade.position
          .set(-0.021, palmY - wristY + 0.013, 0)
          .applyQuaternion(wrist.quaternion)
          .add(wrist.position)
      }
    }
    head.multiplyScalar(o.stature)
  }
  const quat = new T.Quaternion()
  update(0, 0, 0, 0)
  return { root, head, update, skin, shade }
}
