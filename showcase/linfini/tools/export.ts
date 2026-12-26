// Dev-only exchange models. The site renders the original geometry and optical
// shaders directly. glTF represents the optical layers with KHR PBR extensions.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { cutCrystal, foil } from '../src/crystal'
import { createHardware } from '../src/hardware'
import { dipTube, scents } from '../src/bottle'
import { arrange } from '../src/composition'
import { materials } from '../src/plant-surface'
import { stillLifes, occlusion } from '../src/botanicals'

// Convert the shared scalar relief to a tangent-space normal map for glTF.
// The source rows go down, whereas the V coordinate increases upwards.
function reliefNormals(height: T.DataTexture) {
  const { data, width, height: rows } = height.image
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = rows
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(width, rows)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < width; i++) {
      const offset = j * width + i
      const x = i && i < width - 1 ? (data[offset - 1] - data[offset + 1]) / 96 : 0
      const y = j && j < rows - 1 ? (data[offset + width] - data[offset - width]) / 96 : 0
      const magnitude = 127.5 / Math.sqrt(1 + x * x + y * y)
      pixels.data[4 * offset] = 127.5 + x * magnitude
      pixels.data[4 * offset + 1] = 127.5 + y * magnitude
      pixels.data[4 * offset + 2] = 127.5 + magnitude
      pixels.data[4 * offset + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return new T.CanvasTexture(canvas)
}

export async function exportPlants(index: number) {
  const atlas = await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'images/botanical.webp')
  const skin = materials(atlas)
  const { main, accent } = stillLifes(skin, true, await occlusion(true))[index]
  const normals = reliefNormals(skin.cuts.foliage.bumpMap as T.DataTexture)
  for (const material of Object.values(skin.cuts)) {
    if (!material.bumpMap) continue
    material.bumpMap = null
    material.normalMap = normals
    material.normalScale.setScalar(material.bumpScale * 150)
    material.bumpScale = 1
    if (material.map) material.map.userData.mimeType = 'image/jpeg'
  }
  const group = new T.Group()
  group.name = 'L’INFINI ' + scents[index].name + ' botanicals'
  arrange(main, index, true)
  arrange(accent, index, false)
  group.add(main, accent)
  group.traverse((part) => {
    if (part instanceof T.Mesh) part.geometry.deleteAttribute('flex')
  })
  group.scale.setScalar(0.033)
  group.position.y = 1.7925 * 0.033
  group.updateMatrixWorld(true)
  const data = await new GLTFExporter().parseAsync(group, { binary: true, onlyVisible: true })
  if (!(data instanceof ArrayBuffer)) throw new Error('No botanical GLB buffer')
  return data
}

function lettering(source: HTMLCanvasElement, channel: number, color: number) {
  const canvas = document.createElement('canvas')
  canvas.width = source.width
  canvas.height = source.height
  const context = canvas.getContext('2d')!
  context.drawImage(source, 0, 0)
  const pixels = context.getImageData(0, 0, source.width, source.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i + 3] = pixels.data[i + channel]
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 255
  }
  context.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const leaf = new T.Mesh(
    new T.PlaneGeometry(1.9, 1.9),
    new T.MeshStandardMaterial({
      color,
      metalness: 0.82,
      roughness: 0.28,
      map,
      alphaTest: 0.45,
    }),
  )
  leaf.name = channel ? 'Engraving' : 'Foil'
  leaf.position.set(0, -1.17, channel ? -0.671 : 0.671)
  if (channel) leaf.rotation.y = Math.PI
  return leaf
}

export async function exportBottle(index: number, ml: 50 | 100 = 100) {
  await Promise.all([document.fonts.load('182px "Bodoni Moda"'), document.fonts.load('500 44px Montserrat')])
  const edition = scents[index]
  const group = new T.Group()
  group.name = 'L’INFINI ' + edition.name
  const parts = createHardware()
  parts.select(index)
  parts.root.name = 'Neck'
  parts.pump.name = 'Atomizer'
  parts.cap.name = 'Cap'
  parts.root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return
    const mat = object.material
    // Same packed texture: G is roughness, B is constant polished metal.
    if (mat.roughnessMap) mat.metalnessMap = mat.roughnessMap
  })
  const glass = new T.MeshPhysicalMaterial({
    transmission: 1,
    ior: 1.516,
    thickness: 0.152,
    roughness: 0.037,
    color: 0xffffff,
    attenuationColor: 0xf8f5ee,
    attenuationDistance: 1.8,
    clearcoat: 0.12,
    clearcoatRoughness: 0.04,
  })
  const hull = new T.Mesh(cutCrystal('shell', true), glass)
  hull.name = 'Cut crystal'
  const inside = cutCrystal('well', true)
  const normals = inside.getAttribute('normal')
  const winding = inside.getIndex()!
  for (let i = 0; i < normals.count; i++)
    normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i))
  for (let i = 0; i < winding.count; i += 3) {
    const tmp = winding.getX(i)
    winding.setX(i, winding.getX(i + 2))
    winding.setX(i + 2, tmp)
  }
  const cavity = new T.Mesh(inside, glass)
  cavity.name = 'Inner wall'
  const juice = new T.Mesh(
    cutCrystal('juice', true),
    new T.MeshPhysicalMaterial({
      color: index ? edition.dye : 0x50210a,
      roughness: 0.11,
      transmission: index ? 0.76 : 0.49,
      ior: 1.368,
      thickness: 1,
      attenuationColor: edition.dye,
      attenuationDistance: 1.1,
    }),
  )
  juice.name = 'Perfume'
  const tube = new T.Mesh(
    dipTube(),
    new T.MeshPhysicalMaterial({
      color: 0xfff7e1,
      transmission: 0.88,
      ior: 1.4,
      roughness: 0.14,
    }),
  )
  tube.name = 'Dip tube'
  const mask = foil()
  mask.write(edition.name, ml)
  group.add(
    hull,
    cavity,
    juice,
    tube,
    parts.root,
    lettering(mask.texture.image, 0, edition.metal),
    lettering(mask.texture.image, 1, edition.metal),
  )
  // GLB units are metres. Set the base on the floor, total height about 12 cm.
  group.scale.setScalar(0.033)
  group.position.y = 2.44 * 0.033
  group.updateMatrixWorld(true)
  const data = await new GLTFExporter().parseAsync(group, { binary: true, onlyVisible: true })
  if (!(data instanceof ArrayBuffer)) throw new Error('No GLB buffer')
  return data
}
