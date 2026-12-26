#ifdef LIQUID
  attribute vec4 basis;
  attribute vec4 roof;
  uniform vec4 slope;
  uniform vec4 modes;
  varying vec4 surface;
#endif
varying vec3 P;
varying vec3 N;
varying vec3 world;
varying vec3 localView;
varying vec4 clip;
void main(){
  P=position;
  vec3 n=normal;
  #ifdef LIQUID
    float harmonic=(3.-4.*basis.x*basis.x)*basis.x;
    float rise=dot(vec3(P.xz,1.),slope.xyz)+dot(modes,basis)+slope.w*harmonic*basis.y;
    vec2 k=vec2(1.588267,3.098218);
    vec2 waves=modes.xy+modes.z*basis.yx+slope.w*vec2((3.-12.*basis.x*basis.x)*basis.y,harmonic);
    vec2 gradient=slope.xy+k*cos(P.xz*k)*waves+2.*modes.w*P.xz;
    gradient*=smoothstep(MIN_RISE,MIN_RISE+.035,rise);
    rise=max(MIN_RISE,rise);
    float clearance=roof.w-(-.352+rise);
    if (P.y>-.4) {
      float contact=smoothstep(-.018,.018,P.y+rise-roof.w);
      P.y=min(roof.w,P.y+rise);
      n.xz-=n.y*gradient;
      n=mix(normalize(n),roof.xyz,contact);
    } else if (P.y>-.5) {
      // Keep the intermediate wall ring between the bottom and the moving lip.
      P.y=mix(-1.858,min(roof.w,-.328+rise),.91);
    }
    surface=vec4(gradient,-.352+rise-P.y,clearance);
  #endif
  world=(modelMatrix*vec4(P,1.)).xyz;
  localView=(world-cameraPosition)*mat3(modelMatrix);
  N=n;
  clip=projectionMatrix * viewMatrix * vec4(world,1.);
  gl_Position=clip;
}
