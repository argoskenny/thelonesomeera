import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { growTree } from './trees.js'

const v = (x, y, z) => new T.Vector3(x, y, z)

export function fixture(kind, x, y, z, w, h, d) {
  return { street: true, offsite: true, kind, x, y, z, w, h, d, model: new T.Group(), pieces: [] }
}

// Fragment transforms are relative to the unbroken object's centre. The
// renderer reserves their instances once and the solver activates them on demand.
export function section(parent, offset, w, h, d, mass) {
  const piece = { street: true, offsite: true, fragment: true, loose: true, kind: parent.kind,
    model: new T.Group(), offset, half: v(w/2, h/2, d/2), mass, pos: v(), quat: new T.Quaternion(), hidden: true }
  parent.pieces.push(piece)
  return piece
}

function detail(owner, geo, mat, tint, at, scale = v(1,1,1)) {
  const mesh = new T.Mesh(geo, mat)
  mesh.userData.tint = tint
  mesh.position.copy(at)
  mesh.scale.copy(scale)
  owner.model.add(mesh)
  return mesh
}

export function camphor(x, z, h) {
  const radius = .023*h+.018
  const tree = fixture('tree',x,h/2,z,radius*2,h,radius*2)
  return growTree(tree,section)
}

export async function scooters(parking, register) {
  const model = await new GLTFLoader().loadAsync('./street/scooter.glb')
  const bounds = new T.Box3().setFromObject(model.scene)
  const center = bounds.getCenter(v())
  const groups = [[],[],[],[]]
  model.scene.traverse(obj => {
    if (!obj.isMesh) return
    const g = obj.geometry.clone()
    g.deleteAttribute('uv')
    g.applyMatrix4(obj.matrixWorld).translate(-center.x, -center.y, -center.z)
    const index = obj.name.startsWith('FRONT') ? 2 : obj.name.startsWith('REAR') ? 3 :
      /^0[12]/.test(obj.material.name) ? 1 : 0
    if (index !== 1) {
      const rgb = new T.BufferAttribute(new Float32Array(g.attributes.position.count*3), 3)
      const c = obj.material.color
      for (let i=0; i<rgb.count; i++) rgb.setXYZ(i,c.r,c.g,c.b)
      g.setAttribute('color',rgb)
    }
    groups[index].push(g)
  })
  const components = groups.map((parts, index) => {
    const geo = mergeGeometries(parts)
    geo.computeBoundingBox()
    const at = geo.boundingBox.getCenter(v())
    geo.translate(-at.x,-at.y,-at.z)
    const mat = new T.MeshStandardMaterial({ roughness: index===1 ? .28 : .5, metalness:.23, vertexColors:index!==1 })
    return { geo, mat, at }
  })
  for (const [x,z,yaw,color] of parking) {
    const bike = fixture('scooter',x,center.y-bounds.min.y+.05,z,.85,1.22,1.84)
    bike.yaw = yaw
    components.forEach(({geo,mat,at}, i) => {
      const tint = i===1 ? color : 0xffffff
      const piece = section(bike,at.clone(),...[[.45,.54,1.18,74],[.56,.34,.92,16],[.16,.55,.55,10],[.16,.55,.55,12]][i])
      piece.wheel = i>=2
      detail(bike,geo,mat,tint,at)
      detail(piece,geo,mat,tint,v())
    })
    register(bike)
  }
}
