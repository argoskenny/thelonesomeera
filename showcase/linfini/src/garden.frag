// Plate is linear, clear pixels are transparent black. Integrate both colour
// and coverage over the aperture before compositing against the sharp flacon.
uniform sampler2D plate;
uniform sampler2D distances;
uniform vec4 lens; // near, far, focus distance and aperture in viewport units
uniform vec2 texel;
uniform vec4 centres;
uniform vec2 exposure;
uniform vec2 frame;
uniform float amount, gutter, gateDistance;
uniform bool crossing;
varying vec2 uv0;
#include <common>
float zEye(float z) {
  return lens.x*lens.y/(lens.y-z*(lens.y-lens.x));
}
void main(){
  // Cull against the projected sprays, including their off-axis travel.
  vec2 clip=uv0*2.-1.;
  vec2 a=(clip-centres.xy)*frame*.5;
  vec2 b=(clip-centres.zw)*frame*.5;
  float nearD=dot(a,a), farD=dot(b,b);
  if(!crossing && nearD>9. && farD>4.) discard;
  bool front=nearD<farD;
  float d=texture2D(distances,uv0).r;
  vec4 sum=texture2D(plate,uv0);
  float plane=d<1.?zEye(d):gateDistance+(front ? -1.55 : 1.55);
  float radius=min(4.,lens.w*abs(lens.z-plane)*gateDistance/plane);
  vec2 r=texel*radius;
  // Concentric samples of the entrance pupil. The farther spray can rack
  // into focus without defocusing the foil or the glass in the other pass.
  if(radius>.11){
    vec2 hop=vec2(.979,.203);
    float z=d;
    for(int i=0;i<TAPS;i++) {
      vec2 st=uv0+r*hop*sqrt((float(i)+.5)/float(TAPS));
      sum+=texture2D(plate,st);
      if(z>=1.) z=texture2D(distances,st).r;
      hop=mat2(-.737369,.67549,-.67549,-.737369)*hop;
    }
    d=z;
    sum/=float(TAPS+1);
  }
  if(sum.a<.006 || d>=1.) discard;
  float opacity=zEye(d)<gateDistance?exposure.x:exposure.y;
  // Independent from the cluster dissolve, loose fragments pass the lens.
  if(crossing && zEye(d)<gateDistance-6.7) opacity=1.;
  // Feather the edge of the set before a flying leaf reaches the copy.
  float margin=gutter<0.?smoothstep(.423,.46,1.-uv0.y):smoothstep(.49,.56,uv0.x);
  opacity*=1.-abs(gutter)*margin;
  gl_FragDepth=d;
  vec3 radiance=max(sum.rgb/sum.a-.003,vec3(0.))*.73;
  gl_FragColor=vec4(radiance,sum.a*amount*opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
