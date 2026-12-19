import * as T from 'three'

// A last diffraction spike returns the eye to the source of the first act.
// Project from world space so the point lives inside the moving particle seal.
export function createSeal(scene){
 const uniforms={light:{value:0},clock:{value:0},energy:{value:0}}
 const seal=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 v;
   void main(){
    v=position.xy;
    vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    center.xy+=v;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform float clock,light,energy;
   void main(){
    vec2 p=v*1.2;
    float r=length(p);
    float a=atan(p.y,p.x);
    vec2 q=abs(p);
    float star=pow(.5+.5*cos(a*8.),8.)*exp(-7.*r);
    float needle=exp(-134.*q.x-1.97*q.y);
    float flare=exp(-145.*q.y-2.2*q.x);
    float tail=.42+.3*sin(clock*1.17);
    float ring=exp(-abs(q.x*1.61+q.y-.54-tail*.12)*144.);
    float mist=exp(-5.*r);
    vec3 gold=vec3(1.4,.47,.13);
    vec3 c=gold*(needle+flare+.66*mist+.22*ring);
    c+=vec3(1.,.84,.56)*(5.5*exp(-r*35.)+.57*star);
    gl_FragColor=vec4(c*light*(.79+.37*tail+energy),1.);
   }`
 }))
 seal.renderOrder=9;seal.frustumCulled=false;scene.add(seal)
 return s=>{
  const light=T.MathUtils.smoothstep(s.progress,5.63,5.99)
  seal.visible=light>0
  uniforms.clock.value=s.t
  uniforms.light.value=light
  uniforms.energy.value=s.pulse*.27+s.hit+1.42*s.charge+2.1*s.blast
 }
}
