// All distances measure arc length along the same centre line used by the renderer.
export const LANE = 1.82
export const cadence = speed => 7.86+speed*.59
export const LIMIT = 45
export const DOOR = {parking:3.34,offset:.62,x:.928,z:.843,width:1.133,angle:1.24}
export const STOPS = [354, 752, 868]
export const TURNS = [[146, 34, 1.27], [277, 36, -1.43], [435, 32, -.98], [592, 38, 1.38], [778, 36, -1.15]]
export const district = s => s < 160 ? 0 : s < 304 ? 1 : s < 452 ? 2 : s < 610 ? 3 : 4
export const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
export const curbWidth = s => 4.52-.48*smooth((s-296)/16)+1.04*smooth((s-444)/16)-.56*smooth((s-602)/16)

// Negative Z is forward. Integrating circular bends keeps the pavement width
// and lane spacing exact, even on the inside of a corner.
export function track(s, lateral = 0) {
  let x = 0, z = 0, yaw = 0, start = 0
  for (const [at, length, bend] of TURNS) {
    if (s <= at) break
    x -= (at - start) * Math.sin(yaw)
    z -= (at - start) * Math.cos(yaw)
    const next = yaw + bend * clamp((s - at) / length)
    x += (Math.cos(next) - Math.cos(yaw)) * length / bend
    z -= (Math.sin(next) - Math.sin(yaw)) * length / bend
    yaw = next
    start = Math.min(s, at + length)
  }
  return {
    x: x - (s - start) * Math.sin(yaw) + lateral * Math.cos(yaw),
    z: z - (s - start) * Math.cos(yaw) - lateral * Math.sin(yaw),
    yaw
  }
}

// Leave the approach to each collection stop clear. Pairs at the same
// distance block different lanes, and short combinations follow single rows.
const encounters = [
  [33,'works',0], [45,'cycle',0], [56,'door',1], [56,'crates',-1],
  [78,'scooter',0], [89,'dog',0], [99,'cat',-1], [120,'duck',0],
  [131,'crates',1], [142,'uncle',1], [156,'dog',0], [171,'cycle',-1], [171,'stall',1],
  [182,'duck',0], [194,'cart',0], [194,'crates',-1], [211,'runner',1],
  [220,'crates',1], [230,'aunt',0], [249,'works',-1], [249,'stall',1],
  [259,'duck',0], [268,'dog',0], [289,'uncle',-1], [289,'works',1],
  [310,'door',1], [327,'works',0], [327,'crates',1],

  [386,'scooter',-1], [395,'duck',0], [405,'runner',0], [423,'cat',1],
  [434,'dog',0], [445,'duck',0], [456,'crates',1], [467,'door',-1],
  [484,'uncle',0], [501,'aunt',1], [512,'dog',0], [522,'cart',1], [522,'works',-1],
  [541,'cycle',0], [541,'stall',1], [562,'scooter',1], [573,'duck',0],
  [583,'dog',-1], [594,'cycle',0], [605,'works',0], [622,'door',1],
  [641,'runner',-1], [659,'duck',0], [680,'uncle',0], [690,'crates',-1],
  [699,'cat',1], [716,'cart',-1], [716,'works',0], [729,'duck',0],

  [782,'scooter',0], [793,'dog',0], [801,'runner',1], [818,'aunt',-1],
  [828,'crates',-1], [837,'works',0]
]
const clearance={dog:.59,cat:.34,works:.66,crates:.48}
const halfWidth = { cart: .93, door: .85, aunt: 1.18, duck: 4, cat: .56, dog: .77, works: .95, cycle: .96, crates: .95, scooter: 1.04, stall: .8 }
export function obstacles(night) {
  const pattern = [...encounters]
  if (night > 1) pattern.push([99,'works',1],[211,'stall',-1],[405,'cart',-1],[583,'works',1],[641,'stall',0])
  if (night > 2) pattern.push([67,'cycle',1],[310,'stall',-1],[553,'cycle',-1],[622,'works',0],[782,'stall',1])
  const mirror=night%2?1:-1
  return pattern.sort((a,b) => a[0]-b[0]).map(([s,type,column],i) => {
    const lane=column*mirror
    let dir=(i+night)%2?-1:1
    // Enter from the near curb. Centre-lane traffic sharing a row starts
    // on the side opposite the other obstacle, including on mirrored nights.
    if(lane&&['aunt','dog','cat','scooter','cycle'].includes(type))dir=lane
    if(!lane){
      const paired=pattern.find(([at,,side])=>at===s&&side)
      if(paired)dir=-paired[2]*mirror
      else if(type==='cycle')dir=mirror
    }
    return {s,type,lane,dir,half:halfWidth[type]??.62,low:type in clearance,passed:false,sounded:false}
  })
}

// The rear sill follows this line. Aim the cab at the route six metres
// farther on so its nose follows the curve instead of sweeping the curb.
const detours = [
  [33,-1], [327,-1],
  [605,-1], [622,-1,3], [641,1,2], [716,1], [837,1]
]
export const needsClearCurb = s => detours.some(([at])=>Math.abs(at-s)<14)
const curbTraffic=obstacles(3)
export function parkingAllowed(s,halfLength=.6) {
  return !needsClearCurb(s) && !curbTraffic.some(o=>{
    // A seated child is easy to miss behind a row of parked scooters.
    const clearance=o.type==='cycle'?3.55:o.type==='door'?2.6:['cart','runner','uncle'].includes(o.type)?4.92:1.23
    return Math.abs(s-o.s)<clearance+halfLength
  })
}

export function truckOffset(s,night) {
  let shift=0
  for(const [at,side,from=1] of detours) {
    if(night<from)continue
    const edge = smooth((16.5-Math.abs(s-at))/11.5)
    shift+=side*edge
  }
  return clamp(shift,-1,1)*2.53*(night%2?1:-1)
}

export function truckPose(s,night) {
  const rear=track(s,truckOffset(s,night))
  const cab=track(s+6,truckOffset(s+6,night))
  rear.yaw=Math.atan2(rear.x-cab.x,rear.z-cab.z)
  return rear
}

// Crossing traffic waits outside the swept width, including the rear step.
// Clearance controls the start of a crossing, not the instant of impact.
function easedMax(a,b,width=.42) {
  const t=clamp(1-Math.abs(a-b)/width)
  return Math.max(a,b)+width*.25*t*t
}
export function pose(o, distance, truck=Infinity) {
  const d = o.s - distance
  let x = o.lane * LANE, ahead = d, turn = 0
  if(o.type==='aunt'){
    // Bound the speed of the entire crossing, including the release from
    // behind the truck. Ease into a normal walk once the leash is clear.
    const walk=x*o.dir+d*.158
    const safe=2.655-(truck-o.s-1.1)*.25
    x=-o.dir*easedMax(-3.56,-easedMax(walk,safe,.16))
    turn=-o.dir*Math.PI/2
  } else if(o.type==='dog'||o.type==='cat'){
    const cat=o.type==='cat'
    const chase=x*o.dir+d*(cat?.296:.318)
    const safe=(cat?2.16:2.38)-(truck-o.s-1.04)*.46
    x=-o.dir*easedMax(-4.07,-easedMax(chase,safe))
    turn=-o.dir*Math.PI/2
  } else if(o.type==='cycle'){
    // Wait on the road side of the kerb. Ease into the crossing only
    // behind the rear step. The lane is the intercept, not the spawn.
    const kerb=curbWidth(o.s)-.81
    const intercept=x*o.dir+d*.31
    const clearance=2.66-(truck-o.s-1.22)*.63
    const crossing=easedMax(intercept,clearance,.32)
    x=-o.dir*easedMax(-kerb,-crossing,.64)
    turn=-o.dir*Math.PI/2
  } else if(o.type==='scooter'){
    const free=smooth((truck-o.s-1.34)/6)
    const origin=clamp(x + o.dir*d*.33,-4.38,4.38)
    x=origin+o.dir*Math.max(0,3.37-origin*o.dir)*(1-free)
    turn=-o.dir*Math.PI/2
  } else if(['uncle','cart','runner'].includes(o.type)){
    const k=o.type==='uncle'?.52:o.type==='cart'?.13:-.38
    ahead=d+4.2*Math.tanh(d*k/4.2)
    const side=o.lane||o.dir
    const waiting=side*(o.type==='cart'?2.44:2.31)
    const merge=smooth((truck-distance-ahead-2.05)/5.9)
    x=waiting+(x-waiting)*merge
    // Turn toward the chosen lane while merging, straighten once aligned.
    const yaw=Math.atan((waiting-o.lane*LANE)*merge*(1-merge)*1.3)
    turn=o.type==='runner'?Math.PI+yaw:-yaw
  } else if(o.type==='door'){
    const open=smooth((17-d)/6)*smooth((truck-o.s-1.15)/3.5)
    const angle=DOOR.angle*open
    const hinge=o.lane*(DOOR.parking-DOOR.x)
    const edge=hinge-o.lane*DOOR.width*Math.sin(angle)
    const pivot=d+o.lane*(DOOR.z-DOOR.offset)
    const end=pivot-o.lane*DOOR.width*Math.cos(angle)
    return {x:edge,ahead,turn:o.lane>0?Math.PI:0,s:o.s-o.lane*DOOR.offset,angle,hinge,pivot,end}
  } else if(o.lane) x=2.56*o.lane
  return { x, ahead, turn, s: distance + ahead }
}

export const gateLift = clearance => 2.56*(1-smooth((clearance-1.04)/3.8))

export function overlaps(o, state) {
  const p = pose(o, state.s, state.truck)
  if(o.type==='door'){
    // Closest point on the swinging door segment, using the same origin
    // and handedness as the rendered driver-side panel.
    const dx=p.x-p.hinge,ds=p.end-p.pivot
    const k=clamp(((state.x-p.hinge)*dx-p.pivot*ds)/(dx*dx+ds*ds))
    return Math.hypot(state.x-p.hinge-k*dx,p.pivot+k*ds)<.4
  }
  if(o.type==='duck' && gateLift(state.truck-o.s)>.78)return false
  if (Math.abs(p.x - state.x) > o.half) return false
  if (Math.abs(p.ahead) > (o.type === 'cart' ? .88 : .48)) return false
  if (o.low && state.height > clearance[o.type]) return false
  return o.type !== 'duck' || state.slide < .56
}

// Prefer the threatened lane, and never direct the player into the other
// obstacle in a pair. A clear lane needs no corrective arrow.
export function approach(g){
  const next=g.hazards.find(o=>!o.passed&&o.s>g.s+.45&&o.s-g.s<Math.max(12,g.speed*1.82))
  if(!next)return null
  const row=g.hazards.filter(o=>o.s===next.s)
  const threat=row.find(o=>o.lane===g.lane||o.type==='duck')
  if(!threat)return {obstacle:next,icon:'',action:false}
  if(threat.type==='duck')return {obstacle:threat,icon:'↓',action:true}
  if(threat.low)return {obstacle:threat,icon:'↑',action:true}
  const open=lane=>Math.abs(lane)<=1&&!row.some(o=>o.lane===lane)
  const left=open(g.lane-1),right=open(g.lane+1)
  const icon=left&&right?'↔':left?'←':right?'→':g.lane>0?'⇇':'⇉'
  return {obstacle:threat,icon,action:false}
}

// Use the original night numbers for traffic, detours and the capped speed curve.
const routes = [1, 5, 7]
export const LAST_NIGHT = routes.length

export function newGame(night = 1) {
  const route=routes[night-1]
  if(!route)throw new RangeError('Unknown night')
  return {
    night, route, level: Math.min(5, route - 1), mode: 'run', time: 0, finishTime: 0,
    s: 0, truck: 18, truckSpeed: 7, stop: 0, hold: 0, speed: 5, stamina: 100,
    lane: 0, x: 0, vx: 0, height: 0, vy: 0, slide: 0, skid: 0, phase: 0, boost: false,
    tired: false, hit: 0, hits: 0, bags: 2, aiming: false, aim: 0, aimTime: 0,
    flight: null, wait: 0, misses: 0, events: [], hazards: obstacles(route), area: 0
  }
}

export function act(g, key) {
  if (g.mode !== 'run' || g.flight) return
  if (g.aiming) {
    if (key === 'jump' || key === 'throw') {
      g.flight = { t: 0, aim: g.aim, good: Math.abs(g.aim) <= tolerance(g), hand: g.bags === 2 ? 1 : -1 }
      g.aiming = false
      g.events.push('throw')
    }
    return
  }
  if (key === 'left' || key === 'right') {
    g.lane = clamp(g.lane + (key === 'left' ? -1 : 1), -1, 1)
  } else if (key === 'jump' && g.height === 0 && g.slide < .15) {
    g.vy = 6.5
    g.events.push('jump')
  } else if (key === 'slide') {
    if (g.height > .01) g.vy = -9
    g.skid = .76
  }
}
export const tolerance = g => .60 - .04 * g.level
export const aimLimit = g => 7.8 - .53 * g.level

function leave(g) {
  g.wait = 0
  g.aiming = false
  g.hold = 0
  g.stop++
  g.truckSpeed = 3
  g.events.push('leave')
}
function end(g, mode) {
  g.mode = mode
  g.finishTime = g.time
  g.aiming = false
  g.events.push(mode)
}

function drive(g, dt) {
  if (g.hold > 0) {
    g.hold += dt
    if (g.wait > 0) {
      g.wait -= dt
      if (g.wait <= 0) leave(g)
      return
    }
    if (g.hold >= aimLimit(g) && !g.flight) {
      if (g.stop === STOPS.length - 1) end(g, 'lost')
      else { g.events.push('missedStop'); leave(g) }
    }
    return
  }
  const remaining = STOPS[g.stop] - g.truck
  let cruise = 8.29 + .225*g.level + Math.sin(g.time * .77) * .64
  // Short collections at side streets, followed by a burst of acceleration.
  for (const mark of [95,222,492,662]) {
    const d = g.truck - mark
    if (d > -9 && d < 0) cruise *= .53
    if (d >= 0 && d < 19) cruise += 2.75
  }
  if (g.truck - g.s < 12) cruise += 1.15
  if (g.truck - g.s > 31) cruise -= .14
  if (g.truck - STOPS[g.stop-1] < 23) cruise = 11.6
  g.truckSpeed += (Math.min(cruise, Math.max(1.5, remaining * .99)) - g.truckSpeed) * dt * 3.1
  g.truck += g.truckSpeed * dt
  if (g.truck >= STOPS[g.stop]) {
    g.truck = STOPS[g.stop]
    g.truckSpeed = 0
    g.hold = dt
    g.events.push('park')
  }
}

function aim(g, dt) {
  if (g.flight) {
    const shot = g.flight
    shot.t += dt
    if (shot.t >= .69) {
      g.flight = null
      if (shot.good) {
        g.bags--
        g.events.push('basket')
        if (g.bags === 0) end(g, 'won')
        else if (g.stop === 0) g.wait = .48
      } else {
        g.events.push('miss')
        g.misses++
      }
    }
  } else if (g.hold && g.truck - g.s <= 6.05 && !g.wait) {
    if (!g.aiming) {
      g.aiming = true
      g.aimTime = 0
      g.events.push('aim')
    }
    g.aimTime += dt
    g.aim = 1.24 * Math.cos(g.aimTime * (2.68 + g.level * .32))
  }
}

// Integrate at 120 Hz to keep narrow hazards and thrown bags independent of FPS.
export function tick(g, sprint, dt) {
  g.time += dt
  if (g.mode !== 'run') {
    g.truck += dt * (g.mode === 'lost' ? 12 : 2)
    g.speed *= Math.exp(-dt * 7)
    return
  }
  drive(g, dt)
  if (g.mode !== 'run') return
  g.hit = Math.max(0, g.hit - dt)
  const gap = g.truck - g.s
  const collecting = g.hold && gap < 13
  if (collecting) g.lane = 0
  g.boost = sprint && !g.tired && !collecting && g.hit < .79 && gap > 8.4
  // Backing off after exhaustion recovers more quickly than holding Shift.
  const recovery=g.tired&&sprint?4.2:9
  g.stamina = clamp(g.stamina + (g.boost ? -23 : recovery) * dt, 0, 100)
  if (!g.stamina) g.tired = true
  if (g.stamina > 17) g.tired = false
  let pace = 7.42 + g.level * .15 + (g.boost ? 3.32 : 0)
  if (g.hit > .17) pace *= .132 + .868*smooth((1.42 - g.hit)/1.25)
  g.speed += (pace - g.speed) * (1 - Math.exp(-dt*6))
  // Reserve reaction time behind the tail lift even on a sustained sprint.
  const following=5.98+5.42*smooth((STOPS[g.stop]-g.truck)/16)
  const closing=g.truckSpeed+Math.max(0,gap-following)*2.8
  g.speed=Math.min(g.speed,closing,Math.max(0,(gap-5.98)/dt))
  g.s += g.speed * dt
  g.phase += dt * Math.min(1,g.speed * .55) * cadence(g.speed)
  g.vx += (g.lane*LANE - g.x) * 278 * dt
  g.vx *= Math.exp(-dt * 27)
  g.x += g.vx * dt
  g.vy -= 18.4 * dt
  g.height = Math.max(0, g.height + g.vy*dt)
  if (!g.height) g.vy = 0
  g.skid = Math.max(0, g.skid - dt)
  g.slide = clamp(g.slide + dt * (g.skid > .12 && g.height < .1 ? 9 : -7))
  const area = district(g.s)
  if (area !== g.area) { g.area = area; g.events.push('area') }
  for (const o of g.hazards) {
    if (o.passed || o.s - g.s > 26) continue
    if (o.s - g.s < 14 && !o.sounded) {
      o.sounded = true
      if (o.type === 'scooter' || o.type === 'uncle') g.events.push('engine')
    }
    if (pose(o,g.s,g.truck).ahead < -.95) o.passed = true
    if (!g.hit && overlaps(o, g)) {
      o.passed = true
      g.hit = 1.42
      g.hits++
      g.speed *= .16
      g.vx = g.x < 0 ? 4 : -4
      g.events.push(g.hits % 3 ? 'stumble' : 'split')
    }
  }
  aim(g, dt)
  if (g.truck - g.s > LIMIT) end(g, 'lost')
}
