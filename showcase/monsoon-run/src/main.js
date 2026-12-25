import { useSharedMaterials } from '../../_shared/materials.mjs'
import {DefaultLoadingManager} from 'three'
import {world} from './world.js'
import {Drive} from './drive.js'
import {createAudio} from './audio.js'
import {interfaceLayer,clock} from './ui.js'
import {course,clamp,smooth} from './course.js'

useSharedMaterials(DefaultLoadingManager)
if(globalThis.__monsoonAssets)DefaultLoadingManager.setURLModifier(u=>globalThis.__monsoonAssets[u]||u)
const {min,max,abs}=Math
const opts=new URLSearchParams(location.search),test=opts.has('lab')
const lapKey='monsoon.longpu.v1'
function readBest(){
 try{
  const t=Number(localStorage.getItem(lapKey))
  if(t>0&&Number.isFinite(t))return t
 }catch{}
 return Infinity
}
const h=1/120
const normal={gas:0,brake:0,turn:0,hand:false}
async function run(){
 const [ui,ctx]=await Promise.all([interfaceLayer(),world()])
 const c=new Drive(),audio=createAudio()
 const g={car:c,phase:'menu',elapsed:0,penalty:0,cp:0,best:readBest(),record:false,mute:false,pad:false,hide:false,timer:0,fade:0,msg:0,message:''}
 g.touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches
 const author=document.querySelector('#author')
 const drive=document.querySelector('#drive')
 const held=new Map()
 const pressing=name=>[...held.values()].some(button=>button.dataset.hold===name)
 function release(id){
   const button=held.get(id)
   held.delete(id)
   if(button&&!pressing(button.dataset.hold))button.classList.remove('pressed')
 }
 function clearTouch(){
   for(const id of held.keys())release(id)
 }
 drive.addEventListener('pointerdown',e=>{
   const button=e.target.closest('[data-hold]')
   if(!button)return
   e.preventDefault()
   button.setPointerCapture(e.pointerId)
   held.set(e.pointerId,button)
   button.classList.add('pressed')
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
   drive.addEventListener(type,e=>release(e.pointerId))
 }
 drive.addEventListener('contextmenu',e=>e.preventDefault())
 drive.addEventListener('click',e=>{
   if(e.target.dataset.action)onAction(e.target.dataset.action)
 })
 const keys=new Set()
 const pads=new Set()
 let before='',from='',controls={...normal},t=0,acc=0,mud=.03,rain=.74,hood=false,previous=0
 let last,events=[],pad=null,driver=null
 function resize(){
  const w=innerWidth,H=innerHeight,scale=clamp(Number(opts.get('scale'))||Math.min(devicePixelRatio,Math.sqrt(2073600/(w*H))),.6,2)
  ctx.resize(w,H,scale);ui.resize(w,H)
 }
 addEventListener('resize',resize)
 resize()
 function message(label,duration=1.66){g.message=label;g.msg=duration}
 function home(){
   g.phase='menu';g.hide=false;g.msg=0;hood=false;c.reset(236,1.56);ctx.reset();mud=.105
 }
 function beep(final){events.push(['beep',final]);audio.beep(final)}
 function start(){
   clearTouch()
   g.phase='count';g.elapsed=g.cp=g.penalty=g.fade=g.msg=0;g.timer=3;g.hide=false;g.record=false
   ctx.reset();c.reset();mud=.03;acc=0;controls={...normal}
   beep(false)
 }
 function recover(){
   const cp=g.cp>0?course.checks[g.cp-1]:0
   g.fade=c.body?.28:0
   c.reset(max(cp,c.s-4.5));ctx.reset()
   g.elapsed+=3;g.penalty+=3
   message('車輛復位　+3 秒')
 }
 function pause(){
   if(g.phase==='pause'){g.phase=before;previous=0}
   else if(['race','count'].includes(g.phase)){before=g.phase;g.phase='pause';keys.clear();clearTouch()}
 }
 function onAction(key,gesture=true){
  if(gesture&&key!=='full')audio.start()
  if(key==='sound'){g.mute=!g.mute;audio.setMuted(g.mute)}
  if(key==='full'){
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
   else document.documentElement.requestFullscreen?.().catch(()=>{})
  }
  if(g.phase==='help'){
    if(['back','ok','pause','help'].includes(key))g.phase=from
    return
  }
  if(key==='help'&&(g.phase==='menu'||g.phase==='pause')){from=g.phase;g.phase='help';return}
  if(key==='home'||key==='back'&&(g.phase==='finish'||g.phase==='pause'))home()
  else if(key==='start'||key==='restart'||key==='ok'&&(g.phase==='menu'||g.phase==='finish'))start()
  else if(key==='ok'&&g.phase==='pause'||key==='pause')pause()
  else if(key==='cam'&&(g.phase==='race'||g.phase==='count'))hood=!hood
  else if(key==='reset'&&g.phase==='race')recover()
  else if(key==='hide'&&g.phase==='race')g.hide=!g.hide
 }
 ui.onAction(onAction)
 addEventListener('keydown',e=>{
  if(e.target === author && e.code === 'Enter')return
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const action={KeyR:'reset',KeyC:'cam',KeyH:'hide',KeyM:'sound',KeyF:'full',KeyP:'pause',Escape:g.phase==='finish'?'home':'pause',Enter:'ok',NumpadEnter:'ok',KeyN:'restart',Slash:'help'}[e.code]
  if(action||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
  if(e.repeat)return
  keys.add(e.code)
  if(action)onAction(action)
  else if(e.code==='Space'&&['menu','finish'].includes(g.phase))onAction('start')
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 function loseFocus(){keys.clear();clearTouch();if(!test&&['count','race'].includes(g.phase))pause()}
 addEventListener('blur',loseFocus)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();previous=0})
 function input(){
   pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected)
   g.pad=!!pad
   let x=0,throttle=0,braking=0,hand=false
   if(pad){
     const pressed=i=>pad.buttons[i]?.pressed||false
     for(const [btn,action] of [[0,'ok'],[1,g.phase==='menu'?'help':'back'],[3,'cam'],[2,'reset'],[9,'pause'],[8,'restart'],[4,'sound']]){
       if(pressed(btn)){
         if(!pads.has(btn))onAction(action)
         pads.add(btn)
       }else pads.delete(btn)
     }
     const axis=pad.axes[0]||0
     x=Math.sign(axis)*clamp((abs(axis)-.105)/.895)**1.25
     throttle=pad.buttons[7]?.value||0;braking=pad.buttons[6]?.value||0
     hand=pressed(0)
   }else pads.clear()
   const down=(a,b)=>keys.has(a)||keys.has(b)
   const turn=Number(down('ArrowRight','KeyD')||pressing('right'))-Number(down('ArrowLeft','KeyA')||pressing('left'))
   return {gas:down('ArrowUp','KeyW')||pressing('gas')?1:throttle,brake:down('ArrowDown','KeyS')||pressing('brake')?1:braking,hand:hand||pressing('hand')||keys.has('Space'),turn:turn||x}
 }
 function advance(u){
   if(g.phase==='count'){
    const count=Math.ceil(g.timer)
    g.timer=max(0,g.timer-h)
    c.rpm=1080+u.gas*(3300+180*Math.sin(t*26))
    if(g.timer<h*.001){g.phase='race';g.timer=0;beep(true)}
    else if(Math.ceil(g.timer)!==count)beep(false)
   }else if(g.phase==='race'){
    g.elapsed+=h;g.msg=max(0,g.msg-h);g.fade=max(0,g.fade-h)
    c.tick(h,u,rain)
    const splat=c.wheels.reduce((a,w)=>max(a,w.depth),0)
    if(!c.p.bridge)mud=clamp(mud+h*abs(c.v)*(.00041+.0011*splat))
    if(c.settled>.95||c.crash>12)recover()
    if(c.s>=course.checks[g.cp]){
      g.cp++;message('檢查點  '+g.cp+'    '+clock(g.elapsed));beep(true)
    }
    if(c.s>=course.length&&g.cp===course.checks.length){
     g.phase='finish';g.record=g.elapsed<g.best
     if(g.record){g.best=g.elapsed;try{localStorage.setItem(lapKey,String(g.best))}catch{}}
     beep(true)
    }
   }
 }
 function frame(dt,u=null,paint=true){
  controls=u||input()
  const freeze=g.phase==='pause'||g.phase==='help'||g.phase==='finish'
  if(!freeze){
   acc+=min(dt,.1)
   for(;acc+1e-9>=h;acc-=h){
    t+=h
    if(driver&&g.phase==='race')controls=driver(c)
    advance(controls)
   }
  }
  if(!paint)return
  const i={time:t,dt:freeze?0:dt,speed:c.body?Math.hypot(c.v,c.lateral):c.v,rpm:c.rpm,gear:c.gear,throttle:c.body?0:controls.gas,brake:controls.hand?1:controls.brake,
    rub:c.rub,slip:c.body?0:c.slip,slide:c.slide,scrape:c.scrape,hitSide:c.hitSide,bridge:c.p.bridge,hood:hood&&!c.body,paused:freeze,impact:c.impact,land:c.land,waterfall:clamp(1-abs(c.s-294)/87),wheels:c.wheels,mud}
  ctx.draw(c,i,g.phase==='menu'||g.phase==='help'&&from==='menu'?'hero':hood?'hood':'chase',dist=>{events.push(['thunder',dist]);audio.thunder(dist)})
  rain=i.rain
  if(test){
   const {car,wheels,...state}=i
   last={...state,wheels:wheels.map(({contact,depth})=>({contact,depth})),events}
  }
  events=[]
  audio.update(i)
  c.impact=c.land=0
  const visible=g.touch&&(g.phase==='count'||g.phase==='race')
  const hideAuthor = g.phase !== 'menu'
  if(author.hidden !== hideAuthor) author.hidden = hideAuthor
  if(drive.hidden===visible){
    drive.hidden=!visible
    if(!visible)clearTouch()
  }
  ui.draw(g)
 }
 function loop(ms){
   const dt=previous?min(.1,(ms-previous)*.001):h
   previous=ms
   if(!document.hidden)frame(dt)
   requestAnimationFrame(loop)
 }
 home()
 frame(h)
 document.querySelector('#load').remove()
 if(test){
   window.lab={ctx,c,g,frame,action:key=>onAction(key,false),get sound(){return last},setDriver:f=>driver=f,createAudio,course,
    pose(s,mode='chase',d=0,time=1.5){g.phase=mode==='hero'?'menu':'race';g.hide=true;hood=mode==='hood';c.reset(s,d);t=time;ctx.reset();frame(0)},
    step(n,auto=false){frame(n/120,auto?undefined:input())}}
 }else requestAnimationFrame(loop)
}
run().catch(e=>{
 console.error(e)
 document.querySelector('#load div').textContent='無法啟動，請確認瀏覽器已開啟 WebGL 2，並透過本機網址載入。'
})
