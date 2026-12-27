import * as T from 'three'
import {fadeTraffic} from './traffic-visibility.js'
import { point, roads } from './route.js'

// Periodic height and gloss fields, in linear data textures. A single set
// per finish serves all LODs. Tangent normals are derivatives of the same
// heights that drive the roughness, so the two never slide apart.
function microSurface(kind) {
  const n=256, h=new Float32Array(n*n)
  let seed=314159
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5
  for(let size=1;size<=64;size*=2) {
    const k=n/size, lattice=Float32Array.from({length:k*k},random)
    const sample=(x,y)=>lattice[(x&(k-1))+(y&(k-1))*k]
    for(let i=0;i<h.length;i++) {
      const x=(i&255)/size,y=(i>>8)/size,u=x|0,v=y|0
      const a=x-u,b=y-v
      const blend=(1-b)*((1-a)*sample(u,v)+a*sample(u+1,v))+b*((1-a)*sample(u,v+1)+a*sample(u+1,v+1))
      h[i]+=blend*(size===1?.44:.27)
    }
  }
  const at=(x,y)=>h[(x&255)+(y&255)*n]
  const normals=new Uint8ClampedArray(n*n*4),roughness=new Uint8ClampedArray(n*n*4)
  if(kind==='cloth') {
    for(let i=0;i<h.length;i++) {
      const x=i&255,y=i>>8
      h[i]+=.15*Math.sin(x*Math.PI*.5)*Math.cos(y*Math.PI*.5)+.08*Math.sin((x+y)*Math.PI*.25)
    }
  }
  for(let i=0;i<h.length;i++) {
    const x=i&255,y=i>>8
    const dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1)
    const norm=127.5/Math.hypot(dx,dy,1)
    normals.set([128+dx*norm,128+dy*norm,128+norm,255],i*4)
    roughness.set([0,127.5-203*h[i]+28*random(),0,255],i*4)
  }
  function make(data) {
    const map=new T.DataTexture(new Uint8Array(data.buffer),n,n)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=map.needsUpdate=true
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.anisotropy=2
    return map
  }
  return {normal:make(normals),rough:make(roughness)}
}

// Local incoming irradiance at street level. Splat the actual headlamps,
// brakes and arcade lights in metres into a small scrolling
// grid. This bounds shader cost independently of the number of vehicles.
function lightField() {
  const size=192, scale=2
  const bytes=new Uint8ClampedArray(size*size*4)
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),size,size)
  map.magFilter=map.minFilter=T.LinearFilter
  const origin=new T.Vector2(), fixtures=[]
  for(const [i,road] of roads.entries()) {
    for(let s=road.min+3;s<road.max;s+=5.7) {
      if(road.cross.some(c=>Math.abs(c-s)<14)) continue
      for(const side of [-1,1]){
        const {x,z}=point(i,s,side*16)
        const lamp=.5+.5*Math.sin(s*3.54+side*317.)
        fixtures.push({x,z,lamp})
      }
    }
  }
  function light(x,z,radius,r,g,b) {
    const u=(x-origin.x)*scale-.5,v=(z-origin.y)*scale-.5,w=radius*scale
    for(let y=Math.max(0,Math.floor(v-w));y<=Math.min(size-1,v+w);y++) {
      for(let x=Math.max(0,Math.floor(u-w));x<=Math.min(size-1,u+w);x++) {
        const sq=((x-u)**2+(y-v)**2)/(w*w)
        if(sq>=1) continue
        const f=(1-sq)**2/(1+sq*3.2),i=(y*size+x)*4
        bytes[i]+=f*r
        bytes[i+1]+=f*g
        bytes[i+2]+=f*b
      }
    }
  }
  function lamps(v,player=false) {
    const dx=Math.sin(v.yaw),dz=Math.cos(v.yaw)
    const len=player?6:v.length*.5
    const strength=v.small?.32:1
    const x=v.x-(len+1.36)*dx,z=v.z-(len+1.36)*dz
    light(x,z,3.9,164*strength,119*strength,74*strength)
    const brake=player ? v.brake>.04 : v.braking
    light(v.x+(len+.76)*dx,v.z+(len+.76)*dz,brake?3.18:2.1,brake?215:48,5,2)
  }
  function update(state,actors) {
    origin.set(Math.floor(state.x)-48,Math.floor(state.z)-48)
    bytes.fill(0)
    for(const {x,z,lamp} of fixtures) {
      if(Math.abs(x-state.x)>56 || Math.abs(z-state.z)>56) continue
      light(x,z,8.5,100+lamp*151,90+lamp*42,101-lamp*51)
    }
    lamps(state,true)
    for(const v of actors) {
      if(v.type!=='pedestrian' && v.type!=='bike') lamps(v)
    }
    map.needsUpdate=true
  }
  return {update,uniforms:{bounceMap:{value:map},bounceOrigin:{value:origin}}}
}

// The light strips are attached to the ceiling, 75 cm either side of
// the centre line. Evaluate their closest points in moving bus space.
const cabinLamps=`
  vec3 cabin=(worldToCabin*vec4(wp,1.)).xyz;
  if(abs(cabin.x)<1.21 && abs(cabin.z)<5.89 && cabin.y<2.725 && cabin.y>.34) {
    vec3 nc=mat3(worldToCabin)*(normal*mat3(viewMatrix));
    vec3 V=mat3(worldToCabin)*(normalize(vViewPosition)*mat3(viewMatrix));
    float top=1.-smoothstep(2.48,2.72,cabin.y);
    float floorFade=smoothstep(.29,.82,cabin.y);
    float stripZ=clamp(cabin.z,-4.83,4.83);
    vec3 radiance=vec3(0.);
    vec3 glints=vec3(0.);
    for(int i=-1;i<=1;i+=2) {
      vec3 delta=vec3(.75*float(i),2.71,stripZ)-cabin;
      float dist2=dot(delta,delta);
      vec3 L=delta*inversesqrt(max(dist2,.0001));
      float incidence=max(0.,dot(nc,L));
      float power=(.24+.76*incidence)*(.68+.32*L.y)/(.65+dist2);
      vec3 lamp=mix(vec3(.42,.52,.59),vec3(1.23,.93,.62),smoothstep(-.8,.5,cabin.x));
      radiance+=lamp*power;
      float spec=pow(max(.0,dot(normalize(V+L),nc)),mix(134.,12.,roughnessFactor));
      glints+=lamp*spec*power;
    }
    // Cool instrument light spills onto the steering hub and switchgear.
    vec3 panel=cabin-vec3(-.69,1.51,-5.41);
    radiance+=vec3(.07,.31,.35)*exp(-dot(panel,panel)*5.);
    vec3 litZone=top*floorFade*vec3(1.-.77*smoothstep(1.05,1.21,abs(cabin.x)));
    reflectedLight.indirectDiffuse+=radiance*diffuseColor.rgb*litZone*(1.-metalnessFactor)*.72;
    reflectedLight.indirectSpecular+=glints*litZone*(.061+.21*metalnessFactor);
  }
`

export function createSurfaces(motion,bus) {
  const worldToCabin={value:new T.Matrix4()}
  const seen=new WeakMap()
  let grain,weave,field,low
  function install(mesh,mat) {
    const installed=seen.get(mat)
    if(installed) {
      if(installed.low!==low) {
        // Three caches programs by key, but custom uniforms per material.
        // Release the old program set before changing the sampler layout.
        mat.dispose()
        installed.configure()
      }
      return
    }
    const key=mat.customProgramCacheKey()
    const original=mat.onBeforeCompile
    const actor=!!mesh.userData.actors
    const coverage=mesh.userData.trafficCoverage
    const fade=coverage?'rig':mesh.geometry.attributes.trafficCoverage?'batch':''
    const cloth=mesh.isSkinnedMesh
    const finish=mat.userData.finish
    const pbr=mat.isMeshStandardMaterial
    const detail=pbr&&!mat.roughnessMap
    const hasNormal=!!mat.normalMap
    const wall=!!mat.userData.masonry
    const interior=!!finish || cloth || mat.userData.panel
    // Hidden and pooled materials may miss a preset change. Reconfigure
    // them on first use, without stacking onBeforeCompile wrappers.
    const settings={configure(){
      settings.low=low
      if(detail) {
        const set=low?null:cloth?(weave??=microSurface('cloth')):(grain??=microSurface('grain'))
        mat.roughnessMap=set?.rough??null
        if(!hasNormal) {
          mat.normalMap=set?.normal??null
          mat.normalScale.setScalar(mat.userData.panel?.046:cloth?.51:finish===3?.14:finish===1?.11:actor?(mat.isMeshPhysicalMaterial?.045:.099):mat.transparent?.045:.36)
        }
      }
      mat.needsUpdate=true
    }}
    seen.set(mat,settings)
    settings.configure()
    const velocity=motion?.register(mesh,mat)
    mat.customProgramCacheKey=()=>key+'|street-v1|'+[low,actor,cloth,finish,detail,hasNormal,wall,fade,mat.userData.fareDetail].join('/')
    mat.onBeforeCompile=(shader,renderer)=>{
      original.call(mat,shader,renderer)
      if(low) {
        if(fade)fadeTraffic(shader,coverage)
        return
      }
      if(pbr) {
        if(detail) {
          // Use material space for moving surfaces and metric world-space
          // projections on scaled road furniture. Decal atlases stay intact.
          const coords=cloth?'uv*14.':finish?'uv*2.8':`(abs(normal.y)>.62?metric.xz:
            abs(normal.x)>.62?metric.zy:metric.xy)*${wall?'.49':actor?'1.45':'1.17'}`
          shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
            #include <uv_vertex>
            vec3 metric=position;
            ${!actor&&!cloth&&!finish?`
              #ifdef USE_INSTANCING
                metric=(instanceMatrix*vec4(position,1.)).xyz;
              #endif
            `:''}
            vRoughnessMapUv=${coords};
            ${!hasNormal?'vNormalMapUv=vRoughnessMapUv;':''}
          `)
          // Existing layered shaders (paint, glass, etc.) choose their
          // base roughness at different points. Perturb it after all of them.
          shader.fragmentShader=shader.fragmentShader
            .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;')
            .replace('#include <normal_fragment_maps>',`
              float polishMap=texture2D(roughnessMap,vRoughnessMapUv).g-.5;
              roughnessFactor=clamp(roughnessFactor+polishMap*(.09+.26*roughnessFactor),.065,.98);
              #include <normal_fragment_maps>
              ${cloth?`
                float skinTone=faceMask*smoothstep(.04,.24,sampleColor.r);
                roughnessFactor=mix(roughnessFactor,.46,skinTone);
                normal=normalize(mix(normal,nonPerturbedNormal,skinTone*.65));
              `:''}
              ${wall?'normal=normalize(mix(normal,nonPerturbedNormal,paint.y*.96));':''}
            `)
        }
        Object.assign(shader.uniforms,field.uniforms,{worldToCabin})
        shader.fragmentShader='uniform sampler2D bounceMap; uniform vec2 bounceOrigin; uniform mat4 worldToCabin;\n'+shader.fragmentShader
          .replace('#include <aomap_fragment>',`
            #include <aomap_fragment>
            vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
            vec2 tileUV=(wp.xz-bounceOrigin)/96.;
            float rimFade=1.-smoothstep(.395,.5,max(abs(tileUV.x-.5),abs(tileUV.y-.5)));
            if(wp.y<7. && rimFade>0.) {
              vec3 energy=texture2D(bounceMap,tileUV).rgb*rimFade;
              float heightFade=1.-smoothstep(1.1,6.7,wp.y);
              vec3 N=normal*mat3(viewMatrix);
              reflectedLight.indirectDiffuse+=energy*heightFade*diffuseColor.rgb*
                (.66+.31*N.y)*(1.-metalnessFactor);
              reflectedLight.indirectSpecular+=energy*heightFade*
                (.016+.047*pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.))*(1.-roughnessFactor);
            }
            ${interior?cabinLamps:''}
          `)
      }
      if(fade)fadeTraffic(shader,coverage)
      velocity?.(shader)
    }
  }
  return (scene,state,traffic,compact)=>{
    low=compact
    if(!low) {
      worldToCabin.value.copy(bus.matrixWorld).invert()
      field??=lightField()
      field.update(state,traffic.obstacles)
    }
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh && !mesh.isLineSegments) return
      if(!low) motion?.stage(mesh)
      if(Array.isArray(mesh.material)) {
        for(const mat of mesh.material) install(mesh,mat)
      } else install(mesh,mesh.material)
    })
  }
}
