import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
// Keep the production GLB vertex and skin data, skip only the embedded JPEG
// so the rig tests do not require an image decoder or GPU in Node.
export async function loadRig(id) {
  const data=await readFile(new URL('../public/riders/'+id+'.glb',import.meta.url))
  const end=20+data.readUInt32LE(12)
  const json=JSON.parse(data.toString('utf8',20,end))
  for(const mesh of json.meshes) for(const p of mesh.primitives) delete p.material
  delete json.images
  delete json.textures
  delete json.materials
  data.fill(32,20,end)
  data.write(JSON.stringify(json),20)
  const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  let skin
  gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skin=o})
  return skin
}
