import * as T from 'three'
import { randomStream } from './cityMaterials.js'

// A tapered ribbon for the discharge and each branching leader. Ends are
// pinned to the electrodes, while the middle jitters on a shared timebase.
function discharge(){
 const rng=randomStream(971943)
 const pos=[],params=[],idx=[]
 for(let branch=0;branch<11;branch++){
   const n=branch?13:72
   const start=branch?Math.round((.06+rng()*.88)*72)/72:0
   const reach=branch?(.062+rng()*.138)*(start<.5?1:-1):1
   const rise=branch?(-2-rng()*4.5)*(rng()>.5?1:-1):0

   let y=0,z=0
   for(let i=0;i<=n;i++){
     const t=i/n,u=start+reach*t
     const v=pos.length/3
     for(const sign of [-1,1]){
       pos.push((u-.5)*35.6,y+t*rise,z)
       params.push(u,sign*(branch?.27*(1.-t*.95):1.),branch?t:0)
     }
     if(i)idx.push(v-2,v-1,v,v,v-1,v+1)
     y=(rng()-.5)*1.23
     z=(rng()-.5)*2.17
   }
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(idx)
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('electrode',new T.Float32BufferAttribute(params,3))
 return geometry
}
export function createArcs(root,stations){
 const geometry=discharge()
 const time={value:0},flicker={value:1}
 const mat=new T.ShaderMaterial({
  uniforms:{time,flicker},transparent:true,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
  vertexShader:`
    uniform float time,flicker;
    attribute vec3 electrode;
    varying float edge,lum;
    float random(float f){return fract(sin(f)*9817.31);}
    void main(){
      float s=-modelMatrix[3].z;
      float u=electrode.x;
      float k=floor(time*9.)+s*.37;
      float width=sin(u*3.14159265);
      float shake=random(floor(u*72.+.5)+k*13.5)-.5;
      vec3 p=position;
      p.y+=width*(2.8+sin(u*13.+k*.2)+shake*.93*flicker);
      p.y+=electrode.y*(.36+.21*smoothstep(29.,96.,abs(s+cameraPosition.z)));
      p.z+=width*sin(time*3.+u*6.);
      edge=sign(electrode.y);
      vec3 eye=(modelViewMatrix*vec4(p,1.)).xyz;
      float dist=length(eye);
      lum=(1.-smoothstep(55.,134.,dist))*(1.-electrode.z);
      lum*=.56+.26*flicker*random(k*.98);
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
  fragmentShader:`
    varying float edge,lum;
    void main(){
      float x=abs(edge);
      vec3 color=vec3(.63,.64,1.9)*pow(1.-x,2.)+vec3(1.71,1.92,2.)*(1.-smoothstep(.05,.24,x));
      gl_FragColor=vec4(color,lum);
    }`
 })
 const fields=stations.map(([s,y])=>{
    const a=new T.Mesh(geometry,mat)
    a.name='Discharge channel'
    a.position.set(0,y,-s);a.renderOrder=10
    root.add(a)
    return a
 })
 return (s,t,reduced)=>{
   time.value=reduced?t*.15:t
   flicker.value=reduced?.05:1
   for(const a of fields)a.visible=Math.abs(a.position.z+s)<140
 }
}
