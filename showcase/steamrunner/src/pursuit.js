import {clamp,mix,surface} from './course.js'
import {prepare,engage} from './salvo.js'
import {escape} from './inferno.js'
// The guardian waits in the far end of the hall, inside the fog. Only
// its movement and the alert are gated by crossing the last low beam.
const lair=1458, alarmLine=1280
const unit=t=>clamp(t,0,1)
const ease=t=>{const f=unit(t);return f*f*(3-2*f)}
function plume(g,s,x,y,size){
 g.emit('blast',{s,x,y,size,side:Math.sign(x)})
}
export function resetPursuit(g){
 const s=g.p.s
 const resume=s>=1300
 g.boss={active:resume,phase:resume?'duel':'idle',x:0,y:0,s:resume?s+26:lair,
   yaw:Math.PI,stride:0,gait:0,rush:0,threat:0,attack:0,crush:0,age:0,roared:resume,
   damage:0,attacks:prepare(g),current:null,boarding:false,
   ship:g.c.decks.find(d=>d.type==='airship')}
 Object.assign(g.boss.ship,{flyX:0,flyS:0,flyY:0})
 g.rifts=g.c.fuses.filter(o=>o.s>s).map(o=>{
   const deck=g.c.decks.find(d=>d.a<=o.s&&d.b>=o.s)
   return {...o,y:surface(deck,o.s),deckX:deck.x,edge:deck.w*.5+.86,age:-1,fired:false}
 })
 g.barrage=s+6
 g.fireHint=null
 if(resume)g.hunters.forEach(h=>h.active=false)
}
function combustion(g,dt){
 const {p}=g
 if(p.s>g.barrage&&p.s<1798){
   const n=Math.floor(p.s*17),side=n%2?-1:1
   const x=side*((p.s>1300?10:7.1)+Math.abs(Math.cos(n))*3.1)
   if(p.s<1300||p.s>1345){
    plume(g,p.s+14+n%9,x,.4+n%7,1.15+(n%4)*.24)
    if(n%4===0||p.s>1730)plume(g,p.s+24,-x,1.6,1.36)
   }
   g.barrage=p.s+(p.s>1380?13:22)+n%12
 }
 g.fireHint=null
 for(const f of g.rifts){
   const d=f.s-p.s
   if(d>23||d< -6)continue
   if(f.age<0){f.age=0;g.emit('ignition',{side:Math.sign(f.x)})}
   f.age+=dt
   if(!f.fired&&d<=8){
     f.fired=true
     for(const side of [-1,1])plume(g,f.s,f.deckX+side*f.edge,f.y,.75)
   }
   if(d>-.75&&!f.hit)g.fireHint=f
   if(f.fired&&Math.abs(d)<.65&&Math.abs(p.x-f.x)<f.w*.5+.15&&p.y<f.y+.74&&!f.hit){
     f.hit=true;g.damage('burn')
   }
   if(!f.passed&&d<-.76){
     f.passed=true
     if(!f.hit)g.emit('clearFire')
   }
 }
}
function slideUnder(g,dt){
 const {p,boss:b}=g
 if(b.phase==='under'){
   b.pass+=dt
   b.s=escape.jaw-24*b.pass
   b.y=.85+Math.sin(unit(b.pass)*Math.PI)*2.1
   b.stride+=dt*24;b.gait+=dt*24
   if(b.pass>.84){
     b.active=false;b.phase='exit';p.slideTime=0
     g.emit('clearBoss')
   }
   return
 }
 const d=escape.jaw-p.s
 if(!b.warned&&d<26){
   b.warned=true;g.emit('clamp')
   for(const side of [-1,1])plume(g,escape.jaw,side*6.4,1.3,1.6)
 }
 if(d>.62)return
 if(p.ground&&p.slide>.24&&p.height<=1.05&&p.speed>4){
   b.phase='under';b.pass=0;b.y=.85
   g.emit('underpass')
 }else{
   b.phase='caught';b.crush=1
   g.fail('boss')
 }
}
export function pursuit(g,dt){
 const b=g.boss,p=g.p
 combustion(g,dt)
 if(b.phase==='exit'){
   p.threat=0;g.closest=99
   if(!b.boarding&&p.s>=escape.exit){
     b.boarding=true;g.emit('exit')
   }
   return
 }
 if(!b.active){
   if(p.s<alarmLine)return
   b.start=p.s
   b.active=true;b.phase='face';g.hunters.forEach(h=>h.active=false)
   g.emit('alarm')
 }
 b.age+=dt
 if(b.phase!=='under'){
   const before=b.s
   // Face the player, initially closing, then reverse into a fighting
   // withdrawal. The last position is fixed, directly across the runway.
   if(b.phase==='face'){
     // A stationary player still sees a full charge. If the player dashes
     // or restarts at 1298, finish braking before the first targeting cue.
     const u=b.rush=Math.max(b.rush,unit(b.age/3.24),unit((p.s-b.start)/Math.max(1,1329-b.start)))
     b.s=mix(lair,p.s+26,ease(u))
     if(!b.awake&&u>.32){
       b.awake=true
       for(const side of [-1,1])plume(g,b.s+1,side*11,3.3,2.1)
     }
     if(!b.roared&&b.s-p.s<46){
       b.roared=true;g.emit('roar')
       for(const side of [-1,1])plume(g,b.s+5,side*10,4,2.9)
     }
     if(u>=1){
       g.emit('brake')
       b.phase='duel';b.age=0
     }
   }else{
     const gap=26+ease(b.age/1.62)*(11+3*Math.sin(b.age*1.66))
     b.s=Math.min(escape.jaw,p.s+gap)
     if(b.s>=escape.jaw-.02)b.phase='block'
   }
   b.stride+=Math.abs(b.s-before)
   b.gait+=before-b.s
   const sway=unit((escape.jaw-b.s)/14)
   b.x=b.phase==='face'?Math.sin(b.rush*2*Math.PI)*.74:Math.sin(b.age*1.45)*1.24*sway
   b.y=(1-sway)*.85
   if(b.phase!=='face')engage(g,dt)
   if(p.dead)return
 }
 if(b.phase==='block'||b.phase==='under')slideUnder(g,dt)
 g.closest=Math.max(0,b.s-p.s)
 b.threat=b.active?unit(.44+.23*b.damage+(b.current?.fired ? .14 : 0)):0
 p.hunterX=b.x-p.x;p.hunterZ=-g.closest;p.threat=0
}
export function finale(g,dt){
 const b=g.boss,p=g.p,t=g.winT
 if(p.dead){
   if(g.why==='boss'){
     b.s=p.s+3.15
     b.y=-2.15*ease(g.deathT/.42)
   }
   return
 }
 // The gondola, deck, player and camera share one departure trajectory.
 const integral=(x,rate)=>x-rate*(1-Math.exp(-x/rate))
 const flight=42*integral(Math.max(0,t-.13),.55)-30*integral(Math.max(0,t-2.22),.96)
 b.ship.flyS=flight
 b.ship.flyX=-.271*flight
 b.ship.flyY=.257*flight
 if(t>=escape.flash&&!b.detonated){
   b.detonated=true;g.emit('meltdown')
 }
 if(t>=escape.flash+1.28&&!b.shock){
   b.shock=true;g.emit('shockwave')
 }
}
