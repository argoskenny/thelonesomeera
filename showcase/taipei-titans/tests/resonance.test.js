import test from 'node:test'
import {strict as assert} from 'node:assert'
import {resonances} from '../src/resonance.js'
const meanSquare=a=>a.reduce((s,v)=>s+v*v,0)/a.length
for(const rate of [44100,48000])test('Impact layers at '+rate+' Hz retain headroom, decay and stereo detail',()=>{
 const ctx={
   sampleRate:rate,
   createBuffer(n,size){
     const channels=Array.from({length:n},()=>new Float32Array(size))
     return {length:channels[0].length,getChannelData:i=>channels[i]}
   }
 }
 const bank=resonances(ctx)
 for(const [key,b] of Object.entries(bank)){
   const a=b.getChannelData(0)
   assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1),key)
   const tail=meanSquare(a.slice(-.11*rate))
   assert.ok(tail<meanSquare(a)*.2,key+' tail')
   if(key!=='motor'){
     const r=b.getChannelData(1)
     const side=meanSquare(a.map((v,i)=>r[i]-v))
     assert.ok(side>1e-5,key+' stereo')
   }
 }
 assert.ok(bank.impact.length>bank.foot.length)
 assert.ok(bank.quake.length>bank.impact.length)
})
