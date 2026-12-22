import {escape} from './inferno.js'
import {armour} from './salvo.js'
import {Vector3} from 'three'
import {briefing,forgeBrief} from './briefing.js'
import {clamp,END} from './course.js'
export const $=s=>document.querySelector(s)
const foeNames={wasp:'虎蜂機兵',sentry:'弧光哨衛',ram:'破城鐵牛'}
const numeral=['I','II','III','IV']
const crest='<svg><use href="#wing"/></svg>'
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const two=a=>String(Math.floor(a)).padStart(2,'0')
const timer=t=>two(t/60)+':'+two(t%60)
const exact=t=>timer(t)+'.'+two((t%1)*100)
const html=(id,body)=>{const e=$(id);if(e.dataset.last!==body){e.innerHTML=body;e.dataset.last=body}}
const saveKey='meridian.options.v1'
const bestKey=[null,'meridian.best.v1','meridian.best.fortress.v1','meridian.best.inferno.v1']
function read(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
export const settings={quality:2,master:70,music:55,padSens:48,sens:48,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,muted:false,...read(saveKey,{})}
const action=(id,label,img,primary=false)=>'<button data-action="'+id+'" class="'+(primary?'primary':'')+'">'+icon(img)+label+(primary?'<i></i>':'')+'</button>'
const head=label=>'<header>'+crest+label+'</header>'
const row=(a,b)=>'<div class="row"><label>'+a+'</label><span>'+b+'</span></div>'
const key=(...keys)=>keys.map(s=>'<kbd>'+s+'</kbd>').join(' ')
const setting=(a,b,labels)=>row(a,labels.map((t,i)=>'<button data-option="'+b+'" data-value="'+i+'" class="'+(+settings[b]===i?'selected':'')+'">'+t+'</button>').join(''))
const slider=(name,id)=>'<div class="row"><label for="'+id+'">'+name+'</label><input type="range" min="0" max="100" id="'+id+'" value="'+settings[id]+'"><output>'+settings[id]+'</output></div>'
const vec=new Vector3()
function forgeGuide(g){
 const {p,c,fireHint:f}=g,s=p.s
 if(s<9)return key('W')+' ＋ '+key('Shift')+'　衝刺　　'+key('Space')+'　躍過斷口'
 if(f)return !p.ground?'':f.s-s>8?'準備跳過火線':key('Space')+'　立即起跳'
 const b=g.boss,q=b.current
 if(q?.kind==='gun')return Math.abs(p.x-q.x)<1.6?key('A','D')+'　移出橙色火線':'保持在火線外'
 if(q?.kind==='missile'){
   if(!p.ground)return p.vy<0&&p.s<q.s+q.width-3?key('左鍵')+'　空中突進':''
   return q.s-s<5.3?key('Space')+'　立即起跳':'保持衝刺，在箭紋處起跳'
 }
 if(q?.kind==='laser')return '按住 '+key('Ctrl')+'　滑過光束'
 if(b.phase==='under')return ''
 if(b.phase==='exit')return b.boarding?'沿綠燈登上曙光號':'衝過逃生出口'
 if(b.phase==='block')return s<escape.jaw-10?'準備從饕餮身下滑過':'按住 '+key('Ctrl')+'　滑鏟穿過巨顎'
 if(b.active)return ''
 if(s>1122&&s<1149&&!p.wall)return key('右鍵')+'　空中接鉤'
 const wall=c.forks.find(f=>f.type==='wall'&&s>f.a-19&&s<f.b)
 if(wall){
   if(p.wall)return wall.b-s<9?key('Space')+'　蹬牆跳　　'+(wall.a===1116?key('右鍵')+'　接鉤':key('左鍵')+'　突進'):'沿牆衝刺'
   if(!p.ground&&s>wall.b-8)return p.dash?'':key('左鍵')+'　空中突進'
   return '貼近'+(wall.side>0?'左':'右')+'牆按 '+key('Space')+' 走壁'
 }
 if(c.forks.some(f=>f.type==='hook'&&s>f.a-17&&s<f.a+11))return g.target()?'按住 '+key('右鍵')+' 擺盪':'靠近斷口，瞄準金環'
 if(c.boosts.some(o=>s>o.a-13&&s<o.b)){
   if(!p.ground)return p.dash?'':key('左鍵')+'　空中突進'
   return key('Space')+'　起跳　　'+key('左鍵')+'　空中突進'
 }
 const obstacle=c.blocks.find(b=>s>b.a-14&&s<b.b+.35)
 if(obstacle?.type==='slide')return '按住 '+key('Ctrl')+'　滑鏟過樑'
 if(obstacle?.type==='vault')return key('Space')+'　跳躍翻越'
 if(p.deck?.type==='break')return '橋面崩塌，持續衝刺'
 if(p.deck&&p.deck.b-s<11&&!c.decks.some(d=>Math.abs(d.a-p.deck.b)<1&&d!==p.deck))return key('Space')+'　起跳'
 return ''
}
function guide(g){
 const p=g.p,s=p.s,storm=g.level===2
 if(p.dead||p.win)return ''
 if(Math.cos(p.yaw)<-.18)return '轉身，朝紅色布條前進'
 if(p.hook)return '擺盪中　放開右鍵騰空'
 if(g.foeHint){
   if(g.foeHint==='wasp')return key('Space')+'　跳過電索'
   if(g.foeHint==='ram')return key('A','D')+'　側移'
   return key('Ctrl')+'　按住滑鏟'
 }
 if(g.level===3)return forgeGuide(g)
 if(storm){
   if(s<8)return key('W')+' ＋ '+key('Shift')+'　衝刺　　'+key('Space')+'　躍下水閘'
   if((s>279&&s<304)||(s>771&&s<797)){
     if(!p.ground)return p.dash?'':key('左鍵')+'　空中突進'
     return key('Space')+'　起跳　　'+key('左鍵')+'　空中突進'
   }
   if(s>1797&&s<1817)return key('Space')+'　先跳上最後一段斜坡'
 }
 if(!storm&&(s>822&&s<838||s>1661&&s<1676)&&!p.ground&&!p.wall&&g.target())return key('右鍵')+'　接鉤索或突進'
 if(p.wall)return key('Space')+'　蹬牆跳　　'+key('左鍵')+'　突進'
 if(s<6)return key('W')+' ＋ '+key('Shift')+'　衝刺　　'+key('Space')+'　躍出鐘樓'
 if(s>1807)return key('Space')+'　跳出平台　　'+key('右鍵')+'　抓住吊索'
 if(s>(storm?1277:1281)&&s<1326)return '對準金環，按住 '+key('右鍵')+' 飛越峽谷'
 if(s>911&&s<934)return key('Space')+'　跳上列車'
 if(s>1244&&s<1266)return key('Space')+'　跳離車頂'
 const fork=g.c.forks.find(f=>s>f.a-23&&s<f.b)
 if(fork&&(s<fork.a+3||p.ground)){
   const alt=fork.side<0?'左側':'右側'
   if(Math.abs(p.x-fork.walk)<1.9)return '沿棧橋通過'
   const jump=fork.type==='wall'?'貼近'+(fork.side>0?'左':'右')+'牆按 '+key('Space')+' 走壁':'按住 '+key('右鍵')+(storm?' 擺盪充電':' 擺盪')
   return jump+'　或走'+alt+'棧橋'
 }
 const b=g.c.blocks.find(o=>s>o.a-(o.train?25:17)&&s<o.b+.4&&Math.abs(o.x-p.x)<o.w*.5+1.1)
 if(b?.type==='slide')return '按住 '+key('Ctrl')+'　滑鏟過樑'
 if(b?.type==='gear')return key('A','D')+'　繞過齒輪'
 if(b?.type==='steam')return '避開蒸汽噴口'
 if(b?.type==='vault')return key('Space')+'　跳躍翻越'
 if(p.deck&&p.deck.b-s<10&&p.deck.type!=='train'&&p.deck.type!=='break'&&!g.c.decks.some(d=>Math.abs(d.a-p.deck.b)<1&&d!==p.deck))return key('Space')+'　起跳'
 if(!storm&&s>42&&s<67&&!p.ground&&!p.dash)return key('左鍵')+'　空中突進'
 if(p.deck?.type==='break')return '橋面崩塌，持續衝刺'
 return ''
}
export function createUI(game,view,audio,command,pad){
 const best=bestKey.map(k=>k&&read(k,null))
 let record=false,note=0,actUntil=0,notice='',until=0
 const shell=$('#shell'),panel=$('#main'),hud=$('#hud')
 const hint=document.createElement('div')
 hint.id='padHint';shell.append(hint)
 const labels=()=>pad.ps?['×','○','L1','L2','R2','Options']:['A','B','LB','LT','RT','Menu']
 function guideText(){
   const text=guide(game)
   if(!pad.active)return text
   const [a,b,l,lt,rt]=labels()
   return text.replace(key('A','D'),key('左搖桿')).replace(key('W'),key('左搖桿')).replace('Shift',l).replace('Space',a).replace('Ctrl',b).replace('右鍵',lt).replace('左鍵',rt)
 }
 let deviceKey=''
 function device(page){
   const id=[page,pad.active,pad.connected,pad.ps].join()
   if(id===deviceKey)return
   deviceKey=id
   if(page==='controls'||page==='fortress'||page==='inferno')menu(page,panel.querySelector('.back').dataset.action)
   const [a,b]=labels()
   hint.hidden=!pad.connected||!['home','pause','result','fortress','inferno'].includes(page)
   hint.textContent=pad.active?'手把　↑ ↓ 選擇　'+a+' 確認　'+b+' 返回':'手把已連線'
 }
 function volume(){
   $('#mute').classList.toggle('off',settings.muted||!settings.master)
   $('#mute').title=settings.muted?'開啟音效':'靜音'
   audio.setVolume(settings.muted?0:settings.master/100,settings.music/100)
   write(saveKey,settings)
 }
 volume()
 function book(){
   const n=game.level
   record=!best[n]||game.final<best[n]
   if(record){best[n]=game.final;write(bestKey[n],best[n])}
 }
 function padControls(){
  const [a,b,l,lt,rt,start]=labels()
  return row('移動與轉向',key('左搖桿','右搖桿'))+row('按住衝刺',key(l)+' 或 '+key('L3'))+
   row('跳躍、翻越與攀爬',key(a))+row('按住滑鏟',key(b))+row('貼牆跳躍，再按一次蹬牆',key(a))+
   row('瞄準金環，按住擺盪',key(lt))+row('空中突進，落地回壓',key(rt))+row('暫停與繼續',key(start))
 }
 function menu(page,from='home'){
   const live=page==='play'
   shell.hidden=live;hud.hidden=!live
   if(live)return
   const main=page==='home',storm=game.level===2,fire=game.level===3,preview=page==='fortress'||page==='inferno'
   shell.classList.toggle('forge',fire)
   $('#record').innerHTML=(main||preview)?[1,2,3].filter(n=>best[n]&&(!preview||n===game.level)).map(n=>'<span>第'+'一二三'[n-1]+'關最佳 <b>'+exact(best[n])+'</b></span>').join(''):''
   shell.classList.toggle('panel',!main&&!preview)
   shell.classList.toggle('preview',preview)
   const help=action('controls','操作說明','keys'),config=action('options','遊戲設定','config')
   const home=action('home','返回主選單','home')
   const back='<button class="back" data-action="'+from+'">'+icon('back')+'返回</button>'
   const restart=action('start','重新開始','redo')
   const wrap=t=>'<section class="sheet">'+t+'</section>'
   const nav=t=>'<div class="menu">'+t+'</div>'
   let body=''
   const second=action('fortress','<small>第二關</small>潮汐要塞','bolt')
   const third=action('inferno','<small>第三關</small>熔爐禁區','forge')
   if(preview)body=wrap((fire?forgeBrief:briefing)(key,pad.active,labels())+nav(action('start',fire?'闖入熔爐':'進入要塞','play',true))+'<button class="back" data-action="home">'+icon('back')+'返回主選單</button>')
   if(main)body='<div class="identity"><div class="crest">'+crest+'</div><h1>STEAMRUNNER</h1><div class="subtitle">霧都獵影</div></div>'+'<div class="chapters">'+nav(action('start','<small>第一關</small>開始逃亡','play',true)+second+third+help+config)+'</div>'
   if(page==='controls')body=wrap(head('機械忍者')+'<h2>操作說明</h2><p>'+(fire?'走壁末端蹬出接鉤索。飛彈炸斷橋面後起跳，橫移避開機槍，滑過光束與巨顎。機槍和光束每輪最多扣一格護甲，三格耗盡就會被擊倒。':storm?'跳過藍色電索、滑過紅色光束、側移躲開鐵牛。用鉤索接上藍心金環為繫纜充電，每處可多爭取 1 秒。':'帝國密鑰已到手。沿著黃銅箭紋與紅布前進，在曙光號離港前抓住吊索。遇到獵兵，跳過或滑鏟穿越。')+'</p>'+
    (pad.active?padControls():row('移動與轉向',key('W','A','S','D','滑鼠'))+row('衝刺',key('Shift'))+row('跳躍、翻越與攀爬',key('Space'))+
    row('滑鏟',key('Ctrl')+' 或 '+key('C'))+row('貼牆跳躍，再按一次蹬牆',key('Space'))+row('瞄準金環，按住擺盪',key('右鍵'))+row('空中突進，落地回壓',key('左鍵'))+
    row('暫停、全螢幕',key('Esc','F')))+back)
   if(page==='options')body=wrap(head('機械調校')+'<h2>遊戲設定</h2>'+setting('畫面品質','quality',['低','中','高'])+setting('降低鏡頭晃動','reduced',['關','開'])+
    slider('滑鼠靈敏度','sens')+slider('手把靈敏度','padSens')+slider('主音量','master')+slider('音樂音量','music')+'<p>依畫面負載自動調整解析度。手腕壓力表顯示突進能量。</p>'+back)
   if(page==='pause')body=wrap('<div class="pause">'+head(game.c.title+'　／　'+game.c.acts[game.p.act])+'<h2>已暫停</h2>'+nav(action('resume','繼續逃亡','play',true)+help+config+action('retry','回到檢查點','redo')+restart+home)+'</div>')
   if(page==='result'){
    const t=game.final,score=t+game.deaths*4,grade=score<143?'S':score<185?'A':score<248?'B':'C'
    body=wrap('<div class="results">'+head((fire?'第三關':storm?'第二關':'第一關')+'　／　'+game.c.title)+'<h2>'+(fire?'逃出生天':storm?'突破封鎖':'逃出霧都')+'</h2><div class="medal"><b>'+grade+'</b><span>跑酷評級<br><small>'+(record?'刷新個人紀錄':fire?'曙光號已撤離熔爐':storm?'曙光號已脫離風暴':'帝國密鑰已送達')+'</small></span></div>'+
    row('完成時間','<b>'+exact(t)+'</b>')+row('最高速度','<b>'+(game.maxSpeed*3.6).toFixed(1)+' km/h</b>')+
    row('死亡次數','<b>'+game.deaths+'</b>')+row('個人最佳','<b>'+exact(best[game.level])+'</b>')+
    (fire?row('跨越斷橋','<b>'+(game.counts.gapClear||0)+' 次</b>')+row('閃避機槍與光束','<b>'+((game.counts.dodgeGun||0)+(game.counts.dodgeBeam||0))+' 次</b>'):storm?row('閃避新敵人','<b>'+(game.counts.dodge||0)+' 次</b>')+row('繫纜充電','<b>'+game.charged.size+' / 3</b>'):'')+
    nav((fire?'':storm?action('inferno','挑戰第三關','forge',true):action('fortress','挑戰第二關','bolt',true))+action('start','再跑一次','redo',fire)+home)+'</div>')
   }
   panel.innerHTML=body
   panel.scrollTop=0
 }
 function event(e){
   if(e.type==='act'){actUntil=game.t+2.7;note=0}
   if(e.type==='start'){actUntil=game.t+2.3;until=0;note=0}
   if(e.type==='respawn'){note=0;until=0;actUntil=0}
   if(e.type==='checkpoint')note=game.t+1.5
   if(e.type==='intercept'){notice=(e.side<0?'左':'右')+'側獵兵攔截　滑鏟閃避';until=game.t+2.6}
   if(e.type==='hit'){notice=({gun:'機槍命中　護甲受損',laser:'光束命中　護甲受損',burn:'熔焰灼傷',bullet:'中彈　加速撤離',steam:'蒸汽灼傷',wasp:'碰到電索',sentry:'遭弧光擊中',ram:'遭鐵牛撞擊'})[e.reason]||'撞上齒輪';until=game.t+1.2}
   if(e.type==='coupling'){notice='繫纜充電　'+game.charged.size+' / 3　登船時間 +1 秒';until=game.t+1.7}
 }
 function refresh(){
   const p=game.p,t=game.t,{acts,lines}=game.c
   const active=!p.dead&&!p.win
   html('#act','<b>'+numeral[p.act]+'</b>'+acts[p.act])
   $('.track i').style.width=clamp(p.s/END*100,0,100)+'%'
   html('#clock',timer(t)+'<small>.'+two(t%1*100)+'</small>')
   html('#vel',Math.round(p.speed*3.6)+'<small>km/h</small>')
   $('#cursor').hidden=!active
   const target=game.target(),marker=$('#mark')
   marker.hidden=true
   if(active&&target&&!p.hook){
    marker.classList.toggle('charged',target.coupling&&!game.charged.has(target.s))
    vec.set(target.x,target.y,-target.s).project(view.cam)
    if(vec.z<1&&vec.z>0){
     marker.hidden=false;marker.style.left=50*(vec.x+1)+'%';marker.style.top=50*(1-vec.y)+'%'
    }
   }
   const a=$('#announce')
   const warning=game.shots[0]
   let msg=''
   if(t<until)msg=notice
   if(warning&&!warning.spent)msg='巡邏艇鎖定　閃開紅圈或滑鏟'
   if(game.foeHint)msg=foeNames[game.foeHint]
   if(p.depart)msg=(msg?msg+'　／　':'離港倒數　')+Math.max(0,p.depart-t).toFixed(1)+' 秒'
   const b=game.boss,attack=b?.current
   const duel=active&&!!b?.active&&b.phase!=='under'
   hud.classList.toggle('duel',duel)
   hud.classList.toggle('departing',p.win)
   $('#armour').hidden=!duel
   if(duel){
     html('#armour','護甲　<b>'+'◆'.repeat(armour-b.damage)+'</b>'+'◇'.repeat(b.damage))
     if(b.phase==='face')msg='爐心守衛　／　饕餮'
     if(b.phase==='block')msg='巨顎封鎖'
     if(attack&&!attack.hit)msg=({missile:attack.fired?'橋面斷裂':'飛彈鎖定',gun:attack.fired?'機槍掃射':'機槍鎖定',laser:attack.fired?'光束橫掃':'光束蓄能'})[attack.kind]
   }
   if(game.fireHint)msg='管線引爆'
   $('#alert').dataset.type=attack?.kind||''
   if(!active)msg=''
   $('#alert').classList.toggle('electric',game.foeHint==='wasp')
   html('#alert',msg)
   // Leave the centre clear when an airborne handoff or a counter is due.
   const clear=game.level===3&&!!(target||p.hook||p.wall||msg)
   a.style.transitionDuration=clear?'.08s':'.4s'
   a.style.opacity=active&&!msg&&!clear&&(actUntil>t||note>t)?'1':'0'
   if(actUntil>t){
    html('#announce span','—　'+numeral[p.act]+'　—');html('#announce strong',acts[p.act]);html('#announce small',lines[p.act])
   }else if(note>t){
    html('#announce span','◆');html('#announce strong','');html('#announce small','通過檢查點')
   }
   html('#prompt',guideText())
   $('#danger').hidden=game.closest>14||!active||game.boss?.active===true
   html('#danger span','獵兵　'+Math.ceil(game.closest)+' m')
   html('#cut',p.dead?(game.why==='overload'?'護甲破裂':game.why==='boss'?'遭饕餮吞噬':game.why==='caught'?'遭獵兵捕獲':game.why==='ship'?'飛行船已離港':game.why==='water'?'落入水道':'墜入深淵'):p.win?(game.level===3?(game.winT>5.95?'曙光號　／　撤離成功':game.winT<1.42?'已登上曙光號':''):game.winT<.88?'已抓住曙光號吊索':game.winT<3.22?'':game.winT<4.61?'敵方巡邏艇已擊落':game.level===2?'突破封鎖':'密鑰已送達'):'')
 }
 panel.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return
   const k=b.dataset.option
   if(k){
     settings[k]=+b.dataset.value
     if(k==='quality')view.changeQuality()
     b.parentElement.querySelectorAll('button').forEach(el=>el.classList.toggle('selected',el===b))
     volume();audio.play('ui')
   }else command(b.dataset.action)
 })
 panel.addEventListener('input',e=>{
   settings[e.target.id]=Number(e.target.value)
   if(e.target.id==='master')settings.muted=false
   e.target.nextElementSibling.textContent=e.target.value;volume()
 })
 $('#mute').addEventListener('click',()=>{settings.muted=!settings.muted;volume();command('ui')})
 $('#full').addEventListener('click',()=>command('full'))
 return {menu,event,refresh,book,device}
}
