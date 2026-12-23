// Bake multi-depth crown lobes from the two EZ-Tree leaf sprays. Run from the
// project root. No network inputs or DCC applications required.
import sharp from 'sharp'
const size = 2048,
  root = 'public/park/'
const leaves = await sharp(root + 'leaf.webp')
  .ensureAlpha()
  .raw()
  .toBuffer()
const map = Buffer.alloc(size * size * 4)
let seed = 13791
function rng() {
  return ((seed = (Math.imul(seed, 1103515245) + 12345) | 0) >>> 0) / 4294967296
}
function composite(ox, oy, x, y, theta, h, w, src, lum) {
  const cs = Math.cos(theta),
    ss = Math.sin(theta)
  const left = src === 0 ? 7 : 690
  const tint = [0.77 + rng() * 0.24, 0.86 + rng() * 0.21, 0.74 + rng() * 0.43]
  for (let j = 6; j < 1018; j++)
    for (let i = 6; i < 1018; i++) {
      const dx = i - x,
        dy = j - y
      const px = (dx * cs + dy * ss) / w + 0.5,
        py = (-dx * ss + dy * cs) / h + 1
      if (px < 0 || py < 0 || px >= 1 || py >= 1) continue
      const k = 4 * ((8 + Math.floor(py * 1009)) * size + left + Math.floor(px * 664))
      if (leaves[k + 3] < 85) continue
      const l = 4 * ((j + oy) * size + i + ox)
      const decay = Math.min(1, Math.min(i - 6, 1018 - i, j - 6, 1018 - j) / 37)
      if (decay < 0.94 && rng() > decay) continue
      const scatter = lum * (1.1 - 0.47 * py) * (0.95 + 0.15 * Math.sin(j * 0.02 + i * 0.014))
      for (let c = 0; c < 3; c++) map[l + c] = Math.min(255, leaves[k + c] * scatter * tint[c])
      map[l + 3] = leaves[k + 3]
    }
}
for (let n = 0; n < 4; n++) {
  const ox = (n % 2) * 1024,
    oy = n > 1 ? 1024 : 0
  const selection = () => (rng() < (n % 2 ? 0.32 : 0.88) ? 0 : 1)
  composite(ox, oy, 512, 998, (rng() - 0.5) * 0.22, 930, 540, selection(), 0.79)
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4 + rng() * 0.43
    const bias = n % 2 ? 0.84 : 0.6
    const x = 512 + Math.cos(a) * (94 + rng() * 105)
    const y = 592 + Math.sin(a) * (118 + rng() * 156)
    const theta = (rng() - 0.5) * 1.51 + Math.cos(a) * bias + Math.sin(a) * 0.61
    const lum = 0.66 + rng() * 0.41
    composite(ox, oy, x, y, theta, 245 + rng() * 185, 258 + rng() * 93, selection(), lum)
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + rng() * 0.3
    const x = 512 + Math.cos(a) * (102 + rng() * 120)
    const y = 592 + Math.sin(a) * (151 + rng() * 126)
    composite(
      ox,
      oy,
      x,
      y,
      (rng() - 0.5) * 1.7,
      197 + rng() * 177,
      177 + rng() * 89,
      selection(),
      1.04 + rng() * 0.22,
    )
  }
}
// An explicit dilation ring retains hue at filtered alpha edges.
const expanded = Buffer.from(map)
for (let j = 1; j < size - 1; j++)
  for (let i = 1; i < size - 1; i++) {
    const l = 4 * (j * size + i)
    if (map[l + 3]) continue
    for (const d of [-1, size, 1, -size]) {
      const k = l + d * 4
      if (!map[k + 3]) continue
      expanded[l] = map[k]
      expanded[l + 1] = map[k + 1]
      expanded[l + 2] = map[k + 2]
      break
    }
  }
const lobes = sharp(expanded, { raw: { width: size, height: size, channels: 4 } })
await lobes.webp({ quality: 87, alphaQuality: 78 }).toFile(root + 'crown.webp')
