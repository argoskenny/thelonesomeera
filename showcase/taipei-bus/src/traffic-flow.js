// All lane distances increase in the direction of travel, including the
// opposing carriageway. A rightward offset always points towards the kerb.
import {localFlow,continuation,roundCorner,busForecast} from './local-flow.js'
import {districtWalkers} from './district-walkers.js'
import {streetAt} from './road-grid.js'
import { horizon, recycleClearance } from './traffic-visibility.js'
import { VEHICLES } from './traffic-fleet.js'
import { tumble } from './tumble.js'
import { slide } from './impacts.js'
import { roads, stops, point, lightAt } from './route.js'

const kinds = {
  inner: ['car', 'car', 'suv', 'hatch', 'taxi', 'car'],
  middle: ['taxi', 'taxi', 'car', 'suv', 'bus', 'van', 'hatch', 'car'],
  outside: ['taxi', 'bus', 'van', 'taxi', 'car'],
  small: ['scooter', 'delivery', 'scooter', 'scooter', 'scooter'],
  edge: ['bike', 'scooter', 'delivery', 'scooter']
}
const variations = {
  scooter: [0, 1, 6, 9, 11], delivery: [0, 2], car: [0, 2, 5],
  taxi: [0, 4], suv: [0, 4], hatch: [0, 2], van: [0, 1], bus: [0, 7],
  bike: [0], pedestrian: [0, 1, 2, 3, 14, 17, 19]
}
const sqr = n => n * n
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const footGap = .86, corner = 14.3

function lane(x, z, yaw, min, max, crosses, shelters, branch) {
  const track=streetAt({x,z,yaw})
  const s=track.along(x,z)
  const end=Math.cos(yaw-track.yaw)>0 ? track.length-s:s
  const begin=end-track.length
  const sin=Math.round(Math.sin(yaw)),cos=Math.round(Math.cos(yaw))
  return {
    begin,end,prev:continuation(x-begin*sin,z-begin*cos,sin,cos),
    inRight:continuation(x-begin*sin,z-begin*cos,sin,cos,-1),
    next:continuation(x-end*sin,z-end*cos,-sin,-cos),
    left:continuation(x-end*sin,z-end*cos,-sin,-cos,-1),
    x, z, yaw, min, max, crosses, shelters, branch, cars: [],
    sin,cos
  }
}

function locate(axis, v) {
  v.x = axis.x + axis.cos * v.offset - axis.sin * v.d
  v.z = axis.z - axis.sin * v.offset - axis.cos * v.d
}

function project(axis, p) {
  const x = p.x - axis.x, z = p.z - axis.z
  return {d: -x * axis.sin - z * axis.cos, offset: x * axis.cos - z * axis.sin}
}

// Front and rear overhang are important for stopped buses and vehicles
// waiting to overtake on the inside of the bend.
function playerFootprint(axis, p) {
  const {d, offset} = project(axis, p)
  const sin = Math.abs(Math.sin(p.yaw - axis.yaw)), cos = Math.abs(Math.cos(p.yaw - axis.yaw))
  return {d, offset, length: 12*cos+2.5*sin, width: 2.5*cos+12*sin,
    speed: p.speed * Math.cos(p.yaw - axis.yaw), player: true}
}

export function createFlow(seed = Math.random() * 2147483647, title=false) {
  let counter = 0
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = arr => arr[Math.floor(random() * arr.length)]
  const lines = [], walkers = [], intersections = []
  const local=localFlow(seed,variations),forecast=busForecast()
  const footpaths=districtWalkers(seed)
  let extraId=20000,frame=0,walkCount=0
  function vehicle(axis, d, offset, group) {
    const type = pick(kinds[group])
    const {w: width, l: length, v, a} = VEHICLES[type]
    const cruise = v * (.98 + random()*.52)
    const small = width < 1
    const actor = {
      axis:null,exit:null,entry:null,skid:null,damage:null,fall:null,
      id: ++counter, start:axis.min, end:axis.max, d, offset, width, length, type, variant: pick(variations[type]),
      cruise, small, speed: cruise*.74, acceleration: a*(.83+random()*.41),
      headway: small ? .41 + random()*.36 : .74 + random()*.52,
      yaw: axis.yaw, turn: 0, braking: false, home: offset, target: offset,
      waitUntil: 0, changeAt: random()*12, odometer: random()*3, served: -Infinity
    }
    if (axis.cars.some(other => Math.abs(other.offset-offset)<(other.width+width)*.5+.05 &&
      Math.abs(other.d-d)<(other.length+length)*.5+.85)) return
    locate(axis, actor)
    axis.cars.push(actor)
    return actor
  }
  function populate(axis) {
    const spacing = axis.branch ? [45, 47, 72, 48] : [37, 42, 78, 35, 42, 69]
    const lanes = [1.75, 5.25, 8.68, 3.49, 6.91, 9.84]
    const groups = ['inner', 'middle', 'outside', 'small', 'small', 'edge']
    spacing.forEach((gap, i) => {
      for (let d = axis.min + gap*random(); d < axis.max; d += (.62+random()*.81)*gap) {
        if (axis.crosses.some(c => Math.abs(d-c.d) < 20)) continue
        if (axis.shelters.some(s => Math.abs(d-s) < 30) && lanes[i] > 7) continue
        vehicle(axis, d, lanes[i], groups[i])
      }
    })
    axis.capacity=axis.cars.length+(axis.branch?16:20)
    axis.feedAt=axis.sleep=0
    axis.phase=lines.length%6
    lines.push(axis)
  }

  for (let r=0; r<roads.length; r++) {
    const road = roads[r]
    const shelters = stops.filter(p => p.road === r).map(p => p.s)
    const signals = road.cross.map(s => {
      const center = point(r, s)
      let junction = intersections.find(j => sqr(j.x-center.x)+sqr(j.z-center.z) < 1)
      if (!junction) {
        junction = {...center, r, s, axes: [], occupied: []}
        intersections.push(junction)
      }
      const lamp = { r, s, d: s, delay: 0, junction }
      junction.axes.push(lamp)
      return lamp
    })
    for (const sign of [1, -1]) {
      const axis = lane(road.x, road.z, road.yaw + (sign<0 ? Math.PI : 0),
        sign>0 ? road.min : -road.max, sign>0 ? road.max : -road.min,
        signals.map(c => ({...c, d: c.s*sign})).sort((a,b) => a.d-b.d),
        sign>0 ? shelters : [], false)
      populate(axis)
      if(title && r===1 && sign===-1) {
        // Stage the opening shot once, before the first frame. The bus is
        // parked in the middle lane and the camera is beside the kerb.
        // Keep a continuous scooter lane between them, cars on the inside.
        axis.cars=axis.cars.filter(v=>v.home===1.75 || v.home===6.91)
        for(const v of axis.cars) {
          if(v.small) {
            v.titleRider=true
            v.offset=v.home=v.target=7.44
            locate(axis,v)
          }
          v.changeAt=Infinity
        }
      }
      const first = walkers.length
      for (let d = axis.min; d<axis.max; d+= 6 + random()*15) {
        const {w: width, l: length} = VEHICLES.pedestrian
        const at = axis.crosses.find(c => Math.abs(c.d-d)<corner)
        walkers.push({axis, d:at?at.d-corner:d, type:'pedestrian', width, length, variant: pick(variations.pedestrian),
          sidewalk: 12.12 + random()*.48, speed: .88+random()*.75, yaw: axis.yaw, odometer: random()})
      }
      // Keep each sidewalk in cyclic order. Several walkers may spawn at the
      // same light or reach it together, so space the queue before frame one.
      for (let i=walkers.length-1; i>=first; i--) {
        const v = walkers[i]
        v.leader = walkers[i+1] || walkers[first]
        const wrap = i===walkers.length-1 ? axis.max-axis.min : 0
        v.d = Math.min(v.d,v.leader.d+wrap-footGap)
        v.offset = v.sidewalk
        locate(axis,v)
      }
    }
  }
  for (const j of intersections) {
    const road = roads[j.r]
    // An intersection between route avenues already has two live approaches.
    if (j.axes.length === 1) {
      for (const sign of [-1,1]) {
        populate(lane(j.x, j.z, road.yaw + sign*Math.PI/2, -95, 95,
          [{r:j.r, s:j.s, d:0, delay:21, junction:j}], [], true))
      }
    }
    for (const {r, s} of j.axes) {
      for (const side of [-1,1]) {
        for (let k=0; k<3; k++) {
          const direction = k===1 ? -1 : 1
          const axis = roads[r]
          const p = point(r, s+12.5*side + (k-1)*.85)
          walkers.push({
            type:'pedestrian', width:.54, length:.46, variant:pick(variations.pedestrian),
            ...p, origin:p, r, s, walkSign:direction, offset:-11.75*direction,
            yaw:axis.yaw-direction*Math.PI/2, delay:random()*6, speed:0, odometer:0,
            pace: 1.43+random()*.48, rush:random()<.2
          })
        }
      }
    }
  }

  function canMerge(axis, v, dest, player) {
    const left = Math.min(dest,v.offset)-v.width*.5-.19
    const right = Math.max(dest,v.offset)+v.width*.5+.19
    function blocks(b) {
      const gap = b.d-v.d
      if (b === v || Math.abs(gap) > 26) return false
      const dist = (b.length+v.length)*.5 + 1.3 + Math.max(0, (gap>0 ? v.speed - b.speed : b.speed - v.speed)*1.1)
      return Math.abs(gap) < dist && Math.max(b.offset,b.target??b.offset)+b.width/2 > left &&
        Math.min(b.offset,b.target??b.offset)-b.width/2 < right
    }
    return !blocks(player) && !axis.cars.some(blocks)
  }

  function decide(axis, v, player, time, horn) {
    const pending = axis.shelters.find(s => s>v.d-3 && s>v.served)
    if (v.pullIn != null) {
      if (v.d > v.pullIn+.1 || v.waitUntil>0 && time >= v.waitUntil) {
        v.pullIn = null
        v.waitUntil = 0
        v.changeAt = time+.5
      } else if (v.waitUntil && horn && player.d<v.d && player.d>v.d-23) {
        v.waitUntil = Math.min(time+.62,v.waitUntil)
      }
      return
    }
    if (time < v.changeAt || v.offset !== v.target) return
    if (pending != null && pending-v.d < 48 && pending-v.d > 18) {
      v.served = pending
      if (v.home>=5 && (v.type === 'bus' || (v.type==='van' && random()<.25) ||
        (v.type==='taxi' && random()<.30))) {
        const dest = v.type === 'van' ? 7.55 : 8.81
        if (canMerge(axis,v,dest,player)) {
          v.target = dest
          v.pullIn = pending + (v.type === 'taxi' ? -10 : v.type === 'van' ? 2 : -4)
          return
        }
      }
    }
    if (axis.crosses.some(c => Math.abs(c.d-v.d)<27)) return
    let dest = v.home
    const behind = player.d-v.d
    if (v.small && v.home>6 && behind>5 && behind<30 && !axis.branch) {
      // Filter on the right only when there is clearance to the kerb and doors.
      dest = player.offset+player.width/2 < 9.08 && !player.open ? 9.84 : 6.91
    } else if (v.type==='delivery' && random()<.54) {
      dest = v.offset>7 ? 6.91 : v.offset<5 ? 6.91 : pick([3.49,9.84])
    } else if (!v.small && v.speed < 1 && v.offset>7) {
      dest = 5.25
    } else if (v.type==='taxi' && v.home===5.25 && random()<.10 &&
      canMerge(axis,v,8.85,player) && !axis.crosses.some(c => Math.abs(c.d-v.d-31)<28)) {
      // Short layover for street hails between shelters.
      dest = 8.85
      v.pullIn = v.d+31
    }
    if (dest!==v.offset && canMerge(axis,v,dest,player)) v.target = dest
    v.changeAt = time+(v.small ? 1.1+random()*2.8 : 4+random()*9)
  }

  function position(axis,v,extended) {
    if(v.d<axis.begin+14)roundCorner(v,axis,true)
    else {
      v.entry=null
      if(extended && v.d>axis.end-14)roundCorner(v,axis)
      else locate(axis,v)
    }
  }

  // An observer near an upstream recycling point used to prevent *all*
  // new traffic on that street. Feed it around the previous corner when
  // that entrance is visible. Never recycle in either collision envelope.
  function entrance(axis,player,offset) {
    const start=axis.begin+14
    return Math.abs(player.d-start)<156 && Math.abs(player.offset-offset)<52 ? start-124:start
  }

  // Traffic released together by a green light can leave an entire block
  // empty one cycle later. Feed only long gaps on streets around the player.
  // Each line has a hard ceiling, and borrowed cars leave on the far bend.
  function feed(axis,player,time) {
    if(axis.cars.length>=axis.capacity || time<axis.feedAt || Math.abs(player.offset)>245 ||
        player.d<axis.begin-86 || player.d>axis.end+86)return
    axis.feedAt=time+.38
    const i=Math.floor(random()*4)
    const lane=[1.75,3.49,5.25,6.91][i]
    const source=entrance(axis,player,lane)
    if(axis.cars.some(v=>Math.abs(v.d-source)<22))return
    const v=vehicle(axis,source,lane,['inner','small','middle','small'][i])
    if(!v)return
    v.id=++extraId
    v.extra=true
    v.start=source
    v.end=axis.end-9
    position(axis,v,true)
    actors.push(v)
    axis.feedAt=time+1.5
  }
  function replenish(axis,v,player,free) {
    if(v.extra) {
      v.retire=true
      return false
    }
    let source=axis.min
    if(free) {
      source=entrance(axis,player,v.home)
      for(const car of axis.cars) {
        if(car===v || Math.abs(car.offset-v.home)>(v.width+car.width)*.5+.3)continue
        if(Math.abs(car.d-source)<(car.length+v.length)*.5+7)return false
      }
    } else if(Math.abs(player.d-source)<=recycleClearance ||
      axis.cars.some(car=>car!==v && car.d-source<=11))return false
    v.start=v.d=source
    v.end=free?axis.end-9:axis.max
    v.entry=v.exit=v.skid=v.fall=v.damage=null
    if(free) {
      v.yaw=axis.yaw
      v.pullIn=null
      v.waitUntil=0
    }
    v.offset=v.target=v.home
    v.served=-Infinity
    v.speed=v.cruise*.74
    return true
  }

  function advance(axis, player, v, time, dt, horn, stateRef, free) {
    // Keep the timetabled streams and their seeded recycling stable when
    // nobody is following a vehicle onto the extended road.
    const path=v.exit||v.entry
    const extension=path || free || (player.d>axis.max-12 && Math.abs(player.offset)<50)
    if(free) {
      if(v.start===axis.min)v.start=axis.begin+14
      if(v.end===axis.max)v.end=axis.end-9
      if(player.d>axis.end-156 && Math.abs(player.offset)<82 && v.d<axis.end-36)v.end=axis.end+45
    } else if(!path)v.end=axis.max
    const turning=path || extension && v.d>axis.end-14
    if(v.fall) {
      tumble(v,path ? {...path,cars:axis.cars}:axis,dt,stateRef)
      if(path){v.x=v.fall.origin.x;v.z=v.fall.origin.z}
      else locate(axis,v)
      if(v.fall.sleep && (stateRef.x-v.x)**2+(stateRef.z-v.z)**2>105**2 &&
         replenish(axis,v,player,free))position(axis,v,extension)
      return
    }
    if (v.skid) {
      slide(v,path ? {...path,cars:axis.cars}:axis,time,dt)
      position(axis,v,extension)
      return
    }
    if(!turning)decide(axis,v,player,time,horn)
    const change = v.target-v.offset
    const lateral = clamp(change, -dt*(v.small?1.8:1.3), dt*(v.small?1.8:1.3))
    const offset = v.offset+lateral
    const nose = v.d+v.length*.5
    let room = Infinity, limit = v.cruise, lateralClear = true
    function follow(b) {
      if (b===v || b.d-v.d>63 || b.d-v.d < -10) return
      const clear = (v.width+b.width)*.5 + (b.player?.19:.095)
      const newGap = Math.abs(b.offset-offset)
      const gap = b.d-nose-b.length*.5
      if (newGap<clear && gap<.65 && b.d-v.d>-(b.length+v.length)*.5-.7 &&
          newGap<Math.abs(b.offset-v.offset)) lateralClear = false
      if (b.d<=v.d || Math.abs(b.offset-v.offset)>=clear && newGap>=clear) return
      const space = gap-(b.player?1.9:v.small?.61:1.24)
      const speed = Math.max(0,b.speed)
      room = Math.min(room,space)
      limit = Math.min(limit, Math.sqrt(Math.max(0,speed*speed+6.9*(space-v.headway*v.speed*.61))),
        Math.max(0, speed*.65+space/v.headway))
    }
    if(path) {
      const local=playerFootprint(path,stateRef)
      local.d+=v.d
      local.offset+=v.offset
      follow(local)
    } else follow(player)
    for (const b of axis.cars) follow(b)
    const obstacle = gap => {
      room = Math.min(room,gap)
      limit = Math.min(limit,Math.sqrt(6.4*Math.max(0,gap-.12)))
    }
    if(extension) {
      if(path ? v.turn : v.d>axis.end-31)limit=Math.min(limit,4.7)
    } else if(v.d>axis.max)obstacle(axis.end-nose-16)
    for (const c of axis.crosses) {
      const d = c.d-nose
      if (d < -15 || d>61) continue
      const stop = d-(v.small ? 16.05 : 20.1)
      if (stop>=-.2 && (c.color==='red' || c.color==='yellow' && stop > v.speed*v.speed/7.8)) {
        obstacle(stop)
        break
      }
      if (d>10.8) {
        // Check the far kerb before entering, leaving the crossing clear in a queue.
        if (room<d+11+v.length && stop>=0 && limit<4) obstacle(stop)
        for (const b of c.junction.occupied) {
          if (b.axis===axis || b.axis?.cos===axis.cos && b.axis?.sin===axis.sin) continue
          const here = project(axis,b)
          if (b.type==='pedestrian') {
            if (b.speed>0 && here.d>nose && Math.abs(here.offset-v.offset)<v.width*.5+2)
              obstacle(here.d-nose-1.15)
          } else if (Math.abs(here.offset-v.offset)<b.length*.5+v.width*.5+1.7 &&
            here.d-nose>b.width*.5 && Math.abs(b.axis?.cos)!==Math.abs(axis.cos)) {
            obstacle(here.d-nose-b.width*.5-1.5)
          }
        }
      }
    }
    if (v.pullIn!=null) {
      obstacle(v.pullIn-v.d)
      if (v.d>=v.pullIn-.2 && !v.waitUntil)
        v.waitUntil = time + (v.type==='bus' ? 5 : v.type==='van' ? 6 : 2.5) + random()*2.8
    }
    if(free && (path || v.d>axis.end-50 || v.d<axis.begin+50))limit=forecast.limit(v,limit,axis)
    if(free && v.footLimit!=null)limit=Math.min(limit,v.footLimit)
    const prev = v.speed
    v.speed = Math.max(0, prev+clamp(limit-prev, -dt*5.6,dt*v.acceleration))
    const travel = Math.max(0,Math.min(room,v.speed*dt))
    if (travel < v.speed*dt-.001) v.speed = travel/dt
    v.odometer+=travel
    v.d+=travel
    const steer = lateralClear ? clamp(lateral,-travel*.48,travel*.48) : 0
    v.offset = Math.abs(change-steer)<.001 ? v.target : v.offset+steer
    v.turn = v.waitUntil ? 2 : Math.abs(change)>.02 ? Math.sign(change) : 0
    v.braking = v.speed < .25 || prev-v.speed>dt*.76
    const angle = travel>.0001 ? -Math.atan2(steer,travel) : 0
    v.yaw += (axis.yaw + angle-v.yaw) * Math.min(1,dt*6)
    if(v.d>v.end && (path ? (v.x-stateRef.x)**2+(v.z-stateRef.z)**2>(recycleClearance+1)**2 :
       Math.abs(player.d-v.d)>recycleClearance))replenish(axis,v,player,free)
    position(axis,v,extension)
  }

  function walk(v, dt, time, player) {
    if(v.fall) {
      tumble(v,null,dt,player)
      v.stepping=false
      v.speed=0
      // Resume the crossing cycle off-camera. Avoid leaving a permanent
      // obstacle when a free driver returns to this junction later.
      if(v.fall.sleep && Math.hypot(player.x-v.x,player.z-v.z)>105) {
        Object.assign(v,v.fall.resume)
        v.fall=v.skid=v.damage=null
      }
      return
    }
    if (v.axis) {
      const crossing = v.axis.crosses.find(c => Math.abs(c.d-v.d)<corner+5)
      const distance = crossing ? crossing.d-v.d : Infinity
      const pace = Math.abs(distance)<=corner ? 1.83 : v.speed
      let space = v.leader.d-v.d
      if (space<0) space+=v.axis.max-v.axis.min
      let travel = Math.min(pace*dt, Math.max(0,space-footGap))
      if (crossing && distance>=corner-.001 &&
          (crossing.color!=='green' || crossing.remaining<15)) {
        travel = Math.min(travel, Math.max(0,distance-corner))
      }
      v.odom = travel
      v.d += v.odom
      if (v.d>v.axis.max) v.d-=v.axis.max-v.axis.min
      // Walk inside the tree strip, passing behind the shelter and benches.
      let path=v.sidewalk
      for (const s of v.axis.shelters) {
        const u=clamp((11-Math.abs(v.d-s+3.7))/4,0,1)
        path+=(13.83-path)*u*u*(3-2*u)
      }
      const t=clamp((corner+5-Math.abs(distance))/5,0,1)
      v.offset=path+(13.99-path)*t*t*(3-2*t)
      locate(v.axis,v)
      v.y = crossing && Math.abs(crossing.d-v.d)<10.45 ? .01 : .15
    } else {
      const {color,remaining} = lightAt(v.r,v.s,time)
      if (!v.speed && color==='red' && remaining<=21-v.delay && remaining>=(v.rush?8:13)) {
        v.speed = Math.max(v.pace,23.6/(remaining-.75))
      }
      v.odom = v.speed*dt
      const axis = roads[v.r]
      const step = v.offset+v.walkSign*v.odom
      const x = v.origin.x+step*Math.cos(axis.yaw), z=v.origin.z-step*Math.sin(axis.yaw)
      const dx=x-player.x, dz=z-player.z
      if (Math.abs(dx*Math.cos(player.yaw)-dz*Math.sin(player.yaw)) < 1.69 &&
          Math.abs(dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw)) < 6.55) {
        v.odom=0
      } else {
        v.offset=step
        v.x=x
        v.z=z
      }
      if (v.offset*v.walkSign>=11.75) {
        v.speed=0
        v.walkSign*=-1
        v.yaw = axis.yaw-v.walkSign*Math.PI/2
        v.delay=1+random()*6
        v.rush=random()<.25
      }
      v.y = Math.abs(v.offset)<10.5 ? .012 : .15
    }
    v.odometer+=v.odom
    v.stepping = v.odom>0
  }
  const actors=[...lines.flatMap(axis => axis.cars), ...walkers,...local.actors]
  function step(state, dt) {
    frame++
    // Reuse the moving street population as an active suffix. Vehicle
    // feeds may grow or shrink the permanent prefix during this tick.
    actors.length-=walkCount
    const track=streetAt(state)
    forecast.update(state,track)
    const residents=footpaths.step(state,dt,actors,forecast.poses)
    local.step(state,dt,lines,forecast)
    const free=state.free || !title && track && (track.kind!=='avenue' ||
      track.along(state.x,state.z)<80 || track.along(state.x,state.z)>track.length-80)
    const time = state.time
    for (const j of intersections) j.occupied.length=0
    for (const axis of lines) {
      for (const c of axis.crosses) {
        const phase = lightAt(c.r,c.s,time+c.delay)
        c.color=phase.color
        c.remaining=phase.remaining
        for (const v of axis.cars) {
          if (Math.abs(v.d-c.d)<13+v.length/2) {
            v.axis=axis
            c.junction.occupied.push(v)
          }
        }
      }
    }
    for (const v of walkers) {
      walk(v,dt,time,state)
      if (!v.axis && v.speed>0) {
        const junction = intersections.find(j => Math.abs(v.x-j.x)<15 && Math.abs(v.z-j.z)<15)
        junction?.occupied.push(v)
      }
    }
    for (const axis of lines) {
      // A whole distant stream can share a slower clock. Sort and follow
      // at full rate before any car (including turning ones) comes in view.
      axis.sleep+=dt
      if(free && (frame+axis.phase)%6 && axis.sleep<.1 &&
         !axis.cars.some(v=>v.fall || v.skid || sqr(v.x-state.x)+sqr(v.z-state.z)<sqr(horizon+18)))continue
      const elapsed=axis.sleep
      axis.sleep=0
      const player = playerFootprint(axis,state)
      player.open = state.front>.1 || state.rear>.1
      if(free)feed(axis,player,state.time)
      axis.cars.sort((a,b) => b.d-a.d)
      for(let i=0;i<axis.cars.length;i++){
        const v=axis.cars[i]
        advance(axis,player,v,time,elapsed,state.horn,state,free)
        if(v.retire) {
          axis.cars.splice(i--,1)
          actors.splice(actors.indexOf(v),1)
        }
      }
    }
    walkCount=residents.length
    for(const person of residents)actors.push(person)
  }
  walkers.forEach((v,i)=>{
    v.walkerId=-1-i
    // Two wardrobe variants share a base scan. Avoid identical commuters
    // crossing side by side without changing the traffic random stream.
    if(v.origin && v.variant===14) v.variant=20
    if(v.origin && [walkers[i-1],walkers[i-2]].some(o=>
      o?.origin && Math.abs(o.x-v.x)+Math.abs(o.z-v.z)<1.9 && v.variant===o.variant))
      v.variant=v.variant===2?3:2
  })
  function prime(bus){
    if(walkCount)return
    const people=footpaths.initial(bus)
    walkCount=people.length
    for(const person of people)actors.push(person)
  }
  return {step,actors,prime}
}
