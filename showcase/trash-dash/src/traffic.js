import { cat } from './cat.js'
import { dog as canine } from './dog.js'
import { barricade } from './roadworks.js'
import { crates } from './crates.js'
import { cart } from './cart.js'
import { cyclist } from './cyclist.js'
import { motorist } from './scooter.js'
import { group, vec, cyl, box, rod, panel, mesh, lit, flat, contact, paper, place, loft } from './kit.js'
import { parkedSedan } from './sedan.js'
import { pose, gateLift, DOOR, smooth } from './chase.js'
import { pedestrian, grippingHands } from './pedestrian.js'
import { bag } from './runner.js'

function warning() {
  const map=paper(512,96,(c,w,h)=>{
    c.fillStyle='#faf2db'
    c.fillRect(0,0,w,h)
    c.fillStyle='#e7330a'
    for(let x=-128;x<w;x+=122) {
      c.beginPath()
      c.moveTo(x,96);c.lineTo(x+56,96);c.lineTo(x+122,0);c.lineTo(x+66,0);c.fill()
    }
    c.strokeStyle='#632902'
    c.lineWidth=7
    c.strokeRect(0,0,w,h)
  })
  return flat(0xffffff,1.36,map)
}
export function label(text,color='#ffd540',bg='#10262a') {
  return flat(0xffffff,1.43,paper(512,128,(c,w,h)=>{
    c.fillStyle=bg
    c.fillRect(0,0,w,h)
    c.fillStyle=color
    c.strokeStyle=color
    c.lineWidth=4
    c.strokeRect(7,7,w-14,h-14)
    c.font='900 86px sans-serif'
    c.textAlign='center'
    c.fillText(text,256,93,455)
  }))
}

const steel=lit(0xb9bfc7,.32,.71)
const black=lit(0x272528,.73,.06)

function hazard(scene,a,type,striped) {
  const g=group(scene)
  let update=()=>{}
  if(type==='cat'||type==='dog') {
    const run=type==='cat'?cat(g):canine(g,false)
    update=(t,d,o,gap,p)=>{
      const pace=smooth((4.07-Math.abs(p.x))/.23)
      run(-p.x*o.dir,t,pace)
    }
  } else if(type==='scooter'||type==='uncle') {
    update=motorist(g,a,type==='uncle')
  } else if(type==='door') {
    update=parkedSedan(g,a)
  } else if(type==='duck') {
    const edge=group(g)
    box(edge,0x761412,0,1.61,0,7.61,1.16,.12)
    panel(edge,label('↓  小 心 碰 頭  ↓','#fff8c4','#ae250d'),0,1.651,.07,5.1,.74)
    panel(edge,striped,0,1.122,.07,7.61,.182)
    for(const i of [-1,1]){
      cyl(g,steel,i*3.64,1.93,0,.053,3.86)
      rod(g,black,[i*3.63,3.64,0],[i*2.64,2.13,0],.021)
    }
    update=(t,d,o,gap)=>edge.position.y=gateLift(gap-d)
  } else if(type==='crates') {
    crates(g)
  } else if(type==='works') {
    update=barricade(g,a)
  } else if(type==='cycle') {
    update=cyclist(g,a)
  } else if(type==='cart'||type==='stall') {
    update=cart(g,a,type==='cart')
  } else if(type==='aunt') {
    const aunt=pedestrian(g,a.woman)
    aunt.actor.position.z=-.44
    const [grip]=grippingHands(aunt,[1])
    mesh(grip,loft([[0,.028,.025],[.045,.029,.026],[.112,.034,.031]],16),
      0xe2bba9,0,.017,-.01).rotation.x=-1.39
    const dog=group(g,.197,0,.573)
    const run=canine(dog,true)
    const lead=Array.from({length:7},()=>cyl(g,0xc02b16,0,0,0,.009,1))
    const start=vec(),end=vec(),point=vec(),line=vec(),up=vec(0,1,0),offset=vec(0,-.026,.043)
    contact(g,0,-.49,1.6,1.22)
    update=(t,d,o,gap,p)=>{
      const metres=-p.x*o.dir
      const previous=pose(o,o.s-d-.24,o.s-d+gap-.24)
      const pace=smooth(Math.abs(p.x-previous.x)/.03)
      aunt.move(metres,t,'dog',pace)
      end.copy(run(metres,t,pace)).add(dog.position)
      aunt.sides[0].hand.getWorldPosition(start)
      g.worldToLocal(start)
      grip.position.copy(start).sub(aunt.actor.position)
      grip.position.add(offset)
      grip.rotation.x=.519
      start.copy(grip.position).add(aunt.actor.position)
      point.copy(start)
      for(const [i,section] of lead.entries()){
        const k=(i+1)/lead.length
        line.lerpVectors(start,end,k)
        line.y-=(.091+.034*Math.sin(5*metres))*4*k*(1-k)
        section.position.lerpVectors(point,line,.5)
        section.scale.y=point.distanceTo(line)+.002
        section.quaternion.setFromUnitVectors(up,point.sub(line).normalize())
        point.copy(line)
      }
    }
  } else {
    const neighbor=pedestrian(g,a.man)
    const fist=neighbor.sides[0].hand
    const sack=bag(g)
    sack.scale.setScalar(.78)
    contact(g,0,0,1.42,1.03)
    update=(t,d,o,gap,p)=>{
      neighbor.move(p.s,t,'run')
      fist.getWorldPosition(sack.position)
      g.worldToLocal(sack.position)
      sack.position.x+=.06
      sack.rotation.set(.32*Math.sin(p.s*3.24-.82),0,.23)
    }
  }
  g.traverse(o=>{if(o.isMesh && !o.material.transparent)o.castShadow=true})
  return {g,update}
}

export function traffic(scene,a) {
  const striped=warning(), pools={}
  // Build the shared skinned coat and the steel batches during initial
  // loading so the first encounter doesn't interrupt an input window.
  for(const type of ['dog','cat','aunt','cart','stall','cycle','works']){
    const first=hazard(scene,a,type,striped)
    first.g.visible=false
    pools[type]={n:0,items:[first]}
  }
  return state=>{
    for(const pool of Object.values(pools)){
      pool.n=0
      for(const obj of pool.items)obj.g.visible=false
    }
    for(const o of state.hazards){
      const d=o.s-state.s
      if(d>58||d< -8)continue
      const p=pose(o,state.s,state.truck), {s,x,turn,ahead}=p
      if(ahead>50 || ahead< -2.7 || (o.type==='duck'&&ahead<-.24))continue
      const pool=pools[o.type]??={n:0,items:[]}
      const current=pool.items[pool.n++]??=hazard(scene,a,o.type,striped)
      const g=current.g
      g.visible=true
      place(g,s,o.type==='door'?o.lane*DOOR.parking:x,0,turn)
      current.update(state.time,d,o,state.truck-state.s,p)
    }
  }
}
