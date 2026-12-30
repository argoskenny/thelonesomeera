// Palm in local millimetres, fingertips +Z and palm normal -Y. Five
// connected chains, skinned in one draw. The wrist follows the IK solution.
import * as T from 'three'
import { cardGrip } from './card-grip.js'

const { sin, cos, PI } = Math
const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57 })
const hands = new Map()
const v = (...a) => new T.Vector3(...a)

function sculptHand(side) {
  const positions = [],
    indices = [],
    skinIndices = [],
    weights = [],
    colors = []
  const skinTone = new T.Color()
  function vector(x, y, z, ink, a, b = a, blend = 0, shade = 1) {
    positions.push(x / 1000, y / 1000, z / 1000)
    skinIndices.push(a, b, 0, 0)
    weights.push(1 - blend, blend, 0, 0)
    skinTone.setHex(ink).multiplyScalar(shade)
    colors.push(skinTone.r, skinTone.g, skinTone.b)
  }
  // A section describes the true transverse diameter and depth separately.
  function loft(sections, n, ink) {
    for (const [i, [z, x, y, rx, ry, a, b, blend, shine = 1]] of sections.entries()) {
      const start = positions.length / 3
      for (let j = 0; j < n; j++) {
        const angle = (2 * PI * j) / n
        vector(
          x + rx * cos(angle),
          y + ry * sin(angle),
          z,
          ink,
          a,
          b,
          blend,
          shine * (0.965 + 0.035 * sin(angle)),
        )
        if (i) {
          const k = start + j,
            l = start + ((j + 1) % n)
          indices.push(k - n, l - n, k, l - n, l, k)
        }
      }
    }
  }
  loft(
    [
      [-33, 0, 0, 1, 1, 0],
      [-18, 0, 0, 27, 21, 0],
      [-4, 0, 0, 33, 23, 0],
      [14, -side * 2, 0, 35, 22, 0, 0, 0, 0.91],
      [29, -side * 3, -1, 39, 22, 0],
      [49, -side * 3, -2, 44, 22, 0, 0, 0, 0.89],
      [68, 0, 1, 44, 18, 0, 0, 0, 0.68],
      [80, 0, 2, 42, 15, 0],
      [89, -side * 4, 2, 36, 12, 0],
      [94, -side * 7, 1, 22, 9, 0],
      [97, 0, 1, 0, 0, 0],
    ],
    16,
    0xc99077,
  )
  const anchors = []
  for (let j = 0; j < 5; j++) {
    const thumb = j === 4
    const x = side * [-28, -8, 12, 31, -31][j],
      y = thumb ? -17 : 1,
      z = [81, 85, 81, 73, 44][j]
    const length = [83, 89, 84, 70, 72][j]
    const w = [10.6, 10.5, 10, 9, 13][j]
    const b = j * 3 + 1
    const f = thumb ? 0.35 : 0.448
    const m = thumb ? 0.68 : 0.748
    anchors.push({ x, y, z, f: f * length, m: m * length })
    const section = (p, r, a, b = a, blend = 0, shade = 1) => [
      z + p * length,
      x,
      y,
      w * r,
      w * r * 1.04,
      a,
      b,
      blend,
      shade,
    ]
    loft(
      [
        section(-0.12, 0.87, 0),
        section(-0.02, 1.07, 0, b, 0.54),
        section(0.112, 1, b),
        section(f - 0.132, 0.91, b),
        section(f - 0.04, 0.98, b, b + 1, 0.175, 0.787),
        section(f, 1.02, b, b + 1, 0.54),
        section(f + 0.072, 0.93, b, b + 1, 0.88),
        section(m - 0.083, 0.804, b + 1),
        section(m - 0.014, 0.88, b + 1, b + 2, 0.38, 0.805),
        section(m + 0.045, 0.872, b + 1, b + 2, 0.8),
        section(0.89, 0.811, b + 2),
        section(0.958, 0.63, b + 2),
        section(0.994, 0.35, b + 2),
        section(1, 0, b + 2),
      ],
      14,
      0xd1937c,
    )
    loft(
      [
        [z + length * 0.79, x, y + w * 0.826, 0.01, 0.1, b + 2],
        [z + length * 0.817, x, y + w * 0.826, thumb ? 6.1 : 4.8, 0.8, b + 2],
        [z + length * 0.908, x, y + w * 0.733, thumb ? 6.6 : 5.4, 1.42, b + 2],
        [z + length * 0.945, x, y + w * 0.64, 4.2, 0.87, b + 2],
        [z + length * 0.959, x, y + w * 0.56, 0.01, 0.1, b + 2],
      ],
      12,
      0xd9a191,
    )
  }
  // Flesh at the base of the thumb curves into the wrist.
  loft(
    [
      [-7, -side * 14, -6, 0, 0, 0],
      [6, -side * 14, -12, 12, 9, 0],
      [18, -side * 17, -13, 15, 11, 0],
      [33, -side * 21, -13, 18, 15, 0],
      [45, -side * 24, -14, 17, 15, 0],
      [56, -side * 22, -12, 13, 10, 0],
      [64, -side * 20, -8, 0, 0, 0],
    ],
    14,
    0xc99077,
  )
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  for (const [name, array, size] of [
    ['position', positions, 3],
    ['skinWeight', weights, 4],
    ['color', colors, 3],
  ]) {
    g.setAttribute(name, new T.Float32BufferAttribute(array, size))
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndices, 4))
  g.computeVertexNormals()
  return { g, anchors }
}

export function handRig(side, role) {
  if (!hands.has(side)) hands.set(side, sculptHand(side))
  const { g, anchors } = hands.get(side)
  const wrist = new T.Bone()
  const bones = [wrist],
    digits = []
  for (const [j, { x, y, z, f, m }] of anchors.entries()) {
    const root = new T.Bone(),
      middle = new T.Bone(),
      tip = new T.Bone()
    root.position.set(x, y, z).multiplyScalar(0.001)
    middle.position.z = f * 0.001
    tip.position.z = (m - f) * 0.001
    wrist.add(root)
    root.add(middle)
    middle.add(tip)
    bones.push(root, middle, tip)
    const label = ['Index', 'Middle', 'Ring', 'Little', 'Thumb'][j]
    ;[root, middle, tip].forEach((o, i) => (o.name = (side > 0 ? 'Left' : 'Right') + label + (i + 1)))
    digits.push({ root, middle, tip })
  }
  const material = skin.clone()
  if (['granny', 'dad', 'uncle'].includes(role)) material.color.setHex(0xeadbd2)
  const mesh = new T.SkinnedMesh(g, material)
  mesh.add(wrist)
  mesh.updateMatrixWorld()
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere = new T.Sphere(v(0, 0, 0.04), 0.24)
  if (['aunt', 'granny', 'mom', 'cashier', 'child'].includes(role)) mesh.scale.setScalar(0.91)
  mesh.castShadow = true
  const grip = cardGrip(side, mesh.scale.x)
  // Warm, shaded knuckles should sit in the same light as the forearm.
  material.color.multiplyScalar(0.78)
  const gripTypes = {
    open: [0.08, 0.071, 0.094, 0.118],
    point: [0.038, 0.96, 0.99, 0.98],
    pinch: [0.008, 0.011, 0.031, 0.076],
    wallet: [0.19, 0.21, 0.54, 0.64],
    chopsticks: [0.49, 0.52, 0.68, 0.87],
    cup: [0.49, 0.59, 0.59, 0.61],
    phone: [0.117, 0.145, 0.15, 0.175],
    loose: [0.235, 0.28, 0.32, 0.38],
    closed: [0.93, 1, 1, 1],
  }
  function update(arm, kind, blend) {
    mesh.position.copy(arm.actual)
    mesh.quaternion.copy(arm.end)
    if (kind === 'payment') {
      for (const [i, chain] of digits.entries()) {
        const [base, bend, tip] = grip.fingers[i]
        chain.root.quaternion.copy(base)
        chain.middle.quaternion.copy(bend)
        chain.tip.quaternion.copy(tip)
      }
      return
    }
    const curls = gripTypes[kind]
    for (let j = 0; j < 4; j++) {
      const { root, middle, tip } = digits[j]
      root.rotation.y = side * (j - 1.32) * 0.041 * (1 - curls[j])
      root.rotation.x += (curls[j] * 1.23 - root.rotation.x) * blend
      middle.rotation.x += (curls[j] * 1.56 - middle.rotation.x) * blend
      tip.rotation.x += (curls[j] * 0.893 - tip.rotation.x) * blend
    }
    const thumb = digits[4],
      oppose =
        kind === 'pinch' ||
        kind === 'chopsticks' ||
        kind === 'phone' ||
        kind === 'closed' ||
        kind === 'cup' ||
        kind === 'wallet'
    const rotate = (obj, axis, t) => (obj.rotation[axis] += (t - obj.rotation[axis]) * blend)
    rotate(thumb.root, 'x', kind === 'pinch' ? 0.282 : oppose ? 0.64 : 0.287)
    rotate(thumb.root, 'y', side * (oppose ? -0.22 : -0.64))
    rotate(thumb.middle, 'y', side * (kind === 'pinch' ? 0.41 : oppose ? 0.66 : 0.21))
    rotate(thumb.tip, 'y', side * (oppose ? 0.37 : 0.19))
  }
  return { mesh, update, grip }
}
