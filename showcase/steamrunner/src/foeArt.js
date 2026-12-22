import * as T from 'three'
import {cyan,crimson} from './actorForge.js'
import {wasp,sentry,ram,bobbin} from './foeModels.js'

// Both discharge and sign travel with the weapon. The bright chevrons are
// part of the field itself, pointing up to jump, down to slide.
const vertexShader=`
 varying vec2 st;
 void main(){
   st=uv-.5;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const wire=`
 uniform vec4 clock;
 varying vec2 st;
 float hash(float p){return fract(sin(p)*7328.32);}
 float grain(float x,float t){
   x*=8.;
   float n=floor(x)+floor(t*14.)*4.;
   return mix(hash(n),hash(n+1.),fract(x))-.5;
 }
 float arc(float distance){
   float d=abs(distance);
   return .51*exp(-d*7.)+1.74*exp(-d*34.)+1.91*(1.-smoothstep(.008,.024,d));
 }
 void main(){
   float time=clock.x,amp=clock.y,dir=clock.z,x=st.x*clock.w;
   float y=st.y*2.64;
   float noise=grain(x,time)*.11+grain(x*.29,time)*.18;
   float h=y*dir-(dir>0.?0.:.457);
   float f=arc(h-noise*.35)+arc(h+.11*sin(time*22.+x*3.)+.66*noise)*.41;
   if(dir<0.)f+=arc(y-.49+.26*noise)*.77+.13*(1.-smoothstep(.38,.53,abs(y)));
   float phase=fract(st.x*(clock.w>12.?5.:3.)+.5)-.5;
   // Paired arrows stay within the hazardous band for the upper arc.
   float offset=h+.63*abs(phase*2.7)-(dir>0.?.81:-.221);
   float marker=(1.-smoothstep(.48,.52,abs(phase*2.7)))*
     (1.-smoothstep(.039,.074,min(abs(offset),abs(offset+.224))));
   vec3 hue=dir>0.?vec3(.026,.81,1.56):vec3(1.64,.037,.005);
   float pulse=1.+.16*sin(time*14.+x);
   vec3 kick=vec3(.84,.78,.64)*max(0.,f-2.)*.32;
   vec3 light=hue*(f*pulse+marker*2.)+kick+marker*vec3(1.44,1.29,.97);
   gl_FragColor=vec4(light,amp*(1.-smoothstep(.47,.5,abs(st.x))));
 }`

const lane=`
 varying vec2 st;
 uniform vec4 clock;
 void main(){
   float t=clock.x,amp=clock.y;
   float x=abs(st.x)*2.;
   float side=1.-smoothstep(.02,.041,abs(x-.951));
   float shape=1.-smoothstep(.044,.091,abs(fract(st.y*7.-x*.32+t*2.5)-.5));
   float fade=1.-smoothstep(.33,.5,abs(st.y));
   float pulse=.7+.24*sin(13.*t);
   gl_FragColor=vec4(vec3(2.81,.285,.008),amp*fade*(pulse*(.122+.57*shape)+side));
 }`

const glimmer=`
 varying vec2 st;
 uniform vec4 clock;
 void main(){
   float d=length(st*vec2(1.,1.74));
   float flare=exp(-d*11.)+exp(-length(st*vec2(7.,135.)))*.55;
   vec3 tint=clock.z>0.?vec3(.031,.55,.95):vec3(1.,.074,.01);
   gl_FragColor=vec4(tint,flare*clock.y*1.53);
 }`
// Waste steam curls from each furnace as the ram lowers its head.
const exhaust=`
 varying vec2 st;
 uniform vec4 clock;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.73,32.11)))*1359.75);}
 float noise(vec2 p){
   vec2 b=floor(p),q=fract(p);
   q=q*q*(3.-2.*q);
   return mix(mix(hash(b),hash(b+vec2(1.,0.)),q.x),
     mix(hash(b+vec2(0.,1.)),hash(b+vec2(1.)),q.x),q.y);
 }
 void main(){
   float t=clock.x,h=st.y+.5;
   vec2 p=vec2(st.x*7.,h*4.-t*4.7);
   float n=noise(p)+.5*noise(p*2.)+.25*noise(p*4.);
   float edge=abs(abs(st.x)-.2008+(n-.79)*(.036+.17*h));
   float density=(1.-smoothstep(0.,.056+.22*h,edge))*(1.-h)*(1.-h)*n;
   gl_FragColor=vec4(mix(vec3(2.1,.44,.07),vec3(.5,.69,.77),smoothstep(0.,.13,h)),density*clock.y*.72);
 }`
function sheet(parent,fragmentShader,clock){
  const mesh=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,uniforms:{clock:{value:clock}}
  }))
  mesh.renderOrder=7;parent.add(mesh)
  return mesh
}
function company(scene,build){
  const group=new T.Group()
  scene.add(group);group.visible=false
  const {shell,update,body}=build()
  group.add(shell)
  const clock=new T.Vector4()
  const charge=build===ram,low=build===wasp
  const field=sheet(group,charge?lane:wire,clock)
  const halo=sheet(group,glimmer,clock)
  halo.scale.set(charge?2.2:3.4,1.39,1)
  const node=charge?null:bobbin(low?cyan:crimson)
  if(node)group.add(node)
  if(charge){
    const smoke=sheet(body,exhaust,clock)
    smoke.scale.set(2.4,1.76,1)
    smoke.position.set(0,2.048,-.993)
    smoke.rotation.x=-.35
  }
  return {group,pose(f,t,quality){
    group.visible=true
    group.position.set(f.x,f.y,-f.z)
    update(f,t)
    const width=f.w+1.56
    const power=(.23+.77*f.load)*(1-f.decay)
    clock.set(t,power,low?1:-1,width)
    field.visible=f.age>=0&&!f.spent&&!f.hit
    halo.visible=quality>0
    if(charge){
      const span=Math.max(.001,f.z-f.s+12)
      field.scale.set(3.39,span,1)
      field.rotation.x=-Math.PI/2
      field.position.set(0,.095,.5*span)
      halo.position.set(0,body.position.y+.102,1.411)
      // Once it has passed a waiting runner, the brake carries it over
      // the edge. Players who outpaced it see it charge away behind them.
      const brake=f.retreat===1?f.decay:0
      const skid=f.recoil*(2-f.recoil)
      shell.position.x=f.side*(brake*(f.w*.5+1.4)+skid*2.84)
      shell.rotation.y=f.side*(1.12*brake+.82*skid)
      shell.rotation.z=-f.side*.36*Math.sin(f.recoil*Math.PI)
      shell.position.y=-Math.pow(Math.max(0,brake-.63),2)*8.7
    }else{
      const high=low?.672:1.721
      field.scale.set(width,2.64,1)
      field.position.set(0,high,.012)
      node.position.set(-f.side*width*.5,high+.06*Math.sin(t*4)*(1-f.load),0)
      node.rotation.y=t*2.5
      halo.position.copy(shell.position)
      halo.position.z+=1.06
    }
  }}
}

export function createFoeArt(scene){
  // Stations of the same type are at least 155 m apart, so a single rig
  // for each machine covers the entire live window without per-frame clones.
  const pool={wasp:company(scene,wasp),sentry:company(scene,sentry),ram:company(scene,ram)}
  const models=Object.values(pool)
  return {update(g,t,menu,quality){
    for(const {group} of models)group.visible=false
    if(g.level===1||menu||g.p.win||g.p.dead)return
    for(const f of g.foes){
      if(f.s-g.p.s>66||g.p.s-f.s>30||f.decay>=1)continue
      pool[f.type].pose(f,t,quality)
    }
  }}
}
