import * as THREE from 'three'
import { fragments } from './damage.js'
import { coverageBuffer, horizon, vehicleCoverage, trafficSight } from './traffic-visibility.js'
import { createFlow } from './traffic-flow.js'
import { createRiders } from './traffic-riders.js'
import { createCommuters } from './commuters.js'
import { movingActor } from './traffic-actors.js'
import { wetLamps } from './wet-lights.js'
import { movingAuto } from './traffic-cars.js'

const toMatrix = new THREE.Object3D()
const tint = new THREE.Color(), position = new THREE.Vector3()
const distance2 = (a,b) => (a.x-b.x)**2 + (a.z-b.z)**2

function footprint() {
  const n = 64
  const pixels = new Uint8Array(n*n*4)
  for (let i=0;i<n*n;i++) {
    const x = ((i%n+.5)/n-.5)*2
    const y = ((Math.floor(i/n)+.5)/n-.5)*2
    const strength = 1-THREE.MathUtils.smoothstep(x**4+y**4,.028,1)
    pixels.set([255,255,255,Math.round(255*strength)],4*i)
  }
  const tex = new THREE.DataTexture(pixels,n,n)
  tex.magFilter=tex.minFilter=THREE.LinearFilter
  tex.needsUpdate=true
  return tex
}

function batch(parent,geometry,material,capacity,cast=false) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity)
  mesh.name = geometry.name
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.castShadow=cast
  mesh.receiveShadow=!!(material.isMeshStandardMaterial || Array.isArray(material))
  const size = geometry.morphAttributes.position?.length
  if (size) {
    // Three allocates the weight texture from the current count, so allocate
    // at capacity before reducing the active count to zero for this frame.
    mesh.userData.pose = { morphTargetInfluences:new Float32Array(size) }
    mesh.setMorphAt(0,mesh.userData.pose)
  }
  mesh.boundingSphere = new THREE.Sphere()
  mesh.count=0
  parent.add(mesh)
  return mesh
}

function moving(mesh) {
  mesh.userData.actors=[]
  coverageBuffer(mesh.geometry,mesh.instanceMatrix.count)
  mesh.geometry.setAttribute('lastPose',new THREE.InstancedBufferAttribute(
    new Float32Array(mesh.instanceMatrix.count*4),4).setUsage(THREE.DynamicDrawUsage))
  return mesh
}

function place(mesh,x,y,z,yaw,w=1,h=1,l=1,coverage=1,roll=0,sway=0,local=null) {
  const t = toMatrix
  t.position.set(x,y,z)
  t.rotation.set(sway,yaw,roll,'YXZ')
  t.scale.set(w,h,l)
  t.updateMatrix()
  if (local) t.matrix.premultiply(local)
  mesh.boundingSphere.expandByPoint(position.setFromMatrixPosition(t.matrix))
  mesh.geometry.attributes.trafficCoverage?.setX(mesh.count,coverage)
  mesh.setMatrixAt(mesh.count++,t.matrix)
}

function upload(mesh) {
  mesh.visible=mesh.count>0
  if (!mesh.visible) return
  mesh.boundingSphere.radius+=8
  for (const attribute of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.travel,mesh.geometry.attributes.dent,mesh.geometry.attributes.trafficCoverage]) {
    if (!attribute) continue
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
    attribute.needsUpdate=true
  }
  if (mesh.morphTexture) mesh.morphTexture.needsUpdate=true
}

export function createTraffic(scene,busRoot,seed) {
  const commuters=createCommuters(scene,busRoot)
  const debris=fragments(scene)
  const group = new THREE.Group()
  group.name='Signal-controlled traffic'
  scene.add(group)
  const batches = new Map()
  const flat = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const shadows = batch(group,flat,new THREE.MeshBasicMaterial({
    color:0x070911, map:footprint(), transparent:true, depthWrite:false, opacity:.79,
    polygonOffset:true, polygonOffsetFactor:-1
  }),1600)
  const reflections = batch(group,flat.clone(),wetLamps(),1200)
  coverageBuffer(flat,shadows.instanceMatrix.count)
  const lights = moving(batch(group,new THREE.SphereGeometry(.5,8,5),
    new THREE.MeshBasicMaterial({toneMapped:false}),1400))
  const obstacles=[],inRange=[],passengers=[]
  let passengerCount=0,dirty=false
  // Individual rider poses depend on earlier physics ticks (a tap, a
  // step or a queued passenger). Keep that history even on a slow frame.
  function queuePassenger(variant,x,y,z,yaw,pose) {
    const item=passengers[passengerCount++]??=[]
    item[0]=variant
    item[1]=x
    item[2]=y
    item[3]=z
    item[4]=yaw
    item[5]=pose
  }
  let flow, riders, focus

  function reset(nextSeed,title=false) {
    flow=createFlow(nextSeed,title)
    riders=createRiders()
    obstacles.length=inRange.length=passengers.length=passengerCount=0
    dirty=false
  }
  reset(seed,true)
  function model(type,variant,small,detail=false) {
    const key=type+':'+variant+':'+detail
    let mesh=batches.get(key)
    if (!mesh) {
      const {geometry,material} = (small?movingActor:movingAuto)(type,variant,false,detail)
      if (!small) for(const k of ['travel','dent']) geometry.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(192*4),4).setUsage(THREE.DynamicDrawUsage))
      mesh=moving(batch(group,geometry,material,192,true))
      batches.set(key,mesh)
    }
    return mesh
  }

  function person(variant,x,y,z,yaw,pose) {
    const {walk=null,wave=0,sit=0,tap=0,drive=0,local=false,sway=0}=pose
    if (!local) place(shadows,x,y+.018,z,yaw,.96,1,.68,pose.actor?.coverage??1)
    if (commuters.show(focus.time,variant,x,y,z,yaw,pose)) return
    const mesh = model('pedestrian',variant,true,false)
    const scale = .96+(variant*7%13)*.0075
    mesh.userData.actors[mesh.count]=pose.actor
    place(mesh,x,y,z,yaw,scale,scale,scale,1,0,sway,local?busRoot.matrixWorld:null)
    const animation=mesh.userData.pose
    const weights=animation.morphTargetInfluences
    const phase=walk==null ? 0 : walk*(Math.PI*2/1.24)
    const lift=walk==null ? 0 : Math.cos(phase)
    weights[0]=Math.sin(phase)
    weights[1]=Math.max(0,-lift)
    weights[2]=Math.max(0,lift)
    weights[3]=sit
    weights[4]=wave
    weights[5]=tap
    weights[6]=drive
    mesh.setMorphAt(mesh.count-1,animation)
  }

  function illuminate(v,geometry,reflection) {
    if (v.type==='bike') return
    const {yaw,x,z,width}=v
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const sockets=geometry.userData.lights
    const blink=v.turn && focus.time%.84<.42
    const brake=v.braking ? 10.5 : 2.45
    function lamp(dx,y,along,w,h,col,power=1) {
      const lx=x+dx*cos-along*sin, lz=z-dx*sin-along*cos
      lights.userData.actors[lights.count]=v
      lights.setColorAt(lights.count,tint.setHex(col).multiplyScalar(power))
      place(lights,lx,y,lz,yaw,w,h,.047,v.coverage)
    }
    for (const front of [true,false]) {
      const [dx,y,along]=sockets ? (front?sockets.front:sockets.rear)
        : front ? [0,.86,.59] : [0,.716,-v.length*.445]
      const color=front ? 0xffebc7 : 0xff1e0b
      for (let side=-1;side<=1;side+=2) {
        if (sockets || side===1) {
          if(v.damage?.amount>.44 && Math.hypot(dx*side-v.damage.x,-along-v.damage.z)<.89) continue
          if (!geometry.userData.optics || (v.small && !front))
            lamp(side*dx,y,along,width*.153,.066,color,front ? 9.8 : brake)
          if (reflection>0) {
            const power=front?(v.small?.31:.63):brake*.127
            reflections.setColorAt(reflections.count,tint.setHex(color).multiplyScalar(power*reflection))
            place(reflections,x+dx*side*cos-along*sin,.018,z-dx*side*sin-along*cos,
              front?yaw:yaw+Math.PI,1,y,1)
          }
        }
        if (blink && (v.turn===2 || v.turn===side))
          lamp((dx+width*(sockets?.076:.23))*side,y+.024,along,.095,.082,0xff9a0c,2)
      }
    }
  }

  function fallen(v) {
    const {rider}=v.fall,hip=rider.pelvis.p
    const cycle=v.type==='bike'
    const scooter=v.type==='pedestrian'?null:{pitch:0,roll:0}
    commuters.show(focus.time,v.variant,hip.x,hip.y,hip.z,v.yaw,
      {actor:v,cycle,scooter,ragdoll:rider})
    place(shadows,hip.x,.026,hip.z,v.yaw,1+hip.y*.13,1,1.26,v.coverage)
    for(const {p} of rider.points) {
      if(p.y<.35) place(shadows,p.x,.026,p.z,v.yaw,.45,1,.49,v.coverage)
    }
  }

  function renderVehicle(v,distance,low) {
    const {x,z,yaw,small,type,variant,width,length,odometer}=v
    const lean=small ? .043*Math.sin(odometer*.43+v.id)*Math.min(1,v.speed*.25) : 0
    const slide=v.skid
    const age=slide ? Math.max(0,focus.time-slide.start) : 0
    const spring=slide ? Math.sin(16*age)*Math.exp(-4.6*age) : 0
    const tilt=slide ? spring*slide.roll*.17 : 0
    const nose=slide ? spring*slide.pitch*.078 : 0
    const height=.008+Math.abs(nose)*length*.22
    let detail=!small && !low
    const fall=v.fall
    if(fall) {
      detail=low?'compact':'fallen'
      fallen(v)
    } else if(small) {
      const cycle=type==='bike'
      const scooter={cycle,phase:odometer*1.15,grip:cycle?width*.5-.076:width*.344,
        moto:type==='moto',pitch:nose,roll:lean+tilt}
      detail=commuters.show(focus.time,variant,x,height,z,yaw,{cycle,scooter,actor:v,brake:v.braking?1:0,bank:lean*.91,
        range2:low?distance*distance:undefined})
      if(low && detail)detail='compact'
    }
    const mesh=model(type,variant,small,detail)
    if (!small) {
      const seat=mesh.geometry.userData.driver
      if(seat) {
        const [across,y,along]=seat,c=Math.cos(yaw),s=Math.sin(yaw)
        commuters.show(focus.time,variant,x+c*across+s*along,height+y,z-s*across+c*along,
          yaw,{sit:1,drive:1,car:true,actor:v})
      }
      const d=v.damage
      mesh.geometry.attributes.dent.setXYZW(mesh.count,d?.x||0,d?.z||0,d?.angle||0,d?.amount||0)
      const phase=odometer/mesh.geometry.userData.axles.radius
      mesh.geometry.attributes.travel.setXYZW(mesh.count,Math.sin(phase),Math.cos(phase),v.braking?1:0,v.id%13/12)
    }
    mesh.userData.actors[mesh.count]=v
    if(fall) {
      place(mesh,x,fall.origin.y,z,yaw,1,1,1,v.coverage,fall.roll,fall.pitch)
      const p=fall.body.position
      place(shadows,p.x,.021,p.z,yaw,1.33,1,length*1.13,v.coverage)
    } else {
      place(mesh,x,height,z,yaw,1,1,1,v.coverage,lean+tilt,nose)
      place(shadows,x,.023,z,yaw,width*1.26,1,length*1.13,v.coverage)
    }
    if (detail && mesh.geometry.userData.axles) {
      const {front,rear}=mesh.geometry.userData.axles
      const c=Math.cos(yaw),s=Math.sin(yaw)
      for(const dx of [-.414*width,.414*width]) {
        for(const along of [front,rear]) place(shadows,x+dx*c-along*s,.027,z-dx*s-along*c,
          yaw,.425,1,.591,v.coverage)
      }
    }
    const animation=mesh.userData.pose
    if (animation) {
      const weights=animation.morphTargetInfluences
      const angle=odometer/mesh.geometry.userData.radius
      weights[0]=Math.sin(angle)
      weights[1]=Math.cos(angle)-1
      if (weights.length===4) {
        weights[2]=Math.sin(odometer*1.15)
        weights[3]=Math.cos(odometer*1.15)
      }
      mesh.setMorphAt(mesh.count-1,animation)
    }
    if(!fall) illuminate(v,mesh.geometry,v.coverage*(1-THREE.MathUtils.smoothstep(distance,66,99)))
  }

  function update(state,dt) {
    if(dt>0)flow.step(state,dt)
    else flow.prime(state)
    obstacles.length=inRange.length=passengerCount=0
    for(const v of flow.actors) {
      const d=distance2(state,v)
      if(d<80**2)obstacles.push(v)
      if(d<(v.type==='pedestrian'?112**2:horizon**2))inRange.push(v)
    }
    riders.draw(state,queuePassenger)
    dirty=true
  }

  const frustum=new THREE.Frustum(), clip=new THREE.Matrix4(), bounds=new THREE.Sphere()
  let previousLow
  function paint(state,camera,low=false) {
    if(!dirty && previousLow===low)return
    previousLow=low
    dirty=false
    focus=state
    const exposed=trafficSight(camera,state)
    commuters.begin(low)
    if(low)frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const sx=Math.sin(state.yaw),sz=Math.cos(state.yaw)
    debris(state)
    for (const mesh of group.children) {
      mesh.boundingSphere.makeEmpty()
      mesh.count=0
    }
    for (const v of inRange) {
      const dist=distance2(state,v)
      if(low && !v.fall && dist>12**2) {
        if(dist>(v.type==='pedestrian'?72:112)**2)continue
        // Cull only the visual instance. The 60 Hz obstacle list and
        // contact tests stay independent of the current view and preset.
        bounds.center.set(v.x,1,v.z)
        bounds.radius=(v.length||1)*.5+2
        if(!frustum.intersectsSphere(bounds)) {
          const x=v.x-state.x,z=v.z-state.z,back=x*sx+z*sz
          if(state.view || back< -6 || back>80 || Math.abs(x*sz-z*sx)>back*.79+10)continue
        }
      }
      if(dist>80**2 && !v.fall && !exposed(v))continue
      if (v.type==='pedestrian') {
        v.coverage=1-THREE.MathUtils.smoothstep(dist,low?50**2:86**2,low?72**2:112**2)
        if (v.fall) fallen(v)
        else person(v.variant,v.x,v.y,v.z,v.yaw,{actor:v,walk:v.stepping?v.odometer:null,
          stride:v.stride,glance:v.glance,range2:low||v.profile?dist:undefined})
      } else {
        const distance=Math.sqrt(dist)
        v.coverage=vehicleCoverage(v,distance)
        if(low)v.coverage*=1-THREE.MathUtils.smoothstep(distance,76,112)
        if(v.coverage>0) renderVehicle(v,distance,low)
      }
    }
    busRoot.updateWorldMatrix(true,false)
    for(let i=0;i<passengerCount;i++)person(...passengers[i])
    commuters.end()
    for (const mesh of group.children) upload(mesh)
  }
  return {group,obstacles,update,paint,reset,ready:commuters.ready,actorModel:commuters.actorModel}
}
