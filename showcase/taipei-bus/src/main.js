import {createSimulation,navigation,grades} from './simulation.js'
import {createView} from './view.js'
import {createAudio} from './audio.js'
import {createInterface,el} from './interface.js'
import {project,stops} from './route.js'
import {initialQuality} from './quality.js'

const url=new URL(location.href)
const qa=url.searchParams.has('qa')
const seed=qa?72:undefined
const prefersTouch=matchMedia('(pointer:coarse)').matches
const prefs={ muted:false }
const audio=createAudio()
let frozen=false,mode='title',sheet='',tm=0,view,frameTime=0,accum=0
const sim=createSimulation((event,i)=>{if(!frozen)audio.event(event,i)})
const b=sim.state,ui=createInterface(b,prefs)
const keys={}
const holds=new Map()
const canvas=el('game')
let saved
try {
  saved=document.cookie.match(/(?:^|; )tle-lang=(en|zh)(?:;|$)/)?.[1]
  Object.assign(prefs,JSON.parse(localStorage.getItem('taipei-bus-options')||'{}'))
  b.assist=prefs.assist??true
} catch { /* Embedded browsers may disable storage. */ }
prefs.quality=initialQuality(prefersTouch,prefs)
function save() {
  try { localStorage.setItem('taipei-bus-options',JSON.stringify({...prefs,assist:b.assist})) } catch {}
}
const explicit=url.searchParams.get('lang')
b.en=['zh','en'].includes(explicit)?explicit==='en':(window.tleLanguage?.current || (url.pathname.endsWith('.en.html')?'en':saved) || (/^zh/i.test(navigator.languages?.[0]||navigator.language)?'zh':'en'))==='en'
function language(en) {
  b.en=en
  const lang=en?'en':'zh'
  if(window.tleLanguage) window.tleLanguage.save(lang)
  else {
    try { document.cookie='tle-lang='+lang+'; Max-Age=31536000; Path=/; SameSite=Lax' } catch {}
    url.searchParams.set('lang',lang)
    history.replaceState(null,'',url)
  }
  ui.localize()
  if(sheet) ui.sheet(sheet)
  if(mode==='drive') draw(0,true)
}
if(['zh','en'].includes(explicit)) language(b.en)
else ui.localize()
audio.mute(prefs.muted)
function setMode(m) {
  mode=m
  document.body.dataset.mode=m
  frameTime=0
  accum=0
  release()
}
function release() {
  for(const k in keys) delete keys[k]
  for(const button of holds.values()) button.classList.remove('active')
  holds.clear()
}
function center() {
  Object.assign(view.look,{yaw:0,pitch:0,zoom:15})
}
function start() {
  if(!view) return
  audio.enable()
  hide()
  sim.reset()
  ui.manual(!b.assist)
  view.traffic.reset(seed)
  setMode('drive')
  view.traffic.update(b,0)
  center()
  draw(0,true)
  canvas.focus({preventScroll:true})
}
function open(type) {
  release()
  sheet=type
  audio.quiet(true)
  ui.sheet(type)
}
function hide() {
  if(sheet==='end') return
  sheet=''
  el('sheet').close()
  frameTime=0
  if(mode==='drive') {
    audio.quiet(frozen)
    canvas.focus({preventScroll:true})
  }
}
function menu() {
  sheet=''
  el('sheet').close()
  audio.quiet(true)
  sim.reset()
  view.traffic.reset(seed,true)
  setMode('title')
  el('start').focus({preventScroll:true})
  draw(0,true)
}
function mute(m) {
  prefs.muted=m
  audio.mute(m)
  ui.localize()
  save()
}
el('start').onclick=start
el('freeDrive').onclick=()=>{start();action('KeyV')}
el('manual').onclick=()=>ui.manual(el('manualKeys').hidden)
el('pause').onclick=()=>open('pause')
el('close').onclick=hide
el('resume').onclick=()=>{
  if(sheet==='end') {
    const retryFree=b.revoked && b.free
    sheet=''
    start()
    if(retryFree)action('KeyV')
  }
  else hide()
}
el('return').onclick=menu
el('sheet').oncancel=e=>{e.preventDefault();hide()}
el('guide').onclick=()=>open('keys')
el('optionsButton').onclick=()=>open('settings')
el('sound').onclick=()=>mute(!prefs.muted)
el('language').onclick=()=>language(!b.en)
if(!document.fullscreenEnabled) el('full').hidden=true
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
el('sheetBody').onclick=({target})=>{
  if(target.id==='recover') {hide();action('KeyX')}
  if(target.id==='drivingMode') {hide();action('KeyV')}
}
el('sheetBody').onchange=({target})=>{
  if(target.id==='quality') {
    prefs.quality=Number(target.value)
    prefs.graphicsChosen=true
    view.resize(prefs.quality)
  }
  if(target.id==='locale') language(!!target.selectedIndex)
  if(target.id==='assist') {
    b.assist=target.checked
    ui.manual(!b.assist)
  }
  if(target.id==='volume') mute(!target.checked)
  save()
  draw(0,true)
}

const alias={ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowDown:'KeyS',ArrowUp:'KeyW',NumpadEnter:'Enter'}
function action(k) {
  if(mode!=='drive'||sheet) return
  if(k==='KeyC'||k==='KeyV') center()
  if(k==='KeyG'||k==='KeyF'||k==='Space') ui.manual(true)
  sim.command(k)
  ui.hud()
}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||!view||e.isComposing) return
  const k=alias[e.code]||e.code
  if (e.repeat && (k==='Enter'||k==='Escape')) {e.preventDefault();return}
  if (sheet) {
    if (sheet==='pause' && k==='KeyP' && !e.repeat) hide()
    return
  }
  if(k==='Enter' && document.activeElement.matches('a,button')) return
  if(mode==='title') {
    if(k==='Enter'||k==='KeyV'||k==='KeyC') {e.preventDefault();start();if(k!=='Enter') action(k)}
    return
  }
  if(k==='Escape'||k==='KeyP') { e.preventDefault();if(!e.repeat) open('pause');return }
  if(!/^(Key[WASDQEFGHCRXVB]|Space|Enter)$/.test(k)) return
  if(k==='Space' && document.activeElement.matches('button:focus-visible')) return
  e.preventDefault()
  if(!keys[k]&&!e.repeat) action(k)
  keys[k]=true
})
window.addEventListener('keyup',e=>delete keys[alias[e.code]||e.code])
window.addEventListener('blur',()=>{release();if(mode==='drive'&&!sheet&&!qa)open('pause')})
function hold(pointer,button) {
  const last=holds.get(pointer)
  if(last===button) return
  holds.delete(pointer)
  if(last && ![...holds.values()].includes(last)) {
    delete keys[last.dataset.key]
    last.classList.remove('active')
  }
  if(button) {
    holds.set(pointer,button)
    keys[button.dataset.key]=true
    button.classList.add('active')
  }
}
for(const btn of document.querySelectorAll('[data-key]')) {
  const k=btn.dataset.key
  if(btn.hasAttribute('data-hold')) {
    btn.onpointerdown=e=>{
      if(sheet || mode!=='drive' || e.button!==0) return
      btn.setPointerCapture(e.pointerId)
      hold(e.pointerId,btn)
    }
    if(btn.closest('.steer')) btn.onpointermove=e=>{
      if(!holds.has(e.pointerId))return
      const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('.steer button')
      if(next)hold(e.pointerId,next)
    }
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>hold(e.pointerId)
  } else btn.onclick=()=>{action(k);btn.blur()}
}
let drag
canvas.onpointerdown=e=>{
  if(mode!=='drive') return
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,movement:0,code:view.switchAt(e.clientX,e.clientY)}
  canvas.setPointerCapture(drag.id)
}
canvas.onpointermove=e=>{
  if(!drag) {
    if(mode==='drive') canvas.style.cursor=view.switchAt(e.clientX,e.clientY)?'pointer':'grab'
    return
  }
  if(e.pointerId!==drag.id) return
  drag.movement+=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)
  const l=view.look,sign=b.view?1:-1
  l.yaw+=(e.clientX-drag.x)*.0052*sign
  l.pitch=Math.min(1.22,Math.max(-1,(e.clientY-drag.y)*.004+l.pitch))
  drag.x=e.clientX;drag.y=e.clientY
}
canvas.onpointerup=e=>{
  if(drag?.id===e.pointerId && drag.movement<7 && drag.code) action(drag.code)
}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onwheel=e=>{
  if(b.view===2) view.look.zoom=Math.max(7,Math.min(30,view.look.zoom+e.deltaY*.018))
}

const dt=1/60
function advance(input=keys) {
  sim.tick(dt,input,view.traffic.obstacles)
  view.traffic.update(b,dt)
}
function draw(elapsed,force=false) {
  const stats=view.draw(mode,tm,elapsed,force)
  if(mode==='drive') ui.hud()
  if(b.done && !sheet) open('end')
  return stats
}
function frame(t) {
  requestAnimationFrame(frame)
  const elapsed=frameTime?Math.min(.1,(t-frameTime)*.001):0
  frameTime=t
  if(frozen||sheet) return
  tm+=elapsed
  if(mode==='drive') {
    accum+=elapsed
    while(accum+1e-8>=dt && !b.done) {
      advance()
      accum-=dt
    }
    if(!drag && b.view!==2) {
      view.look.yaw*=Math.exp(-7*elapsed)
      view.look.pitch*=Math.exp(-7*elapsed)
    }
    audio.update(b,view.traffic.obstacles)
  }
  draw(elapsed)
}

async function init() {
  view=await createView(canvas,b,seed,prefs.quality)
  // A viewport change clears WebGL buffers even while the modal stops the clock.
  window.addEventListener('resize',()=>{if(sheet || frozen)draw(0,true)})
  draw(0,true)
  el('loading').hidden=true
  el('start').disabled=el('freeDrive').disabled=false
  requestAnimationFrame(frame)
  if(qa) {
    // Browser QA can advance a deterministic clock, but still has to drive
    // through the same inputs, passenger exchange, collisions and route.
    window.busQA={
      freeze(on=true){frozen=on;frameTime=0;audio.quiet(on||mode!=='drive')},
      snapshot:()=>({...b,mode,sheet,nav:navigation(b),grades:grades(b),actors:view.traffic.obstacles.length}),
      run(n,driver){
        if(!frozen || mode!=='drive') throw Error('Start shift and freeze the QA clock first')
        let steps=0
        for(;steps<n&&!b.done;steps++){
          const input=driver?.(b,view.traffic.obstacles,navigation,project,stops)
          input?.commands.forEach(k=>sim.command(k))
          advance(input?.keys)
        }
        tm+=dt*steps
        return draw(dt*steps,steps===0 || steps>6)
      },
      redraw:()=>draw(0,true),
      // For repeatable close-ups, keep the camera relative to the moving
      // chassis and record the final world transform (including suspension).
      lens(lens) {
        if (!frozen) throw Error('Freeze the QA clock first')
        view.look.lens=lens
        draw(0,true)
        return [...view.camera.matrixWorld.elements,view.camera.fov]
      },
      sample:()=>draw(0),
      impacts:()=>view.traffic.obstacles.filter(v=>v.damage).map(v=>({
        type:v.type,x:v.x,z:v.z,yaw:v.yaw,damage:v.damage,id:v.id??v.walkerId,
        fall:v.fall&&{origin:v.fall.origin,hip:v.fall.rider.pelvis.p,head:v.fall.rider.head.p,
          chassis:v.fall.body?.position??null,roll:v.fall.roll,pitch:v.fall.pitch}
      })),
      walker:view.traffic.actorModel,
      vehicle(id) {
        for(const mesh of view.traffic.group.children) {
          if(!mesh.visible || !(mesh.geometry.userData.axles||mesh.geometry.userData.radius)) continue
          const i=mesh.userData.actors.findIndex((v,i)=>i<mesh.count && v?.id===id)
          if(i<0)continue
          return {name:mesh.name,body:mesh.uuid,geometry:mesh.geometry.uuid,
            coverage:mesh.geometry.attributes.trafficCoverage.getX(i),occupant:view.traffic.actorModel(id)}
        }
      },
      // Read submitted chassis instances, since a vehicle can still exist in
      // the simulation while missing from a rendered frame.
      titleScooters:()=>view.traffic.group.children.flatMap(mesh=>{
        if(!mesh.geometry.userData.radius)return []
        return mesh.userData.actors.slice(0,mesh.count).filter(v=>v?.titleRider)
          .map(v=>({id:v.id,x:v.x,mesh:mesh.uuid}))
      }),
      nearby:()=>view.traffic.obstacles.filter(o=>!o.fall && Math.hypot(o.x-b.x,o.z-b.z)<32)
        .map(({id,type,variant,x,z,yaw,speed,width,length})=>({id,type,variant,x:x-b.x,z:z-b.z,yaw,speed,width,length})),
      size:()=>[canvas.width,canvas.height],
    }
  }
}
init().catch(error=>{
  console.error(error)
  document.querySelector('#loading span').textContent=ui.tr('載入失敗，請確認已啟用 WebGL 2 並重新整理。','Loading failed. Enable WebGL 2 and reload.')
})
