import * as T from 'three'
import { glazing } from './reflections.js'
import { cameraCut, jitter, motion } from './motion.js'
import { lightingPass } from './lighting-pass.js'
import { temporalPass, bloomPass, finishPass } from './film.js'

const vec2=()=>new T.Vector2()
const vec3=()=>new T.Vector3()
const color=()=>new T.Color()
const uniform=value=>({value})

// A single oversized triangle avoids a diagonal derivative seam.
const screen=new T.BufferGeometry()
screen.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const vertexShader='varying vec2 v; void main(){v=.5+.5*position.xy; gl_Position=vec4(position,1.);}'

export function optics(renderer,scene,cab,train,incoming,drops) {
  const float=renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  function target(name,depth=false,extra=false) {
    const rt=new T.WebGLRenderTarget(1,1,{
      count:extra?2:1,type:float?T.HalfFloatType:T.UnsignedByteType,
      depthBuffer:depth,depthTexture:depth?new T.DepthTexture(1,1,T.UnsignedIntType):null
    })
    rt.texture.name=name
    if(extra) {
      const aux=rt.textures[1]
      aux.type=T.UnsignedByteType
      aux.minFilter=aux.magFilter=T.NearestFilter
      aux.name=depth?'normal, motion index, gloss':'velocity'
    }
    return rt
  }
  const base=target('scene radiance',true,true)
  const lit=target('shaded radiance')
  const history=[target('history 0',false,true),target('history 1',false,true)]
  const glow=[target('bright'),target('half bloom'),target('wide bloom')]
  const reflection=glazing(renderer,scene,cab,train,incoming)
  const light={reflection,tint:uniform(color()),wet:uniform(0)}
  const movement=motion(scene,light)
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const u={
    drops:uniform(drops.map),showDrops:uniform(false),eyeToCab:uniform(new T.Matrix4()),
    cars:uniform(Array.from({length:5},()=>new T.Matrix4())),carCount:uniform(0),
    sceneColor:uniform(base.texture),sceneDepth:uniform(base.depthTexture),surface:uniform(base.textures[1]),
    lit:uniform(lit.texture),previous:uniform(null),resolved:uniform(null),velocity:uniform(null),
    transforms:uniform(movement.transforms),stationary:uniform(movement.stationary),
    glow1:uniform(glow[0].texture),glow2:uniform(glow[1].texture),glow3:uniform(glow[2].texture),
    source:uniform(null),pitch:uniform(vec2()),pixel:uniform(vec2()),clipRange:uniform(vec2()),
    sunView:uniform(vec3()),worldUp:uniform(vec3()),sunUV:uniform(vec2()),sunTint:uniform(color()),
    horizon:uniform(color()),scale:uniform(vec2()),lensShift:uniform(vec2()),portal:uniform(vec2()),
    jitterDelta:uniform(vec2()),phase:uniform(0),feedback:uniform(0),shutter:uniform(0),
    tier:uniform(0),inside:uniform(0),daylight:uniform(0),airDensity:uniform(0),
    wet:light.wet,evening:uniform(0),cloud:uniform(0),exposure:uniform(1),first:uniform(0),glare:uniform(0)
  }
  function pass(frag) {
    const mat=new T.ShaderMaterial({
      depthWrite:false,depthTest:false,blending:T.NoBlending,uniforms:u,vertexShader,
      fragmentShader:'varying vec2 v;\n'+frag
    })
    const tri=new T.Mesh(screen,mat)
    tri.frustumCulled=false
    return rt=>{
      renderer.setRenderTarget(rt)
      renderer.render(tri,lens)
    }
  }
  const lightScene=pass(lightingPass),accumulate=pass(temporalPass)
  const bloom=pass(bloomPass),finish=pass(finishPass)
  const lastJitter=vec2(),offset=vec2(),size=vec2()
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  let adaptation=0,frame=0,last=null

  return (camera,sun,inside,weather,quality,dt,mode,time,opening)=>{
    renderer.getDrawingBufferSize(size)
    const {x:w,y:h}=size
    const state={mode,time,weather,quality,fov:camera.fov,
      position:camera.position.clone(),rotation:camera.quaternion.clone()}
    const resized=w!==base.width || h!==base.height
    const cut=resized || cameraCut(last,state)
    const interval=last?time-last.time:dt
    if(resized || last?.quality!==quality){
      for(const buffer of [base,lit,...history])buffer.setSize(w,h)
      glow.forEach((item,i)=>{
        const div=2**(i+(quality===0?2:1))
        item.setSize(Math.max(1,Math.floor(w/div)),Math.max(1,Math.floor(h/div)))
      })
      u.pixel.value.set(1/w,1/h)
    }
    if(cut) {
      frame=0
      adaptation=inside
    }
    last=state
    adaptation+=(inside-adaptation)*(1-Math.exp(-dt*(inside>adaptation?1.35:2.45)))
    light.tint.value.set([0xedf7ff,0xeef6ff,0xcedfe9,0xf7e1dc][weather])
    u.wet.value=Number(weather===2)
    u.tier.value=quality
    u.inside.value=inside
    u.cloud.value=[0,.86,1,0][weather]
    u.evening.value=Number(weather===3)
    u.daylight.value=(1-inside)*(1-u.cloud.value)
    u.airDensity.value=(1-inside)*[.00102,.0021,.0031,.00155][weather]
    u.horizon.value.set([0x94c2e0,0xb5c7d4,0x8ba6b0,0xffb191][weather]).multiplyScalar(.38)
    u.sunTint.value.set(weather===3?0xffaf6a:0xffecd1)
    u.exposure.value=[1.07,1.08,1.1,1.02][weather]+adaptation*.8+Math.max(0,adaptation-inside)*1.48
    u.portal.value.set(opening,inside)
    u.clipRange.value.set(camera.near,camera.far)
    const projection=camera.projectionMatrix.elements
    const px=projection[8],py=projection[9]
    offset.fromArray(jitter[frame%jitter.length])
    projection[8]-=2*offset.x/w
    projection[9]-=2*offset.y/h
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    movement.prepare(camera,cut)
    u.showDrops.value=mode===0 && drops.visible
    if(u.showDrops.value)u.eyeToCab.value.copy(cab.matrixWorld).invert().multiply(camera.matrixWorld)
    // Transform visible fragments to the local frames of the nearest
    // underframes. Rigid motion is independent of the active camera.
    let count=0
    for(const consist of [train,incoming]) {
      if(!consist.visible)continue
      for(const car of consist.children) {
        if(car.position.distanceToSquared(camera.position)>52**2 || count===5)continue
        u.cars.value[count++].copy(car.matrixWorld).invert().multiply(camera.matrixWorld)
      }
    }
    u.carCount.value=count
    u.scale.value.set(1/projection[0],1/projection[5])
    u.lensShift.value.set(projection[8],projection[9])
    u.jitterDelta.value.subVectors(offset,cut?offset:lastJitter)
    lastJitter.copy(offset)
    u.phase.value=(frame*.618034)%1
    u.feedback.value=Number(!cut)
    u.shutter.value=reduce.matches||cut||interval<=0?0:Math.min(.62,1/(123*interval))
    u.worldUp.value.set(0,1,0).transformDirection(camera.matrixWorldInverse)
    u.sunView.value.copy(sun).transformDirection(camera.matrixWorldInverse)
    const ray=vec3().copy(camera.position).addScaledVector(sun,100).project(camera)
    u.sunUV.value.set(ray.x*.5+.5,ray.y*.5+.5)
    reflection.capture(mode,quality,cut)
    renderer.setRenderTarget(base)
    renderer.render(scene,camera)
    // Controls and ray picking must use the unjittered projection.
    projection[8]=px
    projection[9]=py
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

    lightScene(lit)
    const out=history[frame%2]
    u.previous.value=history[1-frame%2].texture
    accumulate(out)
    u.resolved.value=out.texture
    u.velocity.value=out.textures[1]
    let source=out
    for(let i=0;i<glow.length;i++) {
      u.source.value=source.texture
      const spread=i===0?.65:1.18
      u.pitch.value.set(spread/source.width,spread/source.height)
      u.first.value=Number(i===0)
      u.glare.value=i===1 && ray.z<1 && Math.abs(ray.x)<1.36 && Math.abs(ray.y)<1.36 ? u.daylight.value : 0
      bloom(glow[i])
      source=glow[i]
    }
    finish(null)
    frame++
  }
}
