// Drive the same shift twice, preserving the suspension, chassis-relative
// lens and nearby actors. Settle TAA at the selected tick without advancing
// the simulation or editing any of the images.
import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { pilot } from './pilot.js'

const url = new URL(process.env.BUS_URL || 'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const output = process.env.BUS_SHOTS || '/private/tmp/bus-close'
const ref = process.env.BUS_REFERENCE
const poses = {}
const errors = []
const pilotCode = pilot.toString().replace('pilot(b,obstacles)','pilot(b,obstacles,navigation,project,stops)')
await mkdir(output,{recursive:true})
const browser = await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  const viewport = {width:1920,height:1080}
  const p = await browser.newPage({viewport,deviceScaleFactor:1,locale:'zh-TW'})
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
  },process.env.BUS_QUALITY??2)
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  await p.locator('#start').click()
  let tick=0
  const advance=n=>p.evaluate('window.busQA.run('+n+','+pilotCode+')')

  const shots=[
    [2.17,'fare',0,[-.52,1.92,-5.56],[.56,1.66,-4.80],43],
    [2.35,'boarding',0,[-.73,2.03,-5.34],[.42,1.84,-4.8],36],
    [2.35,'card',0,[-.31,1.74,-4.975],[.10,1.396,-5.244],38],
    [3.88,'guest',0,[-.43,1.99,-5.54],[.59,1.86,-4.8],40],
    [5,'driver',0,[-.69,1.89,-4.47],[-.60,1.37,-5.245],50],
    [11,'platform',2,[1.57,1.5,-8.25],[4.86,1.33,-3],54],
    [11,'shop',2,[3.26,1.55,-6.6],[8.65,1.48,-3.2],44],
    [37,'bike',2,[-3.48,1.37,-5.33],[-5.45,1.08,-3.26],31],
    [37,'car',2,[-5.11,.924,-10.96],[-7.12,.77,-7.30],30],
    [53,'alloy',2,[-9.25,.616,-3.174],[-7.94,.392,-2.36],43],
    [53,'courier',2,[-4.36,1.43,-6.66],[-5.45,1.23,-5.22],37],
    [53,'taxi',2,[-9.24,.84,-5.65],[-7.20,.86,-1.92],36],
    [53,'rush',2,[-2.12,1.17,-4.63],[-4.02,.96,-.72],38]
  ]
  for(const [seconds,name,view,eye,target,field] of shots) {
    if(process.env.BUS_ONLY && !process.env.BUS_ONLY.split(',').includes(name)) continue
    const tickTarget=Math.round(seconds*60)
    const previous=await p.evaluate(()=>busQA.snapshot().view)
    for(let i=0;i<(view-previous+3)%3;i++) await p.keyboard.press('c')
    if(tickTarget>tick) await advance(tickTarget-tick)
    tick=tickTarget
    const lens={eye,target,field}
    const camera=await p.evaluate(l=>busQA.lens(l),lens)
    for(let i=0;i<10;i++) await p.evaluate(()=>busQA.sample())
    const s=await p.evaluate(()=>busQA.snapshot())
    const {x,z,yaw,view:angle,time,speed,stop,crashes,violations}=s
    const actors=await p.evaluate(()=>busQA.nearby())
    poses[name]={x,z,yaw,view:angle,time,speed,stop,crashes,violations,camera,actors,size:await p.evaluate(()=>busQA.size())}
    assert.deepEqual(poses[name].size,[viewport.width,viewport.height])
    assert.equal(angle,view)
    assert.equal(crashes+violations,0)
    await p.screenshot({path:output+'/'+name+'.jpg',type:'jpeg',quality:98})
    console.log(name,poses[name].size,await p.evaluate(()=>busQA.sample()))
    assert.deepEqual(errors.slice(0,3),[])
  }
  await p.close()
  await writeFile(output+'/poses.json',JSON.stringify(poses,null,2))
  if(ref) assert.deepEqual(JSON.parse(JSON.stringify(poses)),JSON.parse(await readFile(ref+'/poses.json','utf8')))
  console.log('PASS',ref?'matching poses':'reference')
} finally { await browser.close() }
