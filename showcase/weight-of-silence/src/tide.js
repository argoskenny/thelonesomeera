import * as T from 'three'
import {volume,atmosphere,noise,batch,random,vec,ease,lerp} from './elements.js'
const {PI,sin,cos,abs,min,max}=Math
const height=(x,z)=>.29*sin(x*.33+z*.11)+.22*sin(z*.49-x*.22)+.075*cos(x*1.13+z*.51)+.006*x*x/(1.+.00058*x*x)
function field(u,near){
 const r=random(near?8312:124),xyz=[],indices=[],petal=[],origins=[],seed=[]
 const vertex=(x,y,z,kind,s,t)=>{xyz.push(x,y,z);petal.push(kind,s,t);return xyz.length/3-1}
 // The bent stalk, dark stamens and four unrolled petals of a single poppy.
 let rows=near?3:1,cols=near?4:2
 for(let i=0;i<=rows;i++){
  let a=vertex(-.009,i/rows,0,-1,0,i/rows)
  vertex(.009,i/rows,0,-1,1,i/rows)
  if(i)indices.push(a-2,a-1,a,a-1,a,a+1)
 }
 const num=near?4:3
 for(let k=0;k<num;k++){
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const t=j/rows,s=i/cols
   const a=2*PI*k/num+(s-.5)*(2.86-.54*t)
   const rad=.021+.162*Math.pow(t,.83)*(1.-(s-.5)**2*.75)
   const o=vertex(cos(a)*rad,1.+t*(.104+cos(a*3)*.023)+t**3*(.027*sin(a*9+k)+.042*Math.sin(PI*s)),sin(a)*rad,k,s,t)
   if(i&&j)indices.push(o-cols-2,o-cols-1,o,o-cols-2,o,o-1)
  }
 }
 if(near){
  const p=vertex(0,1.076,0,5,.5,0)
  for(let j=0;j<9;j++){
   const a=PI*j*.25
   vertex(.055*cos(a),1.041,.055*sin(a),5,j/8,1)
   if(j)indices.push(p,p+j,p+j+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('petal',new T.Float32BufferAttribute(petal,3));g.setIndex(indices)
 const n=near?8350:26800
 for(let i=0;i<n;i++){
  let x,z
  do{
   x=(r()-.5)*(near?21:68);z=near?r()*35.-.1:r()*69.-34.
  }while(!near&&abs(x)<10.5&&z>=-.1)
  let thick=.65+.35*sin(z*.52+x*.3)*cos(x*.35)
  const h=.59+.42*r()+.39*thick
  origins.push(x,height(x,z)-.05,z,h)
  seed.push(r(),r(),r(),r())
 }
 return batch(g,n,{origin:origins,seed},u,`
 attribute vec4 origin,seed;attribute vec3 petal;
 varying vec3 uvp;varying vec3 dye;varying float dist;
 void main(){
  vec3 p=origin.xyz;
  float a=seed.y*6.283;
  float phi=dot(p.xz,vec2(.86,.48))-time*.87;
  float wind=.5*sin(phi)+.3*cos(.46*time+phi*1.7)+.23*sin(3.*time+a);
  float wave=length(p.xz-vec2(cursor.x*5.,cameraPosition.z-4.))-age*5.;
  float force=exp(-abs(wave)*.8)*echo;
  float arc=.18*wind+.021*sin(4.*phi)+.54*force+.05;
  vec3 v=position;
  float scale=.6+seed.x*.78;
  if(petal.x>=0.){
   v.y-=1.;
   v*=scale;
   v.xz=rotate(a)*v.xz;
   v.yz=rotate(-.74+.47*sin(a)+wind*.19)*v.yz;
   v.xy=rotate(arc+cos(a)*.37)*v.xy;
   v.y+=1.;
  }
  float h=min(v.y,1.);
  v.x+=(arc+.13*sin(a))*h*h;
  v.z+=.095*cos(phi+a)*h;
  v.y*=origin.w;
  v.y-=h*arc*arc*.32;
  vec3 q=p+v;
  dist=distance(q,cameraPosition);
  float shadow=.195+.85*smoothstep(.30,.68,fbm(p.xz*.52+time*.021));
  float ray=exp(-abs(p.x)*.29);
  float shade=(.115+.88*seed.z)*shadow*(.54+.91*ray)*(1.+force*.85)*(.52+.48*smoothstep(.0,5.,dist));
  float hue=seed.w;
  dye=vec3(1.35+.56*hue,.0008+.024*hue*hue,.006+.032*hue)*shade;
  if(hue>.991)dye=vec3(1.7,.89,.51)*shade;
  if(petal.x<0.)dye=vec3(.032,.037,.009)*(.44+seed.z);
  if(petal.x>4.)dye=vec3(.018,.005,.004);
  uvp=petal;
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
 }`,`
 varying vec3 uvp;varying vec3 dye;varying float dist;
 void main(){
  float s=uvp.y,t=uvp.z;
  vec3 color=dye;
  if(uvp.x>=0.&&uvp.x<4.){
   float vein=.105*sin(71.*s+2.*t)+.052*cos(163.*s+sin(t*7.));
   float edge=pow(t,6.);
   color*=(.27+.63*t+.23*edge+vein)*smoothstep(.08,.38,t);
   color+=edge*vec3(.053,.008,.003)*(.35+color.r);
  }else if(uvp.x>4.){
   color+=vec3(.85,.4,.05)*pow(max(0.,sin(s*123.)),5.)*pow(t,3.);
  }
  vec3 haze=vec3(.183,.032,.02);
  color=mix(color,haze,.76*smoothstep(7.,56.,dist));
  gl_FragColor=vec4(color,1.);
 }`)
}
function obsidian(u){
 const body=new T.Group()
 const r=random(585)
 const columns=[]
 const seam=y=>.103*sin(3*y)+.056*sin(y*8.2)+.024*sin(y*19.)+.22*sin(y*.68)
 // Basalt split along a common fault. Inner walls expose the light behind it.
 for(let sign of [-1,1]){
  const g=new T.BoxGeometry(3.92,14,2.54,26,142,14)
  const v=g.attributes.position
  const edge=[]
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i),w=1.-sign*x/3.92-.5
   const rough=sin(16*x+19*z-y*2)*sin(9*y+x*.74)*.021+sin(x*29+z-y*5.)*.024
   const k=ease(.86,1,w)
   v.setXYZ(i,x+sign*1.96+seam(y)*k+rough,y+rough*.43,z+rough+.014*sin(x*30))
   edge.push(k)
  }
  g.setAttribute('edge',new T.Float32BufferAttribute(edge,1))
  g.computeVertexNormals()
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:`
   attribute float edge; varying vec3 wp,nn;varying float cut;
   void main(){
    wp=position;nn=normal;cut=edge;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:noise+`
   varying vec3 wp,nn;varying float cut;
   uniform sampler2D vein;
   void main(){
    vec3 n=normalize(nn);
    vec2 coord=wp.xy+wp.zz*vec2(.66,.16);
    float patina=texture2D(vein,coord*.233).r;
    float strip=fbm(coord*vec2(5.,.66));
    float fissure=pow(smoothstep(.61,.82,strip),3.)*(1.-patina*.9);
    vec3 stone=vec3(.011,.009,.015)*(.43+patina)*(.17+1.3*strip);
    stone+=vec3(.085,.037,.029)*pow(max(dot(n,normalize(vec3(-.78,.29,.32))),0.),4.)*patina;
    float shine=smoothstep(.84,1.,cut)*(.12+abs(n.x)*.95);
    vec3 glow=vec3(1.,.28,.041)*(1.4+echo*4.+6.*smoothstep(2.24,2.47,travel));
    stone+=glow*(shine*(.22+strip*.83)+fissure*(.047+.12*echo));
    gl_FragColor=vec4(stone,1.);
   }`})
  const slab=new T.Mesh(g,mat);body.add(slab);columns.push(slab)
 }
 const behind=new T.Mesh(new T.PlaneGeometry(7.2,13.95),new T.MeshBasicMaterial({color:new T.Color(9,3,.65)}))
 behind.position.z=-1.31;body.add(behind)
 const arch=new T.Group()
 for(let [rad,w] of [[8.19,.033],[8.36,.011],[8.52,.007]]){
  arch.add(new T.Mesh(new T.TorusGeometry(rad,w,5,340),new T.MeshBasicMaterial({color:new T.Color(3.4,1.28,.27)})))
 }
 arch.position.z=-1.6
 body.add(arch)
 const shards=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x190f15,roughness:.69,metalness:.33,flatShading:true}),415)
 const o=new T.Object3D()
 const debris=Array.from({length:shards.count},()=>[r(),r(),r(),r(),r()])
 body.add(shards)
 function update(p,t,pulse){
  let open=ease(2.257,2.57,p)
  body.position.y=8.59+.14*sin(t*.5)
  body.rotation.set(.042,.11*(1.-open),-.043*(1.-open))
  arch.rotation.y=.19*sin(t*.23)
  for(const [i,slab] of columns.entries()){
   const sign=i?1:-1
   slab.position.x=sign*(.046+2.57*open+.78*pulse)
   slab.rotation.z=sign*(-.125*open-.056*pulse)
   slab.rotation.y=sign*(.043+open*.42)
  }
  for(let i=0;i<debris.length;i++){
   const [a,b,c,d,e]=debris[i]
   const r=5.3+6.7*b+pulse*3.,angle=a*PI*2+t*.029
   o.position.set(cos(angle)*r,sin(angle)*r*.81+sin(c*44+t*.7)*.27,(c-.5)*7)
   o.scale.setScalar(.018+.32*d**6);o.scale.y*=.76+e*1.47
   o.rotation.set(t*.21+e*30,t*.36+d,t*.12+c)
   o.updateMatrix();shards.setMatrixAt(i,o.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
 }
 return {body,update}
}

export function flakes(u,last=false){
 const r=random(last?199:477)
 const n=last?1530:4780
 const f=[],a=[]
 for(let i=0;i<n;i++){f.push(r(),r(),r(),r());a.push(r(),r(),r(),r())}
 return batch(new T.PlaneGeometry(2,2,2,2),n,{f,a},u,`
 attribute vec4 f,a;
 varying vec2 st; varying vec3 dye;
 void main(){
  st=position.xy;
  float s=fract(f.y+time*(.025+.043*f.z));
  float theta=f.x*6.283-time*(.19+f.w*.14)+s*4.;
  float radius=5.+a.x*9.+echo*f.z*5.;
  vec3 center;
  float size=(.012+.063*pow(a.w,2.))*smoothstep(.0,.09,s)*(1.-smoothstep(.87,1.,s));
  ${last?`
   center=vec3((f.x-.5)*18.+s*7.-2.,9.5-9.49*s,(-.5+a.x)*16.);
   center.x+=sin(theta)*1.7+echo*(a.z-.2)*5.;
   center.z+=cos(theta)*2.;
   center.y+=sin(theta*3.)*.24;
   size*=smoothstep(2.62,2.93,travel);
   if(a.z<.25){center.z+=12.;center.x+=sin(time*.42+f.x*8.);size*=.75;}
   dye=mix(vec3(.66,.002,.009),vec3(1.84,1.48,1.19),step(.157,a.y));
  `:`
   center=vec3(radius*cos(theta),.42+s*18.,radius*sin(theta)+4.+a.y*4.);
   center.x+=1.9*sin(s*9.+a.y);
   if(a.y<.48){center=vec3((f.x-.5)*38.+s*5.+2.*cos(theta),.7+s*6.+.39*sin(theta),a.x*28.);size*=.77;}
   dye=mix(vec3(.066,.0004,.001),vec3(.97,.009,.016),a.z);
  `}
  vec3 q=vec3(st.x*.78,st.y,.36*st.x*st.x+.24*st.y*st.y);
  q.xy=rotate(theta)*q.xy;q.yz=rotate(theta*2.+s)*q.yz;
  vec4 view=viewMatrix*vec4(center,1.);
  vec2 d=(projectionMatrix*view).xy/max(.01,-view.z)-cursor;
  view.xy+=touch*d*(1.-smoothstep(.0,.38,length(d)))*.08*abs(view.z);
  view.xyz+=size*q*smoothstep(.48,2.3,-view.z);
  gl_Position=projectionMatrix*view;
 }`,`varying vec2 st;varying vec3 dye;
 void main(){
  if(length(st*vec2(1.,.87))>1.)discard;
  gl_FragColor=vec4(dye*(.7+.3*st.y+.1*sin(34.*st.x)),1.);
 }`)
}

export function tide(u,env){
 const act=volume(u,env)
 const {scene}=act
 scene.environmentIntensity=.5
 scene.add(atmosphere(u,`
  uniform sampler2D dusk;
  void main(){
   vec3 rd=normalize(dir);
   vec2 p=vec2(atan(rd.x,-rd.z),asin(rd.y));
   float wind=.003*fbm(p*5.+time*.01);
   vec2 st=vec2(.495+p.x*.617+wind,p.y*1.405+.022+wind);
   vec3 c=texture2D(dusk,1.-abs(mod(st,2.)-1.)).rgb;
   c*=.75+1.6*pow(c.g,2.);
   c+=vec3(1.,.35,.10)*exp(-5.*length(p-vec2(.0,.19)))*.25;
   c=mix(vec3(.185,.043,.017),c,smoothstep(-.03,.08,p.y));
   gl_FragColor=vec4(c,1.);
  }`))
 const floor=new T.PlaneGeometry(83,110,179,219)
 floor.rotateX(-PI/2)
 const v=floor.attributes.position
 for(let i=0;i<v.count;i++)v.setY(i,height(v.getX(i),v.getZ(i)))
 const ground=new T.Mesh(floor,new T.MeshBasicMaterial({color:0x511315}))
 const sun=new T.DirectionalLight(0xffbe84,4)
 sun.position.set(-6,5,-12)
 const gate=obsidian(u)
 const flowers=field(u,true),far=field(u,false)
 scene.add(ground,flowers,far,gate.body,sun,flakes(u))
 function update(p,t,x,y,r,pulse){
  const arrival=ease(1.95,2.23,p)
  const rise=ease(2.18,2.48,p)
  const close=ease(2.258,2.577,p)
  const mobile=1.-ease(.45,1.1,r)
  const z=32.4-arrival*9.25-close*22.63+mobile*7.*(1.-close)
  const pos=vec((1.-close)*(-4.7+6.63*arrival+.91*x),2.13+2.9*(1.-arrival)+rise*6.27+.27*y+.11*sin(t*.61),z)
  const aim=vec(x*.16,7.1+1.39*rise+1.2*(1.-arrival)+y*.23,0.)
  gate.update(p,t,pulse)
  act.pose(pos,aim,48+mobile*9.+7.*rise,-.078*(1.-arrival)+.032*sin(close*PI),max(1.6,z-.01))
 }
 return {...act,update}
}
