import * as T from 'three'

export const {lerp}=T.MathUtils
export const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const noise=`
 uniform float time,travel,aspect,echo,age,touch;
 uniform vec2 cursor;
 uniform sampler2D field;
 float grain(vec2 p){return texture2D(field,p/256.).r;}
 float fbm(vec2 p){
   return grain(p)*.51+grain(p*2.06)*.27+grain(p*4.14)*.145+grain(p*8.38)*.075;
 }
 mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`
export function atmosphere(u,frag){
 const sky=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:noise+'varying vec3 dir;\n'+frag}))
 sky.frustumCulled=false;sky.renderOrder=20
 return sky
}
export function batch(geometry,n,attributes,uniforms,vertex,fragment,extra={}){
 const g=new T.InstancedBufferGeometry()
 g.index=geometry.index
 g.attributes={...geometry.attributes}
 g.instanceCount=n
 for(const [key,list] of Object.entries(attributes)){
   g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(list),list.length/n))
 }
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:noise+vertex,fragmentShader:noise+fragment,...extra}))
 m.frustumCulled=false
 return m
}

export function motes(u,n,seed=121){
 const rand=random(seed)
 let a=[],b=[]
 for(let i=0;i<n;i++){
  a.push(rand(),rand(),rand(),rand())
  b.push(rand(),rand(),rand(),rand())
 }
 const m=batch(new T.PlaneGeometry(2,2),n,{seed:a,life:b},u,`
 attribute vec4 seed,life;
 varying vec2 st;varying vec3 tint;varying float bubble;
 void main(){
  st=position.xy;
  float phase=time*.12+seed.x*22.;
  float t=fract(seed.y+time*(.007+.023*life.x));
  // Wrap a deep cloud in world space as the lens travels.
  vec3 p=vec3(seed.x*44.-22.,t*36.-7.,cameraPosition.z-mod(seed.z*38.+cameraPosition.z,38.));
  p+=vec3(sin(phase),.24*sin(phase*2.),.54*cos(phase*3.));
  vec4 v=viewMatrix*vec4(p,1.);
  float z=-v.z;
  float size=.003+.024*seed.w*seed.w;
  bubble=step(.936,life.z)*(1.-smoothstep(1.44,1.72,travel));
  size*=1.+bubble*1.5;
  vec2 flow=(projectionMatrix*v).xy/max(z,.1)-cursor;
  float d=length(flow);
  v.xy+=touch*flow*(1.-smoothstep(.01,.59,d))*.29;
  v.xy+=st*size*(1.+echo*life.w);
  tint=mix(vec3(.14,.64,.91),vec3(1.,.17,.093),step(.83,life.w)*smoothstep(1.5,1.9,travel));
  tint*=smoothstep(.3,1.8,z)*(1.-smoothstep(13.,37.,z))*smoothstep(.01,.12,t)*(1.-smoothstep(.87,1.,t))*(.31+life.w+echo)*(.66+.32*sin(phase*2.));
  gl_Position=projectionMatrix*v;
 }`,`
 varying vec2 st;varying vec3 tint;varying float bubble;
 void main(){
   float d=length(st);
   float v=mix(1.-smoothstep(.17,.99,d),exp(-abs(d-.71)*11.)*(.47+.45*st.y),bubble);
   gl_FragColor=vec4(tint*v,1.);
 }`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false,forceSinglePass:true})
 m.renderOrder=4
 return m
}
export function volume(u,env,sea=null){
 const scene=new T.Scene()
 scene.environment=env
 const camera=new T.PerspectiveCamera(42,1,.05,650),mirror=camera.clone()
 if(sea)scene.add(sea.mesh)
 function pose(position,aim,angle,roll,focus){
  camera.fov=angle;camera.aspect=u.aspect.value;camera.updateProjectionMatrix()
  camera.position.copy(position);camera.lookAt(aim);camera.rotateZ(roll)
  if(sea){
   mirror.fov=angle;mirror.aspect=camera.aspect;mirror.updateProjectionMatrix()
   mirror.position.copy(position);mirror.position.y*=-1
   mirror.lookAt(aim.x,-aim.y,aim.z);mirror.rotateZ(-roll)
  }
  camera.updateMatrixWorld()
  u.focus.value=focus
 }
 return {scene,camera,mirror,water:sea?.mesh,ring:sea?.ring,pose}
}
