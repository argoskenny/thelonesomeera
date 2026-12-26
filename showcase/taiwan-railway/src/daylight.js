import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { loadHDR } from '../../_shared/hdr.mjs'
import { point } from './route.js'

export const morning=new T.Vector3(.61,.49,-1).normalize()
export const evening=new T.Vector3(.57,.16,-1).normalize()

export async function imageLighting(scene,renderer) {
  const pmrem=new T.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const sky=await loadHDR(new HDRLoader(),'./summer.hdr')
  // The solar disc is represented separately by the shadowed directional
  // light. Clip just that hot core before the GGX convolution to avoid an
  // unshadowed second sun. Preserve radiance up to 16x diffuse white.
  const samples=sky.image.data
  const limit=sky.type===T.HalfFloatType?T.DataUtils.toHalfFloat(16):16
  for(let i=0;i<samples.length;i++)if(samples[i]>limit)samples[i]=limit
  sky.mapping=T.EquirectangularReflectionMapping
  const probe=pmrem.fromEquirectangular(sky)
  scene.environment=probe.texture
  sky.dispose()
  pmrem.dispose()
  return probe
}

// Both cascades use one BRDF evaluation. The far map extends shadows up
// the mountain while the tight, texel-snapped map covers the train itself.
const shadow=T.ShaderChunk.lights_fragment_begin
const start=shadow.indexOf('#if ( NUM_DIR_LIGHTS')
const end=shadow.indexOf('#if ( NUM_RECT_AREA_LIGHTS',start)
export const cascadeLights=shadow.slice(0,start)+`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[0], directLight );
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow && directLight.visible){
      DirectionalLightShadow nearSun=directionalLightShadows[0];
      vec4 at=vDirectionalShadowCoord[0];
      float edge=max(abs(at.x-.5),abs(at.y-.5));
      float weight=1.-smoothstep(.37,.495,edge);
      float visibility=1.;
      #if NUM_DIR_LIGHT_SHADOWS > 1
        if(weight<1.) {
          DirectionalLightShadow farSun=directionalLightShadows[1];
          vec4 farAt=vDirectionalShadowCoord[1];
          float fade=smoothstep(.37,.5,max(abs(farAt.x-.5),abs(farAt.y-.5)));
          visibility=mix(getShadow(directionalShadowMap[1],farSun.shadowMapSize,
            farSun.shadowIntensity,farSun.shadowBias,farSun.shadowRadius,farAt),1.,fade);
        }
      #endif
      if(weight>0.) {
        visibility=mix(visibility,getShadow(directionalShadowMap[0],nearSun.shadowMapSize,
          nearSun.shadowIntensity,nearSun.shadowBias,nearSun.shadowRadius,at),weight);
      }
      directLight.color*=visibility;
    }
  #endif
  RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#endif
`+shadow.slice(end)

function follow(lamp,center,direction,extent,size,reach) {
  const shadow=lamp.shadow
  if(shadow.mapSize.x!==size || shadow.camera.right!==extent) {
    if(shadow.map) {
      shadow.map.dispose()
      shadow.map=null
    }
    shadow.mapSize.set(size,size)
    Object.assign(shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:reach*2})
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias=.31*extent*2/size
    shadow.bias=-.48*extent/(size*reach)
  }
  const pitch=2*extent/size
  const right=new T.Vector3(direction.z,0,-direction.x).normalize()
  const up=new T.Vector3().crossVectors(direction,right)
  for(const axis of [right,up]) {
    const shift=center.dot(axis)
    center.addScaledVector(axis,Math.round(shift/pitch)*pitch-shift)
  }
  lamp.target.position.copy(center)
  lamp.position.copy(center).addScaledVector(direction,reach)
  shadow.needsUpdate=true
}

export function daylight(scene,renderer) {
  const sun=new T.DirectionalLight(0xffedd3,3.6)
  const far=new T.DirectionalLight(0xffffff,0)
  const sky=new T.HemisphereLight(0xcce5ff,0xc4a07b,.6)
  const lamps=[new T.PointLight(0xffb05e,0,12,2),new T.PointLight(0xffbf77,0,12,2)]
  scene.add(sun,sun.target,far,far.target,sky,...lamps)
  sun.castShadow=far.castShadow=true
  sun.shadow.autoUpdate=far.shadow.autoUpdate=false
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  let previous='',lastS=-1e3,frame=0
  return (s,weather,quality,inside,mode,portal)=>{
    const dusk=weather===3
    const direction=dusk?evening:morning
    const gain=1-.965*inside
    // Azimuth of the brightest sky sample in summer.hdr (1218 of 2048).
    scene.environmentRotation.y=.596-Math.atan2(direction.z,direction.x)
    scene.environmentIntensity=[.84,.71,.47,.48][weather]*gain
    sky.intensity=[.49,.81,.71,.51][weather]*gain+.08*inside
    sun.intensity=[4.75,1.33,.47,3.75][weather]*gain
    sun.color.set([0xffe1b4,0xf1f6ff,0xe1f1ff,0xff9a53][weather])
    const preset=quality+':'+weather+':'+mode
    const restart=preset!==previous || Math.abs(s-lastS)>12
    previous=preset
    lastS=s
    far.castShadow=quality!==0
    // The dim tunnel interior is lit by its own fixtures. Keep the last
    // daylight maps until the approaching portal is close enough.
    const live=inside<.99 || (portal && (s-portal[0]<38 || portal[1]-s<50))
    const nearDue=restart || (live && frame%[3,2,1][quality]===0)
    const farDue=far.castShadow && (restart || live && frame%[12,8,5][quality]===0)
    if(nearDue)follow(sun,point(s+(mode===1?-9:10),0,2),direction,quality===0?50:40,[1024,1536,2048][quality],127)
    if(farDue)follow(far,point(s+(mode===1?-74:92),0,20),direction,215,quality===2?2048:1024,360)
    renderer.shadowMap.needsUpdate=nearDue || farDue
    frame++
    for(let i=0;i<2;i++) {
      const lamp=lamps[i]
      lamp.intensity=0
      if(!portal || inside<=0)continue
      const anchor=portal[0]+14
      const pos=anchor+24*Math.floor((s+24-anchor)/24)+i*24
      if(pos>portal[1] || pos<portal[0])continue
      const left=Math.abs(Math.round((pos-anchor)/24))%2
      lamp.position.copy(point(pos,left? -6.2:2.12,3.04))
      lamp.intensity=inside*19*Math.max(0,1-Math.abs(pos-s-24)/24)
    }
    return direction
  }
}
