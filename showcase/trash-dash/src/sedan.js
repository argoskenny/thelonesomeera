import * as T from 'three'
import { box, contact, flat, glow, group, lit, mesh, rod } from './kit.js'
import { DOOR } from './chase.js'

// Driver's side of the PLATEAU sedan in local (z,y), front is +Z. The
// sloping edge runs along the A pillar. Keep the mirror with the glass.
const rim=[
  [-.29,.293],[.862,.293],[.847,.897],[.526,1.169],
  [.247,1.322],[-.025,1.355],[-.27,1.354]
]
const cuts=[v=>v[0]-.586,...rim.map(([z,y],i)=>{
  const [nextZ,nextY]=rim[(i+1)%rim.length]
  return v=>(nextZ-z)*(v[1]-y)-(nextY-y)*(v[2]-z)
})]
const cache=new WeakMap()

// Cut the original textured triangles once, interpolating UVs and normals
// on both sides of each cut. The closed door exactly fills the aperture.
export function splitSedan(source){
  if(cache.has(source))return cache.get(source)
  const body=[],door=[]
  const {position:p,normal:n,uv}=source.attributes
  const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i)]
  const fan=(poly,list)=>{
    for(let i=2;i<poly.length;i++)list.push(...poly[0],...poly[i-1],...poly[i])
  }
  for(let j=0;j<source.index.count;j+=3){
    let poly=[0,1,2].map(i=>vertex(source.index.getX(j+i)))
    for(const plane of cuts){
      const inner=[],outer=[]
      for(let k=0;k<poly.length;k++){
        const a=poly[k],b=poly[(k+1)%poly.length],u=plane(a),v=plane(b)
        ;(u>=0?inner:outer).push(a)
        if((u>=0)!==(v>=0)){
          const hit=a.map((x,i)=>x+(b[i]-x)*u/(u-v))
          inner.push(hit)
          outer.push(hit)
        }
      }
      fan(outer,body)
      poly=inner
      if(!poly.length)break
    }
    fan(poly,door)
  }
  const geometry=list=>{
    const g=new T.BufferGeometry()
    const data=new T.InterleavedBuffer(new Float32Array(list),8)
    for(const [name,size,start] of [['position',3,0],['normal',3,3],['uv',2,6]]){
      g.setAttribute(name,new T.InterleavedBufferAttribute(data,size,start))
    }
    g.computeBoundingSphere()
    return g
  }
  const parts={body:geometry(body),door:geometry(door)}
  cache.set(source,parts)
  return parts
}

const trim=lit(0x23252b,.71),seat=lit(0x44434a,.85),chrome=lit(0xb3b5be,.29,.61)
const jamb=lit(0xaca9a5,.41,.29)
function contour(z,y){
  return [y<.86?.941-.046*Math.abs(y-.52):.923-(y-.86)*.47,y,z]
}

export function parkedSedan(root,a){
  const car=a.cars.scene.getObjectByName('Sedan').clone()
  root.add(car)
  const skin=car.children.find(child=>child.name.includes('Vehicle_Sedan'))
  const parts=splitSedan(skin.geometry)
  skin.geometry=parts.body
  const hinge=group(root,DOOR.x,0,DOOR.z)
  const door=group(hinge,-DOOR.x,0,-DOOR.z)
  mesh(door,parts.door,skin.material)
  // Rubber seals, window rails and the reveal on the fixed body.
  for(let i=0;i<rim.length;i++){
    const [z,y]=rim[i], [zz,yy]=rim[(i+1)%rim.length]
    const a=contour(z,y),b=contour(zz,yy)
    rod(root,trim,a,b,.009)
    rod(door,trim,a,b,.007)
    const c=a.slice(),d=b.slice()
    c[0]-=.072
    d[0]-=.072
    rod(root,jamb,c,d,.023)
    if(i>=2)rod(door,trim,c,d,.018)
  }
  // The inside panel, latch, pull, storage pocket and edge reflector
  // move with the very same hinge as the paint, glass and mirror.
  box(door,trim,.837,.574,.284,.098,.557,1.107,true)
  box(door,seat,.804,.67,.261,.035,.261,.968,true)
  box(door,trim,.767,.59,.18,.1,.08,.737,true)
  box(door,chrome,.778,.753,.493,.026,.033,.187,true)
  box(door,trim,.793,.412,.25,.071,.123,.951,true)
  box(door,chrome,.89,.642,-.291,.066,.057,.015)
  box(door,flat(0xff1907,2.1),.807,.404,-.274,.047,.078,.049,true)
  box(root,trim,-.714,.606,.181,.157,.578,1.926)
  box(root,trim,0,.376,-.41,1.595,.204,.289)
  box(root,seat,-.441,.798,-.085,.591,.698,.164,true)
  box(root,seat,-.441,1.155,-.151,.299,.219,.148,true)
  box(root,trim,.616,.656,-.423,.462,.568,.216)
  box(root,trim,.409,.307,.281,.899,.07,1.19)
  box(root,trim,.679,.589,.84,.369,.577,.11)
  box(root,trim,.66,.581,-.336,.423,.638,.095)
  box(root,seat,.444,.492,.215,.548,.202,.542,true)
  box(root,seat,.444,.758,-.075,.544,.628,.133,true).rotation.x=-.18
  box(root,seat,.444,1.136,-.135,.295,.223,.137,true)
  box(root,trim,0,.667,.873,1.632,.389,.35,true)
  mesh(root,new T.TorusGeometry(.176,.019,8,32),trim,.452,.837,.599).rotation.x=.391
  box(root,trim,.45,.83,.605,.261,.105,.09,true)
  const lamps=[]
  for(const side of [-1,1]){
    lamps.push(glow(root,0xff861b,side*.696,.848,-2.121,.29,.231))
    lamps.push(glow(root,0xff8e19,side*.768,.718,1.973,.24,.194))
  }
  contact(root,0,0,3.29,6.76)
  return (t,d,o,gap,p)=>{
    hinge.rotation.y=-p.angle
    for(const light of lamps)light.material.opacity=d<22&&Math.sin(9*t)>.05?1.14:0
  }
}
