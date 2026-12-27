import { keys, keyMap, shortcut, quickControls, touchLabels, touchIcons, departureHint } from './controls.js'
import { dict, icon } from './ui.js'
import { clamp, stations } from './route.js'
import { command, formatTime, guidance, newTrip, notchLabel, tick, dwell, tolerance } from './simulation.js'
import { soundscape } from './sound.js'

const $=id=>document.getElementById(id)
const requested=new URLSearchParams(location.search).get('lang')
const saved=document.cookie.match(/(?:^|; )tle-lang=(en|zh)(?:;|$)/)?.[1]
// Use the same device boundary as the touch layout. Keep the desktop
// preference when a small viewport temporarily switches to the phone HUD.
const compact=matchMedia('(pointer:coarse), (max-width:680px)')
const mobileDevice=navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
const mobileMode=()=>mobileDevice || compact.matches
let desktopQuality=2
const settings={
  lang:window.tleLanguage?.current || (['zh','en'].includes(requested)?requested:saved||(/^zh/i.test(navigator.language)?'zh':'en')),
  get quality(){return mobileMode()?0:desktopQuality},weather:0,assist:true,mute:false
}
try {
  const stored=JSON.parse(localStorage.getItem('rail-settings'))
  if([0,1,2].includes(stored?.quality))desktopQuality=stored.quality
  for(const key of ['weather','mute','assist']) {
    if(typeof stored?.[key]===typeof settings[key])settings[key]=stored[key]
  }
} catch { /* storage can be disabled */ }
function saveSettings() {
  try {localStorage.setItem('rail-settings',JSON.stringify({...settings,quality:desktopQuality}))} catch {}
}
const lang=()=>settings.lang==='zh'
const text=id=>dict[id][lang()?0:1]
const name=st=>lang()?st.name:st.en
const weather=['sun','cloud','rain','dusk']
const coarse=matchMedia('(pointer:coarse)')
const touchMode=()=>document.body.classList.contains('show-touch') ||
  (!document.body.classList.contains('keyboard') && coarse.matches)
const drivingHelp=()=>touchMode()?(settings.assist?'touchHelp':'touchManual'):(settings.assist?'help':'how')
let world,audio,t=newTrip(),screen='menu',panel='',paused=false,loading=false,checkpoint
let last=0, pending=0, frame=0, endAt, captionUntil=0, visible=true, hold=0, dragging, viewHint='', viewUntil=0
const modal=$('modal')
const canvas=$('world')
const sky=$('sky-picker')
const btn=(key,label,cls='item')=>'<button class="'+cls+'" data-do="'+key+'">'+text(label)+'</button>'
const weatherList=()=>weather.map((value,i)=>'<button data-do="weather-'+i+'" title="'+text(value)+'" aria-label="'+text(value)+'" aria-pressed="'+(settings.weather===i)+'">'+icon(value)+'</button>').join('')
function label(el,title) {
  el.title=title
  el.setAttribute('aria-label',title)
}
function translate(){
  document.documentElement.lang=lang()?'zh-Hant':'en'
  document.title=lang()?'台灣鐵路模擬器':'Taiwan Railway Simulator'
  for (const el of document.querySelectorAll('[data-i]'))el.textContent=text(el.dataset.i)
  for (const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
  for (const el of document.querySelectorAll('[data-label]'))label(el,[text(el.dataset.label),keys[el.dataset.do]].filter(Boolean).join(' '))
  $('lang').textContent=lang()?'EN':'繁中'
  $('mute').innerHTML=icon(settings.mute?'mute':'sound')
  label($('mute'),text(settings.mute?'unmute':'mute'))
  label($('home'),text('home'))
  $('title').innerHTML=lang()?'台灣鐵路<div>模擬器<small>TAIWAN<br>RAILWAY<br>SIMULATOR</small></div>':'TAIWAN<br>RAILWAY<small>SIMULATOR</small>'
  $('line-names').innerHTML=stations.map(st=>'<span>'+name(st)+'</span>').join('')
  sky.innerHTML='<strong>'+text(weather[settings.weather])+'</strong>'+weatherList()
  $('extra-controls').innerHTML=['light','wiper','direction','emergency','guide'].map(k=>btn(k,k,'')).join('')
  delete $('key-strip').dataset.hint
  $('key-strip').innerHTML=quickControls.map(([action,id])=>
    '<button data-do="'+action+'"><kbd>'+shortcut(action)+'</kbd>'+text(action==='confirm' && settings.assist?'departDoors':id)+'</button>').join('')
  for(const button of $('touch-controls').querySelectorAll('button')){
    const action=button.dataset.do
    if(action==='coast')button.textContent='N'
    const caption=document.createElement('span')
    caption.textContent=text(touchLabels[action])
    button.append(caption)
  }
  if (loading)$('start').textContent=text('loading')
}
function popup(kind) {
  panel=kind
  const heading=kind==='result'?t.phase:kind
  let html='<h2 id="modal-title">'+text(heading)+(kind==='result'?'':'<button data-do="close" class="round" aria-label="'+text('close')+'">'+icon('close')+'</button>')+'</h2>'
  const row=(key,options)=>'<div class="between"><b>'+text(key)+'</b><div class="row">'+options+'</div></div>'
  const toggle=(action,selected)=>'<button data-do="'+action+'" aria-pressed="'+selected+'">'+text(selected?'on':'off')+'</button>'
  if(kind==='settings'){
    html+=row('quality',mobileMode()
      ? '<button disabled aria-pressed="true" data-do="quality-0">'+text('mobileQuality')+'</button>'
      : ['low','mid','high'].map((id,i)=>'<button data-do="quality-'+i+'" aria-pressed="'+(settings.quality===i)+'">'+text(id)+'</button>').join(''))
    html+=row('weather',weatherList())
    html+=row('audio',toggle('mute',!settings.mute))
    html+=row('language','<button data-do="lang">'+(lang()?'English':'繁體中文')+'</button>')
    html+=row('assist',toggle('assist',settings.assist))
    html+='<p>'+text(drivingHelp())+'</p>'
    html+=btn('close','close','primary')
  }
  if(kind==='pause'){
    html+=btn('resume','resume','primary')+btn('settings','settings')+btn('guide','guide')+btn('back','back')
  }
  if(kind==='guide'){
    const rowKeys=entries=>'<div class="keys">'+entries.map(([key,label])=>'<div><kbd>'+key+'</kbd>'+text(label)+'</div>').join('')+'</div>'
    const primary=rowKeys([[shortcut('confirm'),settings.assist?'confirm':'door'],[keys.view,'view'],
      [shortcut('up'),'throttle'],[shortcut('brake'),'brake'],['← →','look'],[keys.pause,'pause']])
    const secondary=rowKeys([...Object.entries(keys).filter(([action])=>!['view','pause'].includes(action)).map(([action,key])=>[key,action]),['Home','center']])
    html+='<p>'+text(drivingHelp())+'</p>'+
      (touchMode()?'<p>'+text('touchLook')+'</p>':primary)+
      '<details><summary>'+text('shortcuts')+'</summary>'+
      (touchMode()?primary:'')+secondary+'<p>'+text('drag')+'</p></details><p>'+text('how2')+'</p>'
    html+=screen==='menu'?btn('start','start','primary'):btn('resume','resume','primary')
  }
  if(kind==='result'){
    if(t.phase==='done'){
      html+='<div class="score">'+Math.max(0,100-t.penalty)+' / 100</div><p>'+text('time')+'　'+String(Math.floor(t.time/60)).padStart(2,'0')+':'+String(Math.floor(t.time%60)).padStart(2,'0')+'</p>'
      html+='<table><tr><th>'+text('station')+'</th><th>'+text('accuracy')+'</th><th>'+text('delta')+'</th></tr>'+
        t.arrivals.map(({offset,delta},i)=>'<tr><td>'+name(stations[i+1])+'</td><td>'+offset.toFixed(2)+' m</td><td>'+(delta>0?'+':'')+Math.round(delta)+' s</td></tr>').join('')+'</table>'
      html+=btn('start','again','primary')
    }else html+='<p>'+text(t.message)+'</p>'+btn('restore','restore','primary')
    html+=btn('back','back')
  }
  if(kind==='error')html+='<p>'+text('error')+'</p>'+btn('retry','retry')
  modal.innerHTML=html
  if(!modal.open)modal.showModal()
  const initial=kind==='settings'?'.between [aria-pressed=true]:enabled':'.primary'
  modal.querySelector(initial)?.focus({preventScroll:true})
}
function close() {
  modal.close()
  panel=''
}
function resume() {
  close()
  last=performance.now()
  paused=false
  audio?.resume()
  canvas.focus()
}
function pause(kind='pause'){
  paused=true
  release()
  audio?.pause()
  popup(kind)
}
function subtitle(phrase) {
  $('caption').textContent=phrase
  captionUntil=t.time+5
}
let engine
async function start(restored=false) {
  if (loading)return
  close()
  loading=true
  $('start').textContent=text('loading')
  const button=document.querySelector('[data-do="start"]')
  button.disabled=true
  try {
    audio??=soundscape(settings,subtitle)
    audio.resume()
    t=restored?structuredClone(checkpoint):newTrip()
    if (!restored) checkpoint=structuredClone(t)
    t.assist=settings.assist
    if(restored)t.events.length=0
    t.wipers=settings.weather===2
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    if(!world) {
      engine=await import('./world.js')
      world=engine.createWorld(canvas,settings)
      await world.ready
    }
    world.change(0)
    $('play').classList.remove('outside')
    world.draw(t,0)
    screen='play'
    $('menu').hidden=true
    $('play').hidden=false
    $('extra-controls').hidden=true
    $('caption').textContent=''
    visible=true
    captionUntil=viewUntil=pending=0
    endAt=undefined
    hud()
    resume()
    if (!restored)audio.cue('start')
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(run)
  } catch(e) {
    console.error(e)
    popup('error')
  } finally {
    loading=false
    button.disabled=false
    $('start').textContent=text('start')
  }
}
function action(key) {
  if (loading)return
  if (key==='start'||key==='restore')return start(key==='restore')
  if (key==='retry')return location.reload()
  if (key==='back'){
    cancelAnimationFrame(frame)
    audio.stop()
    screen='menu'
    $('menu').hidden=false
    $('play').hidden=true
    close()
    document.querySelector('#menu [data-do=start]').focus()
    return
  }
  if (key==='resume')return resume()
  if (key==='close'){
    if (panel==='result')return
    if (screen==='menu')return close()
    return panel==='pause'?resume():popup('pause')
  }
  if (key==='guide'||key==='settings')return screen==='menu'?popup(key):pause(key)
  if (key==='pause')return panel?action('close'):pause()
  if (key==='lang'||key==='mute'||key==='assist'||key.startsWith('weather-')||key.startsWith('quality-')){
    if(key==='lang') {
      settings.lang=lang()?'en':'zh'
      if (window.tleLanguage)window.tleLanguage.save(settings.lang)
      else {
        document.cookie='tle-lang='+settings.lang+'; Max-Age=31536000; Path=/; SameSite=Lax'
        const url=new URL(location.href)
        url.searchParams.set('lang',settings.lang)
        history.replaceState(null,'',url)
      }
      $('caption').textContent=''
    }
    if(key==='mute'){
      settings.mute=!settings.mute
      audio?.volume()
    }
    if(key==='assist'){t.assist=settings.assist=!settings.assist;t.departureRequested=false}
    if(key.startsWith('quality-')&&!mobileMode())desktopQuality=Number(key.slice(-1))
    if(key.startsWith('weather-')) {
      settings.weather=Number(key.slice(-1))
      t.wipers=settings.weather===2
    }
    saveSettings()
    translate()
    if(panel) {
      popup(panel)
      modal.querySelector('[data-do="'+key+'"]')?.focus()
    } else if(key.startsWith('weather-') && document.body.classList.contains('keyboard')) {
      sky.querySelector('[aria-pressed=true]').focus()
    }
    return
  }
  if(screen!=='play'||paused)return
  if(key==='center')world.change()
  else if(key==='left'||key==='right')world.rotate(key==='left'?-70:70,0)
  else if(key==='hud') {
    visible=!visible
    $('play').hidden=!visible
  }else if(key==='view') {
    world.change((world.view.mode+1)%4)
    $('play').classList.toggle('outside',world.view.mode!==0)
    viewHint=['cab','front','chase','scenic'][world.view.mode]
    viewUntil=t.time+1.3
  }else if(key==='more') $('extra-controls').hidden=!$('extra-controls').hidden
  else command(t,key)
}
const fmtDistance=d=>d>=1000?(d/1000).toFixed(2)+' km':(Math.abs(d)<30?d.toFixed(1):Math.round(d))+' m'
function set(id,value) {
  if($(id).textContent!==String(value))$(id).textContent=value
}
function hud() {
  const g=guidance(t,settings.weather===2)
  const speed=Math.abs(t.v)*3.6
  set('speed',Math.round(speed))
  set('limit',g.limit)
  set('handle',notchLabel(t.notch))
  set('station',name(g.station))
  set('dist',fmtDistance(g.distance))
  set('clock',formatTime(t.time))
  set('due',text('at')+' '+formatTime(g.station.due))
  $('progress').style.width=100*clamp(1-g.distance/(g.station.s-stations[t.target-1].s))+'%'
  $('signals').className=g.aspect
  label($('signals'),text(g.aspect))
  let key='',msg='',warn=false
  const touch=touchMode()
  const stopped=Math.abs(t.v)<.01
  if(t.time<viewUntil) msg=text(viewHint)
  else if (t.phase==='ready'||t.phase==='boarding') {
    const remaining=Math.ceil(t.stopTime+dwell-t.time)
    if(t.phase==='boarding' && remaining>0)msg=text('boarding')+'  '+remaining+' s'
    else {
      const hint=departureHint(t,touch)
      msg=text(hint.message)
      key=hint.key
    }
  }
  else if(t.phase==='done')msg=text('done')
  else if(t.phase==='depart'||t.phase==='arrived')msg=text(t.phase)
  else if(t.time<t.expiry){
    msg=text(t.message)
    if(t.message==='stopFirst')key=stopped?'coast':'brake'
    if(t.message==='neutral')key='direction'
  }
  else if(stopped && Math.abs(g.distance)<=tolerance){msg=text('opened');key='confirm'}
  else if(g.distance< -tolerance && t.direction!==-1) {
    warn=true
    if(!stopped){msg=text('stopReverse');key='brake'}
    else if(t.notch>0){msg=text('resetPower');key='coast'}
    else {msg=text('reverse')+' · '+fmtDistance(-g.distance);key='direction'}
  }
  else if(t.direction===0){msg=text('neutral');key='direction'}
  else if(speed>g.limit+1){msg=text('over');warn=true;key='brake'}
  else if(g.aspect==='red' && g.sig<g.station.s){
    msg=text(stopped?'waitRed':'red')+' · '+fmtDistance(g.sig-t.s)
    if(!stopped && !t.assist)key='brake'
    warn=true
  }
  else if(stopped && t.notch<0){msg=text('releaseBrake');key='coast'}
  else if(speed<2 && t.notch<=0){msg=text(t.direction===-1?'reverse':'accelerate');key='up'}
  else if(t.direction===-1){msg=text('reverse')+' · '+fmtDistance(Math.abs(g.distance));key='brake'}
  else if(g.distance<Math.max(90,g.stopping+68)){
    msg=text(t.assist?'auto':'stop')+' · '+text('park')+' '+fmtDistance(g.distance)
    if(!t.assist){
      msg+=' · '+text('braking')+' '+fmtDistance(g.stopping)
      key='brake'
      warn=g.stopping>g.distance
    }
  }
  else if(g.next && g.next[0]-t.s<Math.max(135,g.stopping)){
    msg=text('reduce')+' '+g.next[1]+' · '+fmtDistance(g.next[0]-t.s)
    if(!t.assist && speed>g.next[1])key='brake'
  }

  let hotkey=''
  if(key && touch){
    if(key==='coast')hotkey='<kbd>N</kbd>'
    else hotkey=icon(touchIcons[key])
    if(key==='brake' && t.notch>=0)msg=text('touchBrake')+' · '+msg
  }else if(key)hotkey='<kbd>'+shortcut(key)+'</kbd>'
  const html=hotkey+msg
  const strip=$('key-strip')
  if(strip.dataset.hint!==key){
    strip.dataset.hint=key
    for(const button of strip.children)button.classList.toggle('suggested',button.dataset.do===key)
  }
  if($('prompt').dataset.message!==html) {
    $('prompt').dataset.message=html
    $('prompt').innerHTML=html
  }
  $('prompt').classList.toggle('warn',warn)
  if(t.time>captionUntil)set('caption','')
  const marker=$('stop-guide')
  marker.hidden=Math.abs(g.distance)>25
  if(!marker.hidden)marker.querySelector('i').style.left=50-g.distance*2+'%'
  for (const [id,value] of [['wiper',t.wipers],['light',t.headlights],['door',t.open||key==='confirm'],['up',key==='up']]) {
    $('play').querySelector(':is(#touch-controls,#extra-controls) [data-do="'+id+'"]').classList.toggle('active',value)
  }
}
function run(now){
  if(screen!=='play')return
  frame=requestAnimationFrame(run)
  if(paused || loading)return
  const dt=Math.max(0,Math.min((now-last)*.001,.25))
  last=now
  pending+=dt
  while(pending>=1/90){
    const target=t.target
    tick(t,1/90,settings.weather===2)
    if(t.target!==target)checkpoint=structuredClone(t)
    pending-=1/90
  }
  audio.update(t,engine.opposing(t))
  world.draw(t,dt)
  hud()
  if(t.phase==='done'||t.phase==='failed'){
    endAt??=now+(t.phase==='done'?2600:0)
    if(now>=endAt)pause('result')
  }
}
let heldCode=''
function release(){
  heldCode=''
  clearTimeout(hold)
  dragging=null
}
document.addEventListener('click',event=>{
  const key=event.target.closest('[data-do]')?.dataset.do
  if(key && !(event.detail && (key==='up'||key==='down')))action(key)
  if(event.detail && screen==='play' && !modal.open && !loading)canvas.focus()
})
document.addEventListener('pointerdown',e=>{
  document.body.classList.remove('keyboard')
  const key=e.target.closest('[data-do]')?.dataset.do
  if(key==='up'||key==='down'){
    release()
    action(key)
    const repeat=()=>{action(key);hold=setTimeout(repeat,142)}
    hold=setTimeout(repeat,340)
  }
  if(e.pointerType==='touch')document.body.classList.add('show-touch')
})
canvas.addEventListener('pointerdown',e=>{
  if(paused)return
  canvas.setPointerCapture(e.pointerId)
  dragging={x:e.clientX,y:e.clientY,travel:0}
})
canvas.addEventListener('pointermove',e=>{
  if(!dragging||!world)return
  const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y
  dragging.travel+=Math.hypot(dx,dy)
  dragging.x=e.clientX
  dragging.y=e.clientY
  world.rotate(dx,dy)
})
canvas.addEventListener('pointerup',e=>{
  if (dragging?.travel<5) {
    const key=world.pick(e.clientX,e.clientY)
    if(key)action(key)
    else if(!visible)action('hud')
  }
})
canvas.addEventListener('dblclick',()=>world?.change())
canvas.addEventListener('wheel',e=>{
  if(world&&!paused)world.view.zoom=clamp(world.view.zoom-e.deltaY*.001,.88,1.65)
})
for(const type of ['blur','pointerup','pointercancel'])window.addEventListener(type,release)
// Arrow navigation mirrors the rows in the menu and settings. Native Tab and
// Enter continue to work on the focused button and on expandable help.
function navigate(code) {
  const root=modal.open?modal:$('menu')
  const selector=modal.open?'button,summary':'button'
  const buttons=[...root.querySelectorAll(selector)].filter(b=>b.offsetWidth&&!b.disabled)
  const active=document.activeElement
  if(!buttons.length)return
  if(!buttons.includes(active)){
    root.querySelector('.primary')?.focus()
    return
  }
  const forward=code==='ArrowRight'||code==='ArrowDown'
  const vertical=code==='ArrowDown'||code==='ArrowUp'
  const rows=[]
  for(const button of buttons) {
    const group=button.closest('.tools,.actions,#sky-picker,.between')||button
    if(rows.at(-1)?.group!==group)rows.push({group,items:[]})
    rows.at(-1).items.push(button)
  }
  const index=rows.findIndex(row=>row.items.includes(active))
  const delta=forward?1:-1
  if(vertical){
    const next=rows[index+delta]
    if(next)(next.items.find(item=>item.getAttribute('aria-pressed')==='true')||next.items[0]).focus()
  }else{
    const row=rows[index].items
    row[row.indexOf(active)+delta]?.focus()
  }
}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||loading)return
  const code=e.code
  document.body.classList.add('keyboard')
  document.body.classList.remove('show-touch')
  if(modal.open||screen==='menu'){
    if(code.startsWith('Arrow')){
      e.preventDefault()
      navigate(code)
    }else if(code==='Enter'||code==='NumpadEnter'){
      if(e.repeat){e.preventDefault();return}
      if(!modal.open && !document.activeElement.matches('button,a')){
        e.preventDefault()
        action('start')
      }
    }else if(!modal.open && code==='F1'){
      e.preventDefault()
      action('guide')
    }
    return
  }
  const key=keyMap[code]
  if(!key)return
  if(e.target.closest('button:focus-visible') && (key==='horn'||key==='confirm'))return
  e.preventDefault()
  if(e.repeat)return
  release()
  action(key)
  if(['up','down','brake','left','right'].includes(key)){
    heldCode=code
    const look=key==='left'||key==='right'
    const repeat=()=>{
      if(paused||heldCode!==code)return
      if(look)world.rotate(key==='left'?-13:13,0)
      else action(key)
      hold=setTimeout(repeat,look?32:148)
    }
    hold=setTimeout(repeat,look?140:330)
  }
})
window.addEventListener('keyup',e=>{if(e.code===heldCode)release()})
compact.addEventListener('change',()=>{if(panel==='settings')popup('settings')})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && screen==='play' && !paused)pause()
})
modal.addEventListener('cancel',e=>{e.preventDefault();action('close')})
translate()
