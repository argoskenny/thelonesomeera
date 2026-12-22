import * as T from 'three'

const vert=`varying vec2 v;
 void main(){
   v=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
// Rolling eddies, driven by a shared turbulent field. The outer shell cools
// into dark smoke while the inner edge stays bright for a fraction of a second.
const turbulence=`varying vec2 v;
 uniform float age,seed;
 float hash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),d=fract(p);
   d=d*d*(3.-2.*d);
   return mix(mix(hash(i),hash(i+vec2(1,0)),d.x),
     mix(hash(i+vec2(0,1)),hash(i+vec2(1)),d.x),d.y);
 }
 float field(vec2 p){
   mat2 turn=mat2(1.59,1.32,-1.32,1.59);
   float t=.51*noise(p);
   p=turn*p;t+=.255*noise(p);
   p=turn*p;t+=.134*noise(p);
   p=turn*p;t+=.067*noise(p);
   p=turn*p;t+=.034*noise(p);
   return t;
 }
 vec3 ramp(float heat){
   vec3 c=mix(vec3(.032,.019,.018),vec3(1.1,.061,.002),smoothstep(.08,.39,heat));
   c=mix(c,vec3(5.,1.07,.03),smoothstep(.39,.67,heat));
   return mix(c,vec3(10.,6.3,1.52),smoothstep(.67,.96,heat));
 }`
const burst=turbulence+`
 void main(){
   vec2 p=v*2.-1.;
   float r=length(p);
   if(r>.99)discard;
   vec2 q=p*2.43+vec2(seed,-age*1.83);
   float f=field(q+p*(.41-age)*2.);
   float d=field(q*1.98+vec2(f,f-age*.72)*2.54);
   float edge=r+.55*(f-.5)+.4*(d-.5);
   float burn=1.19-edge*.65-age*.83+(.46-d)*1.24;
   float alpha=(1.-smoothstep(.62,.81,edge))*(1.-smoothstep(.81,.99,r));
   vec3 c=ramp(burn)+vec3(1.,.55,.2)*max(0.,.19-age)*11.;
   gl_FragColor=vec4(c,alpha*(1.-smoothstep(.63,1.26,age)));
 }`
const jet=turbulence+`
 void main(){
   vec2 p=vec2(v.x*12.+seed,v.y*2.-age*5.);
   float h=field(p+vec2(0.,field(p*.65)*2.6))*.96+.14-v.y;
   float mask=smoothstep(.0,.2,h)*smoothstep(0.,.065,min(v.x,1.-v.x))*(1.-smoothstep(.81,.99,v.y));
   gl_FragColor=vec4(ramp(h*1.4+.29),mask*.93);
 }`
function sheet(fragmentShader){
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{age:{value:0},seed:{value:0}},vertexShader:vert,fragmentShader})
 material.forceSinglePass=true
 return new T.Mesh(new T.PlaneGeometry(),material)
}
function grating(){
 const g=new T.Group()
 const grate=new T.Mesh(new T.BoxGeometry(1,.06,1.17),new T.MeshStandardMaterial({color:0x282429,metalness:.6}))
 const stripe=new T.MeshBasicMaterial({color:new T.Color(4,.65,.03)})
 g.add(grate)
 const strips=new T.InstancedMesh(new T.BoxGeometry(1,.028,.075),stripe,5)
 for(let j=0;j<5;j++)strips.setMatrixAt(j,new T.Matrix4().makeTranslation(0,.045,(j-2)*.241))
 g.add(strips)
 const fire=sheet(jet)
 g.add(fire)
 const ribs=new T.InstancedMesh(new T.BoxGeometry(.017,.04,1.17),grate.material,15)
 for(let j=-7;j<=7;j++)ribs.setMatrixAt(j+7,new T.Matrix4().makeTranslation(j/15,.066,0))
 g.add(ribs)
 const pulse=new T.Mesh(new T.RingGeometry(.925,1,52),stripe)
 pulse.rotation.x=-Math.PI*.5
 pulse.position.y=.105;g.add(pulse)
 return {group:g,step(f,t){
   g.position.set(f.x,f.y+.055,-f.s);g.scale.x=f.w
   const h=f.fired?1.52:.29+.07*Math.cos(15*t)
   fire.position.y=h*.49+.08;fire.scale.y=h
   fire.material.uniforms.age.value=t
   stripe.color.setRGB(5+2*Math.sin(t*17),f.fired?.19:.83,.038)
   const a=f.age%1,d=f.fired?.35+f.age*3:3.4-a*3.2
   pulse.scale.set(d/f.w,d,1)
   pulse.visible=f.fired?f.boss&&d<7:true
 }}
}
export function createRuptures(scene,material){
 const root=new T.Group(),bank=grating()
 root.add(bank.group);scene.add(root);root.visible=false
 const pool=Array.from({length:32},()=>{
   const node=sheet(burst)
   root.add(node);node.visible=false
   return {node,at:-99}
 })
 let next=0
 function explode(e,t){
   for(let n=0;n<5;n++){
     const p=pool[next++%pool.length]
     p.at=t+n*.036
     p.size=e.size*(n===0?4.85:2.9)
     p.x=e.x+e.size*Math.sin(n*7.6)*1.28;p.z=-e.s+e.size*Math.sin(n*13.3)*.93
     p.y=e.y+e.size*(1-Math.cos(n*1.71))*.81
     p.node.material.uniforms.seed.value=(next*1.236)%73
     p.angle=n*1.7
   }
 }
 function update(g,t,menu,cam){
   root.visible=(g.level===3||g.p.win)&&!menu
   if(!root.visible)return
   const f=g.rifts.find(v=>v.age>=0&&Math.abs(v.s-g.p.s)<24)
   bank.group.visible=!!f
   if(f)bank.step(f,t)
   for(const p of pool){
    const a=t-p.at,m=p.node
    m.visible=a>=0&&a<1.27&&Math.abs(p.z+g.p.s)<50
    if(!m.visible)continue
    m.position.set(p.x,p.y+a*(2.9+a*1.4),p.z)
    // Avoid clipping a fireball into the lens during a lateral dodge.
    const distance=cam.position.distanceTo(m.position)
    const fade=T.MathUtils.smoothstep(distance,1.6,4.8)
    m.scale.setScalar(p.size*(.15+.94*(1-Math.exp(-a*8))+.16*a)*fade)
    m.quaternion.copy(cam.quaternion);m.rotateZ(p.angle+a*.23)
    m.material.uniforms.age.value=a
   }
 }
 return {explode,update,clear:()=>{for(const p of pool)p.at=-99}}
}
