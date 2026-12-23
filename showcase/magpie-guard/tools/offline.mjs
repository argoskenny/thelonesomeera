// Compile the release directory to a network-independent page usable from file:///.
import { readFileSync as read, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { extname, dirname } from 'node:path'
const file = process.argv[2] || 'Magpie-Guard.html'
const html = read('dist/index.html', 'utf8')
const [moduleTag, moduleName] = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const [styleTag, styleName] = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
const mime = {
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.hdr': 'application/octet-stream',
  '.webp': 'image/webp',
  '.ktx2': 'image/ktx2',
  '.mp3': 'audio/mpeg',
}
const assets = {}
for (const dir of ['basis', 'birds', 'maps', 'park', 'sound']) {
  for (const name of readdirSync('dist/' + dir).sort()) {
    const type = mime[extname(name)]
    if (!type) continue
    const key = dir + '/' + name
    assets[key] = [type, read('dist/' + key).toString('base64')]
  }
}
function catalog(files) {
  const local = new Map()
  window.magpieAsset = (raw) => {
    const path = raw.replace(/^\.\//, '')
    if (local.has(path)) return local.get(path)
    if (!Object.hasOwn(files, path)) return raw
    const [type, data] = files[path]
    let bytes
    if (typeof Uint8Array.fromBase64 === 'function') bytes = Uint8Array.fromBase64(data)
    else {
      const decoded = atob(data)
      bytes = new Uint8Array(decoded.length)
      for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i)
    }
    const result = URL.createObjectURL(new Blob([bytes], { type }))
    local.set(path, result)
    delete files[path]
    return result
  }
}
const script =
  '(' + catalog.toString() + ')(' + JSON.stringify(assets) + ');\n' + read('dist/' + moduleName, 'utf8')
const notices = [
  'CREDITS.md',
  'public/park/LICENSES.md',
  ...readdirSync('legal')
    .sort()
    .map((f) => 'legal/' + f),
]
  .map((f) => read(f, 'utf8'))
  .join('\n\n')
const out = html
  .replace(moduleTag, '')
  .replace(styleTag, () => '<style>' + read('dist/' + styleName, 'utf8') + '</style>')
  .replace(
    '</body>',
    () =>
      '<script type="text/plain" id="credits">' +
      notices +
      '</script>\n<script type="module">' +
      script.replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  )
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, out)
console.log(file, Object.keys(assets).length + ' assets', Buffer.byteLength(out) + ' bytes')
