// Development-only diffuse visibility bake. Run from the Vite console with
// (await import('/showcase/linfini/tools/bake.ts')).saveShadows()
import * as T from 'three'
import { arrangement } from '../src/botanicals'
import { materials, V } from '../src/plant-surface'

function bake(group: T.Group) {
  const meshes = group.children as T.Mesh[]
  const count = meshes.reduce((n, m) => n + m.geometry.getAttribute('position').count, 0)
  const points = new Float32Array(3 * count)
  const triangles: number[] = []
  let first = 0
  for (const m of meshes) {
    const vertex = m.geometry.getAttribute('position')
    points.set(vertex.array, 3 * first)
    if (m.name !== 'Condensation') for (const i of m.geometry.getIndex()!.array) triangles.push(first + i)
    first += vertex.count
  }
  const dim = 256,
    scale = dim / 3.5
  const depth = new Float32Array(dim * dim)
  const x = new Float32Array(count),
    y = new Float32Array(count),
    z = new Float32Array(count)
  const light = new Float32Array(count)
  const samples = 48
  for (let view = 0; view < samples; view++) {
    const el = 1 - ((view + 0.5) * 2) / samples,
      phi = view * 2.399963
    const axis = V(Math.cos(phi) * Math.sqrt(1 - el * el), el, Math.sin(phi) * Math.sqrt(1 - el * el))
    const right = V(axis.z, 0, -axis.x).normalize()
    const up = V().crossVectors(axis, right)
    depth.fill(-Infinity)
    for (let i = 0; i < count; i++) {
      const a = points[3 * i],
        b = points[3 * i + 1],
        c = points[3 * i + 2]
      x[i] = (a * right.x + c * right.z) * scale + dim / 2
      y[i] = (a * up.x + b * up.y + c * up.z) * scale + dim / 2
      z[i] = a * axis.x + b * axis.y + c * axis.z
    }
    for (let j = 0; j < triangles.length; j += 3) {
      const a = triangles[j],
        b = triangles[j + 1],
        c = triangles[j + 2]
      const dx = x[b] - x[a],
        dy = y[b] - y[a],
        ex = x[c] - x[a],
        ey = y[c] - y[a]
      const det = dx * ey - dy * ex
      if (Math.abs(det) < 1e-6) continue
      const x0 = Math.max(0, Math.ceil(Math.min(x[a], x[b], x[c]))),
        x1 = Math.min(dim - 1, Math.max(x[a], x[b], x[c]))
      const y0 = Math.max(0, Math.ceil(Math.min(y[a], y[b], y[c]))),
        y1 = Math.min(dim - 1, Math.max(y[a], y[b], y[c]))
      for (let v = y0; v <= y1; v++)
        for (let u = x0; u <= x1; u++) {
          const s = ((u - x[a]) * ey - (v - y[a]) * ex) / det,
            t = ((v - y[a]) * dx - (u - x[a]) * dy) / det
          if (s < 0 || t < 0 || s + t > 1) continue
          const d = z[a] + s * (z[b] - z[a]) + t * (z[c] - z[a])
          depth[v * dim + u] = Math.max(depth[v * dim + u], d)
        }
    }
    for (let i = 0; i < count; i++) {
      const dz = depth[Math.round(y[i]) * dim + Math.round(x[i])] - z[i]
      light[i] += 1 - T.MathUtils.smoothstep(dz, 0.005, 0.025)
    }
  }
  return new Uint8Array(light.map((v) => Math.round(255 * T.MathUtils.smoothstep(v / samples, 0.015, 0.53))))
}

export async function shadows(fine: boolean) {
  const atlas = await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'images/botanical.webp')
  const skin = materials(atlas)
  const parts: Uint8Array[] = []
  for (let i = 0; i < 4; i++) {
    const { main, accent } = arrangement(skin, i, fine)
    parts.push(bake(main), bake(accent))
  }
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let start = 0
  for (const part of parts) {
    bytes.set(part, start)
    start += part.length
  }
  return bytes
}

export async function saveShadows() {
  for (const fine of [true, false]) {
    const a = document.createElement('a')
    a.download = fine ? 'botanical.bin' : 'botanical-mobile.bin'
    a.href = URL.createObjectURL(new Blob([(await shadows(fine)).buffer]))
    a.click()
  }
}
