import {arm,save} from './record.mjs'
const record=process.argv.includes('--movie')
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
const inferno=process.argv.includes('--inferno')
const storm=process.argv.includes('--storm')
const name=process.argv[2]||'trial'
const dir=new URL('../../checks/'+name+'/',import.meta.url)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text());console.log(m.text().slice(-900))})
 page.on('pageerror',m=>{errors.push(m.message);console.log(m)})
 const shot=async key=>page.screenshot({path:fileURLToPath(new URL(key+'.jpg',dir)),quality:94})
 await page.goto(new URL('../Steamrunner.check.html',import.meta.url).href)
 await page.bringToFront()
 await page.waitForSelector('#shell',{state:'visible'})
 console.log(await page.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  return [navigator.userAgent,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]
 }))
 await page.waitForTimeout(820)
 await shot('menu')
 if(process.argv[5]&&!process.argv[5].startsWith('--')){
  await page.locator('[data-action=options]').click()
  await page.locator('[data-option=quality]').nth(Number(process.argv[5])).click()
  await page.locator('.back').click()
 }
 if(storm||inferno){
  await page.locator(inferno?'[data-action=inferno]':'[data-action=fortress]').click()
  await page.waitForTimeout(700)
  await shot('briefing')
 }
 await page.locator('[data-action=start]').click()
 await page.evaluate(([fast,rate])=>window.sr.run(fast,rate),[Number(process.argv[3]||1),Number(process.argv[4]||5)])
 const skipTo=inferno?(process.argv.includes('--finale')?1738:process.argv.includes('--boss')?1255:0):0
 if(skipTo){
   await page.evaluate(()=>{sr.rate=20})
   await page.waitForFunction(s=>sr.game.p.s>s,skipTo,{timeout:20000})
   await page.evaluate(()=>{sr.rate=1})
 }
 let stamp=0,recording=false
 for(const s of inferno?[0,8,15,28,38,45,65,70,95,104,125,160,190,203,264,284,332,430,466,481,490,520,543,567,577,605,670,730,780,875,920,930,960,1035,1050,1108,1125,1138,1152,1180,1244,1267,1278,1281,1287,1293,1297,1301,1305,1308,1312,1314,1316,1321,1329,1333,1336,1340,1344,1346,1349,1352,1356,1360,1364,1375,1381,1385,1388,1390,1393,1396,1409,1414,1419,1422,1424,1426,1428,1431,1444,1449,1453,1457,1460,1465,1500,1538,1570,1607,1641,1673,1680,1700,1709,1720,1737,1747,1756,1762,1767,1771,1775,1779,1782,1785,1787,1789,1791,1794,1797,1800,1804,1808,1813,1818,1823,1826,1829,1832,1836,1839]:storm?[0,4,15,28,34,37,42,63,99,113,121,124,151,171,181,214,218,222,225,270,295,339,400,432,456,475,488,529,542,572,600,620,647,664,711,739,749,761,790,817,846,887,914,954,987,1015,1059,1107,1172,1199,1248,1282,1302,1347,1405,1450,1487,1527,1575,1638,1656,1688,1713,1743,1762,1784,1803,1826,1836]:[0,11,19,37,56,84,127,141,216,231,324,402,463,494,533,553,575,579,583,611,663,712,781,825,833,837,929,952,966,976,981,1056,1137,1195,1241,1299,1307,1314,1388,1467,1509,1611,1661,1735,1749,1774,1788,1795,1827,1837]){
   if(s<skipTo)continue
   if(process.argv.includes('--few')&&s%10!==1)continue
   await page.waitForFunction(s=>sr.game.p.s>=s||sr.game.p.win||sr.game.deaths>4,s,{timeout:40000})
   if(record&&!recording&&s>=(inferno?1278:1720)){
      await arm(page)
      recording=true
   }
   const q=await page.evaluate(()=>sr.state())
   if((s/180|0)>=stamp||q.deaths>0){console.log('frame',q.s,q.t,q.w,q.h,q.avg,q.calls,q.tris,q.locked,q.deaths);stamp++}
   if(q.deaths>4)break
   await shot(String(s))
 }
 if(!inferno&&!process.argv.includes('--few')&&Number(process.argv[4])===1){
   for(const ms of [820,1140,1280,1450,1640,1780,1950,2190,2400,2590,2770,2960,3260,3570,3860,4110,4250,4420,4660,5100,5540]){
     await page.waitForFunction(n=>sr.game.winT*1000>=n||sr.getMode()==='result',ms,{timeout:7500})
     await shot('air'+ms)
   }
 }
 if(inferno&&!process.argv.includes('--few')){
   for(const t of [.15,.55,.91,1.32,1.68,2.19,2.5,2.69,2.91,3.12,3.35,3.6,3.86,4.13,4.37,4.8,5.14,5.63,6.25,6.9,7.55,8]){
     await page.waitForFunction(t=>sr.game.winT>t||sr.game.deaths>4,t,{timeout:15000})
     await shot('flight'+Math.round(t*100))
   }
 }
 await page.waitForFunction(()=>sr.getMode()==='result'||sr.game.deaths>4,undefined,{timeout:35000})
 if(recording)await save(page,new URL('play.mp4',dir))
 await page.waitForTimeout(700);await shot('results')
 const result=await page.evaluate(()=>({stats:sr.state(),samples:sr.samples,events:sr.events}))
 await writeFile(new URL('live.json',dir),JSON.stringify({...result,errors}))
 const all=result.samples.filter(q=>q[1]>1&&q[2]<1837)
 for(const a of [0,1,2,3,4]){
  const slice=all.filter(q=>q[7]===a||a===4)
  const dts=slice.map(q=>q[0]).sort((a,b)=>a-b)
  console.log('act',a,slice.length,'fps',slice.length/dts.reduce((a,b)=>a+b,0),'med',dts[dts.length>>1],'p95',dts[dts.length*.95|0],'min w',Math.min(...slice.map(q=>q[3])))
 }
 console.log(result.stats,errors)
 if(!result.stats.win||errors.length||result.stats.level!==(inferno?3:storm?2:1))throw Error('Failed playtest')
 if(result.stats.win){
  await page.locator('[data-action=home]').click()
  console.log('best',await page.locator('#record').textContent())
  await page.reload()
  await page.waitForSelector('[data-action=start]')
  console.log('saved best',await page.locator('#record').textContent())
  await page.locator('[data-action=start]').click()
  console.log('replay',await page.evaluate(()=>sr.state()))
 }
}finally{await browser.close()}
