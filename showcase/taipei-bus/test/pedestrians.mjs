// Count actual skinned meshes on both pavements of the bus's street.
// Stop at fixed positions for image pairs, keeping the 60 Hz clock and
// traffic seed identical. Live frame delivery is sampled separately.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {streets} from '../src/road-grid.js'

const folder=process.env.BUS_SHOTS||'/private/tmp/taipei-pedestrians'
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const shots=[
  ['lane28',20,130],['lane36',18,87],['south',11,457],['local',14,263],
  ['shifu',1,57],['lane58',19,130],['north',10,353],['west',12,323],
  ['east',13,463],['bridge',16,120],['right',15,283],['lane12',17,61],
  ['zhongxiao',0,242],['songzhi',2,260],['songren',3,313],['songgao',4,91],
  ['songshou',5,280],['xinyi',6,461],['songzhiEast',7,70],['shifuEast',8,84],['keelung',9,270]
].map(([name,i,s])=>{
  const t=streets[i],offset=t.kind==='lane'?2.02:t.half-1.83
  return {name,i,s,...t.at(s,offset),yaw:t.yaw,offset,half:t.half,front:t.front}
})
const errors=[],samples=[],perf=[]
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  await mkdir(folder,{recursive:true})
  const p=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-TW',deviceScaleFactor:1})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,200))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('v')
  const snap=async(name,lens)=>{
    const matrix=await p.evaluate(lens=>{
      const mat=busQA.lens(lens)
      for(let i=0;i<8;i++)busQA.sample()
      return mat
    },lens)
    await p.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:96})
    return matrix
  }
  const stage=place=>p.evaluate(({x,z,yaw})=>busQA.run(1,b=>{
    Object.assign(b,{x,z,yaw,speed:0,steer:0,hand:true,drift:0,spin:0,rebound:0,roll:0,pitch:0,view:1})
    return {commands:[],keys:{}}
  }),place)
  for(const place of shots) {
    await stage(place)
    const row=await p.evaluate(({name,x,z,yaw,front,half,offset})=>{
      busQA.lens(null)
      let near
      busQA.run(419,(b,v)=>{near=v;return {commands:[],keys:{}}})
      const cs=Math.cos(yaw),sn=Math.sin(yaw)
      const onRoad=v=>Math.abs((v.x-x)*cs-(v.z-z)*sn+offset)
      const people=near.filter(v=>v.walkerId && !v.fall && busQA.walker(v.walkerId))
      const walking=people.filter(v=>v.stepping && onRoad(v)<front)
      const crossing=walking.filter(v=>onRoad(v)<half && Math.abs(Math.sin(v.yaw-yaw))>.9)
      const b=busQA.snapshot()
      const {calls,triangles}=busQA.sample()
      return {name,x:b.x,z:b.z,time:b.time,people:people.length,walking:walking.length,
        crossing:crossing.length,calls,triangles,crashes:b.crashes}
    },place)
    samples.push(row)
    console.log(place.name,row.time.toFixed(1),row.people,row.walking,row.crossing,row.calls,row.triangles,row.crashes)
    row.chase=await snap(place.name,null)
    if(samples.length<=12) {
      const u=place.half-place.offset
      row.pavement=await snap(place.name+'-walk',{eye:[u-.45,1.61,-6.7],target:[u+1.68,1.29,-15.65],field:44})
      if([0,2,3,5,6,9].includes(samples.length-1))
        row.zebra=await snap(place.name+'-zebra',{eye:[-.75,2.05,-6.65],target:[-place.offset*.63,1.19,-17],field:40})
    }
  }
  await p.evaluate(()=>busQA.lens(null))
  if(!process.env.BUS_SKIP_PERF)for(const place of shots.slice(0,5)) {
    await stage(place)
    const stats=await p.evaluate(async name=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      const frame=()=>new Promise(requestAnimationFrame)
      busQA.freeze(false)
      const t=await frame()
      while((await frame())-t<1200){}
      const start=await frame(),times=[]
      let prev=start
      while(prev-start<4300){
        const now=await frame()
        times.push(now-prev)
        prev=now
      }
      busQA.freeze()
      times.sort((a,b)=>a-b)
      return {name,size:busQA.size(),gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        fps:+(times.length*1000/(prev-start)).toFixed(1),p95:+times[Math.floor(times.length*.95)].toFixed(1),times}
    },place.name)
    console.log(place.name,stats.fps,stats.p95,stats.size)
    perf.push(stats)
  }
  await writeFile(folder+'/pedestrians.json',JSON.stringify({samples,perf,errors},null,2))
  assert.deepEqual(errors,[])
  if(!process.env.BUS_BASELINE) {
    assert.deepEqual(samples.filter(v=>v.walking<5).map(v=>v.name),[])
    assert.ok(samples.slice(0,12).some(row=>row.crossing))
  }
  await p.close()
  console.log('PASS pedestrians')
} finally {await browser.close()}
