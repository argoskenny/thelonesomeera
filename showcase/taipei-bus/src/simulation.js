import { contact, resolveImpact, shiftPay, impactCost, fineStep, crashLimit } from './impacts.js'
import { roads, stops, point, project, lightAt } from './route.js'
import {onPavement,streetAt} from './road-grid.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const approach = (x, to, step) => x + clamp(to-x, -step, step)
const ease = (x, to, rate, dt) => x + (to-x) * (1-Math.exp(-rate*dt))
export const angle = a => Math.atan2(Math.sin(a), Math.cos(a))
const axle = 3.2
const wheelbase = 6
const counts = { boarded: 0, exited: 0, alighting: 0, boardProgress: 0, boardReady: 0, exitProgress: 0, arrived: false, bell: false, signalled: false, announced: false,
  autoDoors:false, closeAt:0, signalStage:'' }

export function initial() {
  return {
    ...point(0, stops[0].s-4.67, 8.94), yaw: 0, road: 0,
    speed: 0, steer: 0, brake: 0, accel: 0, power: 0, pitch: 0, roll: 0,
    frontRead:-1,rearRead:-1,
    time: 0, distance: 0, stop: 0, ...counts, riders: 0, total: 0,
    signal: 0, blink: false, hand: true, departure:false, front: 0, rear: 0, openF: false, openG: false,
    wipers: false, horn: false, view: 0, assist: true, aligning: false,
    drift: 0, spin: 0, rebound: 0, emergency: 0, incident: null, damage: [], tickets: [], free:false, reverse:false,
    pay: shiftPay, fineBalance: 0,
    visits: [], comfort: 100, violations: 0, crashes: 0, revoked: false, curbRelease: 0, recoverUntil:0,
    harsh: false, speeding: 0, next: '', done: false, en: false, note: '', until: 0,
  }
}

export function navigation(b) {
  const road = roads[b.road]
  const { s, offset } = project(b.road, b.x, b.z)
  const front = s + 4.67 * Math.cos(b.yaw-road.yaw)
  const target = stops[b.stop]
  const turn = b.road < target.road ? road.end-front : Infinity
  const distance = Number.isFinite(turn) ? turn + target.s - 20 : target.s - front
  const cross = road.cross.find(c => c >= front+17)
  const light = cross === undefined ? null : lightAt(b.road, cross, b.time)
  const near = b.road===target.road && Math.abs(distance) <= 6 && Math.abs(angle(b.yaw-road.yaw)) <= .22 && offset > 7.35 && offset < 9.5
  return { s, offset, front, turn, distance, near, target, cross, light, line: cross-front-17.5 }
}

export function overlaps(b, other) {
  return contact(b,other)!==null
}

// A street is physical geometry. Leaving the timetable cannot change its kerbs.
export {onPavement as onStreet}

export function createSimulation(emit = () => {}) {
  const b = initial()
  const contacts = new Set()
  let throttleHeld=false,serviceRoad=0

  function accident(type, impact) {
    const kmh=Math.round(impact.speed*3.6)
    const severity=type==='pedestrian' || kmh>=30 ? 2 : kmh>=10 ? 1 : 0
    const surcharge=b.tickets.length*fineStep
    const fine=impactCost[severity]+surcharge
    b.fineBalance+=fine
    b.incident={...impact,kmh,type,fine,surcharge,severity,time:b.time,ticket:b.tickets.length+1}
    b.tickets.push(b.incident)
    b.crashes=b.tickets.length
    b.comfort=Math.max(0,b.comfort-(type==='pedestrian'?22:type==='curb'?8:5+severity*5))
    if(b.crashes>=crashLimit) {
      b.revoked=b.done=true
      b.hand=true
      b.speed=b.power=b.drift=b.spin=b.rebound=0
      b.horn=b.departure=b.aligning=false
    }
    emit('crash',impact)
  }

  const note = (id, seconds = 2.5) => { b.note=id; b.until=b.time+seconds }
  const report = (id, cost = 3) => {
    b.violations++
    b.comfort = Math.max(0, b.comfort-cost)
    note(id)
    emit('warn')
  }

  function resetLane() {
    const n = navigation(b)
    const s = clamp(n.s, 0, Math.min(roads[b.road].end-23,
      b.road === n.target.road ? n.target.s-4.67 : Infinity))
    const street=b.free && streetAt(b)
    let pose={...point(b.road,s,8.84),yaw:roads[b.road].yaw}
    if(street) {
      const dir=Math.cos(b.yaw-street.yaw)<0?-1:1
      const along=clamp(street.along(b.x,b.z),16,street.length-16)
      pose={...street.at(along,dir*street.half*.52),yaw:street.yaw+(dir<0?Math.PI:0)}
    }
    Object.assign(b,pose,{speed:0,steer:0,power:0,hand:true,reverse:false,aligning:false})
    b.drift=b.rebound=b.spin=b.emergency=0
    b.departure=true
    b.time += 8
    b.curbRelease=0
    b.recoverUntil = b.time+2
    note('reset')
  }

  function command(key) {
    if (b.done) return
    if (key === 'KeyC') b.view=(b.view+1)%3
    if(key==='KeyV') {
      b.free=!b.free
      b.aligning=false
      if(b.free)serviceRoad=b.road
      else if(!b.arrived) {
        const street=streetAt(b)
        b.road=street?.kind==='avenue' && street.road===stops[b.stop].road ? street.road:serviceRoad
      }
      if(b.free && !b.view) b.view=1
      if(b.free && !b.front && !b.rear && !b.openF && !b.openG && !b.speed) b.departure=true
      note(b.free?'free':'duty')
    }
    if(key==='KeyB') {
      if(b.speed>.05) return note('gear')
      b.reverse=!b.reverse
      b.power=0
      note(b.reverse?'back':'forward')
    }
    if (key === 'KeyR') b.wipers=!b.wipers
    if (key === 'KeyH') emit('horn')
    if (key === 'KeyX') {
      if (b.front || b.rear || b.openF || b.openG) return note('wait')
      resetLane()
    }
    if (key === 'KeyE' || key === 'KeyQ') {
      const side = key === 'KeyE' ? 1 : -1
      b.signal = b.signal === side ? 0 : side
    }
    if (key === 'Space') {
      if (b.autoDoors) return
      b.departure=false
      b.hand=!b.hand
      emit('air')
    }
    if (key !== 'KeyF' && key !== 'KeyG' && key!=='Enter') return
    if (b.speed > .05 || Math.abs(b.drift)+Math.abs(b.rebound)>.1) return note('moving')
    const n = navigation(b)
    if (b.autoDoors) return
    if (key==='Enter') {
      if (!n.near) return note('position')
      const leaving=b.arrived ? b.alighting : Math.min(b.riders,b.stop===stops.length-1 ? b.riders : n.target.exit)
      const boarding=b.boarded<n.target.board
      if (boarding && !b.openF) toggleDoor('openF',n)
      if ((b.exited<leaving || !b.arrived) && !b.openG) toggleDoor('openG',n)
      b.hand=true
      b.departure=false
      b.autoDoors=true
      b.note=''
      return
    }
    toggleDoor(key==='KeyF' ? 'openF' : 'openG',n)
  }

  function toggleDoor(door,n) {
    if (b[door] && (door === 'openF' ? b.boardProgress : b.exitProgress)>0) return note('wait')
    b[door] = !b[door]
    b.speed=0
    emit(b[door] ? 'open' : 'close')
    if (!n.near && b[door]) note('position')
    else if (n.near && b[door] && !b.arrived) {
      b.arrived=true
      // The queue starts 80 cm behind the pole. Let the first rider walk
      // to a misaligned door instead of accelerating the step and tap.
      const angle=b.yaw-roads[b.road].yaw
      const shift=.8-n.distance+(11.16-n.offset+4.67*Math.sin(angle))*Math.tan(angle)
      b.boardReady=b.time+1/1.15+Math.max(0,Math.abs(shift)-1.8)/1.84
      b.alighting=b.stop===stops.length-1 ? b.riders : Math.min(b.riders,n.target.exit)
      b.delay=b.time-n.target.due
      b.accuracy=clamp(100-Math.abs(n.distance)*7-Math.abs(n.offset-8.95)*26,0,100)
      if (!b.signalled && b.stop > 0) report('indicator', 1)
    }
  }

  function finishStop(skipped) {
    b.visits.push({ skipped, accuracy: skipped ? 0 : b.accuracy, delay: skipped ? null : b.delay })
    if (skipped) report('missed', 12)
    else if (b.signal === 1) b.signal=0
    if (b.stop===stops.length-1) {
      b.done=true
      emit('complete')
      return
    }
    b.stop++
    b.departure=b.autoDoors
    Object.assign(b, counts)
    if (!skipped) note('depart')
  }

  function service(n, dt) {
    const target = n.target
    if (b.signal===1 && n.distance<65 && n.distance>=-6) b.signalled=true
    if (n.distance<98 && !b.announced) {
      b.announced=true
      emit('announce', b.stop)
    }
    if (!b.bell && n.distance<74 && target.exit && b.riders) {
      b.bell=true
      emit('bell')
    }
    if (!n.near || b.speed>.05 || !b.arrived) {
      if (n.distance < -11) {
        if (b.stop===stops.length-1) note('recover',.3)
        else finishStop(true)
      }
      return
    }
    if (b.front===1 && b.time>=b.boardReady && b.boarded<target.board) {
      const prev=b.boardProgress
      b.boardProgress+=dt/1.62
      if(prev<.926 && b.boardProgress>=.926){
        b.frontRead=b.time
        emit('tap')
      }
      if (b.boardProgress>=1) {
        b.boardProgress=0
        b.boarded++
        b.riders++
        b.total++
      }
    }
    // If a stop was missed, passengers still get a chance to leave at the terminus.
    if (b.rear===1 && b.riders && b.exited<b.alighting) {
      const prev=b.exitProgress
      b.exitProgress+=dt/1.29
      if(prev<.225 && b.exitProgress>=.225){
        b.rearRead=b.time
        emit('exit')
      }
      if (b.exitProgress>=1) {
        b.exitProgress=0
        b.exited++
        b.riders--
      }
    }
    if (b.boarded!==target.board || b.exited!==b.alighting) return
    if (b.autoDoors && (b.openF || b.openG)) {
      if (!b.closeAt) b.closeAt=b.time+.35
      if (b.time>=b.closeAt) {
        b.openF=b.openG=false
        emit('close')
      }
    }
    if (!b.openF && !b.openG && !b.rear && !b.front) finishStop(false)
  }

  function tick(dt, keys, obstacles = []) {
    if (b.done) return
    const n = navigation(b)
    const assist=b.assist && !b.free && !b.reverse &&
      (b.aligning || Math.abs(n.offset)<15 && streetAt(b)?.kind==='avenue')
    b.time+=dt
    // A held accelerator must never launch the bus as the doors close.
    if (b.departure && keys.KeyW && !throttleHeld && !keys.KeyS && !b.front && !b.rear && !b.openF && !b.openG) {
      b.hand=b.departure=false
      if (assist && b.stop>0 && !b.signal) b.signal=-1
      emit('air')
    }
    throttleHeld=!!keys.KeyW
    // Signal once on each approach. A manual override lasts for that approach.
    const stage=n.turn<55 && n.turn>-14 ? 'turn' : b.stop>0 && n.distance<55 && n.distance>=-6 ? 'stop' : ''
    if (stage && assist && stage!==b.signalStage && !b.arrived) {
      if (!b.signal) b.signal=1
      b.signalStage=stage
    }
    const was = b.blink
    b.blink = !!b.signal && b.time%0.84 < .42
    if (b.blink && !was) emit('tick')
    b.horn=!!keys.KeyH
    b.front=approach(b.front, +b.openF, dt*1.15)
    b.rear=approach(b.rear, +b.openG, dt*1.15)
    const locked = b.openF || b.openG || b.front || b.rear
    const throttle = !!keys.KeyW && !locked && !b.hand && !keys.KeyS
    b.power=ease(b.power, +throttle, throttle ? 2.3 : 5.5, dt)
    b.brake=ease(b.brake, b.hand || locked || keys.KeyS ? 1 : 0, 6.2, dt)
    const force = (1.98/(1+.053*b.speed))*b.power - b.brake*(b.hand ? 6.8 : 4.35)
    const before=b.speed
    b.speed=clamp(b.speed+dt*(force-.165-.00165*b.speed*b.speed),0,b.reverse?3.8:22)
    if (locked || (b.speed<.08 && !throttle)) b.speed=0
    const acc=(b.speed-before)/dt
    b.accel=ease(b.accel,acc,6,dt)
    b.pitch=ease(b.pitch, clamp(b.accel*.009,-.064,.028),7,dt)
    if (before>0 && !b.speed) emit('air')
    const r = roads[b.road]
    const manual = (+!!keys.KeyD)-(+!!keys.KeyA)
    const limit = Math.min(.69, 13/(15+b.speed*b.speed*.49))
    let aim = manual*limit
    const deviation = angle(b.yaw-r.yaw)
    // A signalled, low-speed turn can be assisted. Any wheel input takes priority.
    if (!assist || manual) b.aligning=false
    if (assist && !manual) {
      if (n.turn < 7.3 && b.signal===1 && n.turn > -14 && b.speed < 7.6 && deviation < .09) {
        const after = project(b.road+1,b.x,b.z)
        const heading = angle(b.yaw-roads[b.road+1].yaw)
        const error = after.offset-8.94
        b.aligning=true
        aim = clamp(heading*2.1 - error*.066, -.34, .646)
      } else if (b.aligning && b.road>0 && n.s<62) {
        // Finish the turn in the kerb lane. A heading-only correction leaves
        // the rear axle in the scooter lane when the heading becomes parallel.
        const error = n.offset-8.94
        aim=clamp(deviation*1.68-error*.104,-.31,.53)
        if (Math.abs(error)<.1 && Math.abs(deviation)<.017) b.aligning=false
      } else if (Math.abs(deviation)<.33) {
        b.aligning=false
        aim=clamp(deviation*1.45, -.22,.22)
      }
    }
    b.steer=approach(b.steer, aim, dt*(manual ? .94 : 1.42))
    const velocity=b.reverse?-b.speed:b.speed
    const yawRate=-Math.tan(b.steer)*velocity/wheelbase
    b.roll=ease(b.roll, clamp(-yawRate*b.speed*.009,-.055,.055),5,dt)
    const harsh = (b.accel<-3.7 && before>2.5) || Math.abs(yawRate*b.speed)>3.85
    if (harsh && !b.harsh) {
      b.comfort=Math.max(0,b.comfort-3)
      if (b.riders) note('rough')
    }
    b.harsh=harsh
    b.speeding=b.speed>14.05 ? b.speeding+dt : 0
    if (b.speeding>3) { b.speeding=-5; report('fast') }

    const a=b.yaw, x=b.x, z=b.z
    b.yaw+=yawRate*dt
    const step=velocity*dt
    b.x+=axle*(Math.sin(a)-Math.sin(b.yaw))-step*Math.sin((a+b.yaw)/2)
    b.z+=axle*(Math.cos(a)-Math.cos(b.yaw))-step*Math.cos((a+b.yaw)/2)
    if (b.spin || b.drift || b.rebound) {
      b.yaw+=b.spin*dt
      b.x+=dt*(b.drift*Math.cos(a)-b.rebound*Math.sin(a))
      b.z-=dt*(b.drift*Math.sin(a)+b.rebound*Math.cos(a))
      b.spin=approach(b.spin,0,dt*(.23+Math.abs(b.spin)*1.7))
      b.drift=approach(b.drift,0,dt*3.5)
      b.rebound=approach(b.rebound,0,dt*5.3)
    }
    const curb=!onPavement(b)
    if (curb) {
      b.x=x; b.z=z; b.yaw=a
      // Time alone cannot turn holding the accelerator at one kerb into
      // another ticket. First drive clear of the previous contact.
      if (b.distance>=b.curbRelease) {
        accident('curb',{speed:b.speed,strength:clamp(b.speed/12,.1,1),side:0,forward:b.reverse?-1:1})
      }
      b.curbRelease=b.distance+.65
      if(b.revoked)return
      note('curb')
      b.speed=b.power=b.drift=b.rebound=b.spin=0
    } else {
      b.distance+=Math.abs(step)
      // Require physical separation before the same vehicle can cost money
      // again. Holding the throttle against a blocked queue is one accident.
      for (const v of contacts) {
        if (!contact(b,{x:v.x,z:v.z,yaw:v.yaw,width:v.width+1.2,length:v.length+1.2})) contacts.delete(v)
      }
      if (b.speed>.05 || Math.abs(b.drift)>.05) {
        for (const v of obstacles) {
          if(v.fall) continue
          const hit=contact(b,v)
          if (!hit) continue
          const previous=contacts.has(v)
          contacts.add(v)
          const impact=resolveImpact(b,v,hit,yawRate)
          if (!onPavement(b)) {b.x=x; b.z=z; b.yaw=a}
          // Continuous contact still resolves every frame. Distinct vehicles
          // receive separate tickets, even during a single pile-up.
          if (!previous && b.time>b.recoverUntil) accident(v.type,impact)
          if (b.revoked) return
        }
      }
    }
    const now=navigation(b)
    const line = n.cross-16
    const street=streetAt(b)
    const onRoute=street?.kind==='avenue' && street.road===b.road
    if (onRoute && n.light?.color==='red' && n.s+6*Math.cos(a-r.yaw)<line && now.s+6*Math.cos(b.yaw-r.yaw)>=line) report('red')
    if (!b.free && street?.kind==='avenue' && street.road===b.road+1 && n.turn < 30 && n.turn > -30 && Math.abs(angle(b.yaw-roads[b.road+1].yaw))<.32) {
      b.road++
      if (b.signal!==1) report('indicator', 1)
      b.signal=0
    }
    if (b.signal===-1 && !b.arrived && b.speed>4 && Math.abs(b.steer)<.05) b.signal=0
    // A position projected onto an unrelated avenue is not a stop, light
    // or missed service. Keep the next stop intact while touring the city.
    if(b.free && street?.kind==='avenue' && !b.arrived)b.road=street.road
    if((!b.free && onRoute) || b.arrived) service(navigation(b),dt)
  }
  return { state:b, tick, command, reset() {
    const { en, assist }=b
    contacts.clear()
    throttleHeld=false
    Object.assign(b,initial(),{en,assist})
  } }
}

export function grades(b) {
  const mean = f => Math.round(b.visits.reduce((sum,v)=>sum+f(v),0)/stops.length)
  const punctual=mean(v=>!v.skipped && Math.abs(v.delay)<=28 ? 100 : 0)
  const accuracy=mean(v=>v.accuracy)
  const safety=Math.max(0,100-b.crashes*15-b.violations*7)
  const score=Math.round(.22*punctual+.24*accuracy+.2*b.comfort+.25*safety+9*b.total/18)
  return { punctual, accuracy, safety, score }
}
