import * as T from 'three'
import { random } from './route.js'

import { Surface, v, grow, ink } from './botany.js'

const { sin, cos, PI }=Math
const circle=PI*2
const sway=y=>.0048*Math.max(0,y)**2
function limb(wood,path,radii,n,tint) {
  let across=v(1,0,0), length=0
  for(let i=0;i<path.length;i++) {
    const p=path[i]
    const tangent=(path[i+1]||p).clone().sub(path[i-1]||p).normalize()
    const other=tangent.clone().cross(across).normalize()
    across=other.clone().cross(tangent)
    if(i)length+=p.distanceTo(path[i-1])
    for(let k=0;k<=n;k++) {
      const a=circle*k/n
      const radius=radii[i]*(1+.083*sin(3*a+.7*i)+.054*cos(a*5))
      const q=p.clone().addScaledVector(across,radius*cos(a)).addScaledVector(other,radius*sin(a))
      wood.vertex(q,k/n,.61*length,tint,.64+.36*Math.min(1,Math.max(0,p.y)),sway(p.y))
      if(k&&i)wood.join(n+1)
    }
  }
}

// Foliage originates on a terminal twig. The same woody scaffold is
// retained when the farther LOD groups the leaf pairs into small shoots.
function spray(wood,leaves,far,p,a,d,h,tint,r) {
  const curve=.13+.15*r()
  const path=t=>grow(p,a,d*t,h*t+curve*sin(PI*t))
  const end=path(1), center=path(.55)
  const count=(leaves.simpleOnly?3:5)+Math.floor(3*r())
  const bark=ink(0x65583a)
  const bank=.93*(r()-.5)
  const width=(.69+.29*r())*(leaves.simpleOnly?1.24:1)
  // One folded ash shoot per twig in the middle distance. The interior
  // of the crown uses the same branches and bounding envelope at both LODs.
  for(let j=0;j<=2;j++){
    const t=j/2, node=path(t*1.12)
    for(let k=-1;k<=1;k++){
      const offset=k*width*.5
      const q=grow(node,a+PI*.5,offset,offset*bank-.33*Math.abs(offset))
      const id=far.vertex(q,(1061+203*(1+k))/2048,(8+t*494)/2048,tint,2.57+1.57*t,sway(q.y),.084*t,.076*t,a)
      far.contour[4*id]=q.x-center.x
      far.contour[4*id+1]=q.y-center.y
      far.contour[4*id+2]=q.z-center.z
      if(j&&k>-1)far.join(3)
    }
  }
  for(let j=0;j<=count;j++) {
    const f=j/count, q=path(f)
    // A three-sided twig remains visible edge-on underneath its leaves.
    const radius=.0097-.0069*f
    for(let k=0;k<=3;k++){
      const angle=k*circle/3
      const node=grow(q,a+PI*.5,radius*cos(angle),radius*sin(angle))
      const id=wood.vertex(node,k/3,f,bark,.76+.17*sin(angle),sway(q.y))
      wood.contour[4*id]=node.x-q.x
      wood.contour[4*id+1]=node.y-q.y
      wood.contour[4*id+2]=node.z-q.z
      if(j&&k)wood.join(4)
    }
    if(!j)continue
    for(const side of [-1,1]) {
      const az=a+side*(.84+.87*r()-.4*f)
      const lift=(h/d)*.36+.83*r()-.61
      const length=(.162+r()*.169)*(1-.29*f*f)*(leaves.simpleOnly?1.39:1)
      const light=.48+.47*f+.31*r()
      leaves.leaf(q,az,length,lift*length,length*(.22+.105*r()),length*(.122+.16*r()),
        bank+side*(.82*r()-.41),tint,light,sway(q.y),az+f*3.63,j%3===1)
    }
  }
  leaves.leaf(end,a,.197,.07,.043,.036,bank,tint,1.23,sway(end.y),a,true)
}

function specimen(kind,low) {
  const r=random(2341291+kind*8531)
  const wood=new Surface(), twigs=new Surface(), far=new Surface(), leaves=new Surface(low)
  const bark=[.73,.79,.68], girth=[.23,.158,.186,.242][kind]
  const height=[1.66,2.54,1.94,1.4][kind], radius=[3.45,2.46,2.88,3.71][kind]
  const root=v(0,0,0), lean=r()*circle
  const fork=grow(root,lean,.33+r()*.37,height)
  const peak=grow(fork,lean+2.3,.74,5.22-height)
  const heart=fork.clone().lerp(peak,.46)
  limb(wood,[v(0,-2.11,0),root,v(.04,.46,.023),grow(root,lean,.15,height*.59),fork,heart,peak],
    [girth*1.73,girth*1.62,girth*1.08,girth,girth*.89,girth*.53,.051],12,bark)
  for(let j=0;j<7;j++) {
    const a=j*2.4
    limb(wood,[v(0,.57,0),grow(root,a,.36,.083),grow(root,a+.25,.61+r()*.58,-.21)],
      [.157,.106,.021],5,bark)
  }
  const count=kind===1?9:11
  for(let j=0;j<count;j++) {
    const f=j/(count-1), a=lean+j*2.4+r()*.64
    const d=radius*(.64+.38*r())*(1-.75*f*f)
    const start=fork.clone().lerp(peak,f)
    const elbow=grow(start,a,d*.49,.31+r()*.66)
    const tip=grow(elbow,a+.64*r()-.32,d*.48,.34+r()*.68)
    limb(wood,[start,elbow,tip],[girth*(.52-.19*f),.065,.026],7,bark)
    const light=.73+.39*f+.32*r()
    const c=ink([0x5b773e,0x5e7534,0x74853e,0x436839,0x557445][Math.floor(5*r())],light*(.71+f*.45))
    const shoots=random(54561+719*j+4292*kind)
    for(let k=0;k<3;k++){
      const az=a+(k-1)*1.77
      const node=tip.clone().lerp(elbow,k===0?.7:.27)
      const end=grow(node,az,.41+r()*.42,.36+r()*.53)
      const joint=grow(node,az+.34,.29,.18)
      limb(wood,[node,joint,end],[.049,.024,.009],4,bark)
      const n=(low?6:11)+Math.floor(shoots()*5)
      for(let l=0;l<n;l++) {
        const f=l/(n-1), dir=az+l*2.4+shoots()*.51
        const base=f<.29?node.clone().lerp(joint,.36+.64*f/.29):joint.clone().lerp(end,(f-.29)/.71)
        const reach=.53+shoots()*.84
        const lift=f*1.53+shoots()*.68-.92
        spray(twigs,leaves,far,base,dir,reach,lift,c,shoots)
      }
    }
    if(kind===3 && j<4){
      // Hanging aerial roots of the older figs.
      for(let k=0;k<4;k++){
        const q=elbow.clone().lerp(tip,r()*.52)
        limb(wood,[q,grow(q,a,.08,-.66),grow(q,a,.136,-q.y*(.51+.54*r()))],[.031,.017,.006],4,bark)
      }
    }
  }
  return {stems:wood.finish(),twigs:twigs.finish(),leaves:leaves.finish(),far:far.finish()}
}

// Small sprays fan out from woody forks on the distant hills. Each is
// folded along its axis and angled independently. No camera-facing trees.
function ridgeTree(kind) {
  const r=random(971713+279*kind), stems=new Surface(), crown=new Surface()
  const top=v(r()-.5,5.84,r()-.5)
  const root=top.clone().multiplyScalar(.34)
  const bark=[.57,.62,.57]
  limb(stems,[v(0,-2.1,0),root,top],[.39,.176,.05],5,bark)
  const wide=kind%2?1.24:.98
  for(let j=0;j<10;j++){
    const f=j/9, a=j*2.4+r()*.65
    const d=(1.61+r()*.81)*(1-f*f)*wide
    const anchor=root.clone().lerp(top,f)
    const p=grow(anchor,a,d,-.12+r()*.81)
    if(j<9)limb(stems,[anchor,p],[.092,.043],3,bark)
    const n=5+Math.floor(3*r())
    const c=[.64+r()*.31,.82+r()*.22,.78+r()*.29]
    for(let k=0;k<n;k++){
      const g=(k+.5)/n, dir=a+k*2.4+r()*.76
      const bank=(r()-.5)*1.42
      const w=(.86+r()*.32)*wide
      const len=(1.64+1.2*r())
      const h=len*(g*1.19-.41)
      const reach=len*(1-.52*g*g)
      const u=r()>.58?7:690
      for(let row=0;row<=2;row++) {
        const t=row*.5
        const node=grow(p,dir,reach*t,h*t+.41*sin(PI*t))
        for(let col=-1;col<=1;col++) {
          const off=col*w*(row===1?1:.68)
          const q=grow(node,dir+PI*.5,off,bank*off-.42*Math.abs(off))
          crown.vertex(q,(u+332*(col+1))/2048,(1031+1009*t)/2048,c,
            (.43+.79*t)*(.68+.57*f+.23*g),sway(q.y),.085*t,.077*t,dir)
          if(row&&col>-1)crown.join(3)
        }
      }
    }
  }
  return {stems:stems.finish(),crown:crown.finish()}
}

export function ridgeLibrary() {
  return Array.from({length:4},(_,k)=>ridgeTree(k))
}

export function treeLibrary(low=false) {
  return Array.from({length:4},(_,k)=>specimen(k,low))
}

function outside(plane,p,margin,reach) {
  const n=plane.normal
  const distance=n.x*p[12]+n.y*p[13]+n.z*p[14]+plane.constant
  // Both daylight presets shine from the south-east along the line.
  const projectedShadow=Math.max(0,-.61*n.x+n.z)*reach
  return distance < -margin-projectedShadow
}

// Each draw uses one shared template in one streaming section. Update only
// the list of visible placements, never rebuild leaf geometry as the eye moves.
export class Nursery {
  constructor(mats,group) {
    this.mats=mats
    this.group=group
    this.rows=new Map()
  }
  place(geometry,mat,p,rotation,w,h,tint,cast,range,min=0,morph=0,shoot=0) {
    if(!this.rows.has(geometry)){
      this.rows.set(geometry,{mat,cast,range,min,list:[]})
      const band=geometry.attributes.plantBand
      // All placements of a template have the same ranges. Unlike per-draw
      // material state, the attribute is shared by sunlight and colour passes.
      if(band)band.setXYZW(0,morph,shoot,morph||shoot<0||!Number.isFinite(range)?0:range,0)
    }
    const matrix=new T.Matrix4().makeRotationY(rotation).scale(v(w,h,w)).setPosition(...p)
    const bounds=geometry.boundingSphere
    // A conservative radius centred on the planting point also includes
    // wind travel, and room for a change of cell before the next refresh.
    const radius=Math.max(w,h)*(bounds.radius+bounds.center.length())+2.1
    this.rows.get(geometry).list.push({matrix,tint,radius})
  }
  plant(p,height,r) {
    const size=height/7, breadth=size*(.76+r()*.46), a=r()*circle
    const tint=new T.Color().setRGB(.83+.4*r(),.84+.31*r(),.72+.42*r())
    const {stems,twigs,leaves,far}=this.mats.trees[Math.floor(r()*this.mats.trees.length)]
    const add=(g,m,cast,...band)=>this.place(g,m,p,a,breadth,size,tint,cast,...band)
    add(stems,this.mats.stems,true,224)
    add(twigs,this.mats.blade,false,42,0,0,-2)
    const coarse=leaves.userData.coarse
    if(coarse)add(leaves,this.mats.leaf,true,16,0,16)
    add(coarse||leaves,this.mats.leaf,true,42,coarse?16:0,0,-1)
    add(far,this.mats.shoots,true,224,19,0,1)
  }
  low(kind,p,a,width,height,light=1) {
    const blade=kind==='grass'||kind==='sedge'||kind==='reed'
    const range=kind==='reed'?81:blade?53:kind==='fern'?42:118
    const tone=new T.Color().setRGB(light*(.98+.12*sin(3*a)),light,light*(.9+.1*cos(a)))
    const plant=this.mats.ground[kind]
    const g=this.mats.low&&plant.userData.coarse?plant.userData.coarse:plant
    const mat=blade?this.mats.blade:this.mats.leaf
    const split=kind==='fern'?11:kind==='scrub'?16:13
    this.place(g,mat,p,a,width,height,tone,true,g.userData.coarse?split:range,0,g.userData.coarse?split:0)
    if(g.userData.coarse)this.place(g.userData.coarse,mat,p,a,width,height,tone,true,range,split)
  }
  finish() {
    const draws=[]
    for(const [geometry,{mat,cast,list,range,min}] of this.rows) {
      const mesh=new T.InstancedMesh(geometry,mat,list.length)
      mesh.castShadow=cast
      mesh.receiveShadow=true
      mesh.customDepthMaterial=mat.windDepth
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*list.length),3).setUsage(T.DynamicDrawUsage)
      // Bounds include all instances even when the active subset is empty.
      list.forEach(({matrix},i)=>mesh.setMatrixAt(i,matrix))
      mesh.computeBoundingSphere()
      this.group.add(mesh)
      draws.push({mesh,list,range,min,active:[]})
    }
    if(!draws.length)return
    let lastQuality=-1, lastFov=0
    const previous=v(), rotation=new T.Quaternion()
    this.group.userData.select=(eye,quality,frustum,quaternion,fov=0)=>{
      if(quality===lastQuality && previous.distanceToSquared(eye)<(quality===2?2.25:1) &&
          Math.abs(lastFov-fov)<.3 && (!quaternion||Math.abs(rotation.dot(quaternion))>.99991))return
      if(quaternion)rotation.copy(quaternion)
      lastFov=fov
      lastQuality=quality
      previous.copy(eye)
      const factor=[.58,.81,1][quality]
      for(const {mesh,list,range,min,active} of draws){
        const limit=range*factor
        let n=0, dirty=false
        for(const item of list){
          const p=item.matrix.elements
          const dist=(p[12]-eye.x)**2+(p[14]-eye.z)**2
          if(dist>=limit*limit||dist<(min*factor)**2)continue
          if(frustum){
            // Keep offscreen casters between the sun and the visible
            // terrain. Use horizontal bounds so reflected treetops stay
            // in the same draw list on the water pass.
            const margin=item.radius+.048*Math.sqrt(dist)
            const reach=mesh.castShadow?item.radius*5.3:0
            if(outside(frustum.planes[0],p,margin,reach)||
               outside(frustum.planes[1],p,margin,reach)||
               outside(frustum.planes[5],p,margin,reach))continue
          }
          if(active[n]!==item){
            mesh.setMatrixAt(n,item.matrix)
            mesh.setColorAt(n,item.tint)
            active[n]=item
            dirty=true
          }
          n++
        }
        mesh.visible=n>0
        mesh.count=n
        if(dirty)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      }
    }
  }
}
