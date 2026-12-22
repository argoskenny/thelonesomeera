// Secondary silhouettes, station signal houses, wet mansard flanks and pennons.
import * as T from 'three'
import {Bricklayer as B,paint,ink,girder,steel,copper,bronze,brass,gold,stone,ash,roof,masonry,ironClad,mahogany,tank,patina,clock,lantern,hot,red,cloth,belfry,residences} from './cityMasonry.js'
import {randomStream} from './cityMaterials.js'
const rnd=randomStream(9711),pi=Math.PI
function flue(b,x,y,z,r,h){
 b.drum(x,y+h/2,z,r,h,mahogany,14,r*.82,true,1,h/2)
 for(const k of [.19,.77,.97])b.drum(x,y+k*h,z,r*(1.11-k*.135),.14,bronze,14)
 b.drum(x,y+h+.11,z,r*.97,.15,brass,14)
 b.drum(x,y+h+.2,z,r*.82,.035,ink,14)
}
export function rooftop(b,d){
 const L=d.b-d.a,w=d.w/2
 for(const side of [-1,1]){
   const wide=d.a===9?3:1.5+rnd()*2.9
   const x=side*(w+wide*.5-.11)
   b.taper(x,-1.12,0,wide+1,1.96,L,wide*.57,L-1,roof,1.5,1.3,L*.42)
   b.box(x,-2.21,0,wide+1.15,.32,L+.18,stone,1,.4,L*.33)
   b.box(x,-12.3,0,wide,20,L-.5,residences[side===1?0:1],1,5,L/3.2)
   b.box(x,-.17,0,wide*.66,.15,L-1,copper,1,1,L/2)
   for(let i=0;i<3;i++)b.box(x+side*wide*.34, -.04-i*.076,0,.12,.089,L-1,bronze)
   for(let z=-L*.5+1;z<L*.5;z+=1.18){
     b.tie(x+side*wide*.28,-.14,z,x+side*(wide*.5+.36),-2.06,z,.075,bronze)
   }
   const n=2+Math.floor(rnd()*3)
   for(let k=0;k<n;k++){
     const z=L*((k+.46)/n-.5)
     if(rnd()>.4){
      const h=rnd()*.6+.88
      b.box(x,h*.5-.52,z,1.14,h+1.04,1.7,masonry,.51,.72,.66)
      b.box(x,h+.06,z,1.33,.24,1.92,ash)
      b.box(x,h-.18,z,1.22,.076,1.8,bronze)
      for(let i of [-1,1])flue(b,x,h,z+i*.385,.27,.67+rnd()*.8)
     }else{
      b.box(x,.21,z,1.45,.74,2.56,patina)
      b.taper(x,.893,z,1.87,.74,2.83,.6,2.27,roof,1,.5,1)
      b.box(x,.58,z,1.91,.085,2.88,copper)
      b.box(x-side*.74,.2,z,.045,.52,2.27,lantern)
      for(let j=-3;j<4;j++)b.box(x-side*.79,.21,z+j*.343,.108,.64,.07,ink)
     }
   }
 }
}
function signalBridge(b,o){
 const w=10,top=8.45,z=o.s===1035||o.s===1162?4.5:1.9
 b.box(0,top,0,35,3.65,z*2,ironClad,9,1,z*.5)
 for(let y of [top-1.9,top+1.83,top+2.09])b.box(0,y,0,35,.23,z*2+.61,y>top?copper:bronze,9,1)
 for(const side of [-1,1]){
  const x=side*w
  b.box(x,-4,0,3.5,23,z*2,masonry,1,5,z*.5)
  for(let j of [-1,1]){
   b.drum(x+1.41*j,-4,z,.28,23,copper)
   for(let y=-6;y<=7;y+=2)b.drum(x+1.41*j,y,z,.36,.14,brass)
  }
  b.plate(x,2.4,z+.075,2,6,cloth)
  b.box(x,5.57,z+.02,2.6,.16,.24,brass)
  b.tie(side*8.6,3.8,z-1,side*6,6.6,z-1,.7,bronze)
  b.box(5.35*side,2.7,z+.1,.84,2.54,.47,ink)
  for(let k=0;k<3;k++)b.at(5.35*side,1.95+.74*k,z+.42,0,()=>{
    b.drum(0,0,0,.35,.21,brass,12)
    b.drum(0,.13,0,.274,.084,k===1?ink:k?red:lantern,14)
  },pi*.5)
  b.tie(side*5.35,4,z,side*5.35,6.6,z,.16,bronze)
 }
 for(let i=-7;i<8;i++){
  b.box(i*2.2,top,z+.15,2.13,2.89,.28,girder)
  b.plate(i*2.2,top,z+.32,1.85,2.57,residences[i%3===0?0:1])
  b.box(i*2.2,top-1.46,z+.33,2.1,.14,.26,brass)
 }
 for(let k of [-1,1])b.box(0,top+k*2,z+.35,35,.1,.1,brass)
 b.box(0,6.14,0,17,.95,1,ink)
 b.box(0,5.78,0,17,.16,1.46,brass)
 for(let i=-7;i<=7;i++)b.box(i,6.11,.55,.35,.18,.06,lantern)
}
function depot(b,x,s){
 b.at(x,-.2,-s,0,()=>{
  b.box(0,-14,0,6,26,20,residences[2],2,7,5)
  b.box(0,-.55,0,7,.9,21,ironClad,2,1,5)
  for(const j of [-1,1]){
   b.box(j*3.3,1.9,0,.19,4,20,girder)
   b.box(j*3.3,2,0,.21,3.55,20,residences[1],1,1,6)
   for(let z=-10;z<=10;z+=2)b.box(j*3.3,1.75,z,.33,4.91,.17,steel)
  }
  b.plate(0,2,10.03,6.62,4,residences[0],2,1)
  b.box(0,4.07,0,7.35,.26,20.65,bronze)
  b.taper(0,5.18,0,7.31,2.16,20.54,1,19.53,roof,2,1,5)
  b.box(0,6.32,0,1.33,.22,20.18,brass)
  for(let side of [-1,1]){
   b.drum(side*2.82,2,10.23,.19,4.2,copper)
   b.box(side*2,2.1,10.2,.28,.57,.28,lantern)
  }
 })
}
export function createDressing(root,material,c){
 const b=new B(),units=[],poles=[]
 function bake(s,name){
   const m=b.build(material,name)
   root.add(m);units.push({m,s})
 }
 for(const o of c.blocks)if(o.train){
  b.at(o.x,0,-o.s,0,()=>signalBridge(b,o))
  bake(o.s,'Signal bridge')
 }
 for(const [s,x] of [[186,10],[333,-10],[489,11],[704,-12],[912,12],[1135,14],[1172,-16],[1379,-11],[1603,12],[1731,-14]]){
  if(c.level===2&&(s<460||Math.abs(c.path(s).x-x)<12))continue
  depot(b,x,s);bake(s,'Depot')
 }
 // Signal cloth is a single instanced mesh. Local displacement vanishes at the tie.
 for(const d of c.decks){
   if(!['steel','roof','tower'].includes(d.type))continue
   for(const side of [-1,1]){
    const x=d.x+side*(d.w*.5-.11),s=d.a+.52
    if(d.a<0||d.b-d.a<13||d.a===906||d.b===1833)continue
    const h=d.type==='roof'?2.07:2.49
    b.drum(x,d.y+h/2,-s,.039,h,bronze,7)
    b.drum(x,d.y+h,-s,.075,.17,brass,8)
    b.drum(x,d.y+h+.142,-s,.055,.14,lantern,7,.001)
    poles.push({x,s,y:d.y+h-.12,side})
   }
   if(b.n)bake(d.a,'Wind signals')
 }
 const time={value:0}
 const fabric=new T.MeshStandardMaterial({color:0xed2b1c,side:T.DoubleSide,emissive:0x560700,roughness:.93})
 fabric.onBeforeCompile=shader=>{
  shader.uniforms.phase=time
  shader.vertexShader='uniform float phase;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=vec3(position);
   float seed=phase*6.7+instanceMatrix[3].z*.6;
   float d=uv.x;
   transformed.y-=abs(uv.y-.5)*.06;
   transformed.y+=d*(.17*sin(d*5.-seed)+.034*sin(d*16.-seed*1.83));
   transformed.z+=d*(.19*cos(d*6.-seed)+.061*sin(17.*d-seed));
   transformed.x-=.33*max(0.,(d-.66)*3.)*(1.-abs(uv.y-.5)*2.);
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 flagUV;')
   .replace('#include <map_fragment>',`
    float hem=step(.44,abs(flagUV.y-.5))*step(abs(flagUV.y-.5),.472);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.51,.11),hem);
    diffuseColor.rgb*=1.-.15*sin(flagUV.y*28.+flagUV.x*9.);
   `)
  shader.vertexShader='varying vec2 flagUV;\n'+shader.vertexShader.replace('vec3 transformed=vec3(position);','flagUV=uv;vec3 transformed=vec3(position);')
 }
 const pennons=new T.InstancedMesh(new T.PlaneGeometry(1.88,.49,20,4).translate(.94,-.245,0),fabric,poles.length)
 const tmp=new T.Object3D()
 for(const [i,p] of poles.entries()){
   tmp.position.set(p.x,p.y,-p.s);tmp.rotation.y=pi*.5-p.side*.91
   tmp.rotation.z=-.07;tmp.updateMatrix();pennons.setMatrixAt(i,tmp.matrix)
 }
 root.add(pennons);pennons.frustumCulled=false
 return (s,t,quality)=>{
   time.value=t
   for(const q of units){
    const dist=Math.abs(q.s-s)
    q.m.visible=dist<137+quality*7;q.m.castShadow=q.m.receiveShadow=true
   }
 }
}
