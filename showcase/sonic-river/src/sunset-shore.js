import * as T from 'three'

export const chartStart = 10600

// Cut each triangle at sea level, including the transformed rocks. A footprint
// ellipse would also paint surf across coves and the channel under the jump.
export function shorelineChart(groups, tide, lite = false) {
  // Same 1.32 × 6.14 km footprint. A three-metre texel is enough for the
  // broad swash on a phone; neither chart includes the old launch straight.
  const width = lite ? 440 : 660, height = lite ? 2048 : 3072, pitch = lite ? 3 : 2
  const pixels = new Uint8Array(width * height).fill(255)
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  const matrix = new T.Matrix4()
  function trace(p, q, r) {
    // p is the only vertex on its side of the waterline.
    const t = (tide - p.y) / (q.y - p.y), next = (tide - p.y) / (r.y - p.y)
    const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t
    const dx = p.x + (r.x - p.x) * next - x, dz = p.z + (r.z - p.z) * next - z
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 2 / pitch) || 1
    for (let k = 0; k <= steps; k++) {
      const col = width / 2 + (x + dx * k / steps) / pitch - .5
      const row = (-z - dz * k / steps - chartStart) / pitch - .5
      for (let v = Math.floor(row); v <= row + 1; v++) {
        for (let u = Math.floor(col); u <= col + 1; u++) {
          if (v < 1 || v >= height - 1 || u < 1 || u >= width - 1) continue
          const i = v * width + u
          pixels[i] = Math.min(pixels[i], Math.round(4 * pitch * Math.hypot(row - v, col - u)))
        }
      }
    }
  }
  for (const { group } of groups) for (const mesh of group.children) {
    const { index, attributes: { position } } = mesh.geometry
    for (let j = 0; j < (mesh.isInstancedMesh ? mesh.count : 1); j++) {
      if (mesh.isInstancedMesh) mesh.getMatrixAt(j, matrix)
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(position, index.array[i])
        b.fromBufferAttribute(position, index.array[i + 1])
        c.fromBufferAttribute(position, index.array[i + 2])
        if (mesh.isInstancedMesh) {
          a.applyMatrix4(matrix)
          b.applyMatrix4(matrix)
          c.applyMatrix4(matrix)
        }
        const A = a.y > tide, B = b.y > tide, C = c.y > tide
        if (A !== B && A !== C) trace(a, b, c)
        else if (B !== A) trace(b, a, c)
        else if (C !== A) trace(c, a, b)
      }
    }
  }

  // Two chamfer passes spread distance from the subpixel shoreline, in
  // quarter metres. Done once during course construction, never per frame.
  const step = 4 * pitch, diagonal = Math.round(Math.SQRT2 * step)
  for (const sign of [1, -1]) {
    const row = sign * width
    for (let v = 1; v < height - 1; v++) {
      let i = sign === 1 ? v * width + 1 : (height - v) * width - 2
      for (let u = 1; u < width - 1; u++, i += sign) {
        pixels[i] = Math.min(pixels[i], step + Math.min(pixels[i - sign], pixels[i - row]),
          diagonal + Math.min(pixels[i - row - 1], pixels[i - row + 1]))
      }
    }
  }
  const map = new T.DataTexture(pixels, width, height, T.RedFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return { map, extent: new T.Vector2(width * pitch, height * pitch) }
}
