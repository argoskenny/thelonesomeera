import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3, MeshStandardMaterial, PlaneGeometry } from 'three'
import { barricade, cover, planter, streetSign, trafficCone } from '../src/furniture.js'
import { initialize, Site, compensation } from '../src/physics.js'
import { fixture, camphor } from '../src/roadside.js'
import { stall } from '../src/neighborhood.js'
import { design } from '../src/architecture.js'
import { yard, firstShop, parking, plants, powerGrid, stands, trees } from '../src/street-layout.js'

await initialize()
const v = (...args) => new Vector3(...args)
const mat = new MeshStandardMaterial()
const rect = [0,0,1,1]
const forward = v(0,0,-1)

function setup(t, ...parts) {
  const site = new Site(parts)
  t.after(() => { site.world.free(); site.queue.free() })
  return site
}

function advance(site, frames) {
  for (let i=0; i<frames; i++) site.step()
}

test('the entire work frontage and both return lanes are clear of overhead spans, trees and parking', () => {
  let left = Infinity, right = -Infinity
  design(p => {
    left = Math.min(left,p.x-p.w/2-5)
    right = Math.max(right,p.x+p.w/2+5)
  })
  function clear(x,z,end=x) {
    if (z < yard.north || z > yard.south) return
    assert.ok(Math.max(x,end)<left || Math.min(x,end)>right,'blocked at '+[x,z,end])
  }
  clear(firstShop-7.39/2,0)
  for (const [x,z] of [...plants,...stands,...parking]) clear(x,z)
  for (const [x,z,h] of trees) {
    const tree = camphor(x,z,h)
    for (const q of [tree.stump,...tree.pieces]) {
      for (const geo of Object.values(q.surfaces)) {
        geo.computeBoundingBox()
        clear(x+q.offset.x+geo.boundingBox.min.x,z,x+q.offset.x+geo.boundingBox.max.x)
      }
    }
  }
  let lines = 0
  powerGrid((x,z)=>clear(x,z), ([x,,z],[end]) => {
    clear(x,z,end)
    lines++
  }, () => .5)
  assert.ok(lines>0)
})

test('cone is kicked once, can be moved again without another charge and resets', t => {
  const cone = trafficCone(0,0)
  const site = setup(t,cone)
  const origin = v(0,0,.48)
  site.bump(origin,v(0,0,1),false)
  assert.ok(!cone.loose)
  site.bump(origin,forward,false)
  assert.equal(site.destroyed.cone,1)
  assert.ok(compensation(cone)>0)
  advance(site,30)
  assert.ok(cone.pos.z<-.45 && Math.abs(cone.quat.x)>.03)
  site.strike(2,{part:cone,normal:v(0,0,1),point:cone.pos.clone()},forward)
  assert.equal(compensation(cone),0)
  assert.equal(site.collateral,1)
  site.reset()
  assert.ok(cone.body.isFixed() && !cone.loose && site.destroyed.cone===0)
  assert.equal(site.ray(v(0,.52,2),forward,3).part,cone)
})

test('a passing tool sweeps a cone but an idle tool cannot displace it', t => {
  const cone = trafficCone(0,0)
  const site = setup(t,cone)
  site.sweep(2,v(0,.35,1))
  advance(site,2)
  assert.ok(!cone.loose)
  site.sweep(2,v(0,.35,.81))
  assert.ok(cone.loose && cone.body.linvel().z<0)
})

test('pot breaks into six independently rotating arcs and a root ball on contact', t => {
  const p = planter(0,0,.5,()=>.4)
  const site = setup(t,p)
  site.bump(v(0,0,1.73),forward,true)
  assert.equal(site.destroyed.planter,1)
  assert.ok(p.hidden && !p.body)
  advance(site,18)
  assert.equal(p.pieces.length,7)
  assert.ok(p.pieces.every(q=>q.body.isDynamic() && q.pos.y>.1))
  assert.ok(p.pieces[0].pos.distanceTo(p.pieces[3].pos)>.5)
  site.reset()
  assert.ok(!p.hidden && p.pieces.every(q=>q.hidden && !q.body))
})

test('barrier can be rammed apart, a low hammer strike can hit an individual leg', t => {
  const p = barricade(0,0,mat,rect)
  const site = setup(t,p)
  assert.equal(site.ray(v(2,.31,0),v(-1,0,0),4),null)
  assert.equal(site.ray(v(2,.31,1.4),v(-1,0,0),4).part,p)
  site.bump(v(1.95,0,0),v(-1,0,0),true)
  assert.ok(p.hidden && p.pieces.every(q=>q.body.isDynamic()))
  assert.equal(site.map.size,3)
  assert.equal(site.count,0)
  assert.equal(site.collateral,1)
  advance(site,30)
  assert.ok(p.pieces[2].pos.x<-.5)
  site.reset()
  assert.equal(site.map.size,5)
})

test('utility lids survive traffic and the nearby wrecking ball but a direct strike lifts them', t => {
  const lid = cover(0,.005,0,.75,.75,mat,rect,0xffffff,true)
  const site = setup(t,lid)
  site.bump(v(0,0,.45),forward,true)
  site.damage(lid,400,lid.pos,forward)
  assert.ok(!lid.loose)
  const down = v(0,-1,0)
  const hit = site.ray(v(0,2,0),down,3)
  assert.equal(hit.part,lid)
  site.strike(0,hit,down)
  advance(site,12)
  assert.ok(lid.pos.y>.4)
})

test('pole nameplate detaches independently or when its support fails', t => {
  const pole = fixture('pole',0,5.5,0,.36,11,.36)
  const sign = streetSign(pole,mat,rect)
  const site = setup(t,pole,sign)
  const hit = site.ray(v(.8,3.8,2),forward,3)
  assert.equal(hit.part,sign)
  site.strike(0,hit,forward)
  assert.ok(sign.loose && !pole.loose)
  site.reset()
  site.damage(pole,200,v(0,1,0),forward)
  assert.equal(site.destroyed.sign,1)
  assert.ok(sign.body.isDynamic())
})

test('hitting the name on a stall leaves the counter and overhead sign intact', t => {
  const parts = []
  stall(p=>parts.push(p),{steel:mat,wall:mat,sign:new MeshStandardMaterial(),face:new PlaneGeometry()},
    {building:0,x:0,z:0,side:1,label:0,rect},a=>a[0])
  const site = setup(t,...parts)
  const hit = site.ray(v(0,.61,2),forward,3)
  assert.equal(hit.part.kind,'sign')
  site.strike(0,hit,forward)
  advance(site,90)
  assert.equal(site.collateral,1)
  assert.ok(!parts[0].loose && !parts.at(-1).loose)
})
