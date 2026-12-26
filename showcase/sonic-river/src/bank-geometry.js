import * as T from 'three'

export const rng = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const vec = (x, y, z) => new T.Vector3(x, y, z)
export const polar = (a, radius, y = 0) => vec(Math.cos(a) * radius, y, Math.sin(a) * radius)
export const PI = Math.PI
export const tau = 2 * PI

export function paint(width, height, draw, repeat = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// Packed indexed surfaces. Each complete prop (tree crown, apartment, etc.)
// shares a single mesh, and all copies of it share one instance buffer.
export class Surface {
  positions = []
  normals = []
  colors = []
  uvs = []
  faces = []

  vertex(p, normal, tint, u, v) {
    this.positions.push(p.x, p.y, p.z)
    this.normals.push(normal.x, normal.y, normal.z)
    this.colors.push(tint.r, tint.g, tint.b)
    this.uvs.push(u, v)
  }

  quad(a, b, c, d, color, repeatX = 1, repeatY = 1) {
    const i = this.positions.length / 3
    const tint = new T.Color(color)
    const n = vec().subVectors(b, a).cross(vec().subVectors(d, a)).normalize()
    this.vertex(a, n, tint, 0, 0)
    this.vertex(b, n, tint, repeatX, 0)
    this.vertex(c, n, tint, repeatX, repeatY)
    this.vertex(d, n, tint, 0, repeatY)
    this.faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  block(x, y, z, w, h, d, color, noBottom = false) {
    const a = x - w / 2, b = x + w / 2, u = z - d / 2, v = z + d / 2
    const l = y - h / 2, t = y + h / 2
    this.quad(vec(a, l, v), vec(b, l, v), vec(b, t, v), vec(a, t, v), color)
    this.quad(vec(b, l, u), vec(a, l, u), vec(a, t, u), vec(b, t, u), color)
    this.quad(vec(a, l, u), vec(a, l, v), vec(a, t, v), vec(a, t, u), color)
    this.quad(vec(b, l, v), vec(b, l, u), vec(b, t, u), vec(b, t, v), color)
    this.quad(vec(a, t, v), vec(b, t, v), vec(b, t, u), vec(a, t, u), color)
    if (!noBottom) this.quad(vec(a, l, u), vec(b, l, u), vec(b, l, v), vec(a, l, v), color)
  }

  // Rotate the basis along a twisting branch, preserving longitudinal grain.
  tube(path, radii, color, sides = 6) {
    const n = vec(), tangent = vec(), right = vec(), axis = vec(), c = new T.Color(color)
    let y = 0
    for (let j = 0; j < path.length; j++) {
      const p = path[j]
      tangent.subVectors(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]).normalize()
      if (!j) right.set(0, Math.abs(tangent.y) > .9 ? 0 : 1, Math.abs(tangent.y) > .9 ? 1 : 0)
      else y += p.distanceTo(path[j - 1])
      axis.crossVectors(tangent, right).normalize()
      right.crossVectors(axis, tangent)
      for (let k = 0; k <= sides; k++) {
        const angle = tau * k / sides
        const radius = Array.isArray(radii) ? radii[j] : radii
        n.copy(right).multiplyScalar(Math.cos(angle)).addScaledVector(axis, Math.sin(angle))
        const i = this.positions.length / 3
        this.vertex(p.clone().addScaledVector(n, radius), n, c, k / sides, y * .45)
        if (j && k) {
          const q = i - sides - 1
          this.faces.push(q - 1, q, i, q - 1, i, i - 1)
        }
      }
    }
  }

  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    g.setIndex(this.faces)
    return g
  }
}
