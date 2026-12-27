import {blocks,footPoint,junctions} from './footpaths.js'
import {roundCorner} from './local-flow.js'
import {queues} from './passengers.js'
import {tumble} from './tumble.js'

const looks=queues.flat(),variants=[17,2,20,0,3,10,14]
const xSign=[-1,1,1,-1],zSign=[-1,-1,1,1]
const clamp=t=>Math.min(1,Math.max(0,t))
const square=x=>x*x
const distance2=(v,b)=>square(v.x-b.x)+square(v.z-b.z)
const range=119
const idleAt=151
const turn=(v,a,dt)=>{
  const angle=Math.atan2(Math.sin(a-v.yaw),Math.cos(a-v.yaw))
  v.yaw+=Math.min(1,dt*8.6)*angle
}

// At a turn the current heading misses the far crossing. Use the actual
// lane curve (including the continuation onto another street) to check
// the swept path against the walker and the space needed to stop.
const probe={axis:{}}
function turningConflict(w,v) {
  const path=v.entry||v.exit
  const place=v.axis?.place
  if(!path && !(place && v.turn))return false
  const pace=Math.max(1.9,v.speed),stop=pace*pace/9.2
  probe.offset=v.offset
  probe.entry=probe.exit=null
  if(path)probe[v.exit?'exit':'entry']={route:path.route,entry:path.entry}
  for(let k=1;k<=8;k++){
    const t=k*.23,travel=pace*t
    probe.d=v.d+travel
    if(path)roundCorner(probe,null,!!v.entry)
    else place(probe)
    const c=Math.cos(probe.yaw),s=Math.sin(probe.yaw)
    const advance=Math.min(t*(w.blocked||w.following?0:w.speed),w.lengthToWalk-w.travel)
    const x=w.x-probe.x+w.dx*advance,z=w.z-probe.z+w.dz*advance
    const space=-(x*s+z*c)-v.length*.5-.57
    if(Math.abs(x*c-z*s)>v.width*.5+.6 || space>0 || space< -v.length-1.14)continue
    if(travel+space>stop-.28 || v.speed<.65) {
      const room=Math.max(0,travel+space-2.1)
      v.footLimit=Math.min(v.footLimit??Infinity,room*1.48,Math.sqrt(7.7*room))
      return true
    }
    if(travel+space>0)v.footLimit=0
    w.blocked=true
    return true
  }
  return false
}

function watchBus(w,poses,bus,j) {
  // A signalling bus will sweep the receiving arm before that street is
  // in the windscreen. Wait at the kerb, but let people already out finish.
  if(bus.signal && w.travel<w.strip && !bus.reverse) {
    const {sin,cos}=poses[0]
    const ahead=-(j.x-bus.x)*sin-(j.z-bus.z)*cos
    const exit=((w.x-j.x)*cos-(w.z-j.z)*sin)*bus.signal
    if(ahead> -4 && ahead<23 && exit>3 && Math.abs(w.dx*sin+w.dz*cos)>.68 &&
       (bus.speed>.25 || ahead<13)) {
      w.blocked=true
      return
    }
  }
  for(let i=0;i<(w.crossing?3:9);i++){
    const p=poses[i],ds=Math.min(w.lengthToWalk-w.travel,i*.275*w.pace)
    const x=w.x+ds*w.dx-p.x,z=w.z+ds*w.dz-p.z
    if(Math.abs(x*p.cos-z*p.sin)<1.83 && Math.abs(x*p.sin+z*p.cos)<6.92){
      w.blocked=true
      return
    }
  }
}

// A queue can back up across a downstream crossing. Check the entire
// stripe, not only the closest lane, before leaving the kerb.
function occupied(w,v) {
  if(v.speed>1.1)return false
  const x=v.x-w.x,z=v.z-w.z
  const along=x*w.dx+z*w.dz,across=Math.abs(x*w.dz-z*w.dx)
  if(along<0 || along>w.lengthToWalk || across>5)return false
  const c=Math.abs(w.dx*Math.cos(v.yaw)-w.dz*Math.sin(v.yaw))
  const s=Math.sqrt(Math.max(0,1-c*c))
  return across<(c*v.length+s*v.width)*.5+.6
}

// Cars approaching a zebra yield only to the portion about to be occupied.
// The person waits for a driver too close to brake, for an obstructed exit
// or for the player's bus. No control input is ever applied to the player.
function negotiate(w,car) {
  const x=w.x-car.x,z=w.z-car.z
  if(x*x+z*z>38**2)return
  const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw)
  const ahead=-x*sin-z*cos,side=x*cos-z*sin
  const length=car.length*.5,width=car.width*.5
  const forward=-w.dx*sin-w.dz*cos,across=w.dx*cos-w.dz*sin
  const speed=car.speed
  // Do not reserve the next lane from behind a stationary obstruction.
  // Leave the nose of a queued vehicle room to clear the crossing.
  if((w.held>.5 || side*across>0) && Math.abs(side)>width+.49){
    if(side*across<0 && Math.abs(side)<width+2.7 && Math.abs(ahead)<length+.67)w.blocked=true
    if(!car.turn || side*across>0)return
  }
  // A vehicle yielding on a bend is no longer sweeping the whole arc.
  // Use its actual footprint until the pedestrian has cleared its nose.
  if(speed<.65 && x*x+z*z<9**2) {
    const step=Math.min(w.lengthToWalk-w.travel,1.58*w.pace)
    for(let i=0;i<=6;i++){
      const shift=i*step/6
      const a=ahead+shift*forward,s=Math.abs(side+shift*across)
      if(s<width+.32 && Math.abs(a)<length+.34){
        if(shift<1.1 || w.speed>0)w.blocked=true
        return
      }
      if(a>length+.33 && a<length+3.5 && s<width+1.3){
        car.footLimit=0
        return
      }
    }
  }
  if(x*x+z*z<21**2 && turningConflict(w,car))return
  // Predict when the walker enters this lane, not just the time the car
  // reaches the centre of the intersection. Include turning vehicles.
  const entry=Math.max(0,(Math.abs(side)-width-.52)/Math.max(.05,Math.abs(across)*w.pace))
  if(entry>3.5 || entry>0 && side*across>=0)return
  const gap=ahead-length-.57
  if(gap+2*length<-.86 && speed>=0)return
  const braking=speed*speed/9.1
  if(Math.abs(across)>.45 && gap>.08 && gap>=braking-.28 &&
    entry<Math.min(3.4,1.25+gap/Math.max(speed,2))) {
    const room=Math.max(0,gap-1.48)
    const cap=Math.min(Math.sqrt(7.8*room),room*1.45)
    car.footLimit=Math.min(car.footLimit??Infinity,cap)
    if(gap>braking+.22 || speed<.65)return
  }
  // Never step into a parked or passing vehicle. If it is behind us,
  // continue to the far kerb so a waiting lane can start moving again.
  if(side*across>0 && Math.abs(side)>width+.19)return
  for(let i=0;i<=8;i++){
    const t=i*.19
    if(Math.abs(side+t*w.pace*across)<width+.52 &&
       Math.abs(ahead+t*(w.pace*forward-speed))<length+.78) {
      w.blocked=true
      return
    }
  }
}

// Four corners. The two streams keep to opposite sides of the painted
// stripe. The walk continues round the next corner after mounting the kerb.
function leg(w,j,from) {
  const to=(from+w.sign+4)%4
  w.corner=to
  w.zebra=j.arms[w.sign===1?from:to]
  w.dx=(xSign[to]-xSign[from])*.5
  w.dz=(zSign[to]-zSign[from])*.5
  w.yawGoal=Math.atan2(-w.dx,-w.dz)
  w.half=w.dx?j.hx:j.hz
  w.lengthToWalk=2*(w.half+w.strip)
  w.travel=0
  w.blocked=false
  w.crossing=false
  w.following=w.waitForGap=false
  w.elapsed=w.held=0
  w.speed=0
  w.stepping=false
  w.y=.15
  w.x=j.x+xSign[from]*(j.hx+w.strip)
  w.z=j.z+zSign[from]*(j.hz+w.strip)
}

function advance(w,j,dt,time,bus) {
  turn(w,w.yawGoal,dt)
  w.elapsed+=dt
  const waiting=w.elapsed<w.pause || w.blocked || w.following || w.waitForGap
  w.held=w.blocked||w.following?w.held+dt:0
  const gap=w.lengthToWalk-w.travel
  const target=waiting?0:Math.min(w.pace,Math.sqrt(5*gap))
  w.speed+=Math.max(-dt*5.4,Math.min(dt*2.6,target-w.speed))
  let ds=Math.min(gap,w.speed*dt)
  if(ds>0 && distance2(w,bus)<70){
    const c=Math.cos(bus.yaw),s=Math.sin(bus.yaw)
    const x=w.x+ds*w.dx-bus.x,z=w.z+ds*w.dz-bus.z
    if(Math.abs(x*c-z*s)<1.7 && Math.abs(x*s+z*c)<6.54)ds=w.speed=0
  }
  w.stepping=ds>0
  w.stride=clamp(w.speed/.89)
  w.glance+=(Math.min(1,dt*4))*((waiting?.61*Math.sin(time*3.05+w.phase):0)-w.glance)
  if(!ds)return
  w.x+=w.dx*ds
  w.z+=w.dz*ds
  w.odometer+=ds
  w.travel+=ds
  const curb=Math.min(w.travel,w.lengthToWalk-w.travel)-w.strip
  w.crossing=w.zebra && curb>0
  if(w.zebra)w.y=.15-.138*clamp(.5+curb*2.2)
  if(ds>=gap) {
    leg(w,j,w.corner)
    w.pause=w.zebra?1.1+3.4*(.5+.5*Math.sin(time+w.phase)):.47
  }
}

export function districtWalkers(seed) {
  let state=(seed|0)^0x143e9d
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  let id=-10000
  function person(index) {
    const profile=looks[index%looks.length]
    return {walkerId:id--,profile,variant:variants[profile.model],type:'pedestrian',
      heightScale:.962+random()*.085,width:.52,length:.45,x:0,z:0,y:.15,yaw:0,
      speed:0,stepping:true,odometer:0,phase:random()*6.28,stride:1,glance:0,
      fall:null,damage:null,skid:null}
  }

  // Continuous distances around the block are functions of the clock.
  // The index interval on each visible segment gives us a small set of
  // candidates, without advancing thousands of individual distant walkers.
  const circuits=blocks.map(({paths,length,sign})=>{
    const count=Math.round(length/(14.25+random()*4.2))
    const spacing=length/count,pace=1.02+random()*.54
    const start=Math.floor(random()*looks.length)
    const people=Array.from({length:count},(_,i)=>{
      const w=person(start+7*i)
      w.bias=(random()-.5)*.83
      w.drift=(random()-.5)*.21
      return w
    })
    return {paths,spacing,sign,pace,count,people}
  })
  const corners=junctions.map((j,i)=>{
    const people=[]
    const n=5+Math.floor(random()*3)
    const start=Math.floor(random()*4)
    for(let k=0;k<n;k++){
      const w=person(i*5+k*7)
      w.sign=k%2?-1:1
      w.strip=2.19+w.sign*.52+(random()-.5)*.3
      w.pace=1.26+random()*.53
      w.home=(start+Math.ceil(k/2))%4
      w.lag=.26+random()*1.85+.53*Math.floor(k/2)
      people.push(w)
    }
    return {...j,people,awake:false,cars:[],age:0}
  })
  const visible=[],fallen=new Set(),near=[],vehicles=[]
  let timer=0
  function pavements(bus) {
    for(const {paths,spacing,sign,pace,count,people} of circuits){
      const elapsed=bus.time*pace
      const shift=elapsed*sign/spacing,at=Math.floor(shift),fraction=shift-at
      for(let i=0;i<paths.length;i++){
        const e=paths[i]
        if(bus.x<e.minX-range-2 || bus.x>e.maxX+range+2 ||
           bus.z<e.minZ-range-2 || bus.z>e.maxZ+range+2)continue
        // Search only the part of a long frontage inside the bus's range.
        const s=e.start+(bus.x-e.p.x)*e.p.dx+(bus.z-e.p.z)*e.p.dz
        const first=Math.floor(Math.max(e.start,s-range-2)/spacing)-1
        const last=Math.ceil(Math.min(e.end,s+range+2)/spacing)+1
        for(let a=first;a<last;a++){
          const w=people[((a-at)%count+count)%count]
          if(w.fall)continue
          const cycle=w.phase+bus.time*.51
          const drift=.42*Math.sin(cycle)
          const d=(a+fraction+.5+w.bias)*spacing+drift*sign
          if(d<e.start || d>=e.end)continue
          footPoint(w,paths,i,d,sign,w.drift+.055*Math.sin(elapsed*.71+w.phase))
          if(distance2(w,bus)>range**2)continue
          w.speed=pace+.2142*Math.cos(cycle)
          w.odometer=elapsed+w.phase+drift
          w.stepping=true
          visible.push(w)
        }
      }
    }
  }
  function step(bus,dt,actors,poses){
    for(const w of visible)if(w.fall)fallen.add(w)
    visible.length=near.length=0
    for(const w of fallen) {
      tumble(w,null,dt,bus)
      w.stepping=false
      w.speed=0
      if(w.fall.sleep && distance2(w,bus)>range**2){
        Object.assign(w,w.fall.resume)
        w.fall=w.skid=w.damage=null
        fallen.delete(w)
      }else visible.push(w)
    }
    pavements(bus)
    timer-=dt
    for(const j of corners) {
      if(distance2(j,bus)>idleAt**2){
        j.awake=false
        continue
      }
      if(!j.awake) {
        j.awake=true
        j.age=0
        timer=0
        for(const w of j.people) {
          if(w.fall)continue
          leg(w,j,w.home)
          w.pause=w.lag
          w.yaw=w.yawGoal
        }
      }
      j.age+=dt
      near.push(j)
    }
    // Rebuild short approach lists at 12 Hz. Physics, gait and collisions
    // continue at the simulation rate for every actor near the bus.
    if(timer<=0){
      timer=1/12
      for(const car of vehicles)car.footLimit=Infinity
      vehicles.length=0
      for(const j of near)j.cars.length=0
      if(near.length)for(const car of actors) {
        if(!car.id || car.fall || distance2(car,bus)>205**2)continue
        vehicles.push(car)
        for(const j of near)if(distance2(car,j)<56**2)j.cars.push(car)
      }
      for(const j of near)for(const w of j.people){
        w.blocked=false
        // Walk together when a break opens. Leave time between groups
        // for the waiting traffic to clear the stripes on both exits.
        const cycle=w.half<6?17:26
        w.waitForGap=w.zebra && w.travel===0 && j.age%cycle>4.5
        if(w.fall || !w.zebra || w.waitForGap || w.elapsed+.52<w.pause)continue
        if(w.travel<w.strip-.42 && j.cars.some(v=>occupied(w,v))) {
          w.blocked=true
          continue
        }
        watchBus(w,poses,bus,j)
        for(const car of j.cars)negotiate(w,car)
      }
    }
    for(const j of near)for(const w of j.people){
      if(w.fall)continue
      w.following=false
      for(const other of j.people) {
        if(other===w || other.fall || other.sign!==w.sign)continue
        const along=(other.x-w.x)*w.dx+(other.z-w.z)*w.dz
        if(along>0 && along<1.22 && distance2(w,other)<1.22**2)w.following=true
      }
      advance(w,j,dt,bus.time,bus)
      if(distance2(w,bus)<range**2)visible.push(w)
    }
    return visible
  }
  return {step,initial(bus){pavements(bus);return visible}}
}
