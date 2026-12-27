import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/simulation.js'
import {streets,links,streetAt} from '../src/road-grid.js'
import {createFlow} from '../src/traffic-flow.js'
import {vehicleCoverage} from '../src/traffic-visibility.js'

function along(track,v) {
  return v.id && Math.abs(track.across(v.x,v.z))<track.half &&
    Math.abs(Math.cos(track.yaw-v.yaw))>.9
}

test('each street carries both directions of traffic, including alleys and extended arms',()=>{
  const {actors}=createFlow(72)
  for(const t of streets){
    const cars=actors.filter(v=>along(t,v) && v.speed>1)
    for(let s=40;s<t.length-35;s+=25) {
      const visible=cars.filter(v=>Math.abs(t.along(v.x,v.z)-s)<78)
      for(const dir of [-1,1]) {
        const n=visible.filter(v=>dir*Math.cos(v.yaw-t.yaw)>0).length
        assert.ok(n>=(links.includes(t)?3:1),t.zh+' at '+s+' m, direction '+dir)
      }
    }
  }
})

test('all district circuits move continuously at the bus, with distinct vehicle identities',()=>{
  const flow=createFlow(72)
  const b={...initial(),free:true}
  const local=flow.actors.filter(v=>v.id>=10000)
  for(const t of links){
    Object.assign(b,t.at(t.length*.44,t.half-1.65),{yaw:t.yaw})
    // The staging jump moves us hundreds of metres to a fresh district.
    // Draw the first local frame, then track every visible frame pair.
    b.time+=1/60
    flow.step(b,1/60)
    for(let i=0;i<24;i++) {
      const close=local.filter(v=>(v.x-b.x)**2+(v.z-b.z)**2<226**2)
      const prior=close.map(v=>[v.x,v.z,v.variant])
      b.time+=1/60
      flow.step(b,1/60)
      for(const [idx,v] of close.entries()) {
        const [x,z,variant]=prior[idx]
        assert.ok(Math.hypot(x-v.x,z-v.z)<.28)
        assert.equal(v.variant,variant)
        assert.ok(streetAt(v),t.zh+' '+v.id)
      }
    }
    const ids=flow.actors.filter(v=>v.id).map(v=>v.id)
    assert.equal(new Set(ids).size,ids.length)
  }
})

test('watching the old entry point does not drain a street or recycle in sight',()=>{
  const flow=createFlow(72)
  const road=streets.find(t=>t.zh==='市府路')
  const b={...initial(),free:true,...road.at(40,8.75),yaw:road.yaw}
  const size=flow.actors.length
  const observed=new Set()
  let turns=0,entered=0
  const previous=new Map()
  for(let i=0;i<1800;i++){
    b.time+=1/30
    flow.step(b,1/30)
    if(i%15)continue
    for(const v of flow.actors) {
      if(!v.id)continue
      assert.ok(Number.isFinite(v.speed+v.yaw+v.x+v.z),String(v.id))
      const d=Math.hypot(v.x-b.x,v.z-b.z)
      if(v.entry||v.exit){
        turns++
        assert.ok(Number.isFinite((v.entry||v.exit).yaw))
      }
      if(v.extra)entered++
      if(d<80 && along(road,v) && v.speed>.6 && vehicleCoverage(v,d)>.3) {
        if(i>1200)observed.add(v.id)
      }
      if(previous.has(v) && v.d<previous.get(v)-100)assert.ok(d>45)
      previous.set(v,v.d)
    }
    assert.ok(flow.actors.length<=size+20*20)
  }
  assert.ok(turns>0 && entered>0)
  assert.ok(observed.size>=8)
})
