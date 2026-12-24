import * as T from 'three'
import { lit, mesh, point, vec, paper } from './kit.js'
import { curbWidth, clamp, smooth, truckOffset } from './chase.js'

// Project the real, mirrored street into the road. Asphalt grain breaks up
// reflections except where the water has pooled above the aggregate.
function asphalt(scene,a,mirror,projection) {
  const p=[],uv=[],tri=[],lane=[]
  for(let i=0;i<=1930;i++){
    const s=i*.5-20, w=curbWidth(s)
    for(const x of [-7,7]){
      p.push(...point(s,x).toArray())
      uv.push(x/6,s/6)
      lane.push(x,s,w)
    }
    if(i) {
      const j=2*i
      tri.push(j-2,j-1,j,j,j-1,j+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('street',new T.Float32BufferAttribute(lane,3))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  const paint=paper(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#000'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#fff'
    ctx.font='900 465px "PingFang TC", sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText('慢',256,266)
  })
  const m=lit(0xafb6bc,.83,.064,a.road)
  m.normalMap=a.normal
  m.normalScale.set(.42,.42)
  m.roughnessMap=a.rough
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{paintMap:{value:paint},mirrorTex:{value:mirror.texture},mirrorProjection:{value:projection}})
    shader.vertexShader = `attribute vec3 street;
      varying vec3 vLane;
      varying vec4 mirrorCoord;
      uniform mat4 mirrorProjection;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vLane = street;
      mirrorCoord = mirrorProjection * vec4(position,1.);
    `)
    shader.fragmentShader = `uniform sampler2D mirrorTex, paintMap;
      varying vec3 vLane;
      varying vec4 mirrorCoord;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=vLane.x, s=vLane.y, curb=vLane.z;
      vec2 coord=vMapUv;
      float wear=texture2D(roughnessMap,coord * .72).r;
      float grit=texture2D(map,coord * 2.).r;
      float intact=smoothstep(.206,.354,grit+.273*wear);
      vec2 slow=vec2((x-1.46)/1.54,(mod(s+18.,90.)-45.)/2.6)+.5;
      float marking=texture2D(paintMap,clamp(slow,vec2(.0),vec2(1.))).r;
      float ax=abs(x);
      float doubleYellow=1.-smoothstep(.035,.053,abs(ax-.084));
      float zebra=(1.-smoothstep(2.,2.04,abs(mod(s+9.,90.)-45.)))*(1.-smoothstep(.21,.24,abs(mod(x+.36,.72)-.36)));
      float shoulder=(1.-smoothstep(.042,.061,abs(ax-curb+1.34)))*step(2.4,mod(s+1.,5.));
      float crimson=1.-smoothstep(.06,.082,abs(ax-curb+.78));
      float pooling=texture2D(roughnessMap,coord * .42 + .4).r;
      float rut=abs(ax-1.41)-.73;
      float tracks=exp(-9.*rut*rut);
      float wetBand=sin(s*1.21+x*.69)*.019+sin(s*2.79-x*1.11)*.015;
      float pool=smoothstep(.725,.855,pooling*.78+wear*.22+wetBand+tracks*.048);
      float shoulderDirt=smoothstep(curb-1.23,curb+.17,ax);
      diffuseColor.rgb *= (1.19-.31*pool+.15*wear-.21*tracks)*(1.-.5*shoulderDirt);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.91,.52,.033),intact*doubleYellow*(1.-step(70.,mod(s,145.)))*(1.-zebra));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.75,.79,.81),max(max(shoulder,zebra),marking)*intact*.8);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.87,.025,.014),crimson*intact);
      float manhole=length(vec2(x-1.13,mod(s+2.,27.)-13.5));
      if(manhole<.37) {
        float steel=.52+.46*step(.1,sin(89.*x)*sin(90.*s));
        if(manhole>.304)steel=.47+.52*sin(manhole*192.);
        diffuseColor.rgb=vec3(.107,.098,.086)*steel;
        pool*=.28;
      }
      if(abs(ax-curb+.292)<.187){
        float drain=mod(s,8.);
        float edge=abs(ax-curb+.292);
        diffuseColor.rgb*=.61;
        if(drain<.756){
          float slot=step(.026,mod(drain,.059))*step(edge,.155);
          diffuseColor.rgb=vec3(.09,.083,.072)*(1.-slot*.96);
          pool*=.12;
        }
      }
    `).replace('#include <opaque_fragment>',`
      vec2 sampleUV=mirrorCoord.xy/mirrorCoord.w*.5+.5;
      vec2 ripple=texture2D(normalMap,coord*.59).rg-.5;
      vec2 gravel=texture2D(normalMap,coord*2.2).rg-.5;
      pool*=1.-.44*shoulderDirt;
      float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normal),.0,1.),2.1);
      vec2 origin=sampleUV+(ripple*.6+gravel)*vec2(.046,.218)*(1.-pool*.887);
      vec2 smear=vec2(.0015,(.012+.019*abs(gravel.x))*(1.-pool*.84));
      vec3 reflected=texture2D(mirrorTex,origin).rgb*.46
        +.27*(texture2D(mirrorTex,origin+smear).rgb+texture2D(mirrorTex,origin-smear).rgb);
      float wetness=(.135+.267*pool+.31*fresnel)*(1.-.31*shoulderDirt);
      outgoingLight=outgoingLight*.79+reflected*wetness;
      outgoingLight+=vec3(.008,.011,.026)*(1.-pool);
      #include <opaque_fragment>
    `)
  }
  const road=mesh(scene,geo,m)
  road.receiveShadow=true
  return road
}

const vs=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
const glowPass=`varying vec2 vUv;
uniform sampler2D frame;
uniform vec2 pixel;
void main(){
  vec3 sum=vec3(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
    vec3 p=texture2D(frame,vUv+vec2(float(x),float(y))*pixel*2.).rgb;
    sum+=max(vec3(0.),p-.52);
  }
  gl_FragColor=vec4(sum/9.,1.);
}`
const resolve=`
uniform sampler2D frame, glowMap, zMap;
uniform mat4 inverseVP;
uniform vec2 pixel;
uniform float rush, impact, clockTime;
uniform vec3 lampA,lampB,eye;
varying vec2 vUv;
float depth(vec2 at){return .09*114./(114.-texture2D(zMap,at).x*113.91);}
float mist(vec3 ray, vec3 source, float end){
  vec3 toLight=source-eye;
  float t=clamp(dot(ray,toLight),0.,end);
  float radius=length(toLight-ray*t);
  float integral=0.;
  for(int i=0;i<6;i++){
    vec3 delta=toLight-ray*clamp(t+float(i)-2.5,0.,end);
    integral+=exp(-.52*dot(delta,delta));
  }
  return integral*.032+.066*exp(-radius*.61);
}
void main(){
  vec2 p=vUv,rad=p-.5;
  float distanceToCam=depth(p);
  vec3 col=texture2D(frame,p).rgb;
  float vignette=dot(rad,rad);
  float speed=rush*vignette;
  vec3 glow=texture2D(glowMap,p).rgb*.18;
  float ao=0.;
  vec2 disk=vec2(1.,0.);
  for(int i=0;i<8;i++){
    vec2 offset=disk*pixel;
    float ring=mod(float(i),2.)*11.+5.;
    glow+=texture2D(glowMap,p+offset*ring).rgb*.091;
    float dz=distanceToCam-depth(p+offset*clamp(55./distanceToCam,1.3,12.));
    ao+=smoothstep(.015,.13,dz)*(1.-smoothstep(.15,.72,dz));
    disk=mat2(-.737,.676,-.676,-.737)*disk;
  }
  if(speed>.003){
    vec3 motion=vec3(0.);
    for(int j=1;j<=4;j++)motion+=texture2D(frame,p-rad*speed*.042*float(j)).rgb;
    col=mix(col,motion*.25,min(.46,speed*1.8));
  }
  col*=1.-.049*ao;
  vec4 hit=inverseVP*vec4(p*2.-1.,texture2D(zMap,p).x*2.-1.,1.);
  vec3 delta=hit.xyz/hit.w-eye;
  vec3 ray=normalize(delta);
  float reach=length(delta);
  col+=vec3(1.,.48,.17)*(mist(ray,lampA,reach)+mist(ray,lampB,reach));
  col+=glow*.45;
  col*=1.015-.69*vignette;
  col+=vec3(.8,.071,.012)*impact*vignette*2.;
  col=pow(max(vec3(0.),col*vec3(1.025,1.,1.08)),vec3(1.08));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))+clockTime*.003))-.5)*.012;
}`

export function film(canvas,a,reduced) {
  const mobile=matchMedia('(pointer:coarse)').matches
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false})
  const floats=renderer.extensions.has('EXT_color_buffer_float')
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.09,114), mirrorCam=camera.clone()
  scene.background=new T.Color(0x456da8)
  scene.fog=new T.FogExp2(0x274368,.0235)
  scene.environment=a.env
  scene.environmentIntensity=.274
  scene.environmentRotation.y=1.6
  const sky=new T.Mesh(new T.SphereGeometry(108,40,20),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{skyMap:{value:a.env}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir; uniform sampler2D skyMap;
      void main(){
        vec3 n=normalize(dir);
        vec2 uv=vec2(atan(n.z,n.x)/6.283+.5,asin(n.y)/3.142+.5);
        vec3 clouds=texture2D(skyMap,uv).rgb;
        float haze=pow(1.-clamp(n.y,0.,1.),5.);
        gl_FragColor=vec4(mix(vec3(.004,.033,.148),vec3(.076,.164,.38),haze)+min(clouds,vec3(1.)) * vec3(.015,.079,.22),1.);
      }`
  }))
  scene.add(sky)
  const hemi=new T.HemisphereLight(0x91b5ff,0xc49788,.94)
  const sun=new T.DirectionalLight(0xffd5b3,1.74)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:9,bottom:-9,near:.1,far:38})
  sun.shadow.mapSize.setScalar(mobile?768:1536)
  sun.shadow.bias=-.00035
  sun.shadow.normalBias=.018
  sun.shadow.radius=2.45
  const rim=new T.PointLight(0xff6f2e,19,8,2)
  const neon=new T.PointLight(0x569eff,12,8,2)
  const tail=new T.PointLight(0xff7643,4,5,2)
  const sodium=new T.PointLight(0xffc47a,0,11,2)
  const shop=new T.PointLight(0xffe0ae,0,9,2)
  scene.add(sodium,shop)
  scene.add(hemi,sun,sun.target,rim,neon,tail)
  const target=(depthBuffer=true)=>new T.WebGLRenderTarget(1,1,{depthBuffer,type:floats?T.HalfFloatType:T.UnsignedByteType})
  const frame=target(), mirror=target(), bloom=target(false)
  if(!mobile)frame.samples=2
  frame.depthTexture=new T.DepthTexture(1,1)
  const reflection=new T.Matrix4()
  const road=asphalt(scene,a,mirror,reflection)
  const plane=new T.PlaneGeometry(2,2), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    frame:{value:frame.texture},glowMap:{value:bloom.texture},zMap:{value:frame.depthTexture},
    pixel:{value:new T.Vector2()},rush:{value:0},impact:{value:0},clockTime:{value:0},
    lampA:{value:vec()},lampB:{value:vec()},eye:{value:camera.position},inverseVP:{value:new T.Matrix4()}
  }
  const pass=fragmentShader=>new T.Mesh(plane,new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader,depthTest:false,depthWrite:false}))
  const bright=pass(glowPass), finish=pass(resolve)
  let quality=1, animX=0, boost=0, azimuth=0, lastTime=-1, count=0, samples=0
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight
    const ratio=Math.min(devicePixelRatio,Math.sqrt((mobile?840000:1750000)/(w*h)),1.6)*quality
    const W=Math.round(w*ratio), H=Math.round(h*ratio)
    renderer.setSize(W,H,false)
    frame.setSize(W,H)
    bloom.setSize(Math.ceil(W/4),Math.ceil(H/4))
    mirror.setSize(Math.ceil(W*.48),Math.ceil(H*.48))
    uniforms.pixel.value.set(1/W,1/H)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize',resize)
  function draw(g,dt) {
    const s=g.s, now=g.time, narrow=camera.aspect<.9
    const stop=1-smooth((g.truck-s-6)/4)
    const nearStop=g.hold||g.flight||g.mode==='won'?stop:0
    const bump=reduced?0:1, hit=clamp((g.hit-.92)*2)
    if (now<lastTime||lastTime<0) { animX=g.x; boost=0; azimuth=0 }
    lastTime=now
    animX+=(g.x-animX)*(1-Math.exp(-dt*8))
    boost+=((g.boost?1:0)-boost)*(1-Math.exp(-dt*5))
    azimuth+=(nearStop-azimuth)*(1-Math.exp(-dt*5))
    const aim=azimuth
    const shake=hit*bump
    const rise=(.025*Math.cos(2*g.phase)*clamp(g.speed/4)+shake*.11*Math.sin(71*now))*bump
    const back=(narrow?4.52:4.08)-aim*1.05
    const y=2.64+rise+g.height*.26-g.slide*.32-aim*.49
    const shoulder=(narrow?.38:.53)*(1-aim)+aim*(narrow?.95:1.42)
    const x=animX*(narrow?.91:.73)+shoulder+.088*shake*Math.sin(117*now)
    camera.position.copy(point(s-back,x,y))
    camera.fov=(narrow?66:54)+boost*7.7*bump-aim*5
    camera.updateProjectionMatrix()
    const target=point(s+6,animX*.47+aim*.03,.68+g.height*.22+aim*.56)
    camera.lookAt(target)
    camera.rotateZ(bump*(g.vx*.0024+.028*hit*Math.sin(now*54)))
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    const center=point(s+4)
    sun.position.copy(point(s-1.8,-4.8,8.6))
    sun.target.position.copy(center)
    const lamp=27*Math.floor((s+4)/27)
    const warm=point(lamp,-2.5,5.03)
    const next=point(lamp+27,2.5,5.03)
    uniforms.lampA.value.copy(warm)
    uniforms.lampB.value.copy(next)
    const pole=27*Math.round((s+2)/27)
    const block=Math.round((s+1)/9)
    sodium.position.copy(point(pole,-2.29,4.96))
    sodium.intensity=39
    shop.position.copy(point(block*9,block%2?5.41:-5.41,2.42))
    shop.color.setHex(block%3?0xffb47a:0xbffff2)
    shop.intensity=24*(1-smooth((Math.abs(s+1-block*9)-1.75)/2.75))
    rim.position.copy(point(s+1.64,-3.57,2.45))
    neon.position.copy(point(s-.9,3.64,3.6))
    rim.intensity=17+7*Math.sin(s*.58)
    neon.intensity=13+6*Math.cos(s*.65)
    tail.position.copy(point(g.truck-1.47,truckOffset(g.truck,g.route),1.09))
    tail.intensity=g.hold?4.7:2.55+1.3*Math.sin(now*6)
    mirrorCam.position.copy(camera.position)
    mirrorCam.position.y*=-1
    mirrorCam.up.copy(camera.up).applyQuaternion(camera.quaternion)
    mirrorCam.up.y*=-1
    const direction=camera.getWorldDirection(vec())
    direction.y*=-1
    mirrorCam.lookAt(direction.add(mirrorCam.position))
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix)
    mirrorCam.updateMatrixWorld()
    reflection.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
    uniforms.inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    uniforms.rush.value=boost*bump
    uniforms.impact.value=hit
    uniforms.clockTime.value=now
    road.visible=false
    renderer.setRenderTarget(mirror)
    renderer.render(scene,mirrorCam)
    road.visible=true
    renderer.shadowMap.needsUpdate=true
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    renderer.setRenderTarget(bloom)
    renderer.render(bright,ortho)
    renderer.setRenderTarget(null)
    renderer.render(finish,ortho)
    if(dt>0 && dt<.13 && now>2) {
      count++
      samples+=dt
      if(count>=80) {
        const rate=count/samples
        const scale=rate<35?Math.max(.57,quality*.85):rate>57?Math.min(1,quality+.04):quality
        samples=count=0
        if(scale!==quality) {quality=scale;resize()}
      }
    }
  }
  return {scene,camera,draw}
}
