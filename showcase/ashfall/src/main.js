import {objectives,DEFENSE} from './mission.js'
import {paintMenu, sparks} from './menu.js'
import {Soundscape} from './sound.js'

const $=id=>document.getElementById(id)
const audio=new Soundscape()
const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0 && !matchMedia('(hover:hover)').matches
document.body.classList.toggle('touch',touch)
paintMenu()
sparks()
const settings={quality:'normal',sensitivity:50,volumeLevel:72,shake:true,difficulty:'regular',muted:false}
try{Object.assign(settings,JSON.parse(localStorage.getItem('ashfall.options')))}catch{}
let game, state='menu', panel='',locked=false, busy=false, lastFrame=0
const keys=touch?[['移動／衝刺','左側搖桿／推到底'],['轉動視角','滑動右側'],['射擊','按住大準星'],['瞄準','點小準星'],['換彈／蹲下','點相應按鈕'],['暫停／地圖','右上角 Ⅱ']]:[['移動','W A S D'],['轉動視角','滑鼠'],['射擊／瞄準','滑鼠左鍵　／　右鍵'],['換彈','R'],['衝刺／蹲下','Shift　／　C'],['暫停／地圖','Esc　／　M']]
$('bindings').innerHTML=keys.map(([n,k])=>'<div>'+n+'<span>'+k.split(' ').map(s=>'<kbd>'+s+'</kbd>').join(' ')+'</span></div>').join('')
function icon(id,name,title){
  $(id).querySelector('use').setAttribute('href','#'+name)
  $(id).setAttribute('aria-label',title);$(id).title=title
}
function options(){
  const muted=settings.muted || !settings.volumeLevel
  icon('audio',muted?'mute':'volume',muted?'開啟音效':'靜音')
  audio.setVolume(muted?0:settings.volumeLevel*.01)
  try{localStorage.setItem('ashfall.options',JSON.stringify(settings))}catch{}
}
for(const el of $('settings').querySelectorAll('select,input')){
  const key=el.id
  if(el.type==='checkbox')el.checked=settings[key]
  else el.value=settings[key]
  if(el.type==='range')el.nextElementSibling.value=el.value
  el.oninput=()=>{
    settings[key]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value
    if(el.type==='range')el.nextElementSibling.value=el.value
    if(key==='volumeLevel')settings.muted=false
    if(key==='quality') game?.resize()
    options()
  }
}
options()
$('audio').onclick=()=>{
  if(!settings.volumeLevel){settings.volumeLevel=65;$('volumeLevel').value=65;$('volumeLevel').oninput()}
  else settings.muted=!settings.muted
  options()
  audio.fx('click')
}
if(!document.fullscreenEnabled)$('fullscreen').hidden=true
$('fullscreen').onclick=async()=>{
  try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{}
}
document.addEventListener('fullscreenchange',()=>icon('fullscreen',document.fullscreenElement?'collapse':'expand',document.fullscreenElement?'離開全螢幕':'全螢幕'))
function show(id=''){
  panel=id
  $('panels').hidden=!id
  for(const el of $('panels').children)el.hidden=el.id!==id
  $('home').inert=!!id
  if(id)$(id).scrollTop=0
  document.activeElement?.blur()
}
function screen(next){
  state=next
  document.body.dataset.state=state
  $('hud').hidden=state!=='play'
  audio.mode(state)
  if(state!=='play'){
    locked=false
    if(document.pointerLockElement)document.exitPointerLock()
    game?.clearInput()
  }
}
function finish(won,{kills,time,shots,hits},checkpoint){
  $('checkpoint').hidden=won||!checkpoint
  screen(won?'won':'lost')
  audio.fx(won?'win':'lose')
  $('outcome').textContent=won?'任務完成':'任務失敗'
  $('summary').textContent=won?'你守住了聖莫爾教堂，已與小隊一同撤離。':checkpoint===DEFENSE?'撤離中斷。從教堂檢查點繼續，守住廣場前的撤離區。':checkpoint?'已保留進度。從檢查點繼續，下一個目標為「'+objectives[checkpoint].objective+'」。':'小隊失去聯繫。利用斷牆和車骸掩護，等待生命值恢復。'
  const pad=v=>String(Math.floor(v)).padStart(2,'0')
  $('stats').innerHTML=[['擊倒',kills],['命中率',Math.round(100*hits/Math.max(1,shots))+'%'],['任務時間',pad(time/60)+':'+pad(time%60)]].map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')
  show('result')
}
function pause(){
  if(state!=='play')return
  screen('pause')
  show('paused')
  game.chart()
}
function capture(){
  if(!touch&&!document.pointerLockElement){
    try{$('world').requestPointerLock()?.catch(()=>{})}catch{}
  }
}
function play(){
  show()
  screen('play')
  lastFrame=performance.now()
  capture()
}
async function start(event){
  if(busy)return
  busy=true
  show('loading')
  audio.fx('start')
  capture()
  try{
    if(!game){
      const {createGame}=await import('./game.js')
      game=await createGame($('world'),audio,settings,touch,finish,()=>state==='play',pause)
    }
    game.reset(event?.currentTarget===$('checkpoint')||event===true)
    game.resize()
    play()
  }catch(err){
    console.error(err)
    if(document.pointerLockElement)document.exitPointerLock()
    $('progress').textContent='無法載入戰區，請確認瀏覽器已開啟 WebGL 2 與硬體加速。'
    $('retry').hidden=false
    $('loading').querySelector('.loadline').hidden=true
  }finally{busy=false}
}
$('retry').onclick=()=>location.reload()
$('checkpoint').onclick=$('begin').onclick=$('again').onclick=start
$('resume').onclick=play
$('hold').onclick=pause
const back=()=>show(state==='pause'?'paused':'')
for(const b of document.querySelectorAll('button')){
  b.onpointerenter=()=>{if(!touch&&state!=='play')audio.fx('hover',0,.52)}
  if(b.dataset.show)b.onclick=()=>show(b.dataset.show)
  if(b.hasAttribute('data-back'))b.onclick=back
  if(b.hasAttribute('data-menu'))b.onclick=()=>{screen('menu');show()}
}
function gesture(){audio.unlock();if(state!=='play')audio.fx('click',0,.56)}
addEventListener('pointerdown',gesture,{capture:true})
addEventListener('keydown',e=>{
  if(busy||e.repeat)return
  if(e.code==='Escape'||e.code==='KeyP'||e.code==='KeyM'){
    if(state==='play')pause()
    else if(panel==='paused') play()
    else if(panel==='settings'||panel==='controls')back()
  }
  if(e.code==='Enter'&&!e.target.closest('button,input,select')){
    gesture()
    if(!panel&&state==='menu'||panel==='result')start(panel==='result'&&!$('checkpoint').hidden)
    else if(panel==='paused')play()
  }
})
document.addEventListener('pointerlockchange',()=>{
  const had=locked;locked=!!document.pointerLockElement
  if(had&&!locked&&state==='play')pause()
})
$('world').addEventListener('pointerdown',capture)
addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('resize',()=>game?.resize())
function frame(t){
  requestAnimationFrame(frame)
  if(state==='play')game.tick(Math.min(.083,Math.max(.001,(t-lastFrame)*.001)),locked)
  lastFrame=t
}
requestAnimationFrame(frame)
