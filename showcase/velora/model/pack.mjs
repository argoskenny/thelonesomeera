// node pack.mjs <Blender export> <CarConcept/glTF-KTX-BasisU-Draco/Occlusion.ktx2> <output>
// Requires gltfpack 1.3.0 on PATH. No network or model tools needed at site build time.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'

const [input, atlas, output] = process.argv.slice(2)
const file = readFileSync(input)
const end = 20 + file.readUInt32LE(12)
const gltf = JSON.parse(file.toString('utf8', 20, end))
const bin = file.subarray(end + 8)
const mat = (name) => gltf.materials.findIndex((m) => m.name === name)
for (const mesh of gltf.meshes) {
  for (const p of mesh.primitives) {
    delete p.extensions?.KHR_materials_variants
    const name = gltf.materials[p.material].name
    // Keep the distant cockpit silhouette in one primitive, so the driver's
    // view can substitute its detailed wheel, paddles and illuminated cluster.
    if (/^InteriorSteering(Wheel|Handle|Dash)/.test(mesh.name)) p.material = mat('Instrument')
    else if (mesh.name === 'BodyHoodTopgrill' || name.startsWith('Paint 1')) p.material = mat('Shell')
    else if (name.startsWith('Paint 2')) p.material = mat('Carbon')
  }
}
delete gltf.extensions?.KHR_materials_variants
gltf.extensionsUsed = gltf.extensionsUsed.filter((e) => e !== 'KHR_materials_variants')
gltf.extensionsUsed.push('KHR_texture_basisu')
gltf.extensionsRequired = [...(gltf.extensionsRequired || []), 'KHR_texture_basisu']
const ao = gltf.materials[mat('Interior 1')].occlusionTexture.index
const id = gltf.textures[ao].source
const img = gltf.images[id]
img.mimeType = 'image/ktx2'
const texture = readFileSync(atlas)
const view = gltf.bufferViews[img.bufferView]
view.byteOffset = bin.length
view.byteLength = texture.length
for (const t of gltf.textures) {
  if (t.source !== id) continue
  delete t.source
  t.extensions = { KHR_texture_basisu: { source: id } }
}
function chunk(data, type, pad) {
  const size = (data.length + 3) & ~3
  const block = Buffer.alloc(8 + size, pad)
  block.writeUInt32LE(size)
  block.writeUInt32LE(type, 4)
  data.copy(block, 8)
  return block
}
const binary = chunk(Buffer.concat([bin, texture]), 0x004e4942, 0)
gltf.buffers[0].byteLength = binary.length - 8
const json = chunk(Buffer.from(JSON.stringify(gltf)), 0x4e4f534a, 32)
const header = file.subarray(0, 12)
header.writeUInt32LE(header.length + json.length + binary.length, 8)
const staging = input + '.packing.glb'
writeFileSync(staging, Buffer.concat([header, json, binary]))
try {
  execFileSync(
    'gltfpack',
    ['-cc', '-ce', 'ext', '-km', '-kv', '-vp', '16', '-vn', '12', '-vtf', '-i', staging, '-o', output],
    { stdio: 'inherit' },
  )
} finally {
  unlinkSync(staging)
}
