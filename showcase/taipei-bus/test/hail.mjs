// Wait at the first door for a full signal before opening. Keep the camera
// fixed relative to the bus, even when the suspension settles.
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {Euler,Quaternion,Vector3} from 'three'
import {stops,point} from '../src/route.js'
import {pilot} from './pilot.js'
const base=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
base.searchParams.set('lang','zh')
base.searchParams.set('qa','1')
const out=process.env.BUS_SHOTS||'/private/tmp/bus-hail'
const reference=process.env.BUS_REFERENCE
const mode=process.argv[2]
const film=mode==='film'
const driver=pilot.toString().replace('pilot(b,obstacles)','pilot(b,obstacles,navigation,project,stops)')
const errors=[],poses={}
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  const viewport=film?{width:1280,height:720}:{width:1920,height:1080}
  const p=await browser.newPage({viewport,deviceScaleFactor:1,locale:'zh-TW',reducedMotion:'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,800))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await p.goto(base.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('Enter')
  const side=[[1.365,1.62,-5.76],[2.28,1.535,-4.55],50]
  const street=[[1.35,1.55,-5.57],[2.35,1.42,-3.79],44]
  const front=[[1.345,1.64,-4.58],[2.22,1.615,-4.54],58]
  const hand=[[1.32,1.62,-5.12],[2.19,1.606,-4.60],58]
  const line=[[1.36,1.62,-5.95],[2.29,1.45,-3.5],48]
  const middle=[[-.68,1.82,-5.18],[.59,1.54,-4.87],53]
  const portrait=[[-.78,2.057,-5.14],[.38,1.745,-4.8],46]
  const close=[[-.73,2.03,-5.34],[.42,1.84,-4.8],42]
  const posesAt=[
    [1,'wait',side],[18,'raise',side],[42,'palm',side],[55,'signal',side],
    [68,'street',street],[69,'line',line],[70,'front',front],[87,'wave',side],
    [112,'hold',side],[133,'end',side],[145,'lower',side],[166,'ready',side],
    [196,'board',middle],[260,'tap',middle],[280,'first',close]
  ]
  let tick=0,frame=0
  const step=n=>p.evaluate('busQA.run('+n+(tick>=132?','+driver:'')+')')
  const advance=async n=>{
    if(tick<132&&tick+n>132) {
      const a=132-tick
      await step(a)
      tick=132
      n-=a
    }
    if(n)await step(n)
    tick+=n
  }
  const state=()=>p.evaluate(()=>busQA.snapshot())
  // Keep the platform centre fixed in world space on curves as well as
  // straight approaches. Invert the chassis pose including its suspension.
  function platform(b) {
    const {road,s}=stops[b.stop]
    const inverse=new Quaternion().setFromEuler(new Euler(b.pitch,b.yaw,b.roll,'YXZ')).invert()
    const heave=Math.sin(b.distance*1.74)*.009*Math.min(1,b.speed*.14)
    const local=(x,y,z)=>{
      const pos=point(road,s-.8-z,11.16+x)
      return new Vector3(pos.x-b.x,y-.008-heave,pos.z-b.z).applyQuaternion(inverse).toArray()
    }
    return [local(-1.56,1.69,1.73),local(.12,1.45,.12),43]
  }
  let last,camera
  const shot=async(at,name,lens)=>{
    if(at>tick+7)await advance(at-tick-7)
    if(lens!==last||!film){
      const [eye,target,field]=lens
      camera=await p.evaluate(l=>busQA.lens(l),{eye,target,field})
      last=lens
    }
    while(tick<at)await advance(1)
    const {x,z,time,stop,crashes,boarded,boardProgress}=await state()
    const key=film?String(frame++).padStart(4,'0'):name
    poses[key]={camera,x,z,time,stop,crashes,at,boarded,boardProgress}
    await p.screenshot({path:out+'/'+key+'.jpg',type:'jpeg',quality:film?95:98})
    if(!film || frame%30===0)console.log(key,at,stop,boarded,boardProgress.toFixed(2))
    assert.deepEqual(errors.slice(0,2),[])
  }
  if(film){
    for(let i=1;i<=180;i++)await shot(i,'wave',i>60&&i<=130?hand:side)
  }else{
    for(const spec of posesAt)await shot(...spec)
    if(mode!=='scout'){
      let count=1
      const seen=new Set(['stop-1-1'])
      while(tick<23000 && count<18) {
        const b=await state()
        if(b.done)break
        const name='stop-'+(b.stop+1)+'-'+(b.boarded+1)
        if(b.boardProgress>.71 && !seen.has(name)){
          const at=tick+Math.max(1,Math.round((.952-b.boardProgress)*97.2))
          await shot(at,name,portrait)
          seen.add(name)
          count++
        } else if(b.time>1 && b.stop>0 && b.nav.distance<34 && b.nav.distance>8 && !seen.has('wave-'+b.stop)) {
          await shot(tick+1,'wave-'+b.stop,platform(b))
          seen.add('wave-'+b.stop)
        } else await advance(b.nav.distance>40?60:12)
      }
      assert.equal(count,18)
    }
  }
  await writeFile(out+'/poses.json',JSON.stringify(poses,null,2))
  if(reference) {
    const old=JSON.parse(await readFile(reference+'/poses.json','utf8'))
    for(const [name,row] of Object.entries(poses))assert.deepEqual(row,old[name])
  }
  console.log('PASS hail',Object.keys(poses).length)
} finally {await browser.close()}
