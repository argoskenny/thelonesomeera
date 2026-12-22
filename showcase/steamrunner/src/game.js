import {sortieStep} from './airspace.js'
import {escape} from './inferno.js'
import {resetPursuit,pursuit,finale} from './pursuit.js'
import {inChannel} from './fortress.js'
import {resetFoes,stepFoes} from './foes.js'
import {Vector3} from 'three'
import {makeCourse, moveDecks, surface, clamp, mix, pressure} from './course.js'
export const STEP=1/120
const approach=(v,b,d)=>v+clamp(b-v,-d,d)
const glide=(v,b,k,dt)=>mix(v,b,1-Math.exp(-k*dt))
const near=(d,x,s,r)=>s>=d.a-r&&s<=d.b+r&&Math.abs(x-d.x)<d.w*.5+r
export function inputState(){return {forward:0,side:0,sprint:false,crouch:false,jump:false,boost:false,grapple:false,hold:false}}
export class Run{
 constructor(level=1){
   this.courses=[]
   this.select(level)
 }
 course(level){return this.courses[level]??=makeCourse(level)}
 select(level){
   this.level=level
   this.c=this.course(level)
   this.reset()
 }
 reset(){
   this.t=0;this.deaths=0;this.maxSpeed=0;this.cp=0;this.events=[]
   this.counts={};this.shots=[];this.charged=new Set()
   for(const b of this.c.blocks)delete b.last
   this.respawn()
 }
 emit(type,info={}){
   this.counts[type]=(this.counts[type]||0)+1
   this.events.push({type,...info})
 }
 respawn(){
   const c=this.c,cp=c.checkpoints[this.cp]
   for(const d of c.decks){d.crack=null;d.drop=0;d.destroyed=false}
   moveDecks(c,this.t)
   const act=Math.floor(cp.s/460)
   this.p={x:cp.x,s:cp.s,y:cp.y,yaw:0,pitch:cp.s===0?-.12:-.075,
    vx:0,vs:0,vy:0,speed:0,ground:true,deck:cp.d,height:1.79,slide:0,slideTime:0,wall:0,wallT:0,wallLock:0,coyote:.12,jumpQ:0,jumpAge:10,
    land:0,dash:0,mantle:0,charge:1,hook:null,hookAge:0,hookQ:0,hit:0,stun:0,iframes:1.35,act,dead:false,win:false,
    train:false,threat:0,hunterX:0,hunterZ:28,depart:0,free:0,grip:0}
   this.deathT=0;this.winT=0;this.nextGun=this.t+6.5;this.shots=[]
   resetFoes(this)
   this.nextCut=c.intercepts.findIndex(s=>s>cp.s+14)
   this.hunters=[0,1,2,3].map((i)=>{
    const s=cp.s-(this.level===2?31:this.cp===0?39:34)-i*5
    return {x:c.path(s).x+(i-1)*1.5,y:c.path(s).y,s,v:5,i,side:i===3,active:i!==3,air:false,age:0}
   })
   this.closest=99;this.boss=null;this.fireHint=null;this.rifts=[]
   if(this.level===3)resetPursuit(this)
 }
 finish(){
  const p=this.p
  if(p.win||p.dead)return
  p.win=true;p.hook=null;this.shots.length=0;this.final=this.t;this.winT=0;this.emit('win')
 }
 fail(why){
  if(this.p.dead||this.p.win)return
  this.why=why;this.deaths++;this.p.dead=true;this.p.hook=null;this.deathT=0
  this.emit(why==='caught'?'catch':why==='boss'?'devour':'fall',{why})
 }
 damage(reason){
   const p=this.p
   if(p.iframes>0||p.dead)return
   p.hit=1;p.stun=.65;p.iframes=1.65;p.vx*=.32;p.vs*=.41;p.vy=Math.max(p.vy,3)
   this.emit('hit',{reason})
 }
 target(){
   const p=this.p
   for(const a of this.c.anchors){
    const ds=a.s-p.s,dx=a.x-p.x
    if(ds>=-.35&&ds<=(a.rope?14:this.level===3?23:31)&&Math.hypot(dx,ds)<32&&
       (Math.cos(p.yaw)*ds+Math.sin(p.yaw)*dx)>Math.hypot(dx,ds)*.55)return a
   }
   return null
 }
 unhook(lift){
   const p=this.p
   if(!p.hook)return
   p.hook=null
   if(lift)p.vy=Math.max(5.9,p.vy)
   this.emit('release')
 }
 step(i,dt=STEP){
   const p=this.p,c=this.c
   if(p.win){this.winT+=dt;if(this.boss)finale(this,dt);else sortieStep(this,dt);return}
   this.t+=dt
   if(p.dead){
    this.deathT+=dt
    if(this.boss)finale(this,dt)
    if(this.deathT>(this.why==='boss'?1.84:this.why==='caught'?1.52:1.12)){this.respawn();this.emit('respawn')}
    return
   }
   // A successful slide carries us clear of the hydraulic jaw. Keep
   // jumping buffered outside this short protected interval.
   const under=this.boss?.phase==='under'
   if(under)i={...i,jump:false,boost:false,crouch:true,side:0,forward:1}
   const oldDeck=p.deck,oldX=oldDeck?.x
   moveDecks(c,this.t)
   if(oldDeck?.type==='lift') p.x+=oldDeck.x-oldX
   for(const k of ['wallLock','iframes','stun','jumpQ','slideTime','coyote','free','grip'])p[k]=Math.max(0,p[k]-dt)
   p.jumpAge+=dt;p.mantle=Math.max(0,p.mantle-dt*3.1);p.hit=Math.max(0,p.hit-dt*1.55)
   p.land=Math.max(0,p.land-dt*4);p.dash=Math.max(0,p.dash-dt*3.3)
   if(p.ground){p.coyote=.135;p.charge=Math.min(1,p.charge+dt*2.45)}
   else p.charge=Math.min(1,p.charge+dt*.38)
   if(i.jump)p.jumpQ=.155
   const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),dist=Math.max(1,Math.hypot(i.forward,i.side))
   const fx=(i.forward*sin+i.side*cos)/dist, fs=(i.forward*cos-i.side*sin)/dist
   // Low beams also constrain standing up after letting go of Ctrl.
   const ceiling=c.blocks.some(b=>b.type==='slide'&&near(b,p.x,p.s,.37)&&p.y+.72<b.y&&p.y+1.8>b.y)
   if(i.crouch&&p.ground&&p.slide<.12&&p.speed>4&&p.slideTime<=0){
    p.slideTime=.72;p.vs*=1.12;p.vx*=1.12;this.emit('slide')
   }
   const low=(i.crouch&&p.ground)||(ceiling&&p.height<=1.1)||p.slideTime>.15
   p.slide=glide(p.slide,low?1:0,16,dt); p.height=low?1:1.79
   // Accept a held trigger just before the ring enters range. Releasing
   // or latching cancels the buffer, so one press never catches two rings.
   if(this.level===3)p.hookQ=i.grapple?.19:i.hold?Math.max(0,p.hookQ-dt):0
   if((i.grapple||p.hookQ>0)&&!p.hook){
    const a=this.target()
    if(a){
     p.hook=new Vector3(a.x,a.y,-a.s);p.hookAge=0;p.hookQ=0;p.rope=a.rope
     if(a.coupling&&!this.charged.has(a.s)){
       this.charged.add(a.s)
       this.emit('coupling')
     }
     p.length=Math.hypot(p.x-a.x,p.y+1-a.y,p.s-a.s)
     p.vy=Math.max(5,p.vy);p.vs=Math.max(13,p.vs)
     p.ground=false;p.deck=null;p.coyote=0;this.emit('hook')
    }
   }
   if(p.jumpQ>0&&(!ceiling||!p.ground)){
     if(p.wall){
      p.vx=-p.wall*6.2;p.vy=8.25;p.vs=Math.max(13.6,p.vs)
      p.wall=0;p.wallLock=.63;p.free=.23;this.emit('kick')
     }else if(p.coyote>0||p.hook){
      this.unhook(false)
      p.vy=8.45+(p.slide>.55?.45:0);p.vs+=fs*.8;p.vx+=fx*.8;this.emit('jump')
     }
     if(p.coyote>0||p.free>.22||p.vy>=8.45){
      p.ground=false;p.deck=null;p.slideTime=0;p.jumpAge=0;p.jumpQ=0;p.coyote=0
     }
   }
   if(i.boost&&p.charge>.98&&!p.ground){
    this.unhook(false)
    p.vx=sin*23+p.vx*.15;p.vs=cos*23+p.vs*.15;p.vy=Math.max(1.65,Math.sin(p.pitch)*13,p.vy*.67)
    p.free=.19;p.dash=1;p.charge=0;p.wall=0;p.wallLock=Math.max(p.wallLock,.23)
    this.emit('dash')
   }
   const riding=oldDeck?.type==='train'
   const v=(i.sprint?12.7:8.6)*(p.stun>0?.55:1)*(low&&p.slideTime<=0?.69:1)
   const tx=fx*v,ts=fs*v+(riding?c.train:0)
   if(!p.hook&&p.free<=0){
    if(p.ground){
     const brake=p.slideTime>.08?5:48
     p.vx=approach(p.vx,tx,dt*brake)
     p.vs=approach(p.vs,ts,dt*(p.slideTime>.08?3:Math.abs(p.vs)>Math.abs(ts)&&fs*p.vs>0?17:brake))
    }else{
     p.vx=approach(p.vx,tx,(fx*p.vx<0?31:20)*dt)
     const desired=ts+(!riding&&p.train?c.train:0)
     p.vs=approach(p.vs,desired,(Math.abs(p.vs)>v&&p.vs*fs>=0?3:18)*dt)
    }
   }
   const wasWall=p.wall
   p.wall=0
   if(!p.ground&&!p.hook&&p.wallLock<=0&&p.vs>4&&p.dash===0){
    const w=c.blocks.find(b=>b.type==='wall'&&p.s<b.b&&p.s>=b.a&&near(b,p.x,p.s,this.level===3?2.56:1.65)&&p.y>b.y&&p.y<b.top)
    if(w&&p.wallT<(this.level===3?1.65:1.5)){
     p.wall=Math.sign(w.x-p.x);p.wallT+=dt
     if(!wasWall)this.emit('wall')
     p.vy=clamp(p.vy,-.65,2.45);p.vs=Math.max(14.8,p.vs)
     p.vx=p.wall*2.4
    }
   }
   p.vy-=dt*(p.wall?4.8:22.7)
   if(p.hook){
    p.hookAge+=dt
    const dx=p.hook.x-p.x,ds=-p.hook.z-p.s,dy=p.hook.y-p.y-1
    // Winch the cable in, then remove outward radial velocity as the pendulum swings.
    p.length=Math.max(6,p.length-18*dt)
    const r=Math.max(.1,Math.hypot(dx,dy,ds)),rad=(p.vs*ds+p.vx*dx+p.vy*dy)/r
    const tension=Math.max(0,(r-p.length)*45-rad*4)
    p.vx+=(dx*(tension/r+3.7)-p.vx*2.6+fx*8)*dt
    p.vs=clamp(p.vs+dt*(ds*tension/r+20),15,26)
    p.vy=clamp(p.vy+(dy*tension/r+18)*dt,-4,8.2)
    if(!p.rope&&(ds<.2||(!i.hold&&p.hookAge>.26)||p.hookAge>1.9))this.unhook(true)
   }
   if(under){
     p.jumpQ=0;p.vs=19;p.vx=approach(p.vx,0,dt*48)
     p.slideTime=.24;p.slide=1;p.height=1
   }
   const ox=p.x,os=p.s,oy=p.y,wasGround=p.ground
   p.x+=p.vx*dt;p.s+=p.vs*dt;p.y+=p.vy*dt
   if(this.boss?.boarding){
     // The gangway and gondola are enclosed on three sides. A late jump
     // must land on the deck instead of tunnelling through the cabin.
     if(p.s>escape.board+2.28){p.s=escape.board+2.28;p.vs=Math.min(p.vs,0)}
     const edge=p.s<escape.jetty?4.08:4.91
     if(Math.abs(p.x)>edge){p.x=Math.sign(p.x)*edge;p.vx=0}
   }
   const radius=.32
   let floor=-Infinity,deck=null
   for(const d of c.decks){
    if(d.destroyed||d.b<=d.a||!near(d,p.x,p.s,.24))continue
    const y=surface(d,p.s)-d.drop
    if(y<=floor)continue
    if(oy>=y-.32 || (oy>=y-1.62&&p.vy>-12&&p.jumpAge<1.36&&p.y+1.6>=y)){
      floor=y; deck=d
    }else if(p.y<y-.31&&p.y+1.78>y-2){
      if(os<=d.a-.23){p.s=d.a-.245;p.vs=0}
      else if(Math.abs(ox-d.x)>=d.w/2+.23){p.x=ox;p.vx=0}
    }
   }
   for(const b of c.blocks){
    if(!near(b,p.x,p.s,radius))continue
    if(b.type==='steam'){
     if(pressure(b,this.t)>3.08&&p.y<b.y+1.22)this.damage('steam')
     continue
    }
    if(p.y+p.height<=b.y+.02)continue
    if(b.type==='gear'&&p.y<b.top){
      this.damage('gear')
      const side=p.x<b.x?-1:1
      if(os<b.a&&Math.abs(p.x-b.x)<b.w/2+radius){
        p.vx=side*9;p.s=b.a-radius-.001;p.vs=0
      }else {p.x=b.x+side*(b.w/2+radius+.001);p.vx=0}
      continue
    }
    if(oy>=b.top-.28||(b.type==='vault'&&(i.jump||p.jumpAge<1)&&oy>=b.top-1.72&&p.vy>=-8)){
      if(b.top>floor){floor=b.top;deck=b}
      if(b.type==='vault'&&oy<b.top-.28&&p.grip<=0){
       p.mantle=1;p.grip=.4;p.vy=Math.max(p.vy,7);p.vs=Math.max(p.vs,7.8);this.emit('vault')
      }
    }else if(oy+p.height<=b.y+.02&&p.vy>0){p.y=b.y-p.height;p.vy=0}
    else if(os<=b.a-radius+.001){ p.s=b.a-radius-.001;p.vs=0 }
    else if(os>=b.b+radius-.001){ p.s=b.b+radius+.001;p.vs=0 }
    else{p.x=b.x+Math.sign(ox-b.x||1)*(b.w/2+radius+.001);p.vx=0}
   }
   p.ground=false;p.deck=null
   if(deck&&p.y<=floor+.035&&(p.vy<=0||p.y<floor-.25)){
    if(floor-oy>.32&&deck.type!=='vault'){
     p.mantle=1;p.vs=Math.max(p.vs,6.5);this.emit('climb')
    }
    if(!wasGround&&p.vy< -3){
     p.land=Math.min(1,-p.vy/14);this.emit('land',{power:p.land})
    }
    p.ground=true;p.deck=deck;p.y=floor;p.vy=0;p.wallT=0;p.wall=0
    p.train=deck.type==='train'
    if(deck.type==='break'&&deck.crack===null){deck.crack=this.t;this.emit('break')}
   }
   if(this.level===1&&Math.abs(p.s-4.95)<.88&&p.y>2&&p.x*p.x>8.7){
    // Broken rose window in the tower, modelled as two jambs.
    if(Math.abs(ox)<=3){p.x=Math.sign(ox)*2.94;p.vx=0}
    else {p.s=os;p.vs=0}
   }
   if(p.s>=934&&p.s<1266&&p.y< -3.5)p.train=false
   if(this.level===2&&inChannel(p.s,p.y)){this.fail('water');return}
   if(p.y< -10||p.s< -30){this.fail('drop');return}
   p.speed=Math.hypot(p.vx,p.vs)
   this.maxSpeed=Math.max(this.maxSpeed,p.speed)
   if(this.level!==3&&p.s>=1723&&!p.depart)p.depart=this.t+c.departure+this.charged.size
   if(p.depart&&this.t>p.depart)this.fail('ship')
   if(this.level===3&&this.boss.boarding&&p.deck?.type==='airship'&&p.s>=escape.board){
     this.boss.phase='aboard';this.emit('board');this.finish();return
   }
   if(this.level!==3&&p.s>=1838&&Math.abs(p.x)<2.9&&p.y>1.5&&p.y<8&&!p.ground&&(p.rope||p.jumpAge<1.2)){this.finish();return}
   const next=Math.min(3,Math.max(0,Math.floor(p.s/460)))
   if(next>p.act){p.act=next;this.emit('act')}
   if(p.ground&&c.checkpoints[this.cp+1]?.s<=p.s){this.cp++;this.emit('checkpoint')}
   if(this.boss)pursuit(this,dt)
   if(!this.boss||this.boss.phase==='idle')this.pursue(dt)
   stepFoes(this,dt)
 }
 clearFireLane(){
   if(this.level===1)return true
   const s=this.p.s,end=s+Math.max(this.p.vs,13)*1.8
   return !this.foes.some(f=>!f.spent&&f.s>=s-2&&f.s-f.trigger<end)
     && !this.c.intercepts.some(v=>v>s-3&&v-26<end)
     && !this.c.forks.some(f=>f.a-5<end&&f.b+3>s)
     && (s>1325||end<1292) && s<1723
 }
 pursue(dt){
   const {p,c}=this
   const cut=c.intercepts[this.nextCut],flank=this.hunters[3]
   if(cut&&p.s>cut-30){
    const x=c.path(cut).x,side=x>0?-1:1
    Object.assign(flank,{active:true,age:0,s:cut-6,x:x+side*11,from:x+side*11,y:3,v:4,cut,sideDir:side})
    this.nextCut++;this.emit('intercept',{side})
   }
   this.closest=1e4
   for(const h of this.hunters){
    if(!h.active)continue
    const ds=p.s-h.s
    h.age+=dt
    let target=(h.side&&h.age<2?4:ds>18?12.35:ds>8?10.85:9.65)-h.i*.14
    if(h.s>=934&&h.s<=1266)target+=c.train
    if(ds<0&&(!h.side||h.age>2))target=ds< -2?-6:0
    h.v=approach(h.v,target,dt*12)
    h.s+=h.v*dt
    const pos={...c.path(h.s)}
    const f=c.forks.find(q=>h.s>q.a-13&&h.s<q.b+10)
    let wanted=pos.x+(h.i===1?1.6:h.i===2?-1.6:0)
    if(f&&f.walk!==null)wanted=mix(wanted,f.walk,clamp(Math.min(h.s-f.a+13,f.b+10-h.s)/10,0,1))
    if(h.side&&h.age<3.55)wanted=c.path(h.cut).x+h.sideDir*1.86
    else if(Math.abs(ds)<11)wanted=mix(wanted,p.x,1-clamp((Math.abs(ds)-5)/6,0,1))
    const obstacle=c.blocks.find(b=>(b.type==='vault'||b.type==='gear'||b.type==='slide')&&Math.abs(b.s-h.s)<7)
    if(obstacle?.type==='gear'&&Math.abs(ds)>3)wanted=obstacle.x+(wanted<obstacle.x?-1:1)*(obstacle.w*.5+.9)
    h.x=approach(h.x,wanted,dt*(h.side?6:7.8))
    const land=c.decks.find(d=>d.b>d.a&&near(d,h.x,h.s,0)&&d.drop<.1)
    if(land)pos.y=surface(land,h.s)
    let leap=0
    if(obstacle?.type==='vault'&&Math.abs(h.x-obstacle.x)<obstacle.w/2+.2){
      const above=Math.abs(h.s-obstacle.s)<1
      leap=above?(obstacle.top-obstacle.y):Math.max(0,1-Math.pow((h.s-obstacle.s)/5,2))*1.85*clamp(Math.abs(h.v)*.17,0,1)
    }
    if(!land&&!f)leap=Math.max(leap,1.2)
    if(f&&f.walk===null&&h.s>=f.a&&h.s<=f.b){
      leap=Math.max(leap,Math.sin(Math.PI*(h.s-f.a)/(f.b-f.a))*(f.type==='hook'?4.5:1.5))
    }
    if(Math.abs(ds)<2.6&&p.ground&&p.speed<3){leap=0;pos.y=p.y}
    if(h.side&&h.age<1.65)leap=2.3*Math.sin(Math.PI*h.age/1.65)
    h.air=leap>.1;h.duck=obstacle?.type==='slide'&&h.s>=obstacle.a-1.6&&h.s<=obstacle.b+1.6
    h.y=glide(h.y,pos.y+leap,13,dt)
    const dist=Math.hypot(ds,p.x-h.x,p.y-h.y)
    if(dist<this.closest){this.closest=dist;this.nearest=h}
    const evasion=h.side&&(p.slide>.47||p.dash>.21||p.y>h.y+1.12)
    if(dist<1.8&&evasion&&h.age>1.4&&!h.stagger){
      // A successful parry costs the interceptor a stride.
      h.stagger=h.age+.91;h.v=0;this.emit('evade')
    }
    if(h.age<h.stagger)h.v=0
    if(dist<1.42&&p.iframes<=0&&!evasion&&!(h.age<h.stagger)&&(!h.side||h.age>1.82))this.fail('caught')
   }
   const dx=this.nearest.x-p.x,dz=p.s-this.nearest.s
   p.hunterX=dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw)
   p.hunterZ=dz*Math.cos(p.yaw)-dx*Math.sin(p.yaw)
   p.threat=clamp(1-this.closest/33,0,1)
   // In the fortress avoid simultaneous incompatible prompts, e.g. a low
   // electric wire and a patrol's dive-for-cover warning.
   if(this.level!==3&&p.act>=2&&p.s>953&&this.t>=this.nextGun&&p.s<1780&&this.clearFireLane()){
     const ds=p.vs*1.55
     this.shots.push({s:p.s+ds,x:p.x+clamp(p.vx,-2,2)*.6,y:c.path(p.s+ds).y,at:this.t+1.65,spent:false})
     this.emit('warning');this.nextGun=this.t+(p.act===2?6.2:7.5)
   }
   for(const q of this.shots){
    if(!q.spent&&q.at<=this.t){
     q.spent=true;this.emit('bullet',{q})
     if(Math.hypot(p.s-q.s,p.x-q.x)<2.7&&p.y<q.y+1.1&&p.slide<.6)this.damage('bullet')
    }
   }
   if(this.shots.length&&this.shots[0].at<this.t-.8)this.shots.shift()
 }
}
