import * as T from 'three'
import { roads, stops, lightAt, point } from './route.js'
import {halfRoad,perimeter,sideStreetEnd,links,runs} from './road-grid.js'

const half = Math.PI / 2
const gray = 0x717676, dark = 0x242a2a, white = 0xdddccd
const loader = new T.TextureLoader()
function surface(name, scale, color = false) {
  const tex = loader.load('./'+name+'.webp')
  if (color) tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.setScalar(scale)
  tex.anisotropy = 8
  return tex
}

// Weather channels from the site's QingTian Lane include coarse tarnish,
// vertical runoff and hairline fractures. The same field crosses the kerb.
function weatherTexture() {
  const tex = loader.load('./city/weather.jpg')
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function asphalt(scene, reflection, weather) {
  const material = new T.MeshStandardMaterial({
    color: 0x656877, roughness: .82, envMapIntensity: .28,
    map: surface('asphalt', 140, true), normalMap: surface('asphalt-normal', 140),
    roughnessMap: surface('asphalt-roughness', 140), normalScale: new T.Vector2(.37,.37)
  })
  // Project a real mirrored scene into the water film. The local surface and
  // broad drainage patterns control reflection strength, breakup and blur.
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, reflection.uniforms)
    sh.uniforms.wear={value:weather}
    sh.vertexShader = 'varying vec3 pavement;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npavement=(modelMatrix*vec4(position,1.)).xyz;')
    sh.fragmentShader = `
      varying vec3 pavement;
      uniform sampler2D wetImage, wear;
      uniform mat4 wetMatrix;
      uniform float wetActive;
      float hash(vec2 p) { return fract(52.982*fract(dot(p,vec2(.06711056,.00583715)))); }
      float noise2d(vec2 p) {
        vec2 f=fract(p); f=f*f*(3.-2.*f); p=floor(p);
        return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),
          mix(hash(p+vec2(0,1)),hash(p+vec2(1,1)),f.x),f.y);
      }
    ` + sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 w=pavement.xz;
      float grain=texture2D(normalMap,vNormalMapUv).y-.5;
      // Break up the patches independently of the painted lane boundaries.
      vec2 avenue = abs(w.y+480.)<10.5 ? w.yx+vec2(480.,0.) :
        vec2(w.x-(w.x>300.?600.:0.),w.y);
      vec3 tarnish=texture2D(wear,w*.135).rgb;
      float edge=1.-smoothstep(.04,.63,abs(abs(avenue.x)-10.52));
      float lateral=mod(avenue.x+sin(avenue.y*.155)*.065+tarnish.x*.07,3.5);
      float rut=1.-smoothstep(.048,.295,abs(abs(lateral-1.75)-.91));
      vec2 cell=avenue/vec2(2.94,7.17);
      vec2 seed=vec2(hash(floor(cell)),hash(floor(cell)+.312));
      vec2 seam=abs(fract(cell)-.5+.22*(seed.yx-.5)) + (tarnish.rb-.5)*.014;
      seam-=vec2(.17,.06)+.23*seed.yx;
      float panel=step(.84,seed.x)*(1.-smoothstep(-.003,.003,max(seam.x,seam.y)));
      float border=step(.84,seed.x)*(1.-smoothstep(.002,.009,abs(max(seam.x,seam.y))));
      float humidity=noise2d(w*.35)*.44+noise2d(w*.101)*.35+noise2d(w*1.8)*.21;
      float fissure=smoothstep(.63,.96,tarnish.g)*(.38+.45*panel);
      float pool=smoothstep(.366,.596,humidity+grain*.29-rut*.079-panel*.16+edge*.24+tarnish.b*.054);
      float sheen=smoothstep(.32,.66,humidity+tarnish.r*.084);
      diffuseColor.rgb *= (.74+tarnish.r*.44+.16*tarnish.b)*(1.-rut*.13-panel*.25-border*.42-edge*.37-fissure*.49);
      roughnessFactor = mix(clamp(roughnessFactor*1.29,.44,.91), .11, pool*.92);
    `).replace('#include <normal_fragment_maps>',`
      vec3 coarseNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,coarseNormal,pool*.72));
    `).replace('#include <opaque_fragment>',`
      vec4 proj=wetMatrix*vec4(pavement,1.);
      vec2 uvw=proj.xy/proj.w*.5+.5;
      float dist=length(vViewPosition);
      // Schlick reflectance for an air/water boundary (IOR 1.333).
      float cosine=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float fresnel=.02037+.97963*pow(1.-cosine,5.);
      float thickness=smoothstep(.19,.88,pool+.31*sheen);
      vec2 ripple=vec2(noise2d(w*5.)-.5,grain*2.+noise2d(w*3.)-.5);
      float rough=clamp(roughnessFactor*1.23,.105,1.);
      vec2 q=uvw+ripple*vec2(.004,.042)*rough;
      vec3 refl=textureLod(wetImage,q,rough*2.5).rgb;
      vec2 smear=vec2(.0007,.011)*rough;
      refl=(refl*2.+textureLod(wetImage,q-smear,rough*2.).rgb+
                    textureLod(wetImage,q+smear,rough*2.).rgb)*.25;
      float amount=fresnel*mix(.29,.96,thickness)*wetActive;
      amount*=smoothstep(0.,.18,proj.w);
      amount*=1.-smoothstep(.43,.5,max(abs(uvw.x-.5),abs(uvw.y-.5)));
      amount*=1.-.12*rut-.31*panel-fissure*.4;
      // Reflective water attenuates the light returning from the substrate.
      vec3 under=outgoingLight*(.84+grain*.48-.29*thickness);
      outgoingLight=mix(under,min(refl,vec3(11.)),amount);
      #include <opaque_fragment>`)
  }
  const ground = new T.Mesh(new T.PlaneGeometry(1900,1900),material)
  ground.position.set(280,0,-200)
  ground.rotation.x=-half
  ground.receiveShadow=true
  scene.add(ground)
  return ground
}

function texture(w,h,paint) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  paint(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return tex
}

function lettering(text, sub, bg='#06725e', fg='white') {
  return texture(768,192,(g,w,h)=>{
    g.fillStyle=bg; g.fillRect(0,0,w,h)
    g.strokeStyle=fg; g.lineWidth=4
    g.beginPath();g.roundRect(6,6,w-12,h-12,13);g.stroke()
    g.textAlign='center';g.fillStyle=fg
    g.font='bold 96px system-ui';g.fillText(text,w/2,110,w-34)
    g.font='bold 42px sans-serif';g.fillText(sub,w/2,164,w-28)
  })
}

function stencil(text) {
  const map=texture(256,1024,(g,w,h)=>{
    g.textAlign='center'; g.fillStyle='#eee9d6'
    g.font='900 230px system-ui'
    if (text==='arrow') {
      g.beginPath()
      for(const [x,y] of [[128,0],[247,350],[158,295],[158,990],[98,990],[98,295],[9,350]]) g.lineTo(x,y)
      g.fill()
    } else {
      g.scale(1,4/text.length)
      Array.from(text).forEach((c,i)=>g.fillText(c,128,215+256*i))
    }
    let r=1
    g.globalCompositeOperation='destination-out'
    for(let i=0;i<6500;i++){
      r=(r*16807)%2147483647
      g.fillRect(r%256,(r>>>9)%1024,1+(r%4),1+(r%3))
    }
  })
  return new T.MeshStandardMaterial({map,transparent:true,opacity:.77,roughness:.51,depthWrite:false})
}

// Staggered pavers, joint bevels, water channels and the guidance strip share
// the same metric UVs even when the length of a city block changes.
function pavementMaterial(wear,reflection) {
  const floor=loader.load('./city/floor-color.jpg')
  const grain=loader.load('./city/concrete-normal.jpg')
  floor.colorSpace=T.SRGBColorSpace
  for (const tex of [floor,grain]) {
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=4
  }
  const mat=new T.MeshStandardMaterial({map:floor,normalMap:grain,
    normalScale:new T.Vector2(.38,.38),roughness:.58,envMapIntensity:.54})
  mat.onBeforeCompile=sh=>{
    sh.uniforms.grime={value:wear}
    Object.assign(sh.uniforms,reflection.uniforms)
    sh.vertexShader='varying vec2 walk;\n'+sh.vertexShader
      .replace('#include <uv_vertex>', `
        #include <uv_vertex>
        vec4 p = instanceMatrix * vec4(position,1.);
        walk=vec2(abs(p.x)-10.5, p.z);
        vMapUv=(p.xz*.252);
        vNormalMapUv=p.xz*.63;
      `)
    sh.fragmentShader='varying vec2 walk; uniform sampler2D grime,wetImage; uniform mat4 wetMatrix; uniform float wetActive;\n'+sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 pavementUv=walk;
        vec3 wear=texture2D(grime,pavementUv*.139).rgb;
        float margin=step(pavementUv.x,.235);
        vec2 st=pavementUv-vec2(.235,0.);
        vec2 paving=mix(vec2(.32,.49),vec2(.235,.92),margin);
        st/=paving;
        st.y+=.5*mod(floor(st.x),2.)*(1.-margin);
        vec2 joint=abs(fract(st)-.5);
        vec2 width=fwidth(st)*.55+vec2(.002);
        vec2 seam=smoothstep(.489-width,.493+width,joint);
        float gap=max(seam.x,seam.y);
        float tile=fract(52.982*fract(dot(floor(st),vec2(.06711056,.00583715))));
        vec3 concrete=texture2D(map,vMapUv).rgb;
        vec3 tint=vec3(.75,.75,.76)*(.79+.36*tile);
        // Two border courses and darker joints, with grazing edge wear.
        tint*=mix(.75,1.,smoothstep(.02,.49,pavementUv.x));
        tint*=mix(.38,1.,1.-smoothstep(4.65,6.17,pavementUv.x));
        float band=step(.235,pavementUv.x)*step(pavementUv.x,.56);
        tint*=1.-.41*band;
        tint=mix(tint,vec3(1.12,1.09,1.01),margin*.81);
        float guide=step(2.795,pavementUv.x)*step(pavementUv.x,3.115);
        float rib=1.-smoothstep(.21,.36,abs(fract(st.x*4.)-.5));
        float worn=1.-smoothstep(.16,.73,wear.g);
        float pool=smoothstep(.31,.72,wear.r*.71+wear.b*.26+margin*.05+.1);
        tint=mix(tint,vec3(1.35,.79,.26)*(.69+.31*rib),guide*.81);
        float wearScale=.56+.38*wear.r+.15*worn;
        diffuseColor.rgb=concrete*tint*wearScale*(1.-.59*gap)*(1.-.17*pool);
      `).replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = mix(.72, .23, pool*(1.-gap*.74));
      `).replace('#include <opaque_fragment>',`
        vec3 world=cameraPosition-vViewPosition*mat3(viewMatrix);
        // Reproject the raised kerb onto the common water plane.
        world.xz+=(world.xz-cameraPosition.xz)*.15/max(.36,cameraPosition.y);
        vec4 clip=wetMatrix*vec4(world.x,0.,world.z,1.);
        vec2 uvFilm=clip.xy/clip.w*.5+.5;
        uvFilm.y+=(wear.r-.48)*.058;
        float edgeFade=1.-smoothstep(.41,.5,max(abs(uvFilm.x-.5),abs(uvFilm.y-.5)));
        vec3 window=textureLod(wetImage,uvFilm,2.36+gap).rgb;
        float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
        outgoingLight=mix(outgoingLight*(1.-.28*pool),min(window,vec3(4.)),
          edgeFade*(.04+.59*fresnel)*pool*wetActive*(1.-gap));
        #include <opaque_fragment>
      `)
  }
  return mat
}

function blockKit(wear) {
  const base=new T.MeshStandardMaterial({roughness:.6,metalness:.16})
  const paint=new T.MeshStandardMaterial({roughness:.53,metalness:.1})
  // Sun-bleached paint is worn most where compacted tyre paths cross it.
  for (const mat of [base,paint]) {
    const isPaint=mat===paint
    mat.customProgramCacheKey=()=> 'xinyi-furniture-'+isPaint
    mat.onBeforeCompile=sh=>{
      sh.uniforms.age={value:wear}
      sh.vertexShader='varying vec3 place; varying vec2 faceUV;\n'+sh.vertexShader
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          place=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          faceUV=uv;
        `)
      sh.fragmentShader='varying vec3 place; varying vec2 faceUV; uniform sampler2D age;\n'+sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (isPaint ? `
          vec3 stain=texture2D(age,place.xz*.29).rgb;
          vec2 rim=abs(faceUV-.5);
          float fringe=smoothstep(.443,.497,max(rim.x,rim.y));
          float scratch=texture2D(age,place.xz*1.21).r;
          float worn=smoothstep(.32,.86,scratch*.57+stain.g*.36+fringe*.31);
          float faded=.44+.42*stain.b+.27*stain.r;
          diffuseColor.rgb*=faded*(1.-.75*worn);
          if(worn>.92&&length(vViewPosition)<36.) discard;
        ` : `
          vec2 panel=(place.y<.24 ? place.xz : vec2(place.x+place.z,place.y))*.328;
          vec3 ageMask=texture2D(age,panel).rgb;
          float grime=.63+ageMask.b*.42+ageMask.r*.19;
          diffuseColor.rgb*=grime*(.51+.49*smoothstep(.16,.67,place.y));
        `))
    }
  }
  const glow=new T.MeshBasicMaterial({toneMapped:false})
  const cube=new T.BoxGeometry(), pole=new T.CylinderGeometry(.5,.5,1,10)
  const dummy=new T.Object3D()
  const items=new Map()
  function instance(group,geometry,material,x,y,z,w,h,d,color,rz=0) {
    dummy.position.set(x,y,z)
    dummy.scale.set(w,h,d)
    dummy.rotation.set(0,0,rz)
    dummy.updateMatrix()
    const id=geometry.uuid+material.uuid
    if(!items.has(id)) items.set(id,{geometry,material,data:[]})
    items.get(id).data.push([dummy.matrix.clone(),new T.Color(color)])
  }
  return {
    box:(g,x,y,z,w,h,d,c,lit=false)=>instance(g,cube,lit?glow:base,x,y,z,w,h,d,c),
    line:(g,x,z,w,d,c=white,y=.024)=>instance(g,cube,paint,x,y,z,w,.008,d,c),
    rod:(g,x,y,z,d,h,c=gray,a=0)=>instance(g,pole,base,x,y,z,d,h,d,c,a),
    flush(g) {
      for(const {geometry,material,data} of items.values()) {
        const mesh=new T.InstancedMesh(geometry,material,data.length)
        data.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
        mesh.castShadow=material===base
        mesh.receiveShadow=material!==glow
        g.add(mesh)
      }
      items.clear()
    }
  }
}

export function buildStreets(scene,reflection) {
  const wear=weatherTexture()
  const ground=asphalt(scene,reflection,wear)
  const {box,rod,line,flush}=blockKit(wear)
  const lights=[], stopsLED=[], clusters=[]
  const quad=new T.PlaneGeometry()
  const lens=new T.SphereGeometry(.157,12,7)
  const signalMats=[0x101a17,0xff2d11,0xffb820,0x04ff8b].map((color,i)=>
    new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(i?6.2:1),toneMapped:false}))
  const markings = {bus:stencil('公車專用'), arrow:stencil('arrow'), speed:stencil('50'), stop:stencil('公車停靠區')}
  const iron = new T.MeshStandardMaterial({map:surface('road-iron',1,true),metalness:.52,roughness:.45})
  const disk=new T.CircleGeometry(.39,32)
  const glass = new T.MeshStandardMaterial({color:0x75a6aa,roughness:.16,metalness:.25,transparent:true,opacity:.38})
  const paving=pavementMaterial(wear,reflection)
  // The ironwork sheet contains a round cover, a drain and a hinged utility lid.
  const grating=new T.PlaneGeometry(), lid=new T.PlaneGeometry()
  for (const [geo,x,y] of [[disk,.5,.5],[grating,.5,0],[lid,0,0]]) {
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++) uv.setXY(i,x+.008+uv.getX(i)*.484,y+.008+uv.getY(i)*.484)
  }
  function plane(g,x,y,z,w,h,mat,rotx=0,roty=0,geometry=quad) {
    const mesh=new T.Mesh(geometry,mat)
    mesh.position.set(x,y,z);mesh.rotation.set(rotx,roty,0,'YXZ');mesh.scale.set(w,h,1)
    mesh.receiveShadow=true
    g.add(mesh)
    return mesh
  }
  function placard(g,x,y,z,w,h,map,a=0) {
    const mat=map.generateMipmaps ?
      new T.MeshStandardMaterial({map,roughness:.43,emissiveMap:map,emissive:0x777777,side:T.DoubleSide}) :
      new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false})
    return plane(g,x,y,z,w,h,mat,0,a)
  }
  function panel(w,h) {
    const map=texture(w,h,()=>{})
    map.generateMipmaps=false;map.minFilter=T.LinearFilter
    return map
  }
  function lamp(g,x,z,side) {
    rod(g,x,4.23,z,.17,8.2)
    rod(g,x,.63,z,.34,.97,dark)
    rod(g,x,.22,z,.47,.14,0x5b5a50)
    rod(g,x,1.13,z,.28,.12,0x5b5a50)
    rod(g,x-side*1.17,8.47,z,.112,2.54,gray,side*1.27)
    box(g,x-side*2.64,8.84,z,1.08,.145,.43,dark)
    box(g,x-side*2.64,8.753,z,.9,.04,.36,0xffe7af,true)
    box(g,x-side*2.58,8.957,z,.72,.08,.31,0x59646a)
    rod(g,x-side*2.06,8.85,z,.14,.34,gray,half)
    for(let j=0;j<3;j++) rod(g,x,1.22+j*.27,z,.191,.135,0xedb127)
  }
  function signal(g,ri,s,sign,reverse=false) {
    const dir=reverse?-1:1, z=-s-dir*10.95, x=dir*10.95
    rod(g,x,3.16,z,.197,6.3)
    rod(g,x,.76,z,.38,1.22,dark)
    rod(g,dir*6.46,6.18,z,.126,9.13,gray,half)
    rod(g,dir*8.91,5.78,z,.08,4.17,gray,dir*1.37)
    const signMat=lettering(sign, ['Shifu','Songzhi','Songren','Zhongxiao E.','Songgao','Songshou','Xinyi','Keelung'].map(s=>s+' Rd.')[['市府路','松智路','松仁路','忠孝東路','松高路','松壽路','信義路','基隆路'].indexOf(sign)] || 'Xinyi Dist.')
    placard(g,dir*8.17,5.52,z+dir*.08,3.6,.96,signMat,reverse?Math.PI:0)
    const map=panel(128,96)
    // The near-facing signal serves pedestrians travelling parallel to the
    // avenue. Its remaining time follows the same phase used by walkers.
    const walk=panel(80,136), walkX=dir*11.47
    box(g,walkX,2.65,z,.52,.87,.32,0x1a2124)
    box(g,walkX,3.12,z+dir*.06,.59,.064,.48,0x242827)
    box(g,dir*11.14,2.64,z,.53,.063,.088,0x58615c)
    const display=placard(g,walkX,2.65,z+dir*.171,.451,.78,walk,reverse?Math.PI:0)
    for(const col of [2.85,5.37]) {
      box(g,dir*col,5.62,z,1.39,.58,.41,0x171e1f)
      box(g,dir*col,5.93,z,1.47,.049,.39,0x282e2e)
      box(g,dir*col,5.32,z,1.47,.025,.39,0x282e2e)
      rod(g,dir*col,6.0,z,.067,.46,dark)
      const bulbs=[-1,0,1].map(k=>{
        const dot=new T.Mesh(lens,signalMats[0])
        dot.position.set(dir*(col+k*.42),5.62,z+dir*.213)
        dot.scale.z=.48;g.add(dot)
        box(g,dot.position.x,5.82,z+dir*.25,.37,.039,.31,dark)
        return dot
      })
      lights.push({g,ri,s,bulbs,map:col===2.85?map:null,walk,display,position:point(ri,s),previous:''})
    }
    box(g,dir*3.99,5.62,z,.79,.64,.3,dark)
    placard(g,dir*3.99,5.62,z+dir*.16,.73,.54,map,reverse?Math.PI:0)
  }
  function routeBoard(g,stop,k) {
    const x=11.43,z=k-2
    const frame=0x475754,satin=0x90918a
    box(g,x,1.54,z,.43,1.038,.131,frame)
    // Match both sides of the aluminium cabinet, including the live route,
    // the current stop, route order and the actual in-game fare.
    const print=texture(480,1152,(ctx,w,h)=>{
      const green='#066457',black='#172d32',cream='#faf7e7'
      function rect(x,y,w,h,c) {
        ctx.fillStyle=c
        ctx.fillRect(x,y,w,h)
      }
      function text(str,x,y,size,c=black,limit=435,heavy=false) {
        ctx.font=(heavy?'bold ':'')+size+'px "PingFang TC", system-ui'
        ctx.fillStyle=c
        ctx.fillText(str,x,y,limit)
      }
      rect(0,0,w,h,cream)
      rect(0,0,w,153,green)
      rect(24,22,124,110,cream)
      text('88',32,107,82,green,111,true)
      text('信義幹線',165,80,63,cream,284,true)
      text('XINYI MAIN LINE',169,122,29,cream,278,true)
      text(stop.zh,23,217,53,green,435,true)
      text(stop.en,23,258,30)
      rect(20,284,440,5,green)
      rect(58,348,9,487,green)
      stops.forEach((st,i)=>{
        const y=348+i*97,active=st===stop
        if(active) rect(17,y-45,446,87,'#f5dbb3')
        ctx.beginPath()
        ctx.arc(62,y,active?27:17,0,Math.PI*2)
        ctx.fillStyle=active?'#ca4026':green
        ctx.fill()
        text(st.zh,107,y-1,38,active?'#922413':black,340,true)
        text(st.en,107,y+30,23,black,340)
      })
      rect(22,902,436,4,green)
      text('上下車請刷卡',26,963,41,green,430,true)
      text('Tap on and off',26,1001,27)
      rect(0,1034,480,118,green)
      text('全票',28,1109,44,cream,131,true)
      text('NT$ 15',213,1111,61,cream,232,true)
    })
    for(const s of [-1,1]) {
      placard(g,x,1.538,z+s*.073,.392,.944,print,s<0?Math.PI:0)
      for (const d of [-1,1]) {
        box(g,x+s*.211,1.54,z+d*.072,.014,1.019,.018,satin)
        box(g,x,1.54+s*.497,z+d*.072,.418,.015,.022,satin)
        for(const y of [1.06,2.02]) box(g,x+s*.181,y,z+d*.082,.013,.014,.012,dark)
      }
      for(const y of [1.18,1.92]) rod(g,x+s*.22,y,z,.024,.108,satin)
    }
    for(const y of [.373,.42,.938,2.115,2.19]) rod(g,x,y,z,.126,.021,frame)
    for(const y of [.56,.8]) rod(g,x,y,z,.098,.129,0xe2b74a)
    rod(g,x,.201,z,.331,.072,frame)
    box(g,x,2.077,z,.465,.032,.195,frame)
    for(const s of [-1,1]) {
      box(g,x+s*.46,2.85,z,.019,1.28,.151,satin)
      box(g,x,2.85+s*.63,z,.932,.013,.152,satin)
    }
  }
  function shelter(g,stop) {
    const k=-stop.s
    for(const z of [k-1.12,k+2.1,k+5.3,k+8.5]) {
      rod(g,13.13,1.63,z,.138,2.95,dark)
      box(g,12.5,2.94,z,2.16,.12,.13,dark)
      rod(g,11.85,2.99,z,.052,1.94,gray,half)
    }
    box(g,12.52,3.08,k+3.69,2.55,.18,10.37,0x293c42)
    box(g,11.22,3.04,k+3.69,.06,.22,10.38,0x008276)
    for(let i=0;i<14;i++) box(g,12.52,3.191,k-1.34+i*.774,2.65,.062,.047,0x515a5c)
    for(let i=0;i<3;i++) box(g,11.32+i*1.21,3.21,k+3.69,.078,.054,10.4,0x4b5253)
    box(g,11.64,2.96,k+3.69,.08,.035,9.95,0xfbefc5,true)
    for(let j=0;j<3;j++){
      const z=k+.49+j*3.2
      plane(g,13.12,1.65,z,3.05,2.36,glass,0,-half)
      box(g,13.07,1.41,z,.05,.09,3.15,0x148d85)
      for(let i=0;i<4;i++) box(g,12.75-i*.113,.615,z,.105,.088,2.72,0x776456)
      for(const y of [.502,1.32,2.796]) box(g,13.11,y,z,.073,.032,3.146,0x4c6264)
      for(let i=0;i<3;i++) box(g,12.948,.793+i*.092,z,.061,.079,2.757,0x755747)
      for(const i of [-1,1]) {
        rod(g,12.57,.36,z+i,.09,.46)
        rod(g,12.57,.179,z+i,.194,.046,dark)
        box(g,12.62,.536,z+i,.537,.071,.074,dark)
        box(g,12.938,.756,z+i,.042,.484,.064,dark)
        for(const y of [.548,2.76]) box(g,13.11,y,z+i*1.403,.095,.108,.086,0x878b82)
      }
      for(const i of [-1.33,-.453,.453,1.33]) {
        for(const x of [12.432,12.798]) rod(g,x,.726,z+i,.034,.263,gray)
        rod(g,12.615,.851,z+i,.047,.391,gray,half)
      }
      if(j===0) {
        const advice=texture(640,312,(ctx,w,h)=>{
          ctx.fillStyle='#113e3b';ctx.fillRect(0,0,w,h)
          ctx.fillStyle='#f6d578';ctx.fillRect(0,0,19,h)
          ctx.fillStyle='#a9dfc6';ctx.font='bold 36px sans-serif';ctx.fillText('X I N Y I    8 8',52,67)
          ctx.fillStyle='#f8f4e7';ctx.font='bold 82px system-ui';ctx.fillText('上車請招手',47,168,538)
          ctx.font='40px system-ui';ctx.fillText('Wave to board',53,239)
          ctx.fillStyle='#f6d578';ctx.fillRect(53,266,353,6)
        })
        box(g,13.012,1.973,z, .09,.824,1.615,dark)
        placard(g,12.957,1.972,z,1.536,.755,advice,-half)
      }
    }
    placard(g,13.0,1.6,k+6.85,2.64,2.05,texture(512,400,(c,w,h)=>{
      c.fillStyle='#edf2e8';c.fillRect(0,0,w,h)
      c.fillStyle='#125349';c.fillRect(0,0,w,66)
      c.font='bold 35px system-ui';c.fillStyle='white';c.fillText('88   信義幹線   XINYI',24,46)
      stops.forEach((st,i)=>{
        c.fillStyle=stop===st?'#e48323':'#197c73'
        c.fillRect(28,82+i*51,14,46)
        c.font='bold 22px system-ui';c.fillText(st.zh,65,112+i*51)
        c.font='16px sans-serif';c.fillText(st.en,304,112+i*51,190)
      })
    }),-half)
    const map=panel(768,128)
    box(g,12.16,2.45,k-.99,2.64,.54,.17,dark)
    placard(g,12.16,2.45,k-.89,2.5,.43,map)
    placard(g,12.16,2.45,k-1.085,2.5,.43,map,Math.PI)
    for(const s of [-1,1]) {
      box(g,12.16,2.45+s*.26,k-.99,2.65,.026,.21,0x495156)
      rod(g,12.16+s*.85,2.827,k-.99,.047,.255,gray)
      box(g,12.16+s*1.303,2.45,k-.99,.04,.539,.205,0x485057)
    }
    stopsLED.push({map,stop,last:-1})
    rod(g,11.43,1.76,k-2,.092,3.34,dark)
    box(g,11.43,2.85,k-2,.93,1.26,.12,0x107569)
    box(g,11.43,.26,k-2,.28,.19,.28,0x535654)
    routeBoard(g,stop,k)
    for (const z of [k-.12,k+2.89,k+5.94,k+7.59]) {
      box(g,11.13,.163,z,.37, .019, .86,0xcea143)
      for(let i=0;i<5;i++) box(g,11.13,.179,z+.152*(i-2),.33,.011,.058,0xe6bd53)
    }
    const plaque=placard(g,11.43,2.85,k-1.93,.88,1.2,texture(352,480,(c,w,h)=>{
      c.fillStyle='#006960';c.fillRect(0,0,w,h)
      c.textAlign='center';c.fillStyle='white';c.font='bold 47px system-ui';c.fillText('臺 北 市 公 車',176,67,330)
      c.fillRect(4,92,344,230);c.fillStyle='#162724';c.font='bold 172px sans-serif';c.fillText('88',176,231)
      c.font='bold 50px system-ui';c.fillText('信義幹線',176,297)
      c.fillStyle='white';c.font='bold 56px system-ui';c.fillText(stop.zh,176,396,328)
      c.font='bold 27px sans-serif';c.fillText(stop.en,176,452,328)
    }))
    // Match the two faces using the same map and keep the lettering legible.
    placard(g,11.43,2.85,k-2.07,.88,1.2,plaque.material.map,Math.PI)
    for(let j=0;j<11;j++) line(g,7.16,k-4+j*1.92,.14,1.01)
    for(const d of [-4.4,15.6]) line(g,8.74,k+d,3.32,.14)
    plane(g,8.82,.028,k+6,1.3,6,markings.stop,-half)
  }

  function cluster(x,z,yaw,radius,lowRadius=radius) {
    const g=new T.Group()
    g.position.set(x,0,z);g.rotation.y=yaw
    scene.add(g)
    clusters.push({g,radius,lowRadius,signs:[]})
    return g
  }
  function segment(g,from,to,ri,main) {
    const len=to-from
    if(len<5) return
    const mid=-(to+from)*.5
    for(const side of [-1,1]) {
      box(g,side*14.13,.07,mid,7.26,.14,len,gray)
      plane(g,side*14.13,.15,mid,7.25,len,paving,-half)
      line(g,side*10.37,mid,.175,len,side===1?0xb82e22:0xe3ad37)
      line(g,side*.116,mid,.115,len,0xe9b34e)
      for(let a=from+1;a<to-2;a+=6) {
        for (const col of [3.5,7]) line(g,side*col,-a,.114,2.1)
      }
      for(let a=from+20;a<to-5;a+=51) {
        const skip=main && stops.some(t=>t.road===ri && Math.abs(t.s-a)<21)
        if(!skip) plane(g,side*8.8,.027,-a,1.27,5.1,markings.bus,-half,side<0?Math.PI:0)
        plane(g,side*4.15,.023,-a+2.25,1,1,iron,-half,0,disk)
        for(let j=0;j<2;j++) {
          plane(g,side*10.12,.019,-a+1.28+j*.52,.46,.51,iron,-half,0,grating)
        }
        plane(g,side*11.62,.161,-a+.32,.61,.83,iron,-half,0,lid)
      }
      for(let a=from+12;a<to-10;a+=38) {
        if(!main || !stops.some(t=>t.road===ri && Math.abs(t.s-a)<15)) lamp(g,side*10.94,-a,side)
      }
    }
  }
  function junction(g,c,ri,j) {
    for(const side of [-1,1]){
      const l=-c+side*12.5
      for(let i=-10;i<=10;i++) line(g,i*.965,l,.56,3.32)
      line(g,5.23*side,-c+side*16,10.26,.37)
      line(g,7*side,-c+side*20.37,6.78,.215)
      for(const x of [3.63,10.33]) line(g,x*side,-c+side*18.23,.14,4.38)
      for(const col of [1.75,5.25,8.75]) plane(g,col*side,.023,-c+side*27,1.1,4.1,markings.arrow,-half,side===1?0:Math.PI)
      plane(g,5.25*side,.023,-c+side*53,1.38,3.45,markings.speed,-half,side===1?0:Math.PI)
      signal(g,ri,c,roads[ri].signs[j],side===-1)
      // Waiting box for the two-stage scooter left turn.
      for(const t of [-1,1]){
        line(g,8.7*side,-c+side*8.7+t*1.41,2.95,.135)
        line(g,8.7*side+t*1.41,-c+side*8.7,.135,2.93)
      }
    }
  }
  roads.forEach((r,i)=>{
    const g=cluster(r.x,r.z,r.yaw,940)
    let prev=r.min
    r.cross.forEach((c,j)=>{
      segment(g,prev,c-halfRoad,i,true)
      prev=c+halfRoad
      junction(g,c,i,j)
      if (c===0 || i<2 && c===r.end) return
      flush(g)
      const p=point(i,c)
      const branch=cluster(p.x,p.z,r.yaw-half,305,sideStreetEnd+110)
      const branchLength=sideStreetEnd
      segment(branch,-branchLength,-halfRoad,i,false)
      segment(branch,halfRoad,branchLength,i,false)
      for(const d of [-1,1]) {
        for(let k=-10;k<=10;k++) line(branch,k*.965,d*12.5,.56,3.32)
        line(branch,d*5.23,d*16,10.26,.37)
      }
      flush(branch)
    })
    segment(g,prev,r.max,i,true)
    stops.filter(t=>t.road===i).forEach(t=>shelter(g,t))
    flush(g)
  })
  // Extend the markings to the actual junction, including approach lanes
  // on both arms of every cross street.
  for(const end of perimeter) {
    const {x,z,yaw,road,junction}=end
    const g=cluster(x,z,yaw,392,junction+110)
    segment(g,0,junction-halfRoad,road,false)
    line(g,5.22,-junction+16,10.27,.37)
    for(let j=-10;j<=10;j++)line(g,.965*j,-junction+12.51,.56,3.28)
    flush(g)
  }
  // The same exposed spans are used for collision and construction. At a
  // three-way junction only the near sidewalk breaks for the turning bus.
  for(const track of links) {
    const mid=track.length*.5,centre=track.at(mid),lane=track.kind==='lane'
    const g=cluster(centre.x,centre.z,track.yaw,mid+355,mid+110)
    const h=track.half,walk=track.front-h+1.12
    for(const side of [-1,1])for(const [a,b] of runs(track,side)) {
      const x=side*(h+walk*.5),z=mid-(a+b)*.5,len=b-a
      box(g,x,.07,z,walk,.14,len,gray)
      plane(g,x,.15,z,walk,len,paving,-half)
      line(g,side*(h-.14),z,.175,len,side>0?0xb82e22:0xddab37)
      for(let k=a+15;k<b-7;k+=lane?51:39) {
        lamp(g,side*(h+.57),mid-k,side)
        plane(g,side*(h-.35),.019,mid-k+1,.4,.8,iron,-half,0,grating)
      }
    }
    for(const [a,b] of runs(track,0)) {
      const z=mid-(a+b)/2
      if(lane) {
        for(let k=a+8;k<b-7;k+=6)line(g,0,mid-k,.135,2.15,0xe9b34e)
      } else {
        if(b-a>10)for(const side of [-1,1])line(g,side*.116,z,.115,b-a-9.8,0xe9b34e)
        for(let k=a+8;k<b-7;k+=6)for(const col of [-7,-3.5,3.5,7])line(g,col,mid-k,.115,2.1)
      }
      for(let k=a+20;k<b-8;k+=54)plane(g,h*.39,.023,mid-k,1,1,iron,-half,0,disk)
      for(const side of [-1,1]) {
        const stop=mid-(side>0?b:a)+side*2.28
        const cols=lane?5:10
        for(let j=-cols;j<=cols;j++)line(g,j*.965,stop,.56,lane?2.4:3.22)
        line(g,h*.496*side,stop+side*3.1,h-.19,.31)
      }
    }
    flush(g)
  }
  // Batch repeated road decals and signal glass by surface within each avenue.
  for(const {g} of clusters) {
    const batches = new Map()
    for (const child of [...g.children]) {
      if(![quad,disk,lid,grating].includes(child.geometry)) continue
      const key=child.material.uuid+child.geometry.uuid
      if (!batches.has(key)) batches.set(key,[])
      batches.get(key).push(child)
    }
    for (const list of batches.values()) {
      if(list.length<2 && list[0].material!==paving) continue
      const mesh=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
      mesh.receiveShadow=true
      list.forEach((item,i)=>{
        item.updateMatrix()
        mesh.setMatrixAt(i,item.matrix)
        g.remove(item)
      })
      g.add(mesh)
    }
  }
  // The three main groups span entire avenues. Bound their individual
  // bulbs, decals and stop signs separately from the connected road mesh.
  for(const {g,signs} of clusters) {
    g.updateMatrixWorld()
    for(const mesh of g.children) {
      if(mesh.isInstancedMesh) continue
      const {x,z}=mesh.getWorldPosition(new T.Vector3())
      signs.push({mesh,x,z})
    }
  }
  return { ground, update(b,low=false) {
    for(const {g,radius,lowRadius,signs} of clusters) {
      g.visible=Math.hypot(b.x-g.position.x,b.z-g.position.z)<(low?lowRadius:radius)
      if(g.visible) for(const {mesh,x,z} of signs) {
        mesh.visible=!low || (b.x-x)**2+(b.z-z)**2<150**2
      }
    }
    for(const light of lights) {
      const {g,ri,s,bulbs,map}=light
      if (!g.visible) continue
      const near=Math.hypot(b.x-light.position.x,b.z-light.position.z)<(low?130:190)
      light.display.visible=near
      if(!near) continue
      const {color,remaining}=lightAt(ri,s,b.time)
      const key=color+remaining
      if(light.previous===key) continue
      light.previous=key
      const slot=['red','yellow','green'].indexOf(color)
      bulbs.forEach((bulb,i)=>bulb.material=signalMats[i===slot?i+1:0])
      if(!map) continue
      const c=map.image.getContext('2d')
      c.fillStyle='#0c1311';c.fillRect(0,0,128,96)
      c.fillStyle=['#ff4221','#ffbf11','#53ff94'][slot]
      c.font='bold 92px monospace';c.textAlign='center';c.fillText(remaining,64,80)
      map.needsUpdate=true
      const w=light.walk.image.getContext('2d')
      w.fillStyle='#0d1515';w.fillRect(0,0,80,136)
      const go=color==='green'
      const wave=go ? (remaining%2 ? 1:-1):0
      w.fillStyle='#ffae41';w.font='bold 44px monospace';w.textAlign='center'
      w.fillText(remaining,40,41)
      w.fillStyle=w.strokeStyle=go?'#28ffaf':'#ff3d24'
      w.beginPath();w.arc(40,57,8,0,Math.PI*2);w.fill()
      w.lineWidth=7;w.lineCap='round'
      w.beginPath()
      w.moveTo(40,70);w.lineTo(40-wave*3,95)
      for(const sign of [-1,1]) {
        w.moveTo(40,73);w.lineTo(40+sign*(12+wave*6),84)
        w.lineTo(40+sign*17,93-wave*sign*10)
        w.moveTo(40-wave*3,94)
        w.lineTo(40+sign*9+wave*6,111)
        w.lineTo(40+sign*(8+Math.abs(wave)*12),126)
      }
      w.stroke();light.walk.needsUpdate=true
    }
    for(const led of stopsLED) {
      const eta=Math.ceil((led.stop.due-b.time)/60)
      const current=stops[b.stop]===led.stop
      const key=eta+'-'+current
      if(key===led.last) continue
      led.last=key
      const c=led.map.image.getContext('2d')
      c.fillStyle='#101512';c.fillRect(0,0,768,128)
      c.font='bold 72px monospace';c.fillStyle='#ffab33'
      c.fillText('88  台北101',20,89)
      c.fillStyle='#75ff98'
      c.fillText(current && eta<=1 ? '即將進站' : Math.max(1,eta>0?eta:12+eta)+' 分鐘',450,89,300)
      led.map.needsUpdate=true
    }
  } }
}
