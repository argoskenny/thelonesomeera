import * as T from 'three'

const { sin, cos, PI, abs, exp, sqrt } = Math
const tau = 2 * PI
const { lerp, clamp } = T.MathUtils
const g = (n) => exp(-n * n)
const round = (x, p) => Math.sign(x) * abs(x) ** p
const rubber = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.71 })

// Keep the sole on its footprint while the Achilles and the top of the
// ankle bend into the trouser leg. Only swing the ankle towards the knee,
// so turning on a planted heel doesn't twist the skin around the joint.
function fitAnkle(foot, geometry, material) {
  const base = new T.Bone()
  const ankle = new T.Bone()
  const points = geometry.attributes.position
  const index = new T.Uint16BufferAttribute(new Uint16Array(4 * points.count), 4)
  const weights = new T.Float32BufferAttribute(new Float32Array(4 * points.count), 4)
  for (let i = 0; i < points.count; i++) {
    const shin = T.MathUtils.smoothstep(points.getY(i), -1.42, 4.7)
    index.setY(i, 1)
    weights.setXY(i, 1 - shin, shin)
  }
  geometry.setAttribute('skinIndex', index)
  geometry.setAttribute('skinWeight', weights)
  const mesh = new T.SkinnedMesh(geometry, material)
  mesh.name = 'articulated ankle'
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.bind(new T.Skeleton([base, ankle], [new T.Matrix4(), new T.Matrix4()]), new T.Matrix4())
  foot.add(mesh, base, ankle)
  const up = new T.Vector3(0, 1, 0)
  const axis = new T.Vector3()
  const inverse = new T.Quaternion()
  return (leg) => {
    inverse.copy(foot.quaternion).invert()
    axis.subVectors(leg.joint, leg.end).normalize().applyQuaternion(inverse)
    ankle.quaternion.setFromUnitVectors(up, axis)
    ankle.position.subVectors(leg.end, foot.position).applyQuaternion(inverse)
  }
}

export function sandal(foot, style, side, Parts, skinMaterial) {
  const body = new Parts(true)
  const shoe = new Parts(true)
  const skin = new T.Color(style.skin)
  const blush = new T.Color(0xc66754)
  const tone = new T.Color(
    { lin: 0xf89020, ho: 0x593428, matriarch: 0x305851 }[style.role] ?? (style.woman ? 0xd23731 : 0x12447c),
  )
  const light = new T.Color(style.woman ? 0xffdaa0 : 0xfff6dd)
  const charcoal = new T.Color(0x191b27)
  // One surface from the ankle to the ball of the foot. The medial arch
  // sits higher and the outer edge bears down on the footbed.
  body.loft(
    [
      [-7.24, 0.12, 0.19, 3.94],
      [-6.98, 3.55, 8.76, 4.39],
      [-6.45, 4.28, 9.7, 4.42],
      [-5.08, 4.74, 9.51, 4.12],
      [-4.09, 4.77, 9.16, 4.02],
      [-2.98, 4.39, 8.57, 4.06],
      [-1.55, 3.84, 6.49, 2.23],
      [0.93, 3.61, 4.22, 0.07],
      [3.65, 3.46, 4.04, -0.31],
      [8, 3.77, 4.41, -0.39],
      [10.5, 3.97, 4.56, -0.42],
    ],
    skin,
    (x, y, z, a) => {
      const medial = side * x
      const fore = g((z - 10.5) / 5.48)
      const pad = g((y + 4.66) / 2.01)
      const malleolus = g((y - 0.77 + 0.245 * medial) / 1.43) * g((z + 0.26) / 1.77)
      const arch = g((z - 3.1) / 3.9) * g((medial + 3.1) / 1.91) * g((y + 5.64) / 2.01)
      const tendon = 0.084 * fore * pad * cos(2.88 * x) * Math.max(0, cos(a))
      const slope = g((z - 12.36) / 3.8)
      return [
        x * (1 + 0.28 * fore * pad + 0.118 * malleolus - 0.224 * arch) + side * 0.05 * fore,
        y + arch * 0.8 + tendon - slope * (0.58 + 0.113 * medial) * g((y + 2.69) / 2.14),
        z - 0.112 * medial * fore - 0.86 * slope * g((y + 2.9) / 1.75),
        skin
          .clone()
          .lerp(blush, 0.17 * malleolus + 0.11 * pad)
          .multiplyScalar(0.94 - 0.218 * g((z - 8.42) / 5.45) - 0.28 * g((y + 7.1) / 0.91) - 0.074 * arch),
      ]
    },
    36,
    39,
  )
  // Five staggered toe pads with a flattened nail bed and a joint crease.
  for (const [center, width, end] of [
    [-3.66, 1.304, 18.01],
    [-1.295, 1.063, 17.65],
    [0.685, 0.916, 16.86],
    [2.48, 0.853, 15.97],
    [4.014, 0.741, 14.79],
  ]) {
    const at = (u, v) => {
      const angle = (u - 0.5) * tau
      const cap = (1.22 * width) / (end - 10.43)
      const ball = (v - 1 + cap) / cap
      const fade = ball > 0 ? sqrt(Math.max(0.0001, 1 - ball * ball)) : 1
      const fold = g((v - 0.451) / 0.024)
      const bulk = fade * (0.931 + 0.103 * g((v - 0.4) / 0.091) - 0.054 * fold + 0.09 * g((v - 0.719) / 0.149))
      const offset = side * (center * lerp(0.89, 1, v) + width * round(sin(angle), 0.85) * bulk)
      const root = g((v - 0.24) / 0.172)
      const y =
        -7.256 +
        width * (1.04 + round(cos(angle), 0.71) * bulk) +
        0.14 * g((v - 0.37) / 0.22) +
        root * 0.18 * Math.max(0, cos(angle))
      const z = lerp(10.43, end, v)
      return [
        offset,
        y,
        z,
        skin
          .clone()
          .lerp(blush, 0.158 + 0.18 * fold)
          .multiplyScalar(
            0.98 - 0.138 * fold - 0.19 * abs(sin(angle)) - 0.291 * g((y + 6.99) / 0.43) - 0.179 * (1 - v),
          ),
      ]
    }
    body.patch(18, 21, at, skin, true)
    body.patch(10, 9, (u, v) => {
      const edge = 2 * u - 1
      const [x, y, z] = at(
        0.5 + 0.103 * edge * (1 - 0.18 * (2 * v - 1) ** 4),
        0.657 + 0.237 * v + 0.031 * edge * edge * (1 - 2 * v),
      )
      const c = skin.clone().lerp(new T.Color(0xffe3ca), 0.218 + 0.401 * v ** 8)
      return [
        x,
        y + 0.046 + 0.051 * sin(PI * u) * sin(PI * v),
        z,
        c.multiplyScalar(0.963 - 0.22 * edge * edge - 0.161 * g(v / 0.16)),
      ]
    })
  }
  const bendAnkle = fitAnkle(foot, body.geometry(), skinMaterial)
  // Rounded EVA outsole, two moulding lines and chevron tread.
  const base = (a, y, r = 1) => {
    const f = round(cos(a), 0.767)
    const z = 5.92 + 13.997 * r * f
    const span = 6.23 + 0.53 * f - 0.21 * g((f + 0.25) / 0.28)
    const x = span * r * round(sin(a), 0.72) - 0.46 * side * f * f
    return [x, y + 0.227 * g((z - 19.89) / 2.026), z]
  }
  const edge = [
    [-8.937, 0.001, 0.01],
    [-8.93, 0.957, 0.032],
    [-8.81, 0.994, 0.114],
    [-8.48, 1, 0.166],
    [-8.36, 1, 0.711],
    [-8.211, 1, 0.894],
    [-8.16, 1, 0.28],
    [-7.79, 1, 0.303],
    [-7.68, 0.982, 0.1],
    [-7.61, 0.997, 0.7],
    [-7.38, 0.989, 0.84],
    [-7.23, 0.964, 0.88],
    [-7.17, 0.89, 0.61],
    [-7.15, 0.002, 0.34],
  ]
  shoe.patch(
    52,
    edge.length - 1,
    (u, v) => {
      const [y, r, k] = edge[Math.round(v * (edge.length - 1))]
      const c = charcoal.clone().lerp(tone, k)
      if (y === -8.211 || y === -8.36) c.lerp(light, y === -8.36 ? 0.75 : 0.92)
      return [...base(tau * u, y, r), c]
    },
    tone,
    true,
  )
  for (let j = 0; j < 21; j++) {
    const z = -6.83 + j * 1.218
    const half = 4.96 * sqrt(Math.max(0.1, 1 - ((z - 5.72) / 13.22) ** 2))
    shoe.stroke(0x201f26, 0.103, (t) => [half * (2 * t - 1), -8.881, z + 0.544 * sin(PI * t)], 9, 4)
  }
  // A rolled, stitched vamp attached at both sides of the sole.
  const band = (u, v, d = 0) => {
    const a = PI * (u - 0.5)
    const arch = round(cos(a), 0.79)
    const x = (5.964 + 0.119 * v + d) * round(sin(a), 0.909)
    const z = 3.62 + 9.51 * v - 1.04 * arch + side * 0.11 * x
    const y = -7.53 + (8.97 - 3.14 * v + d) * arch
    return [x, y, z]
  }
  shoe.patch(39, 48, (u, v) => {
    const ridge = 0.017 * cos(40 * v * PI)
    const border = Math.min(v, 1 - v)
    const c = tone.clone().multiplyScalar(0.942 + 0.086 * cos(32 * v * PI) - 0.17 * g((border - 0.113) / 0.023))
    if (border < 0.081 || (v >= 0.28 && v < 0.398)) c.lerp(light, 0.99)
    return [...band(u, v, ridge), c]
  })
  for (const v of [0, 1]) {
    shoe.stroke(light, 0.146, (u) => band(u, v), 33, 7)
    for (let j = 0; j < 32; j++)
      shoe.stroke(light, 0.036, (t) => band((j + 0.69 * t) / 32, 0.112 + 0.776 * v, 0.052), 2, 3)
  }
  for (const v of [0.254, 0.422]) shoe.stroke(light, 0.062, (t) => band(t, v, 0.034), 30, 5)
  const flower = style.woman
  const emblem = (x, y, d = 0.09) => band(0.5 + x * 0.062, 0.684 + y * 0.117, d)
  if (flower) {
    shoe.stroke(
      light,
      0.103,
      (t) => {
        const a = t * tau,
          r = 0.882 + 0.218 * cos(5 * a)
        return emblem(r * sin(a), r * cos(a))
      },
      41,
      6,
    )
    shoe.egg(0xffd35c, ...emblem(0, 0), 0.299, 0.119, 0.268)
  } else {
    for (let j = 0; j < 3; j++)
      shoe.stroke(light, 0.098, (t) => emblem((t - 0.5) * 2.32, (j - 1) * 0.361 + 0.197 * sin(t * tau)), 15, 5)
  }
  const slipper = shoe.attach(foot, rubber)
  slipper.name = 'indoor sandals'
  // Build a small convex support set from the same outsole and strap
  // curves. Keep the heel offset and the raised toe box in the hull.
  const hull = []
  for (let i = 0; i < 28; i++) {
    hull.push(...base((tau * i) / 28, -8.981, 0.971), ...base((tau * i) / 28, -7.47, 0.993))
  }
  for (const v of [0, 0.48, 1]) for (let i = 0; i <= 16; i++) hull.push(...band(i / 16, v, 0.142))
  slipper.geometry.userData.hull = hull
  return { foot, slipper, bendAnkle }
}
