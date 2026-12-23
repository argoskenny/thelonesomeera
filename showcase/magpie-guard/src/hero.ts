import { Group, MathUtils, MeshStandardMaterial, Object3D, SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export interface HeroPose {
  time: number
  grounded: boolean
  speed: number
  climb: number
  clearance?: number
  flap: number
  dive: number
  bank: number
  strike?: number
  amble?: number
  perched?: boolean
  look: number
}

const { sin, cos, PI, abs, min, max, atan2, acos, hypot } = Math
const { clamp, lerp, damp } = MathUtils
const smooth = (v: number) => MathUtils.smoothstep(v, 0, 1)
const cycle = 2 * PI
const footRest = atan2(12, 31)
const legRest = atan2(-11, 29)
const femur = hypot(11, 29)
const tarsus = hypot(12, 31)
const sides = [-1, 1] as const

/**
 * The model embeds its rest weights, folded and extended pennaceous surfaces,
 * and an AO-modulated color channel. Relative joints use Blender axes (forward
 * +Y, up +Z). The root bone carries the GLTF axis conversion.
 */
export async function createHero() {
  const { scene } = await new GLTFLoader().loadAsync('./birds/magpie.glb')
  const root = new Group()
  root.name = 'Taiwan Blue Magpie'
  root.add(scene)
  const joints: Record<string, Object3D> = {}
  scene.traverse((o) => {
    joints[o.name] = o
    if (!(o instanceof SkinnedMesh)) return
    o.frustumCulled = false
    o.castShadow = o.receiveShadow = true
    const mat = o.material as MeshStandardMaterial
    if (mat.map) mat.map.anisotropy = 4
    if (mat.normalMap) mat.normalMap.anisotropy = 4
    if (o.name === 'Catchlight') {
      mat.emissive.setHex(0xdffaff)
      mat.emissiveIntensity = 0.4
      o.castShadow = false
    }
  })
  const beak = joints.Muzzle
  const body = joints.Body
  const wings = (joints.Remiges as SkinnedMesh).morphTargetInfluences!
  const claws = (joints.Keratin as SkinnedMesh).morphTargetInfluences!
  const tail = (joints.Rectrices as SkinnedMesh).morphTargetInfluences!
  const limbs = sides.map((s) => {
    const side = s === 1 ? 'R' : 'L'
    return {
      s,
      scapula: joints['Scapula' + side],
      wrist: joints['Wrist' + side],
      finger: joints['Finger' + side],
      thigh: joints['Leg' + side],
      heel: joints['Foot' + side],
      toes: joints['Toes' + side],
      lid: joints['Lid' + side],
      eye: joints['Eye' + side],
    }
  })

  let stride = 0,
    wingbeat = 0,
    motion = 0,
    power = 0
  let airborne = 0,
    lift = 0,
    touchdown = 0,
    look = 0,
    tuck = 0,
    grip = 0,
    rudder = 0,
    tip = 0
  let lastGround = true,
    lastTime = -1

  function update(dt: number, p: HeroPose) {
    const { time: t, grounded, speed, bank } = p
    const strike = clamp(p.strike ?? 0, 0, 1)
    const land = grounded ? 1 : 0
    if (lastTime > t + 0.02) {
      airborne = grounded ? 0 : 1
      power = motion = lift = touchdown = stride = look = tuck = rudder = tip = 0
      lastGround = grounded
    }
    const onBranch = !!p.perched && grounded
    grip = damp(grip, onBranch ? 1 : 0, onBranch ? 8 : 22, dt)
    lastTime = t
    if (lastGround !== grounded) {
      if (grounded) touchdown = 1
      else {
        wingbeat = -0.65
        lift = 1
      }
      lastGround = grounded
    }
    dt = min(0.06, dt)
    lift = max(0, lift - dt * 3.4)
    touchdown = max(0, touchdown - dt * 3.7)
    airborne = clamp(airborne + dt * (grounded ? -4.2 : 7.4), 0, 1)
    const fly = smooth(airborne)
    const launching = lift * (1 - land)
    const landing = sin(PI * touchdown)
    const climb = clamp(p.climb * 0.155, -1, 1)
    const run = smooth((speed - 0.88) * 0.56)
    motion = damp(motion, land * smooth(speed * 3.6), 15, dt)
    const step = motion * (1 - fly)
    const aware = 1 - max(step, fly, strike)
    const breath = sin(3.33 * t + 0.39 * sin(1.31 * t))
    const scan = Math.tanh(5 * sin(2.14 * t + sin(2.76 * t))) * (0.55 + 0.28 * sin(1.18 * t))
    const anticipation = clamp(p.look, -1.17, 1.17)
    look = damp(
      look,
      clamp(anticipation + aware * scan * (1 - smooth(abs(anticipation) * 1.45)), -1.17, 1.17) *
        (1 - strike),
      17,
      dt,
    )
    power = damp(power, clamp(max(p.flap, launching, climb * 0.8), 0, 1), 16, dt)
    tuck = damp(tuck, p.dive * (1 - power) * fly * (1 - strike), 11, dt)
    stride = (stride + cycle * dt * min(5.36, speed / lerp(0.161, 0.233, run))) % cycle
    wingbeat = (wingbeat + cycle * dt * (3.42 + 1.44 * power + 0.43 * abs(bank))) % cycle
    const oscillation = sin(wingbeat)
    const extension = smooth(airborne * 1.16)
    const beat = power * extension * (1 - tuck) * (1 - land) * (1 - 0.93 * strike)
    const low = (1 - smooth((p.clearance ?? 1) / 0.32)) * extension
    const counter = sin(2 * stride + 0.16)
    const stepBob = step * ((0.0026 + 0.0013 * run) * counter - 0.004)
    const crouch = 0.011 * landing + 0.03 * strike + 0.0038 * grip
    const chest =
      0.084 +
      0.0012 * breath * aware +
      stepBob -
      crouch +
      0.007 * fly -
      0.0055 * beat * oscillation -
      0.006 * sin(PI * max(0, launching * 2 - 1))
    const pitch =
      -0.318 * fly +
      0.075 * climb * fly -
      0.021 * beat * cos(wingbeat) -
      (0.073 + 0.135 * run) * step +
      0.036 * step * counter +
      0.45 * strike +
      0.11 * landing +
      0.044 * grip
    const roll = 0.041 * cos(stride) * step + 0.013 * sin(t * 2.37) * grip
    body.position.y = chest * 1.45
    body.rotation.set(-PI / 2 + pitch, roll, 0.026 * sin(stride) * step)
    const inspect = aware * Math.pow(0.5 + 0.5 * sin(t * 2.34 - 0.6), 5)
    const lean =
      -0.42 * fly +
      0.086 * breath * aware -
      0.13 * step * sin(2 * stride + 0.5) +
      0.23 * strike -
      0.057 * (p.amble ?? 0) -
      0.057 * grip
    joints.Neck.rotation.set(lean, -0.2 * bank * fly, look * 0.22, 'ZXY')
    joints.Head.rotation.set(
      -pitch - lean + 0.053 * breath * aware - 0.42 * strike - 0.093 * inspect - 0.091 * grip,
      0.288 * inspect * Math.tanh(6 * scan) - 0.26 * bank * fly,
      look * 0.78,
      'ZXY',
    )
    const call = aware * Math.pow(max(0, sin(t * 1.48 + 0.6)), 21)
    joints.Jaw.rotation.x = -0.21 * strike - 0.19 * call * (0.67 + 0.33 * cos(25 * t))
    const twitch = aware * Math.pow(0.5 + 0.5 * cos(2.47 * t + 1.5), 13)

    // The graded tail acts as a rudder. Delayed phase toward the two long
    // central rectrices keeps their movement distinct from the pelvis.
    rudder = damp(rudder, bank * fly, 15, dt)
    tip = damp(tip, rudder, 7.4, dt)
    const trim = -0.81 * pitch - 0.13 * fly + 0.187 * grip
    joints.Tail.rotation.set(
      trim -
        0.042 * step * counter -
        0.102 * twitch -
        0.026 * beat * cos(wingbeat) -
        0.12 * strike -
        0.081 * landing,
      -0.21 * bank * fly,
      -0.21 * rudder + 0.042 * step * sin(stride) - 0.063 * twitch,
    )
    joints.Train.rotation.set(
      0.146 * grip -
        0.039 * twitch +
        0.013 * step * sin(2 * stride - 0.69) -
        0.024 * beat * cos(wingbeat - 1.15),
      -0.091 * rudder,
      -0.105 * tip + 0.017 * sin(2.07 * t),
    )
    joints.Streamer.rotation.set(
      0.12 * grip + 0.02 * sin(3.75 * t + 0.36) - 0.026 * beat * cos(wingbeat - 2),
      -0.081 * tip,
      -0.088 * tip + 0.035 * sin(3.16 * t),
    )
    const spread = clamp(extension + 0.06 * landing + 0.012 * twitch, 0, 1)
    wings[0] = spread * (1 - tuck)
    wings[1] = spread * tuck
    tail[0] = clamp(
      0.115 +
        0.52 * fly +
        0.47 * abs(bank) * fly +
        0.35 * landing +
        0.12 * twitch -
        0.47 * tuck +
        0.43 * strike,
      0,
      1,
    )

    // Delay the outer vanes through each reversal. Flex and sweep are strongest
    // during recovery, so the propulsive downstroke presents more area.
    const recovery = max(0, cos(wingbeat))
    const sweep = (0.32 * recovery * power + 0.06 * tuck - 0.05) * extension
    const shoulder =
      (0.13 + 0.083 * sin(2.7 * t) + 0.25 * landing + 0.41 * strike) * extension +
      beat * (0.87 * oscillation + 0.052 * sin(2 * wingbeat))
    const stroke = shoulder + low * (0.095 + 0.52 * max(0, -shoulder))
    const blink = Math.pow(max(0, cos(t * 2.29 + 1.15 * sin(1.67 * t) + 0.7)), 225)
    const foldLeg = smooth((airborne - 0.07) / 0.93) * (1 - 0.91 * launching) * (1 - land)
    claws[0] = min(1, foldLeg + 0.425 * grip) * (1 - strike)
    for (const { s, scapula, wrist, finger, thigh, heel, toes, lid, eye } of limbs) {
      const steer = clamp(bank, -1.1, 1.1) * extension
      scapula.rotation.set(
        0.087 * beat * cos(wingbeat) - 0.08 * steer * s,
        -s * stroke + (0.1 + 0.86 * low) * steer,
        -s * sweep,
        'ZYX',
      )
      wrist.rotation.set(
        0.12 * beat * cos(wingbeat - 0.65),
        s * (beat * (1 - 0.4 * low) * (0.37 * cos(wingbeat - 0.22) + 0.24 * recovery) + 0.1 * extension),
        -s * (beat * 0.13 * recovery + 0.025 * tuck),
      )
      finger.rotation.set(
        -0.08 * beat * oscillation,
        s * (0.21 * beat * cos(wingbeat - 1) - 0.08 * extension),
        -0.1 * s * steer,
      )

      // A two-link solve pins the claw pad through the loaded half of a stride.
      const swing = max(0, s * sin(stride))
      const liftToe = step * swing * (10 + 7 * run)
      const hipY = 3 * cos(pitch) + 19 * sin(pitch)
      const hipZ = chest * 1000 + 3 * sin(pitch) - 19 * cos(pitch) - 14 * s * sin(roll)
      const dy = 4 - step * s * cos(stride) * (18 + 8 * run) - hipY
      const dz = hipZ - 5 - liftToe
      const span = clamp(hypot(dy, dz), 10, femur + tarsus - 0.05)
      const phi = atan2(dy, dz)
      const leg = phi - acos((femur ** 2 + span ** 2 - tarsus ** 2) / (2 * femur * span)) - legRest
      const foot = phi + acos((tarsus ** 2 + span ** 2 - femur ** 2) / (2 * tarsus * span)) - footRest
      const a = lerp(lerp(leg, -1.54 + 0.038 * oscillation, foldLeg), 0.53, strike)
      const b = lerp(lerp(foot, -1.51, foldLeg), -0.039, strike)
      thigh.rotation.x = a - pitch
      thigh.rotation.y = -0.081 * strike * s
      heel.rotation.x = b - a
      toes.rotation.x = lerp(lerp(-0.21 * step * swing, -2.82, foldLeg), -0.344, strike) - b
      eye.rotation.y = -0.036 * sin(t * 6) * aware
      lid.rotation.y = s * lerp(-1.82, 0.75, blink)
    }
  }

  update(0, {
    time: 0,
    grounded: true,
    speed: 0,
    climb: 0,
    flap: 0,
    dive: 0,
    bank: 0,
    look: 0,
    strike: 0,
  })
  return { root, beak, update }
}
