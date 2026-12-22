import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=new URL('../../checks/manual/',import.meta.url)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:!process.argv.includes('--window'),args:['--mute-audio']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1400,height:800}})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text()); console.log('chrome',m.text().slice(-560))})
 page.on('pageerror',m=>{errors.push(m.message);console.log(m)})
 const shot=async key=>page.screenshot({path:fileURLToPath(new URL(key+'.jpg',dir)),quality:92})
 const key=page.keyboard,mouse=page.mouse
 const click=name=>page.locator('[data-action="'+name+'"]').click()
 const state=()=>page.evaluate(()=>({...sr.state(),yaw:sr.game.p.yaw,pitch:sr.game.p.pitch,dist:sr.game.closest,dead:sr.game.p.dead}))
 const wait=ms=>page.waitForTimeout(ms)
 await page.goto(new URL('../Steamrunner.check.html',import.meta.url).href)
 await page.bringToFront()
 await page.waitForSelector('#shell',{state:'visible'})
 await page.evaluate(()=>{
  document.addEventListener('pointerlockerror',e=>console.log('pointerlockerror'))
  document.addEventListener('pointerlockchange',()=>console.log('lock',document.pointerLockElement?.tagName))
  const full=Element.prototype.requestFullscreen
  Element.prototype.requestFullscreen=function(...args){return full.apply(this,args).catch(e=>console.log(e.toString()))}
  const lock=Element.prototype.requestPointerLock
  Element.prototype.requestPointerLock=function(...args){return lock.apply(this,args).catch(err=>console.log(err.toString()))}
 })
 await click('controls');await shot('controls'); await key.press('Escape')
 await click('options')
 for(const q of [0,1,2]){
   await page.locator('[data-option=quality]').nth(q).click();await wait(250)
   console.log('quality',q,await page.evaluate(()=>sr.view.stats()))
 }
 await page.locator('[data-option=reduced]').last().click()
 await page.locator('#music').press('ArrowLeft')
 await shot('options')
 await page.locator('.back').click()
 await page.bringToFront();console.log('focus',await page.evaluate(()=>document.hasFocus()))
 await page.locator('#full').click();await wait(1200)
 console.log('fullscreen',await page.evaluate(()=>!!document.fullscreenElement))
 if(await page.evaluate(()=>!!document.fullscreenElement))await page.locator('#full').click();await wait(1200);await page.bringToFront()
 await page.evaluate(async()=>{
   sr.audio.start()
   const ac=new AudioContext({sampleRate:24000})
   await ac.resume()
   const processor=ac.createScriptProcessor(2048,2,2)
   const source=ac.createMediaStreamSource(sr.audio.monitor())
   source.connect(processor);processor.connect(ac.destination)
   const a=[]
   processor.onaudioprocess=e=>{
    const l=e.inputBuffer.getChannelData(0),r=e.inputBuffer.getChannelData(1)
    for(let j=0;j<l.length;j++)a.push(l[j],r[j])
   }
   window.wav=()=>{
    const d=new Int16Array(a.length);let peak=0,acc=0
    for(let j=0;j<a.length;j++){peak=Math.max(peak,Math.abs(a[j]));acc+=a[j]*a[j];d[j]=Math.max(-32767,Math.min(32767,a[j]*32767))}
    let bin='';const bytes=new Uint8Array(d.buffer)
    for(let j=0;j<bytes.length;j+=4096)bin+=String.fromCharCode(...bytes.subarray(j,j+4096))
    return {sr:ac.sampleRate,len:d.length/2/ac.sampleRate,peak,rms:Math.sqrt(acc/a.length),b64:btoa(bin)}
   }
 })
 await click('start');await wait(210)
 console.log('start',await state());await shot('tower')
 await mouse.move(620,460);await mouse.move(717,470,{steps:5});await wait(83)
 console.log('look',await state())
 await key.press('p');await wait(205);await shot('paused')
 await click('start');await wait(140)
 await key.down('Shift');await key.down('w');await wait(320)
 await key.press('Space');await wait(175);await mouse.down();await mouse.up()
 await wait(350);await shot('leap');await key.up('Shift');await key.up('w')
 console.log('after dash',await state())
 await key.down('a');await wait(306);await key.up('a')
 await wait(140);await key.down('d');await wait(380);await key.up('d')
 await key.down('ArrowRight');await wait(1230);await key.up('ArrowRight')
 console.log('stopping',await state());await shot('stopping')
 await page.waitForFunction(()=>sr.game.p.dead,undefined,{timeout:14000})
 await wait(580);await shot('death');console.log('caught',await state())
 await page.waitForFunction(()=>sr.game.deaths>0&&!sr.game.p.dead)
 console.log('respawn',await state())
 await key.down('d');await wait(1850);await key.up('d')
 console.log('fall',await state())
 await page.waitForFunction(()=>sr.game.why==="drop"&&!sr.game.p.dead&&sr.game.p.s===0)
 await key.press('p');await wait(350);await click('resume');await wait(300)
 console.log('resume',await state())
 const {b64,sr,len,peak,rms}=await page.evaluate(()=>window.wav())
 console.log('captured output',{sr,len,peak,rms})
 const pcm=Buffer.from(b64,'base64'),head=Buffer.alloc(44)
 head.write('RIFF');head.writeUInt32LE(36+pcm.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16)
 head.writeUInt16LE(1,20);head.writeUInt16LE(2,22);head.writeUInt32LE(sr,24)
 head.writeUInt32LE(sr*4,28);head.writeUInt16LE(4,32);head.writeUInt16LE(16,34)
 head.write('data',36);head.writeUInt32LE(pcm.length,40)
 await writeFile(new URL('mix.wav',dir),Buffer.concat([head,pcm]))
 await writeFile(new URL('audio.json',dir),JSON.stringify({sr,len,peak,rms,errors}))
 assert.equal(errors.length,0)
}finally{await browser.close()}
