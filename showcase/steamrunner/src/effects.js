import {createSearchlight} from './searchlight.js'
import {patrolPose,sortie,ease} from './airspace.js'
import {escort} from './escort.js'
import * as T from 'three'
import {pressure,clamp} from './course.js'
import {randomStream} from './cityMaterials.js'
import {createShip} from './fleet.js'
const rnd=randomStream(67781),pi=Math.PI
const _vec=new T.Vector3(),_y=new T.Vector3(0,1,0)
export function stretch(mesh,a,b){
  _vec.subVectors(b,a);mesh.scale.y=_vec.length()
  mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(_y,_vec.normalize())
}
// Axially aligned billows. A field of cubic noise erodes the edges of each puff.
function mist(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 const pixels=ctx.createImageData(256,256)
 const field=Float32Array.from({length:65536},rnd)
 const value=(u,v)=>field[(u&255)+((v&255)<<8)]
 function noise(x,y){
   const ix=Math.floor(x),iy=Math.floor(y)
   let u=x-ix,v=y-iy
   u=u*u*(3-2*u);v=v*v*(3-2*v)
   return (value(ix,iy)*(1-u)+value(ix+1,iy)*u)*(1-v)+(value(ix,iy+1)*(1-u)+value(ix+1,iy+1)*u)*v
 }
 for(let i=0;i<65536;i++){
   const x=(i%256)/128-1,y=(i>>8)/128-1
   let n=0
   for(let j=0;j<6;j++)n+=noise(x*(3<<j),y*(3<<j))/(1<<j)
   const a=clamp((1-x*x-y*y)*(.1+n*.92)-.07,0,1)
   for(let j=0;j<3;j++)pixels.data[i*4+j]=Math.min(255,164+75*n+21*y)
   pixels.data[i*4+3]=255*a*a
 }
 ctx.putImageData(pixels,0,0)
 return new T.CanvasTexture(canvas)
}
function plumePool(scene,count){
 const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1)
 geo.setIndex(quad.index)
 for(const key of ['position','uv'])geo.setAttribute(key,quad.getAttribute(key))
 const xyz=new T.InstancedBufferAttribute(new Float32Array(count*4),4),rgba=xyz.clone()
 geo.setAttribute('centre',xyz);geo.setAttribute('tint',rgba)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{puff:{value:mist()}},
  vertexShader:`attribute vec4 centre,tint;varying vec2 st;varying vec4 col;
   void main(){
    vec4 q=modelViewMatrix*vec4(centre.xyz,1.);
    float r=centre.y*.12+centre.x*.28;
    q.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*centre.w;
    st=uv;col=tint;col.a*=smoothstep(0.,1.7,-q.z)*(1.-smoothstep(56.,160.,-q.z));
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`uniform sampler2D puff;varying vec2 st;varying vec4 col;
   void main(){gl_FragColor=texture2D(puff,st)*col;}`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=9;scene.add(mesh)
 let k=0
 return {push(x,y,z,r,red,green,blue,alpha){
   if(k<count){xyz.setXYZW(k,x,y,z,r);rgba.setXYZW(k,red,green,blue,alpha);k++}
 },flush(){
  geo.instanceCount=k;xyz.needsUpdate=rgba.needsUpdate=true;k=0
 }}
}
function fleet(scene,material,plume){
 const liners=Array.from({length:6},()=>createShip()),ark=createShip(),patrol=createShip(true)
 const defend=escort(scene,ark,material,plume)
 ark.group.name='曙光號';ark.group.scale.setScalar(.86)
 patrol.group.name='帝國巡邏艇'
 for(const vessel of [ark,patrol]){
   vessel.group.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
 }
 for(const line of liners){
   line.group.name='遠航客艇';line.group.scale.setScalar(.68)
 }
 scene.add(...liners.map(a=>a.group),ark.group,patrol.group)
 const lamp=createSearchlight(scene,patrol)
 const rope=new T.Group()
 const twine=new T.Mesh(new T.CylinderGeometry(.079,.079,13,12),new T.MeshStandardMaterial({color:0xd19749,metalness:.28}))
 const rung=new T.Mesh(new T.TorusGeometry(.61,.082,8,32),new T.MeshStandardMaterial({color:0xc49a4b,emissive:0xff9400,emissiveIntensity:1.12}))
 rope.add(twine,rung);twine.position.y=7;rung.position.y=.2;scene.add(rope)
 for(let i=0;i<5;i++){
  const r=new T.Mesh(new T.CylinderGeometry(.145,.145,.26,8),new T.MeshStandardMaterial({color:0xed3514}))
  r.position.y=1+.35*i;rope.add(r)
 }
 function update(g,t,menu){
  if(g.level===3){
   defend(g,patrol,t,menu)
   for(const ship of liners)ship.group.visible=false
   ark.group.visible=patrol.group.visible=rope.visible=false
   lamp.update(g,t,menu)
   return
  }
  const p=g.p,s=menu?0:p.s
  for(let i=0;i<liners.length;i++){
    const line=liners[i],dist=102+i*297
    line.group.visible=Math.abs(dist-s)<241
    if(line.group.visible){
     const bearing=t*.081+i*1.65
     line.group.position.set(Math.sin(bearing)*1.25,(i===3?47:36)+Math.cos(i*2.9)*2+Math.sin(t*.32)*1.73,-dist)
     line.group.rotation.set(.034,(i%2?-1:1)*(.89+Math.sin(t*.05)*.07),-.042)
     line.update(t)
    }
  }
  ark.group.visible=s>1560
  if(ark.group.visible){
   const depart=Math.max(0,g.winT-.25)*1.54+(p.dead&&g.why==='ship'?g.deathT*10:0)
   ark.group.position.set(0,17.55+Math.sin(t)*.46+depart,-1841-depart*.33)
   ark.group.rotation.y=-.83;ark.update(t)
   rope.position.set(.35*Math.sin(t*2),5+depart,-1841-depart*.33)
  }
  rope.visible=ark.group.visible&&!p.win
  const q=patrolPose(g.level,s,t,g.winT)
  patrol.group.position.set(q.x,q.y,-q.s)
  patrol.group.rotation.set(q.pitch,q.yaw,q.roll)
  patrol.update(t)
  defend(g,patrol,t,menu)
  // Let the second fireball envelop the hull before the plates separate.
  patrol.group.visible=g.winT<sortie.breakup+.2
  patrol.group.scale.setScalar(1-ease(g.winT,sortie.breakup+.046,sortie.breakup+.2))
  lamp.update(g,t,menu)
 }
 return {update,patrol,spot:lamp.spot}
}
export function createEffects(scene,city,routes){
 const plume=plumePool(scene,990)
 const ships=fleet(scene,city.material,plume)
 const pipes=routes.map((route,n)=>n===3?[]:route&&[...city.chimneys,...route.flashes.map(a=>({...a,steam:true}))])
 const fire=new T.PointLight(0xff811e,0,24);scene.add(fire)
 const glow=new T.MeshBasicMaterial({color:new T.Color(6,.42,.018),transparent:true,depthWrite:false})
 const ring=new T.Mesh(new T.RingGeometry(2.13,2.27,48),glow)
 ring.rotation.x=-pi*.5
 const tracer=new T.Mesh(new T.CylinderGeometry(.029,.055,1,6),glow)
 scene.add(ring,tracer)
 const scraps=new T.InstancedMesh(new T.PlaneGeometry(.21,.28),new T.MeshLambertMaterial({color:0xf1c999,side:T.DoubleSide}),95)
 const dust=new T.InstancedMesh(new T.BoxGeometry(.033,.04,.115),new T.MeshBasicMaterial({color:new T.Color(4,.62,.038)}),560)
 // Keep ambient motes in the same instance pool, reserving their slots
 // even if a long frame schedules several explosions at once.
 const motes=112,maxSparks=dust.instanceMatrix.count-motes
 const soot=new T.InstancedMesh(new T.IcosahedronGeometry(.026,0),new T.MeshBasicMaterial({color:0x191515}),158)
 for(const m of [scraps,dust,soot]){m.frustumCulled=false;scene.add(m)}
 const dummy=new T.Object3D(),blasts=[],point=new T.Vector3()
 function blast(x,y,s,t,size=1){
  blasts.push({x,y,s,t,size})
  if(blasts.length>10)blasts.shift()
 }
 function update(g,t,menu,quality){
  ships.update(g,t,menu)
  const p=g.p,s=menu?0:p.s,cam=menu?-4:p.x
  for(const f of pipes[g.level]){
   if(Math.abs(f.s-s)>127)continue
   const step=quality===0?5:9
   for(let i=0;i<step;i++){
    const u=(t*.126+i/step+f.s*.164)%1
    const x=f.x+u*u*16+Math.sin(u*12+f.x)*u
    const y=f.y+u*(f.steam?10:18)
    const z=-f.s+u*2
    if(f.steam)plume.push(x,y,z,.86+u*6,.69,.7,.67,.66*(1-u))
    else plume.push(x,y,z,3+u*13,.11,.102,.106,.81*(1-u))
   }
  }
  for(const v of routes[g.level].vents){
   if(Math.abs(v.s-s)>80)continue
   const hot=pressure(v,g.t),active=hot>3.08
   for(let j=0;j<16;j++){
    const u=(t*1.75+j*.177)%1
    plume.push(v.x+(j/16-.5)*v.w+.45*u,v.y+u*(active?4:hot>2.2?.91:.28),-v.s,.8+u*1.56,1,1.18,1.31,(active?.92:hot>2.2?.38:.16)*(1-u))
   }
  }
  const shot=g.shots[0]
  ring.visible=!!shot&&!shot.spent;tracer.visible=!!shot&&shot.spent&&g.t-shot.at<.124
  if(shot){
   point.set(shot.x,shot.y+.08,-shot.s)
   ring.position.copy(point);ring.scale.setScalar(1+.18*Math.sin(t*16))
   glow.opacity=shot.spent?1:.67+.31*Math.sin(t*21)
   if(shot.spent)stretch(tracer,ships.patrol.group.position,point)
  }
  for(let j=0;g.level!==3&&j<26;j++){
    const a=(t*j*.011+j*.122)%1
    const side=j%2?-1:1
    plume.push(side*(7+6*Math.cos(j*.5)),-5+5*a,-s-75+j*4,-8-10*a,.48,.49,.5,.19*Math.sin(pi*a))
  }
  let n=0
  fire.intensity=0
  for(const b of blasts){
    const age=t-b.t
    if(age<0||age>2.4)continue
    const u=age/2.4
    if(age<.45){fire.position.set(b.x,b.y+1,-b.s);fire.intensity=b.size*260*(1-age/.45)}
    for(let i=0;i<20;i++){
     const off=b.size*(.5+u*4)
     plume.push(b.x+off*Math.sin(i*37),b.y+off*Math.cos(5*i)+age*3,-b.s+off*Math.sin(i),
       off*2.2, .19+6*Math.max(0,1-u*3),.115+1.54*Math.max(0,1-u*4),.086,.89*(1-u))
    }
    if(age<1.1)for(let i=0;i<70&&n<maxSparks;i++){
      const x=Math.cos(i*43)*age*b.size*11,y=age*(3+10*Math.cos(i*3.4)-age*9),z=Math.sin(i*36)*age*12
      dummy.position.set(b.x+x,b.y+y,-b.s+z)
      dummy.rotation.set(i+t,i+x,0);dummy.scale.set(1,1,(1-age*.8)*4);dummy.updateMatrix();dust.setMatrixAt(n++,dummy.matrix)
    }
  }
  if(p.dash>0)for(let j=0;j<12;j++){
    plume.push(p.x+Math.cos(j*1.87),p.y+1+.4*Math.sin(j*2),-p.s-.3-rnd(),.75,.76,.92,.95,p.dash*.38)
  }
  plume.flush()
  for(const obj of [scraps,soot,dust]){
    const max=obj===scraps?(g.level===3?0:40):obj===soot?139:motes
    for(let j=0;j<max;j++){
     const i=j+(obj===scraps?741:obj===soot?99:0)
     const r=((i*137.531+Math.sin(i)*10-t*(1+Math.sin(i))+s+14)%97+97)%97-14
     const k=obj===scraps?1:obj===soot?.68:.49
     dummy.position.set(Math.cos(i*87)*15+Math.sin(i*7+t*.8)*2,((i*.379+t*(obj===dust?.18:-.06))%1+1)%1*19-4,-s+r-72)
     dummy.rotation.set(i+t*1.64,i*.7+t*1.8,i+t*.82);dummy.scale.setScalar(k)
     dummy.updateMatrix();obj.setMatrixAt(obj===dust?n++:j,dummy.matrix)
    }
    obj.count=obj===dust?n:max;obj.instanceMatrix.needsUpdate=true
  }
 }
 return {blast,update,spot:ships.spot,clear:()=>{blasts.length=0}}
}
