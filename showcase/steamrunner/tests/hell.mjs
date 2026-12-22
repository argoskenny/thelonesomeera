// Level 3 input replay: 60 Hz controls, 120 Hz physics, no teleporting after spawn.
import assert from 'node:assert/strict'
import {Run,STEP,inputState} from '../src/game.js'
import {drive} from './driver.mjs'

const fps=1/(2*STEP)
const start=new Run(3)
function check(label,fn){fn(); console.log('PASS',label)}
function spawn(s,clock=0){
  const g=new Run(3)
  g.cp=g.c.checkpoints.findIndex(c=>c.s===s)
  assert(g.cp>=0,'no checkpoint at '+s)
  g.t=clock; g.respawn()
  assert(g.p.s===s&&g.p.ground&&!g.p.dead)
  assert(g.foes.every(f=>f.s>s&&f.age<0))
  assert(g.rifts.every(f=>f.s>s&&!f.fired))
  assert.equal(g.boss.active,s>=1300)
  return g
}
function frame(g,i){
  g.step(i)
  g.step({...i,jump:false,boost:false,grapple:false})
}
function finish(g){
  const origin=g.p.s, hazards=g.rifts.length, guards=g.foes.length
  for(let n=0;n<fps*210&&!g.p.win&&!g.p.dead;n++) frame(g,drive(g,1))
  const msg='spawn '+origin+' m, end '+g.p.s.toFixed(2)+' m, '+(g.why||'timeout')
  assert(g.p.win&&g.p.s>=1840,msg)
  assert.equal(g.cp,g.c.checkpoints.length-1,msg)
  assert.equal(g.counts.hit??0,0,msg)
  assert.equal(g.counts.dodge??0,guards,msg)
  assert.equal(g.counts.clearFire??0,hazards,msg)
  assert.equal(g.counts.win,1)
}

check('all 25 starts board the airship without damage at two lift phases',()=>{
  assert.equal(start.c.checkpoints.length,25)
  assert(!start.c.decks.some(d=>d.type==='walk'||d.type==='train'))
  for(const {s} of start.c.checkpoints) {
    for(const t of [0,Math.PI/1.92]){
      const g=spawn(s,t)
      finish(g)
      assert.equal(g.deaths,0)
    }
  }
})

check('continuous combinations, moving lifts, missile craters and all evasions',()=>{
  const g=start, log=[], lifts=new Set(), phases=new Set()
  for(let n=0;n<fps*210&&!g.p.win&&!g.p.dead;n++){
    frame(g,drive(g,1))
    if(g.p.deck?.type==='lift')lifts.add(g.p.deck)
    phases.add(g.boss.phase)
    if(g.boss.active&&g.boss.phase!=='under')assert(g.boss.s>g.p.s,'the beast must face the player from ahead')
    if(g.boss.phase==='exit')assert(!g.p.win)
    if(g.boss.current?.kind==='missile'){
      const f=g.boss.current
      assert.equal(f.fired,f.deck.destroyed)
    }
    for(const e of g.events) log.push({...e,s:g.p.s,t:g.t})
    g.events.length=0
  }
  assert(g.p.win&&!g.deaths&&!g.counts.hit)
  assert.equal(g.counts.checkpoint,g.c.checkpoints.length-1)
  assert.equal(lifts.size,2)
  assert(g.c.decks.filter(d=>d.type==='target'&&d.destroyed&&d.drop>10).length===4)
  assert.equal(g.counts.vault,1)
  assert(g.counts.evade>=1)
  const combo=(from,to,path)=>{
    const chain=log.filter(e=>e.s>=from&&e.s<=to&&
      ['jump','wall','kick','dash','hook','release','slide','land'].includes(e.type))
    assert.deepEqual(chain.slice(0,path.split(' ').length).map(e=>e.type),path.split(' '),'sequence near '+from+' m')
  }
  for(const f of g.c.forks){
    if(f.a===1116) combo(1110,1173,'jump wall kick hook release land')
    else if(f.type==='hook')combo(f.a-4,f.b+12,'jump hook release land')
    else combo(f.a-4,f.b+10,'jump wall kick dash land')
  }
  for(const {a,b} of g.c.boosts)combo(a-4,b+5,'jump dash land'+(a===989?' slide':''))
  assert.deepEqual([...phases],['idle','face','duel','block','under','exit','aboard'])
  for(const type of ['wasp','sentry','ram']){
    const series=log.filter(e=>e.kind===type)
    assert.equal(series.length,3*g.c.sentinels[type].length)
    for(let n=0;n<series.length;n+=3){
      const triplet=series.slice(n,n+3)
      assert.deepEqual(triplet.map(e=>e.type),[type,'discharge','dodge'])
      assert(triplet[1].t-triplet[0].t>.6)
    }
  }
  assert.equal(g.counts.dodge,12)
  assert.equal(g.counts.clearFire,5)
  for(const k of ['gapClear','dodgeGun','dodgeBeam','launch','bombed','laserFire'])assert.equal(g.counts[k],4,k)
  assert.equal(g.counts.burst,36)
  const end=['alarm','roar','clamp','underpass','clearBoss','exit','board','win']
  assert.deepEqual(log.filter(e=>end.includes(e.type)).map(e=>e.type),end)
  for(const e of log.filter(x=>x.type==='lock')){
    const fired=log.find(v=>v.t>e.t&&v.type===({missile:'bombed',laser:'laserFire',gun:'burst'})[e.kind])
    assert(fired.t-e.t>.72,e.kind)
  }
  assert(!g.p.depart&&!g.counts.warning&&!g.counts.bullet)
})
check('the airship departs and the furnace detonates once after boarding',()=>{
 const g=start,t=g.final
 assert(g.p.win&&g.p.deck.type==='airship'&&g.boss.boarding&&!g.counts.meltdown)
 for(let i=0;i<2*fps;i++)frame(g,inputState())
 assert(g.boss.ship.flyY>5&&g.boss.ship.flyS>34&&!g.counts.meltdown)
 for(let i=0;i<7*fps;i++)frame(g,inputState())
 assert(g.counts.meltdown===1&&g.counts.shockwave===1&&g.t===t)
})

check('missed evasions cause the advertised damage after the warning',()=>{
  for(const [s,key,a,b,warning,reason] of [
    [0,'jump',37,47,'wasp','wasp'], [137,'side',145,168,'ram','ram'],
    [225,'crouch',230,250,'sentry','sentry'], [0,'jump',65,74,'ignition','burn'],
    [1375,'side',1375,1401,'burst','gun'], [1375,'crouch',1401,1440,'laserFire','laser']
  ]){
    const g=spawn(s)
    for(let n=0;n<fps*9&&!g.counts.hit;n++){
      const i=drive(g,1)
      if(g.p.s>=a&&g.p.s<=b)i[key]=0
      frame(g,i)
    }
    const hit=g.events.findIndex(e=>e.type==='hit')
    assert(g.events.slice(0,hit).some(e=>e.type===warning))
    assert.equal(g.events[hit]?.reason,reason)
    assert(g.p.stun>0&&g.counts.hit===1)
  }
})

check('skipping thrust, grapple or the wall-to-hook handoff causes a real fall',()=>{
  for(const [s,key,a,b] of [[77,'grapple',90,115],[225,'boost',269,282],
    [1095,'jump',1120,1140],[1095,'grapple',1120,1159]]){
    const g=spawn(s)
    for(let n=0;n<fps*8&&!g.p.dead;n++){
      const i=drive(g,1)
      if(g.p.s>=a&&g.p.s<=b)i[key]=false
      frame(g,i)
    }
    assert(g.p.dead&&g.why==='drop'&&g.deaths===1)
    for(let n=0;n<fps*2&&g.p.dead;n++)frame(g,inputState())
    assert(g.p.ground&&g.p.s===s&&!g.p.dead)
  }
})

check('no jump means a fall, then the broken bay is restored on retry',()=>{
 const g=spawn(1298)
 for(let n=0;n<fps*9&&!g.p.dead;n++)frame(g,{...drive(g),jump:false,boost:false})
 const d=g.c.decks.find(d=>d.type==='target')
 assert(g.why==='drop'&&g.p.dead&&d.destroyed&&d.drop>0)
 for(let n=0;n<fps*2&&g.p.dead;n++)frame(g,inputState())
 assert(g.p.s===1298&&!d.destroyed&&d.drop===0)
 finish(g)
})
check('three unavoided volleys break armour, not three bullets in a burst',()=>{
 const g=spawn(1375)
 for(let n=0;n<fps*30&&!g.p.dead;n++)frame(g,{...drive(g),side:0,crouch:false})
 assert(g.why==='overload'&&g.boss.damage===3&&g.counts.hit===3)
 g.respawn();assert.equal(g.boss.damage,0)
})
check('neither a sprint nor a jump can bypass the final slide',()=>{
 for(const jump of [false,true]){
  const g=spawn(1731)
  for(let n=0;n<fps*10&&!g.p.dead;n++){
    const i=drive(g,1)
    if(g.p.s>1770){i.crouch=false;i.jump=jump&&g.p.ground&&g.p.s>1784}
    frame(g,i)
  }
  assert(g.p.dead&&g.why==='boss'&&g.counts.devour===1&&!g.counts.exit&&!g.counts.meltdown)
  for(let n=0;n<fps*3&&g.p.dead;n++)frame(g,inputState())
  assert(g.p.s===1731&&g.boss.s>g.p.s)
  finish(g)
  assert(g.deaths===1)
  g.select(1)
  assert(!g.boss&&!g.rifts.length&&!g.fireHint&&!g.p.win&&!g.deaths)
 }
})
check('boarding requires ground contact even with a late jump',()=>{
 const g=spawn(1731)
 let airborne=false
 for(let n=0;n<fps*18&&!g.p.win;n++){
  const i=drive(g)
  if(g.p.s>1836&&!airborne){i.jump=true;airborne=true}
  frame(g,i)
  if(!g.p.ground)assert(!g.p.win)
 }
 assert(airborne&&g.p.ground&&g.p.win&&g.counts.board===1)
})

check('offset fire grilles eject debris outside the running surface',()=>{
 const g=spawn(0)
 for(const f of g.rifts){
   const d=g.c.decks.find(d=>d.a<=f.s&&d.b>=f.s)
   assert(f.edge>d.w/2&&f.deckX===d.x)
 }
})
check('early held grapple latches as the target comes into range',()=>{
 const g=spawn(77)
 const reach=g.c.anchors[0].s-23
 while(g.p.s<reach-1.4)frame(g,drive(g))
 frame(g,{...drive(g),grapple:true})
 assert(!g.p.hook)
 for(let i=0;i<10;i++)frame(g,{...drive(g),grapple:false})
 assert(g.p.hook&&g.counts.hook===1&&g.p.hookQ===0)
})
