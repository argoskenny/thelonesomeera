// Reproduce each former curb strike with the same setup and throttle input.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {point,roads} from '../src/route.js'
const folder=process.env.BUS_SHOTS||'/private/tmp/free-roads'
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('lang','zh')
url.searchParams.set('qa','1')
const old=process.env.BUS_BASELINE==='1'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const results=[],errors=[]
try {
  await mkdir(folder,{recursive:true})
  const p=await browser.newPage({viewport:{width:1600,height:900}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,164))})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('v')
  const run=t=>p.evaluate(t=>busQA.run(t),t)
  const snap=async name=>{
    await p.evaluate(()=>{for(let j=0;j<8;j++)busQA.sample()})
    await p.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:96})
  }
  async function drive(road,yaw,origin,name){
    const initial={...origin,yaw,road}
    const start=await p.evaluate(initial=>{
      busQA.run(1,b=>{
        Object.assign(b,initial,{speed:7,steer:0,accel:0,brake:0,power:1,hand:false,reverse:false,drift:0,spin:0,
          rebound:0,roll:0,pitch:0,signal:0,note:'',until:0,curbRelease:0,view:1})
        return {commands:[],keys:{}}
      })
      return busQA.snapshot()
    },initial)
    if(name==='avenue-0-end'||name==='branch-0-140-right')await snap(name+'-start')
    await p.keyboard.down('w')
    await run(326)
    await p.keyboard.up('w')
    const b=await p.evaluate(()=>busQA.snapshot())
    const advance=(start.x-b.x)*Math.sin(yaw)+(start.z-b.z)*Math.cos(yaw)
    const result={name,initial,time:b.time,advance,speed:b.speed,note:b.note,free:b.free,crashes:b.crashes-start.crashes}
    results.push(result)
    console.log(name,advance.toFixed(2),b.speed.toFixed(2),b.note)
    await snap(name)
  }
  for(const [id,r] of roads.entries()){
    for(const dir of [-1,1]){
      const s=dir<0?r.min+31:r.max-31
      await drive(id,r.yaw+(dir<0?Math.PI:0),point(id,s,dir*5.1),'avenue-'+id+(dir<0?'-start':'-end'))
    }
    for(const s of r.cross) {
      if(s===0 || id<2 && s===r.end)continue
      for(const d of [-1,1]){
        await drive(id,r.yaw-d*Math.PI/2,point(id,s-5.1*d,10*d),'branch-'+id+'-'+s+(d<0?'-left':'-right'))
      }
    }
  }
  await writeFile(folder+'/drives.json',JSON.stringify(results,null,2))
  assert.deepEqual(errors,[])
  assert.equal(results.length,20)
  if(!old)assert.deepEqual(results.filter(b=>!b.free||b.advance<38||b.note==='curb'),[])
  console.log('PASS',results.length)
} finally { await browser.close() }
