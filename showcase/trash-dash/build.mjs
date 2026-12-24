import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, cpSync } from 'node:fs'

const base = '/showcase/trash-dash/'
const out = '../../public' + base
const shared = '../suprise-demo/public/assets/'
mkdirSync(out + 'art', { recursive: true })
for (const file of ['cover.webp', 'sound', 'art']) cpSync(file, out + file, { recursive: true })
for (const file of [
  'moonbridge/life/riverside-walker.glb', 'moonbridge/life/evening-walker.glb',
  'moonbridge/life/commuter.glb', 'hanami/parked-cars.glb', 'night-market/scooter/far.glb',
  'raohe/stalls/canvas-weave.webp', 'raohe/stalls/steel-roughness.webp',
  'raohe/stalls/lightboxes.webp', 'raohe/stalls/food-wells.webp', 'raohe/stalls/counter-surfaces.webp',
  'shared/sky.hdr', 'night-market/asphalt-color.jpg', 'night-market/asphalt-normal.jpg',
  'night-market/asphalt-roughness.jpg', 'shared/concrete-color.jpg', 'night-market/metal-color.jpg'
]) copyFileSync(shared + file, out + 'art/' + file.split('/').pop())
writeFileSync(out + 'credits.txt', [
  'credits.txt', shared + 'moonbridge/life/LICENSE.txt', 'node_modules/three/LICENSE'
].map(file => readFileSync(file, 'utf8')).join('\n\n'))
await build({
  entryPoints: ['src/main.js', 'src/style.css'], bundle: true, minify: true, target: 'es2022',
  format: 'esm', outdir: out, external: ['/showcase/*'], legalComments: 'inline'
})
copyFileSync('index.html', out + 'index.html')
