// Capture both builds at the same physics ticks. Incident cameras travel on a
// fixed world track, independent of the change in bus velocity after a hit.
import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { Euler, Vector3 } from 'three'
import assert from 'node:assert/strict'
import { pilot } from './pilot.js'
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const movie=process.argv[2]==='film'
const output=process.env.BUS_SHOTS||'/private/tmp/bus-motion'
const ref=process.env.BUS_REFERENCE
const pick=process.env.BUS_ONLY?.split(',')
const poses={},errors=[]
const pilotCode=pilot.toString().replace('pilot(b,obstacles)','pilot(b,obstacles,navigation,project,stops)')
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  const viewport=movie?{width:1280,height:720}:{width:1920,height:1080}
  const p=await browser.newPage({viewport,deviceScaleFactor:1,locale:'zh-TW',reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,500))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await p.addInitScript(()=>localStorage.setItem('taipei-bus-options',JSON.stringify({quality:2})))
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  const press=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
  const state=()=>p.evaluate(()=>busQA.snapshot())
  const drive=n=>p.evaluate(n=>busQA.run(n),n)
  let frame=0,tick=0
  async function begin(free=false,wait=0) {
    if((await state()).mode==='drive') {
      await up('w')
      await p.evaluate(()=>busQA.lens(null))
      await press('Escape')
      await p.locator('#return').click()
    }
    await press(free?'v':'Enter')
    tick=wait
    if(free) {
      await press('c')
      if(wait)await drive(wait)
      await down('w')
    }
  }
  function toLocal([x,y,z],b) {
    const heave=Math.sin(b.distance*1.74)*.009*Math.min(1,b.speed*.14)
    return new Vector3(x-b.x,y-.008-heave,z-b.z)
      .applyEuler(new Euler(-b.pitch,-b.yaw,-b.roll,'ZXY')).toArray()
  }
  async function shot(name,at,eye,target,field,world=false) {
    if(!movie && pick && !pick.includes(name)) return
    const b=await state()
    const lens=world?{eye:toLocal(eye,b),target:toLocal(target,b),field}:{eye,target,field}
    const camera=await p.evaluate(l=>busQA.lens(l),lens)
    const file=movie?String(frame++).padStart(4,'0'):name
    if(!movie) for(let i=0;i<8;i++)await p.evaluate(()=>busQA.sample())
    await p.screenshot({path:output+'/'+file+'.jpg',type:'jpeg',quality:movie?93:98})
    const {x,z,time,speed,crashes,incident,brake,power,emergency,pay}=b
    poses[file]={name,at,time,camera,x,z,speed,crashes,incident,pay,brake,power,emergency}
    if(!movie||frame%30===0) {
      console.log(file,at,b.view,x.toFixed(1),z.toFixed(1),+(speed*3.6).toFixed(1),crashes,incident?.type)
      assert.deepEqual(await p.evaluate(()=>busQA.size()),[viewport.width,viewport.height])
      assert.deepEqual(errors.slice(0,3),[])
    }
  }
  const front=[[3.86,1.19,-5.91],[1.44,1.07,-4.69],46]
  const fare=[[-.73,2.03,-5.34],[.47,1.56,-4.87],56]
  const rear=[[3.68,1.41,-.93],[.78,1.23,.36],44]
  const aisle=[[.19,1.58,1.42],[-.19,1.26,-1.26],48]
  const platform=[[3.94,1.37,-6.49],[1.58,1.14,-4.69],45]
  const service=[
    [63,'walk',0,...platform],[78,'step',0,...front],[89,'threshold',0,...platform],
    [105,'reach',0,...fare],[120,'raise',0,...fare],[130,'fare',0,...fare],
    [140,'tap',0,[-.38,1.69,-4.89],[.095,1.412,-5.24],43],
    [162,'withdraw',0,...fare],[180,'turn',0,...fare],
    [255,'aisle',0,...aisle],[382,'seat',0,...aisle],
    [2912,'ready',2,...rear],[2930,'return',2,...rear],[2953,'door',2,...rear],
    [2963,'down',2,...rear],[2984,'leave',2,...rear]
  ]
  const has=names=>movie||!pick||names.some(name=>pick.includes(name))
  if(has(service.map(row=>row[1]))) {
    await begin()
    const itinerary=movie?[
      ...Array.from({length:99},(_,i)=>[47+i*2,'board',0,...(i<30?front:fare)]),
      ...Array.from({length:60},(_,i)=>[268+i*2,'aisle',0,...aisle]),
      ...Array.from({length:66},(_,i)=>[2871+i*2,'exit',2,...rear])
    ]:service
    for(const [at,name,view,...lens] of itinerary) {
      if(!has([name])) continue
      while((await state()).view!==view) await press('c')
      await p.evaluate('busQA.run('+(at-tick)+','+pilotCode+')')
      tick=at
      await shot(name,at,...lens)
    }
    assert.equal((await state()).crashes,0)
  }
  async function collision(type,at,x,z,wait,rate,side) {
    const moments=[-8,8,21,37,57]
    const names=['approach','strike','flight','fall','slide'].map(key=>type+'-'+key)
    if(!has(names))return
    if(tick>=at-14 || wait)await begin(true,wait)
    for(const offset of movie?Array.from({length:75},(_,i)=>i-13):moments) {
      const name=movie?type:names[moments.indexOf(offset)]
      if(!has([name])) continue
      await drive(at+offset-tick)
      tick=at+offset
      const center=z-rate*offset/60
      await shot(name,tick,[x+side*(type==='bike'?3.35:4.95),1.62,center-(type==='bike'?3.65:3.15)],[x,1.33,center],type==='scooter'?36:40,true)
    }
    const b=await state()
    if(!pick) {
      assert.ok(b.tickets.some(i=>i.type===type))
      if(ref) {
        assert.ok(b.tickets.some(i=>i.type===type && i.ejected))
        assert.ok(!b.emergency && b.power>.9 && b.brake<.001 && b.speed>9)
      }
    }
  }
  if(has(['scooter','bike']) || pick?.some(n=>/^(scooter|bike)-/.test(n))) {
    await begin(true)
    await collision('scooter',815,9.73,-22.97,0,14,1)
    await collision('bike',1547,10.38,-211.63,0,13.47,1)
  }
  await collision('pedestrian',1183,8.83,-51.51,240,15.95,-1)
  if(movie)assert.equal(frame,450)
  if(!movie && has(['skid','front-damage','taxi-damage','scene'])) {
    const reference=ref?JSON.parse(await readFile(ref+'/poses.json','utf8')):null
    async function damageShot(name,at,eye,target,field) {
      const b=await state()
      const world=p=>new Vector3(...p).applyEuler(new Euler(b.pitch,b.yaw,b.roll,'YXZ'))
        .add(new Vector3(b.x,.008+Math.sin(b.distance*1.74)*.009*Math.min(1,b.speed*.14),b.z)).toArray()
      const rig=reference?.[name].rig??[world(eye),world(target)]
      await shot(name,at,...rig,field,true)
      if(poses[name])poses[name].rig=rig
    }
    await begin()
    await press('f')
    await drive(570)
    await press('f')
    await drive(80)
    await press('Space')
    await down('w')
    await drive(450)
    await down('a')
    await drive(78)
    await up('a')
    await down('d')
    await drive(78)
    await up('d')
    await drive(102)
    await press('c')
    await press('c')
    await drive(4)
    assert.equal((await state()).incident.type,'taxi')
    await damageShot('skid',1362,[-5.9,1.83,-8.23],[0,1.12,-5.91],41)
    await up('w')
    await press('Space')
    await drive(112)
    await press('b')
    await press('Space')
    await down('w')
    await drive(128)
    await up('w')
    await damageShot('taxi-damage',1602,[1.89,1.23,-5.99],[0,.768,-8.36],40)
    await damageShot('front-damage',1602,[-1.94,1.09,-8.32],[0,.88,-5.85],40)
    await damageShot('scene',1602,[-4.22,2.03,-7.37],[0,1.16,-7.69],46)
  }
  if(ref) {
    const previous=JSON.parse(await readFile(ref+'/poses.json','utf8'))
    for(const [key,row] of Object.entries(poses)){
      const match=previous[key]
      assert.equal(row.at,match.at)
      assert.ok(row.camera.every((n,i)=>Math.abs(n-match.camera[i])<.00001),key+' camera changed')
    }
  }
  await writeFile(output+'/poses.json',JSON.stringify(poses,null,2))
  await p.close()
  console.log('PASS',Object.keys(poses).length,ref?'matching cameras':'reference')
} finally { await browser.close() }
