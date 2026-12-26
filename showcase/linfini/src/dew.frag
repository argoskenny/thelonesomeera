uniform sampler2D image, studio;
uniform float plane;
uniform mat4 projectionMatrix;
varying vec3 entry, axis;
varying float radius;
vec3 softbox(vec3 ray) {
  vec2 uv=vec2(atan(ray.z,ray.x)*.159154943+.5,asin(clamp(ray.y,-1.,1.))*.318309886+.5);
  return texture2D(studio,uv).rgb;
}
void main(){
  vec3 n=normalize(axis);
  vec3 v=normalize(entry);
  vec3 path=refract(v,n,1./1.333);
  // Chord through the drop, followed by the water-to-air interface.
  vec3 exitNormal=normalize(n-2.*dot(n,path)*path);
  vec3 back=entry+(exitNormal-n)*radius;
  vec3 ray=refract(path,-exitNormal,1.333);
  vec3 reflected=reflect(v,n);
  float fresnel=.0204+.9796*pow(1.-clamp(dot(-v,n),0.,1.),5.);
  float rim=pow(1.-max(0.,dot(-v,n)),2.);
  vec3 exitPoint=back-ray*((plane+back.z)/min(-.005,ray.z));
  vec4 clip=projectionMatrix*vec4(exitPoint,1.);
  vec2 st=clip.xy/clip.w*.5+.5;
  vec4 view=textureLod(image,clamp(st,0.,1.),1.7);
  float inGate=1.-smoothstep(.46,.5,max(abs(st.x-.5),abs(st.y-.5)));
  vec3 water=vec3(.21,.56,.89);
  vec3 transmitted=(.021+.23*rim)*water+softbox(ray)*vec3(.078,.118,.178);
  transmitted=mix(transmitted,view.rgb,inGate*view.a*smoothstep(.013,.093,radius));
  vec3 light=softbox(reflected)*vec3(.54,.81,1.12);
  vec3 color=transmitted*(1.-fresnel)+light*(fresnel+.036);
  color+=water*rim*(.2+.45*max(0.,-n.y));
  gl_FragColor=vec4(color,1.);
}
