// Physics-only regressions. Do not depend on frame rate or trigger the
// ending from the rendering code: a paused game must freeze every cue.
import {Run,STEP,inputState} from '../src/game.js'
import {drive} from './driver.mjs'
import {sortie,patrolPose} from '../src/airspace.js'
import assert from 'node:assert/strict'
for(const level of [1,2]){
 const g=new Run(level)
 const cues=['launchPort','launchStarboard','struck','down','breakup']
 const end=[]
 for(let i=0;i<220/STEP&&g.winT<sortie.duration+1;i++){
   g.step(g.p.win?inputState():drive(g,1))
   for(const q of g.events)if(cues.includes(q.type)){
     assert(g.p.win&&!g.p.dead)
     end.push(q.type)
   }
   g.events.length=0
 }
 assert(g.p.win&&g.final===g.t)
 assert.deepEqual(end,cues)
 assert(!g.shots.length)
 const start=g.p.s
 for(const t of [0,5.4,31.7,170]){
   const a=patrolPose(level,start,t,sortie.hit-.01)
   const b=patrolPose(level,start,t,sortie.breakup)
   assert(b.y<a.y-14&&b.s>a.s&&Math.abs(b.roll-a.roll)>2)
 }
 g.reset();assert(!g.p.win&&!g.winT&&!g.counts.down)
 console.log('PASS departure',level,'two launches, contact, burning fall, breakup and reset')
}
for(const mode of ['sprint','wait','checkpoint']){
 const g=new Run(3)
 if(mode==='checkpoint'){
   g.cp=g.c.checkpoints.findIndex(c=>c.s===1298)
   g.respawn()
 }
 const init=g.boss.s
 let seconds=0
 for(let i=0;i<125/STEP&&g.boss.phase!=='duel';i++){
   const prev=g.boss.s
   g.step(mode==='wait'&&g.boss.active?inputState():drive(g,1))
   assert(Math.abs(g.boss.s-prev)<1,'discontinuous charge')
   if(g.boss.phase==='face'){
     if(!seconds)assert(g.boss.s-g.p.s>=155)
     seconds+=STEP
     assert(!g.boss.current)
   }
 }
 assert.equal(g.boss.phase,'duel')
 assert(g.counts.roar===1&&g.counts.alarm===1&&g.counts.brake===1)
 assert(seconds>=2&&g.boss.s<init-90)
 assert(Math.abs(g.boss.s-g.p.s-26)<.015)
 console.log('PASS approach',mode,seconds.toFixed(2),'seconds')
}
