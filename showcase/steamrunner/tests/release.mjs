import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const urls=process.argv.slice(2)
if(!urls.length)urls.push(new URL('../Steamrunner.html',import.meta.url).href)
const folder=new URL('../../checks/release/',import.meta.url)
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:false,args:['--mute-audio']})
const log=[]
try{
 for(const [n,url] of urls.entries()){
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const press=action=>page.locator('[data-action="'+action+'"]').click()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text())})
  await page.goto(url)
  await page.bringToFront()
  await page.waitForSelector('#shell',{timeout:15000})
  assert.ok(await page.evaluate(()=>!('sr' in window)&&!('go' in window)))
  if(url.endsWith('#inferno')){
    assert.match(await page.locator('#main').innerText(),/饕餮/)
    await press('home')
  }
  if(url.endsWith('#fortress')){
    assert.match(await page.locator('#main').innerText(),/虎蜂機兵/)
    await press('home')
  }
  await press('controls')
  const rect=await page.locator('.back').boundingBox()
  console.log('back button',rect)
  await page.locator('.back').click()
  await press('start')
  await page.waitForTimeout(205)
  const lock=await page.evaluate(()=>document.pointerLockElement?.id==='city')
  const key=page.keyboard
  await key.down('w');await key.down('Shift');await page.waitForTimeout(287);await key.press('Space')
  await page.waitForTimeout(608)
  const speed=await page.locator('#vel').textContent()
  await page.screenshot({path:fileURLToPath(new URL('sprint'+n+'.jpg',folder)),quality:91})
  await key.up('w');await key.up('Shift')
  await key.press('p');await page.waitForSelector('[data-action=resume]',{timeout:4500})
  await press('retry');await page.waitForTimeout(240)
  await key.press('p');await page.waitForSelector('[data-action=resume]',{timeout:4500})
  await press('home');await page.waitForSelector('[data-action=start]')
  await press('fortress')
  await page.waitForTimeout(650)
  assert.match(await page.locator('#main').innerText(),/進入要塞/)
  await press('start')
  await page.waitForTimeout(240)
  const stormLock=await page.evaluate(()=>document.pointerLockElement?.id==='city')
  await key.down('w');await key.down('Shift');await page.waitForTimeout(470);await key.press('Space')
  await page.waitForTimeout(1510);await key.up('Shift');await key.up('w')
  assert.match(await page.locator('#act').textContent(),/月潮水道/)
  await page.screenshot({path:fileURLToPath(new URL('canal'+n+'.jpg',folder)),quality:91})
  await key.press('p');await page.waitForSelector('[data-action=resume]',{timeout:4500})
  assert.match(await page.locator('#main').innerText(),/潮汐要塞/)
  await press('home');await page.waitForSelector('[data-action=start]')
  await press('inferno')
  await page.waitForTimeout(640)
  await press('start')
  await page.waitForTimeout(250)
  const forgeLock=await page.evaluate(()=>document.pointerLockElement?.id==='city')
  await key.down('w');await key.down('Shift');await page.waitForTimeout(680);await key.press('Space')
  await page.waitForTimeout(1300);await key.up('Shift');await key.up('w')
  assert.match(await page.locator('#act').textContent(),/熔鐵大廳/)
  await page.screenshot({path:fileURLToPath(new URL('forge'+n+'.jpg',folder)),quality:92})
  await key.press('p');await page.waitForSelector('[data-action=resume]',{timeout:4500})
  assert.match(await page.locator('#main').innerText(),/熔爐禁區/)
  await press('home');await page.waitForSelector('[data-action=start]')
  console.log('release',n,{lock,stormLock,forgeLock,speed,errors})
  assert.equal(errors.length,0);assert.ok(parseInt(speed)>35)
  await page.close()
 }
}finally{await browser.close()}
