import { loadHDR } from '../../_shared/hdr.mjs'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {course,clamp,mix} from './course.js'
import {canopy} from './forest.js'
const {sin,cos,min,max,abs}=Math
export const cover=s=>{const p=course.base(s);return p.bridge?0:canopy(s)*(1-abs(p.open)*.82)}
// Diffuse radiosity. Transport over low-frequency terrain, embankment and
// canopy patches. Evaluate the incident HDR sky separately from the beam light.
function transport(hdr){
 const sky=new T.Vector3()
 const {width:w,height:h,data}=hdr.image
 let weight=0
 for(let y=Math.floor(h*.58);y<h;y+=6)for(let x=0;x<w;x+=8){
   const a=sin(Math.PI*(y+.5)/h),idx=(y*w+x)*4
   for(let i=0;i<3;i++)sky.setComponent(i,sky.getComponent(i)+a*min(7,hdr.type===T.HalfFloatType?T.DataUtils.fromHalfFloat(data[idx+i]):data[idx+i]))
   weight+=a
 }
 sky.divideScalar(weight)
 sky.multiplyScalar(2.2/max(.012,sky.dot(new T.Vector3(.21,.72,.07))))
 sky.lerp(new T.Vector3(1.76,2.1,2.55),.68)
 const W=9,rows=Math.ceil((course.length+200)/5),grid=[]
 const V=(...p)=>new T.Vector3(...p)
 for(let j=0;j<rows;j++){
   const s=j*5-85,p=course.base(s),cov=cover(s)
   for(let i=0;i<W;i++){
     const right=i%2?1:-1,k=Math.ceil(i/2)
     let d=right*[0,3,7,9,5][k],m=course.at(s,d)
     const pos=V(m.x,m.y,m.z),normal=V(0,1,0)
     let rho=k<2?V(.135,.084,.044):V(.079,.135,.053),area=[14,17,23,47,39][k]
     if(k>=3){
       pos.y=p.y+(k===3?5:11)
       normal.set(-right*cos(p.a),k===4?-1.7:0,-right*sin(p.a)).normalize()
       area*=k===3?(1-clamp(right*p.open))*(p.bridge?0:1):cov
     } else if(p.bridge&&k>1)area=0
     else if(k===2)normal.set(-right*cos(p.a),1,-right*sin(p.a)).normalize()
     const visible=k===4?.47:k===3?.44:.96-cov*(.50+k*.134)
     grid.push({normal,pos,rho,area,light:sky.clone().multiply(rho).multiplyScalar(visible),incoming:V(),links:[]})
   }
 }
 const diff=V()
 for(let j=0;j<grid.length;j++){
  const p=grid[j]
  for(let z=max(0,j-4*W);z<min(grid.length,j+4*W);z++){
    const q=grid[z];diff.subVectors(q.pos,p.pos)
    let r2=diff.lengthSq()
    if(r2<.1||!q.area)continue
    const f=max(0,p.normal.dot(diff))*max(0,-q.normal.dot(diff))/r2*q.area/(Math.PI*r2+q.area)
    if(f>.0006)p.links.push([z,f])
  }
 }
 for(let step=0;step<2;step++){
  const sums=grid.map(p=>{
    const e=V()
    for(const [k,f] of p.links)e.addScaledVector(grid[k].light,f)
    p.incoming.add(e)
    return e.multiply(p.rho)
  })
  grid.forEach((p,i)=>p.light=sums[i])
 }
 return (s,d=0)=>{
  const row=clamp((s+85)*.2,0,rows-1.01),a=Math.floor(row)*W,b=a+W,t=row%1,col=d<0?2:1
  const l=clamp(abs(d)/5)
  return grid[a].incoming.clone().lerp(grid[a+col].incoming,l).multiplyScalar(1-t).addScaledVector(grid[b].incoming,t*(1-l)).addScaledVector(grid[b+col].incoming,t*l)
 }
}
export async function lighting(scene,renderer){
 const loader=new HDRLoader()
 const [hdr,clouds]=await Promise.all(['sunset_forest_2k.hdr','clouds.hdr'].map(f=>loadHDR(loader,'./'+f)))
 const gi=transport(hdr)
 hdr.mapping=T.EquirectangularReflectionMapping
 scene.environment=hdr
 scene.environmentRotation.y=2.02
 const sky=new T.HemisphereLight(0xcde5ff,0x635a42,1.4)
 const sun=new T.DirectionalLight(0xfff2db,1.6)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:1,far:90})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00029;sun.shadow.normalBias=.034;sun.shadow.radius=2.3
 const probe=new T.LightProbe()
 scene.add(sky,sun,sun.target,probe)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 scene.fog=new T.FogExp2(0x9db5be,.016)
 const tick=(s,time,flash,rain)=>{
  const p=course.base(s+6),c=cover(s)
  sun.target.position.set(p.x,p.y,p.z)
  sun.position.copy(sun.target.position).add(new T.Vector3(-20,37,-19))
  sun.intensity=1.17+flash*3.56
  sky.intensity=1.16-.35*c+flash*2.72
  scene.environmentIntensity=(.52-.17*c)*(1+flash*1.32)
  scene.fog.color.setRGB(.246,.343,.398).multiplyScalar(.91-.20*c+flash*.84)
  scene.fog.density=.0058+rain*.0051+c*.0083+.0007*sin(time*.47)
  const sh=probe.sh.coefficients
  sh[0].copy(gi(s)).multiplyScalar(3.545*(1+flash))
  sh[1].set(-.058,-.072,-.024)
  sh[3].subVectors(gi(s,4),gi(s,-4)).multiplyScalar(.8)
 }
 return {gi,clouds,tick,sun}
}
