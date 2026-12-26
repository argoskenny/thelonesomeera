import * as T from 'three'

// A linear, floating-point latitude/longitude light probe. Paint the actual
// emitting panels in stops so PBR metal and cut glass share the same studio.
export function studio() {
  const w = 1024,
    h = w / 2
  const hdr = new Uint16Array(w * h * 4)
  // Azimuth, elevation, half-extents, intensity, edge diffusion, warmth.
  const panels = [
    [-1.24, 0.12, 0.23, 0.94, 3.1, 0.18, 0.4],
    [-0.91, 0.18, 0.035, 1, 9, 0.012, 0.15],
    [0.82, 0.05, 0.24, 0.7, 2.5, 0.23, 0.15],
    [1.1, 0.4, 0.054, 0.99, 10, 0.025, 0.28],
    [1.55, -0.27, 0.018, 0.5, 4, 0.02, 0.8],
    [2.28, 0.28, 0.17, 0.97, 13, 0.06, 0.67],
    [-2.02, -0.24, 0.062, 0.77, 7, 0.006, 0.9],
    [-2.34, 0.41, 0.23, 0.42, 3.4, 0.27, 0.35],
    [0, 1.12, 1.6, 0.13, 4, 0.1, 0.12],
    [0, -1.32, 3.3, 0.056, 4.8, 0.06, 0.84],
    [0.23, -0.9, 1.4, 0.035, 2, 0.04, 0.5],
    [-0.38, 0.24, 0.087, 0.7, 0.48, 0.075, 0.05],
    [0.16, -0.05, 0.02, 0.38, 0.65, 0.015, 0.3],
  ]
  for (let y = 0; y < h; y++) {
    const el = ((y + 0.5) / h - 0.5) * Math.PI
    for (let x = 0; x < w; x++) {
      const a = (x / w - 0.5) * Math.PI * 2
      const az = Math.atan2(Math.cos(a), Math.sin(a))
      let light = 0.011,
        gold = 0
      for (let i = 0; i < panels.length; i++) {
        const p = panels[i]
        const e = Math.max(Math.abs(az - p[0]) - p[2], Math.abs(el - p[1]) - p[3])
        if (e > p[5]) continue
        const intensity = p[4] * (1 - T.MathUtils.smoothstep(e, -p[5], p[5]))
        light += intensity
        gold += intensity * p[6]
      }
      const j = (y * w + x) * 4
      hdr[j] = T.DataUtils.toHalfFloat(light)
      hdr[j + 1] = T.DataUtils.toHalfFloat(light - gold * 0.32)
      hdr[j + 2] = T.DataUtils.toHalfFloat(light - gold * 0.68)
      hdr[j + 3] = 15360
    }
  }
  const map = new T.DataTexture(hdr, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.wrapS = T.RepeatWrapping
  map.needsUpdate = true
  return map
}
