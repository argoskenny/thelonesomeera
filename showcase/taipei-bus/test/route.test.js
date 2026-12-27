import test from 'node:test'
import assert from 'node:assert/strict'
import { createSimulation, navigation, grades, overlaps } from '../src/simulation.js'
import { createFlow } from '../src/traffic-flow.js'
import { stops } from '../src/route.js'
import { pilot } from './pilot.js'
import { shiftPay, slide } from '../src/impacts.js'

test('whole shift through live traffic with a keyboard driver', () => {
  const events = new Map()
  const sim = createSimulation(event => events.set(event, (events.get(event) || 0)+1))
  const state = sim.state, flow = createFlow(72)
  const sidewalk = flow.actors.filter(v => v.type==='pedestrian' && v.axis)
  const nearby = []
  const dt = 1/60
  let peak = 0, maxSpeed = 0
  for (let i=0; i<60*430 && !state.done; i++) {
    const {keys,commands} = pilot(state,nearby)
    for (const key of commands) sim.command(key)
    sim.tick(dt,keys,nearby)
    if (state.frontRead===state.time) assert.ok(state.boardProgress>=.906 && state.boardProgress<1)
    if (state.rearRead===state.time) assert.ok(state.exitProgress>=.207 && state.exitProgress<=.278)
    if (state.crashes) {
      const hit = nearby.find(v => overlaps(state,v))
      assert.fail(`Collision with ${hit?.type ?? 'kerb'} at ${state.time.toFixed(2)}s`)
    }
    flow.step(state,dt)
    if (i%60===0) {
      for (const v of sidewalk) {
        const gap = v.leader.d-v.d
        assert.ok((gap<0 ? gap+v.axis.max-v.axis.min : gap)>.85,'crowded footpath')
      }
    }
    nearby.length=0
    for (const v of flow.actors) {
      if ((v.x-state.x)**2+(v.z-state.z)**2<80**2) nearby.push(v)
    }
    peak=Math.max(peak,nearby.length)
    maxSpeed=Math.max(maxSpeed,state.speed)
    if (state.front || state.rear) assert.equal(state.speed,0)
  }
  assert.ok(state.done,`Stuck at stop ${state.stop}, ${navigation(state).distance}m left`)
  assert.ok(peak>35 && maxSpeed>9)
  assert.equal(state.road,2)
  assert.equal(state.visits.length,stops.length)
  assert.ok(state.visits.every(visit => !visit.skipped))
  assert.equal(state.total,18)
  assert.equal(state.riders,0)
  assert.equal(state.violations,0)
  assert.equal(state.pay,shiftPay)
  assert.equal(state.fineBalance,0)
  assert.equal(events.get('tap'),18)
  assert.equal(events.get('exit'),18)
  assert.equal(events.get('announce'),6)
  assert.equal(events.get('bell'),5)
  assert.equal(events.get('complete'),1)
  assert.ok(grades(state).accuracy>85)
})

test('moving door interlock, parking brake and collision response', () => {
  const sim=createSimulation()
  const b=sim.state
  sim.tick(.016,{KeyW:true})
  assert.equal(b.speed,0)
  sim.command('Space')
  for (let n=0;n<220;n++) sim.tick(1/60,{KeyW:true})
  assert.ok(b.speed>3)
  sim.command('KeyG')
  assert.equal(b.openG,false)
  const scooter={x:b.x+.95,z:b.z-6.4,width:.76,length:1.78,yaw:0,type:'scooter'}
  const before=b.speed
  sim.tick(.016,{},[scooter])
  assert.ok(b.speed<before && b.speed>0)
  assert.ok(scooter.skid.vz<0)
  assert.equal(b.emergency,0)
  assert.ok(scooter.fall && b.damage.length===1)
  for(let i=0;i<50;i++) sim.tick(1/60,{KeyW:true},[scooter])
  assert.ok(b.speed>before && b.brake<.01)
  assert.equal(b.crashes,1)
  assert.ok(b.comfort<100)
})

test('glancing impacts transfer momentum and yaw, and the AI brakes to rest with hazards',()=>{
  const sim=createSimulation(), b=sim.state
  Object.assign(b,{hand:false,speed:12,x:5})
  const car={x:6.46,z:b.z-8.1,speed:0,width:1.81,length:4.3,yaw:0,type:'taxi',d:0,offset:6.46,home:6.46,odometer:0}
  const axis={sin:0,cos:1,cars:[car]}
  sim.tick(1/60,{},[car])
  assert.equal(b.incident.type,'taxi')
  assert.ok(b.spin!==0 && b.speed<12 && b.pitch<0)
  assert.ok(car.skid.spin!==0 && car.skid.vz<0)
  slide(car,axis,b.time+1/60,1/60)
  assert.equal(car.turn,2)
  assert.ok(car.braking && car.yaw!==0 && car.d>0)
  const initial=car.speed
  for(let i=2;i<300 && car.skid;i++) slide(car,axis,b.time+i/60,1/60)
  assert.equal(car.skid,null)
  assert.equal(car.speed,0)
  assert.ok(car.d<initial*2)
})

test('fines accumulate from the first collision independently of shift pay and fares',()=>{
  const sim=createSimulation(), b=sim.state
  Object.assign(b,{hand:false,total:5,speed:2})
  const car={x:b.x,z:b.z-7.99,speed:0,width:1.78,length:4.12,yaw:0,type:'car'}
  sim.tick(1/60,{},[car])
  assert.equal(b.incident.fine,2400)
  for(let i=0;i<300;i++) sim.tick(1/60,{KeyW:true},[car])
  assert.equal(b.crashes,1)
  assert.equal(b.fineBalance,2400)
  sim.command('KeyX')
  assert.equal(b.pay,shiftPay)
  for(const [speed,fine,surcharge,balance] of [
    [6,5800,1000,8200], [14,11000,2000,19200], [13,12000,3000,31200], [9,13000,4000,44200]
  ]) {
    b.time+=4
    Object.assign(b,{speed,hand:false})
    sim.tick(1/60,{},[{...car,x:b.x,z:b.z-8,skid:null}])
    assert.equal(b.incident.fine,fine)
    assert.equal(b.incident.surcharge,surcharge)
    assert.equal(b.pay,shiftPay)
    assert.equal(b.fineBalance,balance)
    assert.equal(b.fineBalance,b.tickets.reduce((total,t)=>total+t.fine,0))
  }
  assert.equal(b.total,5)
  sim.reset()
  assert.equal(b.pay,shiftPay)
  assert.equal(b.incident,null)
  assert.equal(b.fineBalance,0)
})

test('each additional low-speed collision raises the surcharge by NT$ 1,000',()=>{
  const sim=createSimulation(), b=sim.state
  for(let i=1;i<=7;i++){
    Object.assign(b,{speed:2,hand:false})
    sim.tick(1/60,{},[{x:b.x,z:b.z-7.99,speed:0,width:1.78,length:4.12,yaw:0,type:'car'}])
    assert.equal(b.crashes,i)
    assert.equal(b.fineBalance,2400*i+1000*i*(i-1)/2)
    assert.equal(b.incident.surcharge,(i-1)*1000)
  }
})

test('braking from 36 km/h takes distance and pitches the nose down', () => {
  const sim=createSimulation(), b=sim.state
  Object.assign(b,{hand:false,speed:10,stop:1,riders:4})
  let pitch=0
  for(let i=0;i<200&&b.speed>0;i++) {
    sim.tick(1/60,{KeyS:true})
    pitch=Math.min(pitch,b.pitch)
  }
  assert.ok(b.distance>11&&b.distance<16)
  assert.ok(pitch<-.028)
  assert.equal(b.speed,0)
  assert.ok(b.comfort<100)
})

test('manual steering sweeps the tail left before a right turn',()=>{
  const sim=createSimulation(),b=sim.state
  Object.assign(b,{x:5,z:0,hand:false,speed:4,assist:false,stop:1})
  for(let i=0;i<21;i++) sim.tick(1/60,{KeyD:true})
  assert.ok(b.yaw<0 && b.x>5)
  assert.ok(b.x+6*Math.sin(b.yaw)<5)
  assert.equal(b.crashes,0)
  const along={length:1.6,width:.7,yaw:0,z:b.z+5.2}
  assert.equal(overlaps(b,{...along,x:3.4}),true)
  assert.equal(overlaps(b,{...along,x:2.8}),false)
})

test('a door cannot close on a boarding passenger or move under throttle',()=>{
  const sim=createSimulation(),b=sim.state
  sim.command('KeyF')
  sim.command('Space')
  for(let i=0;i<80;i++) sim.tick(1/60,{KeyW:true})
  sim.command('KeyF')
  assert.ok(b.boardProgress>0)
  assert.equal(b.openF,true)
  assert.equal(b.speed,0)
  assert.equal(b.note,'wait')
  for(let i=0;i<530;i++) sim.tick(1/60,{KeyW:true})
  assert.equal(b.total,5)
  assert.equal(b.speed,0)
  sim.command('KeyF')
  for(let i=0;i<65;i++) sim.tick(1/60,{})
  assert.equal(b.stop,1)
})

test('a long stop offset gives the queue time to reach the doorway before boarding',()=>{
  const sim=createSimulation(), b=sim.state
  b.z-=5.8
  sim.command('KeyF')
  for(let i=0;i<120;i++) sim.tick(1/60,{})
  assert.equal(b.front,1)
  assert.equal(b.boarded,0)
  assert.equal(b.boardProgress,0)
  for(let i=0;i<207;i++) sim.tick(1/60,{})
  assert.equal(b.boarded,1)
})

test('red-light crossing, missed stop, recovery and restart are independent',()=>{
  const sim=createSimulation(),b=sim.state
  Object.assign(b,{stop:1,time:10,z:-17.96,speed:7,hand:false})
  assert.equal(navigation(b).light.color,'red')
  sim.tick(1/60,{})
  assert.equal(b.violations,1)
  b.z=-220
  sim.tick(1/60,{})
  assert.equal(b.stop,2)
  assert.equal(b.violations,2)
  assert.equal(b.visits.at(-1).skipped,true)
  sim.command('KeyX')
  assert.equal(b.hand,true)
  assert.equal(b.speed,0)
  sim.reset()
  assert.equal(b.visits.length+b.violations+b.time,0)
})

test('Enter serves the stop once and requires a fresh accelerator press after closing',()=>{
  const sim=createSimulation(), b=sim.state
  sim.command('Enter')
  assert.ok(b.openF && !b.openG && b.hand)
  for(let i=0;i<650;i++) {
    if(i%60===0) sim.command('Enter')
    sim.tick(1/60,{KeyW:true})
    assert.equal(b.speed,0)
  }
  assert.equal(b.stop,1)
  assert.equal(b.total,5)
  assert.equal(b.front+b.rear,0)
  assert.ok(b.departure && b.hand)
  sim.tick(1/60,{})
  for(let i=0;i<60;i++) sim.tick(1/60,{KeyW:true})
  assert.ok(b.speed>0 && !b.hand)
  sim.command('Enter')
  assert.ok(!b.openF && !b.openG)
})

test('auto signals allow manual overrides, manual mode retains its indicators',()=>{
  const sim=createSimulation(), b=sim.state
  Object.assign(b,{stop:1,z:-151})
  sim.tick(1/60,{})
  assert.equal(b.signal,1)
  sim.command('KeyQ')
  sim.tick(1/60,{})
  assert.equal(b.signal,-1)
  sim.reset()
  Object.assign(b,{stop:1,z:-151,assist:false})
  sim.tick(1/60,{})
  assert.equal(b.signal,0)
})
