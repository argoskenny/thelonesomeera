// Rigid machined parts. One PBR shader can draw the plating, windows and live light strips
// in each assembly together. Surface attributes are metallic, roughness and emission.
import {plating,surfaceUV} from './foundry.js'
import * as T from 'three'
const {sin,cos,PI}=Math, turn=2*PI, V=T.Vector3, M=T.Matrix4
const coat=(hex,metal=.7,rough=.32,light=0)=>[new T.Color(hex),metal,rough,light]
export const iron=coat(0x23323a,.76,.38), black=coat(0x101923,.48,.56), steel=coat(0x718b91,.82,.31), 
 silver=coat(0xb6ccd0,.8,.24), bronze=coat(0x796149,.83,.44), gold=coat(0xb39a70,.89,.32), 
 jade=coat(0x496c6a,.78,.36), ocean=coat(0x294045,.75,.37), glass=coat(0x508784,.67,.19,-1),
 flux=coat(0x5bafba,.61,.22,.91), white=coat(0xb7edff,.23,.19,2.34), red=coat(0xff3e12,.27,.27,2.6),
 ice=coat(0x45757b,.74,.26,.19), yellow=coat(0xea9837,.65,.33,.44)
// R: fine pitting; G: running dirt; B: chipped paint. Mip filtering keeps
// the microscopic scratches below Nyquist when the fight camera pulls out.
function millScale(){
 const n=512,raw=new Uint8Array(n*n*4)
 let seed=54517
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<raw.length;i+=4){
  raw[i]=random()*255;raw[i+1]=255;raw[i+2]=0;raw[i+3]=255
 }
 for(let i=0;i<2400;i++){
  let x=random()*n,y=random()*n
  const drip=i<820,len=drip?random()*170:random()**3*54+3
  const angle=drip?PI/2:random()*PI,dx=cos(angle),dy=sin(angle)
  const brush=drip?3:1
  for(let k=0;k<len;k++){
   for(let a=0;a<brush;a++){
    const j=4*((x+a&511)+512*(y&511))
    if(drip)raw[j+1]*=.37+.45*k/len
    else raw[j+2]=255*(.52+.48*random())
   }
   x+=dx+.11*(random()-.5);y+=dy+.11*(random()-.5)
  }
 }
 const tex=new T.DataTexture(raw,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
export function alloy(){
 const mat=new T.MeshStandardMaterial({vertexColors:true})
 const glow={value:.7}, damage={value:0},grit={value:millScale()}
 mat.onBeforeCompile=s=>{
  s.uniforms.live=glow;s.uniforms.scars=damage;s.uniforms.grit=grit
  s.vertexShader='attribute vec3 surface; varying vec3 finish; varying vec3 basis; varying vec2 texCoord;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    finish=surface; basis=position; texCoord=uv;
    #ifdef USE_INSTANCING
    texCoord+=vec2(21.,7.)*float(gl_InstanceID);
    basis.x+=float(gl_InstanceID)*1.36;
    #endif
    `)
  s.fragmentShader=`
    varying vec3 finish; varying vec3 basis; varying vec2 texCoord;
    uniform float live; uniform float scars; uniform sampler2D grit;
    float pix(vec2 p){
     vec3 u=fract(p.xyx*vec3(.1031,.103,.0973)); u+=dot(u,u.yzx+33.33); return fract((u.x+u.y)*u.z);
    }
    float haze(vec2 p){
      vec2 a=floor(p);vec2 b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(pix(a),pix(a+vec2(1,0)),b.x),mix(pix(a+vec2(0,1)),pix(a+vec2(1)),b.x),b.y);
    }
    `+s.fragmentShader.replace('#include <metalnessmap_fragment>',`
      float metalnessFactor=finish.x;
      roughnessFactor=finish.y;
      vec2 gr=basis.xy+vec2(basis.z*.713,-basis.z*.47);
      vec3 speck=texture2D(grit,gr*.56).rgb;
      float wear=haze(gr*8.)*.54+haze(gr*vec2(92.,5.))*.29+speck.r*.17;
      float ash=1.-smoothstep(0.,.12,haze(gr*3.)*.61+.39*wear-.48*scars);
      float chafe=smoothstep(.71,.91,wear)*.26+.65*speck.b*speck.b;
      float oil=smoothstep(.39,.62,wear)*.41+.38*(1.-speck.g);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.42*wear+.17*speck.r)*(1.-oil*.67),vec3(.65,.58,.45),chafe);
      roughnessFactor+=.19*(wear-.45)+.22*ash+.16*(speck.r-.5)+.196*oil;
      if(finish.z<-.1){
        vec2 q=fract(texCoord);
        float tone=pix(floor(texCoord));
        float bank=pix(floor(texCoord/vec2(3.,1.)));
        float aa=min(0.45,max(fwidth(texCoord.x),fwidth(texCoord.y))*.4);
        float pane=smoothstep(.055-aa,.09+aa,min(q.x,1.-q.x))*smoothstep(.135-aa,.255+aa,q.y)*(1.-smoothstep(.89-aa,.94+aa,q.y));
        float lamplight=smoothstep(.805,.974,.64*bank+.36*tone);
        vec3 lights=mix(vec3(.25,.65,.77),vec3(1.,.72,.41),step(.65,tone));
        diffuseColor.rgb*=mix(vec3(.29,.33,.36),vec3(.61+.59*tone),pane);
        diffuseColor.rgb*=.81+.19*smoothstep(.08,.6,q.y);
        totalEmissiveRadiance+=pane*(lamplight*lights*.54+vec3(.003,.019,.018));
        roughnessFactor=mix(.48,.153+.10*tone,pane);
        metalnessFactor+=.16*(1.-pane);
      }
      diffuseColor.rgb*=1.-.78*ash;
      roughnessFactor=clamp(roughnessFactor,.095,.93);
      totalEmissiveRadiance+=max(0.,finish.z)*vColor.rgb*live*(1.-.8*ash);
    `)
  plating(s,false)
 }
 return {mat,glow,damage}
}
const up=new V(0,1,0)
export class Forge {
 p=[];n=[];rgb=[];f=[];uv=[];idx=[];st=[];m=new M()
 mount(mat,draw){const prev=this.m;this.m=prev.clone().multiply(mat);draw();this.m=prev}
 local(x,y,z,rx,ry,rz,draw){
  this.mount(new M().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z),draw)
 }
 face(raw,c,u=1,v=1) {
  const a=raw.map(pt=>new V(...pt).applyMatrix4(this.m))
  const n=new V().subVectors(a[1],a[0]).cross(new V().subVectors(a[2],a[0])).normalize()
  surfaceUV(this.st,a,n)
  const k=this.p.length/3
  for(let i=0;i<a.length;i++){
   this.p.push(a[i].x,a[i].y,a[i].z);this.n.push(n.x,n.y,n.z);this.rgb.push(c[0].r,c[0].g,c[0].b)
   this.f.push(c[1],c[2],c[3]);this.uv.push(i===1||i===2?u:0,i>1?v:0)
   if(i>1)this.idx.push(k,k+i-1,k+i)
  }
 }
 // Rings ordered counterclockwise, viewed from above
 tube(x,y,z,r,h,c,N=10,top=r,hole=0) {
  const func=(r,sy)=>Array.from({length:N},(_,i)=>[x+r*sin(i*turn/N),y+sy*h*.5,z+r*cos(i*turn/N)])
  const lo=func(r,-1),hi=func(top,1)
  this.bridge(lo,hi,c)
  if(hole){
   const a=func(hole,-1),b=func(hole,1)
   this.bridge(hi,b,c); this.bridge(b,a,black); this.bridge(a,lo,c)
  }else{this.face(hi,c);this.face(lo.reverse(),c)}
 }
 bridge(a,b,c,uv){
  for(let i=0;i<a.length;i++){
   let j=(i+1)%a.length
   this.face([a[i],a[j],b[j],b[i]],Array.isArray(c[0])?c[i%c.length]:c,uv?.[0],uv?.[1])
  }
 }
 box(x,y,z,w,h,d,c,b=0,scale=1,dx=0,dz=0){
  const ring=(t,sy)=>{
   const l=x+dx*sy-w*t/2,r=l+w*t,front=z+dz*sy+d*t/2,back=front-d*t,k=Math.min(w*t*.48,d*t*.48,b),Y=y+(sy-.5)*h
   return (k?[[l+k,front],[r-k,front],[r,front-k],[r,back+k],[r-k,back],[l+k,back],[l,back+k],[l,front-k]]:[[l,front],[r,front],[r,back],[l,back]]).map(([X,Z])=>[X,Y,Z])
  }
  const lo=ring(1,0),hi=ring(scale,1)
  this.bridge(lo,hi,c);this.face(hi,Array.isArray(c[0])?c[0]:c);this.face(lo.reverse(),Array.isArray(c[0])?c[0]:c)
 }
 rod(a,b,r,c,N=8,r2=r){
  const start=new V(...a), end=new V(...b), dir=end.clone().sub(start), len=dir.length()
  const mat=new M().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize())).setPosition(start.lerp(end,.5))
  this.mount(mat,()=>this.tube(0,0,0,r,len,c,N,r2))
 }
 // Armour cut from a convex outline, with an inset, polished edge break
 foil(pts,z,depth,c,b=.06,edge=steel){
  let cross=0
  pts.forEach(([x,y],i)=>{const [u,v]=pts[(i+1)%pts.length];cross+=x*v-u*y})
  if(cross<0)pts=[...pts].reverse()
  const X=pts.reduce((a,p)=>a+p[0],0)/pts.length,Y=pts.reduce((a,p)=>a+p[1],0)/pts.length
  const shape=(pos,k)=>pts.map(([x,y])=>[x+(X-x)*k,y+(Y-y)*k,pos])
  const front=shape(z,b),mid=shape(z-depth*.23,0),back=shape(z-depth,0)
  this.face(front,c);this.bridge(back,mid,iron);this.bridge(mid,front,edge);this.face(back.reverse(),iron)
 }
 // Bezel front normal points +Z
 hub(x,y,z,r,c=gold,n=10){
  this.local(x,y,z,PI*.5,0,0,()=>{
   this.tube(0,-r*.13,0,r,r*.22,iron,n*2)
   this.tube(0,0,0,r*.93,r*.18,c,n*2,r*.87,r*.65)
   this.tube(0,.02,0,r*.59,r*.095,black,n*2)
   this.tube(0,r*.135,0,r*.44,r*.16,steel,n,r*.38)
   this.tube(0,r*.23,0,r*.27,r*.08,ice,n)
   for(let i=0;i<n;i++){
    const a=turn*i/n
    this.tube(sin(a)*r*.77,r*.115,cos(a)*r*.77,r*.042,r*.071,silver,5)
   }
  })
 }
 bake(){
  const geo=new T.BufferGeometry()
  for(const [key,items,d] of [['stockUV',this.st,4],['position',this.p,3],['normal',this.n,3],['color',this.rgb,3],['surface',this.f,3],['uv',this.uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(items,d))
  geo.setIndex(this.idx);geo.computeBoundingSphere()
  return geo
 }
}
