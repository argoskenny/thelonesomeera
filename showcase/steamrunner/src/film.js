import {createLightShaft} from './searchlight.js'
import * as T from 'three'
// HDR colour, separable downsampled glow, velocity lens, emulsion and tone mapping.
export function createFilm(r,scene,cam){
 const hdr=r.extensions.has('EXT_color_buffer_float')
 const opts={type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false}
 const frame=new T.WebGLRenderTarget(2,2,{...opts,depthBuffer:true})
 const scatter=createLightShaft(r,cam,frame)
 const a=new T.WebGLRenderTarget(2,2,opts),b=a.clone()
 const view=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false
 const u={flash:{value:0},tex:{value:null},blur:{value:a.texture},axis:{value:new T.Vector2()},m:{value:new T.Vector4()},px:{value:new T.Vector2()}}
 const pass=(fs)=>new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;uniform sampler2D tex,blur;uniform vec2 axis,px;uniform vec4 m;
 `+fs})
 const glow=pass(`
 void main(){
   vec3 x=texture2D(tex,st).rgb*.227027;
   for(int i=0;i<2;i++){
     vec2 q=axis*(i==0?1.384615:3.230769);
     x+=(texture2D(tex,st+q).rgb+texture2D(tex,st-q).rgb)*(i==0?.316216:.07027);
   }
   gl_FragColor=vec4(min(x,vec3(9.)),1.);
 }`)
 const finish=pass(`
 uniform float flash;
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){
  vec2 q=st-.5;
  float r2=dot(q,q);
  vec3 raw=texture2D(tex,st).rgb;
  vec3 x;
  if(m.x>.05){
    vec2 vel=q*r2*m.x*.075;
    x=(raw*2.+texture2D(tex,st+vel).rgb+texture2D(tex,st+vel*.5).rgb+texture2D(tex,st-vel*.5).rgb)*.2;
  }else{
    vec3 A=texture2D(tex,st-vec2(px.x,0.)*.68).rgb;
    vec3 B=texture2D(tex,st+vec2(px.x,0.)*.68).rgb;
    vec3 C=texture2D(tex,st-vec2(0.,px.y)*.68).rgb;
    vec3 D=texture2D(tex,st+vec2(0.,px.y)*.68).rgb;
    x=mix(raw,(A+B+C+D)*.25,.36*smoothstep(.06,.36,max(abs(luma(A-B)),abs(luma(C-D)))));
  }
  vec3 g=texture2D(blur,st).rgb;
  x+=max(g-.34,vec3(0.))*.146+g*.022;
  float v=1.045-smoothstep(.025,.56,r2)*.48;
  float shade=1.-smoothstep(.013,.23,luma(x));
  x=mix(x,x*vec3(.74,1.035,1.19)+vec3(.001,.004,.006),shade*.84);
  x*=v*m.z;
  x+=flash*(1.23-r2)*vec3(2.4,1.03,.32);
  x+=m.y*vec3(.98,.074,.018)*smoothstep(.012,.41,r2);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy+m.w,vec2(.06711056,.00583715))))-.5;
  gl_FragColor=vec4(x,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp((gl_FragColor.rgb-.42)*1.065+.413+noise*.017,0.,1.);
 }`)
 r.autoClear=false;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.055
 r.info.autoReset=false
 function resize(w,h){
    const W=Math.round(w),H=Math.round(h)
    r.setSize(W,H,false);frame.setSize(W,H)
    a.setSize(Math.ceil(W/5),Math.ceil(H/5));b.setSize(a.width,a.height)
    u.px.value.set(1/W,1/H)
 }
 function draw(material,target,tex){
    quad.material=material;u.tex.value=tex.texture;r.setRenderTarget(target);r.render(quad,view)
 }
 function render(arms,speed,hit,exposure,t,quality,flash=0,spot){
    u.flash.value=flash
    r.info.reset()
    r.setRenderTarget(frame);r.clear()
    cam.layers.set(0);r.render(scene,cam)
    scatter(spot,quality)
    if(arms){
      cam.layers.set(1);r.clearDepth();r.shadowMap.autoUpdate=false
      r.render(scene,cam);r.shadowMap.autoUpdate=true;cam.layers.set(0)
    }
    const step=quality>0?1.26:.8
    u.axis.value.set(step/a.width,0);draw(glow,b,frame)
    u.axis.value.set(0,step/a.height);draw(glow,a,b)
    u.m.value.set(speed,hit,exposure,t%123)
    draw(finish,null,frame)
 }
 function prime(){
    const target=new T.WebGLRenderTarget(64,36,{...opts,depthBuffer:true})
    r.setRenderTarget(target);r.clear();r.render(scene,cam)
    r.setRenderTarget(null);target.dispose()
 }
 return {resize,render,prime}
}
