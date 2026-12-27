import {eject} from './tumble.js'
// Metres, kg, seconds. The local forward axis is -Z. The AI controller yields
// to a short rigid-body slide, then takes back the vehicle at its new position.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const mass = {car:1450, suv:1940, hatch:1220, taxi:1550, van:2330,
  bus:10500, truck:5800, bike:95, pedestrian:73, delivery:228, scooter:202, moto:266, retro:192, electric:176}
export const shiftPay = 1200
export const impactCost = [2400,4800,9000]
export const fineStep = 1000
export const crashLimit = 20

function radius(nx,nz,c,s,w,l) {
  return Math.abs(nx*c-nz*s)*w + Math.abs(nx*s+nz*c)*l
}

// Four separating axes. Contact is the centre of the common interval along
// the tangent, so a corner hit produces torque while a centred hit does not.
export function contact(b,v) {
  const dx=v.x-b.x, dz=v.z-b.z
  if (dx*dx+dz*dz>(6.3+v.length*.51+v.width*.5)**2) return null
  const c=Math.cos(b.yaw), s=Math.sin(b.yaw), h=Math.cos(v.yaw), k=Math.sin(v.yaw)
  const w=v.width*.5, l=v.length*.5
  let depth=Infinity, x=0, z=0
  for (const [u,t] of [[c,-s],[s,c],[h,-k],[k,h]]) {
    const d=dx*u+dz*t
    const overlap=radius(u,t,c,s,1.216,5.96)+radius(u,t,h,k,w,l)-Math.abs(d)
    if (overlap<=0) return null
    if (overlap<depth) {
      depth=overlap
      x=d<0?-u:u
      z=d<0?-t:t
    }
  }
  const t=z*dx-x*dz
  const a=radius(z,-x,c,s,1.216,5.96), r=radius(z,-x,h,k,w,l)
  const lever=(Math.max(-a,t-r)+Math.min(a,t+r))*.5
  return {x,z,depth,lever,otherLever:lever-t}
}

// Project the common contact interval back onto each local hull. Store
// positions and the outward normal in that vehicle's frame so dents travel
// with the vehicle when the AI recovers, turns or swaps detail levels.
function scar(car,nx,nz,t,w,l,amount) {
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw)
  const u=nx*c-nz*s,v=nx*s+nz*c
  const d=Math.abs(u)*w+Math.abs(v)*l
  return {x:clamp(u*d+v*t,-w,w),z:clamp(v*d-u*t,-l,l),angle:Math.atan2(u,v),amount}
}

export function resolveImpact(b,v,hit,yawRate) {
  const {x,z,depth,lever,otherLever}=hit
  const mb=11300+68*b.riders, mv=mass[v.type] || 1550
  const ib=mb*(12**2+2.5**2)/12, iv=mv*(v.length**2+v.width**2)/12
  const s=Math.sin(b.yaw), c=Math.cos(b.yaw)
  const forward=(b.reverse?1:-1)*(s*x+c*z), side=x*c-z*s
  const vx=v.skid?.vx ?? -(v.speed||0)*Math.sin(v.yaw)
  const vz=v.skid?.vz ?? -(v.speed||0)*Math.cos(v.yaw)
  const approaching=b.speed*forward+b.drift*side-(yawRate+b.spin)*lever
    -vx*x-vz*z+(v.skid?.spin||0)*otherLever
  // A low restitution coefficient absorbs energy in the deformable bodywork.
  const impulse=1.12*Math.max(0,approaching)/(1/mb+1/mv+lever**2/ib+otherLever**2/iv)
  const shift=(depth+.024)*mv/(mb+mv)
  const kick=depth+.024-shift
  b.x-=x*shift
  b.z-=z*shift
  b.drift=clamp(b.drift-side*impulse/mb,-2.3,2.3)
  b.spin=clamp(b.spin+lever*impulse/ib,-.43,.43)
  const speed=b.speed-forward*impulse/mb
  b.speed=Math.max(0,speed)
  b.rebound+=Math.min(0,speed)
  const strength=clamp(Math.max(approaching,.18*Math.abs(b.speed))/12,.09,1)
  const first=!v.skid
  if (first || impulse>0) {
    const old=v.skid
    const ax=vx+impulse*x/mv, az=vz+impulse*z/mv
    const scale=Math.min(1,(v.small?6:14)/Math.max(.01,Math.hypot(ax,az)))
    v.skid={
      vx:ax*scale, vz:az*scale, dx:(old?.dx||0)+kick*x, dz:(old?.dz||0)+kick*z,
      spin:clamp((old?.spin||0)-otherLever*impulse/iv,-1.75,1.75),
      strength:Math.max(old?.strength||0,strength), start:old?.start??b.time,
      until:Math.max(old?.until||0,b.time+1.6+strength*2),
      roll:side*strength, pitch:forward*strength
    }
  } else {
    v.skid.dx+=kick*x
    v.skid.dz+=kick*z
  }
  const scooter=['scooter','delivery','moto','retro','electric'].includes(v.type)
  const pedestrian=v.type==='pedestrian',cycle=v.type==='bike'
  // A person has no road controller to recover from a slide. A glancing
  // nudge tips them over at pavement height, only a hard hit adds lift.
  if(!v.fall && (pedestrian || ((scooter||cycle) && approaching>(cycle?.92:1.45)))) {
    // The road AI speed cap no longer applies once the chassis is airborne.
    v.skid.vx=vx+impulse*x/mv
    v.skid.vz=vz+impulse*z/mv
    v.fall=eject(v,b,{x,y:0,z},approaching,clamp(otherLever*impulse/iv,-4.1,4.1))
  }
  if(first || strength>(v.damage?.amount||0)) {
    v.damage=scar(v,-x,-z,-otherLever,v.width*.5,v.length*.5,strength)
    const mark=scar(b,x,z,lever,1.216,5.96,strength*(pedestrian?.12:cycle?.47:scooter?.72:1))
    const nearby=b.damage.find(d=>Math.hypot(d.x-mark.x,d.z-mark.z)<.58)
    if(nearby) {
      if(nearby.amount<mark.amount) Object.assign(nearby,mark)
    } else {
      b.damage.unshift(mark)
      b.damage.length=Math.min(b.damage.length,4)
    }
  }
  b.aligning=false
  if (first) {
    b.pitch-=forward*strength*.044
    b.roll+=side*strength*.039
  }
  const reach=radius(x,z,c,s,1.216,5.96)
  const strike={x:b.x+x*reach+z*lever,z:b.z+z*reach-x*lever,nx:x,nz:z,
    vx:b.speed*s*(b.reverse?1:-1),vz:b.speed*c*(b.reverse?1:-1)}
  return {speed:Math.max(0,approaching),strength,side,forward,actor:v.id??v.walkerId,
    ejected:!!v.fall,strike}
}

// Project the post-impact velocity back into the actor's own road frame.
// Friction slows both longitudinal and lateral slip on the wet pavement.
export function slide(v,axis,time,dt) {
  const k=v.skid
  const dx=k.dx+k.vx*dt, dz=k.dz+k.vz*dt
  k.dx=k.dz=0
  const step=-dx*axis.sin-dz*axis.cos, lateral=dx*axis.cos-dz*axis.sin
  let move=step, edge=axis.branch?10.4:10.47
  const offset=clamp(v.offset+lateral,-edge+v.width/2,edge-v.width/2)
  for (const other of axis.cars) {
    if (other===v || Math.abs(other.offset-offset)>(other.width+v.width)*.5) continue
    const gap=(other.d-v.d)*Math.sign(step)
    if (gap>0) move=Math.sign(step)*Math.min(Math.abs(move),Math.max(0,gap-(v.length+other.length)*.5-.08))
  }
  v.d+=move
  v.offset=offset
  v.odometer+=move
  v.yaw+=k.spin*dt
  k.spin*=Math.exp(-3.7*dt)
  const speed=Math.hypot(k.vx,k.vz)
  const decay=move!==step?0:Math.max(0,1-dt*(5.3/Math.max(.01,speed)+.72))
  k.vx*=decay
  k.vz*=decay
  v.speed=speed*decay
  v.braking=true
  v.turn=2
  if (time>k.until) {
    v.skid=null
    v.target=v.home
    v.waitUntil=0
    v.pullIn=null
  }
}
