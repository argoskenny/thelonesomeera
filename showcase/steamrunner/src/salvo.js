// Per-shot clocks use the fixed physics step. Each missile owns one real
// span of the bridge. The guns commit to a lateral coordinate at lock-on.
import {clamp,mix} from './course.js'
export const armour=3
export const rounds=9, spacing=.089, lead=.79, flight=.36
export const charge=.97, sweep=.69
export const muzzle=(b,side)=>({x:b.x+side*6.44,y:b.y+6.47,s:b.s-1.24})
export function prepare(g){
  return g.c.artillery.filter(f=>f.s>g.p.s).map(f=>({...f,
    age:-1,hit:false,fired:false,done:false,bullets:[],rockets:[],
    deck:f.kind==='missile'?g.c.decks.find(d=>d.a===f.s&&d.type==='target'):null
  }))
}
function damage(g,f){
  if(f.hit||g.p.iframes>0)return
  f.hit=true
  g.boss.damage++
  g.damage(f.kind)
  if(g.boss.damage>=armour)g.fail('overload')
}
function fireRockets(g,f,d){
  const b=g.boss
  if(!f.rockets.length&&(f.age>=.22||d<=24)){
    g.emit('launch')
    for(const side of [-1,1]){
      const o=muzzle(b,side)
      f.rockets.push({side,origin:o,...o})
    }
  }
  // Fast runners still see the impact before reaching the takeoff strip.
  const u=f.travel=clamp(Math.max((f.age-.22)/.91,(24-d)/14),0,1)
  if(!f.fired){
    for(const q of f.rockets){
      q.x=mix(q.origin.x,q.side*1.72,u)
      q.y=mix(q.origin.y,.08,u)+Math.sin(Math.PI*u)*5
      q.s=mix(q.origin.s,f.s+f.width*.5,u)
    }
    if(u>=1){
      f.fired=true;f.impact=f.age
      f.deck.destroyed=true;f.deck.crack=g.t
      g.emit('bombed',{s:f.s})
      for(const side of [-1,1])g.emit('blast',{s:f.s+f.width*.61,x:side*3.15,y:-.41,size:1.33,side})
    }
  }
  if(d< -f.width&&g.p.ground){
    f.done=true;g.emit('gapClear')
  }
}
function fireGuns(g,f,dt){
  const {p,boss:b}=g
  if(f.bullets.length<rounds&&f.age>=lead+f.bullets.length*spacing){
    const n=f.bullets.length,side=n%2?-1:1,o=muzzle(b,side)
    const x=f.x+[-.68,0,.68,0][n%4]
    const s=p.s+flight*clamp(p.vs,0,23)
    f.bullets.push({...o,from:o,to:{x,y:1.02,s},side,age:0})
    f.fired=true
    g.emit('burst',{side})
  }
  for(const shot of f.bullets){
    if(shot.spent)continue
    shot.age+=dt
    const u=shot.age/flight
    const {from:a,to:z}=shot
    shot.x=mix(a.x,z.x,u);shot.s=mix(a.s,z.s,u);shot.y=mix(a.y,z.y,u)
    // Test across the entire movement of the projectile within one tick.
    const r=.41+(Math.abs(z.s-a.s)/flight+Math.abs(p.vs))*dt*.5
    if(Math.abs(shot.s-p.s)<r&&Math.abs(shot.x-p.x)<.61&&shot.y>=p.y-.04&&shot.y<p.y+p.height+.08){
      damage(g,f);shot.spent=true
    }
    if(shot.y<-.06||u>1.25)shot.spent=true
  }
  if(f.bullets.length===rounds&&f.bullets.every(q=>q.spent)){
    f.done=true
    if(!f.hit)g.emit('dodgeGun')
  }
}
function fireBeam(g,f){
  const p=g.p
  if(!f.fired){
    f.front=p.s+17
    if(f.age>=charge){
      g.emit('laserFire')
      f.fired=true;f.origin=f.front
    }
  }else{
    f.front=f.origin-(f.age-charge)*41
    if(Math.abs(p.s-f.front)<.64&&p.y+p.height>1.2&&p.y<1.49)damage(g,f)
    if(f.front<p.s-3||f.age>=charge+sweep){
      f.done=true
      if(!f.hit)g.emit('dodgeBeam')
    }
  }
}
export function engage(g,dt){
  const {boss:b,p}=g
  let f=b.current
  if(!f){
    const q=b.attacks.find(o=>!o.done)
    if(!q||q.s-p.s>(q.kind==='missile'?31:26))return
    f=b.current=q
    f.age=0;f.x=clamp(p.x,-4.72,4.72)
    g.emit('lock',{kind:f.kind})
  }
  f.age+=dt
  if(f.kind==='missile')fireRockets(g,f,f.s-p.s)
  if(f.kind==='gun')fireGuns(g,f,dt)
  if(f.kind==='laser')fireBeam(g,f)
  if(f.done)b.current=null
}
