import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { wristOnCard,handScale } from './fare-pose.js'

const V=(...v)=>new T.Vector3(...v)
const X=V(1,0,0)
const {smoothstep}=T.MathUtils
export const skinTones=[0xc48a69,0xc38d69,0xb98065,0xb17857,0xd29b79,0xab7054,0xb97a57]
let shared

// The thumb is on the printed face. The index and middle finger pads
// support the reverse, and the last two fingers close into the palm.
// Blend the volumes in millimetres once so there are no intersecting tubes,
// detached knuckles or open ends at the wrist.
export function sculptHand(n,step,mid,shape) {
  const surface=new MarchingCubes(n,new T.MeshBasicMaterial(),false,false,48000)
  const {field}=surface
  field.fill(-100)
  surface.isolation=0
  function volume(a,b,join,sy=1,sz=1) {
    const [x,y,z,r]=a,dx=b[0]-x,dy=(b[1]-y)/sy,dz=(b[2]-z)/sz
    const dr=b[3]-r,inv=1/Math.max(.001,dx*dx+dy*dy+dz*dz)
    const extra=(Math.max(r,b[3])+join+4)*Math.max(sy,sz,1)
    const lo=k=>Math.max(1,Math.floor((Math.min(a[k],b[k])-extra-mid.getComponent(k))/step+n/2))
    const hi=k=>Math.min(n-2,Math.ceil((Math.max(a[k],b[k])+extra-mid.getComponent(k))/step+n/2))
    const x0=lo(0),x1=hi(0),y0=lo(1),y1=hi(1),z0=lo(2),z1=hi(2)
    for(let k=z0;k<=z1;k++) for(let j=y0;j<=y1;j++) {
      const v=((j-n/2)*step+mid.y-y)/sy,w=((k-n/2)*step+mid.z-z)/sz
      for(let i=x0;i<=x1;i++) {
        const u=(i-n/2)*step+mid.x-x,t=T.MathUtils.clamp((u*dx+v*dy+w*dz)*inv,0,1)
        const d=r+t*dr-Math.sqrt((u-dx*t)**2+(v-dy*t)**2+(w-dz*t)**2)
        const idx=(k*n+j)*n+i
        const f=field[idx],h=Math.max(0,join-Math.abs(f-d))
        field[idx]=Math.max(d,f)+h*h/(4*join)
      }
    }
  }
  function sweep(points,soft,sy,sz) {
    for(let i=1;i<points.length;i++)volume(points[i-1],points[i],soft,sy,sz)
  }
  shape({sweep,volume,field,n})
  surface.update()
  const count=surface.count
  if(count>surface.positionArray.length/3)throw Error('Hand surface exceeds vertex budget')
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(surface.positionArray.slice(0,count*3),3)
  const normals=new T.BufferAttribute(surface.normalArray.slice(0,count*3),3)
  g.setAttribute('position',pos)
  g.setAttribute('normal',normals)
  surface.geometry.dispose()
  surface.material.dispose()
  const read=(p,i)=>p.fromBufferAttribute(pos,i).multiplyScalar(n*step/2).add(mid)
  return {g,read}
}

export function handGeometry() {
  const {g,read}=sculptHand(112,2,V(101,0,15),({sweep,volume,field,n})=>{
    // Flattened wrist, metacarpals, hypothenar pad and thenar eminence.
    sweep([[78,-3,10,23],[102,-3,17,24],[125,-4,25,21],[143,-4,28,20],[180,-4,28,23]],6,1.37,.91)
    volume([77,-21,9,17],[110,-18,20,16],8,1,.88)
    volume([70,15,6,16],[99,14,17,19],6)
    volume([80,15,25,15],[112,10,29,17],7,1.18,.99)
    sweep([[78,19,5,12],[57,21,-4,10],[38,18,-13.5,9.2],[23,14,-10,8.2],[11,12,-7.5,7.5]],2.1,1.03,.98)
    sweep([[76,2,3,11],[53,2,-9,9.6],[34,-1,-14,9],[20,-4,-11,8.1],[9,-5,-7.5,7.5]],2.2)
    sweep([[78,-15,3,10],[65,-17,-8,8.9],[56,-18,-5,8.6],[56,-20,10,7.6],[64,-18,23,7.3]],2.1)
    sweep([[83,-29,5,9],[69,-32,-3,7.8],[65,-33,6,7.5],[68,-32,18,6.9],[75,-28,24,6]],2.2)
    sweep([[95,15,22,15],[76,21,23,14],[55,18,20,12],[42,14,16,10.5],[28,9,11,10.4],[23,7,10,9.3]],3.1,1.04,.94)
    // Cut a continuous slot between thumb and index, including the web.
    for(let j=-16;j<=16;j++)for(let i=-n/2;i<=-27;i++){
      const k=(n/2-7)*n*n+(n/2+j)*n+n/2+i
      field[k]=Math.min(field[k],-1)
    }
  })
  const pos=g.attributes.position,normals=g.attributes.normal
  const tints=[],tex=[],flex=[],p=V()
  for(let i=0;i<pos.count;i++) {
    read(p,i)
    const {x,y,z}=p
    const tip=1-smoothstep(x,29,91)
    const under=1-smoothstep(z,-16,20)
    const crease= Math.exp(-(((x-45+.24*y)/1.42)**2))*smoothstep(y,1,8)*smoothstep(z,15,22)
    const joints=Math.exp(-(((x-59+.12*y)/2)**2))*under
    // Contact shadows in the palm and short folds at the thumb and wrist.
    const ridge=(d,w)=>Math.exp(-(d*d)/(w*w))
    const palm=smoothstep(z,10,24)
    const line=y+6+.014*(x-80)**2
    const folds=palm*(ridge(line,1.04)*ridge(x-88,29)+ridge(line-3,1.8)*ridge(x-100,15)
      +ridge(x-87-.85*y,1.08)*ridge(y+14,17)+ridge(x-132+.22*y,1.32)+.5*ridge(x-137+.14*y,1.3))
    const vein=(1-palm)*smoothstep(x,59,95)*(1-smoothstep(x,125,154))
    const tendons=vein*(ridge(y-.19*(x-125),3.3)+ridge(y+14+.067*(x-125),3.4)+ridge(y-9+.15*(x-125),3))
    const creaseDepth=.11*folds+.12*crease+.12*joints-.21*tendons
    const rose=.19*tip+.08*under+.084*ridge(x-76,12)
    const shade=1-.104*joints-.17*crease-.082*folds-.17*smoothstep(x,144,179)+.05*tendons
      +.021*Math.sin(x*3+y*7-z)-.16*ridge(x-57,14)*ridge(y+16,21)
    tints.push(shade*(1+rose*.46),shade*(1-rose*.72),shade*(1-rose*.52))
    tex.push(x/70,y/70)
    const curl=(1-smoothstep(y,-18,-8))*(1-smoothstep(x,52,83))
    flex.push(.0023*curl,.0016*curl,.002*curl)
    // Preserve the flat contact patches against the two faces of the card.
    let height=z-creaseDepth*T.MathUtils.clamp(normals.getZ(i),-1,1)
    if(x<47 && Math.abs(y)<30)height=z>1 ? Math.max(1.14,height) : Math.min(-.025,height)
    pos.setXYZ(i,x*.001,y*.001,height*.001)
  }
  g.normalizeNormals()
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.morphTargetsRelative=true
  g.morphAttributes.position=[new T.Float32BufferAttribute(flex,3)]
  return mergeVertices(g,.00001)
}

function print() {
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=320
  const c=canvas.getContext('2d'),grad=c.createLinearGradient(0,0,480,312)
  grad.addColorStop(0,'#045e69')
  grad.addColorStop(1,'#47b6a4')
  c.fillStyle=grad
  c.fillRect(0,0,512,320)
  c.lineWidth=2
  c.strokeStyle='#a1ede646'
  for(let i=0;i<10;i++){
    c.beginPath()
    c.moveTo(130+i*14,0)
    c.bezierCurveTo(296+i*15,84,100+i*25,155,431+i*22,320)
    c.stroke()
  }
  c.fillStyle='#edf8e9'; c.font='bold 38px sans-serif'
  c.fillText('TAIPEI',23,54)
  c.font='bold 24px sans-serif'
  c.fillText('TRANSIT',24,85)
  c.fillStyle='#fbd780'
  c.beginPath()
  c.moveTo(0,246);c.lineTo(512,193);c.lineTo(512,267);c.lineTo(0,254)
  c.fill()
  c.fillStyle='white';c.font='19px monospace'
  c.fillText('8 8 1 6   0 2 7 4',25,294)
  c.strokeStyle='white';c.lineWidth=6
  for(let i=0;i<3;i++){
    c.beginPath()
    c.arc(66,161,18+13*i,-.79,.79)
    c.stroke()
  }
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
function badgeGeometry() {
  const card=new T.Shape()
  card.moveTo(-.04,-.027)
  card.lineTo(.04,-.027);card.quadraticCurveTo(.043,-.027,.043,-.024)
  card.lineTo(.043,.024);card.quadraticCurveTo(.043,.027,.04,.027)
  card.lineTo(-.04,.027);card.quadraticCurveTo(-.043,.027,-.043,.024)
  card.lineTo(-.043,-.024);card.quadraticCurveTo(-.043,-.027,-.04,-.027)
  const badge=new T.ExtrudeGeometry(card,{depth:.001,bevelEnabled:false,curveSegments:4})
  const {position,uv}=badge.attributes
  for(let i=0;i<uv.count;i++) {
    const back=badge.attributes.normal.getZ(i)<0
    uv.setXY(i,(back?-1:1)*position.getX(i)/.086+.5,position.getY(i)/.054+.5)
  }
  return badge
}

function nails() {
  const plate=(x,y,z,a,b,angle,tilt)=>new T.SphereGeometry(1,24,14)
    .scale(a,b,.0018).rotateY(tilt).rotateZ(angle).translate(x,y,z)
  return mergeGeometries([
    plate(.026,.0085,.0201,.0066,.0055,.34,-.284),
    plate(.013,.0123,-.0151,.0056,.0046,.16,.24),
    plate(.011,-.0047,-.0154,.0058,.0047,.24,.291)
  ])
}

// The strap follows the forearm rather than the card during pronation.
function wristwatch() {
  const root=new T.Group()
  const part=(g,color,roughness,metalness=0)=>{
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness,metalness}))
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  const strap=new T.CylinderGeometry(1,1,.016,56,1,true)
    .rotateZ(-Math.PI/2).scale(1,.0308,.0211).translate(.017,0,0)
  const loop=new T.CylinderGeometry(1,1,.0174,56,1,true,3.87,.172)
    .rotateZ(-Math.PI/2).scale(1,.0317,.022).translate(.017,0,0)
  const box=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
  const disk=(x,y,z,r,h)=>new T.CylinderGeometry(r,r,h,40)
    .rotateX(Math.PI/2).translate(x,y,z)
  part(mergeGeometries([strap,loop]),0x482521,.54)
  const metal=[disk(.017,0,-.022,.014,.0045),
    new T.TorusGeometry(.013,.0013,9,48).translate(.017,0,-.0246),
    disk(.017,0,-.026,.0012,.0009),box(.017,.005,.022,.019,.0016,.0016),
    box(.017,-.006,.022,.019,.0016,.0016),box(.017,-.001,.0223,.0013,.014,.0012)]
  for(const s of [-1,1]){
    metal.push(box(.017+s*.0094,-.0005,.0218,.0014,.012,.002))
    metal.push(box(.017,.013*s,-.020,.017,.003,.0035))
  }
  for(let i=0;i<12;i++){
    metal.push(box(0,.0106,0,.0006,.0019,.0003).rotateZ(i*Math.PI/6).translate(.017,0,-.0251))
  }
  for(const a of [-.86,1.18]){
    metal.push(box(0,.0035,0,.00082,.009,.00036).rotateZ(a).translate(.017,0,-.0256))
  }
  part(mergeGeometries(metal),0xddbb88,.28,.8)
  part(disk(.017,0,-.0244,.0127,.0007),0x152630,.25,.52)
  return root
}

export function fareGrip(id,tone=skinTones[id]) {
  shared??={hand:handGeometry(),badge:badgeGeometry(),nail:nails(),print:typeof document==='undefined'?null:print()}
  const g=new T.Group(),bend={value:new T.Matrix3()}
  const material=new T.MeshStandardMaterial({color:tone,roughness:.55,vertexColors:true})
  material.onBeforeCompile=s=>{
    s.uniforms.bendWrist=bend
    s.uniforms.wrist={value:wristOnCard}
    s.vertexShader='uniform mat3 bendWrist; uniform vec3 wrist;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float bend=smoothstep(.116,.158,position.x);
        objectNormal=normalize(mix(objectNormal,bendWrist*objectNormal,bend));`)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed=mix(position,bendWrist*(position-wrist)+wrist,bend);`)
  }
  const hand=new T.Mesh(shared.hand,material)
  const nail=new T.Mesh(shared.nail,new T.MeshStandardMaterial({
    color:new T.Color(tone).lerp(new T.Color(0xe9b4a4),.54),roughness:.32}))
  const card=new T.Mesh(shared.badge,new T.MeshStandardMaterial({map:shared.print,roughness:.38}))
  card.scale.setScalar(1/handScale(id))
  for(const m of [hand,nail,card]) {
    m.castShadow=m.receiveShadow=true
    g.add(m)
  }
  const watch=[0,3,6].includes(id)?(shared.watch??=wristwatch()).clone():null
  if(watch) {
    watch.position.copy(wristOnCard)
    g.add(watch)
  }
  g.traverse(o=>{if(o.material)o.material.userData.fareDetail=true})
  const q=new T.Quaternion(),rot=new T.Matrix4()
  g.userData.flex=(axis,prepare,tap)=>{
    bend.value.setFromMatrix4(rot.makeRotationFromQuaternion(q.setFromUnitVectors(X,axis)))
    if(watch)watch.quaternion.copy(q)
    hand.morphTargetInfluences[0]=.32*prepare+.68*tap
  }
  return g
}

// Form a rounded cuff normal to each scan's own forearm axis. Constrain
// the new seam to the forearm bone so wrist rotation cannot tear it open.
const masks=new WeakMap()
export function concealed(g,arm) {
  let views=masks.get(g)
  if(!views)masks.set(g,views={})
  const key=arm?arm.side:'footwell'
  if(views[key])return views[key]
  const geo=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(g.attributes))geo.setAttribute(name,attr)
  const indices=[],a=g.index.array,p=g.attributes.position
  if(arm){
    const {wrist,axis,bone,hand,scale}=arm
    const point=V(),dir=V(),side=V(),drop=new Uint8Array(p.count)
    const pos=p.clone(),normal=g.attributes.normal.clone()
    const joint=g.attributes.skinIndex.clone(),weight=g.attributes.skinWeight.clone()
    for(let i=0;i<p.count;i++) {
      let influence=0
      for(let j=0;j<4;j++) {
        const k=joint.getComponent(i,j)
        if(k===hand||k===bone)influence+=weight.getComponent(i,j)
      }
      if(influence<.22)continue
      point.fromBufferAttribute(p,i).sub(wrist)
      const t=point.dot(axis)
      if(t<-.086)continue
      const amount=smoothstep(t,-.086,-.042)
      const lip=smoothstep(t,-.044,-.022)
      if(t>=-.022)drop[i]=1
      dir.copy(point).addScaledVector(axis,-t).normalize()
      const radius=(.036-.016*lip)*scale
      side.copy(dir).multiplyScalar(radius).addScaledVector(axis,Math.min(t,-.032))
      point.lerp(side,amount).add(wrist)
      pos.setXYZ(i,point.x,point.y,point.z)
      dir.lerp(axis,lip).normalize()
      point.fromBufferAttribute(normal,i).lerp(dir,amount).normalize()
      normal.setXYZ(i,point.x,point.y,point.z)
      if(amount>.6) {
        joint.setXYZW(i,bone,0,0,0)
        weight.setXYZW(i,1,0,0,0)
      }
    }
    geo.setAttribute('position',pos)
    geo.setAttribute('normal',normal)
    geo.setAttribute('skinIndex',joint)
    geo.setAttribute('skinWeight',weight)
    for(let i=0;i<a.length;i+=3){
      if(!drop[a[i]]||!drop[a[i+1]]||!drop[a[i+2]])indices.push(a[i],a[i+1],a[i+2])
    }
  } else {
    for(let i=0;i<a.length;i+=3) {
      if(p.getY(a[i])>=.615||p.getY(a[i+1])>=.615||p.getY(a[i+2])>=.615)
        indices.push(a[i],a[i+1],a[i+2])
    }
  }
  geo.setIndex(indices)
  geo.boundingBox=g.boundingBox
  views[key]=geo
  return geo
}

export function cuff(skeleton,scale,side='Right') {
  const wrist=skeleton.getBoneByName(side+'Hand'),elbow=skeleton.getBoneByName(side+'ForeArm')
  const p=wrist.getWorldPosition(V())
  return {side,wrist:p,axis:p.clone().sub(elbow.getWorldPosition(V())).normalize(),
    bone:skeleton.bones.indexOf(elbow),hand:skeleton.bones.indexOf(wrist),scale}
}
