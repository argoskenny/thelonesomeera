// Deterministic browser regression pass. The normal game loop consumes DOM events
// in 1/120s steps. Many steps per frame shorten this run. Do not use for FPS.
import {chromium} from 'playwright-core'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const storm=process.argv.includes('--storm'),size=storm?6:5
const dir=new URL('../../checks/',import.meta.url)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1100,height:680}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text())})
 // A race every second can trigger the browser's pointer-capture throttle.
 // Use the built-in no-lock path for keyboard/mouse dispatch in this sweep.
 // tests/release.mjs separately exercises native lock in a visible window.
 await page.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=undefined})
 await page.goto(new URL('../Steamrunner.check.html',import.meta.url).href)
 await page.bringToFront()
 const results=[]
 if(storm)await page.locator('[data-action=fortress]').click()
 for(let n=0;n<1<<size;n++){
   const path=Array.from({length:size},(_,i)=>!!(n&1<<i))
   await page.evaluate(()=>{sr.playing=false;sr.rate=1})
   await page.locator('[data-action=start]').click({timeout:6000})
   await page.evaluate(path=>sr.run(path,156),path)
   await page.waitForFunction(()=>sr.getMode()==='result'||sr.getMode()==='paused'||sr.game.t>255||sr.game.deaths>4,undefined,{timeout:13000})
   const q=await page.evaluate(()=>sr.state())
   console.log(n,q.win,q.t.toFixed(2),q.deaths,q.cp,q.s.toFixed(2),q.mode)
   results.push({path:path.map(b=>b?'fast':'safe').join('/'),...q})
   if(storm){
     assert.equal(q.counts.dodge,17)
     assert.equal(q.charged,[path[0],path[2],path[5]].filter(Boolean).length)
   }
   if(!q.win)break
 }
 await writeFile(new URL(storm?'fortress-branches.json':'branches.json',dir),JSON.stringify({results,errors},null,2))
 assert.deepEqual(errors,[])
 assert.equal(results.length,1<<size)
 for(const q of results)assert(q.win&&q.cp===(storm?14:13)&&q.mode==='result')
}finally{await browser.close()}
