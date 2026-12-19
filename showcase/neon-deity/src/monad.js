import * as T from 'three'

// All leaves share one continuous, reversible morph. Each hemicrystal owns
// one half of every whorl, so their trajectories persist after fission.
const shader=`
uniform float t,bloom,split,breakup,sink,charge,blast,tap,jolt,beat,presence,H;
uniform vec2 follow,impact;
mat2 rotate2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 orbit(float h){
 float phase=.34+.21*sin(t*.31)+.32*follow.y;
 vec3 p=vec3(h*(3.31+.26*cos(t*.87)),0.,.5*h*sin(t*.5));
 p.xy=rotate2(-phase)*p.xy;
 return p*split*(1.-.49*charge);
}
vec3 light(float h,float x){
 vec3 ice=vec3(.018,.79,1.32),rose=vec3(1.4,.009,.35);
 vec3 color=mix(ice,rose,smoothstep(-1.35,1.35,x));
 color=mix(color,vec3(.017,1.08,.81),bloom*.87);
 color=mix(color,mix(ice,rose,h*.5+.5),split);
 return mix(color,vec3(1.32,.017,.042),breakup);
}`
const leavesVS=shader+`
attribute vec4 family;
varying vec3 P,diode;
varying vec4 id;
varying vec2 st;
void main(){
 float u=uv.y, w=uv.x*2.-1.;
 float h=family.x, rank=family.y, i=family.z, rnd=family.w;
 float sliver=step(2.5,rank);
 float lengthScale=1.-rank*.128+.086*cos(i*3.14159);
 float a=i*6.283185/14.+.13*rank;
 float pulse=sin(t*.87+u*2.1);
 // A vertically cut, hollow obsidian bipyramid.
 float twist=rank*.23+u*(.46+rank*.13)+.27*sin(t*.38+rank)+.63*sin(jolt*.5);
 float rad=(1.97-.39*rank)*pow(1.-u,.87)+.14+.11*sin(3.*u);
 rad+=.052*pulse+.06*cos(i*3.14159)+.39*sliver;
 float W=.158*(1.-.82*sliver)*rad*(.61+.39*sin(3.14159*u));
 float gap=pow(max(0.,cos(a+twist)),6.);
 float rise=gap*(1.87+.38*presence)+.13+.65*rnd;
 rad*=.9+.31*sin(u*3.14159);
 rad*=1.-.30*gap;
 float keel=.081*(1.-abs(w))+.008*cos(w*24.);
 vec3 closed=vec3(W*w,h*(u*(3.5-.32*rank)+(1.-u)*(rise+.14*abs(w))+.36*sliver),rad+keel);
 closed.xz=rotate2(a+twist)*closed.xz;
 // Blossom. The same machined spine unfurls into a helicoid.
 float petalAngle=a+.221*h+.52*u-.69*rank+.16*sin(t*.47+u*2.);
 float lp=.14+.86*pow(max(.0,sin(3.14159*u)),.74);
 float wide=(.395-.067*rank)*lp*(1.-sliver*.86);
 vec3 petal=vec3(.48+(3.13-.44*rank)*u*lengthScale,wide*w,0.);
 petal.z=h*(.16+.47*sin(5.31*u+.23*rank)+.12*rank)+.29*cos(5.1*u)+keel;
 petal.yz=rotate2(.47*h+1.02*sin(3.*u+.37*t))*petal.yz;
 petal.xy=rotate2(petalAngle)*petal.xy;
 vec3 petal2=vec3((.49+u*(2.24-.29*rank))*lengthScale,.94*wide*w,.1);
 petal2.z+=.56*cos(4.*u+rank*.8+t*.48)+keel;
 petal2.xy=rotate2(a-1.34*u+.53*rank)*petal2.xy;
 petal2.yz=rotate2(.43*h+.25*sin(.36*t))*petal2.yz;
 petal=mix(petal,petal2,split);
 // Independent rotation is evaluated before morphing the whorls.
 petal.xy=rotate2(h*(jolt*.67+2.01*split+.2*t*(1.-.25*rank)))*petal.xy;
 vec3 p=mix(closed,petal,bloom);
 float arc=4.*bloom*(1.-bloom);
 p.xy+=arc*vec2(cos(petalAngle),sin(petalAngle))*(.47+.82*u);
 p.z+=arc*h*.56*sin(u*3.14159);
 p+=orbit(h);
 p.xy*=1.-charge*.22+blast*.21;
 p.z+=presence*.37*sin(i*2.72+u*5.-t);
 p+=normalize(p+.0001)*tap*.38*smoothstep(.5,1.,dot(normalize(p.xy+.0001),impact));
 // The plates invert and form a corona of radial needles at collision.
 vec3 lance=vec3(.69+(.65+3.*rnd)*u,w*wide*.24,h*(.29+1.01*sin(3.*u+i)));
 lance.xy=rotate2(a+h*.12+.25*rank+2.*u*u*.23+.11*t)*lance.xy;
 p=mix(p,lance,breakup);
 p.xy=rotate2(sink*3.1+blast*.25)*p.xy;
 p*=(1.-sink);
 id=family;
 diode=light(h,p.x);
 P=(modelMatrix*vec4(p,1.)).xyz;
 st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const leavesFS=shader+`
uniform sampler2D engrave;
varying vec3 P,diode;
varying vec4 id;
varying vec2 st;
void main(){
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 vec3 V=normalize(cameraPosition-P),R=reflect(-V,N);
 float F=pow(1.-abs(dot(N,V)),3.);
 float u=st.y,x=st.x,z=id.y,k=id.z;
 vec3 plate=texture2D(engrave,st*vec2(.26,1.4)+id.w).rgb;
 float edge=min(x,1.-x);
 float etch=1.-smoothstep(.005,.013,abs(edge-.081));
 float bevel=1.-smoothstep(.008,.029,edge);
 float fold=1.-smoothstep(.002,.015,abs(x-.5));
 float band=fract((u+id.w)*24.);
 float row=step(.93,band);
 float circuit=smoothstep(.32,.48,edge)+(1.-smoothstep(.061,.085,edge));
 // Brushed graphite with strip reflections, iridescent facing and micro-etch.
 vec3 irid=.57+.43*cos(7.1*dot(N,V)+vec3(1.2,2.9,4.7)+z+u);
 float rect=pow(abs(sin(8.*R.y+R.x*2.1+t*.24)),30.);
 float strip=pow(abs(dot(R,normalize(vec3(.81,.45,.25)))),16.);
 float mirror=rect*.25+strip*.51+.022*abs(R.y);
 vec3 silver=vec3(.58,.76,.94);
 vec3 c=vec3(.002,.003,.007)+plate*(.095+.58*circuit)*(1.-.55*row);
 c+=mix(silver,diode,.49)*mirror*(.23+F+.62*plate);
 c+=irid*(.065*F+.033*mirror)+silver*(.14*bevel+.08*fold+.16*etch);
 float stripe=fract(.74*u-t*(.16+.11*bloom)+k*.085+z*.29);
 float current=exp(-stripe*23.);
 float strength=.30+.56*bloom+.25*beat+.94*charge+2.*blast+tap+current*2.;
 float stitch=(1.-smoothstep(.007,.022,abs(edge-.19)))*step(.22,band);
 float luminous=bevel*.82+etch*.23+stitch*.39+fold*.095;
 if(z>2.5)luminous+=.55;
 float rim=exp(-u*32.)+exp(-(1.-u)*13.);
 c*=.62;
 c+=diode*(rim*.89+.46*bevel)*(.6+.3*beat);
 c+=mix(vec3(1.,.008,.08),diode,bloom)*pow(1.-u,3.)*(.17+.48*F+.48*current);
 c+=diode*(luminous*strength+.002+F*.021);
 c+=diode*current*(.24+presence*.56)*(.35+.65*plate);
 gl_FragColor=vec4(c*(1.-sink),1.);
}`
function blades(scene,uniforms){
 const base=new T.PlaneGeometry(1,1,12,52)
 const g=new T.InstancedBufferGeometry()
 g.index=base.index;g.attributes=base.attributes
 const data=[]
 for(const h of [-1,1])for(let k=0;k<4;k++)for(let i=0;i<14;i++){
  data.push(h,k,i,.5+.5*Math.cos(i*36.53+k*48.6+h*.26))
 }
 g.setAttribute('family',new T.InstancedBufferAttribute(new Float32Array(data),4))
 g.instanceCount=data.length/4
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:leavesVS,fragmentShader:leavesFS,side:T.DoubleSide}))
 m.frustumCulled=false;scene.add(m)
}
// A luminous inner mineral. Its nested facets, suspended dust and etching
// are seen through the moving aperture, with a glint along the long axis.
const heartVS=shader+`
uniform float h;
varying vec3 P,Q,diode;
void main(){
 vec3 p=position;
 p.xz=rotate2(h*(.52+.22*sin(t*.54))+.23*sin(jolt))*p.xz;
 float aspect=mix(2.14,1.57,bloom);
 p*=vec3(1.,aspect,1.)*(.864-.26*split+breakup*.09);
 p.z+=mix(1.28,1.06,bloom);
 p+=orbit(h);
 p.xy*=1.-charge*.22+blast*.21;
 p*=1.-sink;
 Q=position;
 P=(modelMatrix*vec4(p,1.)).xyz;
 diode=mix(vec3(1.7,.009,.046),light(h,p.x),bloom);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const heartFS=shader+`
uniform sampler2D engrave;
 varying vec3 P,Q,diode;
 float lineLux(float d){return exp(-abs(d)*106.);}
 void main(){
 vec3 V=normalize(cameraPosition-P);
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 vec3 R=reflect(-V,N);
 vec3 U=abs(Q);
 float corner=min(U.x,min(U.y,U.z));
 float rim=pow(1.-abs(dot(V,N)),2.);
 vec3 plate=texture2D(engrave,vec2(Q.x,Q.y*.62)+.89+.22*R.xy).rgb;
 vec3 c=plate*(.095+.57*rim)*(.55+.36*diode);
 float contour=lineLux(corner)+.62*lineLux(corner-.044)+.38*lineLux(corner-.179);
 float head=pow(.5+.5*cos(8.*Q.y+t*2.),4.);
 float wires=0.;
 vec3 v=Q;
 for(int j=0;j<7;j++){
  v+=.055*sin(v.yzx*6.1+vec3(.46,.54,.39)*t);
  wires+=pow(.5+.5*sin(v.x*21.+v.z*7.+t),18.);
 }
 float axis=exp(-12.*length(Q.xy));
 float core=exp(-6.*length(Q.xy));
 c+=diode*(.008+.034*wires+.076*rim+contour*(.35+.7*head)+core*1.48);
 c+=vec3(1.)*(axis*1.48+head*contour*.24);
 gl_FragColor=vec4(c*(1.-sink),1.);
}`
const mistVS=shader+`
attribute vec4 seed;
varying vec3 col;
void main(){
 float h=sign(seed.x-.5),arm=floor(seed.y*29.);
 float a=arm*2.4, u=fract(seed.z+t*.05), r=seed.w;
 float v=fract(arm*.276)*2.-1.;
 vec3 p=vec3((.23+2.08*pow(1.-u,.77))*(.97+.22*r),h*(u*3.56+.06),0.);
 p.xz=rotate2(a+u*.42+.29*t)*p.xz;
 vec3 f=vec3(.3+u*(3.78+.31*v),.084*v*r,.59*sin(u*5.+a)*h);
 f.xy=rotate2(a+h*(.22*t+jolt*.5)+u*.96+v*.08*r)*f.xy;
 vec3 g=vec3(.28+u*2.38,.048*v*r,.28*cos(u*5.+a)*h);
 g.xy=rotate2(a-h*(.23*t+jolt*.32)-1.45*u+v*.11*r)*g.xy;
 g+=orbit(h);
 // A braided magnetic bridge forms between the two poles.
 if(arm<12.){
  float w=sin(u*3.14159);
  g=mix(orbit(-1.),orbit(1.),u);
  g.z+=.42;
  g.yz+=vec2(sin(7.*u+h*3.1415*.5+.58*t),cos(7.*u+h*3.1415*.5+.58*t))*.74*w;
  g.yz+=vec2(sin(10.*u+a+t),cos(10.*u+a+t))*(.17+r*.12)*w;
 }
 p=mix(p,f,bloom);
 p=mix(p,g,split);
 vec3 ray=vec3(.34+u*(5.+2.*v),(.1+.45*r)*v,sin(a+u*5.)*.86);
 ray.xy=rotate2(a+1.2*u*u+.21*t)*ray.xy;
 p=mix(p,ray,breakup);
 p.xy=rotate2(3.*sink)*p.xy;
 p.y*=1.-.69*sink;
 p.z*=1.-sink;
 p*=1.-charge*.29+.58*blast;
 float glint=pow(.5+.5*sin(r*702.+t*3.),10.);
 col=mix(light(h,p.x),vec3(.66,.91,1.),glint*.71)*(.042+.57*glint+.21*charge+blast)*sin(u*3.14159)*(1.-sink);
 col*=1.+split*(.92+1.58*pow(.5+.5*sin(t*2.-21.*u),10.));
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=max(1.,H*(.014+.014*glint)/-mv.z);
}`
function cloud(scene,uniforms){
 const g=new T.BufferGeometry(),n=91000
 let key=555
 const seeds=Float32Array.from({length:n*4},()=>((key=Math.imul(key,1664525)+1013904223>>>0)/4294967296))
 g.setAttribute('seed',new T.BufferAttribute(seeds,4))
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
 const points=new T.Points(g,new T.ShaderMaterial({uniforms,vertexShader:mistVS,
 fragmentShader:'varying vec3 col;void main(){gl_FragColor=vec4(col*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))),1.);}',
 transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 points.frustumCulled=false;points.renderOrder=5;scene.add(points)
}
export function createMonad(scene,art){
 const root=new T.Group()
 scene.add(root)
 const u={engrave:{value:art.nexus},follow:{value:new T.Vector2()},impact:{value:new T.Vector2()}}
 for(const n of ['t','bloom','split','breakup','sink','charge','blast','tap','jolt','beat','presence','H'])u[n]={value:0}
 blades(root,u);cloud(root,u)
 for(const h of [-1,1]){
  const gem=new T.Mesh(new T.OctahedronGeometry(1),new T.ShaderMaterial({uniforms:{...u,h:{value:h}},vertexShader:heartVS,fragmentShader:heartFS}))
  gem.frustumCulled=false;root.add(gem)
  radiance(root,u,h)
 }
 const dir=new T.Vector2(),focus=new T.Vector3()
 return (s,cam)=>{
  const {t,awake:a,overload:o,transcend:x,dt}=s
  root.visible=x<.9999
  const dist=Math.hypot(s.mx*cam.aspect,s.my)
  s.core=dist<.48&&s.explore>.08
  const proximity=s.explore*(1.-T.MathUtils.smoothstep(dist,.16,.75))
  u.presence.value=T.MathUtils.damp(u.presence.value,proximity,5,dt)
  u.follow.value.lerp(dir.set(s.mx,s.my),1.-Math.exp(-dt*2.2))
  u.impact.value.set(s.hx*cam.aspect,s.hy).normalize()
  const look=u.follow.value
  root.rotation.set(-look.y*.22+.059*Math.cos(t*.44),look.x*.273+.079*Math.sin(t*.3),.017*Math.sin(t*.46))
  root.position.y=(.19+.086*Math.sin(t*1.03))*(1.-x)
  // Track the actual optical centre of the collapsing twin emitters, including
  // parallax. Gravitational lensing is anchored here before taking over.
  if(s.progress>=3&&s.progress<=4){
   root.localToWorld(focus.set(0,0,1.06*(1-x))).project(cam)
   s.focusX=focus.x*.5*cam.aspect
   s.focusY=focus.y*.5
  }
  for(const [k,v] of Object.entries({t,bloom:a,split:s.binary,breakup:o,sink:x,charge:s.charge,blast:s.blast,tap:s.hit,jolt:s.jolt,beat:s.pulse,H:s.height}))u[k].value=v
 }
}

// Diffraction from each point source and its alternating field lines.
function radiance(root,u,h){
 const vertexShader=shader+`
 uniform float h;
 varying vec2 v;
 varying vec3 tint;
 void main(){
  vec3 offset=orbit(h);
  offset.z+=mix(1.28,1.06,bloom);
  offset.xy*=1.-charge*.22+blast*.21;
  offset*=1.-sink;
  vec4 center=modelViewMatrix*vec4(offset,1.);
  v=position.xy;
  center.xy+=v*(1.-sink*.93)*(1.-.32*split);
  tint=mix(vec3(1.36,.003,.022),light(h,offset.x),bloom);
  gl_Position=projectionMatrix*center;
 }`
 const fragmentShader=shader+`
 varying vec2 v;
 varying vec3 tint;
 void main(){
  vec2 p=v;
  float r=length(p), a=atan(p.y,p.x);
  float amp=.89+.18*beat+.77*charge+blast+.32*tap;
  float haze=exp(-r*3.45)*.43;
  float needle=exp(-abs(p.x)*165.)*exp(-abs(p.y)*1.24);
  float flare=exp(-abs(p.y)*87.)*exp(-abs(p.x)*1.17);
  float star=pow(.5+.5*cos(a*8.),9.)*exp(-r*6.);
  float orbit=0.;
  for(int j=0;j<5;j++){
   float k=float(j);
   float rad=.965+.137*k+.05*sin(k+2.*t);
   vec2 q=rotate2(.222*k+t*.237)*p;
   q.y*=1.33+.38*sin(t*.77+k);
   float ring=exp(-abs(length(q)-rad)*118.);
   orbit+=ring*pow(.5+.5*sin(a*3.+k+t*1.5),2.);
  }
  float plasma=0.;
  for(int j=0;j<4;j++){
   float k=float(j);
   float phase=a*4.+t+k+sin(a*7.+k)*.73;
   float radius=.17+.057*k+.096*sin(phase)*sin(a*3.+t);
   plasma+=exp(-abs(r-radius)*55.)*.44;
  }
  vec3 c=tint*(haze+.87*needle+flare*.69+star+.78*orbit+.74*plasma+exp(-r*8.)*1.9);
  c+=vec3(.97,.84,.75)*(5.8*exp(-r*28.)+star);
  gl_FragColor=vec4(c*amp*(.375+.23*split)*(1.-sink),1.);
 }`
 const field=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShaderMaterial({
   uniforms:{...u,h:{value:h}},vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending
 }))
 field.frustumCulled=false;field.renderOrder=7;root.add(field)
}
