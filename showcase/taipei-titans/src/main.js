import * as T from 'three'
import {optics} from './optics.js'
import {createCity} from './city.js'
import {createDome} from './dome.js'
import {createSpire} from './spire.js'
import {heading} from './stance.js'
import {match,step,tick} from './combat.js'
import {effects} from './effects.js'
import {ui,config} from './ui.js'
import plate from '../assets/plate-diff.jpg'
import arm from '../assets/plate-arm.jpg'
import normal from '../assets/plate-nor_gl.jpg'
import {stock} from './foundry.js'
import {sound} from './audio.js'
const clamp=x=>Math.min(1,Math.max(0,x)),s=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*t
const {sin,cos,PI}=Math
function boot(){
 const lens=optics(document.querySelector('#world'),config.quality)
 const {scene,camera,renderer,resize}=lens
 const city=createCity(scene),rigs=[createSpire(),createDome()]
 lens.reflectCity(rigs)
 for(const r of rigs)scene.add(r.root)
 const fx=effects(scene,rigs,city),audio=sound(config)
 const shot=document.querySelector('#shot')
 let g,time=0,intro=0,prevShot='',buffer=0,trauma=0,flare=0,push=0,zoom=0,first=true,live=true
 let heave=0,heaveSpeed=0,recoil=0,kick=0
 const target=new T.Vector3(0,5,0),view=new T.Vector3(0,3,17)
 const panel=ui(audio,{reset,resize,start:()=>{intro=0;prevShot='';audio.play('servo')},battle})
 const pad=()=>Math.max(1,1.52/camera.aspect)
 function reset(player=0){
  g=match(player,config.difficulty);city.reset();fx.clear();first=true
  heave=heaveSpeed=recoil=kick=buffer=trauma=flare=zoom=push=0
 }
 function battle(){
  for(const a of g.actors){a.transform=1;a.yaw=a.id?PI/2:-PI/2}
  first=true;buffer=0;audio.play('impact',1)
 }
 function label(txt){
   if(prevShot!==txt){prevShot=txt;shot.innerHTML=txt}
 }
 function establish(t,dt){
   const [a,b]=g.actors
   const was=[a.transform,b.transform]
   a.transform=clamp((t-2.77)/6.85);b.transform=clamp((t-10.35)/6.85)
   a.yaw=-.43-1.14*s(.74,1,a.transform);b.yaw=.36+1.21*s(.69,1,b.transform)
   for(const f of g.actors)for(const [i,key] of [.08,.32,.64,.91].entries()){
    if(f.transform>=key&&was[f.id]<key){
     audio.play(i===3?'impact':'lock',i===3?2:1,f.id,'deploy',f.id?-.32:.32)
     if(i!==3)audio.play('servo',1,f.id)
     fx.lock(f,i);trauma=i===3?.27:.074;flare=.23
    }
   }
   if(t<1.93){
    label('<b>TAIPEI &nbsp; 2049</b><span>信義區　／　17:42</span>')
    return [-.13,.17+t*.13,4.64-t*1.46,.19,1+t*.65,-11,61]
   }
   if(t<9.75){
    const f=a.transform,k=s(.35,.92,f)
    label(t<4.7?'<b>TAIPEI 101</b><span>天穹巨神　／　啟動</span>':'')
    const x=7.8+mix(10,-6,s(1.93,9.75,t))
    return [x,5.7-3*k,32-16.4*k,7.8,11.9-k*6.66,0,51-5*k]
   }
   if(t<17.36){
    const f=b.transform,k=s(.17,.88,f)
    label(t<12.15?'<b>TAIPEI DOME</b><span>大地巨神　／　啟動</span>':'')
    return [-7.8+mix(-6.7,6,s(9.75,17.36,t)),8.1-5.66*k,14.2+2.75*sin(f*PI),-7.8,2.13+2.35*k,0,44]
   }
   label('')
   const k=s(17.36,18.86,t)
   return [-1.5+k*2,1.47+2*k,22-k*2.8,0,5.17,0,44]
 }
 function lineup(){
   const [a,b]=g.actors
   a.transform=b.transform=1
   if(panel.page==='home'){
    a.x=-2.34;a.z=0;b.x=4.45;b.z=.22
    a.yaw=.895+.038*sin(time*.46);b.yaw=-1.031+.05*cos(time*.53)
    const portrait=camera.aspect<1
    const t=Math.exp(-time*1.65),w=portrait?12.1/Math.max(camera.aspect,.34):12.68*Math.max(1,1.72/camera.aspect)
    const x=portrait?1.2:-2.54+.25*sin(time*.26)
    return [x+.16,3.56+.25*cos(time*.41)-.8*t,w+t*2.35+.21*cos(time*.43),x,portrait?6.8-w*.128:6.33+.13*sin(time*.42),0,40]
   }
   a.x=4.92;a.yaw=-.46;b.x=-4.98;b.yaw=.51
   for(const f of g.actors)f.z=f.id===panel.player?1.32:-.69
   return [.15*sin(time*.44),2.9,16.22*pad(),0,5.48,0,46]
 }
 function combatCamera(dt){
   const [a,b]=g.actors,mid=(a.x+b.x)*.5,midZ=(a.z+b.z)*.5,l=Math.hypot(a.x-b.x,a.z-b.z)
   const fin=g.winner!==null?g.finalTime:0,winner=g.actors[g.winner]
   const superF=g.actors.find(actor=>actor.action==='ult'),lift=Math.max(a.y,b.y)
   const swing=superF?sin(PI*s(.01,.73,superF.phase)):0
   const focus=winner?s(.97,2.79,fin):0
   const angle=clamp((a.z-b.z)*.15+.5)-.5
   const hammer=g.actors.find(actor=>['heavy','special2','special3'].includes(actor.action))
   const weight=hammer?sin(PI*s(.026,.779,hammer.phase))*(hammer.action==='heavy'?1:.61):0
   const orbit=sin(g.time*.34)*.152-angle*.88+(superF?.id?1:-1)*swing*.345+(hammer?.id?1:-1)*weight*.135
   const hoist=b.action==='special3'&&a.held?s(.37,.491,b.phase)*(1-s(.591,.68,b.phase)):0
   const z=Math.max(16.96+lift*.51+1.9*hoist,(l+9.55)/(camera.aspect*.802))*mix(1,.925,swing)
   const d=z*(1-.041*zoom-.035*weight)
   const pan=superF?(superF.x-mid)*swing*.16:0
   let aimX=mid+pan,aimY=5.18+lift*.277+.68*hoist-.186*weight
   let eyeX=aimX+d*sin(orbit),eyeZ=midZ+d*cos(orbit),eyeY=2.327+.562*sin(g.time*.59)+Math.abs(angle)*3-.962*swing-.971*weight
   if(winner&&focus){
    const yaw=winner.id?1:-1
    const x=winner.x-yaw*.26
    eyeX=mix(eyeX,x+yaw*6.35,focus);eyeZ=mix(eyeZ,winner.z+12.12*pad(),focus)
    eyeY=mix(eyeY,2.35,focus);aimX=mix(aimX,x-3.48,focus);aimY=mix(aimY,winner.id?5.32:6.55,focus)
   }
   return [eyeX,eyeY,eyeZ,aimX,aimY,midZ,45-2*zoom]
 }
 function cameraFrame(v,dt,instant){
   const [x,y,z,tx,ty,tz,fov]=v,lerp=first||instant?1:1-Math.exp(-dt*7.92)
   view.lerp(new T.Vector3(x,y,z),lerp);target.lerp(new T.Vector3(tx,ty,tz),lerp)
   first=false
   // A second-order suspension separates the initial jolt from the slower
   // displacement of the entire camera rig. Integrate in short substeps.
   for(let left=Math.min(dt,.082);left>0;left-=1/120){
     const h=Math.min(left,1/120)
     heaveSpeed+=(-191*heave-13.4*heaveSpeed)*h
     heave+=heaveSpeed*h
     kick+=(-136*recoil-11.9*kick)*h
     recoil+=kick*h
   }
   camera.position.copy(view)
   camera.position.y+=heave
   camera.position.x+=recoil
   camera.position.z+=Math.abs(recoil)*.88
   camera.position.x+=trauma*(sin(time*134)+.4*sin(time*177))
   camera.position.y+=trauma*sin(time*93)
   camera.position.z+=trauma*.7*cos(time*125)
   camera.fov=mix(camera.fov,fov,lerp);camera.updateProjectionMatrix()
   camera.lookAt(target.x+recoil*.425,target.y+heave*.34,target.z);camera.rotateZ(trauma*.021*sin(time*62)+push*.009+recoil*.018)
 }
 function events(){
  for(const e of g.events){
   fx.fire(e,g.actors)
   const p=e.power||1,a=g.actors[e.i]
   const source=e.type==='impact'||e.type==='parry'?g.actors[e.j]||a:a
   audio.play(e.blocked?'parry':e.type,e.action==='ult'?3:p,e.i,e.action,Math.tanh((source.x-target.x)*.075)*.62)
   switch(e.type){
   case 'step':trauma=Math.max(.019*p,trauma);heaveSpeed-=1.45*p;break
   case 'land':heaveSpeed-=3.05*p;trauma=Math.max(trauma,.062*p);break
   case 'parry':trauma=.14;zoom=.66;flare=.44;panel.notify('完美格擋',.81);break
   case 'attack':
    if(e.action.startsWith('special')||e.action==='ult')panel.notify(a.kit[e.action].name,e.action==='ult'?1.24:.68)
    break
   case 'impact':
    trauma=e.blocked?.062:.068*p;push=a.id?1:-1;flare=.214*p;zoom=clamp(.44*p)
    kick+=push*(e.blocked?2.9:4.23*p);heaveSpeed-=(e.blocked?1.3:2.02*p)
    if(e.broken||e.counter)panel.notify(e.broken?'防禦崩解':'反擊',.67)
    break
   case 'end':
    panel.notify(g.clock<=0?'TIME UP':'K.O.',1.53,true);flare=.83;trauma=.25;break
   }
  }
  g.events.length=0
 }
 function render(dt){
  const state=panel.page
  if(panel.paused)return
  time+=dt
  audio.tick(state)
  const menu=state==='home'||state==='select'
  const cinematic=state==='intro'
  let v
  if(menu)v=lineup()
  else if(cinematic){
   intro+=dt;v=establish(intro,dt)
   if(camera.aspect<1.32){v[2]*=Math.max(1,1.19/camera.aspect)}
  }else{
   buffer+=dt
   while(buffer>=step){tick(g,panel.read());buffer-=step}
   v=combatCamera(dt)
  }
  for(const a of g.actors){
   const r=rigs[a.id]
   r.root.position.set(a.x,a.y,a.z)
   // Resting fighters keep their chests slightly open to the combat camera.
   const swing=a.kit[a.action]?sin(PI*a.phase):0
   const battleTurn=(a.id?.432:.743)*(1-.903*swing)
   const open=menu?0:cinematic?(a.id?-.427:.727)*s(.75,1,a.transform):-a.fx*battleTurn
   // The victor turns towards the dolly as the opponent settles.
   const stance=menu||cinematic?a.yaw+open:heading(a)
   const twist=menu||cinematic||a.action==='win'?0:open+(a.yaw-stance)
   const delta=(a.id?.28:-.57)-stance
   const turn=a.action==='win'?s(.64,2.75,g.finalTime):0
   r.root.rotation.y=stance+turn*Math.atan2(sin(delta),cos(delta))
   r.update({...a,time,dt,lineup:menu,twist,hp:a.hp/a.kit.hp,charge:a.charge/100})
   r.root.updateMatrixWorld(true)
  }
  if(!menu&&!cinematic)events()
  if(state==='battle'){
    panel.hud(g,dt)
    if(g.finalTime>=2.58)panel.finish(g)
  }
  city.update(dt,time,g.actors);fx.update(dt,time,g.actors,menu)
  cameraFrame(v,dt,cinematic||menu)
  const surge=g.actors.find(a=>a.action==='ult')
  const field=surge?(surge.id?1:-1)*sin(PI*s(.005,.77,surge.phase)):0
  lens.render(time,view.distanceTo(target),flare,menu||cinematic||g.winner!==null?.68:.13,field)
  trauma*=Math.exp(-dt*8);zoom*=Math.exp(-dt*4.4);flare*=Math.exp(-dt*11);push*=Math.exp(-dt*5)
  if(cinematic&&intro>=18.86)panel.go('skip')
 }
 let previous=0
 function frame(ms){
  if(!live)return
  const dt=Math.min(.075,(ms-previous)/1000||.016);previous=ms
  panel.poll();render(dt);requestAnimationFrame(frame)
 }
 addEventListener('resize',()=>{resize();first=true})
 reset();panel.scene('home')
 if(__QA__){
   window.qa={get g(){return g},panel,config,rigs,lens,city,audio,fx,advance(dt){render(dt)},pause(){live=false},resume(){if(!live){live=true;previous=performance.now();requestAnimationFrame(frame)}},get time(){return time},get intro(){return intro},get stats(){return renderer.info}}
 }
 render(1/60);requestAnimationFrame(frame)
}
function fail(e){
 console.error(e)
 document.body.dataset.page='loading'
 document.querySelector('#loading span').textContent='無法啟動 3D 場景。請開啟硬體加速並使用支援 WebGL 2 的瀏覽器。'
}
requestAnimationFrame(async()=>{try{await stock(plate,arm,normal);boot()}catch(e){fail(e)}})
