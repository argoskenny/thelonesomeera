import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import sunset from '../assets/sunset.hdr'

const sun=new T.Vector3(-.32,.238,-1).normalize()
function makeSky(scene) {
 const hdr=new HDRLoader().setDataType(T.FloatType).parse(sunset.buffer.slice(sunset.byteOffset,sunset.byteOffset+sunset.byteLength))
 const buf=new Uint16Array(hdr.data.length)
 // Clip out the solar disk for the specular probe; its directional light casts real shadows.
 for(let i=0;i<buf.length;i+=4){
   const v=i/(4*hdr.width*hdr.height), k=(v<.5?.59:.095)*Math.min(1,24/Math.max(.1,hdr.data[i]))
   buf[i]=T.DataUtils.toHalfFloat(hdr.data[i]*k);buf[i+1]=T.DataUtils.toHalfFloat(hdr.data[i+1]*k)
   buf[i+2]=T.DataUtils.toHalfFloat(hdr.data[i+2]*k*(v<.5?1:1.6));buf[i+3]=15360
 }
 const tex=new T.DataTexture(buf,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType)
 tex.colorSpace=T.LinearSRGBColorSpace;tex.flipY=true;tex.minFilter=tex.magFilter=T.LinearFilter
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 scene.environment=tex;scene.environmentIntensity=.49;scene.environmentRotation.y=2.51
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
    vec2 uv=vec2(fract(atan(d.z,d.x)/6.283185+.5+.399),.504+y*.255);
    vec3 base=texture2D(hdr,uv).rgb;
    vec2 plane=d.xz/(h+.055)*2.35+vec2(time*.05,0.);
    float f=cloud(plane)*.925+cloud(plane*4.2)*.075;
    float c=smoothstep(.39,.77,f);
    float shade=smoothstep(.36,.83,cloud(plane+.15*sun.xz));
    vec3 col=base*mix(vec3(.58,.73,.86),vec3(1.24,.74,.45),pow(l,6.))*.6;
    vec3 light=vec3(1.,.45,.126);
    vec3 dark=mix(vec3(.029,.073,.103),vec3(.28,.38,.46),1.-shade);
    col=mix(col,dark+light*(1.5-shade)*pow(l,10.)*.9,c*.97);
    col+=pow(l,32.)*light*(.23+1.85*(1.-shade))+light*pow(l,420.)*3.+light*pow(l,6000.)*20.;
    col=mix(vec3(.33,.38,.43)+light*pow(l,9.)*.68,col,smoothstep(-.065,.178,d.y));
    gl_FragColor=vec4(col,1.);
  }`
 }))
 sky.frustumCulled=false;sky.renderOrder=1000;scene.add(sky)
 for(let k=0;k<3;k++){
  const verts=[],indices=[],r=107+k*22
  for(let j=0;j<=440;j++){
   const a=(j/440-.5)*Math.PI*1.72
   const h=6+k*4+Math.sin(a*6+k)*2+Math.sin(a*16-k)*1.4+Math.sin(a*57)*.8+random()*1.2
   verts.push(Math.sin(a)*r,-2,-Math.cos(a)*r,Math.sin(a)*r,h,-Math.cos(a)*r)
   const i=j*2;if(j)indices.push(i-2,i-1,i,i,i-1,i+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices)
  const range=new T.Mesh(g,new T.MeshBasicMaterial({color:[0x53616a,0x727b85,0x8f979c][k],side:T.DoubleSide,fog:false}))
  scene.add(range)
 }
 return sky
}
export function optics(canvas,quality){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.18,270)
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.enabled=true;renderer.info.autoReset=false
 const sky=makeSky(scene)
 const key=new T.DirectionalLight(0xffb97b,3.28);key.position.set(-17,23,-19);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-23,right:23,bottom:-22,top:25,near:.5,far:86});key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00017;key.shadow.normalBias=.032;key.shadow.radius=2
 const fill=new T.DirectionalLight(0xffe0cc,1.11);fill.position.set(-9,11,17)
 const rim=new T.DirectionalLight(0x99deff,1.62);rim.position.set(17,6,-8)
 scene.add(key,fill,rim,new T.HemisphereLight(0xb6dfff,0x756459,.79))
 scene.fog=new T.FogExp2(0x8997a6,.016)
 const fp=!!renderer.extensions.has('EXT_color_buffer_float')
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
 const grade=pass({src:target.texture,dep:target.depthTexture,glow:bloom[1].texture,haze:bloom[3].texture,
   pix:new T.Vector2(),level:quality,grain:0,punch:0,focus:16,lens:new T.Vector2(),power:0,drama:0,reactor:0},`
  varying vec2 v; uniform sampler2D src,dep,glow,haze;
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
     float blur=smoothstep(focus*1.24,focus*2.8,d)*(.54+.96*drama)+smoothstep(.43,.72,1.-d/focus)*drama*2.;
     vec2 dir=vec2(cos(rand*6.28),sin(rand*6.28));
     vec3 acc=vec3(0.);
     for(int i=0;i<8;i++){
       dir=mat2(-.737,.676,-.676,-.737)*dir;
       float diff=d-z(v+dir*pix*(1.2+float(i)*1.61));
       ao+=smoothstep(.016,.11,diff)*(1.-smoothstep(.2,1.65,diff));
       acc+=texture2D(src,v+pix*dir*blur).rgb;
     }
     c=mix(c,acc*.125,min(1.,blur));
     c*=1.-ao*.064;
     vec3 b=texture2D(glow,v).rgb*.26+texture2D(haze,v).rgb*.32;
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
     c+=b+pow(max(0.,1.-length(towards)*1.38),2.)*vec3(.036,.018,.007)*shafts*power;

    }
    c+=vec3(1.,.38,.076)*power*.16*pow(max(0.,1.-length((lens-v)*vec2(1.7,1.))),4.);
    c+=vec3(.8,.54,.34)*punch*.18;
    c=max(vec3(0.),c-vec3(.012,.008,.004));
    c*=vec3(.89,.924,.95)*(1.-r*(.82+drama*.38));
    c=film(c*.827);c=mix(vec3(dot(c,vec3(.21,.71,.08))),c,1.005);
    c=pow(max(c,vec3(0.)),vec3(.49));
    c+=(rand-.5)*.029;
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
 return {renderer,scene,camera,resize,render,fp}
}
