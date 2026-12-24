import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { track } from './chase.js'

export const pi = Math.PI
export const vec = (x,y,z) => new T.Vector3(x,y,z)
export const point = (s,x=0,h=0) => { const p=track(s,x); return vec(p.x,h,p.z) }
export function place(object, s, lateral=0, y=0, turn=0) {
  const p = track(s,lateral)
  object.position.set(p.x,y,p.z)
  object.rotation.y = p.yaw + turn
  return object
}
export function group(parent, x=0,y=0,z=0) {
  const g = new T.Group()
  if (parent) parent.add(g)
  g.position.set(x,y,z)
  return g
}
export function rng(seed) {
  return () => { seed = (Math.imul(1664525,seed)+1013904223) >>> 0; return seed / 4294967296 }
}
export const paper = (w,h,paint) => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'),w,h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
export function patch(tex,cols,rows,i,margin=.002) {
  const m = tex.clone()
  m.offset.set((i%cols)/cols+margin,1-(Math.floor(i/cols)+1)/rows+margin)
  m.repeat.set(1/cols-2*margin,1/rows-2*margin)
  m.needsUpdate = true
  return m
}
export const lit = (color,roughness=.68,metalness=0, map=null) =>
  new T.MeshStandardMaterial({color,roughness,metalness,map})
export const flat = (color,intensity=1,map=null) => {
  const m = new T.MeshBasicMaterial({color,map})
  m.color.multiplyScalar(intensity)
  return m
}
const boxGeo = new T.BoxGeometry(1,1,1)
const fillet = new RoundedBoxGeometry(1,1,1,2,.095)
const plane = new T.PlaneGeometry(1,1)
const round = new T.SphereGeometry(1,24,16)
const pipe = new T.CylinderGeometry(1,1,1,16)
const materials = new Map()
export function mesh(root,geo,material,x=0,y=0,z=0) {
  if (typeof material === 'number') {
    if (!materials.has(material)) materials.set(material,lit(material))
    material = materials.get(material)
  }
  const part = new T.Mesh(geo,material)
  root.add(part)
  part.position.set(x,y,z)
  return part
}
export function box(root,mat,x,y,z,w,h,d,bevel=false) {
  const m=mesh(root,bevel?fillet:boxGeo,mat,x,y,z)
  m.scale.set(w,h,d)
  return m
}
export function panel(root,mat,x,y,z,w,h,yaw=0) {
  const m=mesh(root,plane,mat,x,y,z)
  m.scale.set(w,h,1)
  m.rotation.y=yaw
  return m
}
export function egg(root,mat,x,y,z,a,b=a,c=a) {
  const m=mesh(root,round,mat,x,y,z)
  m.scale.set(a,b,c)
  return m
}
export function cyl(root,mat,x,y,z,r,h,angle=0) {
  const m=mesh(root,pipe,mat,x,y,z)
  m.scale.set(r,h,r)
  m.rotation.z=angle
  return m
}
const up = vec(0,1,0)
export function rod(root,mat,a,b,r) {
  const v = vec(...a), d = vec(...b).sub(v)
  const m=cyl(root,mat,...v.addScaledVector(d,.5).toArray(),r,d.length())
  m.quaternion.setFromUnitVectors(up,d.normalize())
  return m
}

// A ring can shift off the central axis and be sculpted independently.
// Each row is [height, half width, half depth, centre z, centre x].
export function loft(rows, segments=28, detail=null) {
  const p=[], uv=[], tris=[]
  for (let i=0;i<rows.length;i++) {
    const [y,a,b,z=0,x=0]=rows[i]
    for (let j=0;j<=segments;j++) {
      const t=2*pi*j/segments, v=i/(rows.length-1)
      const q = vec(x+a*Math.sin(t),y,z+b*Math.cos(t))
      if (detail) detail(q,t,v,i)
      p.push(...q.toArray())
      uv.push(j/segments,v)
      if (j && i) {
        const k=i*(segments+1)+j, l=k-segments-1
        tris.push(l-1,l,k,k,k-1,l-1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(tris)
  geo.computeVertexNormals()
  const n=geo.attributes.normal
  for (let j=0;j<n.count;j+=segments+1) {
    const avg=vec().fromBufferAttribute(n,j).add(vec().fromBufferAttribute(n,j+segments)).normalize()
    n.setXYZ(j,...avg.toArray())
    n.setXYZ(j+segments,...avg.toArray())
  }
  return geo
}

// Batch rigid subassemblies, retaining their source normals and colours.
export function bake(root, mat, painted=()=>null) {
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(), list=[]
  root.traverse(part=>{
    if (!part.isMesh) return
    const geo=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()
    for (const k in geo.attributes) if (!['position','normal'].includes(k)) geo.deleteAttribute(k)
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,part.matrixWorld))
    const col=painted(part) || part.material.color
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3) col.toArray(colors,i)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    list.push(geo)
  })
  const geometry=mergeGeometries(list)
  mat.vertexColors=true
  root.clear().add(new T.Mesh(geometry,mat))
  return root
}

let halo, shadow
export function glow(root,color,x,y,z,w,h=w,intensity=1) {
  if (!halo) halo = paper(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    for(const [t,v] of [[0,1],[.1,.64],[.29,.21],[.65,.044],[1,0]]) grad.addColorStop(t,'rgba(255,255,255,'+v+')')
    c.fillStyle=grad
    c.fillRect(0,0,128,128)
  })
  const m=new T.SpriteMaterial({color,map:halo,depthWrite:false,blending:T.AdditiveBlending,opacity:intensity,transparent:true})
  const o=new T.Sprite(m)
  root.add(o)
  o.position.set(x,y,z)
  o.scale.set(w,h,1)
  return o
}
export function contact(parent,x,z,w,h) {
  if (!shadow) {
    const map=paper(128,128,c=>{
      const grad=c.createRadialGradient(64,64,0,64,64,64)
      grad.addColorStop(0,'#000e')
      grad.addColorStop(.52,'#0007')
      grad.addColorStop(1,'#0000')
      c.fillStyle=grad
      c.fillRect(0,0,128,128)
    })
    shadow=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  }
  const o=panel(parent,shadow,x,.018,z,w,h)
  o.rotation.x=-pi/2
  return o
}

export async function assets() {
  const loader=new T.TextureLoader().setPath('art/')
  const glb=new GLTFLoader().setPath('art/')
  const all={}
  const files = {
    runner:'runner.webp', jersey:'jersey.webp', shops:'shops.webp', shops2:'shops2.webp', flats:'flats.webp', truck:'truck.webp', temple:'temple.webp',
    road:'asphalt-color.jpg', normal:'asphalt-normal.jpg', rough:'asphalt-roughness.jpg',
    weave:'canvas-weave.webp',brushed:'steel-roughness.webp',boards:'lightboxes.webp',
    food:'food-wells.webp',counter:'counter-surfaces.webp',
    wall:'concrete-color.jpg', metal:'metal-color.jpg'
  }
  const actors={bike:'far',cars:'parked-cars',man:'riverside-walker',woman:'evening-walker',rider:'commuter'}
  await Promise.all([
    ...Object.entries(files).map(async ([name,file])=>{
      const tex=await loader.loadAsync(file)
      if (name!=='normal' && name!=='rough' && name!=='brushed') tex.colorSpace=T.SRGBColorSpace
      tex.anisotropy=8
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      all[name]=tex
    }),
    ...Object.entries(actors).map(async ([name,file])=>{all[name]=await glb.loadAsync(file+'.glb')}),
    new HDRLoader().loadAsync('art/sky.hdr').then(env=>{
      env.mapping=T.EquirectangularReflectionMapping
      all.env=env
    })
  ])
  const bike=all.bike.scene
  const bounds=new T.Box3().setFromObject(bike), center=bounds.getCenter(vec())
  const outside=group()
  bike.position.set(-center.x,-bounds.min.y,-center.z)
  outside.add(bike)
  all.scooters=[0x851d22,0x13213a,0xddd9bd,0x23516c,0x332e35].map(col=>{
    const shell=group()
    shell.add(outside.clone())
    return bake(shell,lit(0xffffff,.36,.24),part=>/^0[12]/.test(part.material.name)?new T.Color(col):null)
  })
  return all
}
