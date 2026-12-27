import test from 'node:test'
import assert from 'node:assert/strict'
import {blocks,footPoint,junctions} from '../src/footpaths.js'
import {streets,streetAt,links} from '../src/road-grid.js'
import {districtWalkers} from '../src/district-walkers.js'
import {busForecast} from '../src/local-flow.js'
import {createFlow} from '../src/traffic-flow.js'
import {initial,createSimulation} from '../src/simulation.js'

test('footpaths meet at continuous corners, staying on the pavement in both directions',()=>{
  for(const {paths,sign} of blocks) {
    for(const [i,e] of paths.entries()) {
      const v={},next={}
      for(let d=e.start;d<e.end;d+=1.1){
        footPoint(v,paths,i,d,sign,.15)
        assert.ok(!streetAt(v),e.p.t.zh+' sidewalk enters the road')
      }
      const j=(i+1)%paths.length
      footPoint(v,paths,i,e.end,sign,0)
      footPoint(next,paths,j,paths[j].start,sign,0)
      assert.ok(Math.hypot(v.x-next.x,v.z-next.z)<.001)
      assert.ok(Math.cos(v.yaw-next.yaw)>.999)
    }
  }
})

test('both sides of all 21 roads keep moving across district boundaries without a model swap',()=>{
  const crowd=districtWalkers(72),forecast=busForecast()
  const b={...initial(),free:true}
  let peak=0
  const previous=new Map()
  for(const t of streets) {
    for(let s=24;s<t.length;s+=39){
      Object.assign(b,t.at(s,1.8),{yaw:t.yaw})
      b.time+=1/60
      forecast.update(b,t)
      const visible=crowd.step(b,1/60,[],forecast.poses)
      assert.equal(new Set(visible.map(w=>w.walkerId)).size,visible.length)
      peak=Math.max(peak,visible.length)
      for(const w of visible){
        const prior=previous.get(w.walkerId)
        if(prior && !w.zebra){
          assert.equal(prior.profile,w.profile)
          if(b.time-prior.time<.02 && w.corner==null)
            assert.ok(Math.hypot(w.x-prior.x,w.z-prior.z)<.05)
        }
        previous.set(w.walkerId,{x:w.x,z:w.z,time:b.time,profile:w.profile})
      }
      const onSide=visible.filter(w=>w.stepping && w.corner==null &&
        Math.abs(t.along(w.x,w.z)-s)<55 && Math.abs(t.across(w.x,w.z))<t.front)
      for(const side of [-1,1]){
        const n=onSide.filter(w=>side*t.across(w.x,w.z)>t.half).length
        assert.ok(n>=3,t.zh+' '+s+'m, side '+side+': '+n)
      }
    }
  }
  // Active population must stay local even at the busiest intersection.
  assert.ok(peak<300 && peak<previous.size/5)
})

test('pedestrians step down and up on every marked local crossing, including T junctions',()=>{
  const crowd=districtWalkers(17),forecast=busForecast()
  const b={...initial(),free:true}
  let total=0
  for(const j of junctions){
    Object.assign(b,{x:j.x+45,z:j.z+34,yaw:0})
    forecast.update(b)
    const sides=new Set()
    for(let tick=0;tick<900;tick++) {
      b.time+=.1
      const active=crowd.step(b,.1,[],forecast.poses)
      for(const w of active) {
        if(!w.crossing || !w.stepping)continue
        const x=w.x-j.x,z=w.z-j.z
        const offset=w.dx?Math.abs(z)-j.hz:Math.abs(x)-j.hx
        if(offset<1.45 || offset>2.95 || (w.dx?Math.abs(x):Math.abs(z))>w.half-1)continue
        assert.ok(w.y<.02)
        const side=w.dx?(z<0?0:2):(x<0?3:1)
        assert.ok(j.arms[side])
        sides.add(side)
      }
      if(sides.size===j.arms.filter(Boolean).length)break
    }
    assert.equal(sides.size,j.arms.filter(Boolean).length,'crossings at '+j.x+', '+j.z)
    total+=sides.size
  }
  assert.equal(total,114)
})

test('alley traffic yields for a crossing group and then moves off again',()=>{
  const flow=createFlow(72),t=links[10]
  const b={...initial(),free:true,...t.at(130,2.02),yaw:t.yaw}
  const waiting=new Set(),resumed=new Set(),crossed=new Set()
  for(let i=0;i<60*23;i++){
    b.time+=1/60
    flow.step(b,1/60)
    if(i%3)continue
    const near=flow.actors.filter(v=>(v.x-b.x)**2+(v.z-b.z)**2<42**2)
    const crossing=near.filter(v=>v.crossing && v.walkerId)
    for(const car of near){
      if(!car.id)continue
      if(car.footLimit<.5 && car.speed<.65 && crossing.length)waiting.add(car.id)
      if(waiting.has(car.id) && car.speed>2)resumed.add(car.id)
      for(const person of crossing){
        if(person.stepping)crossed.add(person.walkerId)
        const c=Math.cos(car.yaw),s=Math.sin(car.yaw),dx=person.x-car.x,dz=person.z-car.z
        assert.ok(Math.abs(dx*c-dz*s)>car.width*.5+.14 || Math.abs(dx*s+dz*c)>car.length*.5+.14,
          'vehicle '+car.id+' overlapped pedestrian '+person.walkerId)
      }
    }
  }
  assert.ok(crossed.size>=2)
  assert.ok(resumed.size>0)
})

test('a local crossing uses the normal impact, fine and ragdoll without forcing the bus to stop',()=>{
  const sim=createSimulation(),b=sim.state,flow=createFlow(72)
  const t=links[10]
  Object.assign(b,t.at(130,2),{yaw:t.yaw,free:true})
  let actor
  for(let i=0;i<900&&!actor;i++){
    b.time+=1/60
    flow.step(b,1/60)
    actor=flow.actors.find(w=>w.crossing && w.stepping && Math.abs(t.across(w.x,w.z))<2.6)
  }
  assert.ok(actor)
  Object.assign(b,t.at(t.along(actor.x,actor.z)-6.24,t.across(actor.x,actor.z)),
    {speed:8,hand:false})
  sim.tick(1/60,{KeyW:true},[actor])
  const id=actor.walkerId
  assert.ok(actor.fall)
  assert.equal(b.incident.actor,id)
  assert.equal(b.crashes,1)
  assert.ok(b.fineBalance===9000 && b.speed>6 && !b.hand)
  for(let i=0;i<18;i++){
    flow.step(b,1/60)
    assert.equal(flow.actors.filter(w=>w.walkerId===id).length,1)
    assert.ok(!actor.stepping)
    sim.tick(1/60,{KeyW:true},[actor])
  }
  assert.equal(b.crashes,1)
})
