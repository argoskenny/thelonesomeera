import {Run} from '../src/game.js'
import {drive} from './driver.mjs'
import assert from 'node:assert/strict'
const verbose=process.argv.includes('-v')
const level=process.argv.includes('--inferno')?3:process.argv.includes('--storm')?2:1
const size=new Run(level).c.forks.length
const runs=level===3?[1]:process.argv.includes('--all')?Array.from({length:1<<size},(_,n)=>Array.from({length:size},(_,i)=>Boolean(n&(1<<i)))):[0,1]
for(const fast of runs){
 const g=new Run(level)
 for(let n=0;n<120*320;n+=2){
   const i=drive(g,fast)
   g.step(i);g.step({...i,jump:false,boost:false,grapple:false})
   const p=g.p
   for(const e of g.events){
     if(verbose&&!['break','land','blast'].includes(e.type)||e.type==='catch'||e.type==='fall')console.log(e.type,e.why||e.reason||e.kind||'',Math.round(g.t*10)/10,...[p.s,p.x,p.y,p.vs,g.closest].map(n=>n.toFixed(1)))
   }
   g.events.length=0
   if(p.win||g.deaths>3)break
 }
 console.log(fast,g.p.win,g.t.toFixed(2),g.deaths,g.p.s.toFixed(2),g.p.x.toFixed(2),g.cp,g.counts)
 if(level===2){
   assert.equal(g.counts.dodge,17)
   const boosted=Array.isArray(fast)?fast.filter((on,n)=>on&&g.c.forks[n].type==='hook').length:fast*3
   assert.equal(g.charged.size,boosted)
 }
 assert.equal(g.p.win,true);assert.equal(g.cp,g.c.checkpoints.length-1);assert.ok(g.t<300)
}
