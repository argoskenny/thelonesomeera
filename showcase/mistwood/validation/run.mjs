import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
const touch=process.argv[2]==="touch", w=+(process.env.W||(touch?390:1920)),h=+(process.env.H||(touch?844:1080))
const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch})
page.on('pageerror',err=>console.error(err))
page.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,4000))})
page.on('requestfailed', request=>console.log('failed',request.url().slice(0,200)))
const url=process.env.URL||new URL('../standalone/Mistwood.html',import.meta.url).href
const failures=[]
page.on('request',r=>{if(url.startsWith('file')&&r.url().startsWith('http'))failures.push(r.url())})
page.on('pageerror',e=>failures.push(e.message))
page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,160))})
page.on('requestfailed',r=>failures.push(r.url().slice(0,90)))
const prefix='output/playwright/'+(process.env.NAME||'v')
const shot=async n=>{await page.screenshot({path:prefix+n+'.jpg',quality:94,timeout:18000});console.log(n,await page.evaluate(()=>[window.mist?.stats,window.mist?.player.state]))}
const wait=ms=>page.waitForTimeout(ms)
const boot=Date.now()
await page.goto(url+(process.env.PARAMS||'?inspect&fixed&dusk=.03'))
try{await page.waitForSelector('body.ready canvas',{timeout:19000})}catch(e){console.log(await page.locator('body').innerText());throw e}
console.log('ready',Date.now()-boot,await page.evaluate(()=>{const gl=document.getElementById('world').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
await wait(2100)
await shot(0)
if(process.env.SHOTS){
await page.keyboard.press('h')
for(const n of process.env.SHOTS.split('')){
 if(n==='b')await page.evaluate(()=>mist.setTime(.95))
 else if(n==='c')await page.keyboard.press('c')
 else await page.keyboard.press(n)
 await wait(2150);await shot(n)
}}
const test = process.argv[2] || 'perf'
if (!['perf','trail','touch','interaction','check-audio'].includes(test))throw Error(test)
await (await import('./'+test+'.mjs')).default({page,wait,shot,browser})
console.log('errors and external requests',failures)
if(failures.length)process.exitCode=1
} finally {await browser.close()}
