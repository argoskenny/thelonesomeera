attribute vec4 flex;
uniform vec4 breeze;
uniform float windTime;

// A cantilever bends quadratically away from its root. Give each blade
// its own phase without disconnecting adjacent vertices, veins or droplets.
vec3 sway() {
  vec3 stem=flex.xyz*inversesqrt(max(dot(flex.xyz,flex.xyz),.0001));
  float phase=dot(stem,vec3(4.3,1.75,3.6));
  float u=windTime*(1.35+.38*stem.x+.27*stem.z)+phase;
  vec2 v=mix(breeze.xy,breeze.zw,.37+.32*stem.x);
  vec3 flow=vec3(v.x*.092,v.y*.077+.021*v.x*stem.x,.074*v.x*stem.y-.066*v.y*stem.x);
  flow+=vec3(.009*sin(u),.012*cos(.71*u+phase),.022*sin(.91*u-phase*.24))*smoothstep(0.,1.,windTime);
  return flow-stem*dot(flow,stem)*.91;
}
vec3 flutter(vec3 p) {
  float d=clamp(dot(flex,vec4(p,1.)),0.,1.1);
  return sway()*d*d;
}
// Inverse transpose of I + displacement * gradient^T.
vec3 tiltBlade(vec3 p, vec3 n) {
  float t=dot(flex,vec4(p,1.));
  vec3 grad=flex.xyz*(2.*clamp(t,0.,1.1)*step(t,1.1));
  vec3 flow=sway();
  return normalize(n-grad*(dot(n,flow)/max(.5,1.+dot(flow,grad))));
}
