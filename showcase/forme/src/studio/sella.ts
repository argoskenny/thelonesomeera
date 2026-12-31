import {
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  CylinderGeometry,
} from 'three'
import { clamp, mix } from '../score'
import {
  carve,
  child,
  contact,
  grid,
  legShape,
  mesh,
  piping,
  rod,
  roundedPoint,
  V,
  type Section,
} from './geometry'
import { Palette } from './finishes'

// Right-hand sections from a vertical joint into an elliptical saddle.
// Outer normal rotates through 180° while the section fans out up the back.
const half: Section[] = [
  [0.342, 0.318, 0.246, 0.0003, 0.0003, 0],
  [0.342, 0.319, 0.246, 0.038, 0.047, 0],
  [0.342, 0.321, 0.246, 0.041, 0.052, 0],
  [0.342, 0.335, 0.246, 0.041, 0.052, 0],
  [0.343, 0.399, 0.239, 0.041, 0.049, 0, -0.02],
  [0.344, 0.462, 0.216, 0.043, 0.044, 0, -0.04],
  [0.345, 0.494, 0.167, 0.043, 0.04, -0.01, -0.08],
  [0.347, 0.503, 0.091, 0.042, 0.038, -0.012, -0.1],
  [0.348, 0.515, 0.003, 0.043, 0.042, -0.05, -0.13],
  [0.34, 0.535, -0.092, 0.042, 0.049, -0.15, -0.17],
  [0.314, 0.555, -0.188, 0.041, 0.063, -0.37, -0.23],
  [0.26, 0.57, -0.258, 0.038, 0.077, -0.73, -0.24],
  [0.18, 0.581, -0.305, 0.033, 0.088, -1.13, -0.23],
  [0.093, 0.589, -0.33, 0.031, 0.095, -1.38, -0.24],
  [0, 0.592, -0.337, 0.03, 0.098, -Math.PI / 2, -0.25],
]
const rail = half.concat(
  half
    .slice(0, -1)
    .reverse()
    .map(([x, y, z, a, b, r, lean]): Section => [-x, y, z, a, b, -Math.PI - r, lean]),
)

function cushion(p: Group, palette: Palette, fine: boolean) {
  const n = fine ? 160 : 84
  // Domed crown, recessed double welt, and a shallow ergonomic depression.
  const profile = [
    [0.0001, 0.0001, 0.277],
    [0.18, 0.155, 0.277],
    [0.27, 0.244, 0.277],
    [0.298, 0.27, 0.28],
    [0.305, 0.278, 0.284],
    [0.312, 0.286, 0.297],
    [0.318, 0.29, 0.313],
    [0.321, 0.292, 0.332],
    [0.321, 0.292, 0.343],
    [0.319, 0.29, 0.347],
    [0.32, 0.291, 0.35],
    [0.319, 0.29, 0.356],
    [0.315, 0.286, 0.367],
    [0.306, 0.278, 0.378],
    [0.291, 0.265, 0.39],
    [0.266, 0.243, 0.4],
    [0.232, 0.212, 0.407],
    [0.19, 0.17, 0.411],
    [0.12, 0.104, 0.41],
    [0.05, 0.044, 0.408],
    [0.0001, 0.0001, 0.407],
  ]
  const curve = new CatmullRomCurve3(
    profile.map(([w, d, h]) => V(w, d, h)),
    false,
    'catmullrom',
    0.45,
  )
  const cushionPoint = (width: number, depth: number, h: number, t: number) => {
    const at = roundedPoint(width, depth, Math.min(0.127, width * 0.45, depth * 0.48), t, h)
    at.x *= 1.004 + at.z * 0.068
    at.y += at.z * 0.052
    at.z += 0.036
    const ripple =
      (Math.sin(95 * t + 41 * h) + 0.34 * Math.sin(233 * t - 38 * h) + 0.33 * Math.cos(313 * t + 57 * h)) *
      (0.0004 + 0.001 * Math.sin(17 * t) ** 8)
    at.y += ripple * clamp((width - 0.245) * 14)
    return at
  }
  const g = grid(fine ? 80 : 40, n, (s, t) => {
    const row = curve.getPoint(s)
    const q = cushionPoint(row.x, row.y, row.z, t)
    if (s >= 0.78) {
      const k = clamp((s - 0.78) * 12)
      q.y = mix(q.y, 0.411 - (q.x * q.x + (q.z - 0.036) ** 2) * 0.07 + (q.z - 0.036) * 0.052, k)
    }
    const welt = Math.exp(-((row.z - 0.347) ** 2) * 240000)
    const back = clamp(-q.z * 3)
    const shade = (0.75 + 0.25 * clamp((row.z - 0.272) / 0.05)) * (1 - 0.4 * welt) * (1 - 0.25 * back)
    return [q, q.x, q.z, shade]
  })
  const normal = g.getAttribute('normal'),
    pos = g.getAttribute('position')
  for (let i = 0; i < normal.count; i++) {
    const k = clamp((pos.getY(i) - 0.383 - pos.getZ(i) * 0.052) * 40)
    if (!k) continue
    const direction = V(pos.getX(i) * 0.32, 1, pos.getZ(i) * 0.32 - 0.052).normalize()
    const corrected = new Vector3().fromBufferAttribute(normal, i).lerp(direction, k).normalize()
    normal.setXYZ(i, corrected.x, corrected.y, corrected.z)
  }
  mesh(p, g, palette.soft.mat)
  for (const [w, d, y, r] of [
    [0.321, 0.292, 0.347, 0.0028],
    [0.304, 0.278, 0.284, 0.0018],
  ]) {
    const path = Array.from({ length: n }, (_, i) => cushionPoint(w, d, y, i / n))
    piping(p, palette.soft.mat, path, r)
  }
  if (!fine) return
  const seam = new CatmullRomCurve3(
    Array.from({ length: 160 }, (_, i) => cushionPoint(0.3217, 0.2928, 0.34, i / 160)),
    true,
  )
  const count = 316
  const stitches = new InstancedMesh(
    new CylinderGeometry(0.0006, 0.0006, 0.0046, 5, 1, true),
    palette.thread,
    count,
  )
  const up = V(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const q = new Quaternion().setFromUnitVectors(up, seam.getTangentAt(i / count))
    stitches.setMatrixAt(
      i,
      new Matrix4().makeRotationFromQuaternion(q).setPosition(seam.getPointAt(i / count)),
    )
  }
  p.add(stitches)
}

export function sella(palette: Palette, fine = true) {
  const root = new Group()
  root.name = 'Sella'
  const back = child(root, 'Saddle')
  const seat = child(root, 'Seat')
  const frame = child(root, 'Rail')
  const fittings = child(root, 'Fittings')
  const shadow = child(root, 'Occlusion')
  const legs: Group[] = []
  const oak = palette.wood.mat
  const legW = fine ? 36 : 20
  mesh(back, carve(rail, fine ? 196 : 96, fine ? 48 : 24, 0.02), oak)
  cushion(seat, palette, fine)
  const rows = [
    [0.297, 0.271, 0.245],
    [0.301, 0.274, 0.247],
    [0.308, 0.281, 0.254],
    [0.309, 0.282, 0.26],
    [0.309, 0.282, 0.271],
    [0.307, 0.28, 0.275],
    [0.303, 0.276, 0.278],
    [0.262, 0.235, 0.278],
    [0.258, 0.231, 0.275],
    [0.257, 0.23, 0.271],
    [0.257, 0.23, 0.251],
    [0.26, 0.233, 0.247],
    [0.264, 0.237, 0.245],
    [0.297, 0.271, 0.245],
  ]
  const frameGeometry = grid(
    rows.length - 1,
    fine ? 128 : 72,
    (s, t) => {
      const [w, d, y] = rows[Math.round(s * (rows.length - 1))]
      const q = roundedPoint(w, d, w - 0.175, t, y)
      q.y += 0.052 * q.z
      q.z += 0.022
      return [q, t * 2.05, 0.18 + s * 0.36, 0.76]
    },
    true,
    true,
  )
  mesh(frame, frameGeometry, oak)
  const plug = new MeshStandardMaterial({ color: '#28170f', roughness: 0.85 })
  for (const side of [1, -1])
    for (const end of [1, -1]) {
      const front = end === 1,
        leg = child(root, front ? 'Foreleg' : 'Hindleg')
      legs.push(leg)
      const x = (front ? 0.342 : 0.284) * side,
        z = front ? 0.246 : -0.232
      const fx = (front ? 0.355 : 0.329) * side,
        fz = front ? 0.304 : -0.311
      const top = front ? 0.319 : 0.517
      const axis = side === 1 ? 0 : Math.PI
      const pts: Section[] = [
        [fx, 0.002, fz, 0.0001, 0.0001, axis],
        [fx, 0.0025, fz, 0.05, 0.053, axis],
        [fx, 0.004, fz, 0.054, 0.057, axis],
        [fx, 0.009, fz, 0.055, 0.058, axis],
        [mix(fx, x, 0.14), 0.041, mix(fz, z, 0.12), 0.054, 0.057, axis],
        [mix(fx, x, 0.53), 0.139, mix(fz, z, 0.52), 0.046, 0.051, axis],
        [mix(fx, x, 0.92), 0.228, mix(fz, z, 0.87), 0.042, 0.05, axis],
      ]
      if (front)
        pts.push(
          [x, 0.283, z, 0.041, 0.052, axis],
          [x, 0.314, z, 0.041, 0.052, axis],
          [x, top, z, 0.041, 0.052, axis],
          [x, top, z, 0.0001, 0.0001, axis],
        )
      else
        pts.push(
          [x, 0.27, z, 0.041, 0.049, axis],
          [x, 0.359, z, 0.035, 0.037, axis],
          [x, 0.432, z, 0.031, 0.034, axis],
          [x, 0.475, z, 0.036, 0.041, axis],
          [x, top, z, 0.049, 0.054, axis],
          [x, top + 0.009, z, 0.0001, 0.0001, axis],
        )
      mesh(leg, legShape(pts, fine ? 70 : 40, legW, 0.14 + legs.length * 0.14), oak)
      rod(leg, palette.ink, [fx, 0, fz], [fx, 0.004, fz], 0.045)
      rod(leg, oak, [x, top - 0.005, z], [x, top + 0.023, z], 0.018)
      // Mortise collars, cross dowels and retaining screws.
      rod(back, plug, [x, top - 0.001, z], [x, top + 0.006, z], 0.0184)
      const px = side * 0.239,
        pz = front ? 0.25 : -0.204
      const py = 0.278 + (pz - 0.022) * 0.052
      rod(frame, plug, [px, py - 0.004, pz], [px, py + 0.0004, pz], 0.0115)
      rod(fittings, palette.metal, [px, py - 0.018, pz], [px, py + 0.036, pz], 0.0084, 0.0084, 24)
      rod(fittings, palette.metal, [px, py + 0.031, pz], [px, py + 0.034, pz], 0.011, 0.011, 24)
      rod(fittings, plug, [px, py + 0.035, pz], [px, py + 0.0365, pz], 0.004, 0.004, 6)
      rod(leg, palette.metal, [x, 0.26, z], [side * 0.304, 0.26, z], 0.0055)
      contact(shadow, fx, fz, 0.198, 0.2, 0.94)
      contact(shadow, fx, fz, 0.32, 0.3, 0.31)
    }
  contact(shadow, 0, 0, 1.13, 1, 0.39, 0.3)
  const points = [back, seat, fittings, frame, legs[1]]
  const anchors = [
    V(0.345, 0.509, 0.07),
    V(0.294, 0.346, 0.218),
    V(0.239, 0.298, 0.25),
    V(0.297, 0.26, 0.18),
    V(0.289, 0.246, -0.24),
  ]
  const explode = (k: number[]) => {
    back.position.y = 0.421 * k[0]
    back.rotation.y = -0.11 * k[0]
    seat.position.y = -0.023 + 0.209 * k[2]
    seat.rotation.y = 0.055 * k[2]
    fittings.position.y = -0.023 + 0.098 * k[3]
    frame.position.y = -0.023 - 0.01 * k[1]
    frame.rotation.y = -0.035 * k[1]
    legs.forEach((l, i) => {
      const front = i % 2 === 0
      l.position.set(
        (i < 2 ? 1 : -1) * (front ? 0.025 : 0.05) * k[4],
        (front ? -0.346 : -0.464) * k[4],
        (front ? 0.052 : -0.025) * k[4],
      )
    })
    shadow.visible = k[0] < 0.01
  }
  const locate = (i: number, target: Vector3) => target.copy(anchors[i]).applyMatrix4(points[i].matrixWorld)
  explode([0, 0, 0, 0, 0])
  return { root, explode, locate, shadow }
}
