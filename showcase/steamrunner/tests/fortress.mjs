// Headless physics tests. Every station is tested as an isolated attack so a
// successful previous evade or temporary invulnerability cannot mask a defect.
import assert from 'node:assert/strict'
import {Run,STEP,inputState} from '../src/game.js'
import {stepFoes} from '../src/foes.js'

const g=new Run(2)
const check=(label,f)=>{f();console.log('PASS',label)}
check('unique encounter positions and clear approaches',()=>{
 assert.equal(g.foes.length,17)
 for(const f of g.foes){
  const distance=f.s-g.c.checkpoints.filter(p=>p.s<f.s).at(-1).s
  assert(distance>=f.trigger,'short run-up '+f.s)
  assert(f.w>5&&Number.isFinite(f.y))
 }
})
for(const kind of ['wasp','sentry','ram']){
 for(const evade of [false,true])check(kind+(evade?' evade':' hit'),()=>{
  for(const f of new Run(2).foes.filter(f=>f.type===kind)){
    const r=new Run(2),p=r.p
    r.foes=[f]
    Object.assign(p,{s:f.s-f.trigger,x:f.x,y:f.y,iframes:0})
    for(let n=0;n<4/STEP;n++){
      const d=f.s-p.s
      if(evade){
        if(kind==='ram'&&d<17)p.x=f.x+2.6
        if(kind==='sentry'&&d<6)p.height=1
        if(kind==='wasp'&&d<4)p.y=f.y+1
      }
      stepFoes(r,STEP)
      if(n<70)assert(!f.armed&&!f.hit)
      if(f.spent)break
      p.s+=STEP*(f.s>934&&f.s<1266?24.2:12.7)
    }
    assert(f.spent)
    assert.equal(f.hit,!evade)
    assert.deepEqual(r.events.map(e=>e.type),[kind,'discharge',evade?'dodge':'hit'])
    if(!evade)assert(p.stun>0&&r.events.at(-1).reason===kind)
  }
 })
}
check('all 15 checkpoint starts are grounded with a fresh garrison',()=>{
 for(let k=0;k<g.c.checkpoints.length;k++){
  g.cp=k;g.respawn()
  g.step(inputState())
  const s=g.c.checkpoints[k].s
  assert(g.p.ground&&g.p.s===s&&!g.p.dead)
  assert(g.foes.every(f=>f.s>s&&f.age===-1))
 }
})
check('charge each dynamo once, survive respawn, reset between runs',()=>{
 g.reset()
 for(const a of g.c.anchors.filter(a=>a.coupling)){
  for(let repeat=0;repeat<2;repeat++){
   g.respawn()
   g.p.s=a.s-14;g.p.x=a.x
   g.step({...inputState(),grapple:true,hold:true})
   assert(g.p.hook)
  }
 }
 assert.equal(g.charged.size,3)
 assert.equal(g.counts.coupling,3)
 g.cp=14;g.respawn();g.step(inputState())
 assert.equal(g.p.depart-g.t,16.5)
 g.reset();g.cp=14;g.respawn();g.step(inputState())
 assert.equal(g.p.depart-g.t,13.5)
})
check('falling into a sluice and switching back to the city',()=>{
 g.reset()
 g.p.x=6;g.p.ground=false;g.p.deck=null
 for(let k=0;k<150;k++)g.step(inputState())
 assert.equal(g.why,'water')
 assert.equal(g.deaths,1)
 for(let k=0;k<140;k++)g.step(inputState())
 assert(g.p.ground&&g.p.s===0)
 g.select(1)
 assert(g.c.level===1&&g.c.train===9&&g.foes.length===0&&g.deaths===0)
})
