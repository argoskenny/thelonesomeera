import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,TAU=Math.PI*2
let seed=2189
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const range=(a,b)=>a+(b-a)*random()
const metalVS=`
uniform float t,w,o,q,b,up,jolt,hit,pairing;
uniform vec2 aim;
attribute vec3 lane;
varying vec3 P,N,info;
varying vec2 st;
void main(){
 vec3 p=position;
 info=lane;
 st=uv;
 float k=lane.x;
 float rnd=lane.y;
 #ifdef INST
  p=(instanceMatrix*vec4(p,1.)).xyz;
  vec3 n=normalize(mat3(instanceMatrix)*normal);
  float angle=(.022+.012*k)*t*(mod(k,2.)<1.?1.:-1.)+sin(.42*t+k)*.045;
  angle+=sin(k*14.)*(w*.94+o*1.52)+sin(k*3.)*jolt;
  float c=cos(angle),s=sin(angle);
  mat2 turn=mat2(c,s,-s,c);
  p.xy=turn*p.xy;
  float tilt=pairing*(k*.25+.29);
  mat2 incline=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
  p.yz=incline*p.yz;
  p.x*=1.+pairing*.91;
  p.xy=mat2(cos(-pairing*.27),sin(-pairing*.27),-sin(-pairing*.27),cos(-pairing*.27))*p.xy;
  n.xy=turn*n.xy; n.yz=incline*n.yz;
  float contact=smoothstep(.76,1.,dot(normalize(p.xy),aim));
  p.z+=sin(k+t*.7)*.066+(b*1.4+o*.2+up*4.)*rnd+contact*hit*1.44;
  p.xy*=1.+.083*w*sin(k*2.3)+rnd*(.18*o+.69*up+.11*b)-.18*q;
  N=normalize(normalMatrix*n);
 #else
  p.y+=sign(p.x)*pairing*-1.03*(1.-lane.z);
  p.x+=.24*lane.z*sin(t*.46+p.y*.8+rnd*11.);
  p.y+=.2*lane.z*cos(.58*t+p.x*.68+4.*rnd);
  p.xy*=1.+(.08*b-.165*q+.14*o+1.3*up)*lane.z;
  p.z+=lane.z*(.52*b+.71*o*sin(p.x+t+7.*rnd)+rnd*up*6.);
  N=normalize(normalMatrix*normal);
 #endif
 P=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const metalFS=`
uniform sampler2D detail;
uniform float t,w,o,q,b,up,jolt,pulse,hit,pairing;
uniform vec2 aim;
varying vec3 P,N,info;
varying vec2 st;
void main(){
 float kind=info.x, rnd=info.y;
 vec3 blue=vec3(.009,.76,1.),pink=vec3(1.,.015,.38),blood=vec3(1.,.004,.023);
 float side=smoothstep(-2.,2.,P.x+.4);
 vec3 led=mix(blue,pink,side);
 led=mix(led,vec3(.06,.86,1.),w*(1.-pairing)*.72);
 led=mix(led,blood,o);
 vec3 n=normalize(N);
 vec3 v=normalize(cameraPosition-P);
 float F=pow(1.-max(0.,dot(v,n)),4.);
 vec3 R=reflect(-v,n);
 vec3 key=normalize(vec3(-.5,.68+.25*sin(.71*t),.28));
 float spec=pow(max(0.,dot(R,key)),14.)+.64*pow(max(0.,dot(R,vec3(.86,.48,.17))),12.);
 float stripe=pow(max(0.,sin(R.y*11.+1.4*R.z+.29*sin(t*.65))),11.);
 vec3 col=vec3(.003,.005,.009)+led*(.012+.094*F)+(.64*led+.28)*(.17*stripe+spec)*(.115+.72*F);
 vec3 etched=texture2D(detail,st*vec2(.51,.48)+rnd).rgb;
 float alive=.46+.55*w+pulse*(.12+.47*w)+.8*q+2.*b;
 float spark=0.;
 #ifdef INST
  float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
  col+=etched*(.54+w*.26);
  col+=vec3(.092,.118,.15)*(1.-smoothstep(.0,.025,edge));
  float a=atan(P.y,P.x);
  spark=pow(.5+.5*cos(3.*a+t*1.7+kind),16.);
  float sel=smoothstep(.85,1.,dot(normalize(P.xy),aim));
  float rip=abs(dot(normalize(P.xy),aim)-1.+1.88*(1.-hit));
  col+=led*hit*(sel*2.+4.*exp(-rip*9.));
  if(info.z>.01){
    float val=info.z*(alive+.58*spark);
    col+=mix(led,vec3(.78,.91,1.),step(.89,rnd)*.66)*val;
  }
 #else
  float x=st.x;
  float phase=fract(x*.87-t*(.17+.11*w+rnd*.21)+rnd*6.);
  spark=exp(-phase*30.)+1.8*exp(-phase*230.);
  float sheath=smoothstep(.78,.89,fract(x*26.));
  if(kind<.5)col+=etched*.16+led*.12*sheath*stripe;
  else {
   float l=kind>1.5?.11:1.;
   col+=led*l*(.34+1.75*spark+alive*.93)*(.62+sheath*.55);
  }
  col+=led*spark*(.29+w+q*2.+hit*4.3*max(0.,dot(aim,normalize(P.xy))));
 #endif
 col*=(1.-smoothstep(.04,.83,up))*(1.-pairing*.74);
 gl_FragColor=vec4(col,1.);
}`
function aureole(root,u){
 const items=[]
 function plate(r,a,z,len,width,thick,level,light=0,skew=0){
   const m=new T.Matrix4()
   m.makeRotationZ(a+skew).scale(new V(width,len,thick)).setPosition(r*Math.cos(a),r*Math.sin(a),z)
   items.push([m,level,random(),light])
 }
 // Radial machining. Each level has independent angular momentum.
 const track=(r,z,k,n,fill,depth,width,emit=0)=>{
  for(let i=0;i<n;i++){
   let a=TAU*i/n
   plate(r,a,z,TAU*r/n*fill,width,depth,k,emit)
  }
 }
 track(2.95,.15,1,144,.85,.2,.25)
 track(3.12,.32,1,280,1.02,.04,.022,3.32)
 track(3.19,.31,2,288,.46,.02,.05,1.8)
 track(3.38,.10,2,96,.94,.24,.23)
 track(3.53,.1,2,200,.97,.05,.012,1.)
 track(3.97,-.2,3,196,.98,.2,.06)
 track(4.12,.08,3,396,.99,.035,.024,2.27)
 track(4.19,.07,3,380,.98,.02,.011,1.)
 track(4.34,-.12,4,88,.965,.25,.26)
 track(4.55,-.04,4,340,.99,.04,.02,1.4)
 track(4.76,-.12,5,240,.44,.04,.037,.95)
 for(let j=0;j<32;j++){
  let a=TAU*j/32
  plate(3.76,a,-.05,.52,.25,.13,5,0)
  for(let i=0;i<8;i++){
   plate(3.74,a+i*.014-.05,.06,.013,range(.02,.18),.02,5,i===3?2.4:range(.05,.67))
  }
  for(let i=0;i<7;i++)plate(4.61,a+i*.018,.05,.013,i===0?.18:.055,.068,3,i===0?.82:.4)
  for(let i=0;i<12;i++){
   const rad=range(4.24,4.47)
   plate(rad,a+range(-.085,.085),range(.045,.29),range(.04,.32),range(.02,.126),range(.08,.28),4,random()<.11?.99:0)
  }
  if(j%2)continue
  plate(4.47,a,.22,.135,.62,.32,4)
  plate(4.47,a,.41,.026,.59,.021,4,2.)
  plate(4.97,a,.07,.045,j%4===0?1.23:.5,.13,4,.16)
  plate(5.01,a+.013,.04,.012,.48,.037,4,1.5)
  plate(4.96,a,-.1,.21,.29,.22,4,0,Math.PI/4)
 }
 const geo=new T.BoxGeometry(),attrs=items.flatMap(i=>i.slice(1))
 geo.setAttribute('lane',new T.InstancedBufferAttribute(new Float32Array(attrs),3))
 const mat=new T.ShaderMaterial({defines:{INST:1},uniforms:u,vertexShader:metalVS,fragmentShader:metalFS})
 const rim=new T.InstancedMesh(geo,mat,items.length)
 items.forEach(([m],i)=>rim.setMatrixAt(i,m))
 rim.frustumCulled=false
 root.add(rim)
}
function filaments(root,u){
 const arr=[]
 function wire(path,r,k,seed){
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(path),r>.03?62:38,r,r>.042?9:5,false)
  const p=geo.attributes.uv,n=p.count,l=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    l[i*3]=k;l[i*3+1]=seed;l[i*3+2]=p.getX(i)
  }
  geo.setAttribute('lane',new T.BufferAttribute(l,3))
  arr.push(geo)
 }
 for(const f of [-1,1]){
  for(let j=0;j<10;j++){
    const a=range(.1,2.35),d=range(-1.5,1.9)
    const far=range(6.8,11), y=range(-3.4,5.6)
    const path=[
     [.39,a,-1.94],[2.11,a+.23,-1.37],[2.82,a+d*.33,-.4],[3.75,a+d*.9,-.64],[5.6,a+d*1.23,-1.15],[far,y,-1.95],[16.,y+.9,-2.]
    ]
    if(j<3)path.splice(1,6,[2.24,.21+j*.39,-.55],[2.5,-1.83+j*.5,.1],[3.18,-3.32+j*.3,.32],[4.18,-3.88+j*.43,.44],[6.31,-2.12+j*.74,-1.6],[11,1.28,-2.2])
    if(j>=8)path.splice(0,7,[.62,2.38,-1.31],[1.5,3.18,-1.2],[2.96,3.34,-.87],[4.72,2.57,-.92],[6.36,2.62,-1.74],[8,5.5,-2.])
    for(let i=0;i<8;i++){
      const q=random(),v=range(-.23,.23),z=range(-.31,.31)
      const pts=path.map(([x,y,z0],l)=>new V((x+range(-.11,.11))*f,y+v+range(-.08,.08),z0+z+range(-.12,.12)))
      wire(pts,i===0?range(.034,.073):range(.004,.018),i===1?1:i===2?2:0,q)
    }
  }
  for(let j=0;j<19;j++){
    const x=range(.45,1.51),z=range(-.63,.24),w=range(.46,3.3)
    wire([[x,-.36,-1.96],[x*.97,-1.55,z-1.8],[x*.86,-2.45,z-1.35],[x*.72+w*.28,-3.5,z],[x*.89+w,-4.78,z+.42],[x+w*1.86,-6.66,z+1.1]].map(([x,y,z])=>new V(x*f,y,z)),j%6===1?.012:range(.012,.081),j%6===1?1:0,random())
  }
 }
 const mesh=new T.Mesh(mergeGeometries(arr),new T.ShaderMaterial({uniforms:u,vertexShader:metalVS,fragmentShader:metalFS}))
 mesh.frustumCulled=false
 root.add(mesh)
}
function inscriptions(halo,u){
 const atlas=document.createElement('canvas')
 atlas.width=8192;atlas.height=100
 const ctx=atlas.getContext('2d')
 ctx.fillStyle='white'
 ctx.textAlign='center';ctx.textBaseline='middle'
 const words=['永夜','霊光','空蝉','覚醒','祈願','輪廻','無限','神域','虚空','光輪','幻影','神経','静寂','記憶','魂魄','降臨']
 words.forEach((word,i)=>{
  ctx.font='500 68px "Hiragino Mincho ProN", "Songti TC", serif'
  ctx.fillText(word[0],i*512+56,53)
  ctx.fillText(word[1],i*512+148,53)
  for(let j=0;j<14;j++){
    const h=j%4===0?60:12+random()*19
    ctx.fillRect(i*512+216+j*17,50-h/2,j%3===0?7:3,h)
  }
 })
 const type=new T.CanvasTexture(atlas)
 type.anisotropy=4
 const geo=new T.RingGeometry(3.59,3.80,384,1)
 const uv=geo.attributes.uv
 for(let j=0;j<=384;j++){uv.setXY(j,1-j/384,0);uv.setXY(j+385,1-j/384,1)}
 const ring=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{...u,type:{value:type}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D type;uniform float t,w,up,hit,pairing;void main(){float d=texture2D(type,v).a;float flow=pow(.5+.5*cos(v.x*31.416-t*2.),7.);gl_FragColor=vec4(vec3(.58,.81,1.)*d*(.55+w*.62+flow+hit*2.)*(1.-pairing)*(1.-smoothstep(.0,.5,up)),1.);}'
 }))
 ring.position.z=.39;halo.add(ring)
 return ring
}
export function createArmature(scene,art){
 const u={detail:{value:art.nexus},aim:{value:new T.Vector2(0,1)}}
 for(let k of ['pairing','t','w','o','q','b','up','jolt','pulse','hit'])u[k]={value:0}
 const root=new T.Group(), halo=new T.Group(),silk=new T.Group()
 scene.add(root);root.add(halo,silk)
 halo.position.set(0,.18,-2.32)
 aureole(halo,u);filaments(silk,u)
 const rotating=inscriptions(halo,u)
 return s=>{
  const {t,awake:a,overload:o}=s
  root.visible=s.transcend<.84
  root.scale.setScalar(1.-.82*s.transcend)
  silk.position.z=-.28-.82*a-1.65*s.binary
  halo.position.z=-2.32-s.binary*1.7
  rotating.rotation.z=-t*.041-s.jolt*.6-.77*a-.62*o
  rotating.scale.setScalar(1.-s.charge*.09+s.blast*.1)
  rotating.material.uniforms.pairing.value=s.binary
  halo.rotation.set(.1*Math.sin(t*.32)+.16*a+.29*o,.09*Math.cos(t*.27)+Math.sin(t*.37)*.074+.23*o*Math.sin(t*.66),.015*t)
  silk.position.y=Math.sin(t*1.11)*.047
  u.aim.value.set(s.hx,s.hy).normalize()
  for(const [k,v] of Object.entries({t,w:a,o,pairing:s.binary,q:s.charge,b:s.blast,up:s.transcend,jolt:s.jolt,pulse:s.pulse,hit:s.hit}))u[k].value=v
 }
}
