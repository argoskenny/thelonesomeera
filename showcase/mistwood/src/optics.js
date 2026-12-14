import * as T from 'three'
import {level,ponds,river,bank} from './world.js'

export function mirror(ctx){
  const {camera,renderer,scene,waters}=ctx
  const virtual=new T.PerspectiveCamera(),tmp=new T.Vector3()
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),n=new T.Vector3(0,1,0)
  const target=new T.WebGLRenderTarget(512,320,{type:T.HalfFloatType})
  ctx.reflection={value:target.texture};ctx.reflectMatrix={value:new T.Matrix4()}
  let next=0
  function update(t,force){
    if(!force&&t<next)return
    const pos=camera.position
    next=t+[.48,.245,.135,.075,.04][ctx.quality]
    const {x,z}=pos
    let h=level(z),dist=Math.max(0,Math.abs(x-river(z))-bank(z))
    for(const p of ponds){
      const d=Math.hypot(p.x-x,p.z-z)
      if(d<dist&&p.y<pos.y-.08){dist=d;h=p.y}
    }
    if(!force&&dist>19)return
    const w=[288,416,576,768,1024][ctx.quality]
    target.setSize(w,Math.round(w/camera.aspect))
    h=Math.min(h,pos.y-.12)
    virtual.position.set(x,2*h-pos.y,z)
    virtual.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(n)
    camera.getWorldDirection(tmp).reflect(n).add(virtual.position)
    virtual.lookAt(tmp);virtual.updateMatrixWorld()
    const proj=virtual.projectionMatrix.copy(camera.projectionMatrix),e=proj.elements
    // Extra field of view protects the edges during reflection reuse.
    e[0]*=.84;e[5]*=.84
    ctx.reflectMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
      .multiply(proj).multiply(virtual.matrixWorldInverse)
    plane.set(n,-h+.03).applyMatrix4(virtual.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
    clip.multiplyScalar(2/clip.dot(q))
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
    virtual.projectionMatrixInverse.copy(proj).invert()
    waters.visible=false
    renderer.setRenderTarget(target);renderer.render(scene,virtual)
    waters.visible=true
  }
  return {update}
}

const vert=`varying vec2 tc;
void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`

const lib=`
varying vec2 tc;
uniform sampler2D hdrFrame, zBuffer;
uniform vec2 texel, tanHalf;
uniform mat4 eye;
uniform float zN,zF,clock,night;
uniform vec3 sunDir,sunRGB;
float linearZ(vec2 p){return zN*zF/(zF-texture2D(zBuffer,p).x*(zF-zN));}
vec3 viewRay(vec2 p){return vec3((2.*p-1.)*tanHalf,-1.);}
float dither(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711056,.00583715))));}
float meterLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`
// Integrate single scattering only to the first opaque surface. The actual
// sun depth atlas includes the foliage alpha test and wind displacement.
const air=lib+`
#include <packing>
uniform highp sampler3D weather;
uniform sampler2D shadowTex;
uniform mat4 sunVP;
uniform float jitter;
uniform int marchSteps;
void main(){
  vec3 ray=mat3(eye)*viewRay(tc);
  float z=linearZ(tc);
  float farDist=min(z*length(ray),64.);
  ray=normalize(ray);
  float stride=farDist/float(marchSteps);
  vec3 start=eye[3].xyz;
  vec3 p=start+ray*(stride*fract(jitter+dither(gl_FragCoord.xy)));
  vec3 v=(sunVP*vec4(p,1.)).xyz;
  vec3 dv=mat3(sunVP)*ray*stride;
  vec3 wind=vec3(-clock*.004,clock*.00039,.17);
  float accum=0.,fog=0.;
  for(int i=0;i<48;i++){
    if(i>=marchSteps)break;
    float T=1.-smoothstep(.385,.5,max(abs(v.x-.5),abs(v.y-.5)));
    float visible=step(v.z-.00023,unpackRGBAToDepth(texture2D(shadowTex,v.xy)));
    float density=texture(weather,p*vec3(.027,.079,.033)+wind).x;
    float mist=(.22+smoothstep(.28,.76,density))*exp(-.32*max(0.,p.y+.028*p.z-.52));
    float weight=exp(-.036*float(i)*stride);
    accum+=mix(.12,visible,T)*weight*(.54+mist);
    fog+=mist*weight;
    p+=ray*stride;v+=dv;
  }
  float a=max(0.,dot(sunDir,ray));
  float phase=.0029+.008*pow(a,5.)+.021*pow(a,30.);
  vec3 scatter=accum*stride*sunRGB*phase;
  float halo=pow(a,13.)*.0038+pow(a,65.)*.007;
  scatter+=sunRGB*halo*max(0.,1.-exp(-.041*(farDist-4.)))*mix(10.,3.8,smoothstep(10.,30.,start.y));
  scatter+=fog*stride*mix(vec3(.0016,.0024,.0027),vec3(.0008,.0012,.0024),night);
  gl_FragColor=vec4(scatter,min(z,90.));
}`

// Solid-angle occlusion from the local depth neighbourhood. Reconstruct
// normals with the closer of opposite slopes to reject thin silhouettes.
const compose=lib+`
uniform sampler2D shafts;
uniform vec2 fogPixel;
uniform float jitter;
uniform int samplesAO;
vec3 rel(vec2 d,vec3 p){vec2 uv=tc+d;return viewRay(uv)*linearZ(uv)-p;}
// Short stochastic screen-space specular rays for wet opaque surfaces.
// Reject missing depth and off-screen hits, retaining the prefiltered IBL there.
vec3 wetReflection(vec3 p,vec3 n,float wet){
  if(wet<.07||samplesAO<7)return vec3(0.);
  vec3 d=normalize(p);
  float nv=clamp(-dot(d,n),.0,1.);
  float fresnel=.034+.70*pow(1.-nv,5.);
  vec3 ray=reflect(d,n);
  float k=fract(dither(gl_FragCoord.xy)+jitter);
  float scale=.075+k*.034;
  vec3 q=p+n*.036+ray*scale;
  float previousGap=.0;
  for(int i=0;i<18;i++){
    q+=ray*scale;
    if(q.z>-.045)break;
    vec2 uv=.5-.5*q.xy/(q.z*tanHalf);
    float border=min(.5-abs(uv.x-.5),.5-abs(uv.y-.5));
    if(border<=.0)break;
    float gap=-q.z-linearZ(uv);
    if(gap>.0&&gap<.19+scale*.91&&previousGap<.0){
      vec3 hit=q-ray*scale*(gap/(gap-previousGap));
      uv=.5-.5*hit.xy/(hit.z*tanHalf);
      vec3 incoming=clamp(texture2D(hdrFrame,uv).rgb,vec3(0.),vec3(1.6));
      return incoming*(fresnel*wet*.69*smoothstep(.0,.1,border));
    }
    scale*=1.217;
    previousGap=gap;
  }
  return vec3(0.);
}
float occlusion(float z,inout vec3 color,float wet) {
  if(z>24.||samplesAO==0)return 1.;
  vec3 p=viewRay(tc)*z;
  vec3 l=rel(vec2(-texel.x,0.),p),r=rel(vec2(texel.x,0.),p);
  vec3 u=rel(vec2(0.,texel.y),p),d=rel(vec2(0.,-texel.y),p);
  vec3 n=normalize(cross(abs(l.z)<abs(r.z)?-l:r,abs(u.z)<abs(d.z)?u:-d));
  color+=wetReflection(p,n,wet);
  float phi=6.283*(dither(gl_FragCoord.xy)+jitter);
  vec2 k=vec2(sin(phi),cos(phi));
  float s=0.;
  for(int i=0;i<16;i++){
    if(i>=samplesAO)break;
    float f=(float(i)+.5)/float(samplesAO);
    vec2 offset=k*max(1.75*texel,vec2(.215*f*f/(z*tanHalf)));
    vec3 h=rel(offset,p);
    float len=length(h);
    s+=max(0.,dot(n,h)/(len+.001)-.12)*max(0.,1.-len*1.75);
    k=mat2(-.7374,.6755,-.6755,-.7374)*k;
  }
  return clamp(1.-2.75*s/float(samplesAO)*(1.-smoothstep(10.,24.,z)),.43,1.);
}
void main(){
  float z=linearZ(tc);
  vec3 sceneColor=max(vec3(0.),texture2D(hdrFrame,tc).rgb);
  float wet=clamp((1.-texture2D(hdrFrame,tc).a)/.55,.0,1.);
  float ao=occlusion(z,sceneColor,wet);
  vec3 light=vec3(0.);float sum=0.;
  vec2 base=(floor(tc/fogPixel-.5)+.5)*fogPixel;
  vec2 f=clamp((tc-base)/fogPixel,0.,1.);
  for(int i=0;i<4;i++){
    vec2 offset=vec2(i%2,i/2);
    vec4 L=texture2D(shafts,base+offset*fogPixel);
    vec2 a=mix(1.-f,f,offset);
    float w=(a.x*a.y+.025)/(1.+8.*abs(L.w-min(90.,z)));
    light+=w*L.rgb;sum+=w;
  }
  vec3 color=sceneColor*ao+light/max(sum,.00001);
  gl_FragColor=vec4(min(color,vec3(32.)),1.);
}`

const meter=lib+`
void main(){
  vec3 c=texture2D(hdrFrame,tc).rgb;
  float lum=clamp(meterLuma(c),.004,2.);
  gl_FragColor=vec4(c*max(0.,1.-.41/lum),log2(lum));
}`
const adaptation=lib+`
uniform sampler2D sampleLight,prior;
uniform float delta;
void main(){
  float L=exp2(textureLod(sampleLight,vec2(.5),7.).a);
  float aim=clamp(.152*pow(.13/L,.61)/.13,.74,2.85)*mix(1.,.83,night);
  float old=texture2D(prior,vec2(.5)).x;
  float a=old<=.0?aim:mix(old,aim,1.-exp(-delta*(old<aim?1.15:2.9)));
  gl_FragColor=vec4(a);
}`
const resolve=lib+`
uniform sampler2D history;
uniform mat4 lastVP;
uniform float temporal;
void main(){
  float z=linearZ(tc);
  vec3 c=texture2D(hdrFrame,tc).rgb;
  vec3 lo=c,hi=c;
  vec4 q=lastVP*eye*vec4(viewRay(tc)*z,1.);
  vec2 uv=.5+.5*q.xy/q.w;
  vec4 prev=texture2D(history,uv);
  float T=temporal;
  if(any(greaterThan(abs(uv-.5),vec2(.4999)))||q.w<0.||abs(prev.a-q.w)>.034*z+.057)T=0.;
  for(int i=0;i<4;i++){
    vec2 o=i<2?vec2(i*2-1,0):vec2(0,(i-2)*2-1);
    vec3 tap=texture2D(hdrFrame,tc+o*texel).rgb;
    lo=min(lo,tap);hi=max(hi,tap);
  }
  vec3 average=mix(c,clamp(prev.rgb,lo,hi),T);
  gl_FragColor=vec4(average,z);
}`

const lens=lib+`
uniform sampler2D exposure, sampleLight;
uniform float film,ev;
#include <tonemapping_pars_fragment>
void main(){
  vec2 r=tc-.5;
  float radius=dot(r,r);
  vec2 p=tc+r*(radius-.51)*.015*film;
  vec2 fringe=r*radius*.0019*film;
  vec3 color=texture2D(hdrFrame,p).rgb;
  if(film>.0)color.rb=vec2(texture2D(hdrFrame,p+fringe).r,texture2D(hdrFrame,p-fringe).b);
  vec3 neighbors=(texture2D(hdrFrame,p+vec2(texel.x,0.)).rgb+texture2D(hdrFrame,p-vec2(texel.x,0.)).rgb+
    texture2D(hdrFrame,p+vec2(0.,texel.y)).rgb+texture2D(hdrFrame,p-vec2(0.,texel.y)).rgb)*.25;
  color+=clamp(color-neighbors,-.32*color,.32*color)*.52;
  vec3 glow=textureLod(sampleLight,p,1.75).rgb*.6+textureLod(sampleLight,p,3.3).rgb*.4;
  color+=.067*glow*film;
  color*=texture2D(exposure,vec2(.5)).x*exp2(ev)*(1.-.73*radius*film);
  color=ACESFilmicToneMapping(max(color,vec3(0.)));
  color=mix(vec3(meterLuma(color)),color,.96);
  color+=vec3(.002,.004,.006)*(1.-smoothstep(.0,.21,meterLuma(color)));
  color=sRGBTransferOETF(vec4(max(color,vec3(0.)),1.)).rgb;
  color+=film*(dither(gl_FragCoord.xy+fract(clock)*441.)-.5)*.012;
  gl_FragColor=vec4(color,1.);
}`

function rt(x=1,y=1,extra={}){
  return new T.WebGLRenderTarget(x,y,{type:T.HalfFloatType,depthBuffer:false,...extra})
}
export function optics(ctx,lighting){
  const {camera,renderer,scene}=ctx
  const frame=rt(1,1,{depthBuffer:true,depthTexture:new T.DepthTexture(1,1)})
  const skyLight=rt(),combined=rt(),logLight=rt(128,128,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  let prev=rt(),curr=rt(),old=rt(),adapted=rt()
  const uniform=value=>({value})
  const u={
    eye:uniform(camera.matrixWorld),zN:uniform(camera.near),zF:uniform(camera.far),
    texel:uniform(new T.Vector2()),tanHalf:uniform(new T.Vector2()),fogPixel:uniform(new T.Vector2()),
    sunVP:uniform(lighting.sun.shadow.matrix),shadowTex:uniform(null),weather:ctx.weather,
    sunDir:ctx.sun,sunRGB:ctx.sunColor,night:ctx.dusk,clock:ctx.time,
    marchSteps:uniform(24),samplesAO:uniform(8),jitter:uniform(0),
    hdrFrame:uniform(frame.texture),zBuffer:uniform(frame.depthTexture),shafts:uniform(skyLight.texture),
    film:uniform(1),ev:uniform(0),sampleLight:uniform(logLight.texture),delta:uniform(0),
    prior:uniform(null),exposure:uniform(null),toneMappingExposure:uniform(1),
    temporal:uniform(0),history:uniform(null),lastVP:uniform(new T.Matrix4())
  }
  const full=new T.Mesh(new T.PlaneGeometry(2,2))
  full.frustumCulled=false
  const lensCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const pass=fragmentShader=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,uniforms:u,depthTest:false,depthWrite:false})
  const fog=pass(air),scenePass=pass(compose),taa=pass(resolve),light=pass(meter),iris=pass(adaptation),film=pass(lens)
  function draw(mat,target){
    full.material=mat;renderer.setRenderTarget(target);renderer.render(full,lensCam)
  }
  let w,h,cycles=0
  const offsets=[[.5,.333],[.25,.667],[.75,.111],[.125,.444],[.625,.778],[.375,.222],[.875,.556],[.0625,.889]]
  function resize(scale){
    const q=ctx.quality
    w=Math.max(8,Math.round(innerWidth*scale));h=Math.max(8,Math.round(innerHeight*scale))
    const div=[4,3,2.5,2,1.75][q],fw=Math.ceil(w/div),fh=Math.ceil(h/div)
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    for(const t of [frame,combined,prev,curr])t.setSize(w,h)
    skyLight.setSize(fw,fh);u.fogPixel.value.set(1/fw,1/fh)
    u.marchSteps.value=[10,15,22,32,44][q];u.samplesAO.value=[0,4,7,10,14][q]
    const tangent=Math.tan(camera.fov*Math.PI/360)
    u.texel.value.set(1/w,1/h);u.tanHalf.value.set(tangent*camera.aspect,tangent)
    cycles=0
  }
  function render(dt,reset){
    if(reset)cycles=0
    const [x,y]=offsets[cycles%8]
    camera.setViewOffset(w,h,x-.5,y-.5,w,h)
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    u.shadowTex.value=lighting.sun.shadow.map.texture
    u.jitter.value=(cycles*.618033989)%1
    u.hdrFrame.value=frame.texture
    draw(fog,skyLight);draw(scenePass,combined)
    u.hdrFrame.value=combined.texture;u.history.value=prev.texture
    u.temporal.value=cycles>0?.824:0
    draw(taa,curr)
    u.lastVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    camera.clearViewOffset()
    u.hdrFrame.value=curr.texture
    draw(light,logLight)
    u.prior.value=old.texture;u.delta.value=dt
    draw(iris,adapted)
    u.exposure.value=adapted.texture
    draw(film,null)
    ;[old,adapted]=[adapted,old];[prev,curr]=[curr,prev]
    cycles++
  }
  return {resize,render,u}
}
