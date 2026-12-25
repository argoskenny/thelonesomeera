import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { contracts, perimeter, yard, lanes, gateWidth } from '../src/street-layout.js'
import { design } from '../src/architecture.js'
import { siteFence } from '../src/fence.js'
import { buildings } from '../src/debris.js'
import { neighbor } from '../src/neighborhood.js'
import { fixture } from '../src/roadside.js'
import { crossingSignal } from '../src/furniture.js'
import { initialize, Site } from '../src/physics.js'

await initialize()
const v = (...xyz) => new T.Vector3(...xyz)
function setup(t,parts) {
  const site = new Site(parts)
  t.after(() => { site.world.free(); site.queue.free() })
  return site
}

test('nine adjoining frames form a compact block without overlapping colliders', () => {
  const members = contracts.map(()=>[])
  design(p=>{
    const box = new T.Box3().setFromCenterAndSize(v(p.x,p.y,p.z),v(p.w,p.h,p.d))
    members[p.building].push({box,kind:p.kind})
  })
  const frames = members.map(group=>{
    const bounds = new T.Box3()
    for (const {box,kind} of group) if (kind==='column') bounds.union(box)
    return bounds
  })
  for (const [i,a] of frames.entries()) {
    for (const j of [i+1,i+3]) {
      if (j>=frames.length || (j===i+1 && i%3===2)) continue
      const b = frames[j]
      const gap = j===i+1 ? b.min.x-a.max.x : a.min.z-b.max.z
      assert.ok(gap>0 && gap<.15)
      for (const p of members[i]) for (const q of members[j]) {
        assert.ok(!p.box.intersectsBox(q.box), i+' '+p.kind+' overlaps '+j+' '+q.kind)
      }
    }
  }
})

test('all eight gates connect to clear routes around the fenced block', () => {
  assert.equal(new Set(contracts.map(p=>p.x+','+p.z)).size,9)
  for (const axis of ['x','z']) assert.equal(new Set(contracts.map(p=>p[axis])).size,3)
  const radius = 1.65
  function clearance(p) {
    for (const x of lanes.x) assert.ok(Math.abs(x-p.x)>p.w/2+radius)
    for (const z of lanes.z) assert.ok(Math.abs(z-p.z)>p.d/2+radius)
  }
  design(p=>{
    assert.ok(p.x-p.w/2>yard.west && p.x+p.w/2<yard.east)
    assert.ok(p.z-p.d/2>yard.north && p.z+p.d/2<yard.south)
    if (p.y-p.h/2<2.85) clearance(p)
  })
  siteFence(clearance,Array(4).fill(new T.MeshStandardMaterial()))
  for (const cross of [false,true]) {
    for (const edge of cross ? [yard.west,yard.east] : [yard.south,yard.north]) {
      const sections = perimeter.filter(p=>p.cross===cross && (cross?p.x:p.z)===edge)
      assert.equal(sections.filter(p=>p.entry).length,4)
      const length = cross ? yard.south-yard.north : yard.east-yard.west
      assert.ok(Math.abs(sections.reduce((sum,p)=>sum+p.span,0)+2*gateWidth-length)<.001)
    }
  }
})

test('fence panels stop hits, detach on impact without contract progress and return on restart', t => {
  const panels = []
  siteFence(p=>panels.push(p),Array(4).fill(new T.MeshStandardMaterial()))
  const site = setup(t,panels)
  for (const dir of [v(1,0,0),v(-1,0,0),v(0,0,1),v(0,0,-1)]) {
    const hit = site.ray(v(0,1,-24),dir,60)
    assert.equal(hit.part.kind,'fence')
    site.strike(2,hit,dir)
    assert.ok(hit.part.loose && hit.part.body.isDynamic())
  }
  assert.equal(site.destroyed.fence,4)
  assert.equal(site.count,0)
  assert.equal(site.collateral,4)
  site.reset()
  assert.ok(panels.every(p=>!p.loose && p.body.isFixed()))
})

test('both cross-street facades face the road and are independent off-site structures', t => {
  const parts = []
  const mat = new T.MeshStandardMaterial()
  const rect = [0,0,1,1]
  for (const side of [-1,1]) {
    neighbor(p=>parts.push(p), { face:new T.PlaneGeometry(), wall:mat, steel:mat, photo:mat,
      sign:mat, homes:mat }, { building:side>0 ? 1 : 0, x:0, front:-100*side, side, w:10.03,
      storeys:3, shell:0xb1ada1, house:rect, shop:rect, board:rect, outer:true, cross:true })
  }
  const site = setup(t,parts)
  for (const side of [-1,1]) {
    const dir = v(side,0,0)
    const hit = site.ray(v(92*side,1,0),dir,16)
    assert.equal(hit.part.kind,'column')
    assert.ok(hit.part.offsite && Math.abs(hit.point.x-100*side)<.22)
    assert.ok(site.strike(3,hit,dir))
    assert.ok(hit.part.loose)
  }
  assert.ok(site.collateral>0)
  assert.equal(site.count,0)
})

test('a signal can be knocked down directly or carried down by its pole', t => {
  const pole = fixture('pole',41,5.5,1.25,.36,11,.36)
  const signal = crossingSignal(pole,1)
  const site = setup(t,[pole,signal])
  const dir = v(1,0,0)
  const hit = site.ray(v(35,5.05,3.9),dir,10)
  assert.equal(hit.part,signal)
  site.strike(2,hit,dir)
  assert.ok(signal.loose && !pole.loose)
  site.reset()
  site.strike(2,site.ray(v(35,1.5,1.25),dir,10),dir)
  assert.ok(signal.loose && pole.loose)
})

test('view changes retain the right facade crop and tint when the visible instances are repacked', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(65,1,.1,265)
  const mat = new T.MeshStandardMaterial(), geo = new T.PlaneGeometry()
  mat.userData.atlas = true
  const parts = [-60,-71,61].map((z,i) => {
    const mesh = new T.Mesh(geo,mat)
    mesh.userData = {crop:[i*.25,.1,.5,.8],tint:[0xff0000,0x00ff00,0x0000ff][i]}
    return {pos:v(0,2,z), half:v(1,1,1), quat:new T.Quaternion(), model:new T.Group().add(mesh)}
  })
  const draw = buildings(scene,parts)
  draw(camera,true)
  const batch = scene.children[0]
  assert.equal(batch.count,2)
  parts[0].hidden=true
  draw(camera)
  assert.equal(batch.count,1)
  assert.equal(batch.geometry.attributes.crop.getX(0),.25)
  const color = new T.Color()
  batch.getColorAt(0,color)
  assert.equal(color.getHex(),0x00ff00)
  camera.rotation.y=Math.PI
  draw(camera)
  assert.equal(batch.count,1)
  assert.equal(batch.geometry.attributes.crop.getX(0),.5)
  batch.getColorAt(0,color)
  assert.equal(color.getHex(),0x0000ff)
  camera.rotation.y=0
  parts[0].hidden=false
  draw(camera,true)
  assert.equal(batch.count,2)
})
