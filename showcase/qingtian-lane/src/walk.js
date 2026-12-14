import {districtMap} from './districtMap.js'
import {navigation,makeGuide} from './navigation.js'
import * as T from 'three'
const $=s=>document.querySelector(s)
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt))
const TAU=2*Math.PI

export function makeWalk(ctx,cam,canvas) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches
  let x,y,z,yaw,pitch,look,tilt,phase=0,bob=0,sideStep=0,vx=0,vz=0,curb=0
  let guide=false,idle,thumb=null,eye=null,sx=0,sy=0
  const keys=new Set(),stick=$('#stick'),knob=$('#knob')
  const first=[-.22,1.575,.85,-.084,.092]
  const poses=[first,[2.77,1.575,-16.56,.037,.027],[.98,1.575,-40,-.02,.172],[-.51,1.575,-49.45,-2.97,.078],
    [-.994,1.575,-1.511,.384,-.438],[-.164,1.575,-4.226,2.176,-.439],
    [1.82,1.575,-36.5,-1.57,.045],[21.7,1.575,-78.23,-.03,.19],
    [16.1,1.575,23.14,-2.46,.152],[43,1.575,2,.06,.064]]
  function set(...pose) {
    ;[x,y,z,yaw,pitch]=pose
    vx=vz=bob=sideStep=phase=curb=0
    look=yaw;tilt=pitch
    // A map opened in the same frame must freeze the new view.
    cam.position.set(x,y,z)
    cam.rotation.set(pitch,yaw,0,'YXZ')
    keys.clear()
    guide=false
    reflectUI()
  }
  function reflectUI(){
    $('#guide').setAttribute('aria-pressed',String(guide))
    $('#guide span').innerText=guide?'停止漫步':'自動漫步'
    document.body.classList.toggle('moving',guide)
  }
  function hide(){document.body.classList.add('still')}
  function show(sec=4){
    clearTimeout(idle)
    document.body.classList.remove('still')
    idle=setTimeout(hide,sec*1000)
  }
  function steer(){
    if(guide){guide=false;reflectUI()}
    hide()
  }
  function guiding(){
    guide=!guide
    if(guide){keys.clear();sx=sy=0;guidePath.start(x,z,look)}
    reflectUI();show(2)
  }
  const map=districtMap(poses,visit)
  function toggleMap(){
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    release()
    map.toggle(x,z,yaw)
    if(!map.open)show(4)
  }
  $('#map').onclick=toggleMap
  function reset(){set(...first);show(4)}
  function visit(i) {
    if(!poses[i])return
    set(...poses[i]);hide()
  }
  set(...(/^#\d$/.test(location.hash)?poses[(Number(location.hash.slice(1))||10)-1]:first))
  window.addEventListener('hashchange',()=>{
    if(map.open)toggleMap()
    if(location.hash==='#walk'){reset();guiding()}
    else if(/^#\d$/.test(location.hash))visit((Number(location.hash.slice(1))||10)-1)
    else reset()
  })
  const goFull=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else document.documentElement.webkitRequestFullscreen?.()
  }
  $('#guide').onclick=guiding
  $('#home').onclick=reset
  $('#full').onclick=goFull
  if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)$('#full').hidden=true
  $('#drawer').addEventListener('focusin',()=>show(10))
  $('#drawer').addEventListener('pointermove',()=>show(5))
  document.addEventListener('fullscreenchange',()=>{
    $('#full').setAttribute('aria-label',document.fullscreenElement?'離開全螢幕':'全螢幕')
    show(3)
  })
  const walkkeys=['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','ShiftLeft','ShiftRight','KeyQ','KeyE']
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='KeyM'&&!e.repeat){toggleMap();return}
    if(map.open){
      if(/^Digit[0-9]$/.test(e.code)&&!e.repeat){toggleMap();visit((Number(e.code.slice(-1))||10)-1)}
      return
    }
    if(walkkeys.includes(e.code)){e.preventDefault();keys.add(e.code);steer();return}
    if(e.repeat)return
    if(/^Digit[0-9]$/.test(e.code))visit((Number(e.code.slice(-1))||10)-1)
    if(e.code==='KeyR'||e.code==='Home')reset()
    if(e.code==='KeyG')guiding()
    if(e.code==='KeyF')goFull()
    if(e.code==='KeyH'||e.code==='Slash'||e.code==='Escape'){
      if(e.code==='Escape')steer()
      if(document.body.classList.contains('still'))show(8);else hide()
    }
  })
  function release(){
    keys.clear();thumb=eye=null;sx=sy=vx=vz=0;stick.classList.remove('active')
    canvas.classList.remove('held')
  }
  window.addEventListener('blur',release)
  window.addEventListener('keyup',e=>keys.delete(e.code))
  const lock=()=>document.pointerLockElement===canvas
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.ondblclick=async e=>{
    if(matchMedia('(pointer:coarse)').matches||lock())return
    try{await canvas.requestPointerLock?.()}catch{}
  }
  document.addEventListener('pointerlockchange',()=>{release();if(lock())hide();else show(4)})
  canvas.onpointerdown=e=>{
    if(lock())return
    const touch=e.pointerType!=='mouse'
    const p={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),dx:0}
    canvas.setPointerCapture(e.pointerId)
    if(touch&&e.clientX<innerWidth*.44&&!thumb){
      thumb=p
      stick.style.left=p.x+'px';stick.style.top=p.y+'px'
      stick.classList.add('active')
    }else if(!eye){
      eye=p;canvas.classList.add('held')
    }
  }
  function aim(dx,dy,sens){
    look-=dx*sens;tilt=clamp(tilt-dy*sens,-1.4,1.43)
    steer()
  }
  canvas.onpointermove=e=>{
    if(lock()){aim(e.movementX,e.movementY,.0024);return}
    const p=thumb?.id===e.pointerId?thumb:eye?.id===e.pointerId?eye:null
    if(!p){
      if(e.clientY>innerHeight-94 && e.pointerType==='mouse') show(4)
      return
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    p.dx+=Math.hypot(dx,dy)
    if(p===thumb){
      if(p.dx>4)steer()
      const r=Math.max(43,Math.hypot(dx,dy))
      sx=dx/r;sy=-dy/r
      knob.style.transform='translate('+sx*38+'px,'+(-sy*38)+'px)'
    }else{
      p.x=e.clientX;p.y=e.clientY
      if(p.dx>2)aim(dx,dy,e.pointerType==='mouse'?.0042:2.45/Math.min(innerWidth,innerHeight))
    }
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    const p=thumb?.id===e.pointerId?thumb:eye?.id===e.pointerId?eye:null
    if(!p)return
    if(p===thumb){
      thumb=null;sx=sy=0;knob.style.transform=''
      stick.classList.remove('active')
    }else{eye=null;canvas.classList.remove('held')}
    if(e.type==='pointerup'&&p.dx<6&&performance.now()-p.t<370){
      if(guide)steer()
      else if(document.body.classList.contains('still'))show(6)
      else hide()
    }
  }
  const nav=navigation(ctx),guidePath=makeGuide(nav)
  function move(dx,dz){
    ;[x,z]=nav.step(x+dx,z+dz)
  }
  const on=k=>Number(keys.has(k))
  function update(dt,time){
    if(map.open)return
    let wantX,wantZ
    if(guide){
      const target=guidePath.advance(x,z,look,dt)
      const d=T.MathUtils.euclideanModulo(target.yaw-look+Math.PI,TAU)-Math.PI
      look+=clamp(d*(1-Math.exp(-2.1*dt)),-1.66*dt,1.66*dt)
      tilt=damp(tilt,target.tilt,1.7,dt)
      wantX=target.vx;wantZ=target.vz
    }else{
      look+=(on('KeyQ')-on('KeyE'))*dt*1.58
      const front=on('KeyW')+on('ArrowUp')-on('KeyS')-on('ArrowDown')+sy
      const side=on('KeyD')+on('ArrowRight')-on('KeyA')-on('ArrowLeft')+sx
      const speed=(on('ShiftLeft')||on('ShiftRight')?3.32:1.63)/Math.max(1,Math.hypot(front,side))
      wantX=(side*Math.cos(look)-front*Math.sin(look))*speed
      wantZ=(-side*Math.sin(look)-front*Math.cos(look))*speed
    }
    yaw=damp(yaw,look,22,dt);pitch=damp(pitch,tilt,22,dt)
    vx=damp(vx,wantX,10,dt);vz=damp(vz,wantZ,10,dt)
    const px=x,pz=z,n=Math.ceil(dt/.016)
    for(let i=0;i<n;i++)move(vx*dt/n,vz*dt/n)
    const traveled=Math.hypot(x-px,z-pz),speed=Math.min(3.32,traveled/dt)
    const power=motion?0:Math.min(1.45,speed*.65)
    bob=damp(bob,power,10,dt);phase+=traveled*Math.PI/(.76+.088*speed)
    sideStep=damp(sideStep,(vx*Math.cos(yaw)-vz*Math.sin(yaw)),9,dt)
    curb=damp(curb,nav.height(x,z),11,dt)
    const sway=Math.sin(phase)*.019*bob
    const rise=(Math.sin(phase*2-.42)*.023+Math.sin(phase*4)*.0045)*bob
    const breathe=motion?0:.0029*Math.sin(time*1.46)
    cam.position.set(x+sway*Math.cos(yaw),y+rise+curb+breathe,z-sway*Math.sin(yaw))
    cam.rotation.set(pitch+.0036*Math.sin(2*phase+.71)*bob+breathe*.58,
      yaw+.0042*Math.cos(phase)*bob,motion?0:.0051*Math.sin(phase)*bob-.0045*sideStep,'YXZ')
  }
  return {update,set,start:()=>{show(7);if(location.hash==='#walk')guiding()}, get state(){return {x,y,z,yaw,pitch,guide,progress:guidePath.progress}}}
}
