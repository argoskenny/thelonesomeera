import * as T from 'three'
import {LOW} from './quality.js'

// All buffers are scene-linear HDR until the last pass. The DOM and mirror
// overlays are drawn afterwards and never enter a temporal history.
const common=`
  varying vec2 v;
  uniform vec2 pixel,planes;
  uniform float quality,phase;
  uniform sampler2D zBuffer, surfaceTex;
  uniform vec3 sunDir;
  uniform mat4 invProjection,camWorld;
  float depth(vec2 p) {
    return planes.x*planes.y/(planes.y-texture2D(zBuffer,p).r*(planes.y-planes.x));
  }
  vec3 unpackNormal(vec2 encoded) {
    vec2 xy=encoded*2.-1.;
    vec3 n=vec3(xy,1.-abs(xy.x)-abs(xy.y));
    n.xy+=(1.-2.*step(vec2(0.),n.xy))*max(0.,-n.z);
    return normalize(n);
  }
  vec2 projectPoint(vec3 p) {
    return .5+.5*(p.xy/(-p.z)/vec2(invProjection[0][0],invProjection[1][1]));
  }
  vec3 rayAt(vec2 p) {
    vec4 q=invProjection*vec4(p*2.-1.,1.,1.);
    return q.xyz/(-q.z);
  }
  float grain(vec2 p) {
    return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
  }
  // An opaque character writes 0.5 in velocity alpha. Only protect
  // close-ups, fading into the usual traffic exposure with distance.
  float closeDetail(vec4 motion,float z) {
    return (1.-step(.1,abs(motion.w-.5)))*(1.-smoothstep(5.,14.,z));
  }
  float luma(vec3 c) { return dot(c,vec3(.2126,.7152,.0722)); }
`

// Obscurance and shadowed aerial light are lower frequency than the source.
// Evaluate in view space at half resolution. The resolve below rejects taps
// on the other side of a depth discontinuity, including the windscreen frame.
const atmosphere=`
  #include <packing>
  uniform mat4 sunMatrix;
  uniform sampler2D shadowTex;
  uniform vec2 fieldPixel;
  vec3 pointAt(vec2 p) {
    vec2 center=(floor(p/pixel)+.5)*pixel;
    return rayAt(center)*depth(center);
  }
  void main() {
    // The half resolution grid sits astride pairs of depth texels.
    // Use the same texel centres for all three reconstructed positions.
    vec2 uvCenter=(floor(v/pixel)+.5)*pixel;
    float z=depth(uvCenter);
    vec3 eye=rayAt(uvCenter), p=eye*z;
    float noise=fract(grain(gl_FragCoord.xy)+phase*.618034);
    float ao=0.;
    vec3 surface=texture2D(surfaceTex,uvCenter).xyz;
    if(z<90. && surface.z<1.) {
      vec3 N=unpackNormal(surface.xy);
      float radius=clamp(.155*z,.065,1.65);
      float reach=clamp(radius/(2.*invProjection[1][1]*z*pixel.y),5.,42.);
      float n=quality<.5?7.:(quality>1.5?16.:12.);
      vec2 d=vec2(cos(noise*6.283),sin(noise*6.283));
      for(int i=0;i<16;i++) {
        if(float(i)>=n) break;
        float t=(float(i)+.35+noise*.5)/n;
        vec3 toSample=pointAt(uvCenter+pixel*d*(1.35+reach*t*t))-p;
        float r2=dot(toSample,toSample);
        float facing=dot(N,toSample)*inversesqrt(.0000001+r2);
        ao+=max(0.,facing-.088)*max(0.,1.-r2/(radius*radius));
        d=mat2(-.73737,.67549,-.67549,-.73737)*d;
      }
      ao=min(.69,ao*(3.2/n))*(1.-smoothstep(46.,90.,z));
      // Short contact rays recover small blockers missed by the shadow map.
      vec3 lightView=sunDir*mat3(camWorld);
      if(quality>.5 && dot(lightView,N)>.04 && z<36.) {
        for(int j=1;j<=5;j++) {
          vec3 q=p+lightView*((float(j)+noise)*min(.064,z*.008));
          vec2 uv=projectPoint(q);
          float gap=-q.z-depth(uv);
          if(gap>max(.004,.003*z) && gap<min(.24,.02*z)) {
            ao+=.24*(1.-ao);
            break;
          }
        }
      }
    }
    vec3 ray=normalize(mat3(camWorld)*eye);
    float distance=min(74.,length(p));
    float scatter=0.;
    if(distance>2. && dot(ray,sunDir)>.1) {
      vec3 origin=(sunMatrix*camWorld[3]).xyz;
      float n=quality<.5?6.:(quality>1.5?20.:12.);
      vec3 stepRay=mat3(sunMatrix)*ray*distance/n;
      for(int i=0;i<20;i++) {
        if(float(i)>=n) break;
        vec3 sampleAt=origin+stepRay*(float(i)+noise);
        vec2 edge=1.-smoothstep(vec2(.43),vec2(.5),abs(sampleAt.xy-.5));
        float blocker=unpackRGBAToDepth(texture2D(shadowTex,sampleAt.xy));
        scatter+=step(sampleAt.z,blocker)*edge.x*edge.y;
      }
      scatter*=distance/(74.*n);
    }
    gl_FragColor=vec4(1.-ao,scatter,z,1.);
  }
`

const resolve=`
  uniform sampler2D image, pastImage, motionTex, lightField;
  uniform vec2 fieldPixel,jitter;
  uniform bool hasHistory;
  // Five bilinear taps approximate a bicubic reconstruction. Accumulating
  // linearly filtered history alone softens stop names and instrument text.
  vec4 sampleHistory(vec2 uv,float detail) {
    vec4 current=texture2D(pastImage,uv);
    if(quality<.5 && detail<.5) return current;
    vec2 p=uv/pixel, cell=floor(p-.5)+.5, f=p-cell;
    vec2 a=f*(-.5+f*(1.-.5*f));
    vec2 b=1.+f*f*(-2.5+1.5*f);
    vec2 c=f*(.5+f*(2.-1.5*f));
    vec2 d=f*f*(-.5+.5*f);
    vec2 mid=b+c;
    vec2 center=(cell+c/mid)*pixel;
    vec2 left=(cell-1.)*pixel,right=(cell+2.)*pixel;
    vec3 horizontal=texture2D(pastImage,vec2(left.x,center.y)).rgb*a.x+
      texture2D(pastImage,vec2(right.x,center.y)).rgb*d.x;
    vec3 vertical=texture2D(pastImage,vec2(center.x,left.y)).rgb*a.y+
      texture2D(pastImage,vec2(center.x,right.y)).rgb*d.y;
    vec3 value=texture2D(pastImage,center).rgb*mid.x*mid.y+horizontal*mid.y+vertical*mid.x;
    current.rgb=max(vec3(0.),value/(mid.x+mid.y-mid.x*mid.y));
    return current;
  }
  uniform float sunPower;
  vec3 toYCoCg(vec3 c) {return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),dot(c,vec3(-.25,.5,-.25)));}
  vec3 toRGB(vec3 c) {return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
  // Secondary rays add moving objects omitted from the static probe. The
  // water plane has its own off-screen capture. Fade unreliable hits back
  // to the probe near borders, on backfaces and across depth silhouettes.
  vec3 reflectScene(vec3 src,vec3 p,vec3 worldRay) {
    vec3 s=texture2D(surfaceTex,v).rgb;
    float rough=s.b;
    if(rough>.385 || -p.z>55. || -p.z<.26 || camWorld[3].y-p.z*worldRay.y<.085) return src;
    vec3 N=unpackNormal(s.xy);
    vec3 I=normalize(p);
    vec3 R=reflect(I,N);
    float gloss=1.-smoothstep(.12,.385,rough);
    float F=.085+.915*pow(1.-clamp(-dot(I,N),0.,1.),5.);
    float stride=clamp(-p.z*.014,.024,.47);
    float t=stride*(1.05+.63*fract(grain(gl_FragCoord.xy)+.618*phase));
    float last=0.;
    int steps=quality>1.5?23:quality>.5?14:8;
    for(int i=0;i<23;i++) {
      if(i>=steps) break;
      vec3 q=p+N*stride*.22+R*t;
      if(q.z>-.09) break;
      vec2 hit=projectPoint(q);
      float border=max(abs(hit.x-.5),abs(hit.y-.5));
      if(border>.493) break;
      float gap=-q.z-depth(hit);
      if(gap>0.) {
        if(gap>stride*1.4+.06 || last==0.) break;
        for(int j=0;j<3;j++) {
          float bisection=.5*(t+last);
          q=p+N*stride*.22+R*bisection;
          hit=projectPoint(q);
          if(-q.z>depth(hit)) t=bisection;
          else last=bisection;
        }
        vec3 otherN=unpackNormal(texture2D(surfaceTex,hit).rg);
        float confidence=(1.-smoothstep(.38,.49,border))*smoothstep(.0,.36,-dot(R,otherN))
          *(1.-smoothstep(.0,.21+stride,abs(-q.z-depth(hit))));
        vec3 result=min(texture2D(image,hit).rgb,vec3(6.));
        return mix(src,result,confidence*gloss*F*.79);
      }
      last=t;
      stride*=quality>1.5?1.155:1.29;
      t+=stride;
    }
    return src;
  }
  vec2 lightAt(float z) {
    vec2 at=v/fieldPixel-.5, f=fract(at);
    vec2 base=(floor(at)+.5)*fieldPixel;
    vec3 sum=vec3(0.);
    for(int i=0;i<4;i++) {
      vec2 off=vec2(i&1,i>>1);
      vec3 s=texture2D(lightField,base+off*fieldPixel).rgb;
      vec2 k=mix(1.-f,f,off);
      float w=k.x*k.y*max(0.,1.-abs(s.b-z)/(.008+.08*z));
      sum+=vec3(s.xy,1.)*w;
    }
    return (sum.xy+vec2(.014,0.))/(sum.z+.014);
  }
  void main() {
    float z=depth(v);
    vec2 light=lightAt(z);
    vec3 eye=rayAt(v),ray=normalize(mat3(camWorld)*eye);
    float forward=max(0.,dot(ray,sunDir));
    float mist=light.y*(.009+.096*pow(forward,8.)+.48*pow(forward,52.))*sunPower;
    float path=min(260.,z*length(eye));
    float lowAir=exp(-max(0.,ray.y*path*.55+camWorld[3].y-1.6)*.055);
    float haze=(1.-exp(-.00265*max(0.,path-7.)*lowAir))*(1.-smoothstep(490.,850.,z));
    vec3 fog=mix(vec3(.24,.35,.46),vec3(1.02,.44,.124),pow(forward,5.));
    vec3 air=vec3(1.,.421,.118)*mist+fog*haze;
    vec3 src=reflectScene(texture2D(image,v).rgb,eye*z,mat3(camWorld)*eye);
    float lightScale=mix(light.x,1.,smoothstep(.48,2.,luma(src)))*(1.-haze);
    vec3 c=src*lightScale+air;
    vec4 flow=texture2D(motionTex,v);
    float detail=closeDetail(flow,z);
    vec2 prev=v-flow.xy;
    if(hasHistory && min(prev.x,prev.y)>0. && max(prev.x,prev.y)<1. && flow.z>0.) {
      vec4 history=sampleHistory(prev,detail);
      float depthError=abs(history.a-flow.z)/max(.5,flow.z);
      float keep=1.-smoothstep(.012,.078,depthError);
      if(keep>.001) {
        // Clip the reprojected sample against a neighbourhood in luma
        // and signed chroma. This protects changing signs and brake lights.
        vec3 lo=toYCoCg(src),hi=lo;
        for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) {
          if(i==0 && j==0) continue;
          vec3 s=toYCoCg(texture2D(image,v+vec2(i,j)*pixel).rgb);
          lo=min(lo,s); hi=max(hi,s);
        }
        vec3 a=toYCoCg(air);
        vec3 mid=(lo+hi)*(.5*lightScale)+a;
        vec3 span=(hi-lo)*(.5*lightScale)+vec3(.004,.002,.002)+.062*mid.x;
        vec3 delta=toYCoCg(history.rgb)-mid;
        vec3 r=abs(delta)/span;
        vec3 stable=toRGB(mid+delta/max(1.,max(r.x,max(r.y,r.z))));
        float contrast=abs(luma(stable-c))/(.08+luma(c)+luma(stable));
        float speed=length(flow.xy/pixel);
        float weight=mix(.875,.55,smoothstep(.45,10.,speed));
        // Animated eyes, hair and clothing can change independently of
        // the bones. Discard old detail sooner without amplifying jitter.
        float movement=length((flow.xy-jitter)/pixel);
        float local=mix(.67,.32,smoothstep(.18,3.5,movement));
        // Thin, dark strands against a bright window still need temporal
        // coverage when they fall between pixels on alternate frames.
        float strand=(1.-smoothstep(.007,.045,src.g))*smoothstep(.12,.45,hi.x-lo.x);
        weight=mix(weight,local,detail)*(1.-.66*contrast);
        weight=mix(weight,.77,detail*strand);
        c=mix(c,stable,weight*keep);
      }
    }
    gl_FragColor=vec4(clamp(c,vec3(0.),vec3(128.)),z);
  }
`

const downsample=`
  uniform sampler2D source;
  uniform vec2 strideUV;
  uniform bool threshold;
  vec3 tap(vec2 d) {
    vec3 c=texture2D(source,v+strideUV*d).rgb;
    if(!threshold) return c;
    float br=max(c.r,max(c.g,c.b));
    float soft=clamp(br-.47,0.,.81);
    return c*(max(br-.87,soft*soft*.625)/max(.001,br))/(1.+.082*br);
  }
  void main() {
    vec3 s=tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.));
    gl_FragColor=vec4(s*.25,1.);
  }
`

const finish=`
  uniform sampler2D resolved, motionTex, glow0, glow1, glow2, glow3;
  uniform vec2 jitter;
  uniform float shutter;
  void main() {
    vec4 src=texture2D(resolved,v);
    vec4 motion=texture2D(motionTex,v);
    float detail=closeDetail(motion,src.a);
    vec2 speed=(motion.xy-jitter)/pixel*shutter;
    // Shorter shutter for nearby people. Limit the footprint even on
    // low-frame-rate turns, without reducing the road's motion blur.
    speed*=mix(1.,min(.145,1.15/max(length(speed),.001)),detail);
    float travel=length(speed);
    vec3 c=src.rgb;
    if(travel>.85) {
      vec2 path=speed*pixel*min(1.,14./travel);
      float n=quality<.5?4.:quality>1.5?10.:6.;
      float w=1.;
      float offset=grain(gl_FragCoord.xy)-.5;
      for(int i=0;i<10;i++) {
        if(float(i)>=n) break;
        float t=(float(i)+.5+offset*.57)/n-.5;
        vec4 neighbour=texture2D(resolved,v+path*t);
        float k=(1.-smoothstep(.022,.135,abs(neighbour.a-src.a)/max(.35,src.a)))*(1.-abs(t));
        c+=neighbour.rgb*k;
        w+=k;
      }
      c=mix(src.rgb,c/w,smoothstep(.85,2.3,travel));
    }
    if(travel<=.85 || detail>.0) {
      // Restore fine type and material texture lost to bilinear reprojection.
      vec2 x=vec2(pixel.x,0.), y=vec2(0.,pixel.y);
      vec4 ring=.25*(texture2D(resolved,v+x)+texture2D(resolved,v-x)+
        texture2D(resolved,v+y)+texture2D(resolved,v-y));
      vec3 limit=c*.21+.002;
      float edge=smoothstep(.012,.05,abs(src.a-ring.a)/max(.35,src.a));
      float gain=mix(.34,.58*(1.-edge),detail);
      c+=clamp((src.rgb-ring.rgb)*gain,-limit,limit);
    }
    vec3 bloom=.31*texture2D(glow0,v).rgb+.29*texture2D(glow1,v).rgb
      +.23*texture2D(glow2,v).rgb+.17*texture2D(glow3,v).rgb;
    c=max(vec3(0.),c)+bloom*.135;
    // Warm highlights, cool skylight in shade, gentle lens falloff. ACES
    // sees the full linear signal, including the reflected and scattered light.
    float y=luma(c);
    c*=mix(vec3(.83,.995,1.12),vec3(1.11,1.01,.923),smoothstep(.035,.56,y));
    c=mix(vec3(luma(c)),c,1.045);
    vec2 r=v-vec2(.5,.53);
    c*=1.-.27*smoothstep(.10,.51,dot(r,r));
    gl_FragColor=vec4(max(vec3(0.),c),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)*.007;
  }
`

// Halton (2,3) centred to give zero net camera shift over each cycle.
const sampleOffsets=[[.5,1/3],[.25,2/3],[.75,1/9],[.125,4/9],[.625,7/9],[.375,2/9],[.875,5/9],[.0625,8/9]]
function buffer(options={}) {
  return new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,...options})
}
export function createFilm(renderer,camera,sun,motion) {
  const main=buffer({count:3,depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  main.textures[2].type=T.UnsignedByteType
  main.textures[2].minFilter=main.textures[2].magFilter=T.NearestFilter
  main.textures[1].minFilter=main.textures[1].magFilter=T.NearestFilter
  const history=[buffer(),buffer()], light=buffer()
  const glow=[buffer(),buffer(),buffer(),buffer()]
  const quad=new T.Mesh(new T.PlaneGeometry(2,2))
  const screen=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
  quad.frustumCulled=false
  screen.add(quad)
  const u={
    image:{value:main.texture},surfaceTex:{value:main.textures[2]},motionTex:{value:main.textures[1]},zBuffer:{value:main.depthTexture},
    pixel:{value:new T.Vector2()},fieldPixel:{value:new T.Vector2()},planes:{value:new T.Vector2()},
    jitter:{value:new T.Vector2()},phase:{value:0},quality:{value:1},
    camWorld:{value:camera.matrixWorld},invProjection:{value:camera.projectionMatrixInverse},
    sunMatrix:{value:sun.shadow.matrix},sunDir:{value:new T.Vector3()},shadowTex:{value:null},sunPower:{value:1},
    lightField:{value:light.texture},hasHistory:{value:false},pastImage:{value:null},resolved:{value:null},
    shutter:{value:0},source:{value:null},strideUV:{value:new T.Vector2()},threshold:{value:true}
  }
  glow.forEach((b,i)=>u['glow'+i]={value:b.texture})
  function pass(source) {
    return new T.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms:u,
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:common+source
    })
  }
  const aerial=pass(atmosphere), temporal=pass(resolve), blur=pass(downsample), output=pass(finish)
  function render(material,target) {
    quad.material=material
    renderer.setRenderTarget(target)
    renderer.render(screen,ortho)
  }
  const lastJitter=new T.Vector2(), rotation=new T.Quaternion()
  let frame=0
  function resize(q) {
    const {width:w,height:h}=q===LOW?{width:1,height:1}:renderer.domElement
    main.setSize(w,h)
    history.forEach(b=>b.setSize(w,h))
    const scale=q===0?3:2
    light.setSize(Math.ceil(w/scale),Math.ceil(h/scale))
    u.fieldPixel.value.set(1/light.width,1/light.height)
    u.pixel.value.set(1/w,1/h)
    u.quality.value=q
    glow.forEach((b,i)=>b.setSize(Math.ceil(w/(4<<i)),Math.ceil(h/(4<<i))))
    frame=0
  }
  function draw(scene,traffic,dt,cut,title,reduced) {
    if(cut || dt>.094 || Math.abs(rotation.dot(camera.quaternion))<.994) frame=0
    rotation.copy(camera.quaternion)
    const n=frame%8, [x,y]=sampleOffsets[n], proj=camera.projectionMatrix
    const jx=frame?(x-.4453125)/main.width:0, jy=frame?(y-.5)/main.height:0
    const savedX=proj.elements[8], savedY=proj.elements[9]
    proj.elements[8]-=jx*2
    proj.elements[9]-=jy*2
    camera.projectionMatrixInverse.copy(proj).invert()
    u.jitter.value.set(jx,jy).sub(lastJitter)
    lastJitter.set(jx,jy)
    u.phase.value=n
    u.planes.value.set(camera.near,camera.far)
    u.sunDir.value.subVectors(sun.position,sun.target.position).normalize()
    u.sunPower.value=title?.53:1
    motion.begin(camera,main.width,main.height,!frame)
    renderer.setRenderTarget(main)
    renderer.render(scene,camera)
    motion.end(traffic.group)
    u.shadowTex.value=sun.shadow.map.texture
    render(aerial,light)
    u.hasHistory.value=frame>0
    u.pastImage.value=history[1-frame%2].texture
    const current=history[frame%2]
    render(temporal,current)
    u.resolved.value=current.texture
    let from=current
    for(const to of glow) {
      u.source.value=from.texture
      u.strideUV.value.set(.25/to.width,.25/to.height)
      u.threshold.value=from===current
      render(blur,to)
      from=to
    }
    u.shutter.value=frame && dt>0 && !reduced?Math.min(.62,1/(125*dt)):0
    render(output,null)
    proj.elements[8]=savedX;proj.elements[9]=savedY
    camera.projectionMatrixInverse.copy(proj).invert()
    frame++
  }
  return {resize,draw}
}
