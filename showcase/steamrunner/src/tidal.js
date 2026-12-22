import * as T from 'three'
import {
 Bricklayer,paint,ink,girder,steel,copper,bronze,brass,gold,
 ironClad,patina,lantern,hot,red,cloth,belfry
} from './cityMasonry.js'
import { LIGHT,BOILER,ABBEY } from './cityMaterials.js'
import { crown,ironwork } from './cityLandmarks.js'
import { createWater } from './tidalWater.js'
import { createArcs } from './tidalArcs.js'

const PI=Math.PI,half=PI*.5,sides=[-1,1]
const ice=paint(0x68ffef,LIGHT,.06,3.5),vein=paint(0x36dacb,LIGHT,.24,1.52)
const cobalt=paint(0x6295bc,BOILER,.57),glass=paint(0x8acbda,ABBEY,.23,2.83)
const plasma=paint(0x898aff,LIGHT,.1,5.4)
function face(g,x,y,z,r,depth,color,sides=24){
 g.at(x,y,z,0,()=>g.drum(0,0,0,r,depth,color,sides),half)
}
function radial(g,n,draw){
 for(let i=0;i<n;i++)g.at(0,0,0,0,()=>draw(i),0,2*PI*i/n)
}
// The north-star insignia reappears in different sizes above the canal locks.
function star(g,r){
 face(g,0,0,0,r,.55,bronze,40)
 face(g,0,0,.32,.94*r,.19,brass,40)
 face(g,0,0,.45,.89*r,.15,cobalt,40)
 face(g,0,0,.56,.78*r,.14,vein,40)
 face(g,0,0,.65,.73*r,.13,ink,40)
 radial(g,16,i=>{
   const height=i%2?.44:i%4?.68:.95
   g.quad([0,r*.18,.86],[r*.114,r*.27,.83],[0,r*height,.76],[-r*.115,r*.27,.83],i%2?brass:gold)
   g.box(0,r*.844,.71,r*.037,r*.063,.072,lantern)
 })
 face(g,0,0,.87,r*.237,.17,brass)
 face(g,0,0,.974,r*.18,.09,ice)
}
// A pair of mooring bitts and prow lamps leave the opening unobstructed.
function launch(g){
 for(const j of sides){
   const x=4.76*j
   g.box(x,2.8,1,1,3.2,6,ironClad)
   g.box(x,4.46,1,1.1,.22,6.2,brass)
   g.drum(x,5.6,0,.39,14,patina,12,.22)
   for(const y of [4.8,5.23,6.8,7.1,12.15])g.drum(x,y,0,.43,.14,brass,12)
   for(let k=0;k<4;k++){
    const u=k*.56
    g.drum(x,5.39+u,0,.328,.07,hot,12)
    g.tie(x,10.3+u,0,x+j*(2.9+u),12+u,0,.18,gold)
   }
   g.tie(x,8.7,0,x+6*j,12,-5,.14,bronze)
   g.tie(x,9.31,0,x,5,-6,.088,copper)
   g.drum(x,5.29,-5.8,.36,2.7,ironClad,12,.23)
   for(const y of [4.24,4.42,6.31,6.52])g.drum(x,y,-5.8,.39,.108,brass,12)
   g.drum(x,7.18,-5.8,.265,1.14,ice,14)
   g.drum(x,7.9,-5.8,.5,.46,bronze,14,.08)
   for(let q=0;q<4;q++)g.at(x,7.09,-5.8,q*half,()=>g.box(0,0,.266,.039,1.48,.046,bronze))
   g.box(x,4.5,-3.77,.12,.153,4.9,brass)
   g.box(x,4.15,-3.77,.095,.084,4.9,vein)
 }
}
function locks(g,h){
 // Flood doors held open by blue-green hydraulic towers.
 for(const j of sides){
   const x=j*18.5
   g.taper(x,h*.5-4,0,8,h+10,10,5.4,8,ironClad,2,6,3)
   g.box(x,h+2.9,0,6,4.1,8.4,belfry,1,1,2)
   for(const y of [1,1.66,9,h+.77,h+4.93]){
     g.box(x,y,0,8,.41,10.26,bronze)
     g.box(x,y+.21,0,8.2,.23,10.49,brass)
   }
   for(const k of sides){
     const dx=x+k*2.54
     g.drum(dx,h*.5,5,.61,h+13,patina,14,.61,true,1,9)
     g.drum(dx,h*.51,5.5,.21,h+6,vein,8)
     for(let y=0;y<h+7;y+=2.3)g.drum(dx,y,5,.83,.26,brass,14)
     g.drum(dx,h+6.9,5,.89,1.3,bronze,14,.44)
     g.drum(dx,h+8.21,5,.38,1.4,ice,12)
     g.drum(dx,h+9.9,5,.5,2,copper,12,.029)
   }
   crown(g,x,h+4.91,0,4.5,13,true)
   g.at(x,6,5.17,0,()=>star(g,2.6))
   g.plate(x,h-2.93,5.12,3.42,7.5,cloth)
   g.box(x,h+.88,5.16,4.08,.27,.2,brass)
   g.box(x,h-6.61,5.18,3.69,.21,.14,copper)
   // A decorative bronze truss bending down from the transom.
   for(let t=0;t<2;t++){
     let px=0,py=h-3.86+t*.87
     for(let i=1;i<=12;i++){
       const u=i/12,xx=14.96*j*u,yy=h-3.86+t*.87-5.1*u*u*u
       g.tie(px,py,2,xx,yy,2,t?.24:.43,t?brass:bronze,.6)
       if(!t)g.box(xx,yy-.18,2.34,.22,.38,.11,vein)
       else g.box(xx,yy+.14,2,.13,h-yy-1.5,.18,girder)
       px=xx;py=yy
     }
   }
 }
 ironwork(g,0,h-1.9,0,32,3.3,4.4,16)
 g.box(0,h-.05,0,32,.31,4.7,patina)
 g.box(0,h+.24,2.37,32,.17,.22,brass)
 for(let k=-7;k<=7;k++){
   g.box(2*k,h+.68,2.37,.085,1.15,.13,girder)
   g.box(2*k,h+1.3,2.37,.24,.32,.25,lantern)
 }
 g.box(0,h+1.04,2.37,32,.084,.103,copper)
 g.at(0,h-2.1,2.45,0,()=>star(g,2.88))
}
function sluice(g,width,y){
 g.box(0,1,-4,width+1.25,14,7.6,ironClad,4,3)
 g.box(0,y-.26,-.25,width+.7,.53,.68,bronze)
 g.box(0,y-.1,.02,width,.13,.19,ice)
 g.box(0,y+1.89,-2,width+1.3,2.4,3.39,glass,3)
 g.box(0,y+3.29,-2,width+1.7,.39,3.79,copper)
 for(let k=-3;k<=3;k++){
   g.box(width*k/6,y+1.63,-.16,.21,3.23,.45,girder)
   g.box(width*k/6,y+3.62,-.16,.25,.39,.28,lantern)
 }
 for(const j of sides){
   const x=(width*.5+.52)*j
   g.box(x,1,0,1.77,14,1.6,patina)
   g.drum(x,1,.84,.57,14,bronze)
   for(let i=-4;i<=8;i+=2)g.drum(x,i,.84,.67,.22,brass)
   g.drum(x,8.44,.84,.49,.76,ice)
   g.drum(x,9.29,.84,.7,1,copper,12,.07)
 }
}
function buoy(g){
 g.drum(0,0,0,.61,1.52,bronze,10,.93)
 g.drum(0,.83,0,.91,.23,brass,10,.53)
 g.drum(0,1.22,0,.45,.65,red,10,.27)
 g.drum(0,1.78,0,.29,.52,lantern,10)
 g.drum(0,2.14,0,.44,.29,ink,10,.19)
 g.drum(0,2.39,0,.051,.3,gold,6)
 for(let i=0;i<4;i++)g.at(0,1.8,0,i*half,()=>g.box(0,0,.3,.054,.67,.064,bronze))
}
// The engine hall. Steel ribs trace a pointed arch over the turbine gap.
function rib(g,rosette){
 for(const j of sides){
   const x=j*17.92
   g.box(x,1,0,2.24,28,3.4,ironClad,1,7)
   g.box(x,6,1.72,.85,17,.39,copper)
   g.box(x,4,1.95,.23,13,.086,hot)
   for(const y of [-4,.22,1.4,9,10.62,11.52])g.box(x,y,0,3.19,.29,4.33,brass)
   for(const k of sides){
     g.drum(x+k*1.32,.57,1.72,.43,22.2,bronze,10)
     g.drum(x+k*1.32,11.2,1.72,.58,1.8,copper,10,.38)
   }
   // Two concentric welded chords connected by diagonals.
   const arch=(i,o=0)=>{
     const a=1.07*i/16
     return [j*((34.5+o)*Math.cos(a)-16.59),7.68+(21+o)*Math.sin(a)]
   }
   for(let i=0;i<16;i++){
     const [a,b]=arch(i),[c,d]=arch(i+1)
     const [u,v]=arch(i,1.74),[w,h]=arch(i+1,1.74)
     g.tie(a,b,0,c,d,0,.88,bronze,2.44)
     g.tie(a,b,1.3,c,d,1.3,.2,brass,.23)
     g.tie(u,v,0,w,h,0,.49,girder,2.54)
     g.tie(u,v,1,c,d,1,.23,copper,.47)
     if(i%2===1)g.tie(a,b-.37,1.27,c,d-.37,1.27,.139,hot,.17)
     if(i%3===1)face(g,a,b,1.45,.19,.19,gold,8)
   }
 }
 if(!rosette)return
 g.at(0,21.7,1.1,0,()=>{
   face(g,0,0,0,5.4,.9,girder,48)
   face(g,0,0,.51,5.24,.29,brass,48)
   face(g,0,0,.72,5,.22,ink,48)
   radial(g,12,i=>{
    const color=i%3?ice:lantern
    face(g,0,3.65,.88,.88,.17,bronze,12)
    face(g,0,3.65,.98,.7,.14,color,12)
    g.tie(-.96,4.88,1.01,0,2,1.01,.105,brass)
    g.tie(.96,4.88,1.01,0,2,1.01,.105,brass)
   })
   g.at(0,0,1,0,()=>star(g,2.77))
 })
}
function runner(g){
 // Double shrouds, curved guide vanes, luminous intake and a bevelled hub.
 radial(g,40,i=>{
    for(const j of sides){
      g.box(0,9.83,j*1.39,1.62,.79,.59,patina)
      g.box(0,9.84,j*1.69,1.59,.15,.077,brass)
    }
    g.box(0,9.06,1.38,1.5,.57,.37,bronze)
    if(i%2===0){
       face(g,0,9.11,1.76,.18,.18,gold,8)
       g.at(0,8.38,0,0,()=>g.box(0,0,0,.23,3.21,2.74,copper),0,-.48)
    }
 })
 radial(g,10,()=>{
    g.tie(.08,1.37,1.24,1.61,8.97,1.24,.66,bronze,.62)
    g.tie(.08,1.37,1.56,1.61,8.97,1.56,.14,brass,.12)
    g.tie(.2,2.81,1.1,-2.5,8.6,1.1,.27,girder)
    g.tie(1.29,7.54,1.61,1.56,8.83,1.61,.21,ice,.16)
    g.box(0,5.74,-1.11,.45,7.41,.53,ironClad)
 })
 face(g,0,0,0,2.46,3.4,ink)
 face(g,0,0,1.8,2.19,.45,brass)
 face(g,0,0,2.09,1.86,.16,patina)
 face(g,0,0,2.22,1.37,.22,hot)
 face(g,0,0,2.38,1.15,.17,bronze)
 face(g,0,0,2.51,.57,.17,lantern)
 radial(g,8,()=>face(g,0,1.62,2.29,.16,.29,gold,8))
}
function stator(g){
 g.box(0,0,-5,22.9,28,5.4,glass,2,3)
 face(g,0,0,-2.61,11.8,1.48,bronze,48)
 face(g,0,0,-1.79,10.99,.14,girder,48)
 face(g,0,0,-1.65,10.29,.15,vein,48)
 face(g,0,0,-1.51,8.3,.15,ink,48)
 face(g,0,0,-1.41,7.55,.11,patina,48)
 radial(g,20,()=>{
   g.box(0,6.76,-1.2,.39,1.69,.28,hot)
   g.box(0,10.9,-1.54,.34,1.13,.59,brass)
 })
 for(const j of sides){
   g.drum(10.6*j,-1,0,.87,25,ironClad,14,.87,true,1,7)
   for(let k=-4;k<=4;k++)g.drum(10.6*j,k*2.75,0,.98,.19,brass)
   g.drum(10.6*j,11.8,0,.93,1.7,bronze)
   g.drum(10.6*j,12.8,0,.79,1.01,lantern)
 }
}
function pylon(g,h,span){
 for(const j of sides){
   const x=j*19.4
   // Riveted viaduct towers with a fan of stays on each approach.
   g.taper(x,h*.5-10,0,5.13,h+20,6.9,3.1,4.2,cobalt,1,9)
   g.box(x,h+.53,0,4.47,2.2,5.66,belfry)
   for(const k of sides){
     const u=x+k*1.91
     g.tie(u+k,-17,3.53,u,h,2.14,.54,copper)
     g.tie(u+k,-17,3.72,u,h,2.36,.129,vein)
     for(let n=0;n<5;n++){
       const z=k*(9+n*5)
       g.tie(x-j*1.63,h-n*.87,0,x-j*3,-8,z,.17,bronze)
       g.box(x-j*3,-7.51,z,.59,1.08,.94,brass)
       g.box(x-j*3,-6.84,z,.35,.34,.44,lantern)
     }
   }
   g.box(x-j*3,-9,0,1.2,2.03,span,ironClad,1,1,10)
   g.box(x-j*3,-8.02,0,1.39,.22,span,brass)
   for(let y=-13;y<h;y+=6.2){
     g.box(x,y,0,5.22,.39,7.25,bronze)
     g.box(x,y+.27,0,5.3,.17,7.38,gold)
   }
   g.plate(x,h-5.5,3.87,2.7,8,cloth)
   g.box(x,h-1.42,3.85,3.42,.24,1.81,brass)
   g.box(x,h+1.79,0,5.19,.45,6.1,copper)
   crown(g,x,h+2.07,0,2.87,12,true)
   g.drum(x,h+14,0,.31,1,red)
   g.tie(x,h-2,0,j*8.34,h+2,0,.51,girder,2.26)
   g.tie(x,h-2.37,.92,j*8.34,h+1.62,.92,.17,brass,.32)
 }
 ironwork(g,0,h+3.2,0,37.3,2.53,2.85,17,steel)
 for(let i=-8;i<=8;i++){
   g.box(i*2,h+1.77,1.4,.54,.3,.29,ice)
   g.box(i*2,h+4.89,1.42,.1,1.23,.13,copper)
 }
 g.box(0,h+5.43,1.47,34,.16,.13,brass)
 g.at(0,h+3.46,1.67,0,()=>star(g,2.06))
}
function coil(g,h){
 const base=h-11
 g.drum(0,(base-30)*.5,0,4.8,30+base,ironClad,24,2.81,true,6,11)
 g.drum(0,base-1.06,0,3.7,3.2,patina,24)
 g.drum(0,base-.1,0,3.93,.23,brass,24)
 g.drum(0,base+.28,0,3.37,.39,plasma,24)
 g.drum(0,base+.61,0,3.68,.37,bronze,24)
 g.drum(0,base+1.34,0,3.26,1.31,patina,24,1.51)
 g.drum(0,base+5.16,0,1.04,7.42,plasma,16)
 for(let k=0;k<15;k++){
   const y=base+1.83+.49*k
   const size=1.56+.22*Math.cos(k*.45)
   g.drum(0,y,0,size,.27,copper,16)
   g.drum(0,y+.16,0,size*.96,.09,gold,16)
 }
 for(const n of [0,1.56,3.08,4.65]){
   g.at(0,0,0,n,()=>{
     g.tie(3.17,base+.93,0,1.55,base+4.65,0,.27,bronze)
     g.tie(3.36,base+.97,0,1.74,base+4.67,0,.096,brass)
     g.drum(3.5,base-6,0,.27,10,copper,8)
     for(let i=1;i<6;i++)g.drum(3.5,base-1.87*i,0,.39,.22,brass,8)
   })
 }
 g.drum(0,h-1.72,0,1.77,.98,copper,32,3.51)
 g.drum(0,h-.99,0,3.53,.53,bronze,32,3.78)
 g.drum(0,h-.55,0,3.92,.34,plasma,32)
 g.drum(0,h-.12,0,3.87,.52,copper,32,3.18)
 g.drum(0,h+.36,0,3.13,.49,brass,32,1.86)
 g.drum(0,h+.71,0,1.73,.46,bronze,24,.42)
 g.drum(0,h+1.46,0,.43,1.13,plasma,14,.09)
}
const stations=[[1399,18],[1490,15],[1552,25],[1623,18],[1708,20],[1780,16]]
export function createTidal(scene,material){
 const root=new T.Group()
 root.name='Tidal citadel'
 root.visible=false;scene.add(root)
 const g=new Bricklayer(),cells=[],rotors=[],falls=[],buoys=[]
 function place(m,s,shadow=true){
   cells.push({m,s,shadow})
   root.add(m)
   return m
 }
 function bake(s,name,draw,shadow=true){
   g.at(0,0,-s,0,draw)
   return place(g.build(material,name),s,shadow)
 }
 bake(0,'Launch cradle',()=>launch(g))
 for(const [s,h] of [[58,18],[161,21],[313,17],[429,20]]){
   bake(s,'Lock transom',()=>locks(g,h))
 }
 for(const [s,side,y,width] of [[20,1,6,15],[38,-1,7,13],[77,1,5,18],[111,-1,8,19],
    [140,1,5,22],[218,-1,7,17],[256,1,6,19],[295,-1,5,13],[343,1,8,16],[385,-1,7,20],[407,1,6,13]]){
   const x=side*16.18
   bake(s,'Sluice gear',()=>g.at(x,0,0,-side*half,()=>sluice(g,width,y)))
   falls.push({x,y,s,width})
 }
 buoy(g)
 const floater=g.build(material,'Harbour light')
 for(let s=18;s<457;s+=24)for(const side of sides){
   const m=place(floater.clone(),s,false)
   m.position.set(side*10.25,-4.65,-s)
   buoys.push(m)
 }
 runner(g)
 const rotor=g.build(material,'Francis turbine')
 stator(g)
 const shell=g.build(material,'Guide housing')
 for(let n=0;n<16;n++){
   const s=480+24*n,side=n%2?-1:1
   if(n%2===0||n%3===1){
     // Keep the bearings in the gaps between the existing smelters.
     const sign=-side
     const wheel=place(rotor.clone(),s),base=place(shell.clone(),s)
     wheel.position.set(sign*17.1,5,-s)
     base.position.copy(wheel.position)
     wheel.rotation.y=base.rotation.y=-sign*1.42
     rotors.push({wheel,rate:sign*(.52+.11*Math.sin(s))})
   }
 }
 for(let i=0;i<10;i++){
   const s=468+48*i
   bake(s,'Ribbed vault',()=>g.at(0,2.6,0,0,()=>rib(g,[0,2,5,8].includes(i))))
   if(i<9)bake(s+24,'Clerestory',()=>{
     for(const j of sides){
       const x=j*20
       g.box(x,16,-24,1.3,4.2,48,glass,1,1,8)
       for(const y of [13.83,18.13]){
         g.box(x,y,-24,2.07,.22,48,bronze)
         g.box(x-j,y+.14,-24,.18,.091,48,brass)
       }
       for(let z=0;z>-48;z-=3)g.box(x-j*.74,16,z,.54,4.3,.26,bronze)
       g.box(10*j,23,-24,.61,.47,48,patina)
       g.box(10*j,22.75,-24,.19,.13,48,brass)
     }
   })
 }
 for(let i=0;i<7;i++){
   const s=938+i*64
   bake(s,'Catenary viaduct',()=>pylon(g,24+(i%3)*3.5,64),true)
 }
 for(const [s,h] of stations){
   bake(s,'Resonant coils',()=>{
     for(const side of sides)g.at(side*18,0,0,0,()=>coil(g,h))
   })
 }
 const water=createWater(root,scene.fog.color,falls)
 const arcs=createArcs(root,stations)
 function update(camera,s,t,quality,active,reduced){
   root.visible=active
   if(!active)return
   const max=[152,170,194][quality]
   for(const cell of cells){
     const distance=Math.abs(cell.s-s)
     cell.m.visible=distance<max
     cell.m.castShadow=cell.m.receiveShadow=cell.shadow
   }
   for(const m of buoys)if(m.visible){
     const a=t*1.57+m.position.z*.41+m.position.x
     m.position.y=-4.65+.19*Math.sin(a)
     m.rotation.z=.16*Math.cos(a)
   }
   for(const {wheel,rate} of rotors)if(wheel.visible)wheel.rotation.z=t*rate
   water(s,t,quality,reduced)
   arcs(s,t,reduced)
 }
 return {update}
}
