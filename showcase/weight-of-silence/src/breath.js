import * as T from 'three'
import {volume,atmosphere,batch,ease,vec,random} from './elements.js'
import {flakes} from './tide.js'
import {createTree} from './tree.js'
import {ocean} from './atmosphere.js'

function birds(u){
 const r=random(292),seed=[],cycle=[]
 const n=410
 for(let i=0;i<n;i++){seed.push(r(),r(),r(),r());cycle.push(r(),r(),r(),r())}
 const mesh=new T.BufferGeometry(),verts=[],indices=[]
 for(let sign of [-1,1]){
  let k=verts.length/3
  for(const [z,x,x2,y] of [[0,-.19,.14,.0],[.17,-.16,.18,.025],[.43,-.18,.12,.08],[.65,-.06,.146,.09],[.93,.136,.23,.12],[1.15,.32,.32,.14]]){
   verts.push(x,y,z*sign,x2,y,z*sign)
   if(z>0)indices.push(k-2,k-1,k,k-1,k+1,k)
   k+=2
  }
 }
 let k=verts.length/3
 verts.push(-.52,.05,0,-.07,.111,0,-.07,-.108,0,.31,0.,0.,.53,.06,-.127,.53,.06,.127,-.1,0.,-.082,-.1,0.,.082)
 for(let i of [6,7])indices.push(k,k+1,k+i,k,k+2,k+i,k+i,k+1,k+3,k+i,k+2,k+3)
 indices.push(k+3,k+4,k+5)
 mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 mesh.setIndex(indices)
 return batch(mesh,n,{seed,cycle},u,`
 attribute vec4 seed,cycle;varying vec3 tint;
 void main(){
  float t=time*.012;
  float f=fract(seed.x+t*(.51+.34*cycle.x));
  float a=6.28*f;
  float v=sin(time*.91+seed.z*30.);
  float lift=smoothstep(2.57,2.97,travel);
  vec3 p=vec3(33.-f*76.,9.75+4.8*sin(a*1.69+1.)+5.*seed.y+v*.39,-7.-22.*seed.w+3.*cos(a*3.));
  if(cycle.z>.32){
    float fly=clamp((travel-2.708)*4.35+seed.z*.24-.12+echo*.94,0.,1.);
    if(travel>2.97)fly=1.;
    if(age<5.6)fly=clamp(age*(.213+.10*cycle.y)-seed.z*.19,0.,1.);
    float release=1.-pow(1.-fly,2.);
    vec3 site=vec3(10.*(seed.x-.5),5.8+2.34*seed.y,5.*(seed.z-.5));
    p=mix(site,vec3(21.-seed.x*46.,9.5+seed.x*7.+9.*seed.y+2.*sin(seed.x*7.+time*.24),-6.-11.*cycle.y),release);
    p.y+=v*.22+echo*seed.x*.81;
    lift=smoothstep(0.,.09,fly);
    lift*=1.-smoothstep(.73,1.,fly);
  }
  vec3 q=position;
  float wing=abs(q.z);
  float flap=sin(time*(3.7+1.7*cycle.y)+seed.x*32.-wing*1.14);
  q.y+=flap*wing*(.44+.43*seed.y);
  q.z*=1.-flap*flap*.33;
  q.yz=rotate(.58*cos(3.*a+v))*q.yz;
  q.xz=rotate(.7+.8*cos(a+seed.x))*q.xz;
  q*=lift*(.094+.28*cycle.x*cycle.x);
  tint=mix(vec3(.033,.04,.058),vec3(.38,.41,.45),seed.w*.59);
  if(cycle.z>.32)tint=mix(vec3(.026,.013,.017),vec3(.99,.76,.63),.36+.45*flap);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);
 }`,`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`)
}
export function breath(u,env){
 const sea=ocean({...u,other:{value:0}})
 const act=volume(u,env,sea)
 const {scene}=act
 scene.environmentIntensity=.41
 const tree=createTree(u)
 const sun=new T.DirectionalLight(0xffdda9,3.24)
 sun.position.set(-6,8,-6)
 const fill=new T.DirectionalLight(0xfde6ce,1.16)
 fill.position.set(-8,5,3)
 const dome=new T.HemisphereLight(0xe6efff,0x9cb6be,.82)
 const sky=atmosphere(u,`
 uniform sampler2D dawn;
 void main(){
  vec3 rd=normalize(dir);
  vec2 p=vec2(atan(rd.x,-rd.z),asin(rd.y));
  p.x*=1.+1.07*(1.-smoothstep(.45,1.1,aspect));
  float t=time*.007;
  vec2 st=vec2(.5+p.x*.88+.008*sin(t),p.y*1.68+.088);
  float cloud=fbm(p*14.+vec2(t*1.25,-.63));
  st+=.0032*(cloud-.5);
  vec3 col=texture2D(dawn,1.-abs(mod(st,2.)-1.)).rgb;
  float glow=length(p-vec2(-.274,.112));
  col*=vec3(.47,.59,.73)*(.57+.68*smoothstep(.46,.93,col.r));
  col*=1.-.43*smoothstep(.08,.41,p.y);
  col+=vec3(1.28,.68,.32)*exp(-glow*10.)+vec3(2.9,2.35,1.4)*exp(-glow*67.);
  float bank=fbm(p*vec2(5.,44.)+vec2(-t*.74,t*.3));
  float fog=1.-smoothstep(-.025,.081,abs(p.y)+.053*(bank-.5));
  col=mix(col,vec3(.45,.545,.608)*(.63+.69*bank),fog);
  gl_FragColor=vec4(col,1.);
 }`)
 scene.add(tree.group,sky,sun,fill,dome,birds(u),flakes(u,true))
 function update(p,t,x,y,r,pulse){
  let arrival=ease(2.46,2.98,p)
  let bloom=ease(2.575,2.903,p)
  const mobile=1.-ease(.46,1.12,r)
  const z=34.-11.2*arrival+mobile*29.
  const position=vec((1.-arrival)*8.+1.24*x+.35*Math.sin(t*.14),1.52+5.6*(1.-arrival)+.28*y+.086*Math.sin(t*.44),z)
  const target=vec(.12+x*.23,4.05+.51*(1.-arrival)+.15*y,0)
  act.pose(position,target,38+4.*mobile,.017*(1.-arrival),z)
  tree.group.rotation.y=-.43*(1.-arrival)-.057+.03*x
  tree.update(t,Math.min(1.,bloom+pulse*.76),pulse,x)
 }
 return {...act,update}
}
