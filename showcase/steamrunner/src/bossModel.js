// The devourer's face. Built in metres with the mask pointing along +Z.
// Closed jaw and brow coordinates are relative to the skull's rear hinge.
import {Forge,TAU,finish,iron,ebony,steel,black,bronze,brass,gold,copper,amber} from './actorForge.js'

export const jade=finish(0x0aff9d,.21,.23,3.8),lumen=finish(0xb4ffe0,.08,.11,6.1)
export const ember=finish(0xff3c05,.21,.18,5),coal=finish(0xe93107,.19,.21,1.35)
export const ivory=finish(0xf3dbb0,.63,.29),casing=finish(0x5c7375,.73,.36),jadeite=finish(0x155643,.62,.32)
export const signs=[-1,1]
export function part(f,name){
  const mesh=f.mesh()
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
export function studs(f,x,y,z,r,n,size,mat=gold){
  for(let k=0;k<n;k++){
    const a=TAU*(k+.5)/n
    f.band(mat,z,size,size*.57,y+r*Math.sin(a),x+r*Math.cos(a),1,6)
  }
}
export function rack(f,x,y,z,r,n=10){
  for(const [mat,u,w] of [[ebony,0,1],[brass,.135,.96],[iron,.21,.82],[bronze,.29,.69],[gold,.37,.52],[ebony,.41,.41],[casing,.44,.28]]){
    f.band(mat,z+u*r,w*r,r*.16,y,x,1,16)
  }
  studs(f,x,y,z+.24*r,.87*r,n,.076*r)
}
function fangs(f,up,y,z){
  // Serrated overbite and a staggered second row of smaller teeth.
  for(const s of signs)for(let j=0;j<10;j++){
    const h=j<6?0:j-5
    const canine=j===4
    const x=s*(.268+.475*j-.29*h)
    const span=canine?2.37:(.87+.32*Math.cos(j*1.9))
    const X=canine?.41:.25,Y=y-.04*j+.13*h,Z=z-.025*j*j-.48*h
    f.loft(canine?gold:ivory,[
      [x,Y-up*.15,Z,X,.31],
      [x,Y+up*.19,Z+.073,X*.97,.35],
      [x,Y+up*span*.62,Z+.136,X*.53,.23],
      [x-s*.145,Y+up*span,Z-.076,.023,.023]
    ],7,.54)
    f.loft(steel,[[x,Y-up*.147,Z,X*1.12,.36],[x,Y+up*.104,Z,X*1.12,.45]],8,.71)
    if(j<5)f.loft(brass,[[x+.25*s,Y,Z-.49,.23,.23],[x+.25*s,Y+up*.73,Z-.32,.019,.042]],6,.59)
  }
}
function horn(f,s){
  const path=[]
  // Recurved horn, with overlapping flutes and hot expansion gaps.
  for(let j=0;j<=19;j++){
    const u=j/19,a=u*4.06-1.89
    path.push([s*(6.62+3.29*Math.cos(a)),4.74+3.15*Math.sin(a),-1.38+2.68*u-.66*Math.sin(6*u),1.69*(1-u)**.74+.064])
  }
  f.sweep(black,path,16)
  for(let j=0;j<19;j++){
    const prev=path[Math.max(0,j-1)],a=path[j],b=path[j+1],next=path[Math.min(19,j+2)]
    const p=(t,k)=>a.map((q,i)=>(q+(b[i]-q)*t)*(i===3?k:1))
    const axis=next.slice(0,3).map((q,i)=>q-prev[i])
    const length=Math.hypot(...axis)
    f.sweep(j>14?gold:j%4===1?brass:casing,[p(-.18,1),p(.14,1.22),p(.82,1.1),p(1.04,.95)],14,.78,axis.map(a=>a/length))
    if(j<14)f.sweep(j%3===1?ember:bronze,[p(.80,1.12),p(.96,1.12)],14,.78,axis.map(a=>a/length))
  }
  // Side-facing ornament curls back around the hinge.
  const lock=[]
  for(let j=0;j<=24;j++){
    const u=j/24,a=-.26+7.32*u,r=2.03-1.49*u
    lock.push([s*(6.53+Math.sin(a)*r),3.96+Math.cos(a)*r,-.75+.28*u,.21-.12*u])
  }
  f.sweep(brass,lock,8)
  f.pipe(iron,.14,[[s*5.6,2.6,-1],[s*6.13,3.45,-.7],[s*6.88,4.25,-.68]])
}
function eye(f,s){
  const x=s*2.94,y=1.16
  // Light is recessed in three concentric layers; the iris is an
  // incandescent slit protected by a sharpened upper eyelid.
  for(const [m,z,r,h] of [[black,2.14,1.49,.66],[bronze,2.46,1.4,.71],[casing,2.71,1.24,.73],[gold,2.82,1.13,.74],[ebony,2.914,1.06,.72],[jadeite,3.01,.947,.71]]){
    f.band(m,z,r,.27,y,x,h,22)
  }
  f.pin(jade,x,y,3.11,.853,.602,.29,20)
  f.pin(lumen,x,y,3.187,.584,.549,.263,16)
  f.pin(ebony,x,y,3.35,.169,.56,.127,16)
  f.pin(lumen,x+s*.19,y+.16,3.46,.095,.098,.039,8)
  for(let i=0;i<10;i++){
    const a=TAU*i/10
    f.pin(gold,x+1.299*Math.cos(a),y+.929*Math.sin(a),2.842,.064,.059,.053,6)
  }
  f.sweep(ebony,[[s*1.18,.91,3.39,.251,.36],[s*2.32,1.56,3.05,.51,.49],[s*4.33,2.41,2.62,.68,.81],[s*5.27,2.99,1.99,.39,.65],[s*6.24,4.64,.3,.015,.035]],11,.47)
  f.pipe(gold,.122,[[s*1.187,.847,3.61],[s*2.45,1.386,3.56],[s*4.004,2.028,3.29],[s*4.96,2.51,2.77],[s*5.61,3.42,1.81]],8)
  f.pipe(brass,.189,[[s*1.57,1.689,3.59],[s*3.11,2.67,2.92],[s*4.36,3.024,2.46],[s*5.37,3.51,1.72]],8)
  f.pipe(jade,.062,[[s*2.198,.611,3.19],[s*2.82,.394,3.18],[s*3.67,.569,3.14],[s*4.21,.971,2.87]])
}
export function mask(){
  const f=new Forge()
  f.sweep(iron,[[0,.287,-3.7,3.27,2.91],[0,.914,-1.02,5.36,3.74],[0,.924,.84,4.75,3.27],[0,.902,2.21,3.94,2.18],[0,.573,2.69,1.7,1.59]],20,.69)
  f.loft(ebony,[[0,-1.886,2.39,3.13,2.6],[0,-1.24,2.859,3.19,2.47],[0,.159,2.56,2.16,2.33],[0,1.8,1.941,1.41,1.61]],16,.62)
  for(const s of signs){
    horn(f,s);eye(f,s)
    // Lamellar cheek plates flaring outwards like a lion's mane.
    for(let i=0;i<4;i++){
      const y=.996-i*.971
      f.sweep(i%2?iron:jadeite,[[s*3.37,y,1.065,.628,1.33],[s*4.93,y-.224,.671,.866,1.49],[s*6.448,y+.115,-.34,.724,1.26],[s*(8.03-.22*i),y+.995,-1.87,.03,.059]],10,.45)
      f.pipe(gold,.112,[[s*3.78,y-.191,2.13],[s*4.87,y-.644,2.13],[s*6.31,y-.382,.966],[s*(7.78-.22*i),y+.778,-1.437]])
      f.pipe(i%2?ember:amber,.083,[[s*4.61,y-.292,2.24],[s*5.046,y-.328,2.083],[s*6.17,y+.141,1.057]],7)
    }
    rack(f,s*4.552,-1.401,1.677,1.068)
    // Face tubes turn back around the jaw hinges.
    for(let i=0;i<3;i++){
      const r=.27*i
      f.pipe(i===0?copper:i===1?brass:ebony,.183,[[s*2.36,-.728+r,4.691-.31*i],[s*(3.29+r),-1.124,3.18],[s*(3.67+r),-2.144,2.226],[s*4.59,-2.874,.25],[s*3.62,-2.961,-2.72]],9)
    }
    // Twin furnace nostrils.
    const x=s*1.056
    for(const [m,z,r] of [[iron,4.997,1.036],[brass,5.326,.857],[casing,5.493,.739],[black,5.633,.623],[ember,5.695,.536],[ebony,5.723,.421]]){
      f.band(m,z,r,.201,-.776,x,.733,14)
    }
    for(let i=-1;i<=1;i++)f.pipe(brass,.054,[[x+i*.222,-1.156,5.854],[x+i*.222,-.394,5.854]],6)
    f.pipe(gold,.127,[[s*.058,-1.649,5.242],[s*1.628,-1.624,5.269],[s*2.936,-1.845,4.366],[s*3.283,-1.528,2.414]])
    f.pipe(brass,.139,[[s*.19,-.361,5.493],[s*1.057,.646,4.498],[s*1.91,3.073,2.569],[s*3.226,4.037,.466]],9)
    for(let i=0;i<3;i++){
      const q=i*.39
      f.pipe(amber,.054,[[s*.69,.746+q,4.516-.26*i],[s*1.063,.97+q,4.232-.26*i],[s*1.277,1.16+q,3.876-.26*i]],6)
    }
  }
  f.loft(bronze,[[0,-1.353,5.051,.194,.193],[0,.668,4.61,.526,.344],[0,2.938,2.933,1.5,.577],[0,4.383,.71,1.05,.917],[0,6.164,-1.658,.058,.129]],8,.39)
  f.pipe(gold,.146,[[0,-.588,5.501],[0,.631,4.994],[0,3.031,3.548],[0,4.467,1.547],[0,6.119,-1.543]])
  f.band(ebony,3.45,.82,.263,2.862)
  f.band(gold,3.579,.71,.228,2.862,0,1,8)
  f.band(jadeite,3.706,.57,.139,2.862,0,1,8)
  f.loft(jade,[[0,2.293,3.805,.024,.046],[0,2.866,3.852,.32,.123],[0,3.464,3.806,.017,.046]],5)
  fangs(f,-1,-1.819,4.816)
  return part(f,'Taotie • engraved predator mask')
}
export function mandible(){
  const f=new Forge()
  f.sweep(iron,[[0,-1.29,-.793,2.763,1.71],[0,-1.79,1.15,3.79,1.53],[0,-2.394,4.023,3.347,1.18],[0,-2.65,6.33,2.875,.772],[0,-2.536,7.272,2.112,.656]],14,.55)
  f.pipe(copper,.216,[[-2.934,-1.996,6.036],[-1.896,-1.932,7.286],[0,-1.913,7.431],[1.896,-1.932,7.286],[2.934,-1.996,6.036]])
  fangs(f,1,-1.923,7.101)
  for(const s of signs){
    f.pipe(brass,.123,[[s*.049,-2.886,7.35],[s*1.84,-2.811,7.366],[s*3.17,-2.489,5.441],[s*3.661,-1.891,1.169]])
    f.loft(ivory,[[s*2.926,-2.442,5.637,.48,.703],[s*3.06,-1.878,5.731,.417,.541],[s*3.162,-.611,5.723,.23,.336],[s*3.359,.381,5.263,.027,.044]],9,.65)
    for(let i=0;i<4;i++)f.pipe(i===0?ember:brass,.092,[[s*(.261+.391*i),-2.924,7.442],[s*(.695+.364*i),-2.192,7.497]],7)
  }
  return part(f,'Taotie • tracked saw jaw')
}
