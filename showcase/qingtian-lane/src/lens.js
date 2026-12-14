import * as T from 'three'

const vert=`varying vec2 uv0;
  void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const luminance=`float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`
// Keep log luminance in a separate channel of the bloom pyramid.
const logPass=luminance+`
  varying vec2 uv0;
  uniform sampler2D src;
  void main(){
    vec2 pixel=1./vec2(textureSize(src,0));
    vec3 light=vec3(0.);float level=0.;
    for(int i=0;i<4;i++){
      vec2 t=vec2(float(i%2)-.5,float(i/2)-.5);
      vec3 c=texture2D(src,uv0+t*pixel*1.6).rgb;
      float y=luma(c);
      light+=c*(1.-.42/(y+.42))*smoothstep(.08,1.28,y);
      level+=log2(clamp(y,.004,2.6));
    }
    gl_FragColor=vec4(light*.25,level*.25);
  }`
const adapt=`
  varying vec2 uv0;
  uniform float dt;
  uniform sampler2D radiance,previous;
  void main(){
    float ev=textureLod(radiance,vec2(.5),12.).a;
    float spot=textureLod(radiance,vec2(.5),6.).a;
    float target=clamp(.169/exp2(mix(ev,spot,.085)),.56,2.05);
    float a=texture2D(previous,vec2(.5)).r;
    float value=mix(a,target,1.-exp(-dt*(target>a?1.45:3.15)));
    gl_FragColor=vec4(value,0.,0.,1.);
  }`

const finish=luminance+`
  varying vec2 uv0;
  uniform highp sampler2D src,depthTex,bloom,exposure;
  uniform float tick,aspect;
  uniform vec2 clipRange;
  float noise(vec2 uv){
    vec3 v=fract(vec3(uv.xyx)*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  vec3 halo(vec2 uv,float lod,float radius){
    vec2 r=vec2(radius/aspect,radius);
    return .25*(textureLod(bloom,uv+vec2(1.,.42)*r,lod).rgb
             +textureLod(bloom,uv-vec2(1.,.42)*r,lod).rgb
             +textureLod(bloom,uv+vec2(-.42,1.)*r,lod).rgb
             +textureLod(bloom,uv-vec2(-.42,1.)*r,lod).rgb);
  }
  float depth(vec2 p){
    float d=texture2D(depthTex,p).r;
    return clipRange.x*clipRange.y/(clipRange.y-d*(clipRange.y-clipRange.x));
  }
  float contact(vec2 p,float z){
    // Keep depth samples symmetric on the discrete pixel grid. Subpixel
    // lens distortion would otherwise bias the difference on oblique walls.
    vec2 size=vec2(textureSize(depthTex,0));
    p=(floor(p*size)+.5)/size;
    float r=clamp(.235/z,.002,.099);
    float cnt=0.;
    float angle=noise(gl_FragCoord.xy)*6.283;
    vec2 v=vec2(cos(angle),sin(angle));
    for(int i=0;i<6;i++){
      v=mat2(-.737,.675,-.675,-.737)*v;
      float k=(float(i)+1.)/6.;
      vec2 u=round(v*k*r*size/vec2(aspect,1.))/size;
      float a=z-depth(p+u), b=z-depth(p-u);
      float da=smoothstep(.001+k*.01,.11*k+.01,a)*(1.-smoothstep(.22,.85,a));
      float db=smoothstep(.001+k*.01,.11*k+.01,b)*(1.-smoothstep(.22,.85,b));
      cnt+=max(da,db)*smoothstep(.003,.09*k,clamp(a,-.38,.38)+clamp(b,-.38,.38));
    }
    return 1.-cnt*.107;
  }
  // Filmic shoulder with a small toe and restrained highlight desaturation.
  vec3 film(vec3 c){
    c=max(c,vec3(.0));
    vec3 y=(c*(2.18*c+.06))/(c*(2.13*c+.66)+.18);
    float p=max(c.r,max(c.g,c.b));
    y=mix(y,vec3(1.),.093*smoothstep(1.,9.,p));
    return clamp(y,0.,1.);
  }
  void main(){
    vec2 c=uv0-.5;
    float r2=dot(c,c);
    vec2 uv=.5+c*(.985+.066*r2);
    vec2 split=c*.00165*r2;
    vec3 col=texture2D(src,uv).rgb;
    col.r=mix(col.r,texture2D(src,uv+split).r,.58);
    col.b=mix(col.b,texture2D(src,uv-split).b,.58);
    float z=depth(uv);
    if(z<58.)col*=contact(uv,z);
    vec3 glow=halo(uv,1.35,.0036)*.15+halo(uv,2.8,.0088)*.115+halo(uv,4.15,.021)*.099+halo(uv,5.5,.047)*.08;
    float e=texture2D(exposure,vec2(.5)).r;
    col=(col+glow*vec3(.94,.83,.74))*e;
    col*=1.-.6*r2-.54*r2*r2;
    col=film(col*.81);
    col=mix(vec3(luma(col)),col,1.02);
    col=max(vec3(0.),col);
    col=1.055*pow(col,vec3(1./2.4))-.055;
    float grain=(noise(gl_FragCoord.xy+tick)-noise(gl_FragCoord.yx+333.82+tick))*.022;
    gl_FragColor=vec4(col+grain+vec3(.012,.014,.022),1.);
  }
`

export function makeLens(renderer,small) {
  const hdr=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:small?0:4})
  hdr.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  const glow=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
  const meter=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  let a=meter(),b=meter(),first=true
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2))
  quad.frustumCulled=false
  const uniforms={src:{value:hdr.texture},depthTex:{value:hdr.depthTexture},radiance:{value:glow.texture},previous:{value:a.texture},
    dt:{value:0},bloom:{value:glow.texture},exposure:{value:b.texture},tick:{value:0},aspect:{value:1},clipRange:{value:new T.Vector2()}}
  const pass=fragmentShader=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,uniforms,depthTest:false,depthWrite:false})
  const meterPass=pass(adapt),pyramid=pass(logPass),final=pass(finish)
  function draw(material,dest){quad.material=material;renderer.setRenderTarget(dest);renderer.render(quad,cam)}
  return {
    resize(w,h){
      renderer.setSize(w,h,false);hdr.setSize(w,h)
      glow.setSize(Math.ceil(w/3),Math.ceil(h/3))
      uniforms.aspect.value=w/h
    },
    run(scene,camera,dt,t){
      renderer.setRenderTarget(hdr);renderer.render(scene,camera)
      draw(pyramid,glow)
      uniforms.previous.value=a.texture
      uniforms.dt.value=first?20:dt;first=false
      draw(meterPass,b)
      uniforms.clipRange.value.set(camera.near,camera.far)
      uniforms.exposure.value=b.texture;uniforms.tick.value=(t*30|0)%1024
      draw(final,null)
      ;[a,b]=[b,a]
    }
  }
}
