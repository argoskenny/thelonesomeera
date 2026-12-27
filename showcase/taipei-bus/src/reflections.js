import * as T from 'three'
import {streetAt} from './road-grid.js'
import {LOW} from './quality.js'

// One shared streetscape probe for the fleet. Refresh a face per frame as the
// bus moves. The old cube remains in use until its replacement is complete.
export const streetscape = {value:null}
export const streetEye = {value:new T.Vector3()}
const low={value:new T.Vector3()}, high={value:new T.Vector3()}
const enabled={value:0}
export const reflectionUniforms={localStreet:streetscape,probeOrigin:streetEye,streetMin:low,streetMax:high,streetEnabled:enabled}

// A streetscape is not at infinity. Intersect the reflected ray with the
// arcade fronts, ground or skyline and sample the cube towards that hit.
// Distant cars blend back to the uncorrected probe outside this city block.
export const reflectionGLSL=`
  uniform samplerCube localStreet;
  uniform vec3 probeOrigin,streetMin,streetMax;
  uniform float streetEnabled;
  vec3 localRadiance(vec3 point,vec3 ray,float roughness) {
    if(streetEnabled<.5) {
      // Diffuse skyline and sky band for paint and glass without a cube pass.
      return mix(vec3(.048,.064,.087),vec3(.51,.62,.79),smoothstep(.08,.55,ray.y));
    }
    vec3 p=clamp(point,streetMin+.1,streetMax-.1);
    vec3 face=mix(streetMin,streetMax,step(vec3(0.),ray));
    vec3 t=abs(face-p)/max(abs(ray),vec3(.0001));
    vec3 pos=p+ray*min(min(t.x,t.y),t.z);
    float nearProbe=1.-smoothstep(22.,48.,length(point-probeOrigin));
    vec3 projected=mix(ray,normalize(pos-probeOrigin),nearProbe);
    return textureLod(localStreet,projected,clamp(roughness*6.35-.34,0.,7.)).rgb;
  }
  float schlick(float f0,float NoV) {
    float grazing=1.-clamp(NoV,0.,1.);
    return f0+(1.-f0)*grazing*grazing*grazing*grazing*grazing;
  }
`
export function createProbe(renderer,scene,bus,traffic,wet) {
  const targets=[0,1].map(()=>new T.WebGLCubeRenderTarget(192,{
    generateMipmaps:true, minFilter:T.LinearMipMapLinearFilter,
    type: renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  }))
  let side=0,out=0
  const eye=new T.CubeCamera(.35,250,targets[0])
  eye.coordinateSystem=renderer.coordinateSystem
  eye.updateCoordinateSystem()
  const center=new T.Vector3()
  return (state,force,quality)=>{
    if(quality===LOW) {
      enabled.value=0
      return
    }
    center.set(state.x-6*Math.sin(state.yaw),1.86,state.z-6*Math.cos(state.yaw))
    const jump=center.distanceToSquared(streetEye.value)
    if(!force && !side && jump<(quality===2?5:quality===1?18:100)) return
    if (!side || force) {
      eye.position.copy(center)
      eye.updateMatrixWorld()
      side=0
    }
    const shadow=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    enabled.value=0
    wet.wetActive.value=0
    traffic.visible=bus.visible=false
    const target=targets[out]
    const end=force || !streetscape.value ? 6 : side+1
    while(side<end) {
      target.texture.generateMipmaps=side===5
      renderer.setRenderTarget(target,side)
      renderer.render(scene,eye.children[side++])
    }
    if (side===6) {
      streetscape.value=target.texture
      streetEye.value.copy(eye.position)
      const {x,z}=eye.position
      const street=streetAt(state)
      const width=street?.front??17
      if(street?.horizontal) {
        low.value.set(x-52,0,street.z-width)
        high.value.set(x+52,42,street.z+width)
      } else {
        const axis=street?.x??x
        low.value.set(axis-width,0,z-52)
        high.value.set(axis+width,42,z+52)
      }
      out=1-out
      side=0
    }
    renderer.setRenderTarget(null)
    traffic.visible=bus.visible=true
    enabled.value=1
    wet.wetActive.value=1
    renderer.shadowMap.needsUpdate=shadow
  }
}
