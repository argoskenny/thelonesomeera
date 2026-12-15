import test from 'node:test'
import assert from 'node:assert/strict'
import {course} from '../src/course.js'
import {Drive} from '../src/drive.js'
import {pilot} from '../pilot.js'

const step=1/120
const throttle={gas:1,brake:0,turn:0,hand:false}
const brakes={gas:0,brake:1,turn:0,hand:false}
test('ground, bridge and water depth agree at course boundaries',()=>{
 for(let s=-4;s<=course.length+10;s+=.5){
  let m=course.base(s)
  assert.ok(m.w>=2.62&&m.w<=6)
  for(const d of [-2.36,-.94,0,.94,2.36]){
   let p=course.at(s,d)
   assert.ok(Number.isFinite(p.y+p.z+p.x+p.depth))
   assert.ok(p.depth>=0&&p.depth<.28)
   if(s>=256&&s<=330)assert.ok(p.bridge&&p.depth===0)
  }
 }
 assert.ok(course.at(235,.94).depth>.13)
 assert.ok(course.at(235,-.94).depth<.05)
})
test('AWD launch shifts up, braking transfers load and allows reverse',()=>{
 const c=new Drive()
 for(let i=0;i<329;i++)c.tick(step,throttle,.8)
 assert.ok(c.v>11&&c.gear>=2)
 for(let i=0;i<65;i++)c.tick(step,brakes,.8)
 assert.ok(c.forward<0)
 for(let i=0;i<264;i++)c.tick(step,brakes,.8)
 assert.ok(c.v<0&&c.gear===-1)
})
test('four independently sampled suspension positions settle at rest',()=>{
 const c=new Drive()
 c.reset(235)
 for(let i=0;i<360;i++)c.tick(step,{...throttle,gas:0},.8)
 assert.equal(c.contacts,4)
 assert.ok(Math.abs(c.vy)<.001)
 assert.ok(c.wheels[1].travel!==c.wheels[0].travel)
})
test('countersteering across right-hand water permits a clean crossing',()=>{
 const c=new Drive()
 let depth=0
 for(let i=0;i<2200&&c.s<329;i++){
  c.tick(step,pilot(c,.89),.82)
  if(c.s>230&&c.s<242)depth=Math.max(depth,c.wheels[1].depth)
  assert.ok(!c.crash&&!c.impact)
 }
 assert.ok(depth>.14&&c.s>=329&&Math.abs(c.d)<.95)
})
test('shoulder trip continues down the road, settles on its side and resets cleanly',()=>{
 const c=new Drive()
 for(let i=0;i<2100&&c.s<329;i++){
  const u=pilot(c,.89)
  if(c.s>187)u.turn=1
  c.tick(step,u,.82)
  if(c.settled>.95)break
 }
 // A shoulder impact can stop on the door instead of being forced onto the roof.
 assert.ok(c.s>221&&c.s<256&&c.settled>.95)
 assert.ok(Math.abs(Math.cos(c.roll))<.4&&c.body.v.length()<.64)
 assert.ok(Math.abs(c.d)>1)
 c.reset(191)
 assert.equal(c.flip,0);assert.equal(c.v,0);assert.equal(c.s,191)
})
test('complete stage under input control with actual airtime and touchdown',()=>{
 const c=new Drive()
 let n=0,air=0,land=0,cp=0
 while(c.s<course.length&&n<21600){
  c.tick(step,pilot(c,.89),.82)
  assert.ok(!c.crash)
  if(c.contacts===0)air++
  if(c.land>0)land++
  if(c.s>=course.checks[cp])cp++
  n++
 }
 assert.ok(n*step>=120&&n*step<180&&c.s>=course.length)
 assert.ok(air>10&&land>0)
 assert.equal(cp,5)
})
