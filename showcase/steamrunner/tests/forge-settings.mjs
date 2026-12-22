import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text())})
 const click=name=>page.locator('[data-action="'+name+'"]').click()
 await page.goto(new URL('../Steamrunner.check.html#inferno',import.meta.url).href)
 await page.waitForSelector('[data-action=start]')
 for(const [width,height] of [[1024,650],[1280,720],[1440,810],[1920,1080]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(110)
   const rect=await page.locator('[data-action=start]').boundingBox()
   assert(rect.y>0&&rect.y+rect.height<height)
 }
 await page.setViewportSize({width:1366,height:768})
 for(const q of [0,1]){
   await click('home')
   await click('options')
   await page.locator('[data-option=quality]').nth(q).click()
   await page.locator('[data-option=reduced]').nth(1).click()
   await page.locator('.back').click()
   await page.keyboard.press('3')
   await click('start')
   await page.evaluate(()=>sr.run(1,21))
   await page.waitForFunction(()=>sr.game.p.s>1383,undefined,{timeout:18000})
   await page.evaluate(()=>{sr.rate=1})
   await page.keyboard.press('p')
   await page.waitForSelector('[data-action=resume]')
   const paused=await page.evaluate(()=>[sr.game.t,sr.game.p.s,sr.game.boss.s])
   await page.waitForTimeout(290)
   assert.deepEqual(await page.evaluate(()=>[sr.game.t,sr.game.p.s,sr.game.boss.s]),paused)
   await page.evaluate(()=>{sr.playing=false})
   await click('retry')
   await page.waitForFunction(()=>sr.game.p.s===1375)
   assert(await page.locator('#armour').isVisible())
   await page.evaluate(()=>sr.run(1,15))
   await page.waitForFunction(()=>sr.getMode()==='result',undefined,{timeout:18000})
   const stats=await page.evaluate(()=>sr.state())
   assert(stats.win&&stats.level===3&&stats.deaths===1&&stats.counts.meltdown===1)
   assert(await page.locator('#armour').isHidden())
   await page.evaluate(()=>{sr.playing=false;sr.rate=1})
   console.log('PASS quality',q,'reduced motion, pause freezes duel, checkpoint retry, escape')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
