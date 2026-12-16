// Run "node build.mjs --qa" first. The production build has no qa object.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
const mode=process.argv[2]||'verify',out='tests/local/'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-precise-memory-info']})
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const key=k=>p.keyboard.press(k)
 const wait=ms=>p.waitForTimeout(ms)
 const cap=async label=>p.screenshot({path:out+label+'.jpg',quality:95})
 const ev=(fn,arg)=>p.evaluate(fn,arg)
 const load=performance.now()
 await p.goto(new URL(mode==='release'?'../dist/index.html':'./.qa.html',import.meta.url).href)
 await p.waitForSelector('#home',{state:'visible',timeout:10000})
 console.log('Chrome',b.version(),'ready (ms)',Math.round(performance.now()-load))
 if(mode==='release'){
  assert.equal(await ev(()=>typeof window.qa),'undefined')
  await wait(1000);await cap('home')
  await p.getByText('遊戲設定',{exact:true}).click();await p.getByText('電影',{exact:true}).click()
  await p.getByRole('slider',{name:'主音量'}).fill('36')
  await key('Escape');await p.getByText('操作指南',{exact:true}).click();await cap('guide');await key('Escape')
  await p.getByText('開始對戰',{exact:true}).click()
  await p.locator('.pick.dome').click();await wait(300);await cap('selection')
  await p.getByText('出擊',{exact:true}).click()
  await p.waitForSelector('#intro',{state:'visible'});await wait(360)
  await p.locator('.skip').click();await wait(300);await key('Escape')
  await p.waitForSelector('#overlay:not([hidden])');await key('Escape')
  await p.keyboard.down('d');await p.keyboard.down('j')
  for(let i=0;i<135;i++){
   await key(['u','o','r','k','i'][i%5]);await wait(390)
   if(i===5||i===13)await cap('play'+i)
   if(await p.locator('#result').isVisible())break
  }
  await p.keyboard.up('d');await p.keyboard.up('j')
  assert.ok(await p.locator('#result').isVisible())
  console.log(await p.locator('#ending').innerText(),await p.locator('#stats').innerText())
  await wait(690);await cap('end')
  await p.locator('#result .primary').click();await wait(410)
  assert.equal(await p.locator('#clock').innerText(),'99')
  assert.equal(await ev(()=>JSON.parse(localStorage.getItem('TT.1')).quality),2)
  assert.ok(await ev(()=>document.querySelector('.meter .hp').getBoundingClientRect().width>150))
 }
 if(mode==='verify'){
  const button=async i=>{
   await ev(i=>window.testPad.buttons[i].pressed=true,i);await wait(86)
   await ev(i=>window.testPad.buttons[i].pressed=false,i);await wait(86)
  }
  await ev(()=>{
   window.testPad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]})
  })
  await button(0);await button(14);assert.equal(await ev(()=>qa.panel.player),1)
  await button(0);assert.equal(await ev(()=>qa.panel.page),'intro')
  await button(0);assert.equal(await ev(()=>qa.panel.page),'battle')
  await button(5);assert.equal(await ev(()=>qa.g.actors[1].action),'special2')
  await button(9);assert.ok(await ev(()=>qa.panel.paused))
  await button(0);assert.ok(!await ev(()=>qa.panel.paused))
  console.log('Simulated standard Gamepad OK')
  await ev(()=>qa.pause())
  for(let i=0;i<2;i++){
   for(const k of ['light1','light2','light3','heavy','special1','special2','special3','ult','guard','dodge','move','hit','down','rise','loss','win']){
    for(let j=0;j<4;j++){
     const data=await ev(([i,k,j])=>{
      if(!j){
       qa.panel.go('pick'+i);qa.panel.go('again')
       qa.g.stop=1000;document.querySelector('#msg').style.display='none'
       const g=qa.g,a=g.actors[i],b=g.actors[1-i]
       for(const h of g.actors){h.x=(h.id?-1:1)*(k==='special2'||k==='ult'?5.92:2.98);h.z=0}
       a.action=k;a.speed=k==='move'?1:0
      }
      const a=qa.g.actors[i],target=[.2,.45,.67,.91][j]
      let struck=false
      while(a.phase<target-.00001){
       a.phase=Math.min(target,a.phase+.021)
       a.walk=a.phase*6.28
       if(!struck&&j===1&&a.phase>=.45&&a.kit[k]?.damage){
        qa.g.events.push({i,j:1-i,type:'strike',action:k,n:0});struck=true
       }
       qa.advance(1/60)
      }
      return qa.g.actors.map(h=>h.action)
     },[i,k,j])
     assert.equal(data[i],k)
     await cap('pose'+i+k+j)
    }
   }
  }
 }
 if(mode==='sound'){
   await key('Enter')
   await wait(520)
   const result=await ev(async()=>{
    qa.pause()
    const ctx=new AudioContext()
    await ctx.resume()
    const input=ctx.createMediaStreamSource(qa.audio.stream())
    const analyser=ctx.createAnalyser()
    analyser.fftSize=2048
    input.connect(analyser)
    const trace=new Float32Array(analyser.fftSize)
    async function level(muted,volume){
      Object.assign(qa.config,{muted,volume,music:0})
      qa.audio.volume()
      await new Promise(r=>setTimeout(r,330))
      qa.audio.play('impact',3,1,'ult',-.32)
      let max=0,energy=0,n=0
      for(let i=0;i<44;i++){
       await new Promise(r=>setTimeout(r,18))
       analyser.getFloatTimeDomainData(trace)
       for(const v of trace){max=Math.max(max,Math.abs(v));energy+=v*v;n++}
      }
      return {peak:max,rms:Math.sqrt(energy/n)}
    }
    const a=[await level(false,1),await level(false,.2),await level(true,1)]
    await ctx.close()
    return a
   })
   console.log('Full / 20% / mute',result)
   assert.ok(result[0].peak<.99&&result[0].rms>.065)
   assert.ok(result[1].rms>0&&result[1].rms<result[0].rms*.6)
   assert.ok(result[2].peak<1e-5)
 }
 if(mode==='perf'){
  const result=[]
  for(const q of [1,0,2]){
   const stats=await ev(async q=>{
    qa.config.quality=q;qa.lens.resize(q)
    qa.panel.go('select');qa.panel.go('again')
    let seed=29903
    qa.g.random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
    const renderInfo=()=>({heap:performance.memory.usedJSHeapSize,webgl:{...qa.stats.memory},render:{...qa.stats.render}})
    const canvas=document.querySelector('canvas'),gl=qa.lens.renderer.getContext()
    let times=[],last,collect,start=performance.now(),init,n=0
    const script=['I','U','O','J','K','L','U','I','O','R','J','K']
    await new Promise(done=>{function next(t){
     if(t-start>1250&&last){
      if(!init){init=renderInfo();collect=last}
      times.push(t-last)
     }
     last=t
     if((t-start)>n*685){
      const opt={code:'Key'+script[n++%script.length]}
      dispatchEvent(new KeyboardEvent('keydown',opt));dispatchEvent(new KeyboardEvent('keyup',opt))
     }
     if(t-collect>=10000)done();else requestAnimationFrame(next)
    }requestAnimationFrame(next)})
    const total=times.reduce((s,n)=>s+n,0),sort=times.slice().sort((a,b)=>a-b)
    const frames=times.length
    return {q,gl:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),viewport:[canvas.width,canvas.height],frames,total,fps:frames*1000/total,median:sort[frames>>1],p95:sort[Math.floor(frames*.95)],p99:sort[Math.floor(frames*.99)],init,end:renderInfo(),times:times.map(t=>+t.toFixed(3))}
   },q)
   result.push(stats);console.log(JSON.stringify({...stats,times:undefined}));await cap('perf'+q)
  }
  writeFileSync(out+'frames.json',JSON.stringify({chrome:b.version(),result},null,2))
 }
 assert.deepEqual(errors,[])
 console.log(mode,'OK')
}finally{await b.close()}
