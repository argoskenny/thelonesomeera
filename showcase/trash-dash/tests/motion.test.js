import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cadence } from '../src/chase.js'
import { footfall, loadMotion, solveLeg } from '../src/motion.js'

test('running stance matches road speed, with continuous swing and recovery',()=>{
  for(const speed of [7.42,10.74]){
    const a=footfall(-.24,speed),b=footfall(.24,speed)
    assert.ok(Math.abs((b.z-a.z)*cadence(speed)/.48-speed)<.017)
    let last=a,highest=0
    for(let phase=-.24;phase<2*Math.PI+.24;phase+=.005){
      const foot=footfall(phase,speed)
      assert.ok(Math.hypot(foot.y-last.y,foot.z-last.z)<.009)
      assert.ok(foot.y>=.107)
      const leg=solveLeg(.867-.039*Math.cos(phase*2)-foot.y,foot.z)
      assert.ok(leg.knee>0&&leg.knee<Math.PI)
      highest=Math.max(highest,foot.y)
      last=foot
    }
    assert.ok(highest>.65)
  }
})

test('both loads coast when their grips stop, settle under gravity and reset cleanly',()=>{
  for(const hand of [-1,1]){
    const simulate=rate=>{
      const motion=loadMotion(hand)
      const dt=1/rate
      let atRelease,after,settled
      const grip={x:hand*.43,y:.79,z:0,speed:7.42,lateral:0}
      for(let i=0;i<=rate*5;i++){
        grip.z=.185*Math.sin(Math.min(2,i/rate)*12.1)
        const load=motion(grip,dt)
        if(i===rate*2)atRelease=load.x
        if(i===Math.round(rate*2.25))after=load.x
        settled=load
        assert.ok(Math.abs(load.x)<.65&&Math.abs(load.elong)<=.115)
      }
      assert.ok(Math.abs(atRelease-after)>.04)
      assert.ok(Math.abs(settled.x)<.006)
      assert.deepEqual(motion(grip,0,true),{x:0,z:0,elong:0,twist:0})
      return atRelease
    }
    assert.ok(Math.abs(simulate(30)-simulate(120))<.008)
  }
})
