// Position atlas. Each texel represents the same grain of matter throughout the score.
// Its row is a thread, its column an arc parameter. z survives perspective for focus.
const pre = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
const float TAU=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
mat2 turn(float a){float c=cos(a),s=sin(a); return mat2(c,s,-s,c);}
vec2 polar(float a){return vec2(cos(a),sin(a));}
float rand(vec2 v){
  vec3 p=fract(v.xyx*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
`

export const screen =
  pre +
  `
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`

export const simulate =
  pre +
  `
in vec2 uv;
out vec4 outPos;
uniform sampler2D history;
uniform vec4 pace;       // physical time, form time, integration step, camera fit
uniform vec4 sound;      // bass, middle, air, percussive envelope
uniform vec4 motion;     // symmetry, energy, collapse, drag
uniform vec4 score;      // outgoing, incoming, crossfade, variation
uniform vec4 cursor;     // projected x,y, speed, presence
uniform vec4 gesture;    // velocity, retained twist, retained pitch
uniform vec4 nova;       // release origin, seconds since release, magnitude
uniform vec4 wave[12];   // x, y, age, impulse
uniform vec4 lattice;    // initial frame, bend, chaos, cycle
uniform vec4 field;      // count, direction, latitude, memory
#define t pace.y
#define bass sound.x
#define mid sound.y
#define air sound.z
#define hit sound.w
#define harmony motion.x
#define energy motion.y
#define charge motion.z
#define drag motion.w

// Eight embeddings of a shared surface. The fourth coordinate is optical density.
vec4 form(int id, float s, float k, float loose, float thread){
  float u=s*TAU, v=k*TAU;
  float pulse=.025*bass+.016*hit;
  vec3 p;
  float light=1.;
  float drift=.19*t+gesture.z;
  if(id==0){
    // A helically pleated torus, with the creases travelling against the current.
    float f=6.*u+2.*v+.34*t+.63*sin(3.*u-v-.27*t);
    float g=12.*u-3.*v-.49*t+.68*sin(2.*u+v);
    float corr=21.*u+4.*v+.54*t+1.3*sin(f);
    float helix=v+.68*sin(3.*u-v+.17*t)+.17*sin(f);
    float a=u+.41*sin(helix+.4)+.15*cos(3.*u+v+.33*t);
    float r=.627+.316*cos(helix)+(.064+pulse)*sin(f)+.036*sin(g)+.022*sin(corr);
    r+=.051*sin(3.*u+.32*t)+loose*(.77+.3*sin(4.*u-v+.42*t));
    a+=.088*cos(f+.3)+.034*sin(g)+.10*loose*sin(3.*u-t)+drift*.35;
    float z=.313*sin(helix)+.137*cos(f)+.079*cos(g)+.044*cos(corr)+.11*sin(2.*u-v+drift);
    p=vec3(polar(a)*r,z);
    p.yz=turn(-.42+.13*sin(.23*t))*p.yz;
    p.xy*=vec2(1.24,.884);
    p.xy=turn(.18+.18*sin(.13*t))*p.xy;
    light=1.07+.35*cos(v-u+.35*t)+.23*sin(g);
  }else if(id==1){
    // Interfering sheets, open at both ends.
    float x=4.9*(s-.5),z=(k-.5)*1.85;
    float a=3.1*x-3.7*z+.69*t+1.14*sin(x*1.8+z+.31*t);
    float y=.29*sin(a)+.16*cos(x*1.8+z*2.-.4*t)+.11*sin(1.7*a+v+.28*t);
    y+=(.07+mid*.07)*sin(7.*x-11.*z+.74*t)+.18*z;
    p=vec3(x+.16*sin(1.7*a),y+loose*cos(a),z+.12*cos(2.*a));
    p.yz=turn(.42+.22*sin(t*.21))*p.yz;
    p.xy=turn(.15*sin(t*.18)+.11)*p.xy;
    light=(.61+.22*cos(3.*v+.36*t)+.48*pow(.5+.5*cos(10.*v),6.))*(.5+abs(sin(a)));
  }else if(id==2){
    // (2,3) torus knot, swept with a ribbed elliptical section.
    float a=2.*u+.09*sin(v+2.*u);
    float b=3.*u+.23*t;
    float w=v+5.*u-.31*t;
    float R=.63+.265*cos(b)+(.174+loose)*cos(w)+.044*sin(4.*v+b);
    p=vec3(R*polar(a),.34*sin(b)+.135*sin(w)+.045*sin(4.*v+u));
    p.xz=turn(.66*sin(.22*t))*p.xz;
    p.yz=turn(.5*cos(.19*t))*p.yz;
    p.xy=turn(.11*t)*p.xy;
    p.x*=1.16;
    p*=.905;
    light=.76+.32*sin(w+2.*u)+.28*cos(3.*v);
  }else if(id==3){
    // Eigenfunctions of a square plate. Concentrate grains at nodal lines.
    vec2 q=vec2(s,k)*2.-1.;
    float m=3.141593*(2.+floor(score.w*3.));
    float n=m+3.141593*(1.+floor(score.w*1.8));
    float A=cos(m*q.x)*cos(n*q.y), B=cos(n*q.x)*cos(m*q.y);
    float ratio=.86*cos(.34*t)+.14*(2.*harmony-1.);
    float h=A-ratio*B;
    vec2 grad=vec2(-m*sin(m*q.x)*cos(n*q.y)+ratio*n*sin(n*q.x)*cos(m*q.y),
                    -n*sin(n*q.y)*cos(m*q.x)+ratio*m*sin(m*q.y)*cos(n*q.x));
    vec2 node=q-.42*grad*h/(dot(grad,grad)+9.);
    p=vec3(node*(.9+loose),(.15+mid*.07)*h+.06*cos(4.*length(q)-t));
    p.yz=turn(-.64+.3*sin(.23*t))*p.yz;
    p.xy=turn(.065*t)*p.xy;
    p*=.915;
    light=.33+1.77*exp(-abs(h)*5.);
  }else if(id==4){
    // A breathing shell with magnetic longitudes.
    float lat=(k-.5)*3.141593;
    float w=6.*u-8.*lat+.43*t+1.3*sin(lat*5.+t*.3);
    float R=.77+.064*cos(w)*cos(lat)+.069*sin(3.*lat+.65*t)+.024*sin(13.*u+2.*w)*cos(lat);
    R+=loose*(.67+.44*sin(w+v))+.04*cos(9.*lat-drift);
    p=R*vec3(polar(u+.11*sin(3.*lat+drift)+.19*t)*cos(lat),sin(lat));
    p.yz=turn(1.+.24*sin(.34*t))*p.yz;
    p.xy=turn(.39+.18*sin(.2*t))*p.xy;
    light=.78+.35*cos(w)+.21*sin(15.*v-.4*t);
  }else if(id==5){
    // Successive superellipses describe a chamber with a vanishing point.
    float d=fract(k-.046*t);
    float angle=u+.28*sin(3.*d+.28*t)+.12*sin(7.*d-t*.38);
    vec2 q=polar(u);
    q/=pow(pow(abs(q.x),10.)+pow(abs(q.y),10.),.1);
    float r=.065+1.85*d*d;
    // Axial ribs periodically align with the revolving chamber.
    float column=.5+.5*cos(36.*u+.5*sin(4.*u));
    float bars=pow(column,13.)*(.42+.42*cos(t*.47));
    p=vec3(turn(angle-u)*(r*q*vec2(1.24,1.))+vec2(.26*sin(.2*t+d*5.),.12*cos(d*7.+.3*t)),d*2.-1.);
    p.xy+=loose*polar(3.*u+d);
    light=(.41+1.19*d+3.3*bars+.78*pow(.5+.5*cos(18.*v),7.))*smoothstep(.0,.16,d)*(1.-smoothstep(.93,1.,d));
  }else if(id==6){
    // Nested caustics spiralling over a gravitational well.
    float a=u+.28*t+v*.56;
    float r=.305+1.56*k*k+.056*cos(3.*u+v-.17*t)+.026*cos(7.*u-v);
    float w=u+5.*r+.46*t;
    p=vec3((r+loose)*polar(a),.078*sin(2.*w)+.19*cos(w)*r-.48*exp(-k*8.));
    p.yz=turn(.94+.26*sin(.23*t))*p.yz;
    p.xy=turn(.36*sin(.17*t))*p.xy;
    light=(.24+1.66*k)*(.9+.55*sin(w))*(1.-smoothstep(.83,1.,k));
  }else{
    // A family of inclined Lissajous bows with two close frequencies.
    float w=v+.28*sin(.2*t);
    p=vec3(1.09*sin(2.*u+w*.43+.26*t),.64*sin(3.*u+.18*t+.4*sin(w)),.55*cos(5.*u+w-.18*t));
    p.xy+=polar(w+3.*u)*(.135+loose+.055*cos(4.*u+.3*t));
    p.yz=turn(.48*sin(.37*t))*p.yz;
    p.xz=turn(.36*sin(.28*t))*p.xz;
    p.xy=turn(.19*cos(.17*t))*p.xy;
    light=.19+1.32*pow(.5+.5*cos(5.*v+.15*t),4.)+.14*sin(3.*u+w);
  }
  return vec4(p,max(.06,light));
}

void main(){
  vec2 index=floor(gl_FragCoord.xy);
  float row=rand(vec2(index.y,7.34));
  float h=rand(index+15.86);
  float s=uv.x;
  float k=uv.y;
  float edge=smoothstep(.73,1.,row);
  float loose=edge*edge*(.12+.31*rand(vec2(index.y,29.)));
  vec4 a=form(int(score.x),s,k,loose,row);
  if(score.z>0.){
    vec4 b=form(int(score.y),s,k,loose,row);
    float x=score.z;
    float phase=x+x*(1.-x)*(.53*sin(TAU*k+t*.28)+.37*cos(TAU*s-.31*t));
    a=mix(a,b,phase);
    a.xyz+=x*(1.-x)*vec3(.33*cos(4.*TAU*k+t*.35),.47*sin(TAU*s*3.+t*.3),.65*sin(k*TAU+.2*t));
    a.w*=1.-1.45*x*(1.-x);
  }
  vec3 p=a.xyz;
  float weight=a.w*mix(1.,.35,edge);
  vec3 grain=vec3(rand(index+34.1),h,rand(index+92.3))-.5;
  // Smooth divergence-free field derived from three orthogonal travelling waves.
  vec3 q=p*4.1;
  vec3 curl=sin(q.yzx+vec3(.56,.75,-.43)*t)-cos(q.zxy-.29*t);
  p+=curl*(.009+.018*energy+.021*mid+.055*loose+.026*field.w);
  p+=grain*(.0008+.016*edge*edge+.003*air);
  p.xy=turn(.11*gesture.z+.085*(harmony-.5)+.035*sin(.48*t))*p.xy;
  p.yz=turn(.17*gesture.w+.08*cos(.24*t))*p.yz;
  p.xz=turn(.13*lattice.y+.064*sin(.18*t))*p.xz;
  p*=.92+.031*sin(.79*t)+.058*bass+.023*hit;
  // Coherent fracture on musical downbeats. Detached grains lose focus.
  float fiber=1.-mod(index.y,2.);
  float coherence=fiber*(1.-edge);
  float shard=mix(h,.5+.46*sin(k*TAU*7.+.5*t+sin(3.*TAU*s)),coherence);
  float fracture=lattice.z*(.24+.76*smoothstep(.15,.9,shard));
  p+=fracture*(.5*curl+.14*(1.-coherence)*grain);
  // Occasionally a grain leaves the surface for a slower orbit of its own.
  float comet=smoothstep(.92,.995,h);
  float dust=loose*comet;
  p+=dust*(.58*curl+1.26*grain);
  weight+=dust*.65;
  float z=p.z;
  p.xy*=pace.w*3.25/max(1.45,3.25-z);
  vec2 d=p.xy-cursor.xy;
  float l=length(d);
  float att=exp(-l*l*(7.-3.*drag))*cursor.w;
  float twist=att*(.23+.55*cursor.z+1.24*drag)*(.84+.32*sin(t*2.+z*6.));
  p.xy+=att*gesture.xy*(.18+.51*drag);
  p.xy+=turn(twist)*d*(1.-att*(.38+.27*drag)+att*.14*sin(l*23.-pace.x*5.))-d;
  p.xy+=(1.-coherence)*grain.xy*att*cursor.z*(.04+.058*drag);
  for(int i=0;i<12;i++){
    if(float(i)>=field.x)break;
    vec4 w=wave[i];
    vec2 delta=p.xy-w.xy;
    float r=length(delta)+.0001;
    float dist=r-(w.z*1.18+.02);
    float env=w.w*exp(-w.z*1.66-24.*dist*dist);
    float amp=env*(.104*sin(27.*dist)+.039*cos(51.*dist+z*3.));
    p.xy+=amp*delta/r;
    z+=env*.12*cos(17.*dist);
  }
  if(charge>0.){
    vec2 delta=p.xy-cursor.xy;
    float squeeze=pow(1.-charge,1.18+row*.58);
    p.xy=cursor.xy+squeeze*turn(charge*charge*(4.+2.*z+1.4*length(delta)))*delta;
    weight*=pow(1.-charge,1.35);
  }
  if(nova.z<3.6 && nova.w>.001){
    float age=nova.z;
    float force=nova.w;
    float band=mix(row,.5+.43*cos(TAU*k*5.),coherence);
    float start=smoothstep(.18,.94+band*.69,age);
    float wavelet=sin((3.+floor(7.*score.w))*TAU*s+.9*sin(3.*TAU*k)+age*1.7);
    float radial=mix(.39+row*1.51+.53*h,.91+.43*cos(3.*TAU*k)+.14*sin(17.*TAU*k),coherence);
    float r=(radial+.53*wavelet)*(1.-exp(-age*6.))*exp(-age*.69);
    vec2 jet=r*polar(TAU*s+1.7*k+age*(band-.46)+.24*sin(age+k*9.));
    p.xy=mix(p.xy,nova.xy+jet*pace.w,force*(1.-start));
    p.xy+=force*start*exp(-age*1.63)*(2.*jet+.49*(1.-coherence)*grain.xy);
    weight*=1.+force*1.2*exp(-age*1.4);
  }
  // Exponential particle drag, in seconds. A heavier tail remains on the outer threads.
  vec4 last=texelFetch(history,ivec2(index),0);
  float tau=.018+edge*.065+.014*drag;
  float follow=lattice.x>0.?1.:1.-exp(-pace.z/tau);
  outPos=mix(last,vec4(p.xy,z,weight),follow);
}`

const particle =
  pre +
  `
uniform sampler2D atlas;
uniform vec4 lens; // aspect, half-height, pixel scale, exposure
uniform vec4 detail; // air, time, life, focal plane
out float lum;
vec4 project(vec3 p){return vec4(p.x/lens.x,p.y,0.,1.);}
float depth(float z){return .23+1.05*smoothstep(-.66,.73,z);}
`

export const grains =
  particle +
  `
out float size;
void main(){
  int w=textureSize(atlas,0).x;
  ivec2 ij=ivec2(gl_VertexID%w,gl_VertexID/w);
  vec4 p=texelFetch(atlas,ij,0);
  vec2 seed=vec2(ij);
  float h=rand(seed+5.67);
  float focus=abs(p.z-detail.w);
  float blur=max(0.,focus-.36)*2.;
  float dust=smoothstep(.962,1.,h);
  float radius=(.72+.54*h+dust*1.22)*lens.z;
  float d=radius+blur*lens.z;
  size=max(2.,d+1.);
  gl_PointSize=size;
  gl_Position=project(p.xyz);
  float scint=.84+.24*sin(detail.y*(1.4+h)+79.*h);
  lum=p.w*lens.w*depth(p.z)*(.68+dust*1.25+detail.x*.18)*scint*radius*radius/(d*d+1.);
}`
export const grainInk =
  pre +
  `
in float lum;
in float size;
out vec4 ink;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float l=lum*max(0.,exp(-3.4*dot(q,q))-.035);
  ink=vec4(l,0.,0.,1.);
}`

// Each pair of vertices joins the previous and next texel with a subpixel ribbon.
// Distance across the ribbon is interpolated for analytic edge coverage.
export const threads =
  particle +
  `
out float side;
void main(){
  int i=gl_VertexID/2;
  int j=gl_InstanceID*2;
  ivec2 uv=ivec2(i,j);
  int w=textureSize(atlas,0).x;
  vec4 p=texelFetch(atlas,uv,0);
  vec2 a=texelFetch(atlas,ivec2(max(0,i-1),j),0).xy;
  vec2 b=texelFetch(atlas,ivec2(min(w-1,i+1),j),0).xy;
  vec2 delta=b-a;
  float len=length(delta);
  vec2 normal=vec2(-delta.y,delta.x)/max(.000001,len);
  side=(gl_VertexID%2==0?-1.:1.);
  float row=rand(vec2(j,7.34));
  float blur=max(0.,abs(p.z-detail.w)-.36);
  float thick=.87+lens.z*(.25+.8*blur);
  float vibrato=.79+.21*cos(.042*float(i)+detail.y+row*28.);
  lum=p.w*depth(p.z)*(.226+.38*pow(row,3.))*lens.w*lens.z/thick*vibrato;
  lum*=detail.z*(1.-smoothstep(.021,.059,len))*(1.-smoothstep(.7,.86,row));
  gl_Position=project(vec3(p.xy+normal*side*thick/lens.y,p.z));
}`
export const lineInk =
  pre +
  `
in float lum;
in float side;
out vec4 ink;
void main(){ink=vec4(lum*(1.-smoothstep(0.,1.,abs(side))),0.,0.,1.);}
`

export const stringVertex =
  pre +
  `
layout(location=0) in vec4 path;
out float lum;
out float side;
void main(){
  gl_Position=vec4(path.xy,0.,1.);
  lum=path.z;
  side=path.w;
}`

export const soften =
  pre +
  `
uniform sampler2D source;
uniform vec2 delta;
in vec2 uv;
out vec4 color;
void main(){
  float r=texture(source,uv).r*.227027;
  r+=.316216*(texture(source,uv+delta*1.384615).r+texture(source,uv-delta*1.384615).r);
  r+=.07027*(texture(source,uv+delta*3.230769).r+texture(source,uv-delta*3.230769).r);
  color=vec4(r,0.,0.,1.);
}`

export const expose =
  pre +
  `
uniform sampler2D source, halo, previous;
uniform vec4 film; // aspect, half-height, persistence, charge
uniform vec4 point;
in vec2 uv;
out vec4 color;
void main(){
  float l=texture(source,uv).r;
  float glow=texture(halo,uv).r;
  float density=1.-exp(-1.55*l-.49*min(2.,glow));
  float last=texture(previous,uv).r;
  float light=mix(density,last,film.z);
  vec2 d=(uv*2.-1.)*vec2(film.x,1.)-point.xy;
  float r=length(d)*film.y;
  float core=smoothstep(.48,.99,film.w);
  float rr=r/max(1.,film.y/430.);
  light=mix(light,0.,smoothstep(.86,1.,film.w));
  light+=core*(1.12*(1.-smoothstep(2.1,4.6,rr))+.45*exp(-.12*rr)+.086*exp(-.026*rr));
  color=vec4(max(0.,light-.00175),0.,0.,1.);
}`

export const display =
  pre +
  `
in vec2 uv;
uniform sampler2D source;
uniform vec4 flash;
uniform float aspect;
out vec4 color;
void main(){
  float r=texture(source,uv).r;
  if(flash.w>0.){
    float d=length((uv*2.-1.)*vec2(aspect,1.)-flash.xy);
    float dt=flash.z-.16*d;
    float f=smoothstep(-.04,.14,dt)*(1.-smoothstep(.16,.85,dt));
    r=mix(r,1.-r,f*flash.w);
  }
  color=vec4(vec3(r),1.);
}`
