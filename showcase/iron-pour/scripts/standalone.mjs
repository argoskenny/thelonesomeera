import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// A second, single-bundle build allows file:// use without fetch, a service
// worker, or a local server. The web build retains lazy loading of Three.js.
const { output } = await build({
  base: './',
  logLevel: 'error',
  build: {
    write: false,
    assetsInlineLimit: 150000,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const js = output.filter((o) => o.type === 'chunk')
if (js.length !== 1) throw Error('Standalone build requires exactly one script')
const css = output.find((o) => o.fileName.endsWith('.css')).source
const asData = async (path, type) => 'data:' + type + ';base64,' + (await readFile(path)).toString('base64')
const images = {}
for (const name of ['cover', 'plant', 'steel', 'iron', 'sand', 'refractory']) {
  images[name] = await asData('public/art/' + name + '.webp', 'image/webp')
}
const brand = await asData('public/brand.svg', 'image/svg+xml')
const license = (
  await Promise.all(
    ['three', '@fontsource/barlow-condensed', '@fontsource/noto-sans-tc'].map((name) =>
      readFile('node_modules/' + name + '/LICENSE', 'utf8'),
    ),
  )
).join('\n')
const html = (await readFile('index.html', 'utf8'))
  .replaceAll('./brand.svg', brand)
  .replace(/<link rel="preload".*?>/, '')
  .replace(
    '</head>',
    () =>
      `<style>${css.replaceAll('../art/cover.webp', images.cover).replaceAll('../art/plant.webp', images.plant)}</style></head>`,
  )
  .replace(
    /<script type="module".*?<\/script>/,
    () => `
    <script type="module">
    globalThis.bundledArt=${JSON.stringify({ ...images, cover: undefined })};
    ${js[0].code.replaceAll('</script', '<\\/script')}
    </script>
    <!--\n${license.replaceAll('-->', '-- >')}\n-->`,
  )
if (html.includes('../art/') || html.includes('./assets/')) throw Error('Unexpected external dependencies')
await mkdir('release', { recursive: true })
await writeFile('release/Iron-Pour.html', html)
console.log('Created release/Iron-Pour.html', Buffer.byteLength(html), 'bytes')
