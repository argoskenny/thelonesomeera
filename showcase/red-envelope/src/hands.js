import * as T from 'three'

// In the actor's centimetres, +Z runs along the fingers, +Y toward the index
// finger. The back of the hand faces the viewer on both fighters' lead hands.
const { sin, cos, PI, exp, abs, sqrt } = Math
const mix = T.MathUtils.lerp
const bell = (x) => exp(-x * x)
const curve = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const round = (n, p) => Math.sign(n) * abs(n) ** p
// centre X/Y, MCP height on Z, length including fingertip, half width,
// lateral fan, and MCP/PIP/DIP angles at envelope contact.
const rays = [
  [-0.04, 2.86, 2.91, 7.18, 0.925, 0.128, 0.067, 0.166, 0.075],
  [-0.21, 0.93, 3.18, 7.88, 0.955, 0.022, 0.076, 0.179, 0.083],
  [-0.13, -0.99, 2.84, 7.26, 0.901, -0.083, 0.075, 0.19, 0.092],
  [0.14, -2.73, 2.16, 5.99, 0.78, -0.242, 0.086, 0.182, 0.101],
  [1.02, 1.76, -2.56, 9.49, 1.148, 0, 0.684, -0.602, -0.191],
]

// Cross sections through the wrist, heel of hand, palm and MCP heads.
// Taper the distal edge into the interdigit webs instead of a flat cutoff.
export const wristDepth = 6.23
export const wristRadius = 2.73
export const wristSegments = 56
export const palmScale = (woman) => (woman ? 0.9 : 0.966)
const sections = [
  [-wristDepth, wristRadius, wristRadius],
  [-5.79, 2.661, 2.822],
  [-5.11, 2.46, 2.93],
  [-3.47, 2.19, 3.36],
  [-1.38, 1.96, 3.86],
  [0.15, 1.83, 4.02],
  [1.35, 1.6, 4.11],
  [2.44, 1.21, 3.88],
  [3.13, 0.79, 3.58],
  [3.55, 0.409, 3.28],
  [3.71, 0.06, 3.19],
]

function section(v) {
  const row = v * (sections.length - 1)
  const j = Math.min(Math.floor(row), sections.length - 2)
  const t = row - j
  const a = sections[Math.max(0, j - 1)],
    b = sections[j],
    c = sections[j + 1],
    d = sections[Math.min(j + 2, sections.length - 1)]
  return b.map(
    (n, i) => mix(n, c[i], t * t * (3 - 2 * t)) + 0.5 * t * (1 - t) * ((1 - t) * (c[i] - a[i]) - t * (d[i] - n)),
  )
}

export function createHand(parent, style, side, Parts, matte) {
  const hand = new T.Group()
  const s = -side
  const { woman } = style
  hand.name = side === -1 ? 'right hand' : 'left hand'
  hand.scale.setScalar(palmScale(woman))
  parent.add(hand)

  // All digits, nails, pads and folds are one indexed skinned surface.
  const part = new Parts(true)
  const base = new T.Color(style.skin),
    blush = new T.Color(woman ? 0xd16a63 : 0xbe5944)
  const soft = base.clone().lerp(new T.Color(0xffc8ad), 0.27)
  const nail =
    style.role === 'lin'
      ? new T.Color(0xe2908c)
      : style.role === 'matriarch'
        ? new T.Color(0x96243a)
        : woman
          ? new T.Color(0xb22e33)
          : soft.clone().lerp(new T.Color(0xe89088), 0.42)
  const white = new T.Color(0xffedcb)
  const vessel = new T.Color(0x727967)
  const root = new T.Bone()
  root.name = 'carpus'
  const bones = [root],
    inverse = [new T.Matrix4()]
  const indices = [],
    weights = []
  const joint = (a, b = 0, t = 0) => {
    indices.push(a, b, 0, 0)
    weights.push(1 - t, t, 0, 0)
  }
  const names = ['index', 'middle', 'ring', 'little', 'thumb']
  const webs = []
  const fingers = rays.map(([x, y, z, length], i) => {
    const a = i === 4 ? 0.407 : 0.435,
      b = i === 4 ? 0.71 : 0.724
    const chain = []
    let previous = root
    for (const k of [0, a, b]) {
      const bone = new T.Bone()
      bone.name = names[i] + '-' + (chain.length + 1)
      if (k === 0) bone.position.set(s * x, y, z)
      else bone.position.z = (k === a ? a : b - a) * length
      inverse.push(new T.Matrix4().makeTranslation(-s * x, -y, -z - k * length))
      chain.push(bone)
      bones.push(bone)
      previous.add(bone)
      previous = bone
    }
    return { chain, a, b, curl: 0, flex: 0, middle: 0, tip: 0, swing: 0, lift: 0 }
  })

  // The forearm and palm share a circular boundary halfway through
  // the bend. Independent of the finger hierarchy, the wrist ring can
  // change orientation without adding any rotation to the grip.
  const cuff = new T.Bone()
  cuff.name = 'wrist seam'
  cuff.position.z = -wristDepth
  root.add(cuff)
  const seamBone = bones.length
  bones.push(cuff)
  inverse.push(new T.Matrix4().makeTranslation(0, 0, wristDepth))
  const rollAxis = new T.Vector3(0, 0, 1)
  const unroll = new T.Quaternion()
  function join(q) {
    cuff.quaternion.copy(hand.quaternion).invert().multiply(q)
    // Offset by a whole number of vertices, keeping the shortest twist.
    const step = (2 * PI) / wristSegments
    const twist = 2 * Math.atan2(cuff.quaternion.z, cuff.quaternion.w)
    cuff.quaternion.multiply(unroll.setFromAxisAngle(rollAxis, -step * Math.round(twist / step)))
  }

  // Dorsal tendons fan out from the wrist. The fleshy thenar eminence
  // on the other side follows the thumb's opposition at its base.
  part.patch(
    wristSegments,
    62,
    (u, v) => {
      const [z, rx, ry] = section(v)
      const theta = 2 * PI * u,
        transition = curve(z, -wristDepth, -3.15),
        radial = round(cos(theta), mix(1, 0.74, transition)),
        y = ry * round(sin(theta), mix(1, 0.91, transition))
      const across = curve(z, -6, 2.8)
      const offset = 0.16 * ((y * y) / 14) - 0.21 * across
      const dorsal = Math.max(0, -radial),
        palm = Math.max(0, radial)
      let cleft = 0,
        ridge = 0,
        dish = 0,
        shade = 1
      for (let i = 0; i < 4; i++) {
        const [, cy, cz] = rays[i]
        const path = cy * (0.53 + 0.47 * across)
        const tendon = bell((y - path) / 0.293) * bell((z + 0.92) / 3.6)
        const bump = bell((y - cy) / 0.68) * bell((z - cz + 0.44) / 0.89)
        ridge += 0.199 * tendon + 0.293 * bump
        cleft += bell((y - cy) / 0.676) * curve(z, 1.27, 3.42)
        dish += 0.147 * bump
        shade += 0.052 * tendon - 0.084 * bump
      }
      const thenar = bell((y - 1.97) / 1.61) * bell((z + 1.85) / 2.33)
      dish +=
        1.001 * thenar +
        0.34 * bell((y + 2.11) / 1.28) * bell((z + 1.78) / 3.44) -
        0.41 * bell((y + 0.32) / 1.63) * bell((z - 0.21) / 2.51)
      const heart = bell((z - 1.43 + 0.24 * y + 0.057 * y * y) / 0.152)
      const head = bell((z - 0.14 + 0.29 * y - 0.028 * y * y) / 0.157)
      const life = bell((y - 0.26 - 0.35 * z - 0.102 * (z + 1.5) ** 2) / 0.185) * bell((z + 2.12) / 2.55)
      const wrist = bell((z + 4.96 + 0.1 * y) / 0.18) + 0.54 * bell((z + 5.57 + 0.06 * y) / 0.19)
      const folds = (0.66 * heart + 0.7 * head + life + 0.76 * wrist) * palm
      const pad = bell((y - 2.59) / 1.23) * bell((z + 0.88) / 2.4)
      const line = y - 0.62 - 0.18 * z - 0.144 * sin(1.71 * z)
      const branch = y + 0.15 + 0.313 * z - 0.164 * cos(1.39 * z)
      const vein =
        (bell(line / 0.166) + 0.68 * bell(branch / 0.176) * curve(z, -2.32, -0.33)) *
        bell((z + 1.66) / 2.9) *
        dorsal
      const x =
        rx * radial +
        transition *
          (offset -
            ridge * dorsal +
            dish * palm -
            0.085 * folds +
            pad * 0.42 -
            0.116 * vein -
            0.115 * cleft * dorsal)
      const color = base
        .clone()
        .lerp(soft, palm * 0.415)
        .lerp(blush, 0.317 * folds + 0.12 * across + 0.13 * thenar + 0.132 * cleft)
      color.lerp(vessel, (woman ? 0.159 : 0.25) * vein)
      const spots =
        bell((y + s * 1.16) / 0.19) * bell((z + 2.11) / 0.24) +
        0.61 * bell((y - s * 1.53) / 0.24) * bell((z - 0.152) / 0.17) +
        0.5 * bell((y + s * 1.82) / 0.164) * bell((z + 0.79) / 0.23)
      color.lerp(blush, dorsal * (0.67 * dish * across + 0.064 * ridge))
      shade -= spots * dorsal * 0.205
      color.multiplyScalar(shade - 0.199 * folds - 0.17 * curve(z, 2.28, 3.64) - 0.09 * (1 - abs(radial)))
      const end = z + curve(z, 0.35, 3.71) * (0.08 * y - 0.075 * y * y) + 0.19 * cleft
      const digit = y > 1.88 ? 0 : y > -0.03 ? 1 : y > -1.88 ? 2 : 3
      if (z < -3.15) joint(seamBone, 0, transition)
      else if (pad > 0.05 && z < 2) joint(0, 13, pad * (0.37 + 0.28 * radial))
      else joint(0, 1 + digit * 3, 0.42 * curve(end, rays[digit][2] - 0.8, rays[digit][2] + 1))
      if (z > 0) webs.push([part.xyz.length / 3, digit])
      if (y > 0.09 && radial > -0.1 && z > -4.91 && z < 1.1) webs.push([part.xyz.length / 3, 4])
      return [s * x, y + transition * pad * 0.8, end, color.lerp(base, 1 - transition)]
    },
    base,
    true,
  )

  const enamel = []
  for (let i = 0; i < 5; i++) {
    const [cx, cy, cz, length, width] = rays[i],
      thumb = i === 4
    const { a, b } = fingers[i]
    const first = 1 + i * 3
    function weight(t) {
      const bone = t < a * 0.5 ? 0 : t < (a + b) * 0.5 ? 1 : 2
      const k = [0, a, b][bone]
      const blend = (bone === 0 ? 1.31 : 0.99) / length
      joint(bone === 0 ? 0 : first + bone - 1, first + bone, curve(t, k - blend, k + blend))
    }
    // Soft, continuous skin crosses each joint. Two extra rings either side
    // of a fold keep the crease and its neighbouring pad distinct in flexion.
    const slices = [
      -0.176,
      -0.111,
      -0.053,
      0,
      0.075,
      0.163,
      0.275,
      a - 0.098,
      a - 0.058,
      a - 0.029,
      a - 0.012,
      a + 0.004,
      a + 0.018,
      a + 0.043,
      a + 0.078,
      0.591,
      b - 0.073,
      b - 0.035,
      b - 0.012,
      b + 0.003,
      b + 0.027,
      b + 0.047,
      0.798,
      0.846,
      0.88,
      0.91,
      0.94,
      0.967,
      0.986,
      0.997,
      1,
    ]
    const radius = (t) => {
      const bulk = thumb ? 0.33 * bell((t - 0.055) / 0.247) : 0.175 * bell((t + 0.059) / 0.185)
      const taper = 0.96 - 0.208 * t + bulk - 0.058 * bell((t - 0.281) / 0.089)
      const ridges = 0.133 * bell((t - a) / 0.067) + 0.072 * bell((t - b) / 0.05)
      const pad = 0.056 * bell((t - 0.869) / 0.097)
      const cap = t > 0.899 ? sqrt(Math.max(0.00001, 1 - ((t - 0.899) / 0.101) ** 2)) : curve(t, -0.177, -0.027)
      return width * (taper + ridges + pad) * cap
    }
    const roll = thumb ? 2.48 : 0
    const profile = (t, angle) => {
      const flex = cos(angle),
        lateral = sin(angle)
      const r = radius(t),
        joint1 = bell((t - a) / 0.07),
        joint2 = bell((t - b) / 0.05)
      // Folds wrap at an angle and taper before reaching the sidewall.
      const arch = 0.009 * lateral * (lateral + 0.42 * sin(i * 1.73))
      const crease =
        (0.35 + 0.65 * abs(flex)) *
        (bell((t - a - 0.004 + arch) / 0.011) +
          0.46 * bell((t - a + 0.029 - arch) / 0.012) +
          0.86 * bell((t - b - 0.003 + arch) / 0.009))
      const cuticle = bell((t - 0.778 - 0.042 * lateral * lateral) / 0.016) * Math.max(0, -flex)
      const bend = flex >= 0 ? 0.908 : 1.01 + 0.063 * cuticle
      const dx = flex * r * (bend - 0.064 * crease) + 0.099 * bell((t - 0.868) / 0.072)
      const dy = lateral * r
      const x = dx * cos(roll) - dy * sin(roll) - (thumb ? 0.36 * (1 - curve(t, 0, 0.298)) : 0),
        y = dx * sin(roll) + dy * cos(roll)
      const color = base
        .clone()
        .lerp(soft, 0.5 * Math.max(0, flex))
        .lerp(blush, 0.295 * (joint1 + joint2) + 0.265 * curve(t, 0.78, 1) + 0.183 * crease + 0.25 * cuticle)
      color.multiplyScalar(
        1 -
          (0.154 + 0.074 * Math.max(0, flex)) * crease * abs(flex) -
          0.079 * (1 - curve(t, -0.035, 0.18)) -
          0.121 * abs(lateral) -
          0.116 * cuticle,
      )
      return [s * (cx + x), cy + y, cz + t * length, color]
    }
    part.patch(
      20,
      slices.length - 1,
      (u, v) => {
        const t = slices[Math.round(v * (slices.length - 1))]
        weight(t)
        const xyz = profile(t, 2 * PI * u)
        if (t < 0.36) webs.push([part.xyz.length / 3, i])
        return xyz
      },
      base,
      true,
    )
    const nailStart = part.idx.length
    // A domed nail follows the finger, with a round cuticle and narrow ivory edge.
    part.patch(
      14,
      14,
      (u, v) => {
        const edge = 2 * u - 1
        const t = 0.784 + 0.186 * v + 0.026 * edge * edge * (1 - 2 * v)
        const arc = 0.78 * edge * (1 - 0.18 * (2 * v - 1) ** 4)
        const [x, y, z] = profile(t, PI - arc)
        const rise = 0.03 + 0.077 * (1 - edge * edge) * sin(PI * v)
        const color = nail
          .clone()
          .lerp(
            white,
            (woman ? 0.013 : 0.31) * (1 - curve(v + 0.3 * edge ** 2, 0.05, 0.26)) +
              (woman ? 0.063 : 0.64) * curve(v, 0.856, 0.98),
          )
          .multiplyScalar(
            1 -
              0.324 * edge * edge -
              0.294 * bell(v / 0.09) +
              0.236 * bell((edge - 0.35) / 0.19) * bell((v - 0.51) / 0.37),
          )
        joint(first + 2)
        return [x - s * rise * cos(roll), y - rise * sin(roll), z, color]
      },
      nail,
    )
    enamel.push(...part.idx.splice(nailStart))
  }
  const bodyCount = part.idx.length
  part.idx.push(...enamel)
  const geometry = part.geometry()
  geometry.addGroup(0, bodyCount, 0)
  geometry.addGroup(bodyCount, enamel.length, 1)
  const polish = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: woman ? 0.213 : 0.369,
    envMapIntensity: 1.19,
  })
  const normal = geometry.attributes.normal
  const current = new T.Vector3(),
    target = new T.Vector3()
  for (let i = 0; i <= wristSegments; i++) {
    const a = (i * 2 * PI) / wristSegments
    normal.setXYZ(i, cos(a), s * sin(a), 0)
  }
  // The web and knuckle meet on overlapping skin. Give both sides
  // the same normal field and colour at the join in the bind pose.
  const positions = geometry.attributes.position
  const colors = geometry.attributes.color
  const shade = new T.Color()
  for (const [vertex, i] of webs) {
    const [cx, cy, cz] = rays[i]
    const x = positions.getX(vertex) * s - cx
    const y = positions.getY(vertex) - cy
    const z = positions.getZ(vertex) - cz
    const thumb = i === 4
    const blend = thumb
      ? (1 - curve(z, 1.24, 3.28)) * curve(y, -1.91, -0.648) * curve(z, -2.31, -0.56)
      : curve(z, -2.22, -0.74) * (1 - curve(z, 0.88, 2.04)) * curve(abs(x), 0.12, 0.56)
    if (blend <= 0) continue
    if (thumb) {
      const id = vertex * 4
      const influence = (indices[id] === 13 ? weights[id] : 0) + (indices[id + 1] === 13 ? weights[id + 1] : 0)
      target.set(1, s * (0.242 + y * 0.142 + 0.185 * influence), s * (0.045 + 0.792 * influence))
    } else
      target.set(
        Math.sign(x),
        s * (cy * 0.061 + y * (0.33 + 0.63 * curve(z, -0.56, 1.06))),
        s * (0.274 - 0.123 * z),
      )
    current
      .fromBufferAttribute(normal, vertex)
      .lerp(target.normalize(), blend * 0.974)
      .normalize()
    normal.setXYZ(vertex, current.x, current.y, current.z)
    shade
      .copy(base)
      .lerp(thumb || x >= 0 ? soft : blush, thumb ? 0.294 : x >= 0 ? 0.268 : 0.132)
      .multiplyScalar(0.951 + 0.068 * bell(y / 0.6) - 0.089 * bell(z / 0.57) * bell(y / 0.76))
    const k = 0.934 * blend
    colors.setXYZ(
      vertex,
      mix(colors.getX(vertex), shade.r, k),
      mix(colors.getY(vertex), shade.g, k),
      mix(colors.getZ(vertex), shade.b, k),
    )
  }
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const rig = new T.SkinnedMesh(geometry, [matte, polish])
  rig.name = 'articulated hand'
  rig.castShadow = rig.receiveShadow = true
  rig.frustumCulled = false
  rig.add(root)
  rig.bind(new T.Skeleton(bones, inverse), new T.Matrix4())
  hand.add(rig)

  // Fingers release in succession. Track fan, curl and thumb opposition in
  // elapsed time so a change of action never snaps all joints at once.
  let press = 0,
    fan = 0,
    cradle = 0,
    request = 0,
    index = 0,
    clasp = 0
  function articulate({
    dt = 1 / 60,
    reset = false,
    time = 0,
    wristFrame,
    grip = 0,
    block = 0,
    point = 0,
    push = 0,
    shaking = 0,
    spread = 0,
    curl = 0,
    offer = 0,
    pinch = 0,
    release = 0,
    stress = 0,
    held = 0,
    title = false,
  } = {}) {
    if (wristFrame) join(wristFrame)
    const blend = reset ? 1 : 1 - exp(-dt * 26)
    press = mix(press, Math.max(block, push), blend)
    fan = mix(fan, Math.max(block, push, spread), blend)
    index = mix(index, point, blend)
    clasp = mix(clasp, shaking, blend)
    cradle = mix(cradle, curl, blend)
    request = mix(request, offer, blend)
    for (let i = 0; i < 5; i++) {
      const { chain } = fingers[i],
        ray = rays[i]
      const finger = fingers[i]
      const follow = (key, to, rate) => (finger[key] = reset ? to : mix(finger[key], to, 1 - exp(-dt * rate)))
      const delay = [0.022, 0.064, 0.145, 0.211, 0.038][i]
      const target = curve(grip, delay, 0.94)
      const curl = follow('curl', target, grip > finger.curl ? 48 - i * 3.1 : 25 + i * 2.88)
      // Roll the load from the index and thumb down to the little finger.
      // Reverse this order on release so that the last contact is a pinch.
      const turn = curve(pinch, 0.08 + delay, 0.92 + delay * 0.21)
      const hold = Math.max(curl, turn)
      const rhythm = time * (woman ? 3.28 : 2.91) + side * 0.711
      const twitch = (0.029 * sin(rhythm + i * 0.61) + 0.013 * cos(2.74 * rhythm - 0.54 * i)) * (1 - press)
      const pointing = i === 0 ? 0 : 1
      const lettingGo = curve(release, 0.305 - 0.085 * i, 0.91 - 0.081 * i)
      const unload = follow('lift', lettingGo, 37)
      const guide = Math.min(1, pinch + held)
      const pad = guide * (title ? 0.002 : 0.009)
      if (i === 4) {
        // Abduct the thumb well before the index touches. Opposition and
        // distal flexion then make the final grip from the opposite side.
        const open = 0.389 + press * 0.19 + index * 0.11 + clasp * 0.38 + cradle * 0.158
        const flex = follow('flex', 0.617 + 0.142 * fan + twitch + 0.049 * request, 21)
        const middle = follow('middle', open, 23)
        const tip = follow('tip', 0.195 + index * 0.16 + 0.27 * cradle + 0.15 * clasp, 15)
        const part = 0.128 * (1 - hold) * grip + 0.161 * unload
        chain[0].rotation.set(
          -mix(flex, 0.49, hold),
          s * (mix(middle, ray[6] - 0.973 * pad, hold) + part),
          0,
          'YXZ',
        )
        chain[1].rotation.set(
          mix(0.093 + press * 0.15, 0.498, hold),
          s * mix(-0.068 + 0.124 * clasp, ray[7], hold),
          0,
          'YXZ',
        )
        chain[2].rotation.set(
          mix(tip, 0.207, hold * hold),
          s * mix(-0.241 + fan * 0.134, ray[8], hold * hold),
          0,
          'YXZ',
        )
      } else {
        const natural = 0.144 + 0.062 * i + (0.239 + 0.062 * i) * cradle
        const invite = (0.051 + 0.023 * i) * cos(rhythm * 2.13 - 0.54 * i) * request
        const loose = natural + twitch + invite - 0.06 * request
        const flex = mix(loose, -0.047 + 0.032 * i, press)
        const mcp = follow('flex', mix(flex + 0.137 * clasp, pointing * 0.82, index), 26 - 2.26 * i)
        const pip = follow(
          'middle',
          mix(1.31 * flex + 0.079 + 0.422 * clasp + 0.032 * i, pointing * 1.27, index),
          21 - 1.63 * i,
        )
        const dip = follow(
          'tip',
          mix(pip * 0.617 + 0.052 * clasp + 0.024 * twitch, pointing * 0.807, index),
          18 - 1.64 * i,
        )
        const splay = follow(
          'swing',
          ray[5] * (0.24 + 0.65 * fan + 0.22 * request - 0.094 * clasp) + 0.014 * sin(1.51 * rhythm + i),
          17,
        )
        const slide = 0.012 * sin(rhythm * 1.6 + i * 0.92) * (0.12 + 0.88 * stress)
        const spread = mix(splay, ray[5] * 0.24 + slide, hold)
        const clear = (0.201 + 0.026 * i) * unload
        const lift = (1 - guide) * grip * (0.205 + 0.027 * i)
        // Maintain the fingertip plane while the PIP joints rock. The
        // shorter outer digits release slightly as force moves inwards.
        const roll = 0.017 * sin(rhythm + i * 0.82) * (0.38 + 0.62 * stress)
        const indexPad = pad * (i === 0 ? 1.6 : 0.81)
        chain[0].rotation.set(
          -spread,
          s * (mix(mcp, ray[6] + indexPad - 0.51 * roll, hold) - clear - lift),
          0,
          'YXZ',
        )
        chain[1].rotation.y = s * (mix(pip, ray[7] + roll, hold) - 0.31 * clear)
        chain[2].rotation.y = s * mix(dip, ray[8] - 0.33 * roll, hold)
      }
    }
  }
  articulate({ reset: true })
  return { hand, articulate, rig }
}
