import {queues} from './passengers.js'
import {hailPose} from './hail.js'
import {frontReader,rearReader} from './fare-pose.js'
import { roads, stops, point, project } from './route.js'

// Seat order leaves a few people standing near the stop buttons on busy trips.
const places = [
  [-0.891,-.07], [0.891,1.47], [-0.891,-1.61], [0.891,-.84], [-0.891,1.47],
  [-.21,-.638,true], [0.891,2.24], [-0.891,2.24], [0.891,-1.61], [-0.891,.70],
  [-.21,.66,true], [-0.891,-.84], [0.891,3.78], [-0.891,3.78], [0.891,4.55],
  [-0.891,4.55], [0.891,5.32], [-0.891,5.32]
]
const looks = [17, 2, 20, 0, 3, 10, 14]
const pi = Math.PI
const clamp = x => Math.max(0,Math.min(1,x))
function ticketHolder(s,i) {
  const profile=queues[s]?.[i]
  return {variant:looks[profile?.model??(s*3+i)%looks.length],profile}
}
const blend = (a,b,t) => a+(b-a)*t
function ease(a,b,p) {
  const t = clamp((p-a)/(b-a))
  return t*t*(3-2*t)
}
function localPoint(bus,p) {
  const c=Math.cos(bus.yaw),s=Math.sin(bus.yaw),dx=p.x-bus.x,dz=p.z-bus.z
  return {x:dx*c-dz*s,z:dx*s+dz*c}
}
function doorWorld(bus, z, x) {
  return {x:bus.x + Math.cos(bus.yaw)*x + Math.sin(bus.yaw)*z,
    z:bus.z - Math.sin(bus.yaw)*x + Math.cos(bus.yaw)*z}
}
// Intersection of the front door centreline and the line on the pavement
// where passengers queue. Works for all three road orientations and yaw.
function gate(bus,stop,curb) {
  const {s,offset}=project(stop.road,bus.x,bus.z)
  const a=bus.yaw-roads[stop.road].yaw
  const x=(curb-offset+4.67*Math.sin(a))/Math.cos(a)
  return {x,shift:s+x*Math.sin(a)+4.67*Math.cos(a)-stop.s+.8}
}

export function createRiders() {
  // A ticket stays with one passenger from the pavement through the aisle
  // and out the rear door. Multiple passengers can wear the same outfit.
  const tickets=stops.map((stop,s)=>Array.from({length:stop.board},(_,i)=>ticketHolder(s,i)))
  const driver={}
  const aboard = [], departed = [], facing = []
  let current = -1, boarded = 0, exited = 0, bellTime = -Infinity
  let shift=0, lastTime=0, lineSpeed=0, crossing=null, noticed=null

  function turnTo(i,angle,dt) {
    const was=facing[i]??angle
    const diff=Math.atan2(Math.sin(angle-was),Math.cos(angle-was))
    return facing[i]=was+Math.sign(diff)*Math.min(Math.abs(diff),Math.max(0,dt)*5.1)
  }

  function takeSeat(ticket, time, travel=0) {
    const place = places.find(place => !aboard.some(p => p.place===place))
    if (place) aboard.push({ticket, place, entered:time, travel})
  }

  function exchange(state) {
    if (state.stop!==current) {
      current=state.stop
      boarded=exited=0
      bellTime=-Infinity
      shift=lineSpeed=0
      noticed=null
      facing.length=0
      crossing=null
      lastTime=state.time
    }
    if (state.bell && bellTime===-Infinity) bellTime=state.time
    // Each tap transfers a person once. Holding a door open does not duplicate
    // a rider, and skipping a stop leaves the remaining queue aboard.
    while (exited<state.exited) {
      const rider = aboard.shift()
      if (rider) departed.push({...doorWorld(state,.32,2.3), ticket:rider.ticket,
        left:state.time, yaw:state.yaw})
      exited++
    }
    while (boarded<state.boarded) {
      const travel = gate(state,stops[current],11.16+(boarded%2)*.081).x-.38
      takeSeat(tickets[current][boarded++],state.time,travel)
      crossing=null
    }
    const count = Math.min(places.length,state.riders)
    if (aboard.length > count) aboard.length = count
    while (aboard.length<count) takeSeat(ticketHolder(current,aboard.length),-Infinity)
    while (departed.length && departed[0].left < state.time-32) departed.shift()
  }

  function draw(state, person) {
    const time=state.time
    exchange(state)
    if (state.view>0) person(0,-.7,.743,-4.49,0,{ticket:driver,local:true,sit:1,drive:1})
    for (const [index,stop] of stops.entries()) {
      if (index<current) continue
      const start=point(stop.road,stop.s,11.12)
      const distance=Math.hypot(state.x-start.x,state.z-start.z)
      if (distance>130) continue
      const active = current===index
      const complete = active ? boarded : 0
      const p = active ? state.boardProgress||0 : 0
      const yaw=roads[stop.road].yaw
      const opening = active && state.arrived ? state.front : 0
      const watching=active && !complete && distance<52 && stop.road===state.road
      if(active && (!watching || time<noticed))noticed=null
      if(watching)noticed??=time
      const driverEye=watching ? doorWorld(state,-4.335,-.7) : null
      const alignment=complete>0 ? 1 : ease(.14,.96,opening)
      const target=gate(state,stop,11.16)
      const dt=time-lastTime
      if (active && dt>0) {
        // As the bus slows, walk towards its estimated stopping point.
        // Never move the queue directly to an offset door when F is pressed.
        const near=distance<21 && state.road===stop.road && state.speed<8
        const estimate=target.shift+state.speed**2/6
        const goal=state.arrived ? target.shift : near && Math.abs(estimate)<7.6 ? estimate : 0
        const move=Math.sign(goal-shift)*Math.min(Math.abs(goal-shift),dt*(state.arrived?2.24:1.58))
        shift+=move
        lineSpeed=blend(lineSpeed,move/dt,1-Math.exp(-dt*10))
        lastTime=time
      }
      const along=active ? shift : 0
      const queueStep=ease(.09,.87,p)
      for (let i=complete; i<stop.board; i++) {
        const n=i-complete
        const ticket=tickets[index][i]
        const curb=11.16+(i%2)*.081
        const q=point(stop.road,stop.s-.8-(n-(n?queueStep:0))*.85+along,curb)
        if (p>0 && n===0) {
          // Approach the open leaf straight on, step up, turn towards the
          // reader and pause with the card against the pad at the fare beep.
          const from=crossing??=localPoint(state,q)
          const startX=gate(state,stop,curb).x
          const wait=Math.min(.52,Math.max(0,Math.abs(from.z+4.67)-.13)*.23)
          const t=clamp((p-wait)/(.86-wait))
          const motion=t<.7 ? t*1.095 : .7665+.2335*(1-(1-t)**1.406/.3**1.406)
          const approach=wait ? ease(0,wait,p) : 1
          const x=blend(wait ? blend(from.x,startX,approach) : from.x,.38,motion)
          const z=blend(wait ? blend(from.z,-4.67,approach) : from.z,-4.782,motion)
          const walkingYaw=from.z>-4.67 ? 0 : pi
          const angle=1.56-.55*ease(.46,.85,p)+(walkingYaw-1.56)*(1-approach)*ease(0,.21,wait)
          const actorYaw=turnTo(i,angle+state.yaw-yaw,dt)+yaw-state.yaw
          const tap=ease(.62,.906,p)
          const step=ease(1.67,1.135,x)
          person(ticket.variant,x,blend(.15,.402,step),z,actorYaw,{
            ticket,local:true,walk:startX-x,stride:ease(0,.121,p)*(1-ease(.68,.89,p)),careful:.41,
            stairs:{progress:1.3-x,up:true},bow:.36*Math.sin(pi*step),
            fareCard:true,prepare:ease(.26,.66,p),tap,reader:frontReader,
            lookDown:.21*Math.sin(pi*ease(0,.66,p)),glance:-.26*ease(.29,.62,p)+.08*tap
          })
        } else {
          const lead=n===0 && watching
          const hail=lead ? hailPose(time-noticed,opening,index) : null
          const wave=hail?.lift||0
          const speed=active ? lineSpeed : 0
          const stride=Math.max(ease(.01,1.24,Math.abs(speed)),n>0 ? Math.sin(queueStep*pi) : 0)
          const entering=n===0 ? alignment : n===1 ? ease(.64,.99,p) : 0
          const looking=blend(.32+.085*Math.sin(1.2*time+i),1.56,entering)
          const line=n>0?ease(.08,.42,queueStep)*(1-ease(.56,.94,queueStep)):0
          let direction=blend(looking,pi,ease(.26,1.56,-speed))*(1-.96*line)
          const attentionToBus=active ? ease(22,6,distance)*(1-entering) : 0
          let glance=(.31+.11*Math.sin(.63*time+ticket.variant+i))*(1-entering)+.28*attentionToBus
          if(lead) {
            // The head tracks the driver while the feet face slightly
            // towards the door. Work in the local frame on all three roads.
            const ray=Math.atan2(q.x-driverEye.x,q.z-driverEye.z)-yaw
            const gaze=Math.max(.56,Math.min(pi,Math.atan2(Math.sin(ray),Math.cos(ray))))
            const attention=(1-ease(42,52,distance))*(1-alignment)
            const turn=blend(1.14,2.83,ease(1.4,3.1,gaze))
            direction=blend(direction,turn,attention)
            glance=blend(glance,Math.max(-.52,Math.min(.52,gaze-turn)),attention)
          }
          person(ticket.variant,q.x,.15,q.z,yaw+(active ? turnTo(i,direction,dt) : direction),{
            ticket,fareCard:true,hail,wave,walk:Math.abs(along)+.85*(i-n+queueStep),stride,careful:.74,glance,lookDown:-.1*attentionToBus
          })
        }
      }
    }

    const stop=stops[current]
    const dst=stop && point(stop.road,stop.s,8.78)
    const gap=dst ? Math.hypot(dst.x-state.x,dst.z-state.z) : Infinity
    const exitStep=state.exitProgress||0
    for (let i=0; i<aboard.length; i++) {
      const {ticket, place:[x,z,stand],entered,travel}=aboard[i]
      const age=time-entered, first=i===0
      if (first && exitStep>0) {
        const exit=clamp((exitStep-.37)/.63)
        const travel=exit<.17 ? exit*exit/.3111 : (exit-.085)/.915
        const rx=blend(.655,2.30,travel), rz=blend(.468,.32,ease(.32,.89,exitStep))
        const drop=ease(1.215,1.661,rx)
        person(ticket.variant,rx,blend(.402,.15,drop),rz,-pi/2-.23*(1-ease(.26,.78,exitStep)),{
          ticket,local:true,fareCard:true,walk:travel*1.645,tap:ease(0,.207,exitStep)*(1-ease(.278,.51,exitStep)),
          prepare:1-ease(.414,.879,exitStep),glance:-.36*(1-ease(.21,.5,exitStep)),
          reader:rearReader,stride:ease(.37,.51,exitStep),stairs:{progress:rx-1.3,up:false},
          lookDown:.205*Math.sin(pi*travel),bow:.23*Math.sin(pi*drop)
        })
        continue
      }
      // The passenger who has just paid keeps the same pose as the end of
      // the outside track. Withdrawing the card precedes turning to the aisle.
      const leave=ease(.192,.778,age)
      const release=1-ease(.047,.394,age)
      const stow=1-ease(.266,.843,age)
      const aisle=clamp((age-.36)*1.38/(z+4.78))
      const side=ease(0,.71,age-.36-(z+4.78)/1.38)
      const sit=stand ? 0 : ease(0,.48,age-.965-(z+4.78)/1.38)
      const zi=blend(-4.782,z,aisle)
      const xi=blend(.38-.38*ease(-4.05,-3.14,zi), x, side)
      const desired=state.arrived ? state.alighting : current===stops.length-1?aboard.length:stop?.exit||0
      const queuing=i+exited<desired
      const rising=queuing ? ease(51+4*i,12+4*i,gap) : 0
      // Stagger the alighting queue in the centre aisle. As one person passes
      // through the door the next moves into the space that has just cleared.
      const ahead=ease(.18,.98,exitStep)
      const queueX=first ? .655 : i===1 ? blend(-.04,.655,ahead) : -.04
      const queueZ=.468+Math.max(0,i-ahead)*.64
      const toAisle=ease(.21,.51,rising)
      const ready=ease(.51,1,rising)
      const rx=blend(xi,queueX,toAisle), rz=blend(zi,queueZ,ready)
      const walking=age>.24 && side<1 || rising>.22 && rising<1 || ready===1 && ahead>0 && ahead<1
      const turn=blend(1.01,pi,leave)
      const seatedYaw=x>0 ? 2*pi : 0
      let yaw=blend(turn,seatedYaw+(stand ? .25 : 0),side)
      if (rising>.18) {
        yaw=blend(yaw,x>0?pi*2:0,ease(.2,.59,rising))
        yaw=blend(yaw,(x>0?pi*2:0)-(pi*.5+.23)*(first?1:i===1?ahead:.054),ease(.63,1,rising))
      }
      const bell=first && state.bell && time-bellTime<1 ? Math.sin((time-bellTime)*pi) : 0
      const gait=travel+zi+4.782+Math.abs(x)*side
      const prep=first?ease(.8,1,rising):i===1?ease(.52,1,ahead):0
      const bend=Math.sin(pi*sit)+Math.sin(pi*ease(0,.32,rising))
      person(ticket.variant,rx,.378+.024*(1-leave+ready)+.197*ease(1.72,2.28,rz),rz,yaw,{
        ticket,local:true,fareCard:true, sit:sit*(1-ease(0,.31,rising)), hold:stand ? side*(1-rising) : 0,
        tap:release||(prep?0:bell),reader:stow ? frontReader : prep ? rearReader : null,
        prepare:stow||prep,bow:bend,glance:-.18*stow-.36*prep+.046*Math.cos(.82*time+ticket.variant)*(1-stow),
        twist:.175*Math.sin(pi*ease(.115,.55,age))-Math.sign(-x)*.24*Math.sin(pi*side),
        walk:walking ? (rising ? Math.abs(x)*toAisle+Math.abs(z-rz)+ahead*.64 : gait) : null,
        stride:rising ? Math.max(Math.sin(pi*toAisle),Math.sin(pi*ready),Math.sin(pi*ahead)) :
          ease(.22,.51,age)*(1-ease(.1,.93,side)),careful:.49,
        sway:((stand ? .022 : .012)*Math.sin(2*time+i)-(state.accel||0)*.025)*leave
      })
    }
    for (const p of departed) {
      const age=time-p.left, t=ease(0,1.32,age), d=age*1.38
      const pos=doorWorld(p,d*ease(0,1.42,age),1.51*(1-(1-clamp(age/1.93))**2))
      person(p.ticket.variant,pos.x,.15,pos.z,p.yaw-pi*(.5+t*.5),{ticket:p.ticket,fareCard:true,walk:1.645+d})
    }
  }
  return {draw}
}
