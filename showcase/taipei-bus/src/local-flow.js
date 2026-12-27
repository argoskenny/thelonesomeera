import {VEHICLES} from './traffic-fleet.js'
import {slide} from './impacts.js'
import {tumble} from './tumble.js'
import {links} from './road-grid.js'
import {horizon} from './traffic-visibility.js'

// Lane centres are independent on each side of a block. This lets traffic
// come from a wide street, take a narrow lane and emerge at the far end.
const quarter=Math.PI/2
const forwardX=[1,0,-1,0],forwardZ=[0,1,0,-1]
function circuit(west,east,north,south,dir,[top,right,bottom,left]) {
  const x=west.x+left*dir,z=north.z+top*dir
  const w=east.x-x-right*dir,h=south.z-z-bottom*dir
  const narrow=[north,east,south,west].some(t=>t.kind==='lane')
  const radius=Math.max(5.4,(narrow?10.7:14)-dir*Math.max(top,right,bottom,left))
  const arc=quarter*radius
  const span=[w-2*radius,h-2*radius,w-2*radius,h-2*radius]
  const length=2*(span[0]+span[1])+4*arc
  const ox=[x+radius,x+w,x+w-radius,x],oz=[z,z+radius,z+h,z+h-radius]
  const widths=[top,right,bottom,left]
  const cars=[]
  function place(v) {
    let u=dir*v.d%length
    if(u<0)u+=length
    let i=0
    while(i<3 && u>span[i]+arc)u-=span[i++]+arc
    const bend=Math.max(0,(u-span[i])/radius)
    const s=bend?Math.sin(bend):0,c=bend?Math.cos(bend):1
    const along=Math.min(u,span[i])+radius*s,shift=radius*(1-c)
    const fx=forwardX[i],fz=forwardZ[i]
    const dx=dir*(fx*c-fz*s),dz=dir*(fz*c+fx*s)
    v.x=ox[i]+fx*along-fz*shift-dz*v.offset
    v.z=oz[i]+fz*along+fx*shift+dx*v.offset
    v.axis.sin=-dx
    v.axis.cos=-dz
    if(!v.skid && !v.fall) {
      v.lane=widths[i]
      const yaw=-quarter*(i+dir)-bend
      if(v.offset===0)v.yaw=yaw
      else v.yaw+=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw))*.1
      const gap=dir>0?span[i]-u:u
      v.turn=bend>0||gap<15?dir:0
    }
  }
  return {cars,length,place,narrow}
}

const avenue=['car','taxi','suv','hatch','van','car','taxi','suv','bus','car','hatch','scooter']
const alley=['scooter','hatch','car','taxi','delivery','car','scooter','suv','hatch','scooter']
const bikes=['scooter','delivery','scooter','scooter','delivery','scooter']

// Fixed neighbourhoods for conflict checks. Opposing lanes on parallel
// streets never search each other's queues. Time to contact determines
// right of way on unsignalled cross streets.
function crossings() {
  const bins=new Map(),near=[]
  const cell=(x,z)=>Math.floor(x/32)+128*Math.floor(z/32)
  function add(v) {
    const key=cell(v.x,v.z)
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(v)
  }
  return (bus,actors,lines)=>{
    for(const bin of bins.values())bin.length=0
    near.length=0
    for(const v of actors){
      v.limit=Infinity
      if((v.x-bus.x)**2+(v.z-bus.z)**2>185**2 || v.fall)continue
      add(v)
      near.push(v)
    }
    for(const line of lines)for(const v of line.cars) {
      if((v.x-bus.x)**2+(v.z-bus.z)**2>185**2 || v.fall)continue
      if(v.exit||v.entry||v.d>line.end-42||v.d<line.begin+42)add(v)
    }
    for(const v of near) {
      const fx=-v.axis.sin,fz=-v.axis.cos,key=cell(v.x,v.z)
      for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++) {
        const bin=bins.get(key+i+j)
        if(!bin)continue
        for(const b of bin) {
          if(b.axis?.cars===v.axis.cars)continue
          const x=b.x-v.x,z=b.z-v.z
          const ahead=x*fx+z*fz
          if(ahead<=0||ahead>30)continue
          const side=z*fx-x*fz
          const bx=-Math.sin(b.yaw),bz=-Math.cos(b.yaw)
          const along=fx*bx+fz*bz,across=fx*bz-fz*bx
          const half=.5*(v.width+b.width*Math.abs(along)+b.length*Math.abs(across))+.26
          let stop
          if(Math.abs(side)<half) {
            stop=ahead-.5*(v.length+b.length*Math.abs(along)+b.width*Math.abs(across))-1.35
            if(along>.985 && ahead>(-x*bx-z*bz)) {
              v.limit=Math.min(v.limit,Math.max(0,b.speed*.75+stop*.77))
              continue
            }
            if(along>.985 && !v.turn && !b.turn)continue
            if(along<-.88 && !v.turn)continue
            // If two queues meet in the box neither may permanently
            // claim the same metre of pavement. Clear the through runner
            // first and use a fixed tie break when both have stopped.
            if(b.speed<.45 && !b.fall && !b.skid &&
              (v.turn===0 && b.turn || !!v.turn===!!b.turn && v.id<b.id))continue
          } else {
            if(Math.abs(across)<.35 || side*across>=0 || b.speed<.35)continue
            const d=-side/across
            const cross=ahead+d*along
            if(cross<1||cross>30)continue
            const them=d/b.speed,us=cross/Math.max(1,v.speed)
            if(them>3.2 || Math.abs(us-them)>(v.length+b.length)*.5/Math.max(2,b.speed)+.82)continue
            if(them>us+.12 || Math.abs(them-us)<.12 && v.id<b.id)continue
            stop=cross-.5*(v.length+b.width)-1.55
          }
          v.limit=Math.min(v.limit,Math.sqrt(6.4*Math.max(0,stop)),Math.max(0,stop*1.4))
        }
      }
    }
  }
}

// Compare an approaching vehicle's path against the moving bus, including
// the front overhang swept through an unsignalled junction. Compute the bus
// envelope once per tick and only sample cars close enough to enter it.
export function busForecast() {
  const poses=Array.from({length:10},()=>({}))
  const probe={axis:{}}
  const junctions=[]
  function update(b,track) {
    // Where a side street joins a road without lights, yielding has to
    // happen at the near edge of the crossing, not beside the bus doors.
    junctions.length=0
    if(track) {
      const along=track.along(b.x,b.z)
      const dir=Math.cos(b.yaw-track.yaw)>0?1:-1
      for(const node of track.nodes){
        const gap=dir*(node.d-along)
        if(gap < -node.half-6.4 || gap>node.half+(b.speed>.4?Math.min(30,8+3.5*b.speed):5.8))continue
        const {x,z}=track.at(node.d)
        junctions.push({x,z,dx:track.dx*dir,dz:track.dz*dir,
          across:track.half,along:node.half,turn:b.signal,minor:node.half<6||track.half<6})
      }
    }
    const speed=b.reverse?-b.speed:b.speed
    const spin=-Math.tan(b.steer||0)*speed/6
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw)
    for(let i=0;i<poses.length;i++){
      const p=poses[i],t=i*.275,turn=spin*t
      p.sin=Math.sin(b.yaw+turn)
      p.cos=Math.cos(b.yaw+turn)
      const travel=turn?2*speed*Math.sin(turn*.5)/spin:speed*t
      p.x=b.x+3.2*(s-p.sin)-travel*Math.sin(b.yaw+turn*.5)
      p.z=b.z+3.2*(c-p.cos)-travel*Math.cos(b.yaw+turn*.5)
    }
  }
  function limit(v,desired,axis,curve) {
    if(!desired)return 0
    const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw)
    const p=poses[0],x=p.x-v.x,z=p.z-v.z
    if(x*x+z*z>62**2 || x*fx+z*fz<-5)return desired
    for(const j of junctions) {
      const parallel=fx*j.dx+fz*j.dz
      const along=(j.x-v.x)*fx+(j.z-v.z)*fz
      const side=Math.abs((j.x-v.x)*fz-(j.z-v.z)*fx)
      if((Math.abs(parallel)<.08 && side<j.along+.6) ||
         parallel<-.98 && side<j.across+.6 && (j.turn<0 || j.minor)) {
        // Leave the painted crossing free. Once the front axle is on it,
        // clear the turn rather than waiting in the pedestrians' path.
        const room=along-(parallel<-.98?j.along:j.across)-v.length*.5-4.94
        if(room>=v.speed*v.speed/11.8-.26 || (room>-.85 && v.speed<2.5))
          desired=Math.min(desired,Math.sqrt(6.5*Math.max(0,room)),Math.max(0,room*1.1))
      }
    }
    if(x*x+z*z>37**2)return desired
    const pace=Math.max(v.speed,Math.min(3.5,desired))
    const speed2=pace*pace
    probe.offset=v.offset
    probe.entry=probe.exit=null
    for(let i=1;i<poses.length;i++) {
      const q=poses[i],step=i*.275*pace
      let dx=fx,dz=fz,px=v.x+fx*step,pz=v.z+fz*step
      probe.d=v.d+step
      if(curve) {
        curve(probe)
        px=probe.x
        pz=probe.z
        dx=-probe.axis.sin
        dz=-probe.axis.cos
      } else if(probe.d>axis.end-14 || probe.d<axis.begin+14) {
        roundCorner(probe,axis,probe.d<axis.begin+14)
        px=probe.x
        pz=probe.z
        dx=-Math.sin(probe.yaw)
        dz=-Math.cos(probe.yaw)
      }
      const rx=q.x-px,rz=q.z-pz
      const ahead=rx*dx+rz*dz
      const dot=-(dx*q.sin+dz*q.cos)
      // Let a leading car clear the intersection; braking in front of a
      // faster bus would prolong the conflict.
      if(ahead<=0 || (dot>.9 && x*fx+z*fz<=0))continue
      const s=Math.abs(dx*q.cos-dz*q.sin),c=Math.abs(dot)
      if(Math.abs(rx*dz-rz*dx)>v.width*.5+1.34*c+6.12*s ||
         Math.abs(rx*q.cos-rz*q.sin)>1.34+(v.width*c+v.length*s)*.5 ||
         Math.abs(rx*q.sin+rz*q.cos)>6.12+(v.width*s+v.length*c)*.5)continue
      const space=step+ahead-(v.length*.5+6.12*c+1.34*s)-1.1
      if(space>speed2*.18+2.4)continue
      return Math.min(desired,Math.sqrt(6.6*Math.max(0,space)),Math.max(0,space))
    }
    return desired
  }
  return {update,limit,poses}
}

// Stop behind the player and allow a long bus to clear the crossing.
// Predict its entry into the lane, also when it is reversing.
function passBus(v,bus,speed,dt) {
  const x=bus.x-v.x,z=bus.z-v.z
  if(x*x+z*z>44**2)return speed
  const {sin,cos}=v.axis
  const ahead=-x*sin-z*cos
  const angle=bus.yaw-v.yaw
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
  const side=x*cos-z*sin
  // A turn signal on a slowing bus gives riders a chance to stay out of
  // the blind spot before the front wheels start to steer.
  const sign=Math.abs(bus.steer)>.12?Math.sign(bus.steer):bus.signal
  if(sign && Math.cos(angle)>.94 && bus.speed>.4 && bus.speed<6.5 &&
      ahead>4 && side*sign<0 && Math.abs(side)<5.6) {
    speed=Math.min(speed,Math.max(0,(ahead-8-v.length*.5)*.65+bus.speed*.45))
  }
  // On a narrow street a stopped bus can occupy part of the lane. Pass
  // along the centre line only if the whole width fits on our own side.
  const half=1.35*c+6.1*s+v.width/2+.06
  if(!v.turn && s<.075 && bus.speed<.7 && ahead<30 && ahead>-11 &&
    v.lane+side+v.offset>(v.lane<2.1?3.2:7.9)){
    const space=side+v.offset-half-.14
    if(v.lane+space>v.width*.5+.16 && space<0 && Math.abs(side)<half+1.4) {
      v.offset+=Math.max(-dt*1.2,Math.min(dt*1.2,space-v.offset))
      speed=Math.min(speed,4.48)
    }
  }
  if(ahead<=0)return speed
  const across=bus.speed*(bus.reverse?1:-1)*Math.sin(angle)
  const gap=ahead-6*c-1.28*s-v.length/2-1.75
  if(Math.abs(side)>half) {
    if(Math.abs(across)<.5 || across*side>0)return speed
    const arrive=gap/Math.max(v.speed,1)
    if(arrive>3.2 || Math.abs(side+across*arrive)>half+v.length*.5)return speed
  }
  return Math.min(speed,Math.sqrt(Math.max(0,6.8*gap)),Math.max(0,gap*.85))
}

// A lead car can remain in view after the old traffic recycling point.
// Join a real cross street, using concentric quarter-circles for each lane.
// Route choices are made at actual junctions, not at a camera distance.
const paths=new Map()
export function continuation(x,z,dx,dz,prefer=1) {
  const key=[Math.round(x),Math.round(z),dx,dz,prefer].join('/')
  if(paths.has(key))return paths.get(key)
  for(const road of links) {
    if(road.kind!=='ring'||Math.abs(road.across(x,z))>.01||road.dx*dx+road.dz*dz)continue
    const s=road.along(x,z)
    if(s<-.01 || s>road.length+.01)continue
    for(const turn of [prefer,-prefer]) {
      const tx=-turn*dz,tz=turn*dx
      const length=tx*road.dx+tz*road.dz>0?road.length-s:s
      if(length<80)continue
      const result={x,z,dx,dz,tx,tz,turn,length}
      paths.set(key,result)
      return result
    }
  }
  throw Error('Unconnected approach '+key)
}

export function roundCorner(v,axis,entering=false) {
  // Trace the upstream bend backwards to feed a street when the bus is
  // watching the normal recycling point. Position and tangent stay continuous.
  const sign=entering?-1:1
  const lane=sign*v.offset
  // Inside lanes lead left, kerb lanes right. Sweeping every lane to
  // the right would cut straight across a bus waiting at the give-way.
  const path=entering ? (v.entry??={route:v.offset>6?axis.inRight:axis.prev,entry:-axis.begin-14}) :
    (v.exit??={route:v.offset<6 && axis.left?axis.left:axis.next,entry:axis.end-14})
  const {x,z,dx,dz,tx,tz,turn,length}=path.route
  const r=14-lane*turn
  const s=sign*v.d-path.entry
  if(s>=length-28+r*Math.PI/2) {
    path.route=continuation(x+tx*length,z+tz*length,tx,tz)
    path.entry+=length-28+r*Math.PI/2
    return roundCorner(v,axis,entering)
  }
  const angle=Math.min(Math.PI/2,Math.max(0,s/r))
  const forward=Math.sin(angle),right=Math.cos(angle)
  const straight=Math.max(0,s-r*Math.PI/2)
  const a=-14+r*forward,b=lane*turn+r*(1-right)+straight
  path.x=v.x=x+dx*a+tx*b
  path.z=v.z=z+dz*a+tz*b
  path.sin=-sign*(dx*right+tx*forward)
  path.cos=-sign*(dz*right+tz*forward)
  path.yaw=Math.atan2(path.sin,path.cos)
  if(!v.skid&&!v.fall) {
    v.yaw=path.yaw
    v.turn=straight>0?0:sign*turn
  }
}

export function localFlow(seed,variations) {
  // Keep the route's original random stream independent of district traffic.
  let state=(seed|0)^0x53ecb1
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const [north,south,west,east,left,right,top,lane12,lane36,lane58,spine]=links
  const actors=[],routes=[]
  const yieldAt=crossings()
  function pair(w,e,n,s,offsets,spacing,speed,kinds) {
    for(const dir of [-1,1]) {
      const route=circuit(w,e,n,s,dir,offsets)
      const {cars,length,place}=route
      routes.push(route)
      const count=Math.round(length/spacing),stride=length/count
      const start=random(),order=Math.floor(random()*kinds.length)
      for(let i=0;i<count;i++) {
        const type=kinds[(order+i)%kinds.length]
        const {w:width,l}=VEHICLES[type],models=variations[type]
        const variant=models[Math.floor(random()*models.length)]
        const cruise=speed*(.965+random()*.07)
        const v={id:10000+actors.length,type,width,length:l,small:width<1,variant,
          x:0,z:0,yaw:0,home:0,offset:0,d:stride*(i+start+.32*(random()-.5)),
          start:-Infinity,end:Infinity,speed:cruise,cruise,odometer:random()*20,
          axis:{cars,branch:route.narrow,sin:0,cos:1,place},lag:0,limit:Infinity,
          braking:false,fall:null,skid:null,damage:null}
        cars.push(v)
        actors.push(v)
        place(v)
      }
      route.stride=stride
    }
  }
  // Outside lanes, a scooter stream and faster inner traffic. Reserve the
  // kerb lane by the T junctions for vehicles turning out of the district.
  pair(west,east,north,south,[1.75,1.75,1.75,1.75],47,10.5,avenue)
  pair(west,east,north,south,[5.25,5.25,5.25,5.25],39,8.8,avenue)
  pair(west,east,north,south,[3.48,3.48,3.48,3.48],51,9.5,bikes)
  // Distinct tracks even on shared stretches. Numbered lanes feed the
  // surrounding boulevards in both directions.
  pair(left,right,top,lane58,[1.75,1.75,1.98,1.75],31,6.9,alley)
  pair(left,right,lane12,lane36,[1.98,5.25,1.98,5.25],29,6.1,alley)
  pair(left,spine,top,south,[5.25,1.95,8.65,8.65],34,6.7,alley)
  pair(spine,right,top,south,[3.47,3.47,8.65,4.25],37,6.4,bikes)

  let clock=0,tick=0
  function step(bus,dt,lines,forecast) {
    clock-=dt
    if(clock<=0) {
      yieldAt(bus,actors,lines)
      clock=.1
    }
    tick++
    for(const {cars,length,place,stride,narrow} of routes) {
      for(let i=0;i<cars.length;i++) {
        const v=cars[i]
        // Full physics for every visible vehicle and every accident. Beyond
        // the fade horizon integrate elapsed time in staggered groups.
        const dist=(v.x-bus.x)**2+(v.z-bus.z)**2
        v.lag+=dt
        if(!v.skid && !v.fall && dist>(horizon+16)**2 && (v.id+tick)%8 && v.lag<.14)continue
        const delta=v.lag
        v.lag=0
        if(v.fall) {
          tumble(v,v.axis,delta,bus)
          v.x=v.fall.origin.x
          v.z=v.fall.origin.z
          if(v.fall.sleep && dist>113**2) {
            v.skid=v.fall=v.damage=null
            v.offset=0
            place(v)
          }
          continue
        }
        if(v.skid)slide(v,v.axis,bus.time,delta)
        else {
          const wrap=i===cars.length-1
          const lead=cars[wrap?0:i+1]
          const distance=lead.d-v.d+(wrap?length:0)
          const gap=distance-(v.length+lead.length)*.5-1.85
          // After a queue disperses, gently redistribute into open space.
          let speed=v.cruise+Math.max(-1.05,Math.min(1.35,(distance-stride)*.05))
          speed=Math.min(speed,v.limit,v.footLimit??Infinity,Math.max(0,gap*.8))
          if(v.turn)speed=Math.min(speed,narrow?4.35:6.1)
          if(v.offset)v.offset=Math.abs(v.offset)<.01?0:v.offset*Math.exp(-delta*.7)
          if(dist<62**2) {
            speed=passBus(v,bus,speed,delta)
            speed=forecast.limit(v,speed,null,place)
          }
          v.braking=speed<v.speed-.35 || speed<.3
          v.speed+=Math.max(-delta*6.5,Math.min(delta*2.1,speed-v.speed))
          const advance=Math.min(Math.max(0,gap),delta*v.speed)
          v.d+=advance
          v.odometer+=advance
        }
        place(v)
      }
    }
  }
  return {actors,step}
}
