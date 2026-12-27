import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { createProbe } from './reflections.js'
import { createFilm } from './film.js'
import { createMotion } from './motion.js'
import { createSurfaces } from './surfaces.js'
import { createDaylight } from './daylight.js'
import { createCity } from './city.js'
import { createBus } from './bus.js'
import { createTraffic } from './traffic.js'
import { buildStreets } from './streets.js'
import { stops, point, roads } from './route.js'
import { LOW, pixelRatio } from './quality.js'

const vec=(...args)=>new T.Vector3(...args)
export async function createView(canvas,b,seed,initialQuality=1) {
  const renderer = new T.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance' })
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.09
  renderer.info.autoReset=false
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(66,1,.035,1100)
  scene.fog=new T.FogExp2(0x9aacc5,.0024)
  const skyPromise=new HDRLoader().loadAsync('./sunset.hdr')
  const sun=new T.DirectionalLight(0xffad5e,6.6)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-51,right:51,top:51,bottom:-51,near:.2,far:345})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.000092
  sun.shadow.normalBias=.017
  scene.add(sun,sun.target,new T.HemisphereLight(0x95bdfa,0xa99e9a,.53))
  const bus = createBus()
  const motion=renderer.extensions.has('EXT_color_buffer_float')?createMotion(bus.root):null
  const surfaces=createSurfaces(motion,bus.root)
  const post=motion?createFilm(renderer,camera,sun,motion):null
  scene.add(bus.root)
  const traffic = createTraffic(scene,bus.root,seed)
  const city = createCity(scene)
  bus.setFacades(city.facadeMap)
  const film = new T.WebGLRenderTarget(768,432,{type:post ? T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  const flipped=new T.PerspectiveCamera()
  const uniforms = {wetImage:{value:film.texture},wetMatrix:{value:new T.Matrix4()},wetActive:{value:1}}
  const streets=buildStreets(scene,{uniforms})
  const probe=createProbe(renderer,scene,bus.root,traffic.group,uniforms)
  const rearCam = new T.PerspectiveCamera(62,.54,.16,260)
  const mirrors = [-1,1].map(side=>{
    const target=new T.WebGLRenderTarget(192,352,{type:post ? T.HalfFloatType:T.UnsignedByteType})
    target.texture.repeat.x=-1
    target.texture.offset.x=1
    return {side,target}
  })
  bus.setMirrors(...mirrors.map(m=>m.target.texture))
  const glass=new T.Scene()
  const screen=new T.OrthographicCamera(0,1,1,0,0,2)
  screen.position.z=1
  const inset=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:mirrors[1].target.texture,depthTest:false,depthWrite:false}))
  const rim=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x101616,depthTest:false,depthWrite:false}))
  rim.renderOrder=-1
  const insetLeft=inset.clone(),rimLeft=rim.clone()
  insetLeft.material=inset.material.clone()
  insetLeft.material.map=mirrors[0].target.texture
  glass.add(inset,rim,insetLeft,rimLeft)

  const [sky]=await Promise.all([skyPromise,traffic.ready])
  const daylight=createDaylight(renderer,scene,sky)
  const aim=vec(),focus=vec(),up=vec(),offset=vec()
  const rightAxis=vec(),upAxis=vec()
  const look={yaw:0,pitch:0,zoom:15}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,quality=initialQuality,lastMode=''
  let scaleFactor=1, slow=0, fast=0
  function resize(q=quality) {
    if(quality!==q) scaleFactor=1
    quality=q
    slow=fast=0
    const low=q===LOW
    document.body.classList.toggle('low',low)
    const w=innerWidth,h=innerHeight
    renderer.setPixelRatio(pixelRatio(q,w,h,devicePixelRatio)*scaleFactor)
    renderer.setSize(w,h,false)
    // Entering Low also releases any previously allocated HDR history.
    post?.resize(q)
    renderer.shadowMap.enabled=sun.castShadow=!low
    uniforms.wetActive.value=low?0:1
    for(const {target} of mirrors) target.setSize(low?96:192,low?176:352)
    rearCam.far=low?75:260
    rearCam.updateProjectionMatrix()
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const width=Math.min(w*.095,h*.14)
    inset.scale.set(width/w,width*1.85/h,1)
    rim.scale.set((width+12)/w,(width*1.85+14)/h,1)
    inset.position.set(.987-width*.5/w,.64,0)
    rim.position.copy(inset.position)
    insetLeft.scale.copy(inset.scale)
    rimLeft.scale.copy(rim.scale)
    insetLeft.position.set(1-inset.position.x,.64,0)
    rimLeft.position.copy(insetLeft.position)
    insetLeft.visible=rimLeft.visible=camera.aspect<.96
    const scale=quality===2?.62:quality===1?.4:.31
    film.setSize(low?1:Math.max(1,Math.round(canvas.width*scale)),low?1:Math.max(1,Math.round(canvas.height*scale)))
    frame=0
  }
  resize()
  window.addEventListener('resize',()=>resize())
  function adapt(dt) {
    // Hysteresis prevents a single compilation, camera cut or paused tab
    // from reducing the display resolution. High deliberately stays fixed.
    const low=quality===LOW
    if(quality===2 || frame<(low?15:45) || dt<=0 || (!low && dt>=.095)) return
    slow=Math.max(0,slow+(dt>(low?.029:.021)?1:-.65))
    fast=dt<.018?fast+1:0
    if(slow>(low?18:42) && scaleFactor>.72) {
      scaleFactor=Math.max(.72,scaleFactor-.14)
      resize()
    } else if(fast>420 && scaleFactor<1) {
      scaleFactor=Math.min(1,scaleFactor+.07)
      resize()
    }
  }
  function local(x,y,z) {
    return bus.root.localToWorld(offset.set(x,y,z))
  }
  function align(state) {
    const heave=Math.sin(state.distance*1.74)*.009*Math.min(1,state.speed*.14)
    bus.root.position.set(state.x,.008+heave,state.z)
    bus.root.rotation.set(state.pitch,state.yaw,state.roll,'YXZ')
  }
  function compose(state,mode,t,dt) {
    const narrow=camera.aspect<1.15
    camera.up.set(0,1,0)
    let fov=66
    if(mode==='title') {
      const drift=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.sin(t*.19)*.5
      const [x,z,tx,ty]=[4.95,-13.55,2.88,2.32]
      camera.position.copy(local(x+drift,1.15,z-(narrow?4:0)))
      camera.lookAt(local(narrow?.25:tx,narrow?-.23:ty,-4.1))
      fov=narrow?58:39
    } else if(look.lens) {
      const {eye,target,field}=look.lens
      camera.position.copy(local(...eye))
      camera.lookAt(local(...target))
      fov=field
    } else if(!state.view) {
      camera.position.copy(local(bus.eye.x,bus.eye.y,bus.eye.z))
      camera.rotation.set(-.165+look.pitch+Math.sin(t*43)*.00044,look.yaw,0,'YXZ')
      camera.quaternion.premultiply(bus.root.quaternion)
      fov=narrow?79:70
    } else {
      const orbit=state.view===2
      const a=look.yaw+(orbit?-2.42:0)
      const d=(orbit?look.zoom:14.75)
      const p=Math.min(1.36,Math.max(.018,(orbit?.114:.302)+look.pitch))
      camera.position.copy(local(d*Math.sin(a)*Math.cos(p),2+d*Math.sin(p),d*Math.cos(a)*Math.cos(p)))
      const target=aim.copy(local(0,orbit?1.42:1.7,orbit?-1:-5.4))
      const widen=city.retract(target,camera.position,dt,frame===0)
      if(orbit && widen>1)target.copy(local(0,1.42,Math.min(0,widen-2)))
      camera.lookAt(target)
      fov=orbit?42:54
      if(widen>1)fov=T.MathUtils.radToDeg(2*Math.atan(widen*Math.tan(T.MathUtils.degToRad(fov*.5))))
    }
    if (!reduced.matches && mode==='drive' && state.incident) {
      const hit=state.incident, age=state.time-hit.time
      if (age<1.25) {
        const amplitude=hit.strength*Math.exp(-5*age)*(state.view?.48:1)
        const lurch=amplitude*Math.sin(age*17)
        camera.translateZ(-hit.forward*.115*lurch)
        camera.translateX(hit.side*.092*lurch)
        camera.rotateX(-hit.forward*.072*lurch+.014*amplitude*Math.sin(age*58))
        camera.rotateZ(.05*hit.side*lurch+.009*amplitude*Math.sin(age*37))
      }
    }
    if(camera.fov!==fov) {
      camera.fov=fov;camera.near=state.view?.15:.035
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  }
  function renderMirror(m) {
    rearCam.position.copy(local(m.side*1.56,2.39,-6.04))
    rearCam.lookAt(local(m.side*3.61,1.06,4.51))
    uniforms.wetActive.value=0
    bus.root.visible=false
    renderer.setRenderTarget(m.target)
    renderer.render(scene,rearCam)
    bus.root.visible=true
    uniforms.wetActive.value=quality===LOW?0:1
  }
  function renderWet(cockpit) {
    flipped.copy(camera,false)
    flipped.position.y*=-1
    camera.getWorldDirection(aim)
    aim.y*=-1
    up.set(0,1,0).applyQuaternion(camera.quaternion)
    up.y*=-1
    flipped.up.copy(up)
    flipped.lookAt(aim.add(flipped.position))
    flipped.updateMatrixWorld()
    uniforms.wetMatrix.value.multiplyMatrices(flipped.projectionMatrix, flipped.matrixWorldInverse)
    uniforms.wetActive.value=0
    uniforms.wetImage.value=null
    streets.ground.visible=false
    if (cockpit) bus.root.visible=false
    renderer.setRenderTarget(film)
    renderer.render(scene,flipped)
    streets.ground.visible=bus.root.visible=true
    uniforms.wetImage.value=film.texture
    uniforms.wetActive.value=1
  }
  const intro={...b,...point(1,106,-5),yaw:roads[1].yaw+Math.PI,view:2,stop:2,title:true}
  function draw(mode,t,dt,force=false) {
    if(!force) adapt(dt)
    const title=mode==='title'
    const direction=daylight(title)
    intro.time=t
    intro.en=b.en
    const state=title?intro:b
    state.next=stops[state.stop][state.en?'en':'zh']
    const inside=!state.view
    const low=quality===LOW
    if(lastMode!==mode+state.view || force) frame=0
    lastMode=mode+state.view
    renderer.info.reset()
    align(state)
    bus.update(state,dt)
    if(title) traffic.update(state,dt)
    compose(state,mode,t,dt)
    traffic.paint(state,camera,low)
    city.update(camera.position,low)
    streets.update(state,low)
    surfaces(scene,state,traffic,low)
    if(low) {
      sun.target.position.set(0,0,0)
      sun.position.copy(direction)
    } else if(frame%[6,3,1][quality]===0){
      camera.getWorldDirection(focus).multiplyScalar(21).add(camera.position)
      focus.y=0
      // Snap the shadow projection in light space, not in world metres.
      // Driving across an avenue should not slide the shadow sample grid.
      const texel=102/sun.shadow.mapSize.x
      rightAxis.set(direction.z,0,-direction.x).normalize()
      upAxis.crossVectors(direction,rightAxis)
      for(const axis of [rightAxis,upAxis]) {
        const distance=axis.dot(focus)
        focus.addScaledVector(axis,Math.round(distance/texel)*texel-distance)
      }
      sun.target.position.copy(focus)
      sun.position.copy(focus).addScaledVector(direction,158)
      renderer.shadowMap.needsUpdate=true
    }
    probe(state,frame===0,quality)
    if (inside && frame%(low?3:[4,2,1][quality])===0) {
      // The main pass keeps the vehicle in the sun's shadow map even though
      // the mirror cameras must not sample their own housings.
      const shadows=renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate=false
      // Seed both views on camera cuts. Stagger subsequent updates so a
      // phone never has to draw both rear views in the same driving frame.
      if(low && frame) renderMirror(mirrors[(frame/3)%2])
      else for(const m of mirrors) renderMirror(m)
      renderer.shadowMap.needsUpdate=shadows
    }
    if(!low && frame%[4,2,1][quality]===0) {
      const shadows=renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate=false
      renderWet(inside)
      renderer.shadowMap.needsUpdate=shadows
    }
    renderer.setRenderTarget(null)
    if(post && !low) post.draw(scene,traffic,dt,frame===0,title,reduced.matches)
    else renderer.render(scene,camera)
    if (inside && !look.lens && Math.abs(look.yaw)<.47) {
      renderer.autoClear=false
      renderer.render(glass,screen)
      renderer.autoClear=true
    }
    frame++
    return { calls:renderer.info.render.calls, triangles:renderer.info.render.triangles }
  }
  const cursor=new T.Raycaster()
  const buttonCenter=vec(),mouse=new T.Vector2()
  function switchAt(x,y) {
    if (b.view!==0) return null
    cursor.setFromCamera(mouse.set(x/innerWidth*2-1,1-y/innerHeight*2),camera)
    let best=1,code=null
    for(const [parent,center,r,key] of bus.buttons) {
      const d=cursor.ray.distanceToPoint(parent.localToWorld(buttonCenter.copy(center)))/r
      if(d<best) {best=d;code=key}
    }
    return code
  }
  return {draw,traffic,align,look,resize,switchAt,camera}
}
