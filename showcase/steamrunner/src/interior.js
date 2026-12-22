import * as T from 'three'
import { Bricklayer } from './cityMasonry.js'
import * as model from './interiorModels.js'
import { createInteriorFX } from './interiorFX.js'

// Use the shared plate and boiler maps but inject local bounce into the
// recesses. Lamp placement follows the bays, so reflections don't slide
// along the architecture as the runner advances.
function finish(stock,warningBeat){
 const surface=stock.clone()
 surface.name='Heat-blackened riveted steel'
 surface.onBeforeCompile=program=>{
   stock.onBeforeCompile(program)
   program.uniforms.warningBeat=warningBeat
   program.fragmentShader="uniform vec2 warningBeat;\n"+program.fragmentShader
   program.fragmentShader=program.fragmentShader.replace(
    'outgoingLight=industrial+totalEmissiveRadiance;',`
     float s=-vDistrict.z;
     float base=1.-smoothstep(-18.,9.,vDistrict.y);
     float vent=pow(max(0.,cos(s*.27318)),6.);
     vec3 bounce=mix(vec3(.88,.169,.023),vec3(.037,.41,.19),smoothstep(430.,488.,s));
     bounce=mix(bounce,vec3(.038,.151,.72),smoothstep(895.,944.,s));
     bounce=mix(bounce,vec3(.52,.02,.014),smoothstep(1313.,1376.,s));
     vec3 wallNormal=normalize(normal*mat3(viewMatrix));
     industrial+=bounce*diffuseColor.rgb*(.061+base*.64+.66*vent)*(.66-.54*wallNormal.y);
     industrial+=bounce*.105*base*max(0.,-wallNormal.y);
     // Sequential beacons mark the sides of the lockdown tunnel.
     if(s>1320.&&vTile.z>8.5&&vColor.r>.81&&vColor.g<.14){
       float wave=pow(.5+.5*cos(s*.072-warningBeat.x*3.2),4.);
       totalEmissiveRadiance*=1.+warningBeat.y*(wave*1.32-.33);
     }
     outgoingLight=industrial+totalEmissiveRadiance;
    `)
 }
 return surface
}
const H=Math.PI*.5,sides=[-1,1]
export function createInterior(scene,material){
 const warningBeat={value:new T.Vector2()}
 const root=new T.Group(),all=[],g=new Bricklayer(),steel=finish(material,warningBeat)
 root.name='Cinderworks • pressure boundary'
 root.visible=false
 scene.add(root)
 const fx=createInteriorFX(root,scene.fog.color)
 const cache=new Map()
 function make(id,...args){
   const key=[id,...args].join('/')
   if(!cache.has(key)){
     model[id](g,...args)
     cache.set(key,g.build(steel,key))
   }
   return cache.get(key)
 }
 function place(src,s,x=0,y=0,yaw=0,casts=false,animate=null,range=132){
   const m=src.clone()
   m.position.set(x,y,-s);m.rotation.y=yaw
   root.add(m);all.push({m,s,animate,range,casts})
   return m
 }
 root.add(make('shell'))
 // A camera-centred, unlit wall of fog fills the far clip at both ends
 // of the aisle, including in the rear-view camera. Its colour follows
 // the same live fog object as the district, even during a hall change.
 const haze=new T.Mesh(new T.SphereGeometry(320,12,8),
   new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false}))
 haze.material.color=scene.fog.color
 haze.frustumCulled=false
 haze.renderOrder=100
 root.add(haze)
 // A continuous steel lining closes the route in all directions. The
 // four process floors share the same 23 m structural module.
 for(let i=-3;i<=78;i++){
   const s=(i+.5)*23,a=Math.max(0,Math.min(3,Math.floor(i/20)))
   place(make('ceiling',a),s)
   for(const j of sides){
     place(make('wall',a,(i+j)%4===0),s,j*35,0,-j*H)
   }
   if(a<3&&s<1320){
     // Posts sit between ram bays, outside the swept volume.
     const span=a===1?489+(i-20)*24:i*23
     if(!(i%2)&&span!==729&&span<895)place(make('truss',a),span,0,0,0,true)
   }else{
     place(make('tunnel',i%2===0),s)
     for(const j of sides){
       fx.light.add(j*23.7,4.1,s-3.19,17,2.31,.056,.023)
       fx.light.add(j*16.7,31.84,s-1.91,14,.27,.47,.57)
     }
   }
   if(i%2===0){
     const color=[[.082,.88,.63],[.89,.41,.12],[.18,.56,.91],[.64,.017,.012]][a]
     const x=(i%4===0?9:-9),height=[25,34,38,30][a]
     const beam=place(fx.shafts[a],s-11.5,x*.1,height-18,0,false,null,89)
     beam.rotation.z=-Math.sign(x)*.47
     beam.renderOrder=5
     fx.light.add(x,height-1,s-12.3,14,...color)
   }
 }
 for(const [s,a] of [[-25,0],[66,0],[173,0],[298,0],[445,1],[561,1],[728,1],[898,2],[1312,3],[1586,3],[1805,3]]){
   place(make('portal',a),s,0,0,0,true)
 }
 const duct=(s,j,y,a)=>{
   const angle=-j*1.27
   const x=j*(a===3?26.82:30.11)
   place(make('duct',a),s,x,y,angle)
   const z=2.77
   place(make('fan'),s-z*Math.cos(angle),x+z*Math.sin(angle),y,angle,false,
      (m,t)=>{m.rotation.z=t*j*(a===3?1.92:1.06)})
 }
 // Molten transfer. Each steel stream meets the horizontal lip of its
 // pouring spout. A second overhead crane travels between slag hoppers.
 for(const [s,j,y] of [[26,-1,1.1],[40,1,4],[96,1,0],[116,-1,3.3],[153,1,4.8],[208,-1,1.2],
    [252,1,6.8],[280,-1,0],[317,1,1.7],[358,-1,4],[397,1,1.3],[413,-1,.73]]){
   const angle=-j*1.24,x=j*26.4
   const dx=x+11.33*Math.sin(angle),stream=s-11.33*Math.cos(angle)
   place(make('furnace'),s,x,y,angle,true)
   const height=y+28.8
   const m=place(fx.ore,stream,dx,y+3.86-height*.5)
   m.scale.y=height/30
   for(let k=0;k<4;k++)fx.light.add(dx-j*1.6,3.8+y-k*6,stream-1.8,18,1.89,.31,.012)
   fx.light.add(x-j*5.7,y+16.71,s-1.9,15,1.01,.35,.03)
 }
 for(const [i,s] of [18,56,84,157,198,244,305,341,387,431].entries()){
   const j=i%2?-1:1,alt=i%3===0
   const y=alt?7:1
   place(make('crucible'),s,j*19.4,y,-j*.38,true,(m,t)=>{
     m.position.y=y+4.8*Math.sin(s+t*.42)
     m.rotation.z=.042*Math.sin(t*.88+s)
   })
 }
 for(const s of [87,224,386]){
   place(make('crucible'),s,0,18,0,true,(m,t)=>{
     m.position.x=10.31*Math.sin(t*.34+s)
     m.rotation.z=.038*Math.cos(t*.51+s)
   })
 }
 // Alternating press cycle. The head holds near the top, accelerates
 // into the anvil, then retracts under steam pressure.
 for(let i=0;i<18;i++){
   const s=477+i*24
   for(const j of sides){
     const tank=(i+(j<0?2:0))%4===1
     const x=20.63*j
     const yaw=-1.27*j
     if(tank){
       place(make('condenser'),s,x,0,yaw)
       fx.light.add(x-j*4.93,5.52,s-1.8,17,.036,.84,.31)
     }else{
       place(make('hydraulic'),s,x,0,yaw,true)
       const phase=i*.118+(j<0?.5:0)
       place(make('head'),s,x,0,yaw,true,(m,t)=>{
         const u=(t*.34+phase)%1
         const height=u<.57?T.MathUtils.smoothstep(u,0,.52):Math.max(0,1-Math.pow((u-.57)/.34,2))
         m.position.y=-5.36+14.42*height
       })
       fx.light.add(x-j*5.1,-5.8,s,15,.07,.72,.22)
     }
   }
 }
 // A sequence of suspended reaction vessels. Oppositely precessing
 // armatures are independent of the central high-temperature plasma.
 for(const s of [983,1103,1238]){
   place(make('coreFrame'),s)
   place(fx.ball,s,0,27)
   for(const j of sides){
     const m=place(make('ringDrive'),s,0,27,0,false,(obj,t)=>{
       obj.rotation.set(j*.82,t*.37*j+s,t*.74*j,'YXZ')
     })
     if(j===1)m.scale.setScalar(.837)
   }
   fx.light.add(0,27,s-8,55,.04,.81,2.76)
   for(const j of sides)fx.light.add(j*12,26,s-9,24,.04,.28,1.37)
 }
 for(let i=0;i<16;i++){
   const s=923+i*24
   if(i%2===0)place(make('truss',2),s+12,0,0,0,true)
   for(const j of sides){
     if((i+j+1)%4===2)duct(s,j,3.91,2)
     else{
       const x=j*(i%2?21.7:19.92)
       place(make('plasmaTower'),s,x)
       place(fx.rod,s,x,6)
       fx.light.add(x-j*4.2,6,s,18,.028,.49,1.49)
     }
   }
 }
 for(let i=0;i<11;i++)duct(1357+i*46,i%2?1:-1,5,3)
 fx.light.build()
 function update(camera,s,t,quality,active,reduced){
   root.visible=active
   if(!active)return
   haze.position.copy(camera.position);haze.visible=s<1766
   warningBeat.value.set(t,reduced?.19:1)
   const distance=[.77,.92,1.08][quality]
   for(const part of all){
     const {m,animate,range,casts}=part
     const delta=Math.abs(part.s-s)
     m.visible=delta<(casts?Math.max(138,range*distance):range*distance)
     if(!m.visible)continue
     m.castShadow=casts
     m.receiveShadow=true
     if(animate)animate(m,t)
   }
   fx.update(s,t,quality)
 }
 return {update}
}
