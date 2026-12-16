import {suspension} from './stance.js'
// Fixed-step combat. Coordinates are in arena space; damage is expressed in armour points.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const unit=(x,z)=>{const n=Math.hypot(x,z)||1;return [x/n,z/n]}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const move=(name,duration,damage,range,travel,force,cool=0,flags={})=>({name,duration,damage,range,travel,force,cool,beats:[.45],...flags})
export const kits=[
 {name:'天穹巨神',title:'TAIPEI 101',type:'高速型',hp:1050,speed:6.5,
  light1:move('斜月',.62,44,5.8,1.05,1.3),
  light2:move('回鋒',.58,48,5.7,1.25,1.4),
  light3:move('破空',.89,76,6.1,1.6,7),
  heavy:move('斷層斬',1.48,122,6.6,2,11,0,{down:true}),
  special1:move('逐光突刺',.96,91,6,7.8,7,4.3,{desc:'高速突進，穿越中距離'}),
  special2:move('天際脈衝',1.34,101,24,0,6,7.5,{beam:true,desc:'掌心發射遠程光束'}),
  special3:move('八方輪斬',1.62,54,6.9,2.2,10,8.5,{beats:[.31,.48,.65],area:true,down:true,desc:'旋身橫掃，連斬三次'}),
  ult:move('天穹裂界',2.55,308,28,2.5,16,0,{beam:true,armour:true,down:true,desc:'塔尖聚能，全線貫穿'})},
 {name:'大地巨神',title:'TAIPEI DOME',type:'重裝型',hp:1220,speed:4.8,attackScale:.9,
  light1:move('鋼拳',.77,59,5.25,1.15,1.6),
  light2:move('鉤拳',.79,65,5.35,1.4,1.6),
  light3:move('崩山',1.04,88,5.6,1.4,8),
  heavy:move('隕石重錘',1.73,152,5.6,2.2,13,0,{down:true,armour:true}),
  special1:move('巨壁衝鋒',1.28,118,5.4,8.4,12,5.4,{armour:true,down:true,desc:'霸體衝撞，擊倒對手'}),
  special2:move('震地波',1.83,126,11,0,9,7.4,{area:true,down:true,desc:'重捶地表，範圍震波'}),
  special3:move('擎天摔',2.04,164,4.9,1.5,10,8.2,{grab:true,beats:[.37,.68],down:true,desc:'近身抓取，無視格擋'}),
  ult:move('地殼終焉',2.78,348,15,4,18,0,{area:true,armour:true,down:true,desc:'引爆地脈，大範圍重創'})}
]
export const skills=['special1','special2','special3','ult']
export const step=1/120
function actor(i) {
 return {id:i,kit:kits[i],x:i?-7.8:7.8,y:0,z:0,vx:0,vz:0,fx:i?1:-1,fz:0,yaw:i?Math.PI/2:-Math.PI/2,
 shock:0,shockV:0,rock:0,rockV:0,stagger:0,staggerV:0,
 hp:kits[i].hp,charge:8,guard:100,action:'idle',t:0,duration:0,phase:0,walk:0,speed:0,strafe:0,
 cd:{special1:0,special2:0,special3:0,dodge:0},queue:null,combo:0,comboTime:0,damage:0,hits:0,inv:0,
 transform:1,brain:{think:0,guard:0,x:0,z:0},flash:0,lagHP:1,hitCount:0,guardLock:0}
}
export function match(player=0,difficulty=1,random=Math.random){
 return {actors:[actor(0),actor(1)],player,difficulty,random,events:[],clock:99,time:0,stop:0,winner:null,finalTime:0}
}
function event(g,type,a,b,data={}){g.events.push({type,i:a.id,j:b?.id,action:a.action,...data})}
function begin(a,k,d=0){
 if(k!=='loss')a.slammed=false
 a.landed=a.striding=false;a.t=a.phase=a.hitCount=0;a.action=k;a.duration=d;a.connected=false
}
function steer(a,b,dt) {
 const [dx,dz]=unit(b.x-a.x,b.z-a.z)
 if(!a.kit[a.action] || a.phase<.22){a.fx=dx;a.fz=dz}
 const target=Math.atan2(a.fx,a.fz)
 a.yaw+=Math.atan2(Math.sin(target-a.yaw),Math.cos(target-a.yaw))*(1-Math.exp(-dt*14))
}
function brain(g,a,b,dt) {
 const r=g.random,c=a.brain,d=dist(a,b),lv=g.difficulty
 c.think-=dt;c.guard-=dt
 let press
 if(c.think<=0) {
  const reckless=a.hp/a.kit.hp<b.hp/b.kit.hp-.18||g.clock<16
  const m=b.kit[b.action],threat=m&&b.phase<.45&&d<m.range+m.travel+.5
  c.think=(.23+r()*.22)*[1.64,1.06,.62][lv]
  c.guard=0;c.z=clamp((b.z-a.z)*.48,-.86,.86);c.x=0
  if(threat&&r()<[.22,.46,.78][lv]) {
   if((m.grab||b.action==='ult'||r()<.31)&&!a.cd.dodge) {
    press='dodge';c.x=-a.fx;c.z=r()>.5?1:-1
   }else c.guard=c.think+.24
  } else if (a.charge>=100&&d<a.kit.ult.range+1&&r()<.69)press='ult'
  else if (a.id && b.action==='guard'&&d<6&&!a.cd.special3)press='special3'
  else if (d> (a.id?5.05:5.9)){
    if (!a.cd.special1&&d<12.2&&r()<.48) press='special1'
    else if(!a.cd.special2&&d<a.kit.special2.range-.4&&r()<.64)press='special2'
    else {c.x=a.fx*(reckless||a.id?1:.85);if (r()<.16)c.z+=r()>.5?.6:-.6}
  } else if (r()<[.38,.225,.1][lv]&&!reckless&&b.action!=='down') {
   if(r()<.48)c.guard=.42
   else {c.x=-a.fx;c.z=r()-.5;if(!a.cd.dodge&&r()<.5)press='dodge'}
  } else if (b.action!=='down'&&b.action!=='rise'&&!b.held) {
   const choose=r()
   if (choose<.18&&!a.cd.special3&&d<a.kit.special3.range+1)press='special3'
   else if (choose<.28&&!a.cd.special2)press='special2'
   else if (choose<.50 || b.action==='guard')press='heavy'
   else if (choose<.92||reckless)press='light'
  }else c.x=a.id?.5*a.fx:-.65*a.fx
 }
 return {x:c.x,z:c.z,guard:c.guard>0,press}
}
function start(g,a,b,input){
 const free=['idle','move','guard'].includes(a.action)
 const chain=a.action.startsWith('light')&&a.phase>.60&&a.connected
 const cmd=a.queue?.cmd
 if(!free&&!(chain&&cmd))return
 if(cmd==='dodge'&&!a.cd.dodge){
  const v=Math.hypot(input.x||0,input.z||0)>.15?unit(input.x||0,input.z||0):[-a.fx,-a.fz]
  a.dash=v;a.cd.dodge=a.id?1.75:1.28;begin(a,'dodge',a.id?.69:.55);a.inv=a.duration*.73
  event(g,'dodge',a,b);a.queue=null;return
 }
 if(free&&input.guard&&a.guardLock<=0){
  if(a.action!=='guard')begin(a,'guard');return
 }
 if(cmd&&cmd!=='dodge'){
  const attack=cmd==='light'?(chain&&a.action!=='light3'?'light'+(+a.action.at(-1)+1):'light1'):cmd
  const m=a.kit[attack]
  if(m&&m.damage&&!a.cd[attack]&&(attack!=='ult'||a.charge>=100)) {
   a.queue=null;begin(a,attack,m.duration)
   if(m.cool)a.cd[attack]=m.cool
   if(attack==='ult')a.charge=0
   a.vx*=.3;a.vz*=.3
   event(g,'attack',a,b);return
  }
 }
 if(free){
  const k=Math.hypot(input.x||0,input.z||0)>.14?'move':'idle'
  if(k!==a.action)begin(a,k)
 }
}
function advance(g,a,b,u,dt){
 for(const k in a.cd)a.cd[k]=Math.max(0,a.cd[k]-dt)
 a.comboTime-=dt;if(a.comboTime<=0)a.combo=0
 a.inv-=dt;a.guardLock-=dt;a.flash=Math.max(0,a.flash-dt)
 a.lagHP=Math.max(a.hp/a.kit.hp,a.lagHP-dt*.23)
 if(a.action!=='guard'&&a.guardLock<=0)a.guard=Math.min(100,a.guard+dt*14)
 if(a.queue&&(a.queue.ttl-=dt)<0)a.queue=null
 if(u.press)a.queue={cmd:u.press,ttl:u.press==='ult'?.48:.32}
 if(u.light&&(!a.queue||a.cd[a.queue.cmd]>.32||a.queue.cmd==='ult'&&a.charge<100))a.queue={cmd:'light',ttl:.08}
 if(a.held)return
 a.t+=dt
 if(a.duration>0&&a.t>=a.duration) {
   if(a.action==='down'){begin(a,'rise',.72);a.inv=.6}
   else begin(a,'idle')
 }
 a.phase=a.duration?Math.min(1,a.t/a.duration):Math.min(1,a.t*4)
 steer(a,b,dt)
 start(g,a,b,u)
 let moveX=0,moveZ=0
 const m=a.kit[a.action]
 if(a.action==='move'){
  const [x,z]=unit(u.x||0,u.z||0);const speed=a.kit.speed*(x*a.fx+z*a.fz<-.2?.73:1)
  moveX=x*speed;moveZ=z*speed
 }
 let friction=['hit','down'].includes(a.action)?3.97:a.id?6.34:8.65
 const damping=1-Math.exp(-friction*dt)
 a.vx+=(moveX-a.vx)*damping;a.vz+=(moveZ-a.vz)*damping
 a.x+=a.vx*dt;a.z+=a.vz*dt
 const amt=Math.hypot(a.vx,a.vz)/a.kit.speed
 a.speed=clamp((a.vx*a.fx+a.vz*a.fz)/a.kit.speed,-1,1)
 a.strafe=clamp((a.vx*a.fz-a.vz*a.fx)/a.kit.speed,-1,1)
 if(a.action==='move'||a.action==='idle')a.walk+=amt*dt*Math.PI/(a.id?.483:.365)
 const travel=(f,t)=>ease((a.phase-f)/(t-f))-ease((a.phase-dt/a.duration-f)/(t-f))
 if(a.action==='dodge'){
  const h=travel(.01,.89)*(a.id?3.55:4.65)
  a.x+=a.dash[0]*h;a.z+=a.dash[1]*h
 }else if(m){
  const h=Math.max(0,Math.min(dist(a,b)-4.68,m.travel*travel(a.action==='special1'?.112:.176,.459)))
  a.x+=a.fx*h;a.z+=a.fz*h
  if(m.grab&&b.held){
   const p=a.phase
   // Match the rising waist to the path of the heavy rig's forearms.
   // Keep the initial separation through the catch, then cast out at release.
   const lift=ease((p-.37)/.177),drop=ease((p-.548)/.132)
   const arc=lift*(1-drop)
   b.y=5.67*arc
   b.phase=clamp((p-.37)/.31,0,1)
   const reach=b.catchDistance+(4.67-b.catchDistance)*lift-1.47*arc
   const align=ease((p-.37)/.084)
   b.x=a.x+(b.catchX+(a.fx*reach-b.catchX)*align)
   b.z=a.z+(b.catchZ+(a.fz*reach-b.catchZ)*align)
  }
 }
}
function hit(g,a,b){
 const m=a.kit[a.action]
 if(a.hp===0||!m||a.phase<m.beats[a.hitCount]||a.hitCount>=m.beats.length||a.held)return
 const n=a.hitCount++,last=n===m.beats.length-1
 if(m.grab&&n===1&&!b.held)return
 event(g,'strike',a,b,{n})
 const d=dist(a,b),aim=((b.x-a.x)*a.fx+(b.z-a.z)*a.fz)/Math.max(d,.001)
 if(!b.held&&(b.inv>0||b.action==='down'||d>m.range||(!m.area&&aim<(m.beam?.973:.58))))return
 if(m.grab&&!n) {
   if(b.action==='ult')return
   b.catchX=b.x-a.x;b.catchZ=b.z-a.z;b.catchDistance=d
   b.held=true;begin(b,'hit',.5);b.vx=b.vz=0;event(g,'grab',a,b);return
 }
 if(b.held){b.held=false;b.y=0}
 const guarding=b.action==='guard'&&!m.grab,superMove=a.action==='ult'
 if(guarding&&b.t<.16&&!superMove){
  begin(a,'hit',.69);a.vx=-a.fx*5;a.vz=-a.fz*5
  b.charge=Math.min(100,b.charge+18);b.guard=Math.min(100,b.guard+12);g.stop=.115
  event(g,'parry',b,a);return
 }
 const counter=b.kit[b.action]&&b.phase<.44
 if(guarding)b.guard-=m.damage*(b.id?.33:.43)
 const broken=guarding&&b.guard<=0,blocked=guarding&&!broken
 if(broken){b.guard=0;b.guardLock=1.18}
 const dmg=Math.min(b.hp,Math.round(m.damage*(a.kit.attackScale??1)*(blocked?(superMove?.36:b.id?.08:.13):counter?1.15:1)*(a.id===g.player?1:[.64,.92,1.09][g.difficulty])*(a.combo>3?.8:1)))
 const armoured=b.kit[b.action]?.armour&&b.phase<.6&&!superMove&&!m.grab
 b.hp=Math.max(0,b.hp-dmg);b.flash=.19
 if(!superMove)a.charge=Math.min(100,a.charge+dmg*.117+1.4)
 b.charge=Math.min(100,b.charge+dmg*.102+1.65)
 a.damage+=dmg;a.connected=true
 if(!blocked){a.combo++;a.comboTime=1.45;a.hits++}
 const knock=(last?m.force:1.1)*(blocked?.36:armoured?.1:1)
 b.vx=a.fx*knock;b.vz=a.fz*knock
 if(!blocked&&!armoured) {
  if(m.down&&last||b.hp<=0){begin(b,'down',1.08);b.inv=1.05;b.slammed=!!m.grab}
  else begin(b,'hit',broken?.94:!last?.42:a.action.startsWith('light')?.43:.58)
 }
 const power=superMove?3:m.force>=8&&last?2:1
 b.staggerV+=(blocked?1.6:armoured?2.42:4.5)*power*(b.id?.82:1)
 a.staggerV+=(blocked?3.31:1.28)*power
 b.shockV+=power*(blocked?1.6:2.38)
 a.shockV+=power*.85
 g.stop=blocked?.055:power===3?.19:power===2?.114:.072
 event(g,'impact',a,b,{power,dmg,blocked,broken,counter:!!counter&&!armoured&&!blocked})
}
export function tick(g,u={},dt=step){
 if(g.winner!==null){g.finalTime+=dt;for(const a of g.actors){a.phase=clamp(g.finalTime/(a.action==='win'?2.1:1.25),0,1);a.flash=Math.max(0,a.flash-dt);suspension(g,a,dt)}return}
 if(g.stop>0){
  g.stop-=dt;if(u.press)g.actors[g.player].queue={cmd:u.press,ttl:.34};return
 }
 g.clock=Math.max(0,g.clock-dt);g.time+=dt
 const [a,b]=g.actors,ai=1-g.player,control=brain(g,g.actors[ai],g.actors[g.player],dt)
 advance(g,a,b,g.player?control:u,dt);advance(g,b,a,g.player?u:control,dt)
 for(const f of g.actors){f.x=clamp(f.x,-13,13);f.z=clamp(f.z,-3.8,3.8)}
 if(!a.held&&!b.held){
  // Lane separation prevents unintended cross-through and camera reversals.
  const min=Math.sqrt(Math.max(0,4.59**2-(a.z-b.z)**2))
  const overlap=Math.max(2.91,min)-(a.x-b.x)
  if(overlap>0){
   const left=clamp(b.x-overlap*.5,-13,13-Math.max(2.91,min))
   b.x=left;a.x=left+Math.max(2.91,min)
  }
 }
 for(const actor of g.actors)suspension(g,actor,dt)
 // On a coincident frame resolve the more advanced startup first.
 const startA=a.t-(a.kit[a.action]?.beats?.[a.hitCount]??1)*a.duration
 const startB=b.t-(b.kit[b.action]?.beats?.[b.hitCount]??1)*b.duration
 if(startA>=startB){hit(g,a,b);hit(g,b,a)}else{hit(g,b,a);hit(g,a,b)}
 if(g.clock<=0||!a.hp||!b.hp){
  g.winner=a.hp/a.kit.hp===b.hp/b.kit.hp?-1:a.hp/a.kit.hp>b.hp/b.kit.hp?0:1
  for(const f of g.actors){f.held=false;f.y=0;begin(f,g.winner===-1?'idle':f.id===g.winner?'win':'loss')}
  event(g,'end',a,b)
 }
}
