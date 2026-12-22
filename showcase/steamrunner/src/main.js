import {patrolPose,sortie} from './airspace.js'
import {escape} from './inferno.js'
import {controller,navigate} from './gamepad.js'
import {Run,STEP,inputState} from './game.js'
import {clamp,pressure} from './course.js'
import {createAudio} from './audio.js'
import {createView} from './view.js'
import {createUI,settings,$} from './interface.js'
import {installTests} from '../tests/qa.js'
async function launch(){
 const canvas=$('#city')
 const game=new Run(),audio=createAudio()
 audio.setLevel(1)
 const view=await createView(canvas,game,settings)
 let page='home',parent='home',mode='menu',t=2.7,acc=0,lastBlast=0
 const down=new Set(),input=inputState()
 const pad=controller()
 const ui=createUI(game,view,audio,command,pad)
 const clear=()=>{down.clear();Object.assign(input,inputState())}
 let previous=0,tabbed=false
 function show(name){
   page=name;ui.menu(name,parent)
 }
 function lock(){
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 function release(){if(document.pointerLockElement===canvas)document.exitPointerLock()}
 function command(action){
   audio.start()
   if(action!=='start'&&action!=='resume')audio.play('ui')
   switch(action){
    case 'full':
     if(document.fullscreenElement)document.exitFullscreen?.()?.catch(()=>{})
     else document.documentElement.requestFullscreen?.()?.catch(()=>{})
     break
    case 'controls':case 'options':parent=page;show(action);break
    case 'home':case 'fortress':case 'inferno':
     release();clear();mode='menu';audio.pause(true)
     game.select(action==='inferno'?3:action==='fortress'?2:1)
     view.clear()
     audio.setLevel(game.level);show(action)
     break
    case 'pause':
     clear();mode='paused';audio.pause(true);show('pause');release();break
    case 'start':case 'resume':case 'retry':
     if(action==='start'){view.clear();game.reset();audio.play('start');ui.event({type:'start'});lastBlast=0}
     if(action==='retry'){view.clear();game.deaths++;game.respawn();audio.play('respawn');ui.event({type:'respawn'})}
     audio.pause(false);tabbed=false;mode='play';acc=0
     clear();show('play');if(!pad.active)lock()
     break
   }
 }
 function pause(){
  if(mode==='play'&&!game.p.dead&&!game.p.win)command('pause')
 }
 document.addEventListener('pointerlockchange',()=>{
   if(!document.pointerLockElement&&mode==='play')pause()
 })
 function look(dx,dy){
   const p=game.p
   if(mode!=='play'||p.dead||p.win)return
   const s=(.00045+settings.sens*.000035)
   p.yaw+=dx*s;p.pitch=clamp(p.pitch-dy*s,-1.45,1.41)
 }
 window.addEventListener('keydown',e=>{
   pad.active=false
   if(mode==='play'&&!e.repeat)audio.start()
   if(e.metaKey||e.altKey)return
   const key=e.code
   if(!e.repeat&&key==='KeyF'){command('full');return}
   if(!e.repeat&&(key==='Escape'||key==='KeyP')){
     e.preventDefault()
     if(mode==='play')pause()
     else if(page==='controls'||page==='options')show(parent)
     else if(page==='pause')command('resume')
     else if(page==='fortress'||page==='inferno')command('home')
     return
   }
   if(mode!=='play'){
    if(page==='home'&&!e.repeat&&key==='Digit3'){command('inferno');return}
    if(page==='home'&&!e.repeat&&key==='Digit2'){command('fortress');return}
    if(!e.repeat&&e.key==='Enter'&&e.target===document.body){
      if(page==='result'&&game.level===1)command('fortress')
      else if(page==='result'&&game.level===2)command('inferno')
      else if(page==='home'||page==='result'||page==='fortress'||page==='inferno')command('start')
      else if(page==='pause')command('resume')
    }
    return
   }
   if(e.ctrlKey||['Space','ShiftLeft','ShiftRight','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(key))e.preventDefault()
   if(!e.repeat&&key==='Space')input.jump=true
   down.add(key)
 })
 window.addEventListener('keyup',e=>down.delete(e.code))
 window.addEventListener('mousemove',e=>{
  if(e.movementX||e.movementY)pad.active=false
  if(document.pointerLockElement===canvas)look(e.movementX,e.movementY)
  else if(mode==='play'&&e.target===canvas&&e.buttons)look(e.movementX,e.movementY)
 })
 window.addEventListener('pointerdown',()=>{pad.active=false;if(mode==='play')audio.start()},true)
 window.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('mousedown',e=>{
  if(mode!=='play')return
  if(!document.pointerLockElement)lock()
  if(e.button===0)input.boost=true
  if(e.button===2){input.hold=true;input.grapple=true}
 })
 window.addEventListener('mouseup',e=>{if(e.button===2)input.hold=false})
 window.addEventListener('blur',()=>{clear();pause()})
 document.addEventListener('visibilitychange',()=>{
   tabbed=document.hidden;previous=0
   if(tabbed)pause()
 })
 function consume(dt){
   const d=k=>+down.has(k)
   input.forward=clamp(d('KeyW')-d('KeyS')-pad.y,-1,1)
   input.side=clamp(d('KeyD')-d('KeyA')+pad.x,-1,1)
   input.sprint=!!(pad.sprint||d('ShiftLeft')||d('ShiftRight'))
   input.crouch=!!(pad.slide||d('ControlLeft')||d('ControlRight')||d('KeyC'))
   look((d('ArrowRight')-d('ArrowLeft'))*dt*1100,(d('ArrowDown')-d('ArrowUp'))*dt*920)
   const rate=(1.1+settings.padSens*.043)*dt
   if(!game.p.dead&&!game.p.win){
     game.p.yaw+=pad.rx*rate
     game.p.pitch=clamp(game.p.pitch-pad.ry*rate*.78,-1.45,1.41)
   }
   game.step(pad.hold?{...input,hold:true}:input,dt)
   input.jump=input.boost=input.grapple=false
 }
 function handle(){
   const p=game.p
   for(const e of game.events){
    ui.event(e)
    if(e.type==='blast'){
      view.explode(e,t)
      audio.play('blast',e.x-p.x,p.s-e.s)
      view.shake(.12*e.size)
    }else audio.play(e.type,e.side?e.side*7:0,e.side?-5:0,e.kind||e.why)
    if(e.type==='bombed'||e.type==='clamp')view.shake(.6)
    if(e.type==='struck'||e.type==='down'||e.type==='breakup'){
      const q=patrolPose(game.level,p.s,t,game.winT)
      view.explode({x:q.x+(e.type==='struck'?1.6:0),y:q.y+2.38,s:q.s,size:e.type==='struck'?1.14:e.type==='down'?2.48:3.1},t)
      view.shake(e.type==='struck'?.19:.54)
    }
    if(e.type==='meltdown')view.shake(.72)
    if(e.type==='shockwave')view.shake(1.16)
    if(e.type==='roar'||e.type==='brake')view.shake(.44)
    if(e.type==='bullet'){
      view.effects.blast(e.q.x,e.q.y,e.q.s,t,.65)
      view.shake(.28)
    }
    if(e.type==='hit')view.shake(.64)
    if(e.type==='catch'||e.type==='fall')view.shake(.85)
    if(e.type==='respawn'){view.clear();lastBlast=p.s-10}
    if(e.type==='win'){ui.book();release()}
   }
   game.events.length=0
   if(game.level!==3&&p.s>1385&&p.s-lastBlast>32&&!p.win){
    lastBlast=p.s
    const side=Math.sin(t*2)>0?1:-1
    view.effects.blast(p.x+side*6.1,p.y-.1,p.s+12,t,1.8)
    audio.play('blast',side*6,-12);view.shake(.41)
   }
   for(const v of game.c.blocks){
     if(v.type==='steam'&&Math.abs(v.s-p.s)<24&&pressure(v,game.t)>3.08&&game.t-(v.last||-200)>2.75){
      v.last=game.t;audio.play('steam',v.x-p.x,p.s-v.s)
     }
   }
 }
 let qa
 function tick(now){
   requestAnimationFrame(tick)
   if(tabbed)return
   const raw=previous?(now-previous)*.001:1/60
   previous=now
   const dt=Math.min(.084,Math.max(0,raw))
   pad.poll(now)
   if(mode==='play'){
     if(pad.lost||pad.start)pause()
     else {
       input.jump ||= pad.jump
       input.boost ||= pad.boost
       input.grapple ||= pad.hook
     }
   }else navigate(pad,page,command)
   ui.device(page)
   if(mode==='paused'&&!qa?.drawOnce){return}
   if(mode!=='paused')t+=dt
   if(mode==='play'){
    acc+=dt*(qa?.rate||1)
    while(acc>=STEP){
      if(qa?.playing)qa.input()
      consume(STEP);acc-=STEP
    }
    handle();audio.update(game.p,game.t,dt,t,game.boss)
    if(game.p.win&&game.winT>(game.level===3?escape.duration:sortie.duration)){
       mode='result';audio.pause(true);show('result')
    }
   }
   view.animate(dt,t,mode==='menu')
   if(mode==='play')ui.refresh()
   if(qa){qa.drawOnce=false;qa.frame(raw)}
 }
 if(QA)qa=installTests({game,view,audio,command,canvas,getMode:()=>mode})
 window.addEventListener('resize',()=>{
   if(mode==='paused')view.animate(0,t,false)
 })
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
 canvas.addEventListener('webglcontextrestored',()=>view.animate(0,t,mode==='menu'))
 if(location.hash==='#inferno'){game.select(3);audio.setLevel(3);show('inferno')}
 else if(location.hash==='#fortress'){game.select(2);audio.setLevel(2);show('fortress')}
 else show('home')
 view.animate(0,t,true)
 $('#loader').hidden=true
 requestAnimationFrame(tick)
}
launch().catch(err=>{
 console.error(err)
 $('#loader small').textContent='無法啟動遊戲，請開啟 WebGL 2 與硬體加速，並重新載入。'
})
