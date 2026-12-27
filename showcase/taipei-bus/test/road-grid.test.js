import test from 'node:test'
import assert from 'node:assert/strict'
import {perimeter,streets,streetAt,onPavement} from '../src/road-grid.js'
import {continuation,roundCorner} from '../src/local-flow.js'
import {createSimulation,angle} from '../src/simulation.js'

function start(t,s,direction,offset,speed) {
  const sim=createSimulation()
  sim.command('KeyV')
  Object.assign(sim.state,t.at(s,offset*direction),
    {yaw:t.yaw+(direction<0?Math.PI:0),hand:false,departure:false,speed})
  return sim
}

test('both directions of every avenue, cross street, loop and lane are continuous',()=>{
  for(const track of streets)for(const dir of [-1,1]){
    const sim=start(track,dir<0?track.length-8:8,dir,track.half*.58,12)
    const b=sim.state
    for(let i=0;i<track.length*6 && b.distance<track.length-16;i++){
      sim.tick(1/60,{KeyW:b.speed<12})
      if(b.crashes)assert.fail(track.zh+' blocked at '+[b.x,b.z])
    }
    assert.ok(b.distance>=track.length-16)
    assert.equal(b.visits.length,0)
    assert.ok(!b.done && b.free)
  }
})

test('a bus steered with the driving keys can make every legal left and right turn',()=>{
  let turns=0
  const blocked=[]
  for(const t of streets)for(const node of t.nodes)for(const dir of [-1,1]){
    if((dir===1?node.d:t.length-node.d)<14)continue
    for(const turn of [-1,1]) {
      if(!(turn*dir<0?node.left:node.right))continue
      const sim=start(t,node.d-dir*14,dir,1.35,3.8)
      const b=sim.state
      const heading=b.yaw-turn*Math.PI/2
      for(let i=0;i<560 && !b.crashes;i++){
        // A slow turn, with room for the wheel to unwind as we leave it.
        const remaining=angle(b.yaw-heading)*turn+b.speed*Math.log(Math.cos(b.steer))/(6*1.42)
        const steer=b.distance>14-7.05-(turn>0?1.35:-.78) && remaining>.006
        sim.tick(1/60,{KeyW:b.speed<3.8,KeyA:turn<0&&steer,KeyD:turn>0&&steer})
      }
      if(b.crashes||Math.abs(angle(b.yaw-heading))>.027||streetAt(b)===t)blocked.push([t.zh,node.d,dir,turn,b.x,b.z])
      turns++
    }
  }
  assert.equal(turns,228)
  assert.deepEqual(blocked,[])
})

test('a real sidewalk still blocks the bus and reversing clears it without resetting',()=>{
  const t=streets.find(t=>t.kind==='lane')
  const sim=start(t,54,1,0,2)
  const b=sim.state
  b.yaw-=Math.PI/2
  assert.ok(onPavement(b)) // a 27 cm body overhang without tyre contact
  assert.ok(!onPavement({...b,...t.at(54,.3)}))
  b.yaw+=.87
  assert.ok(onPavement(b))
  for(let i=0;i<180 && !b.crashes;i++)sim.tick(1/60,{KeyW:true})
  assert.equal(b.crashes,1)
  assert.equal(b.speed,0)
  assert.equal(b.incident.type,'curb')
  const fines=b.fineBalance
  for(let i=0;i<900;i++)sim.tick(1/60,{KeyW:true})
  assert.equal(b.crashes,1)
  assert.ok(!b.revoked)
  assert.equal(b.fineBalance,fines)
  const before=t.across(b.x,b.z)
  sim.command('KeyB')
  for(let i=0;i<86;i++)sim.tick(1/60,{KeyW:true})
  assert.ok(t.across(b.x,b.z)<before-.35 && b.speed>1)
  assert.ok(onPavement(b))
})

test('recover stays on the current street and returning to duty preserves the stop',()=>{
  for(const track of streets)for(const dir of [-1,1]){
    const d=(track.nodes[0].d+track.nodes[1].d)/2
    const sim=start(track,d,dir,1.25,0),b=sim.state
    const heading=b.yaw
    sim.command('KeyX')
    assert.equal(streetAt(b),track)
    assert.ok(onPavement(b))
    assert.ok(Math.abs(angle(b.yaw-heading))<.01)
    sim.command('KeyV')
    assert.equal(b.stop,0)
    assert.equal(b.free,false)
    assert.equal(b.road,0)
  }
})

test('continued vehicle paths leave every T on a connected street without jumping',()=>{
  for(const end of perimeter)for(const offset of [1.75,5.25,8.68]) {
    const p=end.at(end.junction)
    const next=continuation(p.x,p.z,-Math.round(Math.sin(end.yaw)),-Math.round(Math.cos(end.yaw)))
    const axis={end:end.junction,next}
    const v={offset,d:axis.end-14,...end.at(axis.end-14,offset)}
    for(let n=0;n<1400;n++) {
      const {x,z}=v
      v.d+=1
      roundCorner(v,axis)
      assert.ok(Math.hypot(v.x-x,v.z-z)<=1.0001)
      assert.ok(streetAt(v))
    }
  }
})
