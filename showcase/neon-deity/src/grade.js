import * as T from 'three'
const vertex='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
const composite=`
varying vec2 st;
uniform sampler2D frame,b1,b2,b3,b4,b5,depth;
uniform vec2 mouse,click;
uniform float time,aspect,over,asc,charge,blast,age,hit,hitAge,fade,activity,finale;
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 resolve(vec3 x){
 // Linear toe and hue-preserving highlight roll off
 x=max(x,vec3(0.));
 vec3 knee=max(x-.46,0.);
 return min(x,.46)+knee/(1.+knee*1.82);
}
void main(){
 vec2 p=st-.5;
 vec2 ratio=vec2(aspect,1.);
 vec2 nearMouse=(st-mouse)*ratio;
 vec2 local=(st-click)*ratio;
 float r=length(p*ratio),m=length(nearMouse);
 float front=length(local)-hitAge*.66;
 float shock=r-age*.96;
 float lens=exp(-60.*abs(shock))*blast;
 float ripple=hit*exp(-55.*abs(front));
 float tick=floor(time*16.);
 float bands=fract(sin(dot(vec2(floor(st.y*93.),tick),vec2(21.135,15.742)))*31751.23);
 float thin=fract(sin(dot(vec2(floor(st.y*431.),tick),vec2(17.89,21.526)))*15762.51);
 float disrupt=(.069+.8*step(.79,rand(vec2(tick,23.))))*over*(1.-asc);
 float noiseShift=(bands-.5)*step(.92,bands)*.095+(thin-.5)*step(.9,thin)*.022;
 float field=activity*exp(-m*18.);
 vec2 uv=st+p*(-.031*charge+.075*lens-.012*blast);
 uv+=local*hit*sin(front*109.)*exp(-abs(front)*29.)*.21;
 uv+=nearMouse*field*(.24*sin(m*110.-time*10.));
 uv.x+=noiseShift*(disrupt+field*1.25);
 vec2 shift=p*(.0014+.029*lens+.016*ripple+.005*disrupt+.012*field)+vec2(.003*disrupt*bands,0.);
 vec3 color=texture2D(frame,uv).rgb;
 color.r=texture2D(frame,uv+shift).r;
 color.b=texture2D(frame,uv-shift).b;
 float d=texture2D(depth,uv).r;
 float z=.1/(1.-d*.999);
 float coc=clamp(abs(1.-11./max(z,1.))-.32,0.,1.);
 vec3 gl=texture2D(b1,uv).rgb;
 color=mix(color,texture2D(frame,uv+vec2(.0014,-.001)*coc).rgb,coc*.25);
 vec3 bloom=.22*gl+.32*texture2D(b2,uv).rgb+.48*texture2D(b3,uv).rgb+.56*texture2D(b4,uv).rgb+.53*texture2D(b5,uv).rgb;
 color+=bloom*(.55+.14*charge+.45*asc-.08*over*(1.-asc));
 color+=vec3(.42,.85,1.)*(lens*.84+ripple*.46+.082*field)+blast*blast*.145;
 color*=1.-.57*smoothstep(.19,.67,length(p));
 color*=1.-(.016+.054*disrupt)*sin(gl_FragCoord.y*3.12+time*.48);
 color=(color-.0033)*1.058;
 vec3 c=resolve(color);
 c=mix(12.92*c,1.055*pow(c,vec3(.416667))-.055,step(vec3(.0031308),c));
 c+=.024*(rand(gl_FragCoord.xy+fract(time)*108.)-.5);
 gl_FragColor=vec4(c*(1.-fade),1.);
}`
export function grading(renderer,horizon){
 const supportsHDR=renderer.extensions.has('EXT_color_buffer_float')
 const make=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{type:supportsHDR?T.HalfFloatType:T.UnsignedByteType,depthBuffer})
 const target=make(true),levels=Array.from({length:5},()=>make())
 const lensed=make()
 target.samples=supportsHDR?4:0
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const down=new T.ShaderMaterial({uniforms:{image:{value:null},texel:{value:new T.Vector2()},first:{value:1}},vertexShader:vertex,fragmentShader:`
 varying vec2 st;uniform sampler2D image;uniform vec2 texel;uniform float first;
 void main(){
  vec2 p=texel;
  vec3 x=texture2D(image,st).rgb*4.;
  x+=texture2D(image,st+p).rgb+texture2D(image,st-p).rgb;
  p.y*=-1.;
  x+=texture2D(image,st+p).rgb+texture2D(image,st-p).rgb;
  x=clamp(x*.125,vec3(.0),vec3(7.));
  x*=mix(1.,smoothstep(.115,.855,max(max(x.r,x.g),x.b)),first);
  gl_FragColor=vec4(x,1.);
 }`})
 const u={frame:{value:target.texture},depth:{value:target.depthTexture},mouse:{value:new T.Vector2()},click:{value:new T.Vector2()}}
 levels.forEach((l,i)=>u['b'+(i+1)]={value:l.texture})
 for(const k of ['time','aspect','over','asc','charge','blast','age','hit','hitAge','fade','activity'])u[k]={value:0}
 const grade=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:composite})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),grade),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 quad.frustumCulled=false
 return (scene,camera,s)=>{
  target.setSize(s.width,s.height)
  const infall=s.progress>3&&s.progress<4
  // Refract the fully shaded HDR city before extracting bloom. Keep the
  // pointer field in observer space and the original depth attachment intact.
  if(infall)camera.layers.set(0)
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  if(infall){
   lensed.setSize(s.width,s.height)
   horizon.underlay.value=target.texture
   camera.layers.set(1)
   renderer.setRenderTarget(lensed);renderer.render(scene,camera)
   camera.layers.enable(0)
   horizon.underlay.value=null
  }
  quad.material=down
  const source=infall?lensed:target
  u.frame.value=source.texture
  let src=source
  for(const level of levels){
   level.setSize(Math.ceil(src.width/2),Math.ceil(src.height/2))
   down.uniforms.image.value=src.texture
   down.uniforms.texel.value.set(1./src.width,1./src.height)
   down.uniforms.first.value=src===source?1:0
   renderer.setRenderTarget(level);renderer.render(quad,ortho)
   src=level
  }
  u.mouse.value.set(.5+.5*s.mx,.5+.5*s.my)
  u.click.value.set(.5+.5*s.hx,.5+.5*s.hy)
  const interference=s.overload*(1.-T.MathUtils.smoothstep(s.progress,3.,3.36))
  for(const [k,v] of Object.entries({time:s.t,aspect:camera.aspect,over:interference,asc:s.transcend,charge:s.charge,blast:s.blast,age:s.elapsed,hit:s.hit,hitAge:s.hitAge,fade:s.fade,activity:s.explore}))u[k].value=v
  quad.material=grade;renderer.setRenderTarget(null);renderer.render(quad,ortho)
 }
}
