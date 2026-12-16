import * as T from 'three'
import {shutter} from './shutter.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import sunset from '../assets/sunset.hdr'

const sun=new T.Vector3(-.32,.238,-1).normalize()
function makeSky(scene) {
 const hdr=new HDRLoader().setDataType(T.FloatType).parse(sunset.buffer.slice(sunset.byteOffset,sunset.byteOffset+sunset.byteLength))
 const buf=new Uint16Array(hdr.data.length)
 // Clip out the solar disk for the specular probe; its directional light casts real shadows.
 for(let i=0;i<buf.length;i+=4){
   const v=i/(4*hdr.width*hdr.height), k=(v<.5?.76:.12)*Math.min(1,24/Math.max(.1,hdr.data[i]))
   buf[i]=T.DataUtils.toHalfFloat(hdr.data[i]*k);buf[i+1]=T.DataUtils.toHalfFloat(hdr.data[i+1]*k)
   buf[i+2]=T.DataUtils.toHalfFloat(hdr.data[i+2]*k*(v<.5?1:1.6));buf[i+3]=15360
 }
 const tex=new T.DataTexture(buf,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType)
 tex.colorSpace=T.LinearSRGBColorSpace;tex.flipY=true;tex.minFilter=tex.magFilter=T.LinearFilter
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 scene.environment=tex;scene.environmentIntensity= .62;scene.environmentRotation.y=2.515
 let seed=1237;const random=()=> (seed=Math.imul(16807,seed)>>>0)/4294967296
 const n=new T.DataTexture(Uint8Array.from({length:256*256},()=>random()*256),256,256,T.RedFormat)
 n.magFilter=n.minFilter=T.LinearFilter;n.wrapS=n.wrapT=T.RepeatWrapping;n.needsUpdate=true
 const sky=new T.Mesh(new T.SphereGeometry(240,48,32),new T.ShaderMaterial({
  uniforms:{hdr:{value:tex},sun:{value:sun},noiseMap:{value:n},time:{value:0}},
  side:T.BackSide,depthWrite:false,vertexShader:`
  varying vec3 eye;
  void main(){eye=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,
  fragmentShader:`
  uniform sampler2D hdr,noiseMap;
  uniform float time;uniform vec3 sun;varying vec3 eye;
  float cloud(vec2 uv){
    float a=.55,s=0.;
    for(int i=0;i<7;i++){ s+=a*texture2D(noiseMap,uv/256.).r;uv=mat2(1.65,-1.24,1.24,1.65)*uv+5.;a*=.52;}
    return s;
  }
  void main(){
    vec3 d=normalize(eye);
    float h=clamp(d.y,0.,1.),l=max(0.,dot(sun,d));
    float y=asin(h);
    // Project a photographic cloud deck to the lower edge of a warm break.
    float az=fract(atan(d.z,d.x)/6.283185+.5+.4);
    vec2 uv=vec2(fract(az+.00019*time),.503+y*.279);
    vec3 base=texture2D(hdr,uv).rgb;
    float lightness=dot(base,vec3(.25,.6,.15));
    vec2 plane=d.xz/(h+.145)*2.4+vec2(time*.033,0.);
    float f=cloud(plane);
    float shade=smoothstep(.32,.88,f);
    float cover=smoothstep(.046,.47,h);
    float density=pow(max(.015,lightness),1.65);
    vec3 steel=vec3(.205,.334,.472);
    vec3 light=vec3(1.,.532,.231);
    vec3 col=mix(base*.83,steel*density,.73)*(.72+.53*(1.-shade));
    col*=mix(vec3(1.),vec3(.57,.68,.78),cover);
    col+=light*pow(l,7.)*(.19+.29*density)*(1.-shade*.86);
    col+=pow(l,26.)*light*(.12+1.05*(1.-shade))+light*pow(l,315.)*1.93+light*pow(l,5400.)*13.;
    col=mix(vec3(.27,.33,.386)+light*pow(l,9.)*.55,col,smoothstep(-.01,.21,d.y));
    gl_FragColor=vec4(col,1.);
  }`
 }))
 sky.frustumCulled=false;sky.renderOrder=1000;scene.add(sky)
 // Eroded foothills, pre-lit into vertex colours. Aerial extinction is
 // evaluated by range here so the distant ridges merge with the city haze.
 const terrain=[],faces=[],colours=[],rows=7,count=528
 for(let k=0;k<3;k++){
  const r=101+k*24,base=terrain.length/3
  for(let j=0;j<=count;j++){
   const theta=(j/count-.5)*Math.PI*1.64
   const h=7+k*4.1+Math.sin(theta*6+k)*2+Math.sin(theta*16-k)*1.4
       +Math.sin(theta*47)*.54+Math.sin(theta*121+k)*.37+random()*.46
   for(let l=0;l<=rows;l++){
    const u=l/rows
    const a=theta+Math.sin(theta*19)*.042*(1-u)
    const rib=Math.sin(66*a+k+u*4)*.84+Math.sin(a*41-u*3)*1.26+random()*.7
    const d=r-21*(1-u)+rib
    const y=-1.3+(h+1.3)*u+rib*Math.sin(u*Math.PI)
    terrain.push(Math.sin(a)*d,y,-Math.cos(a)*d)
    const light=Math.max(0,Math.cos(a*40-u*3+.67))*(.22+random()*.78)
    const haze=.47+.115*k-.089*u
    const warm=.096*Math.pow(Math.max(0,Math.cos(theta+.29)),18)
    colours.push(.025+.033*light+.39*haze+warm,.043+.044*light+.437*haze+.64*warm,.051+.036*light+.527*haze+.32*warm)
    const i=base+j*(rows+1)+l,o=i-rows-1
    if(j&&l)faces.push(o-1,i-1,i,i,o,o-1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(terrain,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.setIndex(faces)
 scene.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})))
 return sky
}
export function optics(canvas,quality){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.18,270)
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.enabled=true;renderer.info.autoReset=false
 const sky=makeSky(scene)
 const key=new T.DirectionalLight(0xffd2a4,4.071);key.position.set(-12,17,-28);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-23,right:23,bottom:-22,top:25,near:.5,far:86});key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00017;key.shadow.normalBias=.026;key.shadow.radius=2
 const fill=new T.DirectionalLight(0xd5e7f7,1.26);fill.position.set(-13,21,12)
 const rim=new T.DirectionalLight(0xb6dafb,1.51);rim.position.set(17,6,-8)
 scene.add(key,fill,rim,new T.HemisphereLight(0xd4e6f9,0x988977,.765))
 scene.fog=new T.FogExp2(0x98a3ac,.017)
 const fp=!!renderer.extensions.has('EXT_color_buffer_float')
 const motion=shutter(renderer,scene,camera)
 const target=new T.WebGLRenderTarget(4,4,{type:fp?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(4,4)})
 const bloom=Array.from({length:4},()=>new T.WebGLRenderTarget(1,1,{type:target.texture.type,depthBuffer:false}))
 const quadScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({
   uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),
   vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader,depthTest:false,depthWrite:false
 })
 const filter=pass({src:null,offset:new T.Vector2(),first:0},`
  varying vec2 v;uniform sampler2D src;uniform vec2 offset;uniform float first;
  void main(){
   vec2 o=offset,u=o*vec2(1.,-1.);
   vec3 c=texture2D(src,v).rgb*.28+.18*(texture2D(src,v+o).rgb+texture2D(src,v-o).rgb+texture2D(src,v+u).rgb+texture2D(src,v-u).rgb);
   gl_FragColor=vec4(mix(c,max(vec3(0.),c-.92),first),1.);
  }`)
 const grade=pass({speed:motion.texture,exposure:0,src:target.texture,dep:target.depthTexture,glow:bloom[1].texture,haze:bloom[3].texture,
   pix:new T.Vector2(),level:quality,grain:0,punch:0,focus:16,lens:new T.Vector2(),power:0,drama:0,reactor:0},`
  varying vec2 v; uniform sampler2D src,dep,glow,haze,speed;uniform float exposure;
  uniform vec2 pix,lens; uniform float grain,punch,focus,power,drama,reactor;uniform int level;
  float z(vec2 p){return .18/(1.-texture2D(dep,p).r*.99933333);}
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 film(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
  void main(){
    vec2 p=v-.5;float r=dot(p,p),d=z(v);
    float rand=hash(gl_FragCoord.xy+grain);
    float ao=0.;
    vec3 c=texture2D(src,v).rgb;
    float radial=length(p*vec2(1.5,1.));
    if(abs(reactor)>.001){
     vec2 edge=p*abs(reactor)*r*.021;
     c.r=texture2D(src,v+edge).r;c.b=texture2D(src,v-edge).b;
     vec3 tint=reactor<0.?vec3(.08,.77,1.):vec3(1.,.29,.035);
     c*=max(vec3(.2),vec3(1.)-abs(reactor)*(.31+radial*.38)*(1.-tint*.56));
     c+=tint*abs(reactor)*.108*pow(radial,4.);
    }
    if(level>0){
     float blur=smoothstep(focus*1.28,focus*2.84,d)*(.76+.93*drama)+smoothstep(.43,.72,1.-d/focus)*drama*2.;
     vec3 flow=texture2D(speed,v).xyz;
     float visible=1.-smoothstep(.07,.61,abs(d-flow.z));
     vec2 move=flow.xy*visible*exposure;
     float pxLen=length(move/pix);
     move*=min(1.,(level==2?14.:9.)/max(.01,pxLen));
     vec2 dir=vec2(cos(rand*6.28),sin(rand*6.28));
     vec3 acc=vec3(0.);
     for(int i=0;i<8;i++){
       dir=mat2(-.737,.676,-.676,-.737)*dir;
       float diff=d-z(v+dir*pix*(1.2+float(i)*1.61));
       ao+=smoothstep(.016,.11,diff)*(1.-smoothstep(.2,1.65,diff));
       // Interleave the focus taps with the shutter trajectory.
       vec2 tap=v+pix*dir*blur-move*((float(i)+rand)*.125-.33);
       acc+=texture2D(src,tap).rgb;
     }
     c=mix(c,acc*.125,max(min(1.,blur),.83*smoothstep(.78,3.3,pxLen)));
     // Strongest at short, recessed contact shadows. Preserve sun highlights.
     c*=1.-ao*.102/(1.+.68*max(c.r,max(c.g,c.b)));
     vec3 b=texture2D(glow,v).rgb*.23+texture2D(haze,v).rgb*.235;
     vec2 dv=(lens-v)*.027;
     for(int i=1;i<7;i++){
       float a=float(i);
       b+=texture2D(haze,v+dv*a).rgb*.021;
       vec2 st=vec2(.011*a,0.);
       b+=.009*(texture2D(glow,v+st).rgb+texture2D(glow,v-st).rgb);
     }
     // Screen-space attenuation of rays by the opaque scene depth.
     float shafts=0.;
     vec2 towards=lens-v;
     for(int i=0;i<12;i++){
       vec2 tap=v+towards*(float(i)+rand)*.079;
       shafts+=smoothstep(48.,106.,z(tap))*(1.-float(i)/14.);
     }
     c+=b+pow(max(0.,1.-length(towards)*1.38),2.)*vec3(.029,.013,.004)*shafts*power;
    
    }
    c+=vec3(1.,.38,.076)*power*.16*pow(max(0.,1.-length((lens-v)*vec2(1.7,1.))),4.);
    c+=vec3(.8,.54,.34)*punch*.18;
    c=max(vec3(0.),c-vec3(.009,.006,.002));
    c*=vec3(.94,.95,.926)*(1.-r*(.82+drama*.38));
    c=film(c*.86);c=mix(vec3(dot(c,vec3(.21,.71,.08))),c,.841);
    c=pow(max(c,vec3(0.)),vec3(.49));
    c+=(rand-.5)*.022;
    gl_FragColor=vec4(c,1.);
  }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),grade);quadScene.add(quad)
 const pos=new T.Vector3()
 function resize(q=quality){
  quality=q;target.samples=q===2?4:q===1?2:0
  const w=innerWidth,h=innerHeight
  camera.aspect=w/h;camera.updateProjectionMatrix()
  const scale=Math.min(devicePixelRatio,[.76,1,1.5][q],Math.sqrt([1050000,2100000,3850000][q]/(w*h)))
  const W=Math.floor(w*scale),H=Math.floor(h*scale)
  renderer.setSize(W,H,false);target.setSize(W,H)
  bloom.forEach((b,i)=>b.setSize(Math.max(1,W>>(i+1)),Math.max(1,H>>(i+1))))
  grade.uniforms.pix.value.set(1/W,1/H);grade.uniforms.level.value=q
  const size=[768,1536,2048][q]
  if(key.shadow.mapSize.x!==size){key.shadow.mapSize.set(size,size);key.shadow.map?.dispose();key.shadow.map=null}
 }
 resize()
 function render(time,focus,punch,drama,reactor=0){
   renderer.info.reset()
   sky.material.uniforms.time.value=time
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   grade.uniforms.exposure.value=motion.sample(time,target.width,target.height,quality)
   if(quality>0){
    quad.material=filter
    bloom.forEach((b,i)=>{
     filter.uniforms.src.value=i?bloom[i-1].texture:target.texture
     filter.uniforms.first.value=+(i===0)
     filter.uniforms.offset.value.set(.64/b.width,.64/b.height)
     renderer.setRenderTarget(b);renderer.render(quadScene,ortho)
    })
   }
   const u=grade.uniforms
   pos.copy(sun).multiplyScalar(100).add(camera.position).project(camera)
   u.lens.value.set(pos.x*.5+.5,pos.y*.5+.5);u.power.value=pos.z<1?1:0
   u.grain.value=time*777;u.focus.value=focus;u.punch.value=punch;u.drama.value=drama;u.reactor.value=reactor
   quad.material=grade;renderer.setRenderTarget(null);renderer.render(quadScene,ortho)
 }
 // Capture once before the fighters are added. Reflections on moving alloy
 // contain the actual skyline and road, without six extra passes per frame.
 function reflectCity(rigs){
   if(!fp)return
   motion.watch(rigs)
   const probe=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType})
   const capture=new T.CubeCamera(.22,270,probe)
   capture.position.set(0,5.3,.3)
   capture.update(renderer,scene)
   const pmrem=new T.PMREMGenerator(renderer)
   const filtered=pmrem.fromCubemap(probe.texture)
   probe.dispose();pmrem.dispose()
   for(const r of rigs)r.root.traverse(o=>{
     const m=o.material
     if(!m?.isMeshStandardMaterial)return
     m.envMap=filtered.texture
     m.envMapIntensity=1.435
   })
 }
 return {renderer,scene,camera,resize,render,fp,reflectCity}
}
