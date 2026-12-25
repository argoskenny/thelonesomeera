import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3, PlaneGeometry, MeshStandardMaterial } from 'three'
import { contracts, firstShop } from '../src/street-layout.js'
import { design } from '../src/architecture.js'
import { neighbor, stall } from '../src/neighborhood.js'
import { initialize, Site, compensation } from '../src/physics.js'

await initialize()

for (const side of [1, -1]) {
  test('off-contract arcade collapses without counting toward contract progress, facing '+side, t => {
    const parts = []
    const register = ({ model, ...p }) => parts.push(p)
    design(register)
    const goal = parts.length
    const mat = new MeshStandardMaterial()
    const rect = [0,0,1,1]
    neighbor(register, {
      face: new PlaneGeometry(), wall: mat, steel: mat, photo: mat, sign: mat, homes: mat
    }, {
      building: contracts.length, x: firstShop, front: 0, side, w: 7.39, storeys: 4, shell: 0xd0a7b6,
      house: rect, shop: rect, board: rect
    })
    const site = new Site(parts)
    t.after(() => { site.world.free(); site.queue.free() })
    const dir = new Vector3(0,0,-side)
    for (const x of [firstShop,firstShop-3.5,firstShop+3.5]) {
      const hit = site.ray(new Vector3(x,1.2,side*6),dir,17,true)
      if (hit?.part) site.strike(3, hit, dir)
      for (let i=0; i<12; ++i) site.step()
    }
    for (let i=0; i<300; ++i) site.step()
    assert.equal(site.goal, goal)
    assert.equal(site.count,0)
    assert.equal(site.collateral,parts.length-goal)
    assert.deepEqual(site.fallen,contracts.map(()=>0))
    assert.ok(parts.some(p => p.offsite && p.loose && p.body?.isDynamic()))
    site.reset()
    assert.equal(site.collateral,0)
    assert.ok(parts.every(p => !p.loose))
  })
}

test('partial damage and collapse bill the same neighbour only once', () => {
  const post = { offsite:true, value:6500, max:136, hp:102, billed:0 }
  assert.equal(compensation(post), 3250)
  assert.equal(compensation(post), 0)
  post.loose = true
  assert.equal(compensation(post), 9750)
  assert.equal(compensation(post), 0)
  assert.equal(compensation({ ...post, offsite:false, billed:0 }), 0)
  assert.equal(compensation({ ...post, fragment:true, billed:0 }), 0)
})

test('losing a street stall counter detaches the shelves, canopy and sign', t => {
  const parts = []
  const metal = new MeshStandardMaterial()
  stall(p => parts.push(p), { wall: metal, steel:metal, sign:new MeshStandardMaterial(), face:new PlaneGeometry() },
    { building:0, x:9.66, z:17.77, side:-1, label:1, rect:[0,0,1,1] }, choices => choices[0])
  const site = new Site(parts)
  t.after(() => { site.world.free(); site.queue.free() })
  const dir = new Vector3(0,0,1)
  // Below the independently mounted panel, hit the counter itself.
  const hit = site.ray(new Vector3(9.66,.21,16),dir,2.8,true)
  site.strike(0,hit,dir)
  assert.equal(site.collateral,1)
  for (let i=0; i<90; i++) site.step()
  assert.equal(site.collateral,6)
  assert.equal(site.count,0)
  assert.ok(parts.every(p => p.body.isDynamic()))
})
