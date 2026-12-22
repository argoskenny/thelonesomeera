import * as T from 'three'
import {rocket} from './bossModelImpact.js'
import {sortie,ease} from './airspace.js'
const up=new T.Vector3(0,1,0)
const axis=new T.Vector3(),tmp=new T.Vector3(),trail=new T.Vector3(),hit=new T.Vector3()
const pi=Math.PI

// Twin articulated tubes under Dawn's forward gondola. The muzzle and the
// torpedoes share world coordinates, even while the ship rises on its winch.
export function escort(scene,ark,material,plume){
 const steel=new T.MeshStandardMaterial({color:0x302528,roughness:.44,metalness:.65})
 const brass=new T.MeshStandardMaterial({color:0xf1b064,roughness:.37,metalness:.64})
 const glow=new T.MeshBasicMaterial({color:new T.Color(7,2,.12)})
 const root=new T.Group()
 root.name='曙光號 ‧ 反擊';scene.add(root)
 const lanes=[-1,1].map(side=>{
   const mount=new T.Group()
   mount.position.set(-1.3+side*.89,-.94,-14)
   ark.group.add(mount)
   const pivot=new T.Mesh(new T.CylinderGeometry(.35,.34,1.86,14),brass)
   pivot.position.y=.81;mount.add(pivot)
   const gun=new T.Group()
   mount.add(gun)
   for(const [y,len,r,mat] of [[.3,3.19,.48,steel],[-.78,.31,.54,brass],[.92,.14,.51,brass],[1.82,.32,.56,brass],[2,.04,.36,glow]]){
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,len,24),mat)
    mesh.position.y=y;gun.add(mesh)
   }
   const torpedo=rocket(material)
   torpedo.scale.setScalar(.83);root.add(torpedo)
   const track=new T.QuadraticBezierCurve3()
   return {side,gun,torpedo,track,launched:false,launch:side<0?sortie.first:sortie.second,impact:side<0?sortie.hit:sortie.kill}
 })
 const ash=new T.InstancedMesh(new T.BoxGeometry(.23,.87,.22),steel,54)
 const scarlet=new T.InstancedMesh(new T.BoxGeometry(.08,.83,.08),glow,54)
 for(const obj of [ash,scarlet]){obj.frustumCulled=false;root.add(obj)}
 const shard=new T.Object3D()
 return (g,patrol,t,menu)=>{
   root.visible=g.level!==3&&g.p.win&&!menu
   for(const lane of lanes)if(!root.visible)lane.launched=false
   if(!root.visible)return
   const time=g.winT
   const target=patrol.group.position
   for(const lane of lanes){
     const {gun,torpedo,track,side,launch,impact}=lane
     const age=time-launch,u=Math.min(1,age/(impact-launch))
     if(!lane.launched){
       gun.getWorldPosition(track.v0)
       track.v2.copy(target);track.v2.y+=2.49;track.v2.x-=side*1.54
       track.v1.lerpVectors(track.v0,track.v2,.54)
       track.v1.y-=3.24+side*1.76;track.v1.x+=side*3.52
       axis.subVectors(track.v1,track.v0).normalize()
       track.v0.addScaledVector(axis,2)
       gun.quaternion.setFromUnitVectors(up,tmp.copy(axis).applyAxisAngle(up,-ark.group.rotation.y))
       if(age>=0)lane.launched=true
     }
     torpedo.visible=u>=0&&u<1
     if(u<0)continue
     if(torpedo.visible){
       track.getPoint(u,torpedo.position)
       track.getTangent(u,axis);torpedo.quaternion.setFromUnitVectors(up,axis)
     }
     for(let k=0;k<=44;k++){
       const f=k/44,dt=age-f*(impact-launch)
       if(dt<0||dt>1.1)continue
       track.getPoint(f,trail)
       const a=1-dt/1.1,hot=Math.max(0,1-dt*7)
       plume.push(trail.x+dt*.36*Math.sin(k*31),trail.y+dt*(.45+.22*Math.sin(k*82)),trail.z,
        .59+dt*1.37,.56+hot*5,.54+hot*1.8,.53+hot*.23,.78*a)
     }
   }
   const d=time-sortie.hit
   ash.visible=scarlet.visible=d>=0
   if(d<0)return
   const breakAge=time-sortie.breakup
   if(breakAge<0)for(let k=0;k<21;k++){
     const a=k/20,burn=1-a
     plume.push(target.x+.58*Math.sin(k*1.72+t),target.y+2+9*a*a+.4*Math.cos(7*t+k),target.z+.9*Math.sin(k*6),
       2.14+3.3*a,.09+5*burn**6,.079+.75*burn**7,.066,.85*burn)
   }
   hit.set(-4.65,11.6,-g.p.s-26)
   for(let j=0;j<54;j++){
     const late=j>25,age=late?breakAge:d
     if(age<0) {shard.scale.setScalar(0)}
     else{
       const speed=2+6.47*Math.abs(Math.sin(j*11))
       shard.position.copy(hit)
       if(late)shard.position.add(tmp.set(-2.3,-17.3,-4.2))
       shard.position.x+=Math.sin(48*j)*speed*age
       shard.position.y+=age*(4+7*Math.cos(j*8)-6.9*age)
       shard.position.z+=Math.sin(79*j)*age*5
       shard.rotation.set(j+age*speed,j*.3,j*5+age*4)
       shard.scale.setScalar((.43+.98*Math.abs(Math.sin(17*j)))*(1-ease(age,1.18,2.32)))
     }
     shard.updateMatrix();ash.setMatrixAt(j,shard.matrix)
     shard.translateX(.13);shard.updateMatrix();scarlet.setMatrixAt(j,shard.matrix)
   }
   ash.instanceMatrix.needsUpdate=scarlet.instanceMatrix.needsUpdate=true
 }
}
