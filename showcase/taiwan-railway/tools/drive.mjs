// Browser acceptance run. The optional clock multiplier affects only rAF
// timestamps. Inputs, route, 90 Hz physics, rendering and stop handling are live.
import { chromium } from 'playwright'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'

const folder=process.env.CAPTURES || await mkdtemp(path.join(tmpdir(),'railway-'))
await mkdir(folder,{recursive:true})
const factor=Number(process.env.CLOCK||1)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling']})
try {
  const page=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-TW'})
  const errors=[]
  page.on('console',m=>{ if(m.type()==='error')errors.push(m.text()) })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  if(factor>1) await page.addInitScript(scale=>{
    const native=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=callback=>native(now=>callback(now*scale))
  },factor)
  console.log('Captures',folder)
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4817/')
  const capture=async name=>page.screenshot({path:path.join(folder,name+'.jpg'),quality:92})
  const press=k=>page.keyboard.press(k)
  if(process.env.RAIN) await page.locator('[data-do=weather-2]').click()
  const keyboard=!!process.env.KEYBOARD
  if(keyboard) {
    if(process.env.RAIN)await page.locator('[data-do=start]').focus()
    await press('Enter')
  }else await page.locator('[data-do=start]').click()
  await page.waitForSelector('#play:visible',{timeout:25000})
  await capture('departure')
  const wait=async predicate=>page.waitForFunction(predicate,null,{timeout:30000})
  async function depart(){
    if(keyboard) {
      await press('Enter')
      await wait(()=>document.getElementById('handle').innerText==='P5')
      return
    }
    await press('d')
    await wait(()=>document.getElementById('prompt').innerText.includes('加速'))
    for(let i=0;i<5;i++)await press('w')
  }
  await depart()
  const planned=[[282,'gate',3],[670,'portal',0],[920,'tunnel',0],[1245,'exit',0],[1440,'viaduct',2],
    [1810,'express',1],[1910,'encounter',0],[2290,'signal',0],[2680,'bore',0],[3120,'bridge',0],
    [3300,'river',2],[3650,'village',0],[4000,'arrival',0],[4300,'xikou',2],[4990,'hill',1],
    [5510,'dark',0],[5770,'pacific',3],[6020,'cliff',2],[7030,'last-tunnel',0],[7510,'seaside',0],[8180,'approach',0]]
  let camera=0,stops=0
  const deadline=Date.now()+650000
  while(Date.now()<deadline) {
    const state=await page.evaluate(()=>{
      const read=id=>document.getElementById(id).innerText
      return [read('clock'),read('station'),read('dist'),read('speed'),read('prompt'),read('handle'),document.querySelector('dialog').open]
    })
    const [time,name,dist,speed,message,notch,open]=state
    if(open)break
    const s=(name==='溪口'?4080:8400)-parseFloat(dist)*(dist.includes('km')?1000:1)
    if(planned[0] && s>=planned[0][0]-27) {
      const [,label,mode]=planned.shift()
      while(camera!==mode){await press('c');camera=(camera+1)%4}
      console.log(label,time,s,speed,message,notch)
      await capture(label)
    }
    if(message.includes('請開門')){
      console.log('stop',time,name,dist,speed)
      assert.ok(Math.abs(parseFloat(dist))<=5 && speed==='0')
      stops++
      await capture('stop-'+stops)
      await press(keyboard?'Enter':'d')
      if(stops===1) {
        await wait(()=>/關閉車門|關門發車/.test(document.getElementById('prompt').innerText))
        await depart()
      } else break
    }
    await page.waitForTimeout(125)
  }
  await wait(()=>document.querySelector('dialog').open)
  await capture('end')
  const result=await page.locator('dialog').innerText()
  console.log(result,errors)
  assert.equal(stops,2)
  assert.ok(result.includes('抵達海岬'))
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
