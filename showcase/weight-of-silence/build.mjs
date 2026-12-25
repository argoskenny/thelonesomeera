import {createHash} from 'node:crypto'
import {mkdirSync, copyFileSync} from 'node:fs'
import {build} from 'esbuild'
import {readFileSync as read, writeFileSync} from 'node:fs'
const {outputFiles}=await build({tsconfigRaw:{},entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,loader:{'.webp':'dataurl','.bin':'binary'}})
const script = outputFiles[0].text.replaceAll('</script','<\\/script')
const model = read('assets/david.bin')
// Decode as the parser reaches each block, before the main script is available.
// Multiples of three keep every intermediate block free of base64 padding.
const stride = 96 * 1024
const blocks = []
for (let offset = 0; offset < model.length; offset += stride) {
  const encoded = model.subarray(offset, offset + stride).toString('base64')
  blocks.push(`<script>window.silenceBoot.append("${encoded}")</script>`)
}
const loader = read('src/loading.js','utf8')
  .replace('MODEL_BYTES', model.length)
  .replace('PAYLOAD_BYTES', model.length + Math.ceil(Buffer.byteLength(script) * .75))
const html = read('src/page.html','utf8')
  .replace('ROMAN', () => read('assets/roman.woff2').toString('base64'))
  .replace('/*LOADER*/', () => loader)
  .replace('<!--MODEL-->', () => blocks.join('\n'))
  .replace('/*BUNDLE*/', () => script)
const license=['THREE-LICENSE.txt','OFL.txt'].map(name=>read('assets/'+name,'utf8')).join('\n')
const offline=html+'\n<!--\n'+license.replaceAll('--','—')+'\n-->'
writeFileSync('index.html',offline)
console.log('Built index.html',Math.round(html.length/1e4)/100,'MB')

const output = '../../public/showcase/weight-of-silence'
// Keep individual responses small enough for browser caches on language switches.
const blockSize = 4 * 1024 * 1024
const files = []
mkdirSync(output + '/assets', { recursive: true })
for (let offset = 0; offset < model.length; offset += blockSize) {
  const bytes = model.subarray(offset, offset + blockSize)
  const file = 'assets/david-' + createHash('sha256').update(bytes).digest('hex') + '.bin'
  files.push(file)
  writeFileSync(output + '/' + file, bytes)
}
const online = offline.replace(blocks.join('\n'), '')
  .replace('<script>' + loader, () => `<script data-model="${files.join(' ')}" data-block="${blockSize}">` + loader)
writeFileSync(output + '/index.html', online)
copyFileSync('assets/cover.webp', output + '/cover.webp')
