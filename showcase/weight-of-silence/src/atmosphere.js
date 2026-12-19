import * as T from 'three'

const noiseGLSL=`
uniform sampler2D field;
uniform float time,other;
float noise2(vec2 p){return texture2D(field,p/256.).x;}
float fbm(vec2 p){
 return noise2(p)*.53+noise2(p*2.03)*.27+noise2(p*4.1)*.135+noise2(p*8.5)*.065;
}
float noise3(vec3 p){
 vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.-2.*f);
 vec2 v=i.xy+vec2(37.,17.)*i.z+f.xy;
 vec2 l=texture2D(field,(v+.5)/256.).xy;
 return mix(l.x,l.y,f.z);
}
float volume(vec3 p){
 return noise3(p)*.57+noise3(p*2.17)*.28+noise3(p*4.49)*.15;
}
`
export function wind(){
 let a=new Uint8Array(256*256*2),seed=178
 for(let i=0;i<a.length;i+=2){seed=(Math.imul(1664525,seed)+1013904223)>>>0;a[i]=seed>>>24}
 for(let x=0;x<256;x++)for(let y=0;y<256;y++)a[2*(x+256*y)+1]=a[2*((x+37)%256+256*((y+17)%256))]
 const tex=new T.DataTexture(a,256,256,T.RGFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}

export function heaven(u){
 const material=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:`
 varying vec3 ray;
 void main(){
  ray=position;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position.z=gl_Position.w;
 }`,
 fragmentShader:noiseGLSL+`
 uniform sampler2D atlas;
 uniform float opening,travel,aspect;
 varying vec3 ray;
 void main(){
  vec3 rd=normalize(ray);
  float lon=atan(rd.x,-rd.z);
  vec2 p=vec2(lon,asin(rd.y));
  float t=time*.007;
  vec2 st=vec2(.449+p.x*.78,p.y*2.02);
  float eddy=fbm(p*9.+vec2(t,0.));
  st+=vec2(.008*sin(t*2.),.002*cos(t*3.))+.003*(eddy-.5);
  vec2 uv=1.-abs(mod(st,2.)-1.);
  vec3 cloud=texture2D(atlas,uv).rgb;
  cloud=cloud*(.66+pow(cloud.r,3.)*1.3);
  vec3 mist=vec3(.49,.56,.59)*(.84+.28*smoothstep(-.4,.35,p.x));
  float h=max(.0,p.y);
  float rayDensity=fbm(vec2((p.x-.30+.48*(.42-p.y))*74.,time*.009));
  cloud+=vec3(1.,.88,.7)*.33*smoothstep(.32,.88,rayDensity)*exp(-8.*abs(p.x-.27+.6*(.40-p.y)));
  cloud=mix(mist,cloud,smoothstep(-.012,.110,h));
  // A low bank of sunlit mist is integrated in world space, in front of the high clouds.
  if (h<.24&&h>0.) {
   float trans=1.;
   vec3 scatter=vec3(0.);
   for(int j=0;j<7;j++){
    vec3 k=(rd*(46.+float(j)*6.)+cameraPosition)*vec3(.084,.29,.071);
    k+=vec3(time*.006,-.1,-.4);
    float den=smoothstep(.42,.72,volume(k)-h*1.24);
    float light=clamp(.75-1.5*(noise3(k+vec3(.14,.25,.0))-.5),0.,1.);
    scatter+=trans*den*.19*mix(vec3(.16,.2,.25),vec3(.74,.76,.73),light);
    trans*=1.-den*.19;
   }
   cloud=mix(cloud,cloud*trans+scatter,smoothstep(0.,.048,h)*(1.-smoothstep(.16,.24,h)));
  }
  // The second sky, a dark sun in a nacreous corona.
  if(travel>.165){
   vec3 ax=normalize(vec3(.0,.105+.111*smoothstep(.52,.82,travel),-1.));
   float radius=.045+.133*opening*mix(.68,1.,smoothstep(.355,.72,aspect));
   float d=length(ax-rd),delta=d-radius;
   float az=atan(rd.y-ax.y,rd.x);
   float filament=fbm(vec2(az*27.,d*20.-time*.035));
   vec3 night=vec3(.004,.009,.024)+cloud*vec3(.082,.13,.23)*(.42+.58*eddy);
   float horiz=exp(-abs(p.y)*17.);
   night+=vec3(.21,.088,.058)*horiz*(.74+.47*eddy);
   night+=vec3(.084,.041,.052)*smoothstep(.31,.69,fbm(p*vec2(7.,29.)+t*.54))*exp(-h*12.);
   float star=noise2(floor(p*680.)+.5);
   night+=smoothstep(.995,1.,star)*(1.-smoothstep(.0,.44,length(fract(p*680.)-.5)))*.9;
   float rim=exp(-abs(delta)*180.);
   float glow=exp(-abs(delta)*18.);
   float rays=pow(filament,3.)*exp(-abs(delta)*14.);
   rays*=.23+.94*eddy;
   float atmosphere=smoothstep(.01,.19,abs(p.y));
   vec3 light=vec3(1.,.55,.30);
   night+=light*(glow*.51+rim*3.+rays*1.75*atmosphere);
   night=mix(vec3(.003,.006,.013)+vec3(.042,.02,.015)*glow,night,smoothstep(-.002,0.,delta));
   night+=vec3(1.,.78,.54)*3.*exp(-abs(delta)*690.);
   night+=light*exp(-length(rd-ax-vec3(-.67,.73,.12)*radius)*61.)*7.;
   night*=.025+.975*smoothstep(.47,.672,travel);
   float portal=(1.-smoothstep(.052,.18,length(p-vec2(.0,.054))))*smoothstep(.165,.25,travel);
   cloud=mix(cloud,night,max(other,portal));
  }
  gl_FragColor=vec4(cloud,1.);
 }`})
 const m=new T.Mesh(new T.SphereGeometry(5,48,24),material)
 m.frustumCulled=false;m.renderOrder=10
 return m
}

export function ocean(u){
 const rings=Array.from({length:10},()=>new T.Vector4(0,0,-20,0))
 const mat=new T.ShaderMaterial({uniforms:{...u,rings:{value:rings}},vertexShader:`
 varying vec3 wp;
 varying vec4 clip;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  clip=projectionMatrix*viewMatrix*vec4(wp,1.);
  gl_Position=clip;
 }`,
 fragmentShader:noiseGLSL+`
 uniform sampler2D reflection;
 uniform vec4 rings[10];
 varying vec3 wp;
 varying vec4 clip;
 void main(){
  vec2 P=wp.xz;
  vec3 v=cameraPosition-wp;
  float d=length(v);v/=d;
  vec2 uv=clip.xy/clip.w*.5+.5;
  float t=time*.17;
  vec2 a=P*vec2(1.3,2.7);
  vec2 b=texture2D(field,(a+vec2(t,-t))/256.).rg-.5;
  vec2 c=texture2D(field,(a*2.4+vec2(-t,t*.3)+b*.38)/256.).rg-.5;
  vec2 e=texture2D(field,(a*6.34+vec2(t,t)-c*.3)/256.).rg-.5;
  vec2 f=texture2D(field,(a*15.43+vec2(-t,-t))/256.).rg-.5;
  float calm=smoothstep(.2,.62,noise2(P*.53-t*.24));
  vec2 slope=(b*.010+c*.009+e*.007+f*.004)*(.32+calm*.70)*smoothstep(.002,.086,v.y);
  float crest=0.;
  for(int i=0;i<10;i++){
   vec4 r=rings[i];float age=time-r.z;
   if(age<3.3){
    vec2 offset=P-r.xy;
    float len=length(offset);
    float phase=len-1.65*age;
    float strength=r.w*(1.-smoothstep(.0,3.3,age))*smoothstep(0.,.1,age);
    float envelope=exp(-5.5*phase*phase)*strength;
    slope+=offset/max(len,.03)*cos(phase*20.)*envelope*.043;
    crest+=envelope*pow(max(0.,sin(phase*20.)),6.);
   }
  }
  float L=length(P);
  float under=exp(-L*.23);
  float pulse=sin(8.*L-time*1.9+2.*b.x);
  slope+=P/max(L,.01)*pulse*.021*under;
  float fres=pow(1.-clamp(v.y+slope.y,0.,1.),4.);
  vec2 distort=slope*vec2(.78,1.78);
  vec2 lookup=vec2(uv.x,1.-uv.y);
  vec3 img=texture2D(reflection,clamp(lookup+distort,.001,.999)).rgb;
  vec3 refracted=refract(-v,normalize(vec3(slope.x,1.,slope.y)),.7518);
  float sand=fbm((P+refracted.xz*.63)*3.4);
  vec3 deep=mix(vec3(.018,.048,.066),vec3(.047,.006,.009),other)*(.62+.58*sand);
  vec3 result=mix(deep,img,mix(.27,1.,fres));
  result*=1.-.87*under;
  result+=vec3(.36,.42,.47)*crest*.49;
  result+=vec3(1.,.81,.6)*smoothstep(.96,1.4,img.r)*max(0.,slope.y)*9.;
  gl_FragColor=vec4(result,1.);
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(1400,1400),mat)
 mesh.rotation.x=-Math.PI/2
 let cursor=0
 function ring(x,z,t,intensity){rings[cursor++%10].set(x,z,t,intensity)}
 return {mesh,ring}
}
