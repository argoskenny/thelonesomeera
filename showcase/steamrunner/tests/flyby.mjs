// Render normal-speed stretches using the same input replay as the full run.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
for(const level of process.argv.slice(3).map(Number)){
 const folder=new URL('../../checks/'+process.argv[2]+level+'/',import.meta.url)
 await mkdir(folder,{recursive:true})
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(-420))}})
 const shot=async name=>page.screenshot({quality:92,path:fileURLToPath(new URL(name+'.jpg',folder))})
 await page.goto(new URL('../Steamrunner.check.html'+['','','#fortress','#inferno'][level],import.meta.url).href)
 await page.locator('[data-action=start]').click()
 await page.evaluate(()=>sr.run(1,22))
 const wait=s=>page.waitForFunction(z=>sr.game.p.s>=z||sr.game.p.dead,s,{timeout:24000})
 if(level<3)for(const s of [15,98,205,305,432,501,618,730,911,1016,1148,1314,1502,1656]){
   await wait(s)
   await shot(s)
 }
 await wait(level===3?1218:1725)
 await page.evaluate(()=>{sr.rate=1})
 for(const s of level===3?[1227,1256,1275,1280,1284,1288,1293,1297,1301,1305,1309,1312,1316,1320,1323,1329,1342,1355]:[1735,1752,1765,1771,1775,1781,1798,1812,1824,1835]){
    await wait(s);await shot(s)
 }
 if(level<3){
  for(const ms of [60,310,520,820,990,1140,1260,1410,1560,1740,1880,1990,2100,2240,2410,2670,2960,3300,3710,4130,4700,5400]){
   await page.waitForFunction(n=>sr.game.winT*1000>=n||sr.getMode()==='result',ms,{timeout:7000})
   await shot('air'+ms)
  }
  await page.waitForFunction(()=>sr.getMode()==='result')
  await shot('results')
 }
 const state=await page.evaluate(()=>sr.state())
 console.log(level,state.counts,state.avg,errors)
 await writeFile(new URL('flight.json',folder),JSON.stringify({state,errors}))
 assert.equal(state.deaths,0);assert.deepEqual(errors,[])
 if(level<3)assert.equal(state.counts.down,1)
 await page.close()
}
}finally{await browser.close()}
