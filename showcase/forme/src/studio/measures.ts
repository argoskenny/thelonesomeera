import { Vector3, type Camera, type Object3D } from 'three'
import { collection } from '../catalogue'
import { clamp } from '../score'

// Project the front, side and height directly from the object-space extents.
// Offsetting in CSS pixels keeps the ticks readable at any device pixel ratio.
export function measure(svg: SVGSVGElement, model: Object3D, camera: Camera, index: number) {
  const [w, d, h] = collection[index].dimensions.map((cm) => cm * 0.01)
  const gap = clamp(innerWidth * 0.017, 12, 28)
  function project(x: number, y: number, z: number) {
    const p = new Vector3(x, y, z).applyMatrix4(model.matrixWorld).project(camera)
    return { x: (p.x + 1) * innerWidth * 0.5, y: (1 - p.y) * innerHeight * 0.5 }
  }
  const a = project(-w / 2, 0, d / 2),
    b = project(w / 2, 0, d / 2)
  const c = project(w / 2, 0, -d / 2),
    top = project(-w / 2, h, d / 2)
  const lines = [
    [a, b],
    [b, c],
    [top, a],
  ]
  for (let i = 0; i < 3; i++) {
    const [a, b] = lines[i]
    const dx = b.x - a.x,
      dy = b.y - a.y
    const len = Math.max(0.1, Math.hypot(dx, dy))
    const nx = -dy / len,
      ny = dx / len
    const g = svg.children[i]
    const off = (p: typeof a, k: number) => `${p.x + k * nx} ${p.y + k * ny}`
    const path = `M ${off(a, gap)} L ${off(b, gap)} M ${off(a, gap - 4)} L ${off(a, gap + 4)} M ${off(b, gap - 4)} L ${off(b, gap + 4)}`
    const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 }
    const angle = (180 / Math.PI) * Math.atan2(dy, dx) - (i === 2 ? 180 : 0)
    g.children[0].setAttribute('d', path)
    g.children[1].setAttribute('transform', `translate(${off(mid, gap + 12)}) rotate(${angle})`)
  }
}
