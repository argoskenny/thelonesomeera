// QA input policy only. No mutation of game state. Sample once per display frame.
export function drive(g,fast=0){
 const p=g.p,c=g.c,s=p.s
 const i={forward:1,sprint:true,side:0,crouch:false,jump:false,grapple:false,boost:false,hold:true}
 const d=p.deck,storm=g.level===2,fire=g.level===3
 const fork=c.forks.find(f=>s>f.a-19&&s<f.b+3)
 const use=fork&&(fire||fast===1||fast===2||Array.isArray(fast)&&fast[c.forks.indexOf(fork)])
 let target=c.path(s+7).x
 const lift=c.decks.find(d=>d.type==='lift'&&s>d.a-12&&s<d.b-6)
 if(lift)target=lift.x
 const gear=c.blocks.find(b=>b.type==='gear'&&s>b.s-13&&s<b.s+3)
 if(gear)target=gear.x+(gear.x<0?1:-1)*(gear.w/2+1.8)
 if(fork)target=use?fork.x+(fork.type==='wall'?-1.35*fork.side:0):fork.walk
 if(!fire&&s>1250&&s<1290)target=0
 if(s>1805)target=0
 const foe=g.foes.find(f=>!f.spent&&f.s-s<f.trigger)
 if(foe?.type==='ram'&&foe.z-s>-2)target=foe.x+(foe.x<=0?2.85:-2.85)
 i.side=Math.sign(target-p.x-.14*p.vx)
 if(Math.abs(target-p.x-.14*p.vx)<.37)i.side=0
 for(const b of c.blocks){
  if(b.type==='slide'&&s>=b.a-4.2&&s<b.b+.58)i.crouch=true
  if(b.type==='vault'&&s>=b.a-3&&s<b.a&&p.ground)i.jump=true
 }
 if(foe?.type==='sentry'&&foe.s-s<(p.train?6:4))i.crouch=true
 if(foe?.type==='wasp'&&foe.s-s<5&&foe.s>s&&p.ground)i.jump=true
 if(storm&&g.shots.some(q=>!q.spent&&q.at-g.t<.25))i.crouch=true
 const cut=g.hunters[3];if(cut.active&&cut.age<4.8&&cut.s-s<6&&cut.s-s> -2.5&&p.ground)i.crouch=true
 if(gear&&s>gear.s-4&&s<gear.s&&Math.abs(p.x-gear.x)<gear.w/2)i.side=Math.sign(target-p.x)
 const gap=d&&c.decks.find(o=>o.b>o.a&&Math.abs(d.b-o.a)<.3&&o!==d)
 if(p.ground&&d&&d.type!=='train'&&d.type!=='vault'&&!gap&&d.b-s<2.2&&d.b-s>0&&!(fork&&!use))i.jump=true
 if(!fire&&s>=1260&&s<1265&&p.ground)i.jump=true
 if(use&&fork.type==='wall'){
   if(p.ground&&s>fork.a-2.85&&s<fork.a)i.jump=true
   if(p.wall&&s>fork.b-7)i.jump=true
   if(!p.wall&&!p.ground&&s>fork.b-6&&p.charge>.98)i.boost=true
 }
 if(use&&fork.type==='hook'&&s>=fork.a-1.2&&s<fork.a+1&&!p.hook)i.grapple=true
 if(fire){
   if(s>=1300){
     const shot=g.boss.current
     const goal=shot?.kind==='gun'?(shot.x>0?-2.5:2.5):0
     const drift=goal-p.x-.135*p.vx
     i.side=Math.abs(drift)>.27?Math.sign(drift):0
     if(shot?.kind==='missile'&&p.ground&&s>=shot.s-1.6&&s<shot.s)i.jump=true
     if(shot?.kind==='laser'&&shot.fired&&shot.front-s<10)i.crouch=true
     if(s>=1783.7&&s<1797)i.crouch=true
     return i
   }
   if(g.fireHint&&g.fireHint.s-s<4.7&&g.fireHint.s>s&&p.ground)i.jump=true
   if(!p.ground&&p.jumpAge>.32&&p.charge>.98&&c.boosts.some(q=>s>q.a-2&&s<q.b))i.boost=true
   if(s>1122&&s<1150){
     i.boost=false
     if(!p.wall&&s>1133&&s<1136&&!p.hook)i.grapple=true
   }
   return i
 }
 if(storm){
   if(s>=1297&&s<1299&&!p.hook)i.grapple=true
   if(!p.ground&&p.jumpAge>.32&&p.charge>.98&&((s>291&&s<304)||(s>785&&s<797)))i.boost=true
 }else if(s>=1307&&s<1310&&!p.hook)i.grapple=true
 if(s>=1834&&s<1836)i.grapple=true
 if(!storm&&!p.ground&&p.jumpAge<.48&&p.jumpAge>.37&&p.charge>.98&&((s>368&&s<381)||(s>435&&s<448)||(s>337&&s<349)))i.boost=true
 if(!storm&&fast===2&&s>806&&s<870){
  if(s>827.6&&s<828.3&&!p.wall&&!p.hook)i.grapple=true
  if(s>820&&s<836)i.boost=false
  if(s>838&&s<841&&p.charge>.98)i.boost=true
  if(s>845)i.crouch=true
 }
 return i
}
