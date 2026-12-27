// Use the same seed, lens, bus placement, and fixed-step time for coverage
// and captures. Measure frame delivery separately with the live RAF clock.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {links,streets} from '../src/road-grid.js'

const folder=process.env.BUS_SHOTS||'/private/tmp/district-traffic'
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const places=[
  ['lane36',links[8],39],['lane28',links[10],219],['north',links[0],256],
  ['local',links[4],189],['shifu',streets[1],55],['lane12',links[7],60],
  ['lane58',links[9],44],['south',links[1],525],['west',links[2],245],
  ['east',links[3],221],['bridge',links[6],76],['right',links[5],119]
].map(([name,t,s])=>({name,...t.at(s,t.half-1.69),yaw:t.yaw,width:t.half}))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling']})
const errors=[],counts=[],performanceSamples=[]
try {
  await mkdir(folder,{recursive:true})
  const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,locale:'zh-TW'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('v')
  const stage=pose=>p.evaluate(({x,z,yaw})=>busQA.run(1,b=>{
    Object.assign(b,{x,z,yaw,speed:0,steer:0,hand:true,drift:0,spin:0,rebound:0,roll:0,pitch:0,view:1})
    return {commands:[],keys:{}}
  }),pose)
  for(const place of places) {
    await stage(place)
    const row=await p.evaluate(({name,width})=>{
      let vehicles=[]
      busQA.run(60,(b,near)=>{
        vehicles=near
        return {commands:[],keys:{}}
      })
      const b=busQA.snapshot()
      const moving=vehicles.filter(v=>v.id && v.speed>.6 && !v.fall)
      const same=moving.filter(v=>Math.abs(Math.cos(v.yaw-b.yaw))>.94 &&
        Math.abs((v.x-b.x)*Math.cos(b.yaw)-(v.z-b.z)*Math.sin(b.yaw)+width-1.69)<width)
      const visible=same.filter(v=>busQA.vehicle(v.id)?.coverage>.3)
      for(let i=0;i<7;i++)busQA.sample()
      const {calls,triangles}=busQA.sample()
      return {name,time:b.time,near:moving.length,street:visible.length,small:visible.filter(v=>v.small).length,
        forward:visible.filter(v=>(b.x-v.x)*Math.sin(b.yaw)+(b.z-v.z)*Math.cos(b.yaw)>0).length,
        calls,triangles,crashes:b.crashes}
    },place)
    counts.push(row)
    console.log(row.name,row.near,row.street,row.forward,row.calls,row.triangles,row.crashes)
    await p.screenshot({path:folder+'/'+place.name+'.jpg',type:'jpeg',quality:95})
  }
  for(const place of places.slice(0,5)){
    await stage(place)
    const sample=await p.evaluate(async name=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      const gpu=gl.getExtension('WEBGL_debug_renderer_info')
      const frame=()=>new Promise(requestAnimationFrame)
      busQA.freeze(false)
      const warm=await frame()
      while((await frame())-warm<1100){}
      const start=await frame(),times=[]
      let t=start
      while(t-start<4200){
        const next=await frame()
        times.push(next-t)
        t=next
      }
      busQA.freeze()
      times.sort((a,b)=>a-b)
      return {name,renderer:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),size:busQA.size(),
        frames:times.length,fps:+(times.length*1000/(t-start)).toFixed(1),
        p95:+times[Math.floor(times.length*.95)].toFixed(1),times}
    },place.name)
    performanceSamples.push(sample)
    console.log(sample.name,sample.size,sample.fps,sample.p95)
  }
  await writeFile(folder+'/traffic.json',JSON.stringify({counts,performanceSamples,errors},null,2))
  assert.deepEqual(errors,[])
  if(process.env.BUS_BASELINE!=='1')assert.deepEqual(counts.filter(row=>row.street<3 || !row.forward),[])
  console.log('PASS districts')
} finally {await browser.close()}
