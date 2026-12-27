import {streetAt} from './road-grid.js'
import { grades, navigation } from './simulation.js'
import { impactCost, fineStep, crashLimit } from './impacts.js'
import { roads,stops } from './route.js'
import {presets} from './quality.js'

const svg = {
  home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',
  bus:'M5 18h14q2 0 2-2V5q0-3-9-3T3 5v11q0 2 2 2Zm0 0v3h2v-3m10 0v3h2v-3M3 6h18M3 13h18M7 15.5h1m8 0h1',
  wheel:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M3 10h18M3 13q7 0 7 8m4 0q0-8 7-8m-9 0v1',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  full:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4',
  keys:'M2 6h20v13H2zM6 10h.1m4 0h.1m4 0h.1m4 0h.1M6 13h.1m4 0h.1m4 0h.1m4 0h.1M8 16h8',
  sound:'M3 9v6h4l5 4V5L7 9H3m13-1q4 4 0 8m3-11q6 7 0 14',
  silent:'M3 9v6h4l5 4V5L7 9H3m13 0 6 6m-6 0 6-6',
  settings:'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h9m4 0h3M11 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  sun:'M6 20a4 4 0 0 1 0-8 6 6 0 0 1 11.8 1 3.5 3.5 0 1 1 .2 7ZM4 9a6 6 0 0 1 10-4M2 3l1 1m5-3v2M1 8h1',
  camera:'M2 7h5l2-3h6l2 3h5v13H2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  pause:'M8 5h2v14H8zm6 0h2v14h-2z',
  user:'M8 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0M4 21v-2q0-5 8-5t8 5v2',
  close:'M5 5l14 14M5 19 19 5',
  forward:'M12 21V3M4 11l8-8 8 8',
  right:'M5 21v-8q0-5 5-5h11M15 2l6 6-6 6',
  stop:'M5 5q7-5 14 0v9H5Zm0 4h14M12 14v8m-3 0h6',
}
export const el=id=>document.getElementById(id)
// Two halves of the same steering rocker. The outer index marks follow
// the rim and the tapered cutout in the paddle points towards the turn.
const paddle=`<svg viewBox="0 0 64 48" fill="currentColor" aria-hidden="true">
  <path class="rim" d="M22 5C10 7 5 14 5 24s5 17 17 19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  <path class="blade" d="M16 22.5 33 8h10L29 20h23l-4 8H29l14 12H33L16 25.5q-1.8-1.5 0-3Z"/>
  <path class="hatch" d="M55 20h4l-4 8h-4z"/>
</svg>`
const indicator=`<svg viewBox="0 0 36 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true">
  <path d="M2 12 14 2v6h12v8H14v6zM31 8v8"/>
</svg>`
export const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+svg[n]+'"/></svg>'
const set=(id,txt)=>{ if(el(id).textContent!==String(txt)) el(id).textContent=txt }
const cached={}
const html=(id,s)=>{if(cached[id]!==s){el(id).innerHTML=s;cached[id]=s}}
const pad=n=>String(n).padStart(2,'0')
function clock(t,seconds=false) {
  const v=17*3600+42*60+Math.floor(t)
  return pad(Math.floor(v/3600)%24)+':'+pad(Math.floor(v/60)%60)+(seconds?':'+pad(v%60):'')
}
const reactions=[
  ['剛剛那聲，是冷氣吧？','That was the AC… right?'],
  ['我的便當錢飛了！','There goes my lunch money!'],
  ['罰單也能集點嗎？','Do tickets earn loyalty points?'],
  ['再撞一次就吊銷駕照！','Next crash, no license!']
]
const roadUsers={
  curb:['路緣','Curb'],moto:['重型機車','Motorcycle'],retro:['機車','Scooter'],electric:['電動機車','E-scooter'],
  scooter:['機車','Scooter'],delivery:['外送機車','Delivery scooter'],bike:['自行車','Bicycle'],
  taxi:['計程車','Taxi'],pedestrian:['行人','Pedestrian'],bus:['公車','Bus'],van:['廂型車','Van'],
  suv:['休旅車','SUV'],truck:['貨車','Truck']
}
const money=n=>'NT$ '+n.toLocaleString('en-US')
const compactMoney=n=>'$'+n.toLocaleString('en-US')
const issues={
  gear:['停穩再換檔','Stop before shifting'],
  back:['已切換倒車檔','Reverse selected'],
  forward:['已切換前進檔','Drive selected'],
  duty:['已切換路線勤務','Scheduled service'],
  free:['自由駕駛　[W] 起步　[C] 切換視角','Free driving · [W] Drive · [C] Camera'],
  curb:['擦撞路緣，按 [X] 回到車道','Kerb strike · [X] Return to lane'],
  moving:['請先停穩再開門','Stop before opening doors'],
  reset:['已回到車道　[W] 起步','Back in lane · [W] Pull away'],
  red:['闖紅燈，請注意號誌','Red light violation'],
  fast:['超速，請降至 50 km/h 以下','Speeding · Slow to 50 km/h'],
  missed:['「司機，我要下車！」過站未停','“That was my stop!” · Stop missed'],
  rough:['「司機，慢一點！」','“Please slow down!”'],
  wait:['乘客通行中，請稍候','Doorway occupied · Please wait'],
  recover:['已超過終點，按 [X] 重新靠站','Past terminus · [X] Reposition'],
  position:['尚未靠站，請對準右側站牌','Line up with the stop on your right'],
  indicator:['未打方向燈，請提早示意','Signal earlier next time'],
}
const bindings=[
  ['↑ ↓','油門／煞車','Throttle / brake'],['← →','左右轉向','Steer'],
  ['Enter','停穩後接送乘客','Serve stop'],['Esc','暫停／繼續','Pause / resume']
]
const manual=[
  ['W S','油門／煞車','Throttle / brake'],['A D','左右轉向','Steer'],
  ['Space','手煞車','Parking brake'],['Q E','左右方向燈','Indicators'],
  ['F G','前門／後門','Front / rear door'],['C','切換三種視角','Cycle cameras'],
  ['H','喇叭','Horn'],['R','雨刷','Wipers'],
  ['V','自由駕駛／勤務','Free drive / service'],['B','停穩切換前進／倒車','Drive / reverse at rest'],
  ['X','回到車道（＋8 秒）','Recover (+8 s)'],
]
export function createInterface(b,prefs) {
  document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon))
  const tr=(zh,en)=>b.en?en:zh
  const loc=o=>b.en?o.en:o.zh
  function label(element,text) {
    element.title=text
    element.setAttribute('aria-label',text)
  }
  function showManual(show) {
    el('manualKeys').hidden=!show
    el('manual').setAttribute('aria-expanded',String(show))
    set('manual',show?tr('收起','Less'):tr('手動','More'))
  }
  function localize() {
    document.documentElement.lang=b.en?'en':'zh-Hant'
    document.title=tr('台北公車模擬器','Taipei Bus Simulator')+' | The Lonesome Era'
    set('series',tr('TAIPEI BUS SIMULATOR','XINYI LINE  /  BUS SIMULATOR'))
    html('title',tr('台北公車','TAIPEI<br>BUS'))
    set('name',tr('信義幹線','Xinyi Line'))
    set('countLabel',tr('事故次數','Crashes'))
    set('fineLabel',tr('累積罰金','Fines owed'))
    set('stops',tr('6 站  ·  1.6 公里','6 stops  ·  1.6 km'))
    set('from',loc(stops[0]))
    set('to',loc(stops[5]))
    document.querySelector('#start span').textContent=tr('開始勤務','Start shift')
    document.querySelector('#freeDrive span').textContent=tr('自由駕駛','Free drive')
    document.querySelector('#guide span').textContent=tr('操作說明','Controls')
    document.querySelector('#serve span').textContent=tr('接送乘客','Serve stop')
    set('language',tr('EN','繁中'))
    set('weather',tr('信義區　雨後','Xinyi  ·  After rain'))
    html('sound',icon(prefs.muted?'silent':'sound'))
    document.querySelector('#loading span').textContent=tr('正在載入信義區','Loading Xinyi')
    for(const [id,zh,en] of [
      ['language','切換至英文','Switch to Traditional Chinese'],['sound',prefs.muted?'開啟音效':'關閉音效',prefs.muted?'Enable sound':'Mute sound'],
      ['full','切換全螢幕','Toggle fullscreen'],['optionsButton','設定','Settings'],['close','關閉','Close'],['game','台北公車模擬器','Taipei bus simulator'],
      ['camera','切換視角','Change camera'],['pause','暫停','Pause']
    ]) label(el(id),tr(zh,en))
    const captions=['左燈','右燈','前門','後門','手煞','倒車','雨刷','喇叭','左轉','右轉','煞車','油門']
    const english=['Left signal','Right signal','Front door','Rear door','Park brake','Reverse','Wipe','Horn','Left','Right','Brake','Gas']
    const compact=['L','R','F','G','P','B','R','H','Left','Right','Brake','Gas']
    showManual(!el('manualKeys').hidden)
    document.querySelectorAll('#touch [data-key]').forEach((node,i)=>{
      label(node,tr(captions[i],english[i]))
      if(node.closest('.steer')) node.innerHTML=paddle
      else if(node.dataset.key==='KeyQ'||node.dataset.key==='KeyE') node.innerHTML=indicator
      else node.textContent=b.en?compact[i]:captions[i]
    })
  }
  function hint(n) {
    const door=b.front || b.rear || b.openF || b.openG
    if(b.reverse) return tr('倒車　[B] 停穩換檔','Reverse · [B] Shift when stopped')
    if(b.free && !door && !b.arrived) {
      if(b.until>b.time && issues[b.note]) return tr(...issues[b.note])
      if(b.hand && !b.departure) return tr('[Space] 鬆開手煞車','[Space] Release brake')
      return b.speed<.1?tr('[W] 起步　[B] 倒車　[C] 視角','[W] Drive　[B] Reverse　[C] Camera'):''
    }
    if (b.departure) return tr('[W] 起步　[S] 煞車','[W] Pull away　[S] Brake')
    if(b.until>b.time && issues[b.note]) return tr(...issues[b.note])
    if(n.near && b.speed<=.05) {
      const waiting=n.target.board-b.boarded
      const leaving=b.arrived ? b.alighting-b.exited : Math.min(b.riders,b.stop===5?b.riders:n.target.exit)
      if(b.autoDoors && !waiting && !leaving) return tr('自動關門中','Closing doors')
      if(waiting && !b.openF && leaving && !b.openG) return tr('[F] 開前門　[G] 開後門','[F] Open front　[G] Open rear')
      if(waiting && !b.openF) return tr('[F] 開前門，讓乘客上車','[F] Open front door to board')
      if(leaving && !b.openG) return tr('[G] 開後門，讓乘客下車','[G] Open rear door for exits')
      if(waiting && b.time<b.boardReady) return tr('乘客正走向前門','Passengers approaching the front door')
      if(waiting || leaving) return tr('刷卡中','Boarding')+'　'+[
        waiting ? tr('待上車 '+waiting+' 人',waiting+' boarding') : '',
        leaving ? tr('待下車 '+leaving+' 人',leaving+' exiting') : ''
      ].filter(Boolean).join(' · ')
      if(!b.arrived && !waiting && !leaving) return tr('[G] 開後門確認清車','[G] Check the rear doorway')
      if(door) return (b.openF?'[F] ':'')+(b.openG?'[G] ':'')+tr('上下車完成，關閉車門','All clear · Close doors')
    }
    if(door) return (b.openF?'[F] ':'')+(b.openG?'[G] ':'')+tr('關門後才能行駛','Close doors before moving')
    if(b.hand) return tr('[Space] 鬆開手煞車　[W] 起步','[Space] Release brake　[W] Pull away')
    if(n.light && n.line<52 && n.light.color!=='green' && n.line>-.1)
      return tr('[S] 停等號誌　','[S] Stop at line · ')+Math.round(n.line)+' m　'+n.light.remaining+' s'
    if(n.turn<65 && n.turn>-15) {
      if (b.signal!==1) return tr('[E] 打右轉燈，準備右轉','[E] Signal right before turning')
      const into=loc(roads[b.road+1])
      return b.speed>6 ? tr('[S] 減速至 20 km/h 以下','[S] Slow to 20 km/h') :
        tr('右轉進入','Turn right onto ')+into+(b.assist?tr('　轉向輔助',' · Assisted'):'')
    }
    if(n.turn<=-15 || Math.abs(n.offset)>14 || n.distance < -6) return tr('[X] 回到路線','[X] Return to route')
    if(n.distance<63 && b.signal!==1) return tr('[E] 打右轉燈，準備靠站','[E] Signal right for the stop')
    if(n.distance<38) return n.offset<7.36 ? tr('靠向右側站牌','Pull over to the right') : tr('[S] 煞停　距站牌 ','[S] Brake · Stop in ')+Math.max(0,n.distance).toFixed(1)+' m'
    if(b.speed<.1 && !b.hand) return tr('[W] 起步　[S] 煞車','[W] Pull away　[S] Brake')
    return ''
  }
  const subject=t=>tr(...(roadUsers[t.type]||['小客車','Car']))+' · '+(t.kmh||'&lt;1')+' km/h'
  const tally=()=>b.crashes+' / '+crashLimit
  const penalty=t=>tr('罰單 ','Fine ')+money(t.fine)
  let lastTicket,lastLanguage
  function ticket() {
    const hit=b.incident
    const visible=!!hit && !b.done && b.time-hit.time<6.5
    const notice=el('incident')
    notice.hidden=!visible
    // Refresh the balance and comic only when the ticket or language changes.
    if(lastTicket===hit && lastLanguage===b.en)return
    lastTicket=hit
    lastLanguage=b.en
    set('fineBalance',money(b.fineBalance))
    el('fines').classList.toggle('owing',b.fineBalance>0)
    set('record',tally())
    const last=b.crashes===crashLimit-1
    el('record').classList.toggle('last',last)
    if(!visible)return
    // Cycle the regular panels. Reserve the last one for the final warning.
    const warning=reactions.length-1
    const panel=last?warning:(hit.ticket-1)%warning
    const charge=tr('罰金 +','Fine +')+compactMoney(hit.fine)
    const balance=tr('累積 ','Owed ')+compactMoney(b.fineBalance)
    notice.dataset.count=hit.ticket
    notice.dataset.panel=panel+1
    html('incident','<i aria-hidden="true"></i><div class="citation"><p><strong>'+
      tr('事故罰單','Collision')+' '+hit.ticket+' / '+crashLimit+'</strong><span>'+subject(hit)+'</span></p>'+
      '<b>'+tr(...reactions[panel])+'</b><p><em>'+charge+'</em><span>'+balance+'</span></p></div>')
  }
  function hud() {
    const n=navigation(b)
    const turning=n.turn<130 && n.turn>-16
    html('direction',icon(turning?'right':n.distance<70?'stop':'forward'))
    set('distance',Math.max(0,Math.round(turning?n.turn:n.distance))+' m')
    set('ordinal',pad(b.stop+1)+' / 06')
    set('status',turning?tr('右轉','Turn right'):n.near?tr('停靠站','At stop'):tr('下一站','Next stop'))
    set('place',loc(turning?roads[b.road+1]:n.target))
    if(b.free) {
      html('direction',icon('wheel'))
      set('distance',b.reverse?'R':'D')
      set('ordinal',clock(b.time,true))
      set('status',tr('自由駕駛','Free drive'))
      set('place',loc(streetAt(b) ?? roads[b.road]))
    }
    el('schedule').hidden=b.free
    if(!b.free) {
      set('now',clock(b.time,true))
      set('due',tr('表定 ','Due ')+clock(n.target.due,true))
    }
    set('riders',b.riders)
    ticket()
    set('ring',b.bell?tr('下車鈴','STOP'):'')
    html('speed',b.view||innerWidth<700?Math.round(b.speed*3.6)+' <small>km/h</small>':'')
    el('prompt').dataset.warn=+(b.time<b.until && !!issues[b.note])
    const touch=matchMedia('(pointer:coarse),(max-width:710px)').matches
    const tips={Space:'P',KeyW:'Gas',KeyS:'Brake',KeyX:'Ⅱ',KeyQ:'Left signal',KeyE:'Right signal'}
    const serve=!b.free && n.near && b.speed<=.05 && !b.arrived && !b.front && !b.rear && !b.openF && !b.openG
    el('serve').hidden=!serve
    const message=(serve?'':hint(n)).replace(/\[(\w+)\]/g,(_,key)=>{
      const code=key==='Space'?key:'Key'+key
      if(touch && (key==='C'||key==='X'))return '<kbd>'+icon(key==='C'?'camera':'pause')+'</kbd>'
      const node=document.querySelector('[data-key="'+code+'"]')
      const tip=b.en?(tips[code]||key):(node?.textContent||node?.title||key)
      const desktop={W:'↑',S:'↓'}[key]||key
      return '<kbd>'+(touch?tip:desktop)+'</kbd>'
    })
    html('prompt',message)
    for(const [key,on] of Object.entries({KeyQ:b.signal===-1,KeyE:b.signal===1,KeyR:b.wipers,KeyF:b.openF,KeyG:b.openG,Space:b.hand,KeyB:b.reverse})) {
      document.querySelector('[data-key="'+key+'"]').classList.toggle('active',on)
    }
  }
  function sheet(type) {
    const end=type==='end',pause=type==='pause'
    const revoked=end && b.revoked
    el('sheet').classList.toggle('revoked',revoked)
    set('sheetTitle',revoked?tr('駕照已吊銷','License revoked'):end?tr('勤務結算','Shift complete'):pause?tr('勤務暫停','Shift paused'):type==='keys'?tr('操作說明','Driving guide'):tr('駕駛設定','Settings'))
    el('limitBadge').hidden=!revoked
    if(revoked)set('limitBadge',tr('事故 ','Crashes ')+tally())
    el('return').hidden=!end&&!pause
    el('close').hidden=end
    document.querySelector('#resume span').textContent=revoked?tr('重新挑戰','Try again'):end?tr('再跑一趟','Drive again'):pause?tr('繼續勤務','Resume'):tr('完成','Done')
    set('return',tr('返回主畫面','Main menu'))
    let body=''
    if(revoked) {
      body='<p class="verdict">'+tr('司機大哥，換您刷卡上車了！','Your turn to tap in as a passenger!')+'</p>'+
        '<p class="last-hit">'+subject(b.incident)+'　'+penalty(b.incident)+'</p>'
    } else if(end) {
      const grade=grades(b)
      body='<p class="score">'+grade.score+' <small>/ 100</small></p>'
      for(const [name,v] of [
        [tr('服務站數','Stops served'),b.visits.filter(v=>!v.skipped).length+' / 6'],
        [tr('準點率（前後 28 秒內）','On time (±28 s)'),grade.punctual+'%'],
        [tr('靠站精準度','Stop accuracy'),grade.accuracy+'%'],
        [tr('乘客舒適度','Comfort'),b.comfort+'%'],
        [tr('違規次數','Violations'),b.violations],
        [tr('總載客人數','Passengers'),b.total],
        [tr('票款收入','Fare revenue'),money(b.total*15)]
      ]) body+='<p class="stat">'+name+'<b>'+v+'</b></p>'
    }
    if (pause||end) {
      body+='<div class="incident-summary">'+
        (revoked?'':'<p class="stat">'+tr('事故次數','Crashes')+'<b>'+tally()+'</b></p>')+
        '<p class="stat balance">'+tr('累積罰金','Fines owed')+'<b>'+money(b.fineBalance)+'</b></p></div>'
    }
    if((pause||end) && b.tickets.length) {
      body+='<details class="tickets"><summary>'+tr('事故罰單明細','Collision tickets')+'</summary>'
      for(const t of b.tickets) body+='<p class="stat"><span>#'+pad(t.ticket)+'　'+clock(t.time,true)+'　'+subject(t)+
        '</span><b>'+penalty(t)+
        (t.surcharge?'<br>'+tr('含加罰 ','Incl. extra ')+compactMoney(t.surcharge):'')+
        '</b></p>'
      body+='</details>'
    }
    if(pause||type==='keys') {
      const list=items=>'<div class="keys">'+items.map(([keys,zh,en])=>'<div>'+keys.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+tr(zh,en)+'</div>').join('')+'</div>'
      if (matchMedia('(pointer:coarse)').matches) {
        body+='<p class="note">'+tr('左手按住金色方向鍵轉向，左右滑動可換向。右手控制油門與煞車。停穩後點「接送乘客」，車門關閉後按油門起步。點「手動」可控制車門、方向燈及手煞車。','Hold the gold arrows to steer. Slide between them to change direction. Use Gas and Brake on the right. Stop and tap Serve stop. Once the doors close, press Gas. Tap More for doors, indicators and parking brake.')+'</p>'
      } else {
        body+=list(bindings)
        body+='<p class="note">'+tr('停穩按 Enter 自動開關門。車門關好後，按 ↑ 起步。','Stop and press Enter. Once the doors close, press ↑ to depart.')+'</p>'
      }
      body+='<p class="note limit">'+tr(
        '同一趟累計 '+crashLimit+' 次事故，立即吊銷駕照。自由駕駛也計入。請留意行人與路緣。',
        'Your '+crashLimit+'th crash ends the run and revokes your license. Free drive and curb strikes count too.'
      )+'</p>'
      body+='<details><summary>'+tr('其他按鍵與事故罰金','More controls and fines')+'</summary>'+list(manual)
      body+='<p class="note">'+tr('也可用 WASD 駕駛。手動開門時，刷卡完畢後須自行關門、解除手煞車。拖曳環視，滾輪調整環車視角。','WASD also works. Close manually opened doors and release the parking brake yourself. Drag to look around and scroll to zoom in orbit view.')+'</p>'
      body+='<p class="note">'+tr(
        '撞擊時速未滿 10、10 至 29、30 以上，基本罰額分別為 '+impactCost.map(compactMoney).join('、')+'。撞到行人按最高基本罰額計。每張罰單全額累計。從第 2 張起，每多一張罰單，加罰金額就提高 '+money(fineStep)+'。',
        'Impacts under 10, from 10 to 29, and at least 30 km/h cost NT$ '+impactCost.map(n=>n.toLocaleString('en-US')).join(' / ')+'. Pedestrian hits use the highest base rate. All fines add up over the course of a run. Each ticket adds '+money(fineStep)+' to the surcharge on the next one.'
      )+'</p></details>'
    }
    if(pause) body+='<details id="preferences"><summary>'+tr('畫質、語言與駕駛設定','Graphics, language and driving')+'</summary>'
    if(pause||type==='settings') {
      const setting=(title,id,choices,idx)=>'<label class="setting">'+title+'<select id="'+id+'">'+choices.map((name,i)=>'<option '+(idx===i?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'
      body+='<label class="setting">'+tr('畫質','Graphics')+'<select id="quality">'+presets.map(p=>
        '<option value="'+p.id+'"'+(prefs.quality===p.id?' selected':'')+'>'+loc(p)+'</option>'
      ).join('')+'</select></label>'
      body+=setting(tr('語言','Language'),'locale',['繁體中文','English'],+b.en)
      body+='<label class="setting">'+tr('轉向與方向燈輔助','Steering and signals')+'<input id="assist" type="checkbox" '+(b.assist?'checked':'')+'></label>'
      body+='<label class="setting">'+tr('音效與到站廣播','Sound & announcements')+'<input id="volume" type="checkbox" '+(!prefs.muted?'checked':'')+'></label>'
      body+='<p class="note">'+tr('輔助開啟時，靠站與轉彎會自動打燈。右轉前減速至 20 km/h 以下，放開左右鍵即可輔助轉彎。','Assist signals for stops and turns. Slow below 20 km/h and release the steering keys for an assisted right turn.')+'</p>'
      body+='<p class="credit">'+tr('台語地名錄音','Taiwanese place names')+' · <a href="https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/mhigeonames/twplacename.html" target="_blank" rel="noopener">教育部、國立臺灣大學地理環境資源學系《以本土語言標注臺灣地名計畫》</a> · <a href="https://creativecommons.org/licenses/by/3.0/tw/" target="_blank" rel="noopener">CC BY 3.0 TW</a></p>'
    }
    if(pause) body+='</details><button id="drivingMode">'+tr(b.free?'切回勤務':'自由駕駛',b.free?'Resume service':'Free drive')+'</button><button id="recover">'+tr('回到車道（＋8 秒）','Return to lane (+8 s)')+'</button>'
    const expanded=el('preferences')?.open
    el('sheetBody').innerHTML=body
    if(pause && expanded) el('preferences').open=true
    if(!el('sheet').open) {
      el('sheet').showModal()
      el('sheet').scrollTop=0
    } else el('resume').focus({preventScroll:true})
  }
  return {localize,hud,sheet,tr,manual:showManual}
}
