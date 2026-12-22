// The garrison guards the storm district and the underground foundry. All attack geometry is in
// metres relative to the fixed deck, and timing uses the same clock as physics.
import {surface,clamp} from './course.js'

const stations={
  wasp:[44,351,677,1358,1704],
  sentry:[129,494,823,1030,1185,1536,1770],
  ram:[233,550,894,1419,1590]
}
const charge=.64

export function resetFoes(g){
  g.foes=[]
  g.foeHint=''
  if(g.level===1)return
  for(const [type,points] of Object.entries(g.c.sentinels||stations)){
    for(const [i,s] of points.entries()){
      const train=g.level===2&&s>=934&&s<1266
      const d=train?null:g.c.decks.find(o=>o.a<=s&&o.b>=s&&o.type!=='train'&&o.type!=='walk')
      const ram=type==='ram'
      // A checkpoint behind an attack resets it. Stations already passed
      // at the checkpoint stay dormant, even if the player looks backwards.
      if(s<=g.p.s)continue
      g.foes.push({
        type,s,x:train?0:d.x,y:train?-1:surface(d,s),w:train?6.8:d.w,
        side:(i%2===0)===(type==='wasp')?1:-1,trigger:train?36:ram?22:23,
        z:s+(ram?5:0),age:-1,load:0,armed:false,spent:false,hit:false,
        decay:0,retreat:0,recoil:0
      })
    }
  }
  g.foes.sort((a,b)=>a.s-b.s)
}

export function stepFoes(g,dt){
  g.foeHint=''
  const p=g.p
  if(p.dead||p.win||g.level===1)return
  for(const f of g.foes){
    if(f.decay>=1||f.s-p.s>90)continue
    if(f.age<0){
      if(f.s-p.s>f.trigger)continue
      f.age=0
      g.emit(f.type,{kind:f.type,side:f.side})
    }
    f.age+=dt
    f.load=clamp(f.age/charge,0,1)
    if(!f.armed&&!f.spent&&f.load===1){
      f.armed=true
      g.emit('discharge',{kind:f.type,side:f.side})
    }
    const ram=f.type==='ram'
    if(ram&&f.hit){
      // Recoil into the unoccupied side instead of charging through the camera.
      f.recoil=clamp((f.age-f.impact)/.32,0,1)
      f.z=f.contact+Math.sin(f.recoil*Math.PI)*1.36
    }else if(ram&&f.armed){
      // No steering after the telegraph. A missed charge runs out after
      // seventeen metres, giving the player a second way to evade it.
      const distance=Math.min(17,(f.age-charge)*9.5)
      f.z=f.s+5-distance
      f.retreat=clamp((distance-13)/4,0,1)
    }
    if(f.spent){
      f.decay=Math.min(1,f.decay+dt*1.75)
      continue
    }
    const dz=f.z-p.s,dx=Math.abs(p.x-f.x),dy=p.y-f.y
    const extent=ram?1.5:.31
    if(dz< -extent||f.retreat>=1){
      f.spent=true
      if(!f.hit)g.emit('dodge',{kind:f.type,side:f.side})
      continue
    }
    if(f.hit)continue
    g.foeHint=f.type
    if(!f.armed||dz>extent||dy< -1.2)continue
    const contact=ram?dx<1.65&&dy<2.15:
      dx<f.w*.5+.65&&(f.type==='wasp'?dy<.72:dy<2.3&&dy+p.height>1.17)
    if(contact){
      f.hit=true
      g.foeHint=''
      if(ram){
        f.contact=f.z
        f.impact=f.age
        f.side=p.x>f.x?-1:1
      }
      g.damage(f.type)
    }
  }
}
