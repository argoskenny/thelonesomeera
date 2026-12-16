import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createSpire} from '../src/spire.js'
import {createDome} from '../src/dome.js'
import {match,step,tick} from '../src/combat.js'
import {heading} from '../src/stance.js'

function spar(i,distance){
 const g=match(i),a=g.actors[i],b=g.actors[1-i]
 a.x=(i?-1:1)*distance/2
 b.x=-a.x
 b.brain.think=100
 return {g,a,b}
}

for (const [i,build] of [createSpire,createDome].entries()) {
 test(build.name+' keeps the supporting sole fixed from first step through turning and braking',()=>{
  const {g,a}=spar(i,23.4),r=build(),last={}
  for(let f=0;f<312;f++){
   tick(g,f<232?{x:i?1:-1,z:f<90?.2:0}:{})
   if(f%2)continue
   r.root.position.set(a.x,a.y,a.z)
   r.root.rotation.y=heading(a)
   r.update({...a,charge:0,hp:1,dt:step*2,time:g.time})
   r.root.updateMatrixWorld(true)
   let contacts=0
   for(const s of [-1,1]){
    if(a.soles[s].lift>0){delete last[s];continue}
    const v=(s===1?r.footL:r.footR).getWorldPosition(new Vector3())
    assert.ok(Math.abs(v.y)<1e-4,'sole height at tick '+f)
    if(last[s])assert.ok(v.distanceTo(last[s])<1e-4,'slip at tick '+f)
    last[s]=v;contacts++
   }
   assert.ok(contacts>0)
  }
  const steps=g.events.filter(e=>e.type==='step'&&e.i===i&&e.action==='move')
  assert.ok(steps.length>=3)
  assert.ok(steps.slice(1).every((e,j)=>steps[j].side===-e.side))
 })
 test(build.name+' braces before hitting, then the opponent hits the street once',()=>{
  const {g,a,b}=spar(i,6.16)
  let compression=0,shock=0
  for(let f=0;f<317;f++){
   tick(g,f?{}:{press:'heavy'})
   compression=Math.max(compression,a.shock)
   shock=Math.max(shock,b.shock)
  }
  const plant=g.events.findIndex(e=>e.type==='step'&&e.i===i)
  const contact=g.events.findIndex(e=>e.type==='impact'&&e.i===i)
  const land=g.events.filter(e=>e.type==='land'&&e.i!==i&&e.action==='down')
  assert.equal(land.length,1)
  assert.ok(plant>=0&&plant<contact&&contact<g.events.indexOf(land[0]))
  assert.ok(compression>.035&&shock>.1)
  assert.ok(Math.abs(a.shock)<.015)
 })
}

test('Dome throw rolls the torso in flight and never resets to standing on release',()=>{
 const {g,b}=spar(1,4.96),r=createSpire(),v=new Vector3()
 let peak=0,up=0,dropped=0
 for(let f=0;f<329;f++){
  tick(g,f?{}:{press:'special3'})
  r.root.position.set(b.x,b.y,b.z)
  r.root.rotation.y=heading(b)
  r.update({...b,dt:step,time:g.time,hp:b.hp/b.kit.hp})
  r.root.updateMatrixWorld(true)
  const y=r.head.getWorldPosition(v).y
  peak=Math.max(peak,y)
  if(b.held)up=Math.max(b.y,up)
  if(b.action==='down'){
   dropped++
   assert.ok(b.slammed&&b.y===0&&y<3.5)
  }
 }
 assert.ok(peak<13&&up>5&&dropped>100)
 assert.equal(g.events.filter(e=>e.type==='impact').length,1)
 assert.equal(g.events.filter(e=>e.type==='land'&&e.action==='down').length,0)
})
