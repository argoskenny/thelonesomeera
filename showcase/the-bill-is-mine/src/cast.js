// Each profile selects a distinct facial texture, outfit and physical scale.
// All animation targets are in the unscaled bind frame, Y up, forward +Z.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { skeletonPose } from './cast-pose.js'
import { costume, landmarks, sew } from './cast-wardrobe.js'
import { handRig } from './cast-hands.js'
import { contactShadow, prop } from './cast-props.js'

const templates = ['female-02', 'male-01', 'senior-female-01', 'male-02', 'female-01', 'senior-male-01', 'male-03']
const cast = {
  player: [6, 9, 1.015, 0x78b6d6],
  uncle: [6, 7, 0.994, 0xbf2832],
  aunt: [4, 4, 1.033, 0x982853],
  glasses: [1, 1, 0.981, 0xd8d3ba],
  dad: [5, 11, 1.014, 0x867455],
  granny: [2, 8, 0.984, 0x983057],
  mom: [4, 2, 0.993, 0x347366],
  cousin: [3, 3, 1.018, 0x305969],
  waiter: [3, 5, 0.996, 0xeae0cc],
  cashier: [0, 6, 0.991, 0xc32620],
  child: [4, 0, 0.784, 0xec8d1a],
}
const guests = [0x716483, 0xc85835, 0x43607b, 0x3a8d8b, 0x9b434f, 0x745939, 0xd29855]
const { sin, cos, abs, PI, max } = Math
const { clamp, lerp, smoothstep } = T.MathUtils
const smooth = (a, b, t) => smoothstep(t, a, b)
const v = (...a) => new T.Vector3(...a)
const Z = v(0, 0, 1)
let loading,
  library,
  serial = 0

export function loadCast() {
  if (!loading) {
    const loader = new GLTFLoader()
    loading = Promise.all([
      new T.TextureLoader().loadAsync('./cast/xinyi.png'),
      ...templates.map((file) => loader.loadAsync('./cast/' + file + '.glb')),
    ]).then(([atlas, ...bodies]) => {
      atlas.colorSpace = T.SRGBColorSpace
      atlas.flipY = false
      atlas.anisotropy = 4
      library = { atlas, bodies }
    })
  }
  return loading
}

export function createPerson(role, background = false) {
  if (!library?.bodies) throw new Error('await loadCast() before creating the cast')
  const [id, portrait, scale, dye] = cast[role] || cast.cousin
  const seed = (++serial * 2.39996) % (2 * PI)
  const root = clone(library.bodies[id].scene)
  root.name = role
  let mesh
  root.traverse((o) => {
    if (o.isSkinnedMesh) mesh = o
  })
  const p = skeletonPose(root, mesh, background)
  mesh.geometry = sew(mesh, id, role, background)
  mesh.castShadow = !background
  mesh.receiveShadow = true
  // Fixed bounds enclose both seated and standing skeletons, including
  // extended hands. Avoid skinning the entire body for frustum culling.
  mesh.boundingSphere = new T.Sphere(v(0, 0.94, 0), 1.23).applyMatrix4(mesh.matrixWorld.clone().invert())
  const { expression, reaction } = costume(
    mesh,
    id,
    library.atlas,
    portrait,
    background ? guests[serial % guests.length] : dye,
    background ? 'guest' : role,
  )
  if (role === 'child') mesh.skeleton.getBoneByName('Head').scale.multiplyScalar(1.14)
  root.scale.setScalar(scale)
  const face = new T.Group(),
    handL = new T.Group(),
    handR = new T.Group()
  face.name = 'Eyes'
  handL.name = 'Left grip'
  handR.name = 'Right grip'
  const [x, y, , nose, mouth, z] = landmarks[id]
  const eyesAt = v(x, y, z + 4).multiplyScalar(0.001)
  const lipsAt = v(x, y - mouth, z + nose * 0.17).multiplyScalar(0.001)
  const earAt = eyesAt.clone().add(v(-0.094, -0.046, -0.092))
  const lips = v()
  const head = mesh.skeleton.getBoneByName('Head')
  // Eye marker stays aligned to the animated skull, even when another
  // camera tracks the iris for an extreme close-up.
  head.add(face)
  face.position.copy(eyesAt).applyMatrix4(head.matrixWorld.clone().invert())
  face.quaternion.copy(head.getWorldQuaternion(new T.Quaternion())).invert()
  const shadow = contactShadow()
  root.add(handL, handR, shadow)
  const joints = background ? [] : [handRig(1, role), handRig(-1, role)]
  for (const j of joints) root.add(j.mesh)
  const watch = !background && ['uncle', 'dad', 'player', 'aunt'].includes(role) ? prop('watch') : null
  if (watch) {
    root.add(watch)
    watch.scale.setScalar(role === 'aunt' ? 0.72 : 0.884)
  }
  const purse = !background && role === 'aunt' ? prop('purse') : null
  if (purse) handL.add(purse)
  const carried = new Map()
  const targets = [v(), v()],
    aims = [v(), v()],
    palms = [v(), v()]
  const holds = ['loose', 'loose']
  const grips = [handL,handR]
  const swing = v(),
    axis = v(),
    itemOffset = v()
  const baseStride = p.stride
  const seatLift = (0.46 + 0.096) / scale - p.legs[0].a.at.y - p.nominal
  let initialized = false,
    seat = 0,
    crouch = 0,
    pace = 0,
    gaze = 0,
    nod = 0,
    reach = 0,
    gesture = 0
  let action = '',
    age = 0,
    held = null,
    talk = 0,
    move = 0
  const isElder = role === 'granny' || role === 'dad'
  const senior = role === 'granny' ? 1 : isElder ? 0.51 : 0
  let elapsed = 0
  function update(dt, t, state = {}) {
    dt = clamp(dt, 0, 0.16)
    if (background) {
      elapsed += dt
      if (initialized && elapsed < 0.065 && state.seated) return
      dt = elapsed
      elapsed = 0
    }
    const input = state.action || 'idle'
    if (input !== action) {
      action = input
      age = 0
      if (held) held.visible = false
      held = null
      if (['tea', 'phone', 'wallet', 'bag', 'photo', 'eat', 'sing', 'juice'].includes(action)) {
        if (!carried.has(action)) {
          const item = prop(action)
          handR.add(item)
          carried.set(action, item)
        }
        held = carried.get(action)
        held.visible = true
      }
    }
    age += dt
    const follow = (now, value, hz) => (initialized ? lerp(now, value, 1 - Math.exp(-hz * dt)) : value)
    seat = follow(seat, state.seated ? 1 : 0, 9.1)
    crouch = follow(crouch, state.crouch && !state.seated ? 1 : 0, 13)
    talk = follow(talk, state.talk || action === 'sing' ? 1 : 0, 19)
    gaze = follow(gaze, clamp(state.look || 0, -1.19, 1.19), 9)
    move = follow(move, Math.abs(state.speed || 0) * (1 - seat), 17)
    pace = follow(pace, smooth(0, 0.6, move), 15)
    const run = smooth(1.65, 3.72, move)
    const clock = t * (0.981 + 0.066 * sin(seed)) + seed
    const voice = 0.5 + 0.31 * sin(t * 23 + seed) + 0.18 * sin(t * 31.74)
    const quiet = sin(0.93 * clock)
    const act = (k) => (k === action ? 1 : 0)
    // Both one-shot actions and looped table performances use these beats.
    const phase = state.phase > 0 && state.phase < 1 ? state.phase : (age * (0.322 + 0.02 * sin(seed))) % 1
    const lift = smooth(0.135, 0.512, phase) * (1 - smooth(0.691, 0.93, phase))
    const scoop = smooth(0, 0.16, phase) * (1 - smooth(0.18, 0.32, phase))
    const eat = act('eat'),
      tea = act('tea'),
      watchTime = act('watch')
    const raised = eat + tea,
      call = act('phone'),
      chatting = act('chat')
    const motion = state.combat
    shadow.visible = !motion?.airborne
    const pay = motion ? motion.pay : state.target || state.leftTarget ? 1 : 0
    const stumble = motion ? 0 : act('stumble') * Math.sin(PI * smooth(0, 0.82, age))
    const bow = act('bow') * smooth(0, 0.26, age) * (1 - smooth(0.56, 1.17, age))
    const listen = act('listen'),
      signal = act('point'),
      photo = act('photo')
    const protect = act('block'),
      card = act('card'),
      spin = act('turn'),
      song = act('sing')
    const gait = 1 - 0.318 * crouch
    p.stride = baseStride * gait * (1 + 0.393 * run)
    const distance = motion ? motion.distance : dt * move
    p.travel += distance / (p.stride * scale)
    p.stepX = motion ? motion.stepX : 0
    p.stepZ = motion ? motion.stepZ : 1
    p.pace = pace * (1 - (motion?.flail || 0))
    p.run = run
    const cycle = (p.travel - 0.029) * PI * 2
    const wave = cos(cycle) * pace
    const rise = sin(cycle * 2)
    const crouchDepth = crouch * (0.254 + 0.026 * pace)
    const stand = 4 * seat * (1 - seat)
    const headTurn = 0.106 * cos(clock * 0.89) + 0.079 * sin(clock * 0.43 + seed)
    reach = follow(reach, pay, 17)
    gesture = follow(
      gesture,
      0.146 * listen +
        0.65 * bow +
        0.42 * stumble +
        0.16 * watchTime +
        0.057 * raised +
        0.083 * scoop * eat +
        0.31 * spin * sin(PI * phase),
      12,
    )
    p.breath = sin(2.12 * clock)
    p.stance = 0.114 + 0.014 * quiet + 0.058 * reach + 0.031 * crouch
    p.x = 0.015 * quiet + 0.074 * stumble * sin(18 * age)
    p.y = seat * seatLift - crouchDepth - 0.06 * reach - 0.079 * stumble + 0.021 * rise * pace * run
    p.z = -p.hipAt.z - 0.027 * seat - 0.067 * crouch + 0.107 * stand + 0.044 * reach
    p.hip = seat * 0.087 * gaze + 0.072 * wave
    p.yaw = 0.253 * gaze + 0.031 * quiet - 0.13 * call + 0.165 * reach + 0.09 * stumble
    p.lean =
      0.026 * quiet + 0.115 * call - 0.06 * watchTime - 0.13 * song * sin(clock * 3) - 0.25 * stumble * sin(12 * age)
    p.bend =
      0.038 + 0.106 * seat + 0.088 * senior + 0.425 * crouch + 0.256 * stand + 0.184 * run + gesture + 0.285 * reach
    const glance = 0.086 * seat + 0.183 * listen + 0.624 * watchTime + 0.327 * raised * (1 - lift) - 0.157 * tea * lift
    nod = follow(
      nod,
      glance +
        0.072 * sin(clock * 4.7) * chatting +
        0.192 * reach +
        0.074 * run +
        0.41 * spin -
        0.24 * song +
        0.292 * stumble +
        0.44 * bow,
      12,
    )
    p.pitch = 0.033 + 0.035 * quiet + 0.063 * senior + nod + 0.045 * talk * sin(t * 7)
    p.turn = gaze + 0.074 * watchTime - 0.184 * call + headTurn * (1 - raised) * (1 - reach)
    p.roll = 0.027 * cos(clock * 0.717) + 0.159 * call + 0.105 * listen + 0.18 * stumble
    p.reachAdjust = 0.028 * reach
    if (state.presenting) {
      p.pitch -= 0.095
      p.turn *= 0.65
    }
    if (state.acting) {
      p.pitch += state.acting.pitch
      p.roll += state.acting.tilt
    }
    if (motion) {
      p.yaw += motion.twist
      p.hip += motion.hip
      p.bend += motion.bend
      p.lean += motion.lean
      p.roll += motion.lean * 0.45
      p.turn += motion.twist * 0.24
      p.pitch += motion.nod
      p.y -= motion.dip
      p.stance += motion.stance
      p.x += motion.sway
    }
    const blink = 1 - smooth(0.013, 0.089, abs((clock % 3.761) - 2.214))
    const chew = eat * lift * (0.289 + 0.16 * sin(13 * t))
    expression.set(
      state.acting ? state.acting.blink : blink,
      clamp(gaze * 0.82 + 0.16 * sin(2 * clock), -1, 1),
      (state.smile || 0) + 0.45 * chatting + 0.43 * talk - 0.29 * reach - 0.66 * stumble,
      max(chew, talk * voice, 0.47 * stumble),
    )
    reaction.set(
      (state.acting?.brow || 0) + 0.28 * listen + 0.326 * signal + 0.68 * stumble + 0.74 * (motion?.flail || 0),
      0.37 * watchTime + 0.24 * gaze,
      0.32 * reach,
      0.23 * run + 0.18 * talk,
    )
    for (let i = 0; i < 2; i++) {
      const s = 1 - 2 * i
      p.feet[i].set(0.017 * s * seat, 0, (0.307 + 0.03 * s) * seat + 0.16 * s * reach + 0.116 * s * stumble)
      if (motion) {
        p.feet[i].z += s * motion.lunge
        p.feet[i].y += Math.max(0, s * motion.lift)
        p.feet[i].x += s * 0.14 * motion.flail
        p.feet[i].y += (0.32 + 0.15 * s * motion.kick) * motion.flail
        p.feet[i].z += (0.08 + 0.25 * s * motion.kick) * motion.flail
      }
    }

    function prepareHands() {
      p.projectFace(lipsAt, lips)
      for (let i = 0; i < 2; i++) {
        const s = 1 - 2 * i,
          h = targets[i],
          d = aims[i],
          normal = palms[i]
        const arm = p.arms[i],
          shoulder = arm.a.at.y + p.y + p.nominal
        const walk = s * wave
        const height = shoulder - arm.u - arm.v - 0.061
        const elbowLift = (0.086 + 0.21 * run) * pace + 0.138 * crouch
        h.set(
          s * (0.267 + 0.019 * p.breath) + p.x,
          height + elbowLift + 0.04 * abs(walk),
          0.096 + 0.19 * run - 0.272 * walk + 0.082 * crouch,
        )
        d.set(-s * 0.18, -0.86 + 0.659 * run + 0.41 * crouch, 0.436 - 0.36 * walk + 0.52 * run)
        normal.set(-s, -0.13, -0.05)
        holds[i] = 'loose'
        if (seat > 0.001) {
          h.lerp(
            swing.set(s * (0.191 + 0.019 * quiet), 0.823 / scale + 0.009 * p.breath, (0.376 + 0.019 * s) / scale),
            seat,
          )
          d.lerp(swing.set(-s * 0.56, -0.198, 0.868), seat)
          normal.lerp(swing.set(-s * 0.23, -0.966, -0.095), seat)
        }
        if (chatting || signal || listen) {
          if (signal && i === 1) {
            h.set(-0.209, shoulder + 0.048 + 0.045 * quiet, 0.566)
            d.set(-0.084, 0.273, 0.95)
            normal.set(0.3, -1, 0)
            holds[i] = 'point'
          } else if (chatting && (i === 1 || !seat)) {
            h.set(
              s * (0.22 + 0.086 * cos(clock * 3.3)),
              shoulder - 0.13 + 0.061 * sin(clock * 5),
              0.391 + 0.044 * quiet,
            )
            d.set(-s * 0.29, 0.36, 0.847)
            normal.set(-s * 0.72, 0.615, -0.31)
            holds[i] = 'open'
          } else if (listen && i === 0) {
            h.copy(lips).add(swing.set(0.073, -0.081, 0.061))
            d.set(-0.51, 0.77, 0.078)
            normal.set(-0.5, -0.3, -0.66)
          }
        }
        if (song) {
          if (i) {
            h.copy(lips).add(swing.set(-0.047, -0.116, 0.144))
            d.set(0.326, 0.211, 0.846)
            normal.set(0.919, -0.096, -0.4)
            holds[i] = 'closed'
          } else {
            h.set(0.37, shoulder + 0.124 + 0.19 * sin(6 * clock), 0.216 + 0.12 * quiet)
            d.set(0.5, 0.747, 0.305)
            normal.set(0.045, -0.31, 0.927)
            holds[i] = 'open'
          }
        }
        if (spin && i) {
          const turn = smooth(0.066, 0.33, phase) * (1 - smooth(0.684, 0.95, phase))
          h.lerp(swing.set(-0.31 + 0.437 * smooth(0.27, 0.69, phase), 0.866 / scale, 0.69 / scale), turn)
          d.lerp(swing.set(0.016, -0.23, 0.989), turn)
          normal.lerp(swing.set(0, -1, 0.1), turn)
          holds[i] = 'open'
        }
        if (watchTime) {
          h.set(i ? -0.039 : 0.013, shoulder - 0.173 + (i ? 0.028 : 0), 0.344 + (i ? 0.045 : 0))
          d.set(-s, 0.099, i ? -0.415 : 0.126)
          normal.set(0, -1, 0)
          holds[i] = i ? 'point' : 'loose'
        }
        if (photo) {
          h.set(s * 0.044, lips.y + 0.025, lips.z + 0.331)
          d.set(-s * 0.454, 0.784, 0.406)
          normal.set(-s, 0.02, 0.286)
          holds[i] = 'phone'
        }
        if (i === 1) {
          if (raised) {
            h.set(-0.189, 0.905 / scale + 0.031 * quiet, 0.415 / scale)
            if (eat) {
              h.z += 0.116 * scoop
              h.lerp(swing.copy(lips).add(axis.set(-0.098, -0.034, 0.082)), lift)
              d.set(0.444, 0.077, 0.75)
              normal.set(0.732, -0.58, -0.441)
              holds[i] = 'chopsticks'
            } else {
              h.lerp(swing.copy(lips).add(axis.set(-0.032, -0.038, 0.052)), lift)
              d.set(0.16, 0.36, 0.858)
              normal.set(0.96, -0.11, -0.17)
              holds[i] = 'cup'
            }
          } else if (call) {
            p.projectFace(earAt, h)
            d.set(0.119, 0.972, -0.19)
            normal.set(1, 0, 0)
            holds[i] = 'phone'
          } else if (act('juice')) {
            h.set(-0.206, shoulder - 0.216, 0.338)
            d.set(0.186, 0.16, 0.817)
            normal.set(1, 0, -0.28)
            holds[i] = 'cup'
          } else if (act('wallet')) {
            h.set(-0.142, seat > 0.5 ? 0.827 / scale : 1.073, 0.278)
            d.set(0.23, 0.289, 1)
            normal.set(0.47, -0.777, 0.048)
            holds[i] = 'wallet'
          } else if (act('bag')) {
            h.set(-0.295, shoulder + 0.122, 0.318)
            holds[i] = 'closed'
            d.set(0, 0.24, 0.83)
            normal.set(0.97, -0.45, 0)
          } else if (card) {
            h.set(-0.14, shoulder - 0.09, 0.425)
            d.set(0.32, 0.02, 1)
            normal.set(0.119, 1, 0)
            holds[i] = 'pinch'
          }
        } else if (protect) {
          h.set(0.031 + 0.161 * sin(age * 11), shoulder - 0.047, 0.57)
          d.set(-0.3, 0.98, 0.231)
          normal.set(-0.11, -0.12, 1)
          holds[i] = 'open'
        } else if (purse && !watchTime && !photo) {
          h.set(0.301, 0.91 / scale + 0.018 * walk, 0.084 + 0.12 * seat - 0.087 * wave)
          holds[i] = 'closed'
        }
        if (stumble) {
          h.lerp(swing.set(s * 0.554, shoulder + 0.036 + 0.274 * sin(13 * age + s), 0.243), stumble)
          d.lerp(swing.set(s * 0.927, 0.245, 0.22), stumble)
          holds[i] = 'open'
        }
        const target = i === 1 ? state.target : state.leftTarget
        if (!target && state.acting?.protest && !purse) {
          const protest = state.acting.protest
          h.lerp(swing.set(s * 0.298, shoulder + 0.094 + 0.06 * wave, 0.354), protest)
          d.lerp(swing.set(s * 0.14, 0.91, 0.34), protest)
          normal.lerp(swing.set(-s * 0.23, -0.26, 0.94), protest)
          holds[i] = 'open'
        }
        if (motion && !target && !(purse && i === 0)) {
          // The free arm counters the twist and sweeps behind the shoulder.
          const pump = pace * -s * wave
          h.set(s * (0.235 + 0.097 * motion.brace + 0.25 * motion.spread),
            shoulder - 0.314 + 0.088 * pump + 0.16 * motion.brace + 0.31 * motion.spread,
            0.33 + 0.249 * pump - 0.29 * motion.brace - 0.48 * motion.spread)
          d.set(-s * 0.34, 0.48 + 0.39 * pump, 0.89)
          h.x += s * 0.19 * motion.flail
          h.y += (0.16 - 0.29 * motion.kick) * motion.flail
          h.z += 0.22 * motion.flail
          normal.set(-s, -0.38, 0.086)
          holds[i] = motion.spread > 0.55 ? 'open' : 'closed'
        }
        if (target) {
          h.copy(target).sub(root.position).applyQuaternion(inverse.copy(root.quaternion).invert()).divideScalar(scale)
          d.set(clamp((h.x - s * 0.175) * 1.5, -0.86, 0.86), 0.014, 0.921)
          normal.set(-s * 0.119, 1, 0)
          holds[i] = protect && i === 0 ? 'open' : 'pinch'
        }
        const payment = target && state.cardFrame && !background
        if (payment) {
          const grip = joints[i].grip
          d.copy(grip.forward).applyQuaternion(state.cardFrame)
          normal.copy(grip.palm).applyQuaternion(state.cardFrame)
          holds[i] = 'payment'
        }
        const k = follow(0, 1, target ? 48 : pace > 0.3 ? 24 : 16)
        if (payment) arm.nominal.copy(joints[i].grip.center)
        else if (!background) {
          const pinch = holds[i] === 'pinch'
          arm.nominal.set(0, pinch ? -0.016 : -0.023, pinch ? 0.085 : 0.103)
        }
        p.hands[i].lerp(h, k)
        p.directions[i].lerp(d.normalize(), payment ? 1 : k).normalize()
        p.normals[i].lerp(normal.normalize(), payment ? 1 : k).normalize()
      }
    }
    p.commit(prepareHands)
    handL.position.copy(p.arms[0].contact)
    handR.position.copy(p.arms[1].contact)
    for (let i = 0; i < joints.length; i++) {
      if (holds[i] === 'payment') grips[i].quaternion.copy(p.arms[i].end).multiply(joints[i].grip.frame)
      else grips[i].quaternion.identity()
      joints[i].update(p.arms[i], holds[i], follow(0, 1, 24))
    }
    if (watch) {
      const arm = p.arms[0]
      axis.subVectors(arm.actual, arm.elbow).normalize()
      watch.position.copy(arm.actual).addScaledVector(axis, -0.039)
      watch.quaternion.setFromUnitVectors(Z, axis)
    }
    if (purse) {
      purse.visible = !watchTime && !photo
      purse.rotation.y = 0.89
      purse.rotation.x = 0.18 * wave
    }
    if (held) {
      if (action === 'sing') {
        axis.copy(lips).sub(handR.position).normalize()
        held.quaternion.setFromUnitVectors(up, axis)
      }
      if (action === 'phone') held.rotation.set(0.099, -PI / 2 + p.turn, -0.081)
      if (action === 'photo') {
        held.position.x = 0.044
        held.rotation.z = PI / 2
      }
      if (action === 'tea') {
        held.position.x = 0.018
        held.rotation.x = -0.63 * lift
      }
      if (action === 'eat') {
        held.position.set(0.008, 0.011, -0.012)
        itemOffset.copy(lips).sub(handR.position).sub(held.position)
        axis.set(0.497, -0.697, 0.576).lerp(itemOffset.normalize(), lift).normalize()
        held.quaternion.setFromUnitVectors(down, axis)
      }
      if (action === 'bag') held.rotation.x = 0.089 * sin(4 * clock)
      if (action === 'wallet') held.rotation.set(-0.446, 0.193, -0.153)
    }
    initialized = true
  }
  return { root, face, handL, handR, update }
}

const up = v(0, 1, 0),
  down = v(0, -1, 0),
  inverse = new T.Quaternion()
