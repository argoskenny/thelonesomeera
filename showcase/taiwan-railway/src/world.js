import * as T from 'three'
import { createTrain } from './train.js'
import { createCab } from './cab.js'
import { createSettlements } from './settlements.js'
import { createPassengers } from './passengers.js'
import { createRail } from './rail.js'
import { grade, point, tunnelAt, yaw, clamp, tunnels, ease } from './route.js'
import { createEnvironment } from './environment.js'
import { signalAt, guidance } from './simulation.js'
import { optics } from './optics.js'
import { height, stationAt, village } from './terrain.js'
import { glass } from './glass.js'

export function opposing(t) {
  // Independent express services, separated by a full signal block.
  const d=4250-t.time*24.7
  return d+Math.max(0,Math.ceil((t.s-880-d)/4300))*4300
}
// Shorten an orbit on the mountain side before it intersects the hillside.
// Sampling along the sight line also catches a spur between eye and subject.
function clearView(s,at,eye) {
  const ray=eye.clone().sub(at)
  const length=ray.length()
  for(let d=6;d<length+2;d+=2) {
    const p=at.clone().addScaledVector(ray,Math.min(1,d/length))
    let segment=s
    for(let j=0;j<2;j++){
      const delta=p.clone().sub(point(segment)), angle=yaw(segment)
      segment-=delta.x*Math.sin(angle)+delta.z*Math.cos(angle)
    }
    const delta=p.sub(point(segment)), angle=yaw(segment)
    const x=delta.x*Math.cos(angle)-delta.z*Math.sin(angle)
    if(Math.abs(x+2)<7)continue
    const ground=height(segment,x)
    const margin=village(segment)>.5 && Math.abs(x)>14?13:3.5
    const y=at.y+ray.y*Math.min(1,d/length)
    const gap=ground+margin-y
    if(gap<=0)continue
    const k=clamp((d-2-Math.min(3,gap))/length,.17,1)
    eye.x=at.x+ray.x*k
    eye.z=at.z+ray.z*k
    eye.y=Math.max(eye.y,at.y+5.3)
    break
  }
}
export function createWorld(canvas, settings) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.04
  const scene=new T.Scene()
  scene.background=new T.Color(0xacc5d5)
  const camera=new T.PerspectiveCamera(62,1,.075,3900)
  const casters=new T.Raycaster()
  const env=createEnvironment(scene,renderer)
  const rail=createRail(scene)
  const towns=createSettlements(scene,rail.materials,env.plants)
  const people=createPassengers(scene)
  const train=createTrain(scene)
  const incoming=createTrain(scene,{opposing:true})
  const cab=createCab(scene)
  const windshield=glass(cab.group,scene)
  const post=optics(renderer,scene,cab.group,train.group,incoming.group,windshield.dropsOnGlass)
  const view={mode:0,yaw:0,pitch:0,zoom:1}
  let prev=-1
  function resize() {
    camera.aspect=innerWidth/innerHeight
    // Keep fine rails and overhead wires legible on phones. Apply the
    // reduction for economy mode only once the viewport exceeds its budget.
    const pixelBudget=[355000,1560000,2700000][settings.quality]
    const maxRatio=[1,1.5,2][settings.quality]
    renderer.setPixelRatio(Math.min(devicePixelRatio,maxRatio,Math.sqrt(pixelBudget/innerWidth/innerHeight)))
    renderer.setSize(innerWidth,innerHeight,false)
    prev=settings.quality
  }
  resize()
  window.addEventListener('resize',resize)
  const change=(mode=view.mode)=>{
    Object.assign(view,{mode,yaw:0,pitch:0,zoom:1})
  }
  function rotate(dx,dy) {
    view.yaw=clamp(view.yaw-dx*.0037,-2.18,2.18)
    view.pitch=clamp(view.pitch-dy*.0037,-.77,.66)
  }
  function pick(x,y) {
    casters.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
    return cab.pick(casters)
  }
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
  function draw(t,dt) {
    if(prev!==settings.quality)resize()
    const {s,time,v}=t
    const ahead=opposing(t)
    const inCab=view.mode===0
    const inside=tunnelAt(s-1.85)
    const {quality,weather,lang}=settings
    const g=guidance(t,weather===2)
    rail.update(s,time,ahead,d=>signalAt(t,d),quality)
    towns.update(s,time,quality)
    people.update(t,quality)
    train.update(s,t.doors,t.headlights,time,inCab)
    if(Math.abs(ahead-s)<700) incoming.update(ahead,0,true,time)
    else incoming.group.visible=false
    cab.group.visible=inCab
    let camInside=inside
    const portrait=camera.aspect<1
    if (inCab) {
      const seat=s-2.4
      const speed=reduce?0:v/28
      const curve=(yaw(s+5)-yaw(s-5))*.95*speed**2
      const roll=curve+Math.sin(s*.44)*.0024*speed
      const pitch=Math.atan(grade(seat))
      cab.group.position.copy(point(seat,Math.sin(.32*s)*.023*speed,Math.sin(.63*s)*.01*speed))
      cab.group.rotation.set(pitch,yaw(seat),roll,'YXZ')
      camera.position.set(.008*speed*Math.sin(time*2.6),2.65,.017*speed*Math.sin(s*.94))
        .applyQuaternion(cab.group.quaternion).add(cab.group.position)
      camera.rotation.set(-.139+view.pitch-.012*t.acceleration,view.yaw,-roll*.32,'YXZ')
      camera.quaternion.premultiply(cab.group.quaternion)
      camera.fov=(portrait?81:62)/view.zoom
    } else {
      let eye,at
      const tunnel=inside>.1||tunnelAt(s+19)>.1||tunnelAt(s-36)>.1
      if(view.mode===1) {
        // At a station the usual reverse angle lies over the other
        // track. Ease towards our centreline as an opposing service passes.
        const separation=ahead-s-12
        const meeting=ease(-158,-123,separation)*ease(38,3,separation)
        const lateral=stationAt(s)?-3.3+2.1*meeting:5.35
        eye=point(s+(tunnel?16:12),tunnel?1.85:lateral,tunnel?2.3:2.65)
        at=point(s-6,0,1.94)
        camera.fov=(portrait?54:32)/view.zoom
      } else if(view.mode===2) {
        eye=point(s-33,tunnel?.2:stationAt(s)?-9:10.5,tunnel?5.1:10.1)
        at=point(s+13,0,1.1)
        camera.fov=(portrait?74:53)/view.zoom
      } else {
        eye=point(s+.2,0,2.41)
        at=point(s+60,0,2.1)
        camera.fov=(portrait?78:62)/view.zoom
      }
      if(view.mode!==3 && !tunnel) {
        const displacement=eye.clone().sub(at)
        const polar=new T.Spherical().setFromVector3(displacement)
        polar.theta+=view.yaw
        polar.phi=clamp(polar.phi+view.pitch,.22,1.61)
        if(view.mode===2) {
          const side=ease(.17,1.24,Math.abs(view.yaw))
          at.lerp(point(s-13,0,2.21),side)
        }
        eye.copy(at).add(displacement.setFromSpherical(polar))
        if(Math.abs(view.yaw)>.06 || Math.abs(view.pitch)>.05)clearView(s,at,eye)
      }
      camera.position.copy(eye)
      camera.lookAt(at)
      if(view.mode===3){
        camera.rotateY(view.yaw)
        camera.rotateX(view.pitch)
      }
      camInside=tunnelAt(s+[0,tunnel?16:12,-33,0][view.mode])
    }
    camera.updateProjectionMatrix()
    env.wind.update(time,weather)
    const sweep=windshield.update(t,camera,weather===2,inside,dt,env.wind)
    if (inCab)cab.update({...t, speed:3.6*Math.abs(v), limit:g.limit,sweep,nextDistance:g.distance,
      nextName:lang==='zh'?g.station.name:g.station.en,lang,signal:g.aspect,tunnel:inside})
    const portal=tunnels.find(([a,b])=>s>a-42 && s<b+42)
    const sun=env.update(s,time,camera,camInside,weather,quality,t.headlights,view.mode,portal)
    let opening=0
    if(portal && camInside>0) {
      const exit=view.mode===1 ? portal[0] : portal[1]
      const axis=camera.getWorldDirection(new T.Vector3())
      opening=point(exit,0,2.6).sub(camera.position).dot(axis)
    }
    post(camera,sun,camInside,weather,quality,dt,view.mode,time,opening)
  }
  return {draw,change,pick,view,rotate,ready:Promise.all([env.hdr,people.ready]),renderer}
}
