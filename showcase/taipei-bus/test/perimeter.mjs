// Match world cameras at every end of the playable grid, including
// approaches beyond the timetabled turns. Only use the built-in QA clock.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {point,roads} from '../src/route.js'
import {onStreet} from '../src/simulation.js'

const out=process.env.BUS_SHOTS||'/private/tmp/taipei-bus-ends'
const reference=process.env.BUS_REFERENCE
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('lang','zh')
url.searchParams.set('qa','1')
const poses={},metrics={},errors=[]
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  const p=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1,locale:'zh-TW'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,360))})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA || document.querySelector('#loading span')?.textContent.includes('載入失敗'))
  assert.deepEqual(errors.slice(0,2),[])
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('v')
  const snap=async(name,b,eye,target,field=66)=>{
    assert.ok(onStreet(b),name+' is outside the playable road')
    const data=await p.evaluate(({b,eye,target,field})=>{
      busQA.run(1,state=>{
        Object.assign(state,b,{speed:0,hand:true,pitch:0,roll:0,steer:0})
        return {commands:[],keys:{}}
      })
      const camera=busQA.lens({eye,target,field})
      let stats
      for(let i=0;i<8;i++)stats=busQA.sample()
      const {time,x,z,yaw,free}=busQA.snapshot()
      return {camera,x,z,yaw,time,free,stats}
    },{b,eye,target,field})
    const {stats,...pose}=data
    assert.ok(pose.free)
    poses[name]=pose
    metrics[name]=stats
    await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:97})
    assert.deepEqual(errors.slice(0,3),[])
    console.log(name,stats.calls,stats.triangles)
  }
  for(const [i,r] of roads.entries()) {
    for (const side of [-1,1]) {
      const key='avenue-'+i+(side<0?'-start':'-end')
      const axis=side===1?r.max:r.min
      const bus=gap=>({...point(i,axis-gap*side,4.9*side),road:i,yaw:r.yaw+(side<0?Math.PI:0)})
      await snap(key,bus(36),[-.7,2.06,-6.12],[-4.6,3.68,-53],69)
      await snap(key+'-close',bus(12.25),[-.68,2.04,-6.1],[-3.9,4,-34],81)
      await snap(key+'-high',bus(17.5),[-9,19,16],[1.3,6,-45],61)
    }
    for(const s of r.cross) {
      if(s===0 || i<2 && s===r.end)continue
      for(const side of [-1,1]) {
        const bus={...point(i,s+4*side,26.9*side),road:i,yaw:r.yaw-side*Math.PI/2}
        await snap('branch-'+i+'-'+s+(side<0?'-left':'-right'),bus,[-.7,2.15,-6.14],[-4,3.9,-59],57)
      }
    }
  }
  await snap('overlook',{...point(1,174,8.94),road:1,yaw:roads[1].yaw},[-1,28,5],[144,9,-102],58)
  await snap('cityhall',{...point(0,5.33,8.94),road:0,yaw:0},[-.7,2.035,-6.12],[-4.6,2.6,-63],71)
  await writeFile(out+'/poses.json',JSON.stringify(poses,null,2))
  await writeFile(out+'/metrics.json',JSON.stringify(metrics,null,2))
  if(reference){
    const previous=JSON.parse(await readFile(reference+'/poses.json','utf8'))
    for(const [name,pose] of Object.entries(poses))assert.deepEqual(pose,previous[name],name)
  }
  console.log('PASS perimeter',Object.keys(poses).length)
} finally {await browser.close()}
