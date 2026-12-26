import * as T from 'three'
import { glassShader } from './reflections.js'
import { cascadeLights } from './daylight.js'

// A rigid transform per carriage, door, cab assembly, vehicle and passenger.
// The shader writes a one-byte index alongside the surface normal and gloss.
// This avoids a second geometry pass, even on instanced/cutout meshes.
// Layer 255 uses stationary reprojection with a track-specific history filter.
const slots=256
const trackLayer=slots-1, forestLayer=slots-2
const scratch=new T.Matrix4()

export function clipTransform(out,lastVP,lastModel,model,inverseVP) {
  return out.multiplyMatrices(lastVP,lastModel)
    .multiply(scratch.copy(model).invert()).multiply(inverseVP)
}

export function cameraCut(last,current) {
  return !last || last.mode!==current.mode || last.weather!==current.weather ||
    last.quality!==current.quality || Math.abs(last.fov-current.fov)>2 ||
    last.position.distanceToSquared(current.position)>36 ||
    Math.abs(last.rotation.dot(current.rotation))<.97 || last.time>current.time ||
    current.time-last.time>.24
}

export const jitter=[
  [0,-1/6],[-.25,1/6],[.25,-7/18],[-.375,-1/18],
  [.125,5/18],[-.125,-5/18],[.375,1/18],[0,7/18]
]

// Intercept shader compilation per material. Leave sprite, glass overlay and
// particle blending in attachment zero, preserving the opaque surface beneath.
function surfaceOutput(mat,base,id,light) {
  const standard=mat.isMeshStandardMaterial
  const glass=!!mat.userData.glazing
  const key=base.key+'-surface-'+Number(glass)+'-'+Number(mat.transparent)+'-'+Number(!!mat.userData.screen)
  mat.customProgramCacheKey=()=>key
  mat.onBeforeCompile=function(shader,renderer) {
    base.compile.call(this,shader,renderer)
    if(glass || mat.userData.screen)glassShader(shader,light.reflection,!glass)
    shader.uniforms.rigidSlot={value:id/255}
    shader.uniforms.skyTint=light.tint
    shader.uniforms.rainFilm=light.wet
    const output=glass?'vec4(normal.xy*.5+.5,rigidSlot,1.)':
      mat.transparent?'vec4(0.)':standard?
        'vec4(normal.xy*.5+.5,rigidSlot,clamp(1.-roughnessFactor,.012,.98))':
        'vec4(.5,.5,rigidSlot,0.)'
    let frag=shader.fragmentShader
    if(standard) {
      // Attenuate skylight near the ground and rotate its colour with the
      // weather. Specular remains a proper PMREM integral over the GGX lobe.
      frag=frag.replace('#include <lights_fragment_begin>',cascadeLights)
        .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 skyNormal=inverseTransformDirection(normal,viewMatrix);
        reflectedLight.indirectDiffuse *= skyTint * (.72 + .28*max(skyNormal.y,0.));
        reflectedLight.indirectSpecular *= skyTint;
      `)
      if(mat.clearcoat && !mat.transparent) {
        frag=frag.replace('#include <opaque_fragment>',`
          // Roll off pinpoint clear-coat highlights without clipping the
          // coloured diffuse lobe or dimming train lamps.
          vec3 sheen=max(vec3(0.),outgoingLight-totalDiffuse-totalEmissiveRadiance);
          outgoingLight-=sheen*(1.-1./(1.+.85*sheen));
          #include <opaque_fragment>
        `)
      }
      if(mat.fog && !mat.transparent && !mat.alphaTest && !mat.map?.isCanvasTexture && !mat.userData.rainResponse) {
        frag=frag.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          float film=rainFilm*smoothstep(-.22,.87,inverseTransformDirection(normal,viewMatrix).y);
          diffuseColor.rgb *= 1.-.29*film;
          roughnessFactor=mix(roughnessFactor,max(.108,roughnessFactor*.23),film);
        `)
      }
    }
    const end=frag.lastIndexOf('}')
    shader.fragmentShader=`
      layout(location=1) out highp vec4 railSurface;
      uniform float rigidSlot, rainFilm;
      uniform vec3 skyTint;
    `+frag.slice(0,end)+'\n railSurface='+output+';\n'+frag.slice(end)
  }
}

export function motion(scene,light) {
  const bases=new WeakMap(), groups=[]
  const data=new Float32Array(16*slots)
  const transforms=new T.DataTexture(data,4,slots,T.RGBAFormat,T.FloatType)
  const lastVP=new T.Matrix4(), vp=new T.Matrix4(), invVP=new T.Matrix4()
  const stationary=new T.Matrix4(), clip=new T.Matrix4()
  function bind(node,group) {
    if(node.userData.motionGroup || node.userData.leaf) {
      if(groups.length>=forestLayer-1)throw new Error('Too many moving groups')
      group={node,previous:new T.Matrix4(),copies:new Map(),id:groups.length+1}
      groups.push(group)
    }
    const mat=node.material
    if(mat) {
      if(!bases.has(mat)) {
        const base={compile:mat.onBeforeCompile,key:mat.customProgramCacheKey()}
        bases.set(mat,base)
        surfaceOutput(mat,base,mat.userData.track?trackLayer:mat.userData.foliage?forestLayer:0,light)
      }
      if(group) {
        if(!group.copies.has(mat)) {
          const copy=mat.clone()
          if(mat.color)copy.color=mat.color
          surfaceOutput(copy,bases.get(mat),group.id,light)
          group.copies.set(mat,copy)
        }
        node.material=group.copies.get(mat)
      }
    }
    // A running-line sector streams sleeper and fastening batches after
    // it enters the scene. They also need the MRT fragment outputs.
    if(node.userData.streamsChildren)node.addEventListener('childadded',e=>bind(e.child,group))
    for(const child of node.children)bind(child,group)
  }
  bind(scene)
  // Streaming creates new materials for signs and for glTF passengers.
  scene.addEventListener('childadded',e=>bind(e.child))
  return {transforms,stationary,prepare(camera,cut) {
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    invVP.copy(vp).invert()
    if(cut)lastVP.copy(vp)
    stationary.multiplyMatrices(lastVP,invVP)
    for(const group of groups) {
      const {node,previous,copies,id}=group
      node.updateWorldMatrix(true,false)
      if(cut)previous.copy(node.matrixWorld)
      clipTransform(clip,lastVP,previous,node.matrixWorld,invVP).toArray(data,id*16)
      previous.copy(node.matrixWorld)
      for(const [mat,copy] of copies) {
        copy.visible=mat.visible
        if(mat.emissive)copy.emissiveIntensity=mat.emissiveIntensity
      }
    }
    transforms.needsUpdate=true
    lastVP.copy(vp)
  }}
}
