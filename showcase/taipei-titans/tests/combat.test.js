import test from 'node:test'
import assert from 'node:assert/strict'
import {tick,match,step,kits,skills} from '../src/combat.js'
const seeded=seed=>()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
const simulate=(g,d,fn=()=>({}))=>{for(let j=0;j<d/step;j++)tick(g,fn(j))}
function spar(i,d=4.7){
 const g=match(i,1,seeded(311)),a=g.actors[i],b=g.actors[1-i]
 g.actors[0].x=d*.5;g.actors[1].x=-d*.5;b.brain.think=200
 return {g,a,b}
}
for(const i of [0,1]){
 test(kits[i].title+' chains all three light strikes',()=>{
  const {g}=spar(i)
  simulate(g,2.18,()=>({light:true}))
  assert.deepEqual(g.events.filter(e=>e.type==='impact').slice(0,3).map(e=>e.action),['light1','light2','light3'])
 })
 for(const action of ['heavy',...skills]){
  test(kits[i].title+' / '+action+' startup, contact, cost, recovery',()=>{
   const {g,a,b}=spar(i)
   a.charge=100;const m=a.kit[action]
   tick(g,{press:action});assert.equal(a.action,action)
   if(action==='ult')assert.equal(a.charge,0)
   if(m.cool)assert.equal(a.cd[action],m.cool)
   simulate(g,m.duration*(m.beats[0]-.05))
   assert.equal(b.hp,b.kit.hp)
   if(m.grab){simulate(g,.35);assert.ok(b.held&&b.y>0)}
   simulate(g,m.duration+.22)
   assert.equal(a.action,'idle');assert.ok(!b.held&&b.y===0)
   assert.equal(b.kit.hp-b.hp,Math.round(m.damage*(i?.9:1))*(m.grab?1:m.beats.length))
   if(m.cool||action==='ult'){tick(g,{press:action});assert.equal(a.action,'idle')}
  })
 }
 test('CPU '+kits[1-i].title+' pursues, guards, dodges, and attacks',()=>{
  const set=new Set()
  for(let j=0;j<5;j++){
   const g=match(i,1,seeded(33+j)),b=g.actors[1-i]
   for(let f=0;f<6000&&g.winner===null;f++){
    tick(g,{x:i?1:-1,z:0,light:true,press:f%81===0?'heavy':undefined});set.add(b.action)
    assert.ok(g.actors.every(a=>Number.isFinite(a.x+a.z+a.hp+a.charge)&&Math.abs(a.x)<=13&&Math.abs(a.z)<=3.8))
   }
  }
  for(const k of ['move','guard','dodge','heavy'])assert.ok(set.has(k),'missing '+k)
 })
}
test('distance and evade prevent damage',()=>{
 const far=spar(0,24);tick(far.g,{press:'heavy'});simulate(far.g,2);assert.equal(far.b.hp,far.b.kit.hp)
 const {g,a,b}=spar(1);tick(g,{press:'light'});b.inv=.6;simulate(g,.65);assert.equal(a.damage,0)
})
test('timed guard parries, held guard absorbs, grapple bypasses',()=>{
 for(const [age,cmd] of [[-.21,'light'],[1,'light'],[1,'special3']]){
  const {g,a,b}=spar(1)
  tick(g,{press:cmd});if(age<0)simulate(g,-age)
  b.brain.guard=3;simulate(g,1.64)
  if(age<0){assert.equal(a.damage,0);assert.ok(g.events.some(e=>e.type==='parry'))}
  else if(cmd==='light')assert.ok(a.damage>0&&a.damage<10)
  else assert.equal(a.damage,148)
 }
})
test('guard break and rise grant distinct recovery windows',()=>{
 const {g,b}=spar(0);b.guard=1;b.brain.guard=1
 tick(g,{press:'heavy'});simulate(g,.9)
 assert.ok(g.events.some(e=>e.broken));assert.equal(b.action,'down')
 simulate(g,1.12);assert.equal(b.action,'rise');assert.ok(b.inv>0)
 simulate(g,.8);assert.equal(b.action,'idle')
})
test('time uses remaining armour fraction, KO and draw freeze input',()=>{
 for(const [a,b,w] of [[1,1,-1],[.89,.8,0],[0,.4,1]]){
  const {g}=spar(1);g.actors[0].hp*=a;g.actors[1].hp*=b;g.clock=step
  tick(g);assert.equal(g.winner,w);simulate(g,2,()=>({press:'heavy'}));assert.equal(g.winner,w)
 }
})
test('Dome scales all eight moves by 90% before final player or CPU rounding',()=>{
 for(const [cmd,base] of Object.entries({light1:59,light2:65,light3:88,heavy:152,special1:118,special2:126,special3:164,ult:348})){
  for(const player of [0,1]){
   const {g,a,b}=spar(1)
   g.player=player
   a.brain.think=200
   a.action=cmd
   a.duration=a.kit[cmd].duration
   simulate(g,a.duration+.18)
   assert.equal(b.kit.hp-b.hp,Math.round(base*.9*(player?1:.92)),cmd)
  }
 }
})
