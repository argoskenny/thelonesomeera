import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicleCoverage,horizon,recycleClearance} from '../src/traffic-visibility.js'
import {createFlow} from '../src/traffic-flow.js'
import {initial} from '../src/simulation.js'

test('a vehicle stays solid past all former cutovers and fades before culling',()=>{
  const v={start:-95,end:95,d:0}
  let last=1
  for(let i=0;i<=horizon*2;i++){
    const distance=i*.5
    const a=vehicleCoverage(v,distance)
    if(distance<=182)assert.equal(a,1)
    assert.ok(a>=0 && a<=last && last-a<.025)
    last=a
  }
  assert.equal(last,0)
  assert.equal(vehicleCoverage({...v,fall:{}},80),1)
  assert.equal(vehicleCoverage({...v,fall:{}},105),0)
})

test('road ends only hide traffic outside the collision area',()=>{
  const v={start:-95,end:95}
  for(const sign of [-1,1]){
    v.d=sign*95
    assert.equal(vehicleCoverage(v,recycleClearance),0)
    assert.equal(vehicleCoverage(v,25),1)
    v.d=sign*82
    assert.equal(vehicleCoverage(v,60),.5)
    v.d=sign*69
    assert.equal(vehicleCoverage(v,60),1)
  }
})

test('traffic recycling has no visible frame at either end of a teleport',()=>{
  const f=createFlow(72), b=initial()
  const cars=f.actors.filter(v=>v.id)
  const dist=v=>Math.hypot(v.x-b.x,v.z-b.z)
  let wraps=0
  for(let i=0;i<240;i++){
    b.time+=1/60
    const prev=cars.map(v=>[v.d,vehicleCoverage(v,dist(v))])
    f.step(b,1/60)
    for(const [j,v] of cars.entries()){
      if(v.d>=prev[j][0]-100)continue
      wraps++
      assert.ok(prev[j][1]<.001)
      assert.equal(vehicleCoverage(v,dist(v)),0)
    }
  }
  assert.ok(wraps>0)
})
