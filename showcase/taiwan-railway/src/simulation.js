import { clamp, grade, limits, signals, stations } from './route.js'

export const serviceBrake = .92
export const dwell = 12
export const tolerance = 5
const mass = 306000, power = 4800000, effort = 244000
const brake = (notch, rain) => (notch === -8 ? 1.23 : serviceBrake * -notch / 7) * (rain ? .88 : 1)
export const notchLabel = n => n === 0 ? 'N' : n === -8 ? 'EB' : (n < 0 ? 'B' : 'P') + Math.abs(n)
export const limitAt = s => limits.findLast(([p]) => p <= s)?.[1] ?? 50
export const formatTime = t => new Date((29400+Math.floor(t))*1000).toISOString().slice(11,19)
export function newTrip() {
  return {
    s:0, v:0, time:0, notch:0, direction:1, doors:1, open:true, wipers:false,
    headlights:true, acceleration:0, target:1, stopTime:0,
    assist:true, notchHoldUntil:0, departureRequested:false, penalty:0, excess:0, events:[], nextClear:null, phase:'ready',
    arrivals:[], message:'', expiry:0, intervention:false, warned:false, aspect:'green'
  }
}
export function signalAt(t,s) {
  if (s === 8428 || (s === 4108 && t.target === 1)) return 'red'
  // A preceding local occupies the block beyond the cape for a short interval.
  const held = t.nextClear === null || t.time < t.nextClear
  if (s === 2490 && held) return 'red'
  if ((s === 2160 && held) || (s === 3570 && t.target === 1) || s === 7750) return 'yellow'
  return 'green'
}
export const nextSignal = t => signals.find(s => s > t.s)
export function guidance(t,rain=false) {
  const station = stations[t.target]
  const distance = station.s-t.s
  const limit = limitAt(t.s)
  const next = limits.find(([p,v]) => p>t.s && v<limit)
  const sig = nextSignal(t)
  const aspect = signalAt(t,sig)
  const red = signals.find(s => s>t.s && signalAt(t,s)==='red')
  const b = (rain ? .56 : .65) + 9.81 * grade(t.s)
  const stopping = Math.abs(t.v)*1.1 + t.v*t.v/(2*b)
  let aim = limit-.85, reason = 'limit', metres = 0
  function constrain(dist,kmh,why) {
    const speed = Math.sqrt(Math.max(0,(kmh/3.6)**2 + 2*b*Math.max(0,dist-Math.max(0,t.v)*1.1)))*3.6
    if (speed < aim) { aim = speed; reason = why; metres = dist }
  }
  if (next) constrain(next[0]-t.s-3, next[1]-1.5, 'reduce')
  if (red) constrain(red-t.s-9,0,'red')
  constrain(distance,0,'stop')
  if (t.direction === -1) {
    aim = 12
    if (distance < 0) aim = Math.min(aim, Math.sqrt(-distance)*3)
    reason = 'reverse'
  }
  return {station,distance,limit,next,sig,aspect,aim,reason,metres,stopping,curveBrake:b}
}
export function notify(t,message,seconds=2.4) {
  t.message = message
  t.expiry = t.time + seconds
}
function setNotch(t,n) {
  if ((t.open || t.doors > 0) && n > 0) return notify(t,'closeFirst')
  if (!t.direction && n > 0) return notify(t,'neutral')
  if (t.notch !== n) {
    t.events.push(n < 0 ? 'brake' : 'click')
    t.notchHoldUntil = 0
  }
  t.expiry=0
  t.notch = n
}
export function command(t, action) {
  if (['done','failed','arrived'].includes(t.phase)) return
  const stopped = Math.abs(t.v) < .01
  if (['coast','down','brake','emergency','direction','door'].includes(action)) t.departureRequested=false
  switch (action) {
    case 'confirm':
      // Only queue a departure for a deliberate confirmation at a platform.
      // Manual doors, travel, a latched brake and the dwell timer stay independent.
      if(!stopped || t.phase==='depart')return
      if(t.open){
        command(t,'door')
        t.departureRequested=t.assist && t.phase==='depart' && t.notch===0 && t.direction===1
      } else if(Math.abs(t.s-stations[t.target].s)<=tolerance){
        command(t,'door')
      }
      break
    case 'up': setNotch(t,Math.min(5,t.notch+1)); break
    case 'down': setNotch(t,Math.max(-8,t.notch-1)); break
    case 'brake': if(t.notch!==-8)setNotch(t,Math.max(-7,Math.min(-1,t.notch-1))); break
    case 'coast': setNotch(t,0); break
    case 'emergency': setNotch(t,-8); break
    case 'horn': t.events.push('horn'); break
    case 'direction':
      if (!stopped || t.notch > 0) return notify(t,'stopFirst')
      t.direction = t.direction === -1 ? 1 : t.direction-1
      t.events.push('click')
      break
    case 'light': t.headlights = !t.headlights; t.events.push('click'); break
    case 'wiper': t.wipers = !t.wipers; t.events.push('click'); break
    case 'door':
      if (!stopped) return notify(t,'stopFirst')
      if (t.doors !== 0 && t.doors !== 1) return
      if (t.open) {
        if (t.phase === 'boarding' && t.time < t.stopTime+dwell) return notify(t,'boarding')
        t.expiry=0
        t.open = false
        t.events.push('closing')
        t.phase = 'depart'
      } else {
        const target = stations[t.target]
        const offset = t.s - target.s
        if (Math.abs(offset) > tolerance && Math.abs(t.s-stations[t.target-1].s) > tolerance) return notify(t,'offMark')
        t.expiry=0
        t.open = true
        t.notch = 0
        t.events.push('opening')
        if (Math.abs(offset) <= tolerance) {
          t.phase = 'boarding'
          t.stopTime = t.time
          const delta = t.time - target.due
          t.arrivals.push({offset,delta,time:t.time})
          t.penalty += Math.round(Math.abs(offset)*2 + Math.min(15,Math.max(0,Math.abs(delta)-10)*.19))
          t.events.push('arrive'+t.target)
          if (t.target === stations.length-1) t.phase = 'arrived'
        } else {
          t.phase = 'ready'
        }
      }
      break
  }
}
// Follow the braking curve with a discrete controller. Estimate the force
// needed to hold it, then use separate pick-up and release thresholds for
// each detent. The LCD, pressure gauge, motor sound and physics share n.
function assistedNotch(t,guide,rain,drag,motor) {
  const {aim,reason,curveBrake} = guide
  const speed = Math.abs(t.v)
  const error = speed*3.6 - aim
  const slowing = reason !== 'limit' && reason !== 'reverse'
  // The target includes 1.1 s of brake response. The corresponding
  // deceleration tapers as we approach the stopping point.
  const decel = slowing ? curveBrake*speed/(aim/3.6 + 1.1*curveBrake) : 0
  const desired = drag - decel - .26*(error + (slowing ? .15 : .75))
  const demand = desired / (desired > 0 ? motor/5 : brake(-1,rain))
  const previous = t.effective ?? 0
  const band = slowing ? .82 : 1.18
  const selected = Math.abs(previous-demand) < band ? previous : Math.round(demand)
  // Reassess ordinary changes at a human-scale cadence. Stronger driver
  // braking and an overspeed correction must never wait for this interval.
  const next = clamp(selected,-7,t.notch)
  if (next === previous) return previous
  if (t.time < t.notchHoldUntil && previous <= t.notch && (error < 0 || next > previous)) return previous
  t.notchHoldUntil = t.time + .4
  return next
}
export function tick(t,dt,rain=false) {
  if (['done','failed'].includes(t.phase)) return
  t.time += dt
  t.doors = clamp(t.doors + (t.open ? dt : -dt)/1.65)
  if (t.phase === 'arrived' && t.doors === 1) {
    t.phase = 'done'
    return
  }
  if (t.phase === 'depart' && !t.doors) {
    if (t.arrivals.length === t.target) {
      t.target++
      t.warned = false
    }
    t.phase = 'driving'
    t.events.push('ready')
    if(t.departureRequested && t.assist && t.notch===0 && t.direction===1) setNotch(t,5)
    t.departureRequested=false
  }
  if (t.nextClear === null && t.s > 2140) t.nextClear = t.time + 19

  const guide = guidance(t,rain)
  const {limit,distance,reason,aspect} = guide
  if (aspect !== t.aspect) {
    if (aspect !== 'green' || t.aspect === 'red') t.events.push('bell')
    t.aspect = aspect
  }
  if (!t.warned && distance < 770) {
    t.events.push('next'+t.target)
    t.warned = true
  }
  const speed = Math.abs(t.v)
  const overspeed = speed*3.6-limit
  if (overspeed>1) {
    t.excess += dt*(1+overspeed/5)
    if (t.excess >= 3) {
      t.penalty++
      t.events.push('warn')
      t.excess = 0
    }
  }
  const resistance = 3500 + 55*speed + 5.6*speed*speed
  const slope = 9.81 * grade(t.s-52)
  const motor = Math.min(effort, power/Math.max(1,speed)) / mass
  let n = t.notch
  if (t.assist && n>=-7 && !t.open && !t.doors) {
    const drag = resistance/mass + (t.direction === -1 ? -slope : slope)
    n = assistedNotch(t,guide,rain,drag,motor)
    if (speed < .28 && reason === 'stop' && distance < .9 && t.direction === 1) {
      t.notch = n = 0
      t.v = t.acceleration = 0
    }
  } else t.notchHoldUntil = 0
  t.intervention = n < t.notch
  t.effective = n === 0 ? 0 : n
  const drive = n > 0 ? t.direction * motor * n/5 : 0
  const sign = Math.sign(t.v || drive || 1)
  const decel = n < 0 ? brake(n,rain) : 0
  const acceleration = drive - slope - sign*(resistance/mass+decel)
  // Brake cylinder fill and motor current slew, with static holding brake.
  t.acceleration += clamp(acceleration-t.acceleration, -dt*(n===-8 ? 2.7 : 1.12),dt*.97)
  const was = t.s
  const v = t.v + t.acceleration*dt
  if (t.open || t.doors || (v*sign <= 0) || (speed<.002 && n<=0)) {
    t.v = t.acceleration = 0
  } else {
    t.v = clamp(v,-4.2,39)
    t.s += t.v*dt
  }
  if (t.s < stations[t.target-1].s-10 || t.s > stations[t.target].s+25) {
    t.phase = 'failed'
    t.message = 'missed'
  }
  const passed = signals.find(s => was<s && t.s>=s)
  if (passed && signalAt(t,passed)==='red') {
    t.phase = 'failed'
    t.message = 'danger'
  }
}
