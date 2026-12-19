import * as T from 'three'
const noise=`
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1071,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float cloud(vec2 p){
 return .58*noise(p)+.29*noise(p*2.13+23.)+.13*noise(p*4.09+4.);
}`
const sky=`
uniform sampler2D pano;
uniform vec2 pan;
uniform float t,aspect,awake,over,trans,energy,beat,binary;
varying vec2 st;
${noise}
void main(){
 vec2 q=st-.5;
 vec2 px=q*vec2(aspect,1.);
 vec2 coords=q*vec2(min(.96,aspect*.563),min(.95,2./aspect));
 coords=coords*(1.-awake*.096+over*.088)+.5+pan*.015;
 vec3 base=texture2D(pano,coords).rgb;
 vec3 tint=mix(vec3(.008,.32,.51),vec3(.51,.019,.21),smoothstep(-.38,.45,px.x));
 float lamp=exp(-abs(length(px-vec2(0,.033))-.382)*21.);
 float fog=0.;
 for(int i=0;i<5;i++){
  float f=float(i)*.17;
  vec2 p=(px+.08*pan*f)*(4.4+2.*f)+vec2(.12*t,-.094*t+f*1.4);
  fog+=max(.0,cloud(p)-.28)*.26;
 }
 float shafts=.18+.8*noise(vec2(atan(px.y,px.x)*37.+.45*t,0.));
 base*=.36+.21*awake+.058*beat+fog*.33;
 base+=tint*((lamp*.59+.07)*(fog+.12)*(.93+.64*awake+energy)+fog*shafts*.23);
 float blueHour=awake*(1.-binary)*(1.-over);
 base=mix(base,base.bgr*vec3(.19,1.03,1.29)+vec3(.002,.011,.023),blueHour*.63);
 base*=1.-binary*.54;
 base=mix(base,base.bgr*vec3(1.1,.088,.23),over*.94);
 float space=cloud(px*6.+t*.022);
 vec3 astral=vec3(.001,.001,.004)+vec3(.054,.011,.103)*space*space;
 astral+=tint*.043*noise(px*11.+t*.031);
 gl_FragColor=vec4(mix(base,astral,smoothstep(.04,.8,trans)),1.);
}`
const drops=`
attribute vec4 seed;
uniform float t,awake,over,trans,energy;
varying vec3 hue;
void main(){
 float z=seed.z*20.-12.;
 float rate=1.6+seed.w*1.67;
 float y=mod(seed.y*22.-t*rate*2.34,22.)-11.;
 float x=(seed.x-.5)*36.+y*.079+.14*sin(t*.42+z);
 vec3 p=vec3(x,y,z)+vec3(.094,1.,0.)*position.y*rate*(.043+.054*seed.w);
 hue=mix(vec3(.19,.67,1.),vec3(1.,.25,.54),smoothstep(-4.,5.,x))*(.054+.32*seed.w)*(.18+.77*seed.z)*(.56+awake*.35+energy);
 hue*=1.-trans;
 hue*=.25+.75*position.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const motes=`
attribute vec4 seed;
uniform float t,awake,over,trans,energy,charge,burst,elapsed,H,aspect;
uniform vec3 history[16];
uniform vec2 mouse;
varying vec3 hue;
void main(){
 float i=seed.w;
 float a=seed.x*6.28319+t*.19;
 float rad=seed.y;
 vec3 p=vec3(cos(a),sin(a),0.)*(1.8+rad*11.);
 p.z=seed.z*13.-8.;
 float size=.012+.008*seed.x;
 float glow=.05+.7*pow(.5+.5*sin(t*2.+seed.z*864.),7.);
 if(i<.18) {
   float age=rad*1.03;
   vec3 trail=history[int(floor(rad*15.))];
   vec2 cursor=trail.xy;
   p.xy=cursor+vec2(cos(a)/aspect,sin(a))*(.002+.139*seed.z*rad);
   p.z=0.;
   gl_Position=vec4(p.xy,-.6,1.);
   glow=(1.-age)*trail.z*3.;
   size=.022*(1.-age);
 }else{
   float r=fract(seed.y-.29*t)*6.8+.26;
   float orbit=floor(seed.x*17.)*.369599+t*1.3+.28*seed.z+1.83*r;
   vec2 v=vec2(cos(orbit),sin(orbit));
   vec3 attract=vec3(v*r*(1.-charge*.61),2.+(seed.z-.5)*3.2);
   vec3 wave=vec3(v*(.11+elapsed*(5.+9.*rad)),(seed.z-.5)*9.);
   p=mix(p,attract,smoothstep(.0,.92,charge));
   p=mix(p,wave,smoothstep(.001,.16,burst));
   glow*=i>.27?1.38*energy:.74*(1.-trans)+energy;
   glow*=smoothstep(1.,2.65,length(p.xy))+energy;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   size*=10./max(1.,gl_Position.w);
 }
 gl_PointSize=max(1.,size*H*.145);
 hue=mix(vec3(.07,.85,1.),vec3(1.,.04,.39),step(.53,seed.x))*glow*(.53+seed.y);
}`
export function atmosphere(scene,art){
 const history=Array.from({length:16},()=>new T.Vector3(0,0,0))
 const u={pano:{value:art.shinkyo},history:{value:history},pan:{value:new T.Vector2()}}
 for(let key of ['t','aspect','binary','awake','over','trans','energy','beat','charge','burst','elapsed','H'])u[key]={value:0}
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.999,1.);}',fragmentShader:sky}))
 backdrop.renderOrder=-100;backdrop.frustumCulled=false;scene.add(backdrop)
 // Wisps at the feet of the idol drift through several streets.
 const fogs=[]
 for(let i=0;i<6;i++){
   const vapor=new T.Mesh(new T.PlaneGeometry(11,4),new T.ShaderMaterial({
    uniforms:{...u,id:{value:i*12.3}},transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:noise+`
     varying vec2 v;uniform float t,id,trans,over,awake;
     void main(){
       vec2 p=(v-.5)*vec2(1.9,2.);
       float plume=max(0.,1.-dot(p,p));
       float n=cloud(v*vec2(4.,2.5)+id+vec2(.13*t,-.12*t));
       float haze=plume*plume*smoothstep(.29,.89,n)*(.19+.032*awake)*(1.-smoothstep(0.,.86,over+trans));
       vec3 color=mix(vec3(.029,.21,.32),vec3(.22,.051,.21),mod(floor(id/12.),2.));
       gl_FragColor=vec4(color,haze);
     }`
   }))
   vapor.renderOrder=2
   fogs.push(vapor);scene.add(vapor)
 }
 const attr=n=>new T.InstancedBufferAttribute(Float32Array.from({length:n*4},()=>Math.random()),4)
 const rainGeo=new T.InstancedBufferGeometry()
 rainGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,1,0],3))
 rainGeo.setAttribute('seed',attr(12500))
 const additive=(v,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:v,fragmentShader:'varying vec3 hue;void main(){gl_FragColor=vec4(hue*('+f+'),1.);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const rain=new T.LineSegments(rainGeo,additive(drops,'1.'))
 rain.frustumCulled=false;rain.renderOrder=3;scene.add(rain)
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(35000*3),3))
 particles.setAttribute('seed',new T.BufferAttribute(attr(35000).array,4))
 const specks=new T.Points(particles,additive(motes,'1.-smoothstep(.0,.5,length(gl_PointCoord-.5))'))
 specks.layers.set(1)
 specks.frustumCulled=false;specks.renderOrder=8;scene.add(specks)
 let last=0
 return (s,cam)=>{
  if(s.t-last>.013){
   const prev=history[0],delta=Math.hypot(s.mx-prev.x,s.my-prev.y)
   const val=s.active?Math.min(1,prev.z*.87+delta*6):0
   history.unshift(history.pop().set(s.mx,s.my,val))
   last=s.t
  }
  fogs.forEach((v,i)=>{
   v.visible=s.overload<.87
   v.position.set((i%2===0?-1:1)*(4.2+i*.54)+.67*Math.sin(.16*s.t+i),-4.1+.5*Math.cos(.21*s.t+i),1.2-i*.97)
  })
  rain.visible=s.transcend<.93
  rainGeo.instanceCount=Math.floor(12500*s.quality)
  u.pan.value.set(cam.position.x,cam.position.y)
  for(const [k,v] of Object.entries({t:s.t,aspect:cam.aspect,binary:s.binary,awake:s.awake,over:s.overload,trans:s.transcend,energy:s.charge+s.blast,beat:s.pulse,charge:s.charge,burst:s.blast,elapsed:s.elapsed,H:s.height}))u[k].value=v
 }
}
