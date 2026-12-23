import sharp from 'sharp'
const get = (key) =>
  sharp('art/grass/Grass001_2K-JPG_' + key + '.jpg')
    .resize(1536)
    .raw()
    .toBuffer()
const [c, n, ao, r] = await Promise.all(['Color', 'NormalGL', 'AmbientOcclusion', 'Roughness'].map(get))
for (let i = 0; i < c.length; i++) {
  c[i] = Math.min(255, Math.round(c[i] * (0.79 + (0.35 * ao[i]) / 255)))
  if (i % 3 === 2) n[i] = r[i]
}
for (let [pixels, name] of [
  [c, 'grass'],
  [n, 'grass-n'],
])
  await sharp(pixels, { raw: { width: 1536, height: 1536, channels: 3 } })
    .webp({ quality: 89 })
    .toFile('public/maps/' + name + '.webp')
