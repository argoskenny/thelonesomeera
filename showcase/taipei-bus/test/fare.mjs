// Fixed cameras attached to the bus at the same simulation ticks in each build.
import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { pilot } from './pilot.js'
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const movie=process.argv[2]==='film'
const output=process.env.BUS_SHOTS||'/private/tmp/bus-fare'
const ref=process.env.BUS_REFERENCE
const pick=process.env.BUS_ONLY?process.env.BUS_ONLY.split(','):null
const poses={},errors=[]
const pilotCode=pilot.toString().replace('pilot(b,obstacles)','pilot(b,obstacles,navigation,project,stops)')
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  const viewport=movie?{width:1280,height:720}:{width:1920,height:1080}
  const p=await browser.newPage({viewport,deviceScaleFactor:1,locale:'zh-TW',reducedMotion:'reduce'})
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,500))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await p.addInitScript(()=>localStorage.setItem('taipei-bus-options',JSON.stringify({quality:2})))
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA || /載入失敗|Loading failed/.test(document.querySelector('#loading')?.textContent))
  assert.deepEqual(errors.slice(0,3),[])
  await p.evaluate(()=>busQA.freeze())
  const press=k=>p.keyboard.press(k)
  const state=()=>p.evaluate(()=>busQA.snapshot())

  let frame=0,tick=0
  async function shot(name,at,eye,target,field) {
    if(!movie && pick && !pick.includes(name)) return
    const b=await state()
    if(ref && at===143)assert.ok(b.time-b.frontRead<.15,'no front tap at contact')
    if(ref && at===2940)assert.ok(b.time-b.rearRead<.15,'no rear tap at contact')
    const lens={eye,target,field}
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

  const arm=[[-.59,1.81,-5.23],[.34,1.51,-4.97],47]
  const pad=[[-.326,1.62,-4.86],[.146,1.418,-5.21],36]
  const door=[[.05,1.61,1.43],[.68,1.409,.86],45]
  const rear=[[.223,1.548,.911],[.803,1.399,.982],41]
  const wide=[[-.73,2.03,-5.34],[.47,1.56,-4.87],56]
  const service=[
    [95,'walk',wide],[111,'lift',arm],[120,'carry',arm],[129,'reach',arm],
    [135,'approach',pad],[143,'tap',pad],[148,'hold',arm],
    [152,'peel',pad],[158,'release',arm],[165,'lower',arm],[175,'turn',wide],[189,'away',wide],
    [241,'second',pad],[339,'third',pad],[437,'fourth',pad],[535,'fifth',pad],
    [2919,'wait',door],[2929,'rear-reach',door],[2935,'rear-tap',rear],[2940,'rear-confirm',rear],[2942,'rear-hold',door],
    [2949,'rear-release',door],[2958,'leave',door]
  ]
  const sequence=movie?[
    ...Array.from({length:84},(_,i)=>[102+i,'front',arm]),
    ...Array.from({length:45},(_,i)=>[121+i,'detail',pad]),
    ...Array.from({length:51},(_,i)=>[2916+i,'rear',rear])
  ]:service
  for(const [at,name,lens] of sequence) {
    if(pick&&!pick.includes(name)) continue
    if(!tick||at<tick) {
      if(tick) {
        await p.evaluate(()=>busQA.lens(null))
        await press('Escape')
        await p.locator('#return').click()
      }
      await press('Enter')
      tick=0
    }
    if(at>2800)while((await state()).view!==2) await press('c')
    await p.evaluate('busQA.run('+(at-tick)+','+pilotCode+')')
    tick=at
    await shot(name,at,...lens)
  }
  assert.ok(Object.keys(poses).length>0)
  await writeFile(output+'/poses.json',JSON.stringify(poses,null,2))
  if(ref){
    const old=JSON.parse(await readFile(ref+'/poses.json'))
    for(const [name,row] of Object.entries(poses)){
      assert.deepEqual(row.camera,old[name].camera)
      assert.equal(row.at,old[name].at)
    }
  }
  assert.deepEqual(errors.slice(0,3),[])
  console.log('PASS fare',Object.keys(poses).length)
} finally {await browser.close()}
