import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive} from '../src/drive.js'
import {course} from '../src/course.js'
import {pilot} from '../pilot.js'

const dt=1/120
const coast={gas:0,brake:0,turn:0,hand:false}
function hit(speed,angle,s=267){
 const c=new Drive()
 c.reset(s)
 c.v=speed
 c.a+=angle
 for(let n=0;n<160;n++){
   const heading=c.a
   c.tick(dt,coast,.82)
   if(c.impact){
     assert.ok(Math.abs(c.a-heading)<.04,'heading should not snap on the collision tick')
     return c
   }
 }
 throw new Error('no collision')
}
test('grazing the bridge rail deflects the nose while retaining forward momentum',()=>{
 for(const k of [-1,1]){
   const c=hit(23,k*.145)
   assert.ok(c.v>20&&c.v<23&&c.rate*k<0&&!c.crash)
   assert.equal(c.hitSide,k)
   for(let j=0;j<80;j++)c.tick(dt,coast,.82)
   assert.equal(c.contacts,4)
   assert.ok(Math.abs(c.d)<1.38&&Math.abs(c.roll)<.06&&c.v>17)
   for(let j=0;j<60;j++)c.tick(dt,{...coast,turn:-k},.82)
   assert.ok(k*c.d<1.05)
 }
})
test('bridge deck supports outboard tyres all the way to the rail',()=>{
 for(const s of [256,270,297,329,330])for(const k of [-1,1]){
   assert.equal(course.at(s,k*2.35).y,course.base(s).y)
 }
})
test('steeper hits dissipate more energy and a nose-first impact does not cause a barrel roll',()=>{
 const v=c=>Math.hypot(c.v,c.lateral)
 const shallow=hit(23,.145),steep=hit(23,.45),front=hit(23,1.49)
 assert.ok(v(steep)<v(shallow)&&v(front)<v(steep))
 for(let n=0;n<85;n++)front.tick(dt,coast,.82)
 assert.equal(front.crash,0)
 assert.ok(v(front)<9)
})
test('major impacts on opposite rails rotate in opposite directions and follow gravity',()=>{
 for(const k of [-1,1]){
  const c=hit(31,.69*k)
  const s=c.s
  assert.ok(c.body&&c.rr*k<0)
  let flight=0,bounce=0
  for(let n=0;n<1100&&c.settled<.95;n++){
   c.impact=0
   c.tick(dt,coast,.82)
   assert.ok(c.body)
   assert.ok(Math.abs(c.body.q.length()-1)<1e-7)
   if(!c.body.contact)flight++
   if(c.impact>.08)bounce++
  }
  assert.ok(flight>5&&bounce>0&&c.s>s+12&&c.settled>=.95)
  assert.ok(c.body.omega.length()<.59)
  if(k===1)assert.ok(Math.abs(c.roll)>2.65)
 }
})
test('a rollover that lands upright returns control without resetting the car',()=>{
 const c=new Drive()
 c.reset(155);c.v=22;c.gear=4
 let angle=0
 for(let n=0;n<1000;n++){
  const u=c.s>187?{...coast,turn:1,gas:1}:pilot(c,.89)
  c.tick(dt,u,.82)
  angle=Math.max(angle,Math.abs(c.flip))
  if(angle>1&&!c.body)break
 }
 assert.ok(angle>Math.PI&&!c.body&&c.s>220)
 // The nose faces the bank. Back away under driver input.
 const side=c.d
 for(let j=0;j<130;j++)c.tick(dt,{...coast,brake:1},.82)
 assert.ok(c.v< -2&&c.d<side-1&&c.contacts>=2&&!c.crash)
})
