import {kits,skills} from './combat.js'
const $=s=>document.querySelector(s)
const code={KeyJ:'light',KeyK:'heavy',Space:'dodge',KeyU:'special1',KeyI:'special2',KeyO:'special3',KeyR:'ult',KeyL:'guard',ShiftLeft:'guard'}
const padMap=['dodge','heavy','light','special1','guard','special2','special3','ult']
const levels=['新手','標準','菁英']
const graphics=['效能','平衡','電影']
export const config={difficulty:1,quality:1,volume:.68,music:.57,muted:false}
try{Object.assign(config,JSON.parse(localStorage.getItem('TT.1')))}catch{}
export function ui(sound,commands){
 let page='loading',player=0,modal='',paused=false,cur=0,message=0,axes=[0,0],padKeys=[],pad=false
 const held=new Set(),touch=new Set(),stick=[0,0],queue=[]
 const save=()=>{try{localStorage.setItem('TT.1',JSON.stringify(config))}catch{}}
 const scene=(kind)=>{
  page=kind;document.body.dataset.page=page;cur=0;setModal('');clear()
  if(page==='select')pick(player)
 }
 const bars=[]
 for(let i=0;i<2;i++){
  const k=kits[i]
  const c=$('#bars'+i)
  c.innerHTML='<div class="name"><span></span><b>'+k.title+'</b><strong>'+k.name+'</strong><em></em></div><div class="meter"><i class="lag"></i><i class="hp"></i></div><div class="meter energy"><i></i></div><div class="meter guard"><i></i></div>'
  bars.push({hp:c.querySelector('.hp'),lag:c.querySelector('.lag'),energy:c.querySelector('.energy i'),guard:c.querySelector('.guard i'),unit:c.querySelector('span'),charge:c.querySelector('em'),combo:$('#combo'+i)})
 }
 const pick=i=>{
  player=i
  document.querySelectorAll('.pick').forEach((b)=>{
   const j=Number(b.dataset.go.at(-1)),k=kits[j]
   b.classList.toggle('selected',i===j)
   b.innerHTML='<small>'+k.title+'</small><strong><span class="sel">P1</span>'+k.name+'</strong><p>'+k.type+'　／　'+(j?'霸體衝撞・近身摔投':'高速斬擊・遠距光束')+'</p>'
  })
  $('#difficulty').innerHTML='難度　‹ '+levels[config.difficulty]+' ›'
 }
 function clear(){held.clear();queue.length=0;touch.clear();stick.fill(0);axes.fill(0);$('.stick i').style.transform=''}
 function setModal(k){
  modal=k;cur=0;clear();document.querySelector('.padFocus')?.classList.remove('padFocus')
  const ov=$('#overlay'),content=$('#content')
  ov.hidden=!k
  if(!k)return
  if(k==='pause'){
   content.innerHTML='<h2>戰鬥暫停</h2><div class="links"><button class="primary" data-go="close">繼續戰鬥</button><button data-go="again">重新挑戰</button><button data-go="guide">操作指南</button><button data-go="settings">遊戲設定</button><button data-go="home">返回標題</button></div>'
  }
  if(k==='guide'){
   content.innerHTML='<h2>操作指南</h2><div class="guide"><table><tr><th>動作</th><th>鍵盤</th><th>手把</th></tr>'+
    [['移動・側移','W A S D ／ 方向鍵','左搖桿'],['連擊・重擊','J 按住 ／ K','X ／ B'],['格擋・閃避','L 按住 ／ 空白鍵','LB ／ A'],
     ...skills.map((s,i)=>[kits[0][s].name+' ／ '+kits[1][s].name,'UIOR'[i],['Y','RB','LT','RT'][i]]),['暫停・返回','Esc','Start']].map(row=>'<tr>'+row.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table><p>角色自動面向對手。連擊命中可銜接技能。攻擊將至時格擋能震退對手，持續格擋會消耗防禦條。摔技無法格擋，請用閃避脫身。</p><p>白色能量條達 100% 後可施放必殺技。時間歸零時，剩餘生命比例較高者獲勝。</p></div>'
  }
  if(k==='settings'){
   content.innerHTML='<h2>遊戲設定</h2><label>畫質 <div class="choices">'+graphics.map((name,i)=>'<button data-go="q'+i+'" class="'+(i===config.quality?'on':'')+'">'+name+'</button>').join('')+'</div></label><label>主音量 <input aria-label="主音量" type="range" min="0" max="100" data-volume="volume" value="'+Math.round(100*config.volume)+'"></label><label>音樂 <input aria-label="音樂" type="range" min="0" max="100" data-volume="music" value="'+Math.round(100*config.music)+'"></label><p>效能模式可降低解析度並關閉景深與泛光。</p>'
   content.querySelectorAll('input').forEach(input=>input.oninput=()=>{config[input.dataset.volume]=input.value/100;config.muted=false;setSpeaker();save()})
  }
 }
 const setSpeaker=()=>{$('#speaker').setAttribute('href',config.muted?'#mute':'#audio');sound.volume()}
 setSpeaker()
 function go(k){
  sound.start()
  if(k!=='sound')sound.play('menu')
  if(k==='sound'){config.muted=!config.muted;setSpeaker();save();return}
  if(k==='full'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{});return}
  if(k==='pause'||k==='settings'||k==='guide'){
   if(k==='pause')paused=true
   setModal(k);return
  }
  if(k==='close'){
   if(paused&&modal!=='pause')setModal('pause')
   else{paused=false;setModal('')}
   return
  }
  if(k.startsWith('q')){config.quality=Number(k[1]);commands.resize(config.quality);save();setModal('settings');return}
  if(k.startsWith('pick')){pick(Number(k.at(-1)));return}
  if(k==='difficulty'){config.difficulty=(config.difficulty+1)%3;pick(player);save();return}
  paused=false
  if(k==='select'||k==='home'){scene(k);commands.reset(player);return}
  if(k==='fight'||k==='again'||k==='skip'){
   if(k!=='skip')commands.reset(player)
   if(k==='fight'){scene('intro');commands.start();return}
   scene('battle');commands.battle()
   for(let j=0;j<2;j++)bars[j].unit.textContent=j===player?'P1':'CPU'
   $('#powers').className=player?'dome':'spire'
   $('#powers').innerHTML=skills.map(s=>'<button data-hold="'+s+'"><kbd></kbd>'+kits[player][s].name+'<b></b></button>').join('')
   hints();notify('FIGHT',.92,true)
  }
 }
 function hints(){
  $('#hints').innerHTML=(pad?['LS','X','B','LB','A']:['WASD','J','K','L','SPACE']).map((k,i)=>'<kbd>'+k+'</kbd>'+['移動','連擊','重擊','格擋','閃避'][i]).join(' ')
  document.querySelectorAll('#powers kbd').forEach((b,i)=>b.textContent=pad?['Y','RB','LT','RT'][i]:'UIOR'[i])
 }
 function notify(str,t,big=false){const el=$('#msg');el.textContent=str;el.classList.toggle('big',big);message=t;el.style.opacity=1}
 function finish(g){
  const win=g.winner===player,draw=g.winner===-1
  scene('result')
  $('#outcome').textContent=draw?'平　手':win?'戰鬥勝利':'戰鬥失敗'
  $('#ending').textContent=draw?'DRAW':win?'VICTORY':'DEFEAT'
  const a=g.actors[player]
  $('#stats').textContent=a.kit.name+'　／　'+a.hits+' 次命中　／　'+a.damage+' 傷害'
  sound.play(win?'win':'loss')
 }
 function hud(g,dt){
  message-=dt
  if(message<=0)$('#msg').style.opacity=0
  if(g.finalTime>.17){$('#battle').classList.remove('surge');return}
  $('#clock').textContent=String(Math.ceil(g.clock)).padStart(2,'0')
  for(const a of g.actors){
   const b=bars[a.id]
   for(const [obj,v] of [[b.hp,a.hp/a.kit.hp],[b.lag,a.lagHP],[b.energy,a.charge/100],[b.guard,a.guard/100]])obj.style.transform='scaleX('+v+')'
   const nr=Math.floor(a.charge)+'%';if(b.charge.textContent!==nr)b.charge.textContent=nr
   if(b.combo.dataset.n!=a.combo){b.combo.dataset.n=a.combo;b.combo.innerHTML=a.combo>1?'<b>'+a.combo+'</b> HIT':''}
  }
  const a=g.actors[player]
  const surge=g.actors.find(f=>f.action==='ult')
  $('#battle').classList.toggle('surge',!!(surge&&surge.phase<.69))
  document.querySelectorAll('#powers button').forEach((btn,i)=>{
   const cd=a.cd[skills[i]],text=cd?cd.toFixed(1):i===3&&a.charge<100?Math.floor(a.charge)+'%':''
   const b=btn.querySelector('b')
   if(b.textContent!==text)b.textContent=text
   btn.classList.toggle('cool',!!text);btn.classList.toggle('ready',i===3&&!text)
  })
 }
 function push(k){if(k!=='guard'&&queue.length<4)queue.push(k)}
 function tap(key){
  if(page==='loading')return
  if(key==='Escape'){if(modal)go('close');else if(page==='battle'||page==='intro')go('pause');else if(page!=='home')go('home');return}
  if(!modal&&page==='select'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(key)){go('pick'+(+['ArrowLeft','KeyA'].includes(key)));return}
  if(!modal&&page==='select'&&['ArrowUp','ArrowDown','KeyW','KeyS'].includes(key)){go('difficulty');return}
  if(!modal&&page==='battle'){if(code[key])push(code[key]);return}
  if(!modal&&page==='intro'&&(key==='Enter'||key==='Space')){go('skip');return}
  if(!modal&&page==='select'&&(key==='Enter'||key==='Space')){go('fight');return}
  const nav=[...document.querySelectorAll(modal?'#content button,#content input':'#'+page+' .links button')]
  if(!nav.length){if(modal&&(key==='Enter'||key==='Space'))go('close');return}
  if(['ArrowDown','ArrowUp'].includes(key)){
   cur=(cur+(key==='ArrowDown'?1:-1)+nav.length)%nav.length
   document.querySelector('.padFocus')?.classList.remove('padFocus');nav[cur].classList.add('padFocus');sound.play('menu')
  }
  if(key==='Enter'||key==='Space'){const b=nav[cur];if(b?.dataset.go)go(b.dataset.go);else if(modal)go('close')}
  if(modal&&nav[cur]?.tagName==='INPUT'&&key.startsWith('Arrow')&&!['ArrowUp','ArrowDown'].includes(key)){
    const b=nav[cur];b.value=Number(b.value)+(key==='ArrowLeft'?-5:5);b.oninput()
  }
 }
 addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.code==='Tab')return
   if(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow'))return
   e.preventDefault()
   if(e.repeat)return
   if(pad){pad=false;hints()}
   sound.start();held.add(e.code)
   if(e.code==='Enter'&&document.activeElement?.matches('button:focus-visible')){document.activeElement.click();document.activeElement.blur();return}
   tap(e.code)
 })
 addEventListener('keyup',e=>held.delete(e.code))
 addEventListener('blur',()=>{clear();if(page==='battle'&&!modal&&document.visibilityState!=='hidden')go('pause')})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(page==='battle'||page==='intro')&&!modal)go('pause')})
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-go]')
   if(el){el.blur();go(el.dataset.go)}
   if(e.target===$('#overlay'))go('close')
 })
 function handleStick(e){
  const b=$('.stick').getBoundingClientRect()
  const x=(e.clientX-b.left-b.width*.5),z=(e.clientY-b.top-b.height*.5),l=Math.max(b.width*.3,Math.hypot(x,z))
  stick[0]=x/l;stick[1]=z/l
  $('.stick i').style.transform='translate('+stick[0]*60+'%,'+stick[1]*60+'%)'
 }
 addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-hold],.stick')
  if(!el||modal||page!=='battle')return
  el.setPointerCapture(e.pointerId)
  if(el.dataset.hold){touch.add(el.dataset.hold);push(el.dataset.hold)}
  else handleStick(e)
 })
 addEventListener('pointermove',e=>{if(e.target===$('.stick')&&e.buttons)handleStick(e)})
 addEventListener('lostpointercapture',e=>{
  if(e.target.dataset.hold)touch.delete(e.target.dataset.hold)
  if(e.target===$('.stick')){stick.fill(0);$('.stick i').style.transform=''}
 })
 let lastX=0,lastZ=0
 function poll(){
  const gp=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
  if(!gp){if(pad){pad=false;hints()}padKeys=[];axes.fill(0);return}
  const next=gp.buttons.map(b=>b.pressed)
  axes=[gp.axes[0]||0,gp.axes[1]||0].map(v=>Math.abs(v)<.22?0:v)
  if(!pad&&(axes.some(Boolean)||next.some(Boolean))){pad=true;hints()}
  if(!pad)return
  const nav=modal||page!=='battle'
  if(nav){
    if(Math.abs(axes[0])>.55&&Math.abs(lastX)<=.55)tap(axes[0]>0?'ArrowRight':'ArrowLeft')
    if(Math.abs(axes[1])>.55&&Math.abs(lastZ)<=.55)tap(axes[1]>0?'ArrowDown':'ArrowUp')
  }
  lastX=axes[0];lastZ=axes[1]
  next.forEach((v,i)=>{
   if(!v||padKeys[i])return
   sound.start()
   if(i===9)tap(nav&&page!=='battle'&&!modal?'Enter':'Escape')
   else if(nav){const key=({0:'Enter',1:'Escape',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'})[i];if(key)tap(key)}
   else if(padMap[i])push(padMap[i])
  })
  padKeys=next
 }
 function read(){
  const is=(...keys)=>+keys.some(k=>held.has(k))
  return {press:queue.shift(),light:held.has('KeyJ')||touch.has('light')||padKeys[2],guard:is('KeyL','ShiftLeft')||touch.has('guard')||padKeys[4],
   x:axes[0]+stick[0]+is('KeyD','ArrowRight')-is('KeyA','ArrowLeft'),z:axes[1]+stick[1]+is('KeyS','ArrowDown')-is('KeyW','ArrowUp')}
 }
 return {scene,go,finish,hud,notify,read,poll,get page(){return page},get paused(){return paused},get player(){return player}}
}
