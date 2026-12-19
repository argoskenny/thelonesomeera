import * as T from 'three'
export function petals(u){
 const geo=new T.InstancedBufferGeometry()
 const base=new T.PlaneGeometry(2,2,3,3)
 geo.setIndex(base.index)
 geo.setAttribute('position',base.attributes.position)
 let count=24500, seed=1473
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 let life=[],motion=[]
 for(let i=0;i<count;i++){
  life.push(random(),random(),random(),random())
  motion.push(random(),random(),random(),i)
 }
 geo.setAttribute('life',new T.InstancedBufferAttribute(new Float32Array(life),4))
 geo.setAttribute('motion',new T.InstancedBufferAttribute(new Float32Array(motion),4))
 geo.instanceCount=count
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:`
 uniform vec2 cursor;
 uniform float time,bob,burst,split,other,travel,impact,aspect,touch;
 attribute vec4 life,motion;
 varying vec2 st;
 varying vec3 pigment;
 varying float dust;
 mat2 turn(float a){
  float c=cos(a),s=sin(a);return mat2(c,-s,s,c);
 }
 float fade(float a,float x){return smoothstep(0.,a,x)*(1.-smoothstep(1.-a,1.,x));}
 void main(){
  float t=time*.29;
  float a=life.x,b=life.y,c=life.z,d=life.w;
  float j=motion.x,k=motion.y,w=motion.z,id=motion.w;
  float f=fract(a+t*(.037+.048*c));
  float phi=j*6.283+t*(.4+c*.32)+f*7.;
  float sz=(.011+.047*pow(b,3.))*fade(.12,f);
  float spin=phi+t*(1.+w);
  vec3 center;
  dust=0.;
  if(id<6000.){
   sz=(.014+.043*pow(b,2.5))*fade(.057,f);
   // A rising sheet curling from the temple into a high-altitude current.
   float lead=f*13.;
   float width=(.25+f*(1.62+1.74*w))*(k+.18);
   float drift=sin(f*7.2+t*.39);
   center=vec3(-.29+lead*.83-drift*f*.66,
          5.39+f*5.23+.57*sin(f*9.4)+drift*f,
          3.34+sin(f*6.2)*2.4+f*3.);
   center+=vec3(cos(phi)*width*.69,sin(phi)*width,cos(phi)*width*1.38);
   center.x+=sin(f*17.+k)*.16;
   sz*=1.41+.84*split;
   sz*=1.-smoothstep(.24,.68,f)*.6;
   if(id>2770.&&id<6000.)sz*=smoothstep(.03,.68,split);
  }else if(id<7100.){
   // Slower, falling petals reach the surface.
   center=vec3(.25+2.*sin(4.*f)+cos(phi)*f*4.3,5.78-f*5.75+.24*sin(phi),3.25+7.*f*k);
   sz*=.83*step(6660.,id);
  }else if(id<7650.){
   center=vec3(35.*(a-.53)+.32*sin(t+b*44.),.022,16.*k+.3*cos(t+phi));
   sz=.017+.062*pow(b,3.);
  }else if(id<7910.){
   center=vec3((a-.45)*29.+sin(t*.45+w*16.)*1.5,1.2+10.*f+.74*sin(phi),6.+13.*k+sin(t*.33+j*20.)*.61);
   sz*=1.71*step(7730.,id);
  }else if(id<10000.){
   float age=min(10.,burst*(.6+.5*j));
   float e=1.-exp(-age*.94);
   float angle=6.28*c;
   center=vec3(.05,5.7,.0)+vec3(6.7*cos(angle)*e*k+2.*age,6.4*sin(angle)*e*w+age*1.24,3.2+9.*e*d);
   center+=vec3(sin(spin*1.4),cos(phi),sin(phi))*e;
   spin+=age*3.;
   sz*=1.65*(1.-smoothstep(1.,5.,age))*step(.0,age);
  }else if(id<11900.){
   float z=3.-24.*a;
   float theta=phi+z*.56;
   float r=.61+b*b*1.8+.4*cos(theta*2.+t*.5);
   center=vec3(cos(theta)*r,5.54+sin(theta)*r,z);
   sz*=.34*smoothstep(.255,.38,travel);
   dust=mod(id,5.)<2.?1.:0.;
  }else if(id<14900.){
   float theta=t*.11+6.283*a;
   float r=6.+18.*k;
   center=vec3(r*cos(theta),.3+f*16.,-37.+r*sin(theta));
   center.y+=2.5*cos(theta*3.+t*.3)*sin(f*3.14);
   sz*=1.42*other;
   dust=mod(id,4.)<1.?1.:0.;
  }else{
   // The stone's small spiral opens into a second, enormous spiral.
   float release=smoothstep(.584,.852,travel);
   float theta=a*6.283+t*.32+release*2.4+j*.24;
   float r=2.+release*(4.+7.*w)+c*1.16+sin(3.*theta+t*.73)*1.52;
   float z=-37.+sin(theta*2.+release*2.)*3.2+11.*(w-.5)+13.*release*k;
   center=vec3(r*cos(theta)*1.7,5.95+r*sin(theta)*.76+2.2*(b-.5),z);
   sz=(.012+.043*pow(d,2.))*smoothstep(.59,.679,travel)*(1.-smoothstep(.766,.94,travel));
   dust=step(.78,k);
   spin+=release*4.;
  }
  if(id<1.e4) {
   sz*=1.-smoothstep(.265,.38,travel);
   if(id<7100.||id>=7910.)center.y+=bob;
   if(id>=7650.&&id<7910.)sz*=smoothstep(-8.,-1.,center.x);
  }
  vec4 v=viewMatrix*vec4(center,1.);
  vec4 clip=projectionMatrix*v;
  vec2 dist=(clip.xy/max(.001,clip.w)-cursor)*vec2(aspect,1.);
  float air=(1.-smoothstep(.0,.38,length(dist)))*touch;
  vec2 radial=normalize(dist+vec2(.0001));
  v.xy+=turn(.75*air)*radial*air*clip.w*.069*(.6+.47*sin(phi));
  spin+=air*3.73;
  st=position.xy;
  vec3 petal=vec3(st.x*(.68+.18*st.y),st.y,.43*st.x*st.x+.27*st.y*st.y+.22*st.y*st.x);
  petal.y+=st.x*.12;
  petal.xy=turn(spin*1.44)*petal.xy;
  petal.yz=turn(k*6.+spin*.87)*petal.yz;
  petal.xz=turn(spin*.62)*petal.xz;
  if(id>=7100.&&id<7650.)petal.y*=.16;
  float shade=.56+.44*sin(spin*1.52);
  pigment=mix(vec3(.083,.00035,.0022),vec3(.72,.003,.009),shade*mix(.33,1.,d));
  pigment=mix(pigment,vec3(1.4,.59,.16),dust);
  pigment*=1.+impact*1.2;
  if(id>=10000.&&id<11900.)pigment*=vec3(1.4,1.2,1.)*(.52+travel*.74);
  v.xyz+=petal*sz*smoothstep(.35,1.75,-v.z);
  gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`
 varying vec2 st;
 varying vec3 pigment;
 varying float dust;
 void main(){
  vec2 u=st;
  float d=length(vec2(u.x,u.y*.85));
  if(d>1.-.06*cos(3.*u.x+3.*u.y))discard;
  float vein=cos(49.*u.x/(1.45+.39*u.y)+sin(u.y*6.));
  float rim=.24*smoothstep(.66,.94,d);
  float backlight=pow(abs(u.x),2.);
  vec3 col=pigment*(.71+.26*u.y+.18*u.x+rim+.11*vein+backlight*.42);
  col+=vec3(.085,.005,.009)*smoothstep(.35,.91,u.y)*(.75+.25*vein);
  col+=vec3(.034,.004,.001)*rim;
  gl_FragColor=vec4(col,1.);
 }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false
 return mesh
}
