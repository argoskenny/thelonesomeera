// Use the same fixed-step driver on two builds. Accumulate real consecutive
// frames after each seek, including on a touch viewport with default settings.
import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { pilot } from './pilot.js'

const url = new URL(process.env.BUS_URL || 'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const output = process.env.BUS_SHOTS || '/private/tmp/bus-render'
const ref = process.env.BUS_REFERENCE
const poses = {}
const errors = []
const pilotCode = pilot.toString().replace('pilot(b,obstacles)','pilot(b,obstacles,navigation,project,stops)')
await mkdir(output,{recursive:true})
const browser = await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  for (const mobile of [false,true]) {
    const viewport = mobile ? {width:844,height:390} : {width:1920,height:1080}
    const p = await browser.newPage({viewport, hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,locale:'zh-TW'})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{
      if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|GL_OUT_OF_MEMORY/.test(m.text())){
        if(!errors.length) console.error(m.text().slice(0,3000))
        errors.push(m.text().slice(0,250))
      }
    })
    p.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
    await p.addInitScript((quality)=>{
      if(quality!==undefined) localStorage.setItem('taipei-bus-options',JSON.stringify({quality:+quality}))
      // Stop the attract camera before its first frame. This also fixes the
      // phase of camera vibration and the state of the animated city.
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=cb=>raf(t=>{
        if(window.busQA && window.requestAnimationFrame!==raf) {
          window.busQA.freeze()
          window.requestAnimationFrame=raf
        }
        cb(t)
      })
    },process.env.BUS_QUALITY)
    await p.goto(url.href,{waitUntil:'networkidle'})
    await p.waitForFunction(()=>!!window.busQA)
    await p.evaluate(()=>busQA.freeze())
    await p.locator('#start').click()
    let tick=0
    const advance=n=>p.evaluate('window.busQA.run('+n+','+pilotCode+')')
    const posesToVisit = mobile ? [[37,'phone',0],[53,'phone-bus',2],[110,'phone-turn',1]] :
      [[2.35,'tap',0],[11,'leave',0],[37,'traffic',0],[53,'exchange',2],[110,'turn',1],
       [123,'tower',0],[184,'stop',2],[211,'lights',0],[237,'xinyi',1]]
    for(const [seconds,name,view] of posesToVisit){
      if(process.env.BUS_QUICK && seconds>+process.env.BUS_QUICK) break
      const tickTarget=Math.round(seconds*60)
      const previous=await p.evaluate(()=>busQA.snapshot().view)
      for(let i=0;i<(view-previous+3)%3;i++) await p.keyboard.press('c')
      if(name==='tap') {
        await p.mouse.move(900,490)
        await p.mouse.down()
        await p.mouse.move(1160,468,{steps:10})
      }
      await advance(tickTarget-tick-16)
      for(let i=0;i<16;i++) await advance(1)
      tick=tickTarget
      const s=await p.evaluate(()=>busQA.snapshot())
      const {x,z,yaw,view:angle,time,speed,stop,crashes,violations}=s
      poses[name]={x,z,yaw,view:angle,time,speed,stop,crashes,violations}
      assert.equal(angle,view)
      assert.equal(crashes+violations,0)
      await p.screenshot({path:output+'/'+name+'.jpg',type:'jpeg',quality:97})
      if(name==='tap'){
        await p.mouse.up()
        for(let i=0;i<3;i++) await p.keyboard.press('c')
      }
      console.log(name,Math.round(speed*3.6),'km/h',await p.evaluate(()=>busQA.size()))
      assert.deepEqual(errors.slice(0,3),[])
    }
    await p.close()
  }
  await writeFile(output+'/poses.json',JSON.stringify(poses,null,2))
  if(ref) assert.deepEqual(poses,JSON.parse(await readFile(ref+'/poses.json','utf8')))
  console.log('PASS',ref?'matching poses':'reference')
} finally { await browser.close() }
