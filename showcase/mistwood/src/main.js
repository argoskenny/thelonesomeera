import { useSharedMaterials } from '../../_shared/materials.mjs'
import { loadHDR } from '../../_shared/hdr.mjs'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { terrain } from './terrain.js'
import { plantMaterials } from './botany.js'
import { forest } from './forest.js'
import { life } from './life.js'
import { walker,views } from './walker.js'
import { transport } from './probes.js'
import { atmosphere } from './sky.js'
import { mirror,optics } from './optics.js'
import { height } from './world.js'

const $=id=>document.getElementById(id), body=document.body
const tick=()=>new Promise(done=>requestAnimationFrame(done))
async function progress(value,text){
  document.querySelector('progress').value=value
  $('status').textContent=text
  await tick()
}
async function run(){
  useSharedMaterials(T.DefaultLoadingManager)
  if(globalThis.mistwoodAsset)T.DefaultLoadingManager.setURLModifier(globalThis.mistwoodAsset)
  const params=new URLSearchParams(location.search)
  const param=(name,fallback)=>params.has(name)&&Number.isFinite(+params.get(name))?+params.get(name):fallback
  const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:false,antialias:false,powerPreference:'high-performance'})
  renderer.info.autoReset=false
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('此裝置不支援 WebGL 2 浮點渲染')
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,innerWidth/innerHeight,.045,174)
  const coarse=matchMedia('(pointer:coarse)').matches
  const quality=T.MathUtils.clamp(param('q',coarse?1:2)|0,0,4)
  const ctx={renderer,scene,camera,colliders:[],quality,crowns:[],dew:[],
    time:{value:0},dusk:{value:0},sun:{value:new T.Vector3()},sunColor:{value:new T.Color()},
    waters:new T.Group(),ripples:{value:Array.from({length:12},()=>new T.Vector4(0,0,-999,0))}}
  scene.add(ctx.waters)
  const lighting=atmosphere(ctx),reflection=mirror(ctx)
  const cloudPromise=loadHDR(new HDRLoader(), "./assets/clouds.hdr")
  const hdrPromise=loadHDR(new HDRLoader(), './assets/sunset_forest_2k.hdr')
  await progress(13,'塑造溪谷')
  const [valley,materials]=await Promise.all([terrain(ctx),plantMaterials(ctx)])
  await progress(32,'展開林冠')
  const woods=forest(ctx,materials)
  valley.bake?.()
  ctx.life=await life(ctx)
  await progress(56,'計算林間光照')
  const hdr=await hdrPromise
  const cloudMap=await cloudPromise;cloudMap.wrapS=T.RepeatWrapping;lighting.clouds.value=cloudMap
  hdr.mapping=T.EquirectangularReflectionMapping
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromEquirectangular(hdr).texture
  scene.environmentIntensity=.48
  pmrem.dispose()
  const gi=transport(ctx,hdr)
  hdr.dispose()
  const post=optics(ctx,lighting)
  let needsReset=true,steps=0,last=0,scale=1,rolling=0,monitor=0,frames=0,ms=0,t=0
  let timer,sound=false,manual=false
  const menu=$('menu'),panel=$('settings'),cycle=$('cycle')
  document.addEventListener('visibilitychange',()=>{
    if(sound)ctx.life.setAudio(!document.hidden)
  })
  const audio=on=>{
    manual=true;sound=on
    ctx.life.setAudio(sound)
    $('audio').setAttribute('aria-pressed',String(sound))
    $('audio').querySelector('use').setAttribute('href',sound?'#speaker':'#mute')
  }
  const close=()=>{
    const visible=!menu.hidden||!panel.hidden
    menu.hidden=panel.hidden=true
    return visible
  }
  const settings=()=>{
    const show=panel.hidden;close();panel.hidden=!show
    if(show){
      body.classList.remove('hidden')
      if(document.pointerLockElement)document.exitPointerLock()
      player.stop()
    }
  }
  function hide(){close();body.classList.toggle('hidden')}
  $('clean').onclick=hide
  let tap=0
  $('world').addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch'||!body.classList.contains('hidden'))return
    if(e.timeStamp-tap<350)hide()
    tap=e.timeStamp
  })
  const screen=async()=>{
    try{if(!document.fullscreenElement)await body.requestFullscreen();else await document.exitFullscreen()}catch{}
  }
  function toast(text){
    clearTimeout(timer);$('message').textContent=text;$('message').style.opacity='1'
    timer=setTimeout(()=>$('message').style.opacity='0',1750)
  }
  const player=walker(ctx,{
    begin:()=>{if(!manual)audio(true)},
    idle:()=>body.classList.add('idle'),
    reset:i=>{needsReset=true;close();if(steps>0)toast(views[i][0])},
    settings,close,hide,screen,audio:()=>audio(!sound)
  })
  $('screen').onclick=screen;$('audio').onclick=()=>audio(!sound)
  if(!document.fullscreenEnabled)$('screen').hidden=true
  document.addEventListener('fullscreenchange',()=>$('screen').querySelector('use').setAttribute('href',document.fullscreenElement?'#compress':'#expand'))
  $('tuneBtn').onclick=settings;$('close').onclick=close
  $('places').onclick=()=>{const b=menu.hidden;close();menu.hidden=!b;player.stop()}
  views.forEach(([name],i)=>{
    const btn=document.createElement('button');btn.innerHTML='<kbd>'+(i+1)+'</kbd>'+name;btn.onclick=()=>player.jump(i)
    menu.append(btn)
  })
  const qualityButtons=[...$('quality').children]
  function maxScale(){
    const q=ctx.quality
    return Math.min((coarse?[.88,1.16,1.46,1.7,2.0]:[.66,.82,1,1.26,1.55])[q],Math.sqrt([.88,1.48,2.24,3.4,5.25][q]*1e6/(innerWidth*innerHeight)))
  }
  function resize(v=maxScale()){
    scale=v;post.resize(v);needsReset=true;rolling=frames=0
  }
  function setQuality(q){
    ctx.quality=q;lighting.quality()
    qualityButtons.forEach((el,i)=>el.classList.toggle('active',i===q))
    resize()
  }
  qualityButtons.forEach((btn,i)=>btn.onclick=()=>setQuality(i))
  $('dynamic').onchange=()=>resize()
  $('meter').onchange=()=>$('fps').hidden=!$('meter').checked
  $('bob').onchange=()=>player.state.bob=+$('bob').checked
  $('film').onchange=()=>post.u.film.value=+$('film').checked
  $('exposure').oninput=()=>{
    post.u.ev.value=Number($('exposure').value);$('ev').value=$('exposure').value+' EV'
  }
  function setTime(n,auto=false){
    ctx.dusk.value=T.MathUtils.clamp(n,0,1)
    cycle.checked=auto
    const minutes=Math.round(17*60+8+ctx.dusk.value*54)
    $('hour').value=Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')
    $('dusk').value=Math.round(ctx.dusk.value*1000)
  }
  $('dusk').oninput=()=>{setTime(+$('dusk').value/1000);needsReset=true}
  setTime(param('dusk',0),!params.has('dusk'))
  cycle.onchange=()=>{if(cycle.checked&&ctx.dusk.value>=1)setTime(0,true)}
  if(params.has('fixed'))$('dynamic').checked=false
  addEventListener('resize',()=>resize())
  setQuality(quality);player.jump(T.MathUtils.clamp(Math.floor(param('view',1))-1,0,views.length-1))
  if(params.has('clean'))hide()
  if(location.hash==='#walk')player.state.cruise=true
  const stats={gi,trees:woods.count,obstacles:ctx.colliders.length,framerate:0}
  // Optional local measurement interface. User-facing input always goes through the walker.
  if(params.has('inspect'))window.mist={ctx,player,stats,setQuality,setTime,resize,post,lighting,views,height}
  await progress(78,'啟動光影與水面')
  function frame(ts){
    const interval=last?(ts-last)*.001:1/60
    last=ts
    const dt=Math.min(.08,interval)
    if(document.hidden){requestAnimationFrame(frame);return}
    t+=dt;ctx.time.value=t
    if(cycle.checked)setTime(ctx.dusk.value+dt/780,ctx.dusk.value<1)
    player.update(dt,t)
    valley.update?.(dt,t);woods.update?.(dt,t);ctx.life.update(dt,t)
    lighting.update(dt,t,needsReset)
    renderer.info.reset()
    reflection.update(t,needsReset)
    post.render(dt,needsReset)
    needsReset=false;steps++
    if(steps===1){
      $('status').textContent='靜候光線';document.querySelector('progress').value=98
    }
    if(steps===4){body.classList.add('ready');setTimeout(()=>$('loader').hidden=true,850)}
    if(steps>12&&interval<.5){
      monitor+=interval
      ms++;rolling+=interval;frames++
      if(monitor>.7){
        const fps=ms/monitor
        Object.assign(stats,{framerate:+fps.toFixed(1),resolution:[renderer.domElement.width,renderer.domElement.height],
          calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,steps})
        $('fps').value=stats.framerate+' fps  ·  '+stats.resolution.join(' × ')
        monitor=ms=0
      }
      if(rolling>=2.6){
        const fps=frames/rolling
        rolling=frames=0
        if($('dynamic').checked&&fps<34&&scale>maxScale()*.67) resize(Math.max(maxScale()*.67,scale*.86))
        else if($('dynamic').checked&&fps>54&&scale<maxScale())resize(Math.min(maxScale(),scale*1.08))
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
function fail(e){
  $('status').textContent=e.message||'無法載入，請使用支援 WebGL 2 的瀏覽器'
  console.error(e)
}
addEventListener('error',e=>{if(!body.classList.contains('ready'))$('status').textContent=e.message})
run().catch(fail)
