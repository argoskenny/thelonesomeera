// Directional radiance of a black cyclorama. Author in linear light, store as Radiance RGBE.
// Each silk is specified by its bearing, elevation, half-width and height,
// edge feather, RGB radiance, and shear along the car's shoulder line.
import { writeFileSync } from 'node:fs'
const width = 2048,
  height = 1024
const strips = [
  [1.52, 0.37, 1.05, 0.18, 0.12, [1.12, 1.08, 1.02], -0.03],
  [1.66, 0.61, 1.29, 0.033, 0.004, [7, 6.6, 6], -0.05],
  [1.9, 0.72, 0.76, 0.012, 0.003, [2, 2, 2], -0.036],
  [-1.55, 0.27, 1.04, 0.22, 0.13, [1.8, 1.8, 1.74], 0.04],
  [-1.73, 0.53, 1.25, 0.028, 0.005, [14, 13.9, 13.5], 0.02],
  [2.89, 0.15, 0.43, 0.3, 0.15, [2, 1.88, 1.7], -0.31],
  [-2.94, 0.28, 0.14, 0.43, 0.009, [2.2, 2.1, 2], -0.07],
  [-0.28, 0.2, 0.6, 0.09, 0.07, [1.08, 1.13, 1.22], 0],
  [0.41, 0.63, 0.045, 0.58, 0.014, [4, 4, 4], 0.07],
  [-0.88, 0.97, 0.79, 0.085, 0.008, [7, 7, 7], -0.09],
  [-1.5, 1.25, 1.22, 0.022, 0.003, [15, 14.8, 14.7], 0.0],
  [1.45, 1.11, 1.12, 0.16, 0.084, [1.45, 1.44, 1.4], -0.06],
  [1.57, 1.28, 1.31, 0.036, 0.009, [6.5, 6.2, 5.7], 0.04],
  [0.92, -0.07, 0.8, 0.034, 0.018, [0.58, 0.56, 0.525], 0.01],
  [-1.4, -0.14, 0.52, 0.069, 0.012, [0.78, 0.75, 0.725], 0.01],
  [2.54, -0.04, 0.6, 0.025, 0.01, [3.2, 3.07, 2.94], 0.04],
].map(([a, b, w, h, f, c, k]) => [
  Math.sin(a),
  Math.cos(a),
  Math.sin(b),
  Math.cos(b),
  Math.tan(w),
  Math.tan(h),
  f,
  c,
  k,
])
const chunks = [Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ' + height + ' +X ' + width + '\n')]
for (let j = 0; j < height; ++j) {
  const v = (0.5 - (j + 0.5) / height) * Math.PI,
    y = Math.sin(v),
    l = Math.cos(v)
  const row = Buffer.alloc(width * 4)
  for (let i = 0; i < width; ++i) {
    const a = ((i + 0.5) / width - 0.5) * 2 * Math.PI,
      x = Math.cos(a) * l,
      z = Math.sin(a) * l
    const base = 0.0028 + (y < 0 ? 0.036 * Math.pow(1 + y, 1.3) : 0.024 * y)
    let r = base,
      g = base,
      b = base
    for (const [sn, cs, st, ct, w, h, f, c, k] of strips) {
      const along = x * sn + z * cs,
        d = along * ct + y * st
      if (d <= 0) continue
      const s = (x * cs - z * sn) / d,
        t = (y * ct - along * st) / d - k * s
      const u = Math.min(w - Math.abs(s), h - Math.abs(t))
      if (u < -f) continue
      const factor = Math.min(1, 0.5 + u / (f * 2)) * (0.78 + (0.22 * t) / h)
      r += factor * c[0]
      g += factor * c[1]
      b += factor * c[2]
    }
    const e = Math.floor(Math.log2(Math.max(r, g, b))) + 1,
      m = 256 * 2 ** -e
    row[i] = r * m
    row[i + width] = g * m
    row[i + width * 2] = b * m
    row[i + width * 3] = e + 128
  }
  const bytes = [2, 2, width >> 8, width & 255]
  for (let n = 0; n < 4; ++n) {
    for (let i = n * width; i < (n + 1) * width; ) {
      let run = 1
      while (i + run < (n + 1) * width && run < 127 && row[i + run] === row[i]) run++
      if (run > 2) {
        bytes.push(128 + run, row[i])
        i += run
      } else {
        let stop = i + 1
        while (
          stop < (n + 1) * width &&
          stop - i < 127 &&
          !(row[stop] === row[stop + 1] && row[stop] === row[stop + 2])
        )
          stop++
        bytes.push(stop - i, ...row.subarray(i, stop))
        i = stop
      }
    }
  }
  chunks.push(Buffer.from(bytes))
}
writeFileSync(new URL('../public/studio.hdr', import.meta.url), Buffer.concat(chunks))
