import * as T from 'three'
import { randomStream } from './cityMaterials.js'

const field=()=>{
 const rng=randomStream(51887)
 const tex=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rng()*256),256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=tex.needsUpdate=true
 return tex
}
const shared=`
 uniform sampler2D noiseMap;
 uniform vec3 mist;
 uniform float t;
 varying vec3 p,n;
 varying vec2 st;
 vec3 atm(vec3 source){
   return mix(source,mist,smoothstep(16.,126.,length(p-cameraPosition)));
 }
 vec3 noise(vec2 q){return texture2D(noiseMap,q).rgb-.5;}
`
const vertex=shared+`
 void main(){
   st=uv;
   p=(modelMatrix*vec4(position,1.)).xyz;
   n=normalize(normalMatrix*normal);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`
// Hot rivulets sliding over a cooler slag crust, with a radial turbulence
// front at the mouth. The stream meshes start inside their bronze spouts.
const molten=shared+`
 void main(){
   float travel=sqrt(max(0.,1.-st.y));
   vec2 q=vec2(st.x*.23,-travel*.058+t*.043);
   vec2 m=noise(q).rg;
   vec3 c=noise(q*vec2(3.56,2.7)+m*.012);
   float slag=.46+m.x*.39+c.x*.23+noise(q*vec2(17.,10.)+c.xy*.005).r*.19;
   float f=smoothstep(.29,.74,slag);
   vec3 color=mix(vec3(2.3,.092,.014),vec3(7.6,3.56,.63),f*f);
   color+=vec3(4.3,1.61,.62)*(1.-smoothstep(0.,.22,travel));
   color*=.72+.28*abs(n.z);
   gl_FragColor=vec4(atm(color),1.);
 }
`
const sump=shared+`
 void main(){
   vec2 p0=p.xz*.003;
   vec2 ca=noise(p0+vec2(t*.004,-t*.001)).xy;
   vec2 cb=noise(p0*3.7+ca*.006-t*.003).xy;
   vec2 cc=noise(p0*17.+cb*.006+ca*.019).xy;
   float lava=.5+.83*ca.y+.51*cb.x+.25*cc.y;
   float seam=pow(max(0.,1.-abs(lava-.48)*3.6),3.);
   vec3 slag=mix(vec3(.033,.008,.001),vec3(1.73,.084,.003),smoothstep(.21,.79,lava));
   slag+=seam*vec3(3.69,.85,.041);
   slag+=vec3(.078,.024,.007)*cb.y;
   vec3 acid=mix(vec3(.004,.027,.025),vec3(.033,.4,.142),lava*lava);
   vec3 ice=mix(vec3(.003,.011,.061),vec3(.03,.127,.31),lava*lava);
   vec3 color=mix(slag,acid,smoothstep(437.,458.,-p.z));
   color=mix(color,ice,smoothstep(889.,919.,-p.z));
   color=mix(color,vec3(.041,.005,.003),smoothstep(1322.,1390.,-p.z));
   gl_FragColor=vec4(atm(color),1.);
 }
`
const energy=shared+`
 void main(){
   vec2 q=st*.109;
   float a=length(vec2(n.x,n.y));
   float kink=sin(st.y*16.+t)*.013;
   vec3 r=noise(vec2(q.x+t*.013+kink,q.y-t*.017));
   vec2 z=vec2(q.x-t*.026,q.y+t*.011);
   vec3 b=noise(z*3.1+.014*r.xy);
   float l=.5+r.r*.61+b.g*.37+noise(z*11.+b.xy*.016).r*.2;
   float arc=pow(max(0.,1.-7.1*abs(l-.51)),2.);
   float k=pow(a,3.);
   vec3 color=mix(vec3(.026,.057,.63),vec3(.02,1.86,4.2),l*l);
   color+=vec3(.8,3.,5.)*(arc+.61*pow(k,3.));
   color+=vec3(.14,.56,.89)*pow(1.-a,3.);
   gl_FragColor=vec4(atm(color),1.);
 }
`
// Long, soft shafts of work light pierce the cage and hot fumes.
const shaft=shared+`
 uniform vec3 tint;
 void main(){
   float falloff=pow(smoothstep(.03,.98,abs(n.z)),1.53);
   float d=length(p-cameraPosition);
   float fade=smoothstep(.86,3.6,d)*(1.-smoothstep(45.,124.,d));
   float alpha=(.045+.16*pow(st.y,6.))*smoothstep(0.,.42,st.y)*falloff*fade;
   gl_FragColor=vec4(tint,alpha);
 }
`
const pane=`
 attribute vec4 seed;
 attribute vec3 hue;
 uniform float t;
 varying vec2 st;
 varying vec3 light;
 varying float amount;
`
// Soft additive halos attached to the sources, fading as they pass the
// player's shoulder. The same batch covers the full 1.84 km route.
function halos(root,uniforms){
 const seeds=[],hues=[]
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:pane+`
   void main(){
    st=position.xy;
    vec4 eye=modelViewMatrix*vec4(seed.xyz,1.);
    amount=smoothstep(1.,8.,-eye.z)*(1.-smoothstep(36.,106.,-eye.z));
    float beat=.84+.093*sin(seed.z+t*2.7)+.057*sin(t*5.9);
    light=hue*beat;
    eye.xy+=position.xy*seed.w;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:pane.replace(/attribute vec[34] .*?;/g,'')+`
   void main(){
    float r=length(st);
    float glow=pow(max(0.,1.-2.*r),3.);
    gl_FragColor=vec4(light,amount*glow);
   }`
 })
 return {
   add(x,y,s,width,r,g,b){seeds.push(x,y,-s,width);hues.push(r,g,b)},
   build(){
     const geo=new T.InstancedBufferGeometry(),src=new T.PlaneGeometry(1,1)
     geo.setIndex(src.index)
     geo.setAttribute('position',src.attributes.position)
     geo.instanceCount=seeds.length/4
     geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
     geo.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(hues),3))
     const billboards=new T.Mesh(geo,material)
     billboards.frustumCulled=false;billboards.renderOrder=6
     root.add(billboards)
   }
 }
}
function fumes(root,uniforms){
 const rng=randomStream(352),count=292
 const geo=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1)
 geo.setIndex(plane.index)
 geo.setAttribute('position',plane.attributes.position)
 const data=[]
 for(let i=0;i<count;i++)data.push((rng()*15+6)*(i%2?-1:1),rng(),rng(),rng())
 geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(data),4))
 geo.instanceCount=count
 const shader=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 st;varying float alpha;varying vec3 tint;
   attribute vec4 seed;
   uniform float t;
   void main(){
    float s=mod(seed.z*118.+cameraPosition.z+32.,118.)-32.-cameraPosition.z;
    float gas=smoothstep(401.,468.,s)*(1.-smoothstep(871.,916.,s));
    float u=fract(t*(.067+seed.w*.074)+seed.y);
    float y=-14.+u*(22.+sin(s)*8.);
    float x=seed.x+u*u*sin(s*.74)*6.;
    vec4 eye=modelViewMatrix*vec4(x,y,-s,1.);
    float d=length(eye.xyz);
    alpha=(.19+.094*gas)*sin(u*3.1416)*smoothstep(1.81,6.,d)*(1.-smoothstep(48.,84.,d));
    alpha*=smoothstep(3.1,9.,abs(x));
    eye.xy+=position.xy*(7.+7.*seed.w+u*6.);
    float a=u+seed.z*24.;
    st=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    tint=mix(vec3(.81,.182,.016),vec3(.18,.68,.35),smoothstep(425.,463.,s));
    tint=mix(tint,vec3(.037,.25,.71),smoothstep(880.,932.,s));
    tint=mix(tint,vec3(.53,.079,.053),smoothstep(1326.,1392.,s));
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 st;varying float alpha;varying vec3 tint;
   uniform sampler2D noiseMap;
   void main(){
    float a=texture2D(noiseMap,st*.025).r;
    float b=texture2D(noiseMap,st*.071).g;
    float f=1.-smoothstep(.012,.24,dot(st,st)*1.23+.066-.11*a-.04*b);
    gl_FragColor=vec4(tint,alpha*f*(.35+.55*a+.175*b));
   }`
 })
 const m=new T.Mesh(geo,shader)
 m.name='Suspended gas and particulate';m.renderOrder=8;m.frustumCulled=false;root.add(m)
 return quality=>geo.instanceCount=[68,165,count][quality]
}
export function createInteriorFX(root,mist){
 const uniforms={noiseMap:{value:field()},mist:{value:mist},t:{value:0}}
 const opaque=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader})
 const beam=tint=>new T.ShaderMaterial({uniforms:{...uniforms,tint:{value:new T.Color(tint)}},
   vertexShader:vertex,fragmentShader:shaft,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const ore=new T.Mesh(new T.CylinderGeometry(1.33,.72,30,24,1,true),opaque(molten))
 const pit=new T.Mesh(new T.PlaneGeometry(80,306),opaque(sump))
 pit.rotation.x=-Math.PI*.5;root.add(pit)
 const plasma=opaque(energy)
 const ball=new T.Mesh(new T.SphereGeometry(7.29,48,32),plasma)
 const rod=new T.Mesh(new T.CylinderGeometry(2.11,2.11,22,24),plasma)
 const shaftGeo=new T.CylinderGeometry(.67,6.88,42,24,1,true)
 const shafts=[0x8fffee,0xffda74,0x88daff,0xff4431].map(tint=>new T.Mesh(shaftGeo,beam(tint)))
 const light=halos(root,uniforms)
 const gas=fumes(root,uniforms)
 function update(s,t,quality){
   uniforms.t.value=t
   pit.position.set(0,-24,-Math.min(s,1663))
   gas(quality)
 }
 return {light,ball,rod,ore,shafts,update}
}
