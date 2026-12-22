import * as T from 'three'

// A shadow may cross several loading cells at sunset. The light sees a longer
// stretch of the street than the player. Keep the light's own grid fixed as
// the runner moves so sub-texel motion doesn't make thin girders shimmer.
export function shadowRig(renderer,sun){
 const ray=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 const worldUp=new T.Vector3(0,1,0)
 const map=sun.shadow,c=map.camera
 renderer.shadowMap.enabled=true
 sun.castShadow=true
 let previous=''
 return (s,quality,inside)=>{
   const size=[1024,1536,2048][quality],halfW=35,halfH=inside?48:34
   const key=size+'/'+halfH
   if(key!==previous){
     previous=key
     if(map.mapSize.x!==size){
       map.map?.dispose();map.map=null
       map.mapSize.set(size,size)
     }
     Object.assign(c,{left:-halfW,right:halfW,bottom:-halfH,top:halfH,near:1,far:234})
     c.updateProjectionMatrix()
     map.bias=-.000115
     map.normalBias=.025*2048/size
   }
   const o=sun.target.position
   ray.subVectors(sun.position,o).normalize()
   right.crossVectors(worldUp,ray).normalize()
   up.crossVectors(ray,right)
   o.set(0,2,-s-18)
   const snap=(v,pitch)=>{
     const d=o.dot(v)
     o.addScaledVector(v,Math.round(d/pitch)*pitch-d)
   }
   snap(right,2*halfW/size);snap(up,2*halfH/size)
   sun.position.copy(o).addScaledVector(ray,inside?109:149)
 }
}

// The forward edge of the shadow camera also moves across distant trim.
// Fade in light space before it reaches the edge, never by mesh centre.
// Keep the same visibility for the glint reflected in wet decking.
const filtered=T.ShaderChunk.shadowmap_pars_fragment.replace(
 'return mix( 1.0, shadow, shadowIntensity );',
 `vec2 margin = min(shadowCoord.xy,1.0-shadowCoord.xy);
  // Perspective projection belongs to the moving searchlight.
  if(abs(shadowCoord.w-1.)>.001) return mix(1.,shadow,shadowIntensity);
  float coverage=smoothstep(.008,.16,min(margin.x,margin.y));
  coverage*=smoothstep(.005,.16,shadowCoord.z)*(1.-smoothstep(.82,.99,shadowCoord.z));
  coverage*=1.-smoothstep(47.,82.,length(vViewPosition));
  keyVisibility=mix(1.,shadow,shadowIntensity*coverage);
  return keyVisibility;`)
export function softenBoundary(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',
  'float keyVisibility=1.0;\n'+filtered)
}
