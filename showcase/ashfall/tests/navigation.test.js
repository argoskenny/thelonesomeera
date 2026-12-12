import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { navigation } from '../src/navigation.js'

const box = (x,z,w,d,h=2,yaw=0) => ({x,z,w,d,h,yaw})
const near = (value, expected) => assert.ok(Math.abs(value-expected) < 1e-5, `${value} ≠ ${expected}`)
const up = new Vector3(0,1,0)

test('a disk sliding along a rotated thin wall cannot tunnel through it', () => {
  const yaw = .83
  const nav = navigation([box(0,0,8,.02,2,yaw)])
  const p = new Vector3(-1,1.65,2).applyAxisAngle(up,yaw)
  const d = new Vector3(2,0,-5).applyAxisAngle(up,yaw)
  nav.move(p,d.x,d.z,.25)
  p.applyAxisAngle(up,-yaw)
  near(p.x,1)
  near(p.z,.26)
  near(p.y,1.65)
})

test('collisions follow the round disk at the outer corner', () => {
  const nav = navigation([box(0,0,2,2)])
  const p = {x:2,z:2}
  nav.move(p,-.7,-.7,.36)
  near(p.x,1.3)
  near(p.z,1.3)
  nav.move(p,-.5,-.5,.36)
  near(p.x,1+.36/Math.SQRT2)
  near(p.z,1+.36/Math.SQRT2)
})

test('embedded spawns resolve and inside corners stop both axes', () => {
  const nav = navigation([box(0,0,.1,10),box(0,0,10,.1)])
  const p = {x:.03,z:.03}
  nav.move(p,0,0,.32)
  near(p.x,.37)
  near(p.z,.37)
  nav.move(p,-.53,-.46,.32)
  near(p.x,.37)
  near(p.z,.37)
  nav.move(p,.32,.31,.32)
  near(p.x,.69)
  near(p.z,.68)
})

test('ray returns the nearest world point and outward normal in Three yaw convention', () => {
  const yaw = -.68
  const front = new Vector3(0,0,1).applyAxisAngle(up,yaw)
  const center = new Vector3(-3,1,-4)
  const from = center.clone().addScaledVector(front,5)
  const dir = front.clone().negate()
  const nav = navigation([box(-3,-4,1,1),box(-3,-4,5,2,2,yaw)])
  const hit = nav.ray(from,dir)
  assert.ok(hit.point.isVector3 && hit.normal.isVector3)
  near(hit.distance,4)
  near(hit.point.distanceTo(center.clone().add(front)),0)
  near(hit.normal.distanceTo(front),0)
  assert.equal(nav.ray(from,dir,3.99),null)
  // From inside both boxes the closer exit belongs to the inner one.
  near(nav.ray(center,front).distance,.5/front.z)
})

test('rays distinguish low cover, top surfaces, ground and empty sky', () => {
  const nav = navigation([box(0,0,1,1,.86)])
  assert.equal(nav.ray(new Vector3(0,1,4),new Vector3(0,0,-1)),null)
  const down = up.clone().negate()
  const cover = nav.ray(new Vector3(0,2,0),down)
  near(cover.distance,1.14)
  near(cover.normal.distanceTo(up),0)
  const ground = nav.ray(new Vector3(2,2,3),down)
  near(ground.distance,2)
  near(ground.point.y,0)
  assert.equal(nav.ray(new Vector3(2,2,3),up),null)
})

test('agents navigate out of a dead end, then follow a changed goal', () => {
  const nav = navigation([box(0,0,.2,6),box(-2,3,4,.25),box(-2,-3,4,.25)])
  const walkers = Array.from({length:10}, (_,i) => ({ x:-1-i*.18, z:i*.4-2 }))
  for (const goal of [{x:2,z:0},{x:-1,z:0}]) {
    for (let frame=0;frame<340;frame++) {
      for (const p of walkers) {
        if (Math.hypot(goal.x-p.x,goal.z-p.z)<.1) continue
        const dir = nav.chase(p,goal)
        near(Math.hypot(dir.x,dir.z),1)
        nav.move(p,dir.x*.065,dir.z*.065)
        if (Math.abs(p.z)<3) assert.ok(Math.abs(p.x) >= .46-1e-5)
      }
    }
    for (const p of walkers) assert.ok(Math.hypot(p.x-goal.x,p.z-goal.z)<.1)
  }
})

test('direct sight takes a straight path and disconnected paths stop', () => {
  const nav = navigation([box(0,0,.09,100)])
  const start = {x:-5,z:0}
  assert.deepEqual(nav.chase(start,{x:-2,z:4}),{x:.6,z:.8})
  assert.deepEqual(nav.chase(start,start),{x:0,z:0})
  assert.deepEqual(nav.chase(start,{x:5,z:0}),{x:0,z:0})
})

test('a smaller target touching cover stays in place as a larger agent approaches', () => {
  const nav = navigation([box(0,0,1,6)])
  const target = Object.freeze({x:.81,z:.17})
  const from = {x:2,z:.17}
  const dir = nav.chase(from,target,.36)
  near(dir.x,-1)
  near(dir.z,0)
  nav.move(from,dir.x*2,0,.36)
  near(from.x,.86)
  assert.deepEqual(nav.chase(from,target,.36),{x:0,z:0})
})
