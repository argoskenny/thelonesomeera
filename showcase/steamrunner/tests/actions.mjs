import {Run,STEP,inputState} from '../src/game.js'
import {surface,moveDecks,pressure} from '../src/course.js'
import {drive} from './driver.mjs'
import assert from 'node:assert/strict'
function sample(s,x=0,t=0){
 const g=new Run();g.t=t;moveDecks(g.c,t)
 const d=g.c.decks.find(d=>d.b>d.a&&s>=d.a&&s<=d.b&&Math.abs(d.x-x)<d.w*.5)
 assert.ok(d,'missing floor at '+s)
 Object.assign(g.p,{s,x,y:surface(d,s),deck:d,train:d.type==='train'})
 g.hunters.forEach(h=>{h.s=s-41-h.i*3;h.x=x})
 g.nextCut=-1
 return g
}
function run(g,seconds,keys={}){
 for(let i=0;i<Math.round(seconds/STEP);i++)g.step({...inputState(),...keys})
 return g.p
}
function test(label,fn){fn();console.log('PASS',label)}
test('coyote time and double jump suppression',()=>{
 const g=sample(43.92)
 g.p.vs=12
 run(g,.09,{forward:1,sprint:true});assert(!g.p.ground)
 run(g,STEP,{jump:true});assert(g.p.vy>8)
 run(g,.09,{jump:true});assert.equal(g.counts.jump,1)
})
test('jump buffered while landing',()=>{
 const g=sample(20)
 Object.assign(g.p,{y:.38,vy:-5,coyote:0,ground:false,deck:null})
 run(g,STEP,{jump:true});run(g,.109)
 assert.equal(g.counts.jump,1);assert(g.p.vy>6)
})
test('vault and step assist',()=>{
 const g=sample(30.97)
 run(g,.27,{forward:1});assert(g.p.s<31.1)
 run(g,STEP,{jump:true,forward:1});run(g,.22,{forward:1})
 assert(g.p.s>32);assert(g.counts.vault)
})
test('late mantle at a ledge',()=>{
 const g=sample(43)
 Object.assign(g.p,{s:48.12,y:-.55,ground:false,jumpAge:.91,deck:null,vs:11,vy:-5})
 run(g,.14,{forward:1});assert.equal(g.counts.climb,1);assert(g.p.y>=.3)
})
test('overhead clearance, slide, uncrouch',()=>{
 const g=sample(85,4)
 run(g,.6,{forward:1});assert(g.p.s<87.3)
 run(g,.15,{forward:1,crouch:true});assert(g.p.s>87.3)
 run(g,.052,{forward:1});assert(g.p.height<=1)
 run(g,.51,{forward:1});assert(g.p.height>1.7&&g.p.s>90)
})
test('walk slope, moving platform and train carry without keys',()=>{
 let g=sample(52,2)
 run(g,1,{forward:1});assert(Math.abs(g.p.y-surface(g.p.deck,g.p.s))<.001&&g.p.y>.81)
 g=sample(520,-2)
 const x=g.p.x-g.p.deck.x
 run(g,.88);assert(Math.abs(g.p.x-g.p.deck.x-x)<1e-3)
 g=sample(1000);run(g,1);assert(g.p.train&&g.p.s>1007.9)
})
test('timer, vent damage and deck failure',()=>{
 const g=sample(490,-3,3.36)
 const v=g.c.blocks.find(q=>q.s===490)
 while(pressure(v,g.t)<3.1)g.t+=.045
 g.p.iframes=0;run(g,.12);assert.equal(g.counts.hit,1)
 const b=sample(679,4);run(b,1.84);assert(b.p.dead||b.p.y< -4)
 const a=sample(1812);a.p.depart=.25;run(a,.4);assert.equal(a.why,'ship')
})
test('gear collision, window jamb, wall contact',()=>{
 let g=sample(470,1)
 run(g,.6,{forward:1,sprint:true})
 assert(Math.abs(g.p.x-1)>2||g.p.s<473)
 g=sample(3,4);run(g,.54,{forward:1});assert(g.p.s<4.95)
 g=sample(571,-.3)
 run(g,.31,{side:1});assert(g.p.x<=.71)
})
test('pursuit closing, capture and checkpoint recovery',()=>{
 const g=sample(30)
 const d=g.p.s-g.hunters[0].s
 run(g,2);assert(g.closest<d-10)
 run(g,2);assert(g.p.dead&&g.why==='caught')
 run(g,1.46);assert(!g.p.dead&&g.deaths===1)
 for(let k=0;k<g.c.checkpoints.length;k++){
  g.cp=k;g.fail('drop');run(g,1.16)
  assert.equal(g.p.s,g.c.checkpoints[k].s)
  assert(g.p.ground&&!g.p.dead)
 }
 g.reset();assert(g.deaths===0&&g.p.s===0&&g.cp===0&&g.t===0)
})
test('warnings precede shots and crouch avoids hit',()=>{
 for(const crouch of [false,true]){
  const g=sample(1283);g.p.act=2;g.nextGun=.01
  run(g,.5);assert.equal(g.counts.warning,1);assert(!g.counts.bullet)
  run(g,1.33,{crouch});assert.equal(g.counts.bullet,1)
  assert.equal(!!g.counts.hit,!crouch)
 }
})
test('wall kick to hook, dash and slide on landing',()=>{
 const g=new Run(),chain=[]
 for(let j=0;j<16000;j++){
  const i=drive(g,2)
  g.step(i);g.step({...i,jump:false,boost:false,grapple:false})
  if(g.p.s>790)chain.push(...g.events.map(q=>q.type))
  g.events.length=0
  if(g.p.s>876)break
 }
 console.log(chain.join(' > '))
 assert.match(chain.join(','),/jump.*wall.*kick.*hook.*dash.*land.*slide/)
})
