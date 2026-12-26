import test from 'node:test'
import assert from 'node:assert/strict'
import { grade, point, stations, tunnels, tunnelAt } from '../src/route.js'
import { command, newTrip, guidance, tick, signalAt } from '../src/simulation.js'
import { height } from '../src/terrain.js'

function advance(t,seconds,rain=false) {
  for(let i=0;i<seconds*90;i++) tick(t,1/90,rain)
}

test('doors, reverser and power interlock',()=>{
  const t=newTrip()
  command(t,'up')
  assert.equal(t.notch,0)
  command(t,'door')
  advance(t,.9)
  command(t,'up')
  assert.equal(t.notch,0)
  advance(t,1)
  command(t,'up')
  advance(t,10)
  assert.ok(t.v>1)
  command(t,'door')
  command(t,'direction')
  assert.equal(t.direction,1)
  assert.equal(t.doors,0)
  command(t,'emergency')
  advance(t,6)
  assert.equal(t.v,0)
  command(t,'coast')
  command(t,'direction')
  command(t,'up')
  assert.equal(t.notch,0)
  command(t,'direction')
  command(t,'up')
  advance(t,1)
  assert.ok(t.v<0)
})
for (const rain of [false,true]) test('assisted complete service '+(rain?'in rain':'in sun'),()=>{
  const t=newTrip()
  let held=false
  for(let i=1;i<stations.length;i++){
    command(t,'door')
    advance(t,1.9,rain)
    for(let j=0;j<5;j++)command(t,'up')
    for(let j=0;j<3000;j++){
      advance(t,.1,rain)
      if (t.s>2140&&signalAt(t,2490)==='red')held=true
      if(t.v===0 && Math.abs(guidance(t,rain).distance)<=5)break
    }
    assert.equal(t.phase,'driving')
    assert.ok(Math.abs(guidance(t,rain).distance)<1)
    assert.equal(t.v,0)
    command(t,'door')
    advance(t,2,rain)
    if(i===1) {
      command(t,'door')
      assert.equal(t.open,true)
      advance(t,10.1,rain)
    }
  }
  assert.ok(held)
  assert.equal(t.arrivals.length,2)
  assert.equal(t.phase,'done')
  assert.ok(t.time>300 && t.time<600)
})
test('manual passing a danger signal or missing a stop ends the trip',()=>{
  for (const [s,message] of [[2489,'danger'],[4104,'missed']]) {
    const t={...newTrip(),phase:'driving',s,doors:0,open:false,assist:false,v:16}
    advance(t,.5)
    assert.equal(t.phase,'failed')
    assert.equal(t.message,message)
  }
})
test('inertia, coasting and emergency brake stopping distances',()=>{
  const distances=[]
  for(const notch of [0,-4,-8]){
    const t={...newTrip(),phase:'driving',s:1000,v:23,open:false,doors:0,assist:false,notch}
    advance(t,42)
    distances.push(t.s-1000)
  }
  assert.ok(distances[0]>distances[1]&&distances[1]>distances[2]&&distances[2]>190)
})
test('continuous metre survey, track separation and bore clearance',()=>{
  for(let i=0;i<8400;i++){
    assert.ok(Math.abs(1-point(i).distanceTo(point(i+1)))<.0002)
    assert.ok(Math.abs(4.2-point(i).distanceTo(point(i,-4.2)))<.0001)
    assert.ok(Math.abs(grade(i))<.014)
  }
  for(const [a,b] of tunnels) {
    assert.equal(tunnelAt(a+15),1)
    for(let i=a+1.22;i<=b-1.22;i+=.5) assert.ok(height(i,0)>point(i).y+7.6)
  }
})

test('service brake cuts traction, emergency brake stays latched and manual stop can be corrected',()=>{
  const t={...newTrip(),s:4087,open:false,doors:0,phase:'driving',assist:false}
  command(t,'door')
  assert.equal(t.open,false)
  command(t,'direction')
  command(t,'direction')
  command(t,'up')
  advance(t,6)
  command(t,'brake')
  assert.equal(t.notch,-1)
  command(t,'emergency')
  command(t,'brake')
  assert.equal(t.notch,-8)
  advance(t,2)
  assert.equal(t.v,0)
  assert.ok(t.s<4085 && t.s>4075)
  command(t,'door')
  assert.equal(t.phase,'boarding')
  assert.equal(t.arrivals.length,1)
})

test('single-key assisted trip respects the door lock, dwell and final stop',()=>{
  const t=newTrip()
  for(let leg=1;leg<3;leg++){
    command(t,'confirm')
    command(t,'confirm')
    advance(t,1.6)
    assert.equal(t.notch,0)
    assert.equal(t.v,0)
    advance(t,.1)
    assert.equal(t.notch,5)
    for(let n=0;n<3000 && (t.v || t.s<stations[leg].s-5);n++)advance(t,.1)
    assert.equal(t.v,0)
    command(t,'confirm')
    assert.equal(t.open,true)
    advance(t,3)
    command(t,'confirm')
    assert.equal(t.open,true)
    assert.equal(t.departureRequested,false)
    if(leg===1)advance(t,10)
  }
  assert.equal(t.phase,'done')
  assert.equal(t.arrivals.length,2)
})

test('manual departure and braking never request automatic power',()=>{
  for(const action of ['manual','door','emergency','down','coast','direction','brake']) {
    const t=newTrip()
    t.assist=action!=='manual'
    command(t,action==='door'?'door':'confirm')
    if (!['manual','door'].includes(action))command(t,action)
    advance(t,2)
    assert.ok(t.notch<=0)
    assert.equal(t.v,0)
    assert.equal(t.departureRequested,false)
  }
})

for (const rain of [false,true]) test('assisted output does not hunt around speed or braking thresholds '+(rain?'in rain':'in sun'),()=>{
  const t=newTrip()
  let transitions=0, lastChange=0, lastDirection=0
  for(let leg=1;leg<stations.length;leg++){
    command(t,'confirm')
    for(let i=0;i<90*300;i++){
      const previous=t.effective ?? 0
      tick(t,1/90,rain)
      assert.ok(t.v*3.6<=guidance(t,rain).limit)
      if(t.effective!==previous){
        const direction=Math.sign(t.effective-previous)
        // An urgent brake increase can be quick, but not a back-and-forth.
        if(direction!==lastDirection)assert.ok(t.time-lastChange>=.3)
        lastChange=t.time
        lastDirection=direction
        transitions++
      }
      if(t.phase==='driving' && t.v===0 && Math.abs(t.s-stations[leg].s)<1)break
    }
    command(t,'confirm')
    assert.equal(t.arrivals.length,leg)
    advance(t,12.3,rain)
  }
  assert.ok(transitions<300)
  assert.equal(t.phase,'done')
})

test('notch hysteresis cannot delay manual control or emergency braking',()=>{
  const t={...newTrip(),phase:'driving',open:false,doors:0,notch:5,v:13,effective:4,notchHoldUntil:1}
  command(t,'brake')
  tick(t,1/90)
  assert.equal(t.effective,-1)
  command(t,'emergency')
  tick(t,1/90)
  assert.equal(t.effective,-8)
  command(t,'coast')
  t.assist=false
  command(t,'up')
  tick(t,1/90)
  assert.equal(t.effective,1)
})
