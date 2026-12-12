import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor, loadActors } from '../src/actors.js'

await loadActors()

const bonesOf = actor => actor.root.children.find(node => node.isSkinnedMesh).skeleton.bones
const bootsOf = actor => [bonesOf(actor)[10], bonesOf(actor)[13]]
const point = bone => new Vector3().setFromMatrixPosition(bone.matrixWorld)

test('the moving head and hip hit zones follow the posed skeleton in world space', () => {
  const actor = createActor(2)
  actor.root.position.set(39, 0, -70)
  actor.root.rotation.y = -1.23
  actor.update(0, { active: true })
  const high = actor.zones[0].y
  assert.ok(high > 1.5 && high < 1.72)
  for (let frame = 0; frame < 30; frame++) {
    actor.root.rotation.y += .042
    actor.update(1/60, { active: true, crouch: frame / 29, aimPitch: .12, firing: (frame % 7)/7 })
    actor.root.updateMatrixWorld(true)
    const bones = bonesOf(actor)
    assert.ok(point(bones[2]).distanceTo(actor.zones[0]) < 1e-6)
    assert.ok(point(bones[0]).distanceTo(actor.zones[2]) < 1e-6)
    assert.ok(actor.zones.every((p, i, a) => !i || p.y < a[i-1].y))
  }
  assert.ok(high - actor.zones[0].y > .34)
})

test('at least one boot stays planted during turns, walks, reverse steps and lateral movement', () => {
  const actor = createActor(1), dt = 1/60
  const boots = bootsOf(actor)
  actor.root.updateMatrixWorld(true)
  let previous = boots.map(point)
  for (const [vx, vz, turn] of [[0,1,0], [0,2.55,0], [0,0,3.1], [-1,0,0], [1,0,0], [0,-1.4,0]]) {
    const lifted = [false, false]
    for (let frame = 0; frame < 100; frame++) {
      actor.root.position.x += vx * dt
      actor.root.position.z += vz * dt
      actor.root.rotation.y += turn * dt
      actor.update(dt, { active: true, speed: Math.hypot(vx, vz), vx, vz })
      actor.root.updateMatrixWorld(true)
      const current = boots.map(point)
      assert.ok(current.some((p,i) => p.distanceTo(previous[i]) < 1e-6 && Math.abs(p.y-.101) < .001))
      for (let i=0; i<2; i++) {
        if (current[i].y > .13) lifted[i] = true
        assert.ok(current[i].y >= .1 && current[i].y < .33)
      }
      assert.ok(bonesOf(actor).every(b => b.matrixWorld.elements.every(Number.isFinite)))
      previous = current
    }
    assert.deepEqual(lifted, [true,true])
  }
})

test('falls settle in different directions and death does not carry into a new spawn', () => {
  const directions = new Set()
  for (let i=0; i<6; i++) {
    const actor = createActor(i)
    actor.update(0, { active: true })
    for (let frame=0; frame<96; frame++) actor.update(1/60, { dead: true })
    const head = actor.zones[0].clone()
    directions.add(Math.sign(head.z))
    assert.ok(head.y > .08 && head.y < .42)
    actor.update(1/30, { dead: true })
    assert.ok(head.equals(actor.zones[0]))
    actor.root.position.set(-39, 0, 25)
    actor.update(0, { active: false })
    assert.ok(actor.zones[0].y > 1.52)
    assert.ok(actor.zones[0].distanceTo(new Vector3(-39,1.6,25)) < .34)
  }
  assert.equal(directions.size, 2)
})

test('footstep events follow landings and stop at rest', () => {
  const actor=createActor(3), boots=bootsOf(actor)
  actor.update(0)
  let count=0
  for(let frame=0;frame<180;frame++){
    actor.root.position.z+=1/60
    const landed=actor.update(1/60,{vx:0,vz:1,speed:1})
    if(landed){
      actor.root.updateMatrixWorld(true)
      assert.ok(boots.every(b=>Math.abs(point(b).y-.101)<.001))
      count++
    }
  }
  assert.ok(count>=6&&count<=13)
  for(let frame=0;frame<90;frame++){
    const landed=actor.update(1/60)
    if(frame>=45)assert.equal(landed,false)
  }
})
