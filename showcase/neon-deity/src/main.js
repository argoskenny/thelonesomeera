import * as T from 'three'
import {createPath,shoot} from './path.js'
import shinkyo from '../art/shinkyo.png'
import nexus from '../art/nexus.png'
import {createCity} from './city.js'
import {createSeal} from './seal.js'
import {createMonad} from './monad.js'
import {createHorizon} from './horizon.js'
import {createArmature} from './armature.js'
import {atmosphere} from './atmosphere.js'
import {createAscension} from './ascension.js'
import {grading} from './grade.js'
import {createAudio} from './audio.js'

const $=selector=>document.querySelector(selector)
const canvas=$('#stage'),nav=$('nav'),cursor=$('#cursor'),sound=$('#sound')
const names=['MONAD','RESONANCE','SCHISM','RUPTURE','HORIZON','CHORUS','APOTHEOSIS']
const ideograms=['原 初','共 鳴','分 裂','崩 解','視 界','萬 象','降 神']
const lastAct=names.length-1
const palette=['#8cfcff','#62ffea','#ff8bda','#ff646a','#ffc482','#a3abff','#ffdb91'].map(v=>new T.Color(v))
let accent=''
const audio=createAudio(),{smoothstep,damp,clamp}=T.MathUtils
const s={t:0,dt:0,progress:0,awake:0,overload:0,transcend:0,mx:0,my:0,hx:0,hy:0,active:false,hit:0,hitAge:10,jolt:0,charge:0,blast:0,elapsed:10,pulse:0,fade:0,quality:1,height:0,width:0}
const query=new URLSearchParams(location.search),print=query.has('print')
let target=/^[1-7]$/.test(query.get('from'))?Number(query.get('from'))-1:0
const path=createPath(target)
let phase=-1,finale=0,returning=false,lastMotion=-10
let userAudio=false,muted=false,holding=false,downY=0,downTime=0,power=0,jolt=0,touch=false
function enable(value){
 userAudio=value
 sound.setAttribute('aria-pressed',value)
 $('#sound em').textContent=value?'ON':'OFF'
 audio.setEnabled(value)
}
function immerse(){if(!muted&&!userAudio)enable(true)}
for(let i=0;i<9;i++){
 const bar=document.createElement('i')
 bar.style.cssText='height:'+ [3,7,11,6,17,10,5,9,4][i]+'px;animation-delay:-'+i*.17+'s'
 $('#wave').append(bar)
}
sound.onclick=()=>{muted=userAudio;enable(!userAudio)}
$('#fullscreen').onclick=async()=>{
 try {
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
  else document.documentElement.webkitRequestFullscreen?.()
 } catch(e){console.info(e.message)}
}
document.addEventListener('fullscreenchange',()=>{
 $('#fullscreen path').setAttribute('d',document.fullscreenElement?'M2 9H9V2 M15 2V9H22 M22 15H15V22 M9 22V15H2':'M2 9V2H9 M15 2H22V9 M22 15V22H15 M9 22H2V15')
})
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled){$('#fullscreen').hidden=true;$('#fullscreen').style.display=$('.divider').style.display='none'}
function go(i){
 if(returning||s.fade>.82)return
 i=clamp(i,0,lastAct)
 if(i===target)return
 target=i
 finale=0
}
function next(){if(target===lastAct){if(s.progress>5.95)finale=Math.max(finale,14)}else go(target+1)}
function announce(i){
 phase=i
 nav.querySelectorAll('button').forEach((button,j)=>button.setAttribute('aria-current',i===j))
 $('#counter').textContent='0'+(i+1)
 $('#caption strong').textContent=names[i]
 $('#caption span').textContent=ideograms[i]
 $('#next span').textContent=i===lastAct?'RETURN TO ORIGIN':matchMedia('(pointer:coarse)').matches?'SWIPE TO EXPLORE':'SCROLL TO EXPLORE'
 $('#chapter').classList.remove('swap')
 void $('#chapter').offsetWidth
 $('#chapter').classList.add('swap')
}
names.forEach((name,i)=>{
 const b=document.createElement('button')
 b.setAttribute('aria-label',name);b.textContent='0'+(i+1)
 b.onclick=()=>{immerse();go(i)}
 nav.append(b)
})
announce(target)
$('#next').onclick=()=>{immerse();next()}
let prevWheel=-1e5,sum=0,switched=-1e5
window.addEventListener('wheel',e=>{
 e.preventDefault()
 let now=performance.now()
 if(now-prevWheel>185)sum=0
 if(now-switched>850&&(now-prevWheel>95||sum!==0||Math.abs(e.deltaY)>60)){
  sum+=e.deltaY*(e.deltaMode?30:1)
  if(Math.abs(sum)>=32){
   if(sum>0)next();else go(target-1)
   sum=0;switched=now
  }
 }
 prevWheel=now
},{passive:false})
window.addEventListener('keydown',e=>{
 if(e.repeat||(e.target.tagName==='BUTTON'&&e.key===' '))return
 if(['ArrowDown','ArrowRight',' '].includes(e.key)){immerse();next()}
 if(['ArrowUp','ArrowLeft'].includes(e.key))go(target-1)
 if(/^[1-7]$/.test(e.key))go(+e.key-1)
 if(e.key==='m')sound.click()
})
function move(e){
 if(!e.isPrimary)return
 lastMotion=s.t;s.active=true;s.mx=e.clientX/innerWidth*2-1;s.my=1-e.clientY/innerHeight*2
 cursor.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)'
 cursor.classList.toggle('active',e.pointerType==='mouse')
}
function idle(){cursor.classList.remove('active');s.active=false}
canvas.onpointermove=move;canvas.onpointerleave=idle;canvas.onpointerenter=e=>{if(e.movementX||e.movementY)move(e)}
canvas.oncontextmenu=e=>e.preventDefault()
function press(e){
 if(e.button!==0||!e.isPrimary)return
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
 touch=e.pointerType!=='mouse'
 if(e.currentTarget===canvas)move(e)
 immerse();holding=true;downY=e.clientY;downTime=s.t
 s.hx=s.mx;s.hy=s.my
}
function release(e){
 if(!holding||!e.isPrimary)return
 holding=false
 if(touch)idle()
 if(touch&&Math.abs(e.clientY-downY)>40&&s.t-downTime<.95){
  if(e.clientY>downY)go(target-1);else next()
 }else if(s.t-downTime>.235){
  power=.26+.74*s.charge;s.elapsed=0;audio.release(power)
  jolt+=.94*power
 }else{
  s.hitAge=0;jolt+=s.core ? .32 : Math.sign(s.hx||1)*(.52+.6*Math.abs(s.hy))
  audio.hit(s.mx,s.core ? .8 : 1.)
 }
}
for(const element of [canvas,$('#hold')]){
 element.onpointerdown=press;element.onpointerup=release
 element.onpointercancel=()=>{holding=false;idle()}
}
window.addEventListener('blur',()=>{holding=false;idle()})
function advance(dt){
 s.t+=dt;s.dt=dt;s.elapsed+=dt;s.hitAge+=dt
 s.progress=path.advance(target,dt)
 if(s.progress===lastAct&&target===lastAct){
  finale+=dt
  s.fade=smoothstep(finale,14,17.4)
  if(finale>17.86){
    path.reset();target=s.progress=0;returning=true
    finale=0
  }
 }else if(returning){
  finale+=dt
  s.fade=1-smoothstep(finale,.22,2.9)
  if(!s.fade)returning=false
 }else s.fade=damp(s.fade,0,4,dt)
 $('#frame').style.opacity=cursor.style.opacity=1-s.fade
 s.explore=s.active?1.-smoothstep(s.t-lastMotion,2.75,4.2):0.
 if(userAudio)$('#wave').style.transform='scaleY('+Math.min(1.3,.45+audio.getLevel()*3.12)+')'
 else $('#wave').style.transform=''
 const section=Math.round(s.progress)
 const label=Math.abs(s.progress-section)
 $('#chapter').style.opacity=1.-.91*smoothstep(label,.34,.5)
 const color=palette[Math.min(lastAct,Math.floor(s.progress))].clone()
 color.lerp(palette[Math.min(lastAct,Math.ceil(s.progress))],s.progress%1)
 const hex=color.getHexString()
 if(hex!==accent){document.documentElement.style.setProperty('--a','#'+hex);accent=hex}
 if(phase!==section)announce(section)
 s.awake=smoothstep(s.progress,0,1)
 s.binary=smoothstep(s.progress,.96,2)*(1.-smoothstep(s.progress,2.,2.84))
 s.overload=smoothstep(s.progress,2.1,3.05)
 s.transcend=smoothstep(s.progress,3.,4.)
 s.pulse=Math.exp(-6*((s.t*1.8)%1))
 s.charge=damp(s.charge,holding?smoothstep(s.t-downTime,.09,1.65):0,holding?8:13,dt)
 s.blast=power*Math.exp(-2.9*s.elapsed)
 s.hit=Math.exp(-3.5*s.hitAge)
 s.jolt=damp(s.jolt,jolt,3.78,dt)
 $('.meter').style.strokeDasharray=(s.charge*100)+' 100'
 if(!s.active){s.mx=damp(s.mx,0,3,dt);s.my=damp(s.my,0,3,dt)}
 audio.update(s)
}
async function init(){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,100),scene=new T.Scene()
 const loader=new T.TextureLoader()
 const art={nexus,shinkyo}
 await Promise.all(Object.keys(art).map(async k=>{
  const tex=await loader.loadAsync(art[k])
  tex.colorSpace=T.SRGBColorSpace
  if(k==='nexus')tex.wrapS=tex.wrapT=T.RepeatWrapping
  art[k]=tex
 }))
 const monad=createMonad(scene,art)
 const horizon=createHorizon(scene)
 const steps=[createSeal(scene),monad,horizon,createCity(scene),createArmature(scene,art),atmosphere(scene,art),createAscension(scene)]
 camera.layers.enable(1)
 const paint=grading(renderer,horizon)
 function resize(){
  const dpr=print?devicePixelRatio:Math.min(devicePixelRatio,Math.sqrt(3240000/(innerWidth*innerHeight)))*s.quality
  s.width=Math.round(innerWidth*dpr);s.height=Math.round(innerHeight*dpr)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(s.width,s.height,false)
 }
 // Warm the late shaders and GPU buffers once under the loading veil.
 // Frames never reach the screen and the live timeline remains at zero.
 const warm=new T.WebGLRenderTarget(192,128,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 renderer.setRenderTarget(warm)
 camera.position.z=12.5
 camera.updateMatrixWorld()
 for(const progress of [3.5,4.5]){
  const preview={...s,t:.1,dt:.01,binary:0,awake:1,overload:1,transcend:progress>4?1:.5,progress,width:192,height:128,explore:0}
  for(const fn of steps)fn(preview,camera)
  renderer.render(scene,camera)
 }
 renderer.setRenderTarget(null)
 warm.dispose()
 resize();addEventListener('resize',resize)
 let last=performance.now(),cx=0,cy=0,windowTime=0,count=0,fps=0,cooldown=2
 function draw(now){
  const delta=(now-last)*.001;last=now
  if(document.hidden)return
  if(delta>0&&delta<.24){windowTime+=delta;count++}
  if(windowTime>1.4){
    fps=count/windowTime;windowTime=count=0
    if(!print&&s.t>cooldown){
     const desired=clamp(s.quality+(fps<52?-.095:fps>57?.047:0),.53,1)
     if(desired!==s.quality){s.quality=desired;resize();cooldown=s.t+2.9}
    }
  }
  const dt=clamp(delta,.001,.09)
  advance(dt)
  cx=damp(cx,s.mx,2.26,dt);cy=damp(cy,s.my,2.26,dt)
  shoot(camera,s,cx,cy)
  for(const fn of steps)fn(s,camera)
  paint(scene,camera,s)
 }
 if(query.has('qa'))window.vitals=()=>({...s,phase,fps,rms:audio.getLevel(),gl:renderer.getContext().getError()})
 draw(last)
 $('#loader').style.opacity=0
 setTimeout(()=>$('#loader').remove(),1400)
 renderer.setAnimationLoop(draw)
}
init().catch(error=>{console.error(error);$('#loader').textContent='WebGL 2 · 請開啟瀏覽器硬體加速後重新載入'})
