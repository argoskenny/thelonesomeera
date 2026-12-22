import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=new URL('../../checks/pursuit/',import.meta.url)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:!process.argv.includes('--window'),args:['--mute-audio']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text()); console.log('chrome',m.text().slice(-560))})
 page.on('pageerror',m=>{errors.push(m.message);console.log(m)})
 const shot=async key=>page.screenshot({path:fileURLToPath(new URL(key+'.jpg',dir)),quality:92})
 const key=page.keyboard
 const click=name=>page.locator('[data-action="'+name+'"]').click()
 const state=()=>page.evaluate(()=>({...sr.state(),yaw:sr.game.p.yaw,pitch:sr.game.p.pitch,dist:sr.game.closest,dead:sr.game.p.dead}))
 const wait=ms=>page.waitForTimeout(ms)
 await page.goto(new URL('../Steamrunner.check.html',import.meta.url).href)
 await page.bringToFront()
 await page.waitForSelector('#shell',{state:'visible'})
 // Keep the full movement and collision simulation. Start normal-speed
 // audio recording just before the duel, after both previous stages.
 const result=()=>page.waitForFunction(()=>sr.getMode()==='result',undefined,{timeout:26000})
 const ready=()=>page.evaluate(()=>{sr.playing=false;sr.rate=1})
 for(const n of [1,2]){
   await click('start')
   await page.evaluate(n=>sr.run(n===1?2:1,32),n)
   await result()
   const clear=await state()
   assert(clear.win&&clear.level===n)
   await ready()
   await wait(600);await shot('result'+n)
   await click(n===1?'fortress':'inferno')
 }
 await wait(540)
 assert.match(await page.locator('#main').innerText(),/饕餮/)
 await click('start')
 await page.evaluate(()=>sr.run(1,21))
 await page.waitForFunction(()=>sr.game.p.s>1293,undefined,{timeout:22000})
 await page.evaluate(()=>{sr.rate=1})
 await page.evaluate(async()=>{
   sr.audio.start()
   const ac=new AudioContext({sampleRate:24000})
   await ac.resume()
   const processor=ac.createScriptProcessor(2048,2,2)
   const source=ac.createMediaStreamSource(sr.audio.monitor())
   source.connect(processor);processor.connect(ac.destination)
   const a=[]
   processor.onaudioprocess=e=>{
    // Two real-time passages: first salvo, then the successful escape.
    if(sr.game.p.s>1443&&(!sr.game.counts.respawn||sr.game.p.s<1755))return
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
 await page.waitForFunction(()=>sr.game.p.s>1443,undefined,{timeout:24000})
 const live=await state()
 console.log('First salvo',live)
 assert(live.deaths===0&&live.counts.dodgeGun&&live.counts.dodgeBeam&&live.counts.gapClear)
 assert(await page.locator('#armour').isVisible())
 await page.evaluate(()=>{sr.rate=20})
 await page.waitForFunction(()=>sr.game.p.s>1761)
 // Keep running straight into the jaw without starting a slide.
 await page.evaluate(()=>{sr.rate=1;sr.playing=false})
 await key.down('w');await key.down('Shift')
 await page.waitForFunction(()=>sr.game.p.dead,undefined,{timeout:8000})
 assert.equal((await state()).why,'boss')
 await wait(710);await shot('caught')
 await key.up('Shift');await key.up('w')
 await page.waitForFunction(()=>!sr.game.p.dead)
 assert.equal((await state()).cp,24)
 await page.evaluate(()=>sr.run(1,1))
 await result()
 const {b64,sr,len,peak,rms}=await page.evaluate(()=>window.wav())
 console.log('captured output',{sr,len,peak,rms})
 const pcm=Buffer.from(b64,'base64'),head=Buffer.alloc(44)
 head.write('RIFF');head.writeUInt32LE(36+pcm.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16)
 head.writeUInt16LE(1,20);head.writeUInt16LE(2,22);head.writeUInt32LE(sr,24)
 head.writeUInt32LE(sr*4,28);head.writeUInt16LE(4,32);head.writeUInt16LE(16,34)
 head.write('data',36);head.writeUInt32LE(pcm.length,40)
 await writeFile(new URL('mix.wav',dir),Buffer.concat([head,pcm]))
 await writeFile(new URL('audio.json',dir),JSON.stringify({sr,len,peak,rms,errors}))
 assert(len>15&&rms>.005)
 const end=await state()
 assert(end.level===3&&end.win&&end.deaths===1&&end.counts.devour===1&&end.counts.meltdown===1&&end.counts.board===1&&end.counts.underpass===1)
 await ready();await wait(530);await shot('won')
 await click('home')
 const best=await page.locator('#record').innerText()
 for(const label of ['第一','第二','第三'])assert(best.includes(label+'關最佳'))
 await wait(500);await shot('records')
 await page.reload();await page.waitForSelector('[data-action=start]')
 assert.equal(await page.locator('#record').innerText(),best)
 await key.press('3')
 await page.waitForSelector('[data-action=home]')
 await key.press('Escape')
 await page.waitForSelector('[data-action=inferno]')
 assert.deepEqual(errors,[])
 await writeFile(new URL('capture.json',dir),JSON.stringify({live,end,errors,best}))
 console.log('PASS all three stages, frontal duel, capture, checkpoint restart, ending and records')
}finally{await browser.close()}
