import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { fixture, camphor, section } from '../src/roadside.js'
import { initialize, Site, compensation } from '../src/physics.js'
import { overheadLines } from '../src/cables.js'

await initialize()
const v = (...xyz) => new Vector3(...xyz)
const forward = v(0,0,-1)
function setup(t, objects) {
  const events = []
  const site = new Site(objects, [], (kind, p) => events.push([kind,p.kind]))
  site.lines = overheadLines(new Scene())
  t.after(() => {
    site.world.free()
    site.queue.free()
  })
  return {site, events}
}

function tick(site,n) {
  for (let i=0;i<n;i++) {
    site.lines.step(null,site)
    site.step()
  }
}

function bike(x) {
  const p = fixture('scooter',x,.66,0,.85,1.22,1.84)
  section(p,v(),.52,.55,.8,74)
  section(p,v(0,.46,0),.53,.32,.85,16)
  for (const z of [-.7,.7]) section(p,v(0,-.32,z),.16,.55,.55,10).wheel = true
  return p
}

test('trunk pivots with the blow and splits on landing, then restarts upright', t => {
  const tree = camphor(0,0,9)
  const {site,events} = setup(t,[tree])
  site.strike(2,site.ray(v(0,1,6),forward,12),forward)
  tick(site,24)
  assert.ok(tree.pos.z < -.55 && tree.quat.x < 0 && !tree.hidden)
  tick(site,180)
  assert.equal(site.destroyed.splitTrees,1)
  assert.ok(tree.hidden && tree.pieces.every(p => p.loose && p.body.isDynamic() && p.pos.y<2))
  assert.ok(events.some(([kind]) => kind==='splinter'))
  assert.equal(site.count,0)
  site.reset()
  assert.ok(!tree.loose && tree.body.isFixed() && tree.pieces.every(p => p.hidden && !p.body))
  assert.equal(site.moving.size,0)
})

test('a crown hit breaks one bough, keeps its body through collapse and only charges the balance', t => {
  const tree = camphor(0,0,10)
  const {site,events} = setup(t,[tree])
  const limb = tree.pieces.filter(q => q.branch).sort((a,b) => b.end.x-a.end.x)[0]
  const origin = limb.end.clone().add(tree.pos).add(v(5,0,0))
  const side = v(-1,0,0)
  const hit = site.ray(origin,side,12)
  assert.ok(hit.limb === limb && hit.part === tree)
  const before = limb.offset.clone().add(tree.pos)
  assert.ok(site.strike(3,hit,side))
  assert.ok(tree.body.isFixed() && limb.body.isDynamic())
  assert.ok(limb.pos.distanceTo(before)<.001)
  assert.equal(site.strike(3,hit,side),false)
  assert.equal(site.destroyed.branches,1)
  assert.ok(events.some(([kind]) => kind==='branch'))
  const partial = compensation(tree)
  assert.ok(partial>0 && partial<tree.value*2)
  const body = limb.body
  tick(site,12)
  assert.ok(limb.pos.distanceTo(before)>.3)
  site.strike(2,site.ray(v(0,1,6),forward,12),forward)
  tick(site,200)
  assert.equal(site.destroyed.splitTrees,1)
  assert.equal(site.destroyed.branches,10)
  assert.equal(site.limbs.size,0)
  assert.ok(limb.body === body)
  assert.equal(compensation(tree)+partial,tree.value*2)
  assert.equal(compensation(tree),0)
  site.reset()
  assert.equal(site.destroyed.branches,0)
  assert.ok(site.ray(origin,side,12).limb === limb)
})

test('trunk retains the strike, roots stay fixed until uprooted and reset clears both', t => {
  const tree = camphor(0,0,9)
  const {site} = setup(t,[tree])
  const hit = site.ray(v(0,1.5,2),forward,3)
  site.strike(0,hit,forward)
  assert.ok(!tree.loose && tree.scar.clone().add(tree.pos).distanceTo(hit.point)<.001)
  site.strike(0,hit,forward)
  tick(site,145)
  const stump = tree.stump
  assert.ok(stump.body.isFixed() && !stump.hidden)
  const rootHit = site.ray(v(0,.2,2),forward,3)
  assert.ok(rootHit.part === stump)
  site.strike(2,rootHit,forward)
  tick(site,18)
  assert.ok(stump.body.isDynamic() && stump.pos.z<-.5)
  assert.equal(site.collateral,1)
  assert.equal(compensation(stump),0)
  site.reset()
  assert.ok(stump.hidden && !stump.body && !tree.scar)
})

test('falling debris can shear a branch without striking the trunk', t => {
  const tree = camphor(0,0,11)
  const {site} = setup(t,[tree])
  const limb = tree.pieces.filter(q => q.branch).sort((a,b) => b.end.x-a.end.x)[0]
  const slab = {kind:'slab', pos:limb.end.clone().add(tree.pos).add(v(0,3,0)), quat:tree.quat.clone(),
    half:v(.3,.24,.3), mass:360, loose:true, fragment:true, contactAfter:0, still:0}
  site.attach(slab,false)
  site.moving.add(slab)
  tick(site,65)
  assert.ok(!limb.hidden && limb.body.isDynamic())
  assert.ok(tree.body.isFixed() && tree.hp<tree.max)
  assert.equal(site.count,0)
})

test('scooter fragments fly and delayed blast reaches the next bike only once', t => {
  const a = bike(0), b = bike(1.45), c = bike(9)
  const {site,events} = setup(t,[a,b,c])
  site.strike(0,site.ray(v(0,.65,2),forward,2.8),forward)
  assert.ok(a.hidden && !b.hidden)
  assert.ok(a.pieces.every(p => p.body.linvel().y > 2))
  assert.equal(compensation(a),36000)
  assert.equal(compensation(a),0)
  tick(site,32)
  assert.ok(b.hidden && !c.hidden)
  assert.equal(events.filter(([kind]) => kind==='blast').length,2)
  assert.equal(site.collateral,2)
  assert.equal(site.count,0)
  site.reset()
  tick(site,15)
  assert.equal(site.destroyed.scooter,0)
})

test('cut wire swings at both free ends, sparks repeatedly and cannot be billed twice', t => {
  const {site,events} = setup(t,[])
  site.lines.add([-6,6,0],[6,6,0],1,.03)
  site.reset()
  const hit = site.ray(v(0,5,4),forward,10)
  assert.equal(hit.part.kind,'wire')
  assert.ok(site.strike(2,hit,forward))
  assert.equal(site.strike(2,hit,forward),false)
  tick(site,72)
  const {nodes,cut} = hit.part
  assert.ok(nodes[cut].p.y < 3 && nodes[cut-1].p.y < 3)
  assert.equal(nodes[0].p.y,6)
  assert.ok(events.filter(([kind]) => kind==='arc').length>3)
  assert.equal(site.destroyed.wire,1)
  assert.equal(site.ray(v(0,5,4),forward,10),null)
  site.reset()
  assert.equal(site.ray(v(0,5,4),forward,10).part.kind,'wire')
})

test('falling pole releases its own wire anchors and leaves the next span intact', t => {
  const pole = fixture('pole',0,5.5,0,.36,11,.36)
  const {site} = setup(t,[pole])
  for (const x of [-10,0,10]) site.lines.add([x,7,0],[x+10,7,0],.6,.03)
  site.reset()
  const line = site.ray(v(5,6.4,4),forward,7).part
  site.strike(2,site.ray(v(0,1.4,5),forward,10),forward)
  tick(site,160)
  assert.equal(site.destroyed.wire,2)
  assert.ok(line.nodes[0].p.y < .2 && line.nodes.at(-1).p.y === 7)
  assert.ok(pole.pos.y < 1 && !pole.hinge)
  assert.equal(site.ray(v(15,6.4,4),forward,7).part.kind,'wire')
})

test('heavy debris can set off a parked scooter without a direct strike', t => {
  const a = bike(0)
  const {site} = setup(t,[a])
  const slab = {kind:'slab', pos:v(0,6,0), quat:a.quat.clone(), half:v(1,.18,1),
    mass:1450, loose:true, fragment:true, contactAfter:0, still:0}
  site.attach(slab,false)
  site.moving.add(slab)
  tick(site,100)
  assert.equal(site.destroyed.scooter,1)
})

test('a cleaned branch stays gone when its tree falls, and a new round restores it', t => {
  const tree = camphor(0,0,10)
  const {site} = setup(t,[tree])
  const limb = tree.pieces.find(q => q.branch)
  site.snap(tree,limb,forward,12)
  assert.ok(site.clearDebris())
  site.advanceCleanup(1.2)
  assert.ok(tree.body.isFixed() && limb.cleared && !limb.body)
  site.release(tree,tree.pos,forward,200,true)
  site.split(tree,false)
  assert.ok(!limb.body && tree.stump.body.isFixed())
  assert.ok(site.clearDebris())
  site.advanceCleanup(1.2)
  tick(site,10)
  assert.equal(site.moving.size+site.falling.size+site.map.size,0)
  site.reset()
  assert.ok(tree.body.isFixed() && !limb.cleared && !tree.stump.cleared)
})

test('cleanup handles a falling pole, a cut wire and scattered scooter parts', t => {
  const pole = fixture('pole',0,5.5,0,.36,11,.36)
  const scooter = bike(8)
  const {site} = setup(t,[pole,scooter])
  site.lines.add([0,7,0],[10,7,0],.6,.03)
  site.reset()
  const wire = site.ray(v(5,6.4,4),forward,7).part
  site.release(pole,pole.pos,forward,250,true)
  site.release(scooter,scooter.pos,forward,250,true)
  assert.ok(site.falling.has(pole) && wire.cut)
  assert.ok(site.clearDebris())
  tick(site,50)
  site.advanceCleanup(1.2)
  assert.equal(site.canClear,false)
  assert.ok(wire.cleared && !wire.active && !pole.body && !site.falling.size)
  assert.ok(scooter.pieces.every(q=>!q.body && q.cleared))
  assert.equal(site.collateral,3)
  site.reset()
  assert.ok(site.strike(2,site.ray(v(5,6.4,4),forward,7),forward))
  assert.ok(!site.moving.size && site.canClear)
  assert.ok(site.clearDebris())
  site.advanceCleanup(1.2)
  assert.equal(site.canClear,false)
})
