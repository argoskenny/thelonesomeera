import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { contracts } from '../src/street-layout.js'
import { design } from '../src/architecture.js'
import { initialize, Site, stepSize, tools } from '../src/physics.js'

await initialize()

// Use the actual buildings. Only the Three.js render groups are unnecessary here.
const plan = []
design(({ model, ...part }) => plan.push(part))
const forward = new Vector3(0, 0, -1)
const hammer = 0, breaker = 1, excavator = 2, ball = 3

function setup(t, onEvent) {
  const site = new Site(plan.map(part => ({ ...part })), [], onEvent)
  t.after(() => {
    site.world.free()
    site.queue.free()
  })
  return site
}

function advance(site, seconds) {
  for (let i = 0; i < Math.round(seconds / stepSize); i++) site.step()
}

function aim(site, tool, x, y, z = 2) {
  return site.ray(new Vector3(x, y, z), forward, tools[tool].reach, true)
}

function breakAt(site, tool, hit) {
  for (let i = 0; i < 20 && !hit.part.loose; i++) site.strike(tool, hit, forward)
  assert.ok(hit.part.loose)
}

test('the street stays intact at rest and tools respect their reach', t => {
  const site = setup(t)
  advance(site, 2)
  assert.equal(site.count, 0)
  assert.equal(site.moving.size, 0)
  assert.ok(site.parts.every(p => p.body.isFixed() && p.hp === p.max))
  const miss = aim(site, hammer, 1.8, 1.3, 7)
  assert.equal(miss, null)
  assert.equal(site.strike(hammer, miss, forward), false)
  assert.equal(aim(site, excavator, 1.8, 1.3, 7).part.kind, 'column')
})

test('a hammer shatters storefront glass, bends a shutter and only cracks a concrete post', t => {
  const site = setup(t)
  const pane = aim(site, hammer, 0, 1.2, .2)
  const shutter = aim(site, hammer, 3.6, 1.2, .2)
  const post = aim(site, hammer, 1.8, 1.3)
  assert.deepEqual([pane, shutter, post].map(h => h.part.kind), ['glass', 'metal', 'column'])
  for (const hit of [pane, shutter, post]) site.strike(hammer, hit, forward)
  assert.ok(pane.part.hidden && site.fragments.filter(p => p.kind === 'glass').length > 1)
  assert.ok(shutter.part.bent && shutter.part.body.isDynamic())
  assert.ok(post.part.body.isFixed() && post.part.hp > 0 && post.part.hp < post.part.max)
})

test('boarding detaches with the window and resets without adding contract targets', t => {
  const site = setup(t)
  const hit = aim(site,hammer,0,1.2,.2)
  const boards = hit.part.pieces
  assert.equal(boards.length,3)
  assert.ok(boards.every(q => q.hidden && !q.body))
  site.strike(hammer,hit,forward)
  assert.equal(site.count,1)
  assert.equal(site.collateral,0)
  assert.ok(boards.every(q => !q.hidden && q.body.isDynamic()))
  const mass = [...site.fragments,...boards].reduce((sum,q) => sum+q.mass,0)
  assert.ok(Math.abs(mass-hit.part.mass)<.01)
  advance(site,.35)
  assert.ok(boards[0].pos.distanceTo(boards[1].pos) > 1)
  advance(site,1.25)
  assert.ok(boards.every(q => q.pos.y < .25 && q.pos.y > 0))
  site.reset()
  assert.ok(boards.every(q => q.hidden && !q.body))
})

test('an off-centre strike changes the cut and gives the fragments mass and momentum', t => {
  const site = setup(t)
  const lowerPiece = y => {
    site.reset()
    const hit = aim(site, hammer, 1.8, y)
    breakAt(site, hammer, hit)
    const chips = site.fragments.filter(p => p.kind === 'column')
    assert.ok(chips.length > 1 && chips.every(p => p.body.isDynamic()))
    assert.ok(chips.some(p => p.body.linvel().z < 0))
    const mass = chips.reduce((sum, p) => sum + p.mass, 0)
    assert.ok(Math.abs(mass - hit.part.mass) < .001)
    return chips.sort((a, b) => a.pos.y - b.pos.y)[0]
  }
  assert.ok(lowerPiece(.8).mass < lowerPiece(1.93).mass)
})

test('the breaker targets one member while machinery transfers force across joints', t => {
  const site = setup(t)
  function footprint(tool) {
    site.reset()
    const hit = aim(site, tool, 1.8, 1.3)
    site.strike(tool, hit, forward)
    return site.parts.filter(p => p.hp < p.max)
  }
  const local = footprint(breaker)
  assert.equal(local.length, 1)
  assert.equal(local[0].kind, 'column')
  assert.ok(!local[0].loose)
  const bucket = footprint(excavator)
  assert.ok(bucket.length > local.length && bucket.some(p => p.loose))
  assert.ok(footprint(ball).length > bucket.length)
})

test('loss of a post propagates up the supported bays over successive physics steps', t => {
  const site = setup(t)
  const hit = aim(site, breaker, 1.8, 1.3)
  const above = site.parts.find(p => p.base === hit.part)
  breakAt(site, breaker, hit)
  const direct = site.count
  assert.ok(above && !above.loose)
  advance(site, 1.5)
  assert.ok(above.loose && site.count > direct)
  assert.ok(site.fallen[1] < site.totals[1])
  assert.ok(site.parts.every(p => p.building === 1 || (!p.loose && p.hp === p.max)))
})

test('the north row faces the perimeter and chips on its exposed face', t => {
  const site = setup(t)
  const {z} = contracts[7]
  const dir = new Vector3(0,0,1)
  const hit = site.ray(new Vector3(1.8,1.3,z-2),dir,tools[hammer].reach)
  assert.equal(hit.part.building,7)
  assert.equal(hit.part.kind,'column')
  site.strike(hammer,hit,dir)
  assert.ok(hit.part.scar.z>0)
  assert.ok(hit.part.scar.clone().applyQuaternion(hit.part.quat).add(hit.part.pos).distanceTo(hit.point)<.001)
})

test('all nine buildings can collapse into rotating, colliding and settling debris', t => {
  let contacts = 0
  const site = setup(t, event => { if (event === 'land') contacts++ })
  // Work inward through the exposed ground floor. Never start a ray inside
  // a neighbouring building, or hit an upper floor to force the collapse.
  assert.equal(contracts.length,9)
  assert.equal(site.totals.length,contracts.length)
  for (const address of [0,1,2,6,7,8,3,4,5]) {
    const {x,z,facing} = contracts[address]
    const dir = new Vector3(0,0,-facing)
    for (let pass=0; pass<3; pass++) {
      for (const dx of [-1.8, 1.8, -5.4, 5.4]) {
        const origin = new Vector3(x+dx,1.2,z+6*facing)
        const hit = site.ray(origin,dir,tools[ball].reach,true)
        if (hit?.part && hit.part.building===address) site.strike(ball,hit,dir)
        advance(site,.1)
      }
    }
    if (address===0) {
      // Adjacent walls can take shrapnel, but keep independent support.
      assert.ok(site.fallen[0] > site.totals[0]/2)
      assert.ok(site.fallen.every((n,i)=>i===0 || n<site.totals[i]*.1))
      assert.equal(site.fallen[8],0)
    }
  }
  advance(site, 7)
  assert.deepEqual(site.fallen, site.totals)
  assert.equal(site.count, site.parts.length)
  assert.ok(contacts > 0)
  for (const building of contracts.keys()) {
    const rubble = [...site.map.values()].filter(p => p.building === building)
    assert.ok(rubble.length > 25)
    assert.ok(rubble.every(p => p.pos.y > -.5 && p.pos.y < 9))
    assert.ok(rubble.some(p => p.pos.y < .6))
    assert.ok(rubble.some(p => p.pos.y > 1 && Math.abs(p.quat.w) < .98))
    assert.ok(rubble.some(p => p.body.isSleeping()))
  }
})

test('reset removes the rubble and restores hit testing on the original structure', t => {
  const site = setup(t)
  const impact = aim(site, ball, 1.8, 1.3)
  site.strike(ball, impact, forward)
  advance(site, .5)
  assert.ok(site.fragments.length && site.count)
  site.reset()
  assert.equal(site.map.size, site.parts.length)
  assert.equal(site.fragments.length, 0)
  assert.equal(site.moving.size, 0)
  assert.equal(site.time, 0)
  assert.equal(site.count, 0)
  assert.ok(site.parts.every(p => p.body.isFixed() && p.hp === p.max && !p.hidden && !p.bent))
  assert.equal(aim(site, hammer, 1.8, 1.3).part, impact.part)
})

test('the moving cab deflects debris without obstructing the targeting ray', t => {
  const site = setup(t)
  site.placeDriver(new Vector3(1.8, 0, 6), true)
  advance(site, .1)
  const hit = aim(site, excavator, 1.8, 1.4, 9)
  assert.equal(hit.part.kind, 'column')
  assert.ok(site.driver.isKinematic())
  const before = site.driver.handle
  site.placeDriver(new Vector3(1.8, 0, 4), true)
  site.step()
  assert.equal(site.driver.translation().z, 4)
  site.placeDriver(new Vector3(1.8, 0, 4), false)
  assert.notEqual(site.driver.handle, before)
  assert.equal(aim(site, ball, 1.8, 1.4, 7).part, hit.part)
})

test('a swinging ball moves loose rubble independently of the aimed strike', t => {
  const site = setup(t)
  const point = new Vector3(0, 1, 4)
  const piece = site.parts.find(p => p.kind === 'prop')
  site.release(piece, null, null, 0, false)
  piece.body.setTranslation(point, true)
  piece.body.setLinvel(new Vector3(), true)
  for (let i = 0; i < 18; ++i) {
    site.sweep(ball, new Vector3(0, 1, 7 - .18 * i))
    site.step()
  }
  assert.ok(piece.pos.z < 3.8)
  site.sweep(ball, null)
  assert.equal(site.head, null)
})

for (const tool of [excavator, ball]) {
  test('heavy tool ' + tool + ' can aim past loose material and releases its moving hull after the stroke', t => {
    const site = setup(t)
    const panel = site.parts.find(p => p.kind === 'wall')
    site.release(panel, null, null, 0, false)
    panel.body.setTranslation(new Vector3(1.8, 1.5, 5), true)
    panel.body.setLinvel(new Vector3(), true)
    site.step()
    const from = new Vector3(1.8, 1.5, 9)
    assert.equal(site.ray(from, forward, tools[tool].reach).part, panel)
    const hit = site.ray(from, forward, tools[tool].reach, true)
    assert.equal(hit.part.kind, 'column')
    site.sweep(tool, new Vector3(1.8, 1.5, 6))
    site.step()
    site.strike(tool, hit, forward)
    assert.ok(hit.part.loose)
    site.sweep(tool, null)
    assert.equal(site.head, null)
  })
}

test('a slab splits into convex cells with conserved mass and inherited spin', t => {
  const site = setup(t)
  const p = site.parts.find(p => p.kind === 'slab')
  site.release(p,null,null,0,false)
  p.body.setAngvel(new Vector3(0,1,0),true)
  site.shatter(p,p.pos.clone().add(new Vector3(.6,0,-.6)),forward,0)
  const chips = site.fragments
  assert.ok(p.hidden && chips.length >= 6)
  assert.ok(Math.abs(chips.reduce((sum,c) => sum+c.mass,0) - p.mass) < .001)
  assert.ok(chips.every(q => q.collider.vertices().length > 24 && q.cell && q.body.isDynamic()))
  assert.ok(chips.some(q => q.body.linvel().x < -.5) && chips.some(q => q.body.linvel().x > .5))
})

test('simultaneous loss of a floor creates temporary joints that release during impact', t => {
  const site = setup(t)
  const [a,b] = site.structures[1][2].slabs
  site.release(a,null,null,0,false)
  site.release(b,null,null,0,false)
  assert.equal(site.ties.size, 1)
  site.shatter(a,a.pos.clone(),forward,65)
  assert.equal(site.ties.size, 0)
})

test('cleanup retires sleeping rubble and joints without changing the contract or clearing later hits', t => {
  const site = setup(t)
  assert.equal(site.clearDebris(),false)
  const [a,b,c,d] = site.structures[1][2].slabs
  site.release(a,null,null,0,false)
  site.release(b,null,null,0,false)
  site.release(c,null,null,0,false)
  site.shatter(c,c.pos,forward,65)
  const chips = [...site.fragments]
  for (const q of chips) q.body.sleep()
  const handles = chips.map(q => q.collider.handle)
  const before = [...site.fallen]
  const remaining = site.parts.filter(p => !p.loose)
  assert.ok(site.ties.size && chips.length)
  assert.ok(site.clearDebris())
  assert.equal(site.clearDebris(),false)
  assert.equal(site.ties.size,0)
  assert.equal(site.moving.size,0)
  assert.ok(handles.every(id => !site.map.has(id)))
  assert.ok(remaining.every(p => p.body?.isFixed()))
  assert.deepEqual(site.fallen,before)
  assert.equal(site.count,3)
  site.advanceCleanup(.55)
  assert.ok(chips.every(q => q.fade === .5 && !q.body))
  site.release(d,null,null,0,false)
  site.shatter(d,d.pos,forward,65)
  const fresh = [...site.moving]
  site.advanceCleanup(.56)
  assert.ok(fresh.length && fresh.every(p => p.body.isDynamic()))
  assert.deepEqual(site.fragments,fresh)
  assert.equal(site.clearing.length,0)
  assert.equal(site.count,4)
  assert.ok(site.clearDebris())
  site.reset()
  site.advanceCleanup(2)
  assert.equal(site.count+site.clearing.length+site.fragments.length,0)
  assert.ok(a.body.isFixed() && !a.hidden && !a.fade)
})
