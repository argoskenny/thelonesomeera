import * as T from 'three'
import {course,seed,clamp} from './course.js'
const {sin,cos,abs,min,max}=Math
const signArt=(width,height,render)=>{
 const f=document.createElement('canvas');f.width=width;f.height=height
 const c=f.getContext('2d')
 render(c,width,height)
 const tex=new T.CanvasTexture(f);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.24,roughness:.57,side:T.DoubleSide})
}
function banner(n){
 return signArt(1280,160,(c,w,h)=>{
   c.fillStyle='#151a19';c.fillRect(0,0,w,h)
   for(let x=0;x<5;x++)for(let y=0;y<5;y++)if((x+y)%2===0){
    c.fillStyle='#f2efe3';c.fillRect(x*32,y*32,32,32);c.fillRect(w-32-x*32,y*32,32,32)
   }
   c.setTransform(1,0,-.17,1,0,0)
   c.fillStyle='#fbbb21';c.font='110px Anton';c.textAlign='right';c.fillText('MONSOON',711,128)
   c.fillStyle='#fff';c.textAlign='left';c.fillText('RUN',724,128)
   c.font='bold 59px "PingFang TC",sans-serif';c.fillText(n?'終點':'起點',945,108)
 })
}
export function rally(scene){
 const rng=seed(157)
 const iron=new T.MeshStandardMaterial({color:0x414646,roughness:.43,metalness:.57})
 const steel=new T.MeshStandardMaterial({color:0x818885,roughness:.5,metalness:.5})
 const reflector=new T.MeshStandardMaterial({color:0xffbb27,emissive:0xff6100,emissiveIntensity:1.14})
 const white=new T.MeshStandardMaterial({color:0xe4e1cf,emissive:0xffeabc,emissiveIntensity:.17})
 const warning=[1,-1].map(dir=>signArt(256,320,(c,w,h)=>{
  c.fillStyle='#1e2322';c.fillRect(0,0,w,h)
  c.fillStyle='#ffb205';c.fillRect(4,4,w-8,h-8);c.fillStyle='#111718'
  c.translate(w/2,h/2);c.scale(dir,1);c.beginPath()
  for(const [x,y] of [[-93,-117],[5,-117],[100,0],[5,117],[-93,117],[2,0]])c.lineTo(x,y)
  c.closePath();c.fill()
 }))
 const all=[],size=64,shape=new T.BoxGeometry(1,1,1)
 const part=(s,d,y,w,h,l,mat,angle=0,roll=0)=>{
  const p=course.base(s),o=new T.Object3D()
  o.position.set(p.x+d*cos(p.a),y,p.z+d*sin(p.a))
  o.rotation.set(0,-p.a+angle,roll,'YXZ');o.scale.set(w,h,l);o.updateMatrix()
  const n=Math.floor(s/size)
  if(!all[n])all[n]=new Map()
  if(!all[n].has(mat))all[n].set(mat,[])
  all[n].get(mat).push(o.matrix)
 }
 for(let s=8;s<course.length;s+=13){
   const m=course.base(s)
   if(m.bridge||s>240&&s<340)continue
   for(const dir of [-1,1]){
    if(rng()<.44&&dir*m.open<.4)continue
    const d=(m.w+.05)*dir,y=course.at(s,d).y
    const r=(rng()-.5)*.14
    part(s,d,y+.32,.105,1.16,.1,iron,0,r)
    part(s,d-.44*r,y+.70,.112,.34,.115,white,0,r)
    part(s,d-.48*r,y+.77,.123,.091,.13,reflector,0,r)
   }
 }
 // A short galvanized guard at exposed hairpins, individual posts and seams.
 for(const [lo,hi,deg] of course.bends){
   if(abs(deg)<50)continue
   const dir=deg>0?-1:1
   for(let s=lo+5;s<hi-4;s+=10){
    const m=course.base(s),d=dir*(m.w+.17),y=course.at(s,d).y
    part(s,d,y+.64,.087,1.85,.09,iron)
    part(s,d,y+1.31,.64,.77,.048,warning[dir>0?1:0],dir*-.24)
   }
   if(abs(deg)<90)continue
   for(let s=lo;s<hi;s+=2.4){
    const m=course.base(s),d=(m.w+.20)*dir,y=course.at(s,d).y
    part(s,d,y+.24,.12,1.32,.16,iron)
    part(s,d,y+.76,.14,.079,.175,reflector)
    part(s,d,y+.52,.13,.295,2.95,steel)
    part(s,d,y+.52,.16,.085,2.95,iron)
   }
 }
 for(const [n,s] of [4,course.length].entries()){
   const m=course.base(s),b=m.w+.24
   for(const dir of [-1,1]){
    for(const z of [-.28,.28])for(const x of [-.23,.23])part(s+z,dir*b+x,m.y+2.36,.109,6,.109,steel)
    for(let k=0;k<11;k++)part(s,b*dir,m.y+k*.49,.79,.066,.63,iron)
    part(s,b*dir,m.y+1.26,.72,2.53,.73,iron)
    for(let k=0;k<3;k++)part(s,b*dir,m.y+.86+k*.33,.735,.163,.746,reflector)
    for(let k=0;k<3;k++)part(s-.345,b*dir+k*.24*dir,m.y+5.05,.19,.19,.12,white)
   }
   part(s,0,m.y+4.89,b*2.1,1.17,.48,iron)
   part(s-.266,0,m.y+4.89,b*2,1.11,.03,banner(n))
 }
 const fabric=signArt(192,768,(c,w,h)=>{
  c.fillStyle='#ffb714';c.fillRect(0,0,w,h)
  c.fillStyle='#101818';c.fillRect(0,0,w,67);c.fillRect(0,h-68,w,68)
  c.translate(141,700);c.rotate(-Math.PI/2);c.font='117px Anton'
  c.fillText('MONSOON RUN',21,0,589)
 })
 for(const s of [...course.checks,course.length-14,course.length-30]){
  const m=course.base(s)
  for(const dir of [-1,1]){
   const d=dir*(m.w-.06)
   part(s,d,m.y+1.25,.061,4.1,.061,iron)
   part(s,d+dir*.246,m.y+2.1,.51,2.25,.025,fabric,-dir*.3)
   part(s,d,m.y+.54,.133,.25,.19,reflector)
  }
 }
 const sets=[]
 all.forEach((materials,n)=>{
  const group=new T.Group()
  for(const [mat,instances] of materials){
   const mesh=new T.InstancedMesh(shape,mat,instances.length)
   mesh.receiveShadow=true;mesh.castShadow=mat!==reflector
   instances.forEach((m,i)=>mesh.setMatrixAt(i,m))
   group.add(mesh)
  }
  scene.add(group);sets.push({group,s:n*size})
 })
 return s=>{for(const item of sets)item.group.visible=item.s>s-85&&item.s<s+135}
}
