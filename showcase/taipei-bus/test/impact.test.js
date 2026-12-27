import test from 'node:test'
import assert from 'node:assert/strict'
import {createSimulation} from '../src/simulation.js'
import {tumble} from '../src/tumble.js'
import {bodyShop} from '../src/damage.js'
import {BoxGeometry,Group,Mesh} from 'three'

function collision(speed,type='scooter') {
  const sim=createSimulation(),b=sim.state
  Object.assign(b,{speed,x:5,hand:false,power:1})
  const v={id:1,type,x:b.x+.64,z:b.z-6.89,yaw:0,width:.76,length:1.88,
    offset:5.64,d:0,odometer:0,speed:0,small:true}
  sim.tick(1/60,{KeyW:true},[v])
  return {sim,v,b}
}

test('an impact separates the chassis and constrained rider according to closing speed',()=>{
  const tap=collision(.92)
  assert.ok(tap.v.skid && !tap.v.fall)
  assert.equal(tap.b.incident.fine,2400)
  let last=0
  for(const speed of [5,10,15]) {
    const {b,v}=collision(speed,'delivery')
    const f=v.fall
    assert.ok(f && b.speed>speed*.9 && b.power>.96 && !b.emergency)
    assert.equal(b.incident.ejected,true)
    const axis={sin:0,cos:1}
    let apex=0
    for(let i=0;i<480;i++) {
      tumble(v,axis,1/60)
      v.x=v.offset
      v.z=-v.d+100
      apex=Math.max(apex,f.rider.pelvis.p.y)
      for(const pt of f.rider.points) {
        assert.ok(Number.isFinite(pt.p.length()) && pt.p.y>=pt.radius)
      }
      for(const l of f.rider.links) {
        if(!l.minimum) assert.ok(Math.abs(l.a.p.distanceTo(l.b.p)-l.length)<.085)
      }
    }
    assert.ok(apex>last && apex<2.66)
    last=apex
    assert.ok(f.rider.head.p.y<.6 && f.rider.pelvis.p.y<.5)
    assert.ok(f.body.position.y<.6 && v.speed<.1)
    assert.ok(f.rider.pelvis.p.distanceTo(f.body.position)>.39)
  }
})

test('two affected vehicles get separate tickets and marks, no fines for sustained contact',()=>{
  const sim=createSimulation(),b=sim.state
  Object.assign(b,{hand:false,speed:8,x:5})
  const cars=[-1,1].map((s,id)=>({id,type:'car',x:b.x+s*1.11,z:b.z-7.93,
    width:1.78,length:4.12,yaw:0,speed:0}))
  sim.tick(1/60,{KeyW:true},cars)
  assert.equal(b.damage.length,2)
  assert.equal(b.tickets.length,2)
  assert.ok(cars.every(c=>c.damage && c.damage.z>1.95))
  for(let i=0;i<20;i++) sim.tick(1/60,{KeyW:true},cars)
  assert.equal(b.tickets.length,2)
  assert.deepEqual(b.tickets.map(t=>t.surcharge),[0,1000])
  const fines=b.fineBalance
  sim.command('KeyX')
  assert.equal(b.fineBalance,fines)
  assert.equal(b.pay,1200)
  assert.ok(b.damage.length)
  sim.reset()
  assert.deepEqual([b.tickets,b.damage],[[],[]])
})

test('free driving stays in manual control, supports a reverse gear and all cameras',()=>{
  const sim=createSimulation(),b=sim.state
  sim.command('KeyV')
  assert.ok(b.free && b.view===1)
  sim.command('KeyC')
  assert.equal(b.view,2)
  sim.command('KeyB')
  const z=b.z
  for(let i=0;i<220;i++) sim.tick(1/60,{KeyW:true})
  assert.ok(b.reverse && b.z>z+4 && b.speed<=3.8)
  sim.command('KeyB')
  assert.ok(b.reverse)
  for(let i=0;i<130;i++) sim.tick(1/60,{KeyS:true})
  sim.command('KeyB')
  for(let i=0;i<520;i++) sim.tick(1/60,{KeyW:true})
  assert.ok(!b.reverse && !b.hand && b.z<z-20)
  assert.equal(b.visits.length,0)
  assert.equal(b.signal,0)
  sim.command('KeyC')
  assert.equal(b.view,0)
})

test('damage bends only the local panel and restores the intact buffer on restart',()=>{
  const g=new BoxGeometry(2.38,.89,.17,30,12,2).translate(0,.693,-5.86)
  const bus=new Group()
  bus.add(new Mesh(g))
  const apply=bodyShop(bus)
  const p=g.attributes.position,clean=p.array.slice()
  apply([{x:.67,z:-5.96,angle:Math.PI,amount:.91}])
  let bent=0
  for(let i=0;i<p.count;i++) {
    const diff=p.getZ(i)-clean[i*3+2]
    if(p.getX(i)<-.5) assert.equal(diff,0)
    if(diff>.02) bent++
  }
  assert.ok(bent>50)
  apply([])
  assert.deepEqual(p.array,clean)
})

for(const type of ['pedestrian','bike']) {
  test(type+' transfers momentum without touching the controls or duplicating the fine',()=>{
    const sim=createSimulation(),b=sim.state
    const walking=type==='pedestrian'
    Object.assign(b,{hand:false,power:1,speed:14.75,x:5})
    const at=b.z-(walking?6.335:6.96)
    const v={type,x:5.72,z:at,yaw:walking?-Math.PI/2:0,speed:walking?1.3:0,
      width:walking?.54:.62,length:walking?.46:1.76,offset:5.72,d:0,small:true,odometer:0}
    let apex=0,loft=0
    for(let i=0;i<390;i++) {
      sim.tick(1/60,{KeyW:i<120,KeyS:i>=120},[v])
      assert.ok(v.fall)
      tumble(v,{sin:0,cos:1},1/60,b)
      if(!walking){v.z=at-v.d;v.x=v.offset}
      if(i===0) {
        assert.equal(b.incident.type,type)
        assert.equal(b.incident.ejected,true)
        assert.equal(b.fineBalance,9000)
        assert.equal(b.pay,1200)
        assert.ok(!b.hand && !b.emergency && b.speed>14)
      }
      if(i===89) {
        assert.ok(b.power>.98 && b.speed>14.75 && b.brake<.001 && b.z<at-10)
        sim.command('KeyC')
        assert.equal(b.view,1)
      }
      apex=Math.max(apex,v.fall.rider.pelvis.p.y)
      loft=Math.max(loft,v.fall.body?.position.y||0)
      for(const pt of v.fall.rider.points)assert.ok(pt.p.y>=pt.radius && Number.isFinite(pt.p.length()))
    }
    assert.equal(b.speed,0)
    assert.equal(b.tickets.length,1)
    assert.ok(apex>1.27 && apex<2.69)
    assert.ok(v.fall.rider.head.p.y<.61)
    assert.ok(v.fall.rider.pelvis.p.y<.48)
    if(walking)assert.equal(v.fall.body,null)
    else {
      assert.ok(loft>.79)
      assert.ok(v.fall.body.position.distanceTo(v.fall.rider.pelvis.p)>.38)
    }
  })
}

for (const free of [false,true]) {
  test('crash twenty revokes the license immediately during '+(free?'free drive':'service'),()=>{
    const sim=createSimulation(),b=sim.state
    if(free)sim.command('KeyV')
    const strike=()=>({type:'car',x:b.x,z:b.z-7.95,width:1.78,length:4.12,yaw:0,speed:0})
    for(let i=1;i<=19;i++){
      Object.assign(b,{hand:false,speed:12})
      sim.tick(1/60,{KeyW:true},[strike()])
      assert.equal(b.crashes,i)
      assert.ok(!b.done && !b.revoked && !b.hand && b.speed>0)
    }
    assert.equal(b.pay,1200)
    sim.command('KeyX')
    sim.command('KeyV')
    sim.command('KeyV')
    assert.equal(b.free,free)
    assert.equal(b.crashes,19)
    assert.equal(b.fineBalance,342000)
    b.time+=3
    Object.assign(b,{hand:false,speed:10})
    const left=strike(),right=strike()
    left.x-=1
    right.x+=1
    sim.tick(1/60,{KeyW:true},[left,right])
    assert.ok(b.revoked && b.done && b.hand)
    assert.equal(b.speed,0)
    assert.equal(b.tickets.length,20)
    assert.equal(b.crashes,20)
    assert.equal(b.incident.ticket,20)
    assert.equal(b.incident.surcharge,19000)
    assert.equal(b.fineBalance,370000)
    const snapshot=structuredClone(b)
    for(const key of ['KeyX','KeyV','Space','Enter'])sim.command(key)
    sim.tick(1/60,{KeyW:true},[strike()])
    assert.deepEqual(b,snapshot)
    sim.reset()
    assert.ok(!b.done && !b.revoked && !b.crashes && !b.tickets.length)
    assert.equal(b.pay,1200)
    assert.equal(b.fineBalance,0)
  })
}
