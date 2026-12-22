// Shoulder cannons, incoming ordnance, lock-on paint and the jaw guard.
// When an attack is active its pose comes from the same fixed-step data
// used by the collision tests. Only the emissive flicker uses render time.
import * as T from 'three'
import {Bricklayer as B,paint,brass,bronze,ironClad,ink,steel,hot,red} from './cityMasonry.js'
import {LIGHT} from './cityMaterials.js'
import {charge,lead,muzzle} from './salvo.js'
import {escape} from './inferno.js'
const {clamp,smoothstep}=T.MathUtils
const v=(...args)=>new T.Vector3(...args),axis=v(0,1,0),tmp=v(),PI=Math.PI
const sphere=new T.SphereGeometry(1,16,10),rod=new T.CylinderGeometry(1,1,1,9,1,true)
const flat=(r,g,b,a=1)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b),depthWrite:a===1,
 transparent:a<1,opacity:a,side:T.DoubleSide,blending:a<1?T.AdditiveBlending:T.NormalBlending})
const gold=flat(9,3,.16),scarlet=flat(7,.055,.007),violet=flat(2.4,.05,6.2)
const white=flat(11,8,5),halo=flat(.69,.035,2.4,.46),amber=flat(1,.26,.024,.36)
const cyan=paint(0x59ffe6,LIGHT,.08,6.1)
function add(parent,geometry,material){
 const m=new T.Mesh(geometry,material);parent.add(m);return m
}
function link(m,a,c,r){
 tmp.subVectors(c,a)
 m.position.copy(a).addScaledVector(tmp,.5)
 m.scale.set(r,tmp.length(),r);m.quaternion.setFromUnitVectors(axis,tmp.normalize())
}
function ray(parent,base,mist){
 const core=add(parent,rod,base),glow=add(parent,rod,mist)
 return (a,c,r)=>{link(core,a,c,r);link(glow,a,c,3.1*r)}
}
function pod(mat){
 const b=new B()
 b.at(0,0,-1.95,0,()=>{
   b.drum(0,0,0,1.12,3.8,ironClad,20)
   for(const y of [-1.73,-1.23,.93,1.71])b.drum(0,y,0,1.23,.18,brass,20)
   b.drum(0,1.94,0,1.15,.25,ink,20)
   b.drum(0,2.12,0,.45,.15,bronze,16)
   for(let i=0;i<8;i++){
     const x=.785*Math.sin(i*PI/4),z=.785*Math.cos(i*PI/4)
     b.drum(x,2.03,z,.224,.54,steel,10)
     b.drum(x,2.31,z,.157,.03,hot,10)
   }
 },PI/2)
 return b.build(mat,'Twin culverin')
}
function jaw(mat){
 const b=new B()
 for(const j of [-1,1]){
  b.box(j*4.64,3.9,2.2,1.42,5.1,3.31,ironClad,1,2)
  b.tie(j*5.01,6.6,1,j*2.7,4.18,1,.55,brass)
  for(let k=0;k<3;k++)b.box(j*4.64,2.48+k*.72,.53,1.32,.18,.18,red)
 }
 b.box(0,2.53,.9,9.27,1.97,1.96,ink)
 b.box(0,2.52,-.14,8.85,1.69,.29,ironClad,4,1)
 b.box(0,1.5,-.09,10.17,.19,.44,brass)
 b.box(0,1.32,-.11,9.94,.12,.25,cyan)
 for(let i=-2;i<=2;i++){
   for(const j of [-1,1])for(const h of [2.07,2.62])
     b.tie(i*1.76+j*.62,h+.32,-.35,i*1.76,h,-.35,.124,cyan,.092)
   b.box(i*1.76,1.22,1.26,1.62,.08,.26,red)
 }
 const m=b.build(mat,'Hydraulic jaw • duck')
 return m
}
export function rocket(mat){
 const b=new B()
 b.drum(0,0,0,.33,1.83,steel,15)
 b.drum(0,.97,0,.34,.64,bronze,15,.03)
 for(const y of [-.7,-.46,.56])b.drum(0,y,0,.367,.134,red,16)
 b.drum(0,-.97,0,.281,.24,ink,14)
 for(let i=0;i<4;i++)b.at(0,0,0,i*PI*.5,()=>b.box(.34,-.62,0,.46,.52,.1,brass))
 const m=b.build(mat,'Torpedo')
 const flare=add(m,sphere,white)
 flare.position.y=-1.69;flare.scale.set(.22,.83,.22)
 const plume=add(m,sphere,gold)
 plume.position.y=-2.32;plume.scale.set(.17,1.53,.17)
 return m
}
function stripe(root,material,x,z,w,d){
 const m=add(root,new T.PlaneGeometry(w,d),material)
 m.rotation.x=-PI/2;m.position.set(x,.087,z)
 return m
}
function explosionDebris(root){
 const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x553a28,metalness:.54,roughness:.57}),46)
 const bit=new T.Object3D()
 root.add(m);m.frustumCulled=false
 return f=>{
   const a=f.age-f.impact
   m.visible=f.fired&&a<1.36
   if(!m.visible)return
   for(let i=0;i<m.count;i++){
     bit.position.set((i%2?1:-1)*(1.3+(i%7)*.39+a*(2+Math.sin(i*63)*4)),
       (i%5)*.11+(6.8+Math.sin(i*13)*6.5)*a-11*a*a,-f.s-f.width*.5+Math.sin(i*71)*a*6)
     bit.rotation.set(i+a*9,a*6,i*.95+a*5)
     bit.scale.set(.11+i%5*.16,.09,.34+(i%6)*.19);bit.updateMatrix()
     m.setMatrixAt(i,bit.matrix)
   }
   m.instanceMatrix.needsUpdate=true
 }
}
export function createArsenal(scene,material){
 const root=new T.Group(),guns=new T.Group(),bomb=new T.Group(),laser=new T.Group()
 root.name='Taotie • fire control';root.visible=false
 root.add(guns,bomb,laser);scene.add(root)
 const teeth=jaw(material);teeth.rotation.y=PI;root.add(teeth)
 const pair=[-1,1].map(side=>{
   const tube=pod(material),flash=add(root,sphere,gold)
   root.add(tube)
   const missile=rocket(material);bomb.add(missile)
   const trail=Array.from({length:11},(_,n)=>add(bomb,sphere,flat(1.3,.34,.08,(12-n)*.029)))
   const aim=ray(guns,gold,amber)
   return {side,tube,flash,missile,trail,aim}
 })
 const target=new T.Group();bomb.add(target)
 const paintRed=flat(2.7,.036,.005,.29)
 stripe(target,paintRed,0,0,10,6)
 const rings=[0,1].map(n=>{
   const m=add(target,new T.RingGeometry(.95,1,48),scarlet);m.rotation.x=-PI/2
   m.position.y=.12;return m
 })
 for(const j of [-1,1]){
  stripe(target,scarlet,0,j*2.88,10,.127)
  stripe(target,scarlet,j*3.96,0,.098,5.84)
  for(let i=0;i<3;i++)stripe(target,scarlet,j*(1.6+i*.61),0,.39,.118)
 }
 const debris=explosionDebris(bomb)
 const lane=new T.Group();guns.add(lane)
 stripe(lane,amber,0,0,2.84,34)
 for(const j of [-1,1]){
   stripe(lane,gold,j*1.42,0,.088,34)
   for(let n=0;n<11;n++){
     const mark=stripe(lane,gold,j*1.08,13-3*n,.73,.14)
     mark.rotation.z=j*.79
   }
 }
 const tracer=Array.from({length:9},()=>{
   const group=new T.Group();guns.add(group)
   const tip=add(group,sphere,white);tip.scale.setScalar(.096)
   return {group,tip,tail:ray(group,gold,amber)}
 })
 const orb=add(laser,sphere,violet),corona=add(laser,sphere,halo)
 const mouth=ray(laser,white,halo)
 const line=ray(laser,white,halo)
 const light=add(laser,rod,violet)
 const connectors=[-1,1].map(side=>({side,draw:ray(laser,violet,halo)}))
 const burn=stripe(laser,halo,0,0,10,.85)
 const warning=new T.Group();laser.add(warning)
 const arrows=new B()
 for(let x=-4;x<=4;x+=2)for(const j of [-1,1])for(const y of [1.91,2.39])
   arrows.tie(x+.43*j,y+.27,0,x,y,0,.084,cyan)
 warning.add(arrows.build(material,'Duck warning'))
 const nose=v(),a=v(),c=v(),tail=v(),mid=v()
 return {update(g,t,menu,reduced){
   const b=g.boss
   root.visible=g.level===3&&b?.active&&!menu&&!g.p.dead
   if(!root.visible)return
   const f=b.current
   bomb.visible=f?.kind==='missile'
   laser.visible=f?.kind==='laser'
   guns.visible=f?.kind==='gun'
   teeth.visible=b.phase==='block'||b.phase==='under'
   if(teeth.visible){
     const lift=b.phase==='under'?b.pass*4:5*(1-smoothstep(g.p.s,escape.jaw-32,escape.jaw-19))
     teeth.position.set(0,lift,-b.s)
   }
   for(const {side,tube,flash,missile,trail,aim} of pair){
     const loc=muzzle(b,side)
     tube.position.set(loc.x,loc.y,-loc.s);tube.rotation.z=t*(guns.visible?18:1.22)
     tube.rotation.x=guns.visible?.135:0
     flash.position.copy(tube.position);flash.position.z+=.7
     const q=gunFlash(f,side)
     flash.visible=q>0
     if(q>0)flash.scale.setScalar((reduced?.58:1)*q)
     if(guns.visible){
       a.set(f.x,.15,-g.p.s-4)
       aim(tube.position,a,f.fired?.013:.027)
     }
     if(bomb.visible){
       const h=f.rockets[side===1?1:0]
       missile.visible=!!h&&!f.fired
       trail.forEach(m=>m.visible=missile.visible)
       if(!missile.visible)continue
       missile.scale.setScalar(1.35)
       missile.position.set(h.x,h.y,-h.s)
       tmp.set(h.x-h.origin.x,.15-h.origin.y+5*PI*Math.cos(f.travel),h.origin.s-f.s-f.width*.5)
       missile.quaternion.setFromUnitVectors(axis,tmp.normalize())
       trail.forEach((m,k)=>{
         const u=Math.max(0,f.travel-.021*(k+1))
         m.position.set(T.MathUtils.lerp(h.origin.x,h.side*1.72,u),T.MathUtils.lerp(h.origin.y,.08,u)+5*Math.sin(PI*u),
           -T.MathUtils.lerp(h.origin.s,f.s+f.width*.5,u))
         m.scale.setScalar(.21+k*.044)
       })
     }
   }
   if(bomb.visible){
     target.visible=!f.fired;target.position.z=-f.s-f.width*.5
     target.scale.z=f.width/6
     rings[0].scale.setScalar(2.33);rings[1].scale.setScalar(2.19-f.travel*1.92)
     paintRed.opacity=.19+(reduced?0:.107*Math.sin(t*17))
     debris(f)
   }else if(guns.visible){
     lane.position.set(f.x,0,-g.p.s-11)
     for(let j=0;j<tracer.length;j++){
       const {group,tip,tail:draw}=tracer[j],q=f.bullets[j]
       group.visible=!!q&&!q.spent
       if(!group.visible)continue
       tip.position.set(q.x,q.y,-q.s)
       tail.set(q.from.x,q.from.y,-q.from.s).sub(tip.position)
       tail.setLength(Math.min(6.5,tail.length())).add(tip.position)
       draw(tip.position,tail,.049)
     }
   }else if(laser.visible){
     const u=clamp(f.age/charge,0,1)
     nose.set(b.x,b.y+5.25,-b.s+1)
     orb.position.copy(nose);corona.position.copy(nose)
     orb.scale.setScalar(.28+u*.96);corona.scale.setScalar(.82+u*1.56)
     const center=-f.front
     warning.position.z=burn.position.z=center
     warning.visible=!f.fired||f.front-g.p.s>6
     const width=f.fired?.096:.016+.018*u
     a.set(-5.8,1.365,center);c.set(5.8,1.365,center)
     line(a,c,width)
     link(light,a,c,width*1.7)
     mouth(nose,mid.set(.01,1.365,center),width*.91)
     for(const side of connectors)side.draw(nose,side.side===1?a:c,width*.55)
   }
 }}
}
function gunFlash(f,side){
 if(!f)return 0
 if(f.kind==='missile')return f.rockets.length&&f.travel<.14?1.33:0
 if(f.kind!=='gun')return 0
 if(f.age<lead)return f.age*.8
 const q=f.bullets.at(-1)
 return q?.side===side?Math.max(0,1-q.age*12)*1.24:0
}
