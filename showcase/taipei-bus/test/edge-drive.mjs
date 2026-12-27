// Free-drive past the timetabled turn and use the real follow/orbit controls.
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {roads,point,project} from '../src/route.js'
import {onStreet} from '../src/simulation.js'
const out=process.env.BUS_SHOTS||'/private/tmp/edge-drive'
const reference=process.env.BUS_REFERENCE
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']})
const errors=[],poses={}
try {
  const p=await browser.newPage({viewport:{width:1600,height:900},locale:'zh-TW'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,222))})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA || document.querySelector('#loading span')?.textContent.includes('載入失敗'))
  assert.deepEqual(errors.slice(0,2),[])
  await p.evaluate(()=>busQA.freeze())
  const press=k=>p.keyboard.press(k)
  const state=()=>p.evaluate(()=>busQA.snapshot())
  const run=n=>p.evaluate(n=>busQA.run(n),n)
  const snap=async name=>{
    await p.evaluate(()=>{for(let i=0;i<10;i++)busQA.sample()})
    const b=await state()
    const {time,x,z,speed,yaw,view}=b
    assert.ok(b.free&&onStreet(b))
    poses[name]={time,x,z,speed,yaw,view}
    console.log(name,view,x.toFixed(2),z.toFixed(2),speed.toFixed(2))
    await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:97})
  }
  await press('v')
  const start=point(0,roads[0].max-94,8.8)
  await p.evaluate(start=>busQA.run(1,b=>{
    Object.assign(b,start)
    return {commands:[],keys:{}}
  }),start)
  await p.keyboard.down('w')
  await run(345)
  await snap('approach')
  await run(351)
  await p.keyboard.up('w')
  await snap('follow')
  const b=await state()
  assert.ok(roads[0].max-project(0,b.x,b.z).s<14)
  await press('c')
  await snap('orbit')
  const drag=async(dx,dy)=>{
    await p.mouse.move(800,385)
    await p.mouse.down()
    await p.mouse.move(800+dx,385+dy,{steps:8})
    await p.mouse.up()
    await run(1)
  }
  await drag(-440,0)
  await snap('side')
  await p.mouse.wheel(0,1080)
  await drag(0,22)
  await snap('zoom')
  await drag(0,264)
  await run(42)
  await snap('aerial')
  await press('c')
  await run(1)
  await snap('driver')
  assert.deepEqual(errors.slice(0,3),[])
  await writeFile(out+'/poses.json',JSON.stringify(poses,null,2))
  if(reference)assert.deepEqual(poses,JSON.parse(await readFile(reference+'/poses.json','utf8')))
  console.log('PASS edge-drive')
} finally {await browser.close()}
