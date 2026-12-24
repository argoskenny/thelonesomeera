import { newGame, act, tick, aimLimit, tolerance, STOPS, LIMIT, LAST_NIGHT, approach, clamp } from './chase.js'
import { assets, point } from './kit.js'
import { film } from './film.js'
import { city } from './city.js'
import { truck } from './truck.js'
import { traffic } from './traffic.js'
import { runner } from './runner.js'
import { audioBus } from './audio.js'

const $=id=>document.getElementById(id)
const audio=audioBus()
const touch=matchMedia('(pointer:coarse)').matches || innerWidth<=720
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let en=window.tleLanguage?.current==='en'
let game=newGame(), stage='title', loading=false, muted=false, sprint=false
let camera, render, last=0, left=0, message='', expires=0, ready=false
const copy={
  location:['台北市','TAIPEI, TAIWAN'], start:['開始追車','Start run'], guide:['玩法說明','How to play'],
  hook:['澡才剛洗好，怎麼就聽到這首歌！','Fresh out of the shower. Is that Für Elise?'],
  subtitle:['雨後的台北・限時收運','TAIPEI  /  EVENING COLLECTION'],credits:['製作名單','Credits'],
  loading:['清潔隊出發中…','Getting the truck ready…'], menu:['回主畫面','Main menu'],
  resume:['繼續追','Resume'], again:['再追一次','Try again'], next:['挑戰下一晚','Next night'],
  complete:['三晚全破！','All three nights cleared!'],replay:['從第一晚再玩','Replay from night 1'],
  won:['兩袋都進了！','Both bags in!'],lost:['車尾燈都沒了！','There goes the truck!'],
  paused:['先喘口氣','Catch your breath'], sound:['關閉音效','Mute'],unmute:['開啟音效','Unmute'],
  title:['垃圾車！等我一下！','Trash Truck! Wait for Me!'],left:['向左','Left'],right:['向右','Right'],
  jump:['跳躍','Jump'],slide:['滑行','Slide'],sprint:['衝刺','Sprint'],freeze:['暫停','Pause'],
  dodge:['左右換道','Change lanes'],throw:['投袋','Throw'],ready:['追上黃色垃圾車！','Catch the yellow truck!'],
  stumble:['哎唷，拖鞋咧？','Hey! My flip-flop!'],split:['袋子破了！還好有套兩層。','It split! Good thing you double-bagged.'],
  basket:['水啦！還有一袋！','Nice one! One bag left!'],miss:['歪了！再丟一次！','Wide! Throw again!'],
  park:['停車了！趕快追上！','It stopped! Close the gap!'],missedStop:['跑去下一站！','Catch the next stop!'],
  recover:['放開衝刺，回體力比較快','Release sprint to recover faster'],
  behind:['快跟丟了！按住 Shift 衝刺','Falling behind! Hold Shift!'],rush:['快跟丟了！按住閃電衝刺','Hold the bolt to sprint!'],
  align:['等白點進綠區','Wait for green'],now:['就是現在！','Throw now!'],
  mouse:['空白鍵或點擊投袋','Space or click to throw'],tap:['輕點畫面投袋','Tap to throw'],
  time:['追車時間','Time'],distance:['跑了多遠','Distance'],hits:['踉蹌次數','Stumbles'],bags:['成功投袋','Bags in'],
  door:['小心開車門','Car door'],scooter:['巷口有車','Crossing scooter'],cat:['貓咪過街','Cat crossing'],
  crates:['當心果籃','Fruit crates'],dog:['狗狗過街','Dog crossing'],runner:['鄰居也在追','Another runner'],uncle:['逆向阿伯','Oncoming scooter'],
  cart:['攤車來了','Food cart'],stall:['路邊攤','Food stall'],aunt:['阿姨遛狗','Dog walker'],
  duck:['滑過招牌','Slide under'],works:['跳過路障','Jump the barrier'],cycle:['小朋友騎單車','Kid on a bike'],
  error:['無法啟動街景','Could not load the street'],reload:['重新載入','Reload']
}
const t=k=>copy[k]?.[+en]??k
const district=()=>[['民生路','夜市口','青雲巷','商店街','福安宮'],['Minsheng Rd','Night market','Qingyun Ln','Shop row','Fuan Temple']][+en][game.area]
const night=()=>en?'NIGHT '+game.night:'第 '+game.night+' 晚'
function translate(){
  document.documentElement.lang=en?'en':'zh-Hant'
  document.title=t('title')+' | The Lonesome Era'
  for(const el of document.querySelectorAll('[data-i]'))el.textContent=t(el.dataset.i)
  for(const el of document.querySelectorAll('[data-do]'))el.setAttribute('aria-label',t(el.dataset.do))
  $('game').setAttribute('aria-label',t('title'))
  $('volume').setAttribute('aria-label',t(muted?'unmute':'sound'))
  $('freeze').setAttribute('aria-label',t('freeze'))
  $('language').textContent=en?'繁中':'EN'
  $('language').lang=en?'zh-Hant':'en'
  $('language').setAttribute('aria-label',en?'切換至繁體中文':'Switch to English')
  $('tips').innerHTML=controls().slice(0,4).map(([action,key])=>'<span><kbd>'+key+'</kbd>  '+action+'</span>').join('')
  if($('modal').open)dialog(stage)
}
function controls() {
  return [
    [t('dodge'),touch?(en?'Swipe or tap ‹ ›':'左右滑或點方向鍵'):'A / D   ·   ← / →'],
    [t('jump'),touch?(en?'Swipe up':'向上滑'):'Space'],
    [t('slide'),touch?(en?'Swipe down':'向下滑'):'S   ·   ↓'],
    [t('sprint'),touch?(en?'Hold ⚡':'按住閃電'):(en?'Hold Shift':'按住 Shift')],
    [t('throw'),touch?t('tap'):(en?'Space / click':'空白鍵或點擊')]
  ]
}
function announce(key,seconds=1.55) {
  message=key
  expires=game.time+seconds
}
function screen(next) {
  stage=next
  document.body.dataset.screen=stage
  $('title').hidden=!['title','guide','error'].includes(stage)
  $('hud').hidden=stage!=='run'
  $('freeze').hidden=stage!=='run'
  if($('modal').open)$('modal').close()
  if(stage!=='run') {
    audio.suspend()
    sprint=false
  } else {
    audio.start()
    last=performance.now()
  }
}
function dialog(kind) {
  screen(kind)
  const isHelp=kind==='guide'||kind==='paused'
  const won=kind==='won',lost=kind==='lost'
  const complete=won&&game.night===LAST_NIGHT
  $('heading').textContent=t(complete?'complete':kind)
  $('kicker').textContent=(isHelp&&kind==='guide'?'19:00':night())+'   /   '+district()
  let desc= en ?
    'Catch the truck three nights in a row. Sprint in bursts and release to recover. Stay within 45 m. At each stop, toss a bag when the dot enters the green zone.' :
    '連追三晚，每晚丟進兩袋垃圾。記得分段衝刺，放開讓體力回復。落後超過 45 公尺就追丟了。每次停靠等白點進入綠區再投袋。'
  if(complete)desc=en?'Six bags in three nights. Time for another shower!':'三晚六袋，全部命中！清潔隊大哥說：「可以回家再洗一次澡了！」'
  else if(won)desc=en?'The crew gives you a wave. Tomorrow the traffic gets worse and the stops get shorter.':'清潔隊大哥揮了揮手。明晚車更快，停得更短，你的藍白拖還撐得住嗎？'
  if(lost)desc=game.truck-game.s>LIMIT?(en?'More than 45 metres behind. Sprint between hazards to close the gap.':'落後超過 45 公尺。下次趁路直、人少時衝刺，別讓大哥跑遠了！'):
    (en?'Last stop missed. Keep the bags off the balcony until tomorrow.':'最後一站也沒丟完。今晚只好跟垃圾一起吹冷氣了。')
  if(kind==='error')desc=en?'Use a WebGL 2 browser with hardware acceleration and reload.':'請確認網路連線、瀏覽器支援 WebGL 2 並開啟硬體加速後重試。'
  $('message').textContent=desc
  const stats=[[t('time'),game.finishTime.toFixed(1)+' s'],[t('distance'),Math.floor(game.s)+' m'],[t('hits'),game.hits],[t('bags'),(2-game.bags)+' / 2']]
  $('details').innerHTML=(isHelp?controls():kind==='error'?[]:stats).map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')
  $('confirm').textContent=t(complete?'replay':won?'next':lost?'again':kind==='paused'?'resume':kind==='error'?'reload':'start')
  $('modal').showModal()
}
function pause(){
  if(stage==='run'&&game.mode==='run')dialog('paused')
  else if(stage==='paused')screen('run')
}
function showAim() {
  const aiming=game.aiming
  $('aim').hidden=!aiming
  if(!aiming)return
  const threshold=tolerance(game)
  const ok=Math.abs(game.aim)<=threshold
  const center=point(game.truck-.24,0,1.47).project(camera)
  const edge=point(game.truck-.24,threshold,1.47).project(camera)
  const dot=point(game.truck-.24,game.aim,1.47).project(camera)
  const dim=Math.max(27,Math.abs(center.x-edge.x)*innerWidth)
  Object.assign($('crosshair').style,{left:(center.x+1)*50+'%',top:(1-center.y)*50+'%',width:dim+'px'})
  document.querySelector('#crosshair b').style.left=(50+(dot.x-center.x)*innerWidth*50/dim)+'%'
  $('pointer').style.left=(50+game.aim/1.24*50)+'%'
  document.querySelector('.line i').style.width=threshold/1.24*100+'%'
  $('cue').textContent=t(ok?'now':'align')+'  ·  '+Math.max(0,aimLimit(game)-game.hold).toFixed(1)+'s'
  $('cue').style.color=ok?'#60ffc0':''
  $('throwHint').textContent=t(touch?'tap':'mouse')
}
function hud(){
  const g=game, gap=g.truck-g.s
  $('night').textContent=night()
  $('area').textContent=district()
  $('gap').textContent=Math.max(0,Math.round(gap))
  $('gap').style.color=gap>33?'#ff603f':''
  $('distLabel').textContent=en?'TO TRUCK':'距垃圾車'
  $('gap').setAttribute('aria-label',(en?'Truck gap ':'垃圾車距離 ')+Math.round(gap)+' m')
  if($('bags').dataset.count!==String(g.bags)){
    $('bags').dataset.count=g.bags
    $('bags').innerHTML=[0,1].map(i=>'<svg class="'+(g.bags>i?'':'empty')+'"><use href="#bag"/></svg>').join('')
  }
  $('stamina').style.transform='scaleX('+g.stamina/100+')'
  $('stamina').style.color=g.tired?'#fa684e':''
  $('progress').style.transform='scaleX('+clamp(g.s/(STOPS[1]-6))+')'
  for(const event of g.events) {
    if(['park','stumble','split','missedStop','miss','basket','won','lost'].includes(event))announce(event)
    if(event==='aim' && message==='park')expires=0
  }
  let tip=''
  if(g.mode==='run'){
    if(g.tired&&sprint)tip=t('recover')
    else if(gap>31&&!g.boost&&!g.hold)tip=t(touch?'rush':'behind')
  }
  $('toast').textContent=g.time<expires?t(message):tip
  const upcoming=approach(g)
  const w=$('warning')
  w.hidden=!upcoming||g.mode!=='run'||g.aiming
  if(!w.hidden) {
    const {obstacle:o,icon,action}=upcoming
    const key=o.type==='duck'?'S':o.low?'Space':''
    const seconds=(o.s-g.s)/Math.max(1,g.speed)
    const now=action&&seconds<.59
    w.classList.toggle('now',!!now)
    w.style.setProperty('--time',clamp(seconds/1.82))
    const instruction=now?(o.type==='duck'?t('slide'):t('jump')):t(o.type)
    w.textContent=(icon?icon+'  ':'')+instruction+(action&&!touch?'  ·  '+key:'')
  }
  document.querySelector('[data-do=sprint]').classList.toggle('active',g.boost)
  showAim()
}
async function init(){
  const a=await assets()
  const view=film($('game'),a,reduced)
  camera=view.camera
  const street=city(view.scene,a), man=runner(view.scene,a), vehicle=truck(view.scene,a), people=traffic(view.scene,a)
  render=(g,dt)=>{
    street(g)
    man(g,dt)
    vehicle(g)
    people(g)
    view.draw(g,dt)
  }
  render(game,0)
  ready=true
}
let startup
function prepare() {
  if(!startup)startup=init().catch(err=>{console.error(err);startup=null})
  return startup
}
async function start(nightNumber=1) {
  if(loading)return
  loading=true
  $('modal').close()
  $('start').disabled=$('help').disabled=true
  $('loading').hidden=false
  audio.start()
  await prepare()
  loading=false
  $('loading').hidden=true
  $('start').disabled=$('help').disabled=false
  if(!ready){dialog('error');return}
  game=newGame(nightNumber)
  sprint=false
  left=0
  screen('run')
  announce('ready',2.1)
  render(game,0)
  hud()
  if(document.hidden)pause()
}
function loop(now) {
  requestAnimationFrame(loop)
  if(stage!=='run')return
  const dt=clamp((now-last)/1000,0,.1)
  last=now
  left+=dt
  while(left>=1/120){
    tick(game,sprint,1/120)
    left-=1/120
  }
  render(game,dt)
  hud()
  audio.update(game)
  game.events.length=0
  if(game.mode!=='run' && game.time-game.finishTime>1.64)dialog(game.mode)
}

$('start').onclick=()=>start()
$('help').onclick=()=>dialog('guide')
$('freeze').onclick=pause
$('language').onclick=()=>{
  en=!en
  window.tleLanguage?.save(en?'en':'zh')
  translate()
  if(stage==='run')hud()
}
$('volume').onclick=()=>{
  muted=audio.toggle()
  $('volume').querySelector('use').setAttribute('href',muted?'#mute':'#speaker')
  $('volume').setAttribute('aria-label',t(muted?'unmute':'sound'))
}
$('confirm').onclick=()=>{
  if(stage==='paused')screen('run')
  else if(stage==='error')location.reload()
  else if(stage==='lost')start(game.night)
  else if(stage==='won'&&game.night<LAST_NIGHT)start(game.night+1)
  else start()
}
$('back').onclick=()=>screen('title')
$('modal').oncancel=e=>{
  e.preventDefault()
  screen(stage==='paused'?'run':'title')
}
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',ArrowUp:'jump',KeyS:'slide',ArrowDown:'slide',ShiftLeft:'sprint',ShiftRight:'sprint'}
window.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  if(stage==='title'&&(e.key==='Enter'||e.code==='Space')&&e.target===document.body){e.preventDefault();start();return}
  if(stage!=='run')return
  if(e.key==='Escape'||e.code==='KeyP'){e.preventDefault();pause();return}
  const key=keys[e.code]
  if(!key)return
  e.preventDefault()
  if(key==='sprint')sprint=true
  else act(game,key)
})
window.addEventListener('keyup',e=>{if(keys[e.code]==='sprint')sprint=false})
window.addEventListener('blur',()=>{sprint=false})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stage==='run')pause()})
for(const el of document.querySelectorAll('[data-do]')){
  el.onpointerdown=e=>{
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    const k=el.dataset.do
    if(k==='sprint')sprint=true
    else act(game,k)
  }
  el.onlostpointercapture=()=>{if(el.dataset.do==='sprint')sprint=false}
}
let origin
$('game').onpointerdown=e=>{
  if(stage!=='run')return
  if(game.aiming){act(game,'throw');return}
  origin=[e.clientX,e.clientY]
  $('game').setPointerCapture(e.pointerId)
}
$('game').onpointerup=e=>{
  if(!origin||stage!=='run'||game.aiming)return
  const x=e.clientX-origin[0],y=e.clientY-origin[1]
  origin=null
  if(Math.max(Math.abs(x),Math.abs(y))<23)return
  act(game,Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'jump':'slide')
}
$('game').onpointercancel=()=>{origin=null}
translate()
requestAnimationFrame(loop)
window.addEventListener('load',prepare,{once:true})
