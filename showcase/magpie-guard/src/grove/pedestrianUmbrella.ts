import * as T from 'three'
import { farFade } from './pedestrianMaterial'
import { Forms, v, tau, sin, cos, color, type Line, type Outfit } from './pedestrianForms'

const surface = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  roughness: 0.71,
})
surface.onBeforeCompile = farFade
// Same vertex order at either end of the mechanism. The sliding collar
// drives separate rigid stretchers, curved ribs and pleated fabric panels.
function parasol(o: Outfit, open: boolean) {
  const b = new Forms()
  const ink = color(0x283238),
    metal = color(0xa6adb0),
    hem = color(0xf5ecd5),
    grip = color(0x71442f)
  const fabric = color([0x47716d, 0xc0776b, 0x4d6799, 0xbd8c42, 0xd4b5a4][o.index % 5])
  const n = 8,
    top = open ? 0.864 : 0.689,
    rad = open ? 0.615 : 0.046
  b.pipe(
    [
      [0, -0.09, 0],
      [0, top + 0.018, 0],
    ],
    0.007,
    metal,
    10,
  )
  b.pipe(
    [
      [0.053, -0.093, 0, 0.002],
      [0.053, -0.107, 0, 0.014],
      [0.037, -0.126, 0],
      [0.015, -0.124, 0],
      [0, -0.104, 0],
      [0, 0.092, 0],
      [0, 0.104, 0, 0.006],
    ],
    0.0145,
    grip,
    10,
  )
  b.oval(0, 0.086, 0, 0.016, 0.008, 0.016, metal)
  const slider = top - (open ? 0.352 : 0.588)
  b.pipe(
    [
      [0, slider - 0.052, 0],
      [0, slider, 0],
    ],
    0.016,
    ink,
    9,
  )
  const at = (i: number, h: number, t: number) => {
    const theta = (tau * (i + h)) / n
    const r =
      (open ? rad * t : 0.01 + (rad - 0.01) * t) * (1 - (open ? 0.041 : 0.38) * sin(h * Math.PI))
    const crown = open ? 0.072 * t + 0.161 * t * t : 0.612 * t
    const pleat = (open ? 0.015 : 0.029) * t * sin(h * Math.PI)
    return v(r * sin(theta), top - crown + pleat, r * cos(theta))
  }
  for (let i = 0; i < n; i++) {
    const panel = i % 2 === 0 ? fabric : fabric.clone().multiplyScalar(1.23)
    const bone: Line[] = [],
      edge: Line[] = []
    for (let j = 0; j < 9; j++) {
      const t = j / 8
      const p = at(i, 0, t)
      bone.push([p.x, p.y - 0.003, p.z])
      for (let k = 0; k <= 6; k++) {
        const h = k / 6,
          q = at(i, h, t)
        b.point(q, panel, 0.81 + 0.19 * sin(Math.PI * h))
        if (j && k) {
          const k = b.size - 1
          b.faces.push(k - 8, k - 1, k, k - 8, k, k - 7)
        }
        if (j === 8) edge.push([q.x, q.y, q.z])
      }
    }
    const joint = at(i, 0, 0.486),
      tip = at(i, 0, 1)
    b.pipe(bone, 0.0032, ink, 5)
    b.pipe(edge, 0.0037, hem, 6)
    b.pipe(
      [
        [0, slider, 0],
        [joint.x, joint.y - 0.004, joint.z],
      ],
      0.0033,
      metal,
      6,
    )
    b.oval(tip.x, tip.y, tip.z, 0.006, 0.007, 0.006, ink, 7, 4)
  }
  b.oval(0, top + 0.009, 0, 0.021, 0.012, 0.021, ink)
  b.pipe(
    [
      [0, top + 0.012, 0],
      [0, top + 0.048, 0],
      [0, top + 0.056, 0, 0.001],
    ],
    0.008,
    ink,
  )
  return b.mesh(false)
}
export function umbrella(o: Outfit) {
  const folded = parasol(o, false),
    open = parasol(o, true)
  folded.morphAttributes.position = [open.getAttribute('position')]
  folded.morphAttributes.normal = [open.getAttribute('normal')]
  folded.boundingSphere = new T.Sphere(v(0, 0.4, 0), 0.85)
  const mesh = new T.Mesh(folded, surface)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.name = '伸縮陽傘'
  return mesh
}
