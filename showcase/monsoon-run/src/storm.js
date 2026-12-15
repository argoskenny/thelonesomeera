import * as T from 'three'
import {course,seed,clamp} from './course.js'
import {cover} from './light.js'
export function weather(scene,clouds,vars){
 const rand=seed(55112)
 const sky=new T.Mesh(new T.SphereGeometry(240,48,24),new T.ShaderMaterial({
  uniforms:{...vars,clouds:{value:clouds},mist:{value:scene.fog.color}},depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 ray;
  void main(){ray=position;vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=c.xyww;}`,
  fragmentShader:`
  varying vec3 ray;
  uniform sampler2D clouds;uniform vec4 storm;uniform vec3 mist;
  float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
  }
  float fbm(vec2 p){
   return .52*noise(p)+.26*noise(p*2.1)+.13*noise(p*4.22)+.063*noise(p*9.)+.033*noise(p*21.2);
  }
  void main(){
   vec3 r=normalize(ray);
   vec2 dir=normalize(r.xz);
   float y=max(.005,r.y);
   vec2 uv=vec2(fract(.56+atan(r.x,-r.z)*.15915+.00093*storm.x),.524+asin(y)*.299);
   vec3 photo=texture2D(clouds,uv).rgb;
   float grey=dot(photo,vec3(.26,.55,.19));
   float vapor=fbm(r.xz*1.45/(y+.12)+vec2(storm.x*.027,.0));
   vec3 sky=mix(vec3(.157,.19,.247),vec3(.47,.544,.60),clamp(grey*.43+vapor-.26,0.,1.));
   sky*=.52+.74*vapor;
   sky+=vec3(1.,.73,.51)*pow(max(0.,dot(r,normalize(vec3(-.28,.13,-1.)))),16.)*.55;
   sky*=1.+storm.z*2.14;
   sky=mix(mist*1.36,sky,smoothstep(.01,.48,y));
   for(int i=0;i<3;i++){
    float f=float(i);
    vec2 m=dir*(3.+1.8*f)+cameraPosition.xz*(.001+.0013*f)+66.*f;
    float altitude=fbm(m)*.42+.072-.061*f+noise(m*101.)*.012;
    float a=smoothstep(0.,.14,altitude-r.y);
    vec3 ridge=mix(mist*(.96-.108*f),mist*1.13,a*.49+.25*noise(m*3.));
    sky=mix(sky,ridge,1.-smoothstep(altitude-.002,altitude+.001,r.y));
   }
   // Low ridgelines emerge between the cloud banks below the high peaks.
   for(int j=0;j<2;j++){
     float k=float(j);
     vec2 q=dir*(3.9+k*1.6)+cameraPosition.xz*(.0024+.0014*k)+vec2(16.,44.*k);
     float tree=noise(q*104.)*.009+noise(q*49.)*.009;
     float ridge=fbm(q)*.45-.203-.115*k+tree;
     float veil=fbm(vec2(q.x+q.y,r.y*5.)+vec2(.006*storm.x,0.));
     float below=clamp((ridge-r.y)*5.,0.,1.);
     vec3 side=mist*(.31-.16*k+veil*.48+below*.14+.12*fbm(q+vec2(r.y*1.4,0.)));
     float bank=smoothstep(.14,.78,veil+.27*below);
     sky=mix(sky,mix(side,mist,bank*.73),1.-smoothstep(ridge-.001,ridge+.001,r.y));
   }
   gl_FragColor=vec4(sky,1.);
  }`
 }))
 sky.frustumCulled=false;sky.renderOrder=20;scene.add(sky)
 const g=new T.InstancedBufferGeometry(),count=26500
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3])
 g.setAttribute('drop',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rand),4))
 g.instanceCount=count
 const curtain=new T.Mesh(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{...vars,flow:{value:new T.Vector3()}},
  vertexShader:`attribute vec4 drop;uniform vec4 storm;uniform vec3 flow;uniform vec2 heading;
  varying float alpha;varying vec2 band;
  void main(){
   vec3 size=vec3(41.,21.,41.);
   vec3 v=vec3(4.8,-19.-drop.w*9.,1.9);
   vec3 pos=mod(drop.xyz*size+v*storm.x+vec3(flow.x,0.,flow.y)-cameraPosition+size*.5,size)-size*.5;
   vec3 r=vec3(heading.x,0.,heading.y);
   vec3 streak=vec3(v.x*storm.y*1.68,v.y,v.z*(.84+sin(storm.x*.65)))-r*flow.z;
   float len=length(pos);
   float drip=step(.96,drop.w);
   float canopy=mix(1.-storm.w*.5,1.,smoothstep(5.,12.,abs(pos.x)));
   alpha=(.136+.229*drop.w*drop.w)*smoothstep(.83,4.,len)*(1.-smoothstep(13.,22.,len))*mix(canopy,1.,drip);
   float width=(.00274+len*.000457)*(1.+drip);
   vec4 p=modelViewMatrix*vec4(cameraPosition+pos+streak*position.y*mix(.013,.023,drop.z),1.);
   p.x+=position.x*width;
   band=position.xy;
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`varying float alpha;varying vec2 band;uniform vec4 storm;void main(){
   float fade=(1.-abs(band.x))*(1.-abs(band.y*2.-1.));
   gl_FragColor=vec4(vec3(.70,.824,.91)*(1.+storm.z*3.),alpha*fade);
  }`
 }))
 curtain.frustumCulled=false;curtain.renderOrder=80;scene.add(curtain)
 const lines=[]
 for(let i=0;i<7;i++){
  const points=[]
  let v=new T.Vector3(i===0?0:(rand()-.5)*10, i===0?3:23+rand()*42,0)
  for(let j=0;j<42;j++){
   points.push(v.clone());v.x+=(rand()-.49)*4+(i?(i%2?.52:-.67):.09);v.y+=i?1.12:2.67;v.z+=rand()-.5
  }
  const lightning=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),76,i?.045:.164,4,false),new T.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,depthWrite:false}))
  scene.add(lightning);lines.push(lightning)
 }
 let strike=-20,next=6.4,hit=false,finishHit=false
 const anchor=new T.Vector3(),f=curtain.material.uniforms.flow.value
 function update(c,t,dt,thunder){
  const s=c.s
  let wind=.67+.18*Math.sin(t*.51)+.117*Math.sin(t*1.44)
  let rain=.814+.136*Math.sin(t*.183+4)+.047*Math.cos(t*1.42)
  if(s<155){hit=false;finishHit=false}
  if(s>2760)rain=clamp(rain+(s-2760)*.003)
  if(t<strike){strike=-25;next=t+6.4}
  const gate=c.v>0&&s>=213&&s<242&&!hit
  const finish=s>2850&&!finishHit
  if(gate||finish||t>=next){
    if(finish)finishHit=true
    if(gate)hit=true
    strike=t;next=t+7.4+rand()*13
    const p=course.at(s+112,gate?10:finish?-4:(rand()-.5)*76)
    anchor.set(p.x,c.p.y-3,p.z)
    thunder(gate?726:580+rand()*1320)
  }
  const q=t-strike
  const flash=clamp(Math.exp(-q*8)+.86*Math.exp(-Math.abs(q-.177)*28)+.38*Math.exp(-Math.abs(q-.32)*45))
  for(const line of lines){
    line.position.copy(anchor);line.visible=flash>.18;line.material.opacity=flash
    line.material.color.setRGB(3.3,4.5,6.1)
  }
  const cov=cover(s)
  vars.storm.value.set(t,wind,flash,cov)
  f.set(-1.2*Math.sin(t*.51),2.7*Math.sin(t*.38),c.v)
  g.instanceCount=Math.floor(count*rain)
  return {rain,wind,flash,thunder:q===0}
 }
 return {update}
}
