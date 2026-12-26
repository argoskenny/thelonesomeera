import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// All profiles use millimetres, with X as the spindle axis.
type Profile = [x: number, radius: number, occlusion?: number]
type Rib = [radius: number, back: number, front: number, sweep: number, arc: number]
export const tau = 2 * Math.PI

export function polar(x: number, r: number, angle: number) {
  return new THREE.Vector3(x, r * Math.cos(angle), r * Math.sin(angle))
}

export function repeat(count: number, draw: (angle: number, i: number) => void) {
  for (let i = 0; i < count; i++) draw((i * tau) / count, i)
}

// Components that move together share one draw call per material. Vertex
// colours carry the darkening in the seal grooves and between cooling fins.
export class Assembly {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>()

  add(material: THREE.Material, geo: THREE.BufferGeometry) {
    geo.deleteAttribute('uv')
    if (!geo.index) {
      const index = Array.from({ length: geo.getAttribute('position').count }, (_, i) => i)
      geo.setIndex(index)
    }
    if (!geo.hasAttribute('color')) {
      const colors = new Float32Array(geo.getAttribute('position').count * 3).fill(1)
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    }
    if (!this.parts.has(material)) this.parts.set(material, [])
    this.parts.get(material)!.push(geo)
  }

  // A closed turned section, outside profile from left to right. Keeping
  // adjacent rings separate gives lathe-smooth walls with sharp bevel edges.
  turn(mat: THREE.Material, profile: Profile[], n = 64, cy = 0, cz = 0) {
    const vertices: number[] = [],
      normals: number[] = [],
      colors: number[] = [],
      indices: number[] = []
    profile.forEach(([x, r, light = 1], j) => {
      const [x1, r1, light1 = 1] = profile[(j + 1) % profile.length]
      const length = Math.hypot(x1 - x, r1 - r)
      if (!length) return
      const first = vertices.length / 3
      repeat(n, (a, i) => {
        const y = Math.cos(a),
          z = Math.sin(a)
        vertices.push(x, y * r + cy, z * r + cz, x1, y * r1 + cy, z * r1 + cz)
        for (let k = 0; k < 2; k++)
          normals.push((r - r1) / length, (y * (x1 - x)) / length, (z * (x1 - x)) / length)
        colors.push(light, light, light, light1, light1, light1)
        const p = first + 2 * i,
          q = first + 2 * ((i + 1) % n)
        indices.push(p, q, p + 1, q, q + 1, p + 1)
      })
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    this.add(mat, geometry)
  }

  band(mat: THREE.Material, x0: number, x1: number, ri: number, ro: number, n = 56) {
    this.turn(
      mat,
      [
        [x0, ri],
        [x0, ro],
        [x1, ro],
        [x1, ri],
      ],
      n,
    )
  }

  // A swept polar section accommodates both tapered cast ribs and skewed
  // impeller blades. Each section specifies a full angular width in radians.
  rib(mat: THREE.Material, angle: number, sections: Rib[]) {
    const points: number[] = [],
      indices: number[] = []
    const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
      const j = points.length / 3
      points.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray())
      indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
    }
    let last: THREE.Vector3[] = []
    sections.forEach(([r, x0, x1, skew, width], i) => {
      const a = angle + skew - width * 0.5,
        b = a + width
      const p = [polar(x0, r, a), polar(x0, r, b), polar(x1, r, b), polar(x1, r, a)]
      if (!i) face(p[3], p[2], p[1], p[0])
      else
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          face(last[j], last[k], p[k], p[j])
        }
      last = p
    })
    face(last[0], last[1], last[2], last[3])
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    this.add(mat, geo)
  }

  tube(mat: THREE.Material, radius: number, path: THREE.Vector3[], steps = 12, sides = 7) {
    const spline = new THREE.CatmullRomCurve3(path)
    this.add(mat, new THREE.TubeGeometry(spline, steps, radius, sides))
  }

  plate(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, radius = 0) {
    const geo = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d)
    this.add(mat, geo.translate(x, y, z))
  }

  finish(name: string) {
    const group = new THREE.Group()
    group.name = name
    this.parts.forEach((parts, material) => {
      const geometry = mergeGeometries(parts)
      geometry.scale(0.001, 0.001, 0.001)
      group.add(new THREE.Mesh(geometry, material))
      parts.forEach((part) => part.dispose())
    })
    this.parts.clear()
    return group
  }
}

export function metalwork() {
  const metal = (color: number, roughness: number, metalness = 0.86) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, vertexColors: true })
  const cast = metal(0xa2acb6, 0.38, 0.74)
  const silver = metal(0xeff4ff, 0.21)
  const gunmetal = metal(0x47505e, 0.33, 0.76)
  const rubber = metal(0x13171b, 0.58, 0.08)
  const copper = metal(0xff8545, 0.235, 0.77)
  const insulation = metal(0xff5012, 0.35, 0.15)

  const brass = metal(0xefab58, 0.27)
  const blue = metal(0x67cad9, 0.24, 0.56)

  function screws(part: Assembly, x: number, r: number, count: number, radius = 7) {
    repeat(count, (angle) => {
      const { y, z } = polar(x, r, angle)
      part.turn(
        gunmetal,
        [
          [x - 1, 1],
          [x - 1, radius + 2],
          [x + 1, radius + 2],
          [x + 1, 1],
        ],
        12,
        y,
        z,
      )
      part.turn(
        silver,
        [
          [x, radius],
          [x + 6, radius],
          [x + 7, radius - 1],
          [x + 7, radius * 0.55],
          [x + 6, radius * 0.46, 0.5],
          [x, radius * 0.46, 0.1],
        ],
        6,
        y,
        z,
      )
    })
  }

  return { cast, silver, gunmetal, rubber, copper, insulation, brass, blue, screws }
}
