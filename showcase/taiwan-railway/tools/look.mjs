// Run against the local Vite dev server. No test controls are exposed in game builds.
// e.g. GAME_URL=http://127.0.0.1:5173/ node tools/look.mjs /tmp/rail-look
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir=process.argv[2]
assert.ok(dir,'Pass a directory for captures')
await mkdir(dir,{recursive:true})
const scenes={
  platform:[0,1], cab:[0,0], turn:[1280,0], sea:[1342,2],
  train:[1740,1], sunset:[7390,2,3], mist:[566,3,1],
  wet:[1440,2,2], rain:[262,1,2], river:[3290,2], village:[3645,3],
  tunnel:[1005,0], portal:[1205,0], meeting:[1936,0,0,93],
  sidelight:[7360,0,3], stop:[4061,1], orbit:[1590,2,0,0,290,-36], drops:[1260,0,2]
}
const names=process.argv.slice(3)
const mobile=!!process.env.PHONE
const viewport=mobile?(process.env.PHONE==='portrait'?{width:390,height:844}:{width:844,height:390}):{width:1440,height:830}
const quality=Number(process.env.QUALITY??(mobile?0:2))
const count=Number(process.env.FRAMES??0)
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try {
  const page=await browser.newPage({viewport,locale:'zh-TW',hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?3:1})
  page.on('console',m=>{
    if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1400))}
    if(m.type()==='warning'&&/WebGL|shader/i.test(m.text()))console.warn(m.text().slice(0,320))
  })
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  const dimensions=await page.evaluate(async quality=>{
    const {createWorld}=await import('/src/world.js')
    const {newTrip}=await import('/src/simulation.js')
    const {random}=await import('/src/route.js')
    Math.random=random(858)
    const cfg={lang:'zh',weather:0,quality}
    document.getElementById('menu').hidden=true
    const canvas=document.getElementById('world')
    const world=createWorld(canvas,cfg)
    const t=newTrip()
    await world.ready
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    window.runScene=async ([s,mode,weather=0,time=0,x=0,y=0],frames)=>{
      cfg.weather=weather
      world.change(mode)
      world.rotate(x,y)
      const speed=s===0?0:22
      t.v=speed
      t.doors=speed?0:1
      t.notch=speed?4:0
      t.target=s>4080?2:1
      const draw=i=>{
        t.s=s+speed*i/60
        t.time=(time||s/22)+i/60
        world.draw(t,1/60)
      }
      for(let i=-16;i<=0;i++) {
        await frame()
        draw(i)
      }
      const times=[]
      if(frames){
        for(let i=1;i<=30;i++) {await frame();draw(i)}
        let last=await frame()
        for(let i=31;i<=frames+30;i++){
          draw(i)
          const clock=await frame()
          times.push(clock-last)
          last=clock
        }
      }
      return times
    }
    await window.runScene([0,0],0)
    return [canvas.width,canvas.height]
  },quality)
  await page.waitForTimeout(450)
  const details={viewport,dimensions,quality,frames:count,scenes:{}}
  console.log(dir,dimensions,quality)
  for(const name of names.length?names:Object.keys(scenes)){
    assert.ok(scenes[name])
    const times=await page.evaluate(args=>window.runScene(...args),[scenes[name],count])
    const stats={pose:scenes[name]}
    if(count) {
      stats.fps=Math.round(10000*count/times.reduce((a,b)=>a+b))/10
      times.sort((a,b)=>a-b)
      stats.p50=Number(times[Math.floor(count*.5)].toFixed(2))
      stats.p95=Number(times[Math.floor(count*.95)].toFixed(2))
    }
    console.log(name,stats)
    details.scenes[name]=stats
    if(!count)await page.screenshot({path:join(dir,name+'.png'),scale:mobile?'css':'device'})
    assert.deepEqual(errors,[])
  }
  await writeFile(join(dir,'capture.json'),JSON.stringify(details,null,2))
}finally{await browser.close()}
