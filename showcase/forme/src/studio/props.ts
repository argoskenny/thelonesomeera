import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Palette } from './finishes'
import { box, child, contact, grid, mesh, rod, turn, V, TAU, type Point } from './geometry'

export const ceramic = (color: string, roughness = 0.74) => new MeshStandardMaterial({ color, roughness })

export function throwBlanket(parent: Group, palette: Palette) {
  const curve = new CatmullRomCurve3([
    V(0.749, 0.463, 0.111),
    V(0.782, 0.463, 0.349),
    V(0.769, 0.441, 0.514),
    V(0.777, 0.384, 0.573),
    V(0.811, 0.161, 0.601),
    V(0.793, 0.048, 0.659),
    V(0.76, 0.029, 0.73),
  ])
  const folded = (s: number, t: number) => {
    const p = curve.getPointAt(s)
    const ripple =
      Math.sin(34 * t + s * 1.7) + 0.36 * Math.sin(71 * t + s * 3.3) + 0.42 * Math.cos(15 * t - s * 1.52)
    const fold = ripple * (0.018 + Math.sin(t * 11 + s) * 0.006)
    const u = s * 0.2 + Math.sin(t * 17.1 + s) * 0.029
    p.x += 0.496 * (t - 0.5) * (1 + 0.3 * s) + 0.019 * Math.sin(u * 17)
    p.y += fold * (1 - s * 0.44) + 0.003 * Math.cos(s * 61)
    p.z += s * (fold * 1.54 + 0.051 * Math.cos(t * 7.1))
    return p
  }
  const cloth = grid(
    52,
    117,
    (s, t) => {
      const hem = 0.5 + 0.5 * Math.cos(33 * t + s * 1.7)
      const band = (s > 0.88 && s < 0.916) || t < 0.041 || t > 0.951
      return [folded(s, t), s, t, (band ? 0.37 : 0.69) + 0.19 * hem]
    },
    false,
  )
  const material = palette.fixed('olive')
  material.side = DoubleSide
  mesh(parent, cloth, material)
  const thread = ceramic('#917352')
  for (let i = 0; i < 82; i++) {
    const top = folded(1, i / 82),
      bottom = top.clone()
    bottom.z += 0.044 + 0.011 * Math.sin(i * 4.64)
    bottom.x += Math.cos(i * 7) * 0.006
    bottom.y = 0.004
    rod(parent, thread, top.toArray(), bottom.toArray(), 0.0018, 0.0012, 5)
  }
}

// Each finished piece can be moved independently. Bake only its stationary
// details, leaving seams, glass, the shade and all instanced parts intact.
export function batch(root: Group) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const groups = new Map<Material, Mesh<BufferGeometry, Material>[]>()
  root.traverse((m) => {
    if (
      !(m instanceof Mesh) ||
      m instanceof InstancedMesh ||
      Array.isArray(m.material) ||
      m.material.transparent ||
      !m.visible ||
      !m.castShadow
    )
      return
    if (!groups.has(m.material)) groups.set(m.material, [])
    groups.get(m.material)!.push(m as Mesh<BufferGeometry, Material>)
  })
  for (const [mat, set] of groups) {
    if (set.length < 2) continue
    const parts = set.map((item) => {
      const geo = item.geometry
      if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
      if (!mat.vertexColors) geo.deleteAttribute('color')
      const world = new Matrix4().multiplyMatrices(inverse, item.matrixWorld)
      geo.applyMatrix4(world)
      return geo
    })
    const combined = mergeGeometries(parts)
    if (!combined) throw new Error('Mismatched furniture attributes')
    mesh(root, combined, mat)
    for (const piece of set) {
      piece.removeFromParent()
      piece.geometry.dispose()
    }
  }
}

export function vessel(parent: Object3D, mat: Material, x: number, y: number, z: number, size = 1) {
  const profile: Point[] = [
    [0, 0.001, 0.001],
    [0, 0.069, 0.069],
    [0.004, 0.075, 0.075],
    [0.012, 0.076, 0.076],
    [0.028, 0.096, 0.096],
    [0.046, 0.107, 0.107],
    [0.079, 0.116, 0.116],
    [0.111, 0.119, 0.119],
    [0.142, 0.114, 0.114],
    [0.159, 0.107, 0.107],
    [0.18, 0.089, 0.089],
    [0.2, 0.065, 0.065],
    [0.21, 0.048, 0.048],
    [0.22, 0.044, 0.044],
    [0.245, 0.044, 0.044],
    [0.248, 0.047, 0.047],
    [0.252, 0.039, 0.039],
    [0.244, 0.035, 0.035],
    [0.217, 0.035, 0.035],
    [0.19, 0.056, 0.056],
    [0.17, 0.072, 0.072],
    [0.02, 0.069, 0.069],
    [0.019, 0.001, 0.001],
  ]
  const vase = mesh(parent, turn(profile, 56, 1, true), mat, x, y, z)
  vase.scale.setScalar(size)
  return vase
}

// A small olive cutting on the table and the old tree outside the house
// have the same lanceolate leaves. Every twig has a deterministically seeded bend.
export function olive(parent: Object3D, base: Point, scale = 1, tree = false) {
  const group = child(parent, 'Olea europaea')
  group.position.set(...base)
  group.scale.setScalar(scale)
  let state = 57691
  const rand = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const curvedLeaf = grid(
    6,
    2,
    (s, t) => {
      const width = 0.16 * Math.sin(Math.PI * s) ** 0.77
      return [V((t - 0.5) * width, s, 0.072 * Math.sin(Math.PI * s) - width * 0.26 * Math.abs(t - 0.5)), s, t]
    },
    false,
  )
  const veins = ceramic('#ffffff', 0.72)
  veins.side = DoubleSide
  const leafPos: Matrix4[] = []
  const stemPos: Matrix4[] = []
  const colors: Color[] = []
  const obj = new Object3D()
  const up = V(0, 1, 0)
  function branch(a: Vector3, b: Vector3, r: number) {
    const dir = b.clone().sub(a)
    const len = dir.length()
    obj.position.lerpVectors(a, b, 0.5)
    obj.quaternion.setFromUnitVectors(up, dir.normalize())
    obj.scale.set(r, len, r)
    obj.updateMatrix()
    stemPos.push(obj.matrix.clone())
  }
  function twig(a: Vector3, theta: number, length: number, slant: number, level: number) {
    const start = a.clone(),
      dir = V(Math.sin(theta) * slant, 1 - slant * 0.52, Math.cos(theta) * slant).normalize()
    const count = level ? 4 : 6
    for (let i = 0; i < count; i++) {
      dir.y += 0.085 * (rand() - 0.56)
      dir.x += 0.14 * (rand() - 0.5)
      const end = start.clone().addScaledVector(dir, length / count)
      const r = length * (level === 2 ? 0.032 : level ? 0.018 : 0.009) * (1 - (0.56 * i) / count)
      branch(start, end, r)
      if (level > 0 && i >= 1)
        twig(
          end,
          theta + 3.61 * i + rand() * 0.6,
          length * (0.41 + 0.34 * rand()),
          Math.min(1.28, slant * 1.15 + rand() * 0.46),
          level - 1,
        )
      if (level === 0)
        for (const sign of [-1, 1]) {
          const angle = theta + i * 1.91 + sign * 1.39 + rand() * 0.5
          const leafDir = V(Math.sin(angle), 0.13 + rand() * 0.92, Math.cos(angle))
            .addScaledVector(dir, 0.58)
            .normalize()
          obj.position.copy(end)
          obj.quaternion.setFromUnitVectors(up, leafDir)
          obj.rotateY(rand() * Math.PI)
          const l = (tree ? 0.044 : 0.079) * (0.65 + rand() * 0.57)
          obj.scale.set(l * 1.35, l, l)
          obj.updateMatrix()
          leafPos.push(obj.matrix.clone())
          colors.push(
            new Color().setHSL(0.192 + rand() * 0.036, 0.165 + rand() * 0.27, 0.047 + rand() * 0.13),
          )
        }
      start.copy(end)
    }
  }
  if (tree) {
    let start = V(0, 0, 0)
    for (let i = 0; i < 6; i++) {
      const end = V(Math.sin(i * 0.93) * 0.052 - 0.018 * i, 0.102 * (i + 1), Math.sin(i * 0.63) * 0.06)
      branch(start, end, 0.064 - 0.005 * i)
      if (i > 1)
        for (let n = 0; n < 6; n++)
          twig(end, ((n + i * 0.47) * TAU) / 6, 0.265 + rand() * 0.196, 0.54 + rand() * 0.85, 2)
      start = end
    }
    for (let n = 0; n < 19; n++) twig(start, n * 2.39, 0.22 + rand() * 0.19, rand() * 0.9, 2)
  } else {
    for (let i = 0; i < 8; i++)
      twig(V((rand() - 0.5) * 0.043, 0, 0), (i * TAU) / 8, 0.189 + rand() * 0.148, 0.1 + rand() * 0.8, 1)
  }
  const stems = new InstancedMesh(new CylinderGeometry(0.79, 1, 1, 6), ceramic('#645239'), stemPos.length)
  const leaves = new InstancedMesh(curvedLeaf, veins, leafPos.length)
  leafPos.forEach((m, i) => {
    leaves.setMatrixAt(i, m)
    leaves.setColorAt(i, colors[i])
  })
  stemPos.forEach((m, i) => stems.setMatrixAt(i, m))
  leaves.castShadow = leaves.receiveShadow = stems.castShadow = stems.receiveShadow = true
  group.add(stems, leaves)
  return group
}

export function stillLife(p: Palette) {
  const g = new Group()
  const stone = p.fixed('stone'),
    wood = p.fixed('walnut')
  const body = turn(
    [
      [0.002, 0.001, 0.001],
      [0.002, 0.493, 0.209],
      [0.009, 0.51, 0.218],
      [0.187, 0.51, 0.218],
      [0.194, 0.493, 0.209],
      [0.194, 0.001, 0.001],
    ],
    88,
    0.49,
    true,
  )
  mesh(g, body, wood)
  box(g, stone, [1.32, 0.108, 0.716], [0, 0.239, 0], 0.023, 3)
  contact(g, 0, 0, 1.71, 1.08, 0.67, 0.93)
  contact(g, 0, 0, 1.31, 0.706, 0.89, 0.79)
  const linen = ceramic('#d8c6aa'),
    pages = ceramic('#e9dbc0')
  const cover = [p.ink, linen, ceramic('#88694c')]
  for (let i = 0; i < 3; i++) {
    const book = child(g, 'Volume')
    book.position.set(-0.324 - i * 0.017, 0.293 + 0.038 * i, -0.036 + i * 0.017)
    book.rotation.y = -0.087 + i * 0.123
    const w = 0.369 - 0.032 * i,
      d = 0.272 - 0.024 * i
    for (const y of [0.002, 0.036]) box(book, cover[i], [w, 0.004, d], [0, y, 0], 0.001, 1)
    box(book, pages, [w - 0.009, 0.03, d - 0.01], [0, 0.019, 0], 0.003, 1)
    box(book, cover[i], [0.012, 0.034, d], [-w * 0.5 + 0.006, 0.019, 0], 0.002, 1)
  }
  const clay = ceramic('#564130')
  const bowl = turn(
    [
      [0, 0.001, 0.001],
      [0, 0.075, 0.075],
      [0.014, 0.076, 0.076],
      [0.022, 0.104, 0.104],
      [0.035, 0.142, 0.142],
      [0.06, 0.161, 0.161],
      [0.063, 0.159, 0.159],
      [0.059, 0.153, 0.153],
      [0.038, 0.134, 0.134],
      [0.023, 0.074, 0.074],
      [0.022, 0.001, 0.001],
    ],
    64,
    1,
  )
  mesh(g, bowl, clay, 0.406, 0.293, 0.117)
  vessel(g, stone, 0.09, 0.293, -0.068, 0.96)
  olive(g, [0.09, 0.507, -0.068], 0.91)
  for (const [x, z, w, d] of [
    [0.09, -0.068, 0.34, 0.31],
    [0.406, 0.117, 0.46, 0.42],
    [-0.33, -0.02, 0.58, 0.43],
  ])
    contact(g, x, z, w, d, 0.57, 0.43).position.y = 0.294
  batch(g)
  return g
}
