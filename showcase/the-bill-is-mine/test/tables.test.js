import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { makeKit } from '../src/restaurant-kit.js'
import { seating } from '../src/restaurant-furniture.js'
import { physics, ready } from '../src/props.js'
import { diningSpots } from '../src/knockback.js'

test('the four actual banquet layouts break apart under gravity, tip over and reset', async () => {
  const scene = new Scene()
  const settings = []
  const noop = () => {}
  const context = new Proxy({}, { get: () => noop })
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  try {
    seating(scene, makeKit(), [], settings)
  } finally {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  }
  await ready()
  const engine = physics(scene, settings)
  const up = (m) => new Vector3(0, 1, 0).applyQuaternion(m.quaternion).y
  const saved = settings.map((s) => s.loose.children.map((m) => m.position.clone()))
  for (const [index, s] of settings.entries()) {
    const { x, z } = diningSpots[index]
    assert.equal(s.origin.position.x, x)
    assert.equal(s.origin.position.z, z)
    engine.crash({ index, x: Math.sign(x), z: 0, speed: 8.5 }, false)
    assert.ok(!s.intact.visible && s.loose.visible)
  }
  for (let i = 0; i < 22; i++) engine.step(1 / 60)
  for (const s of settings) {
    const parts = s.loose.children
    assert.ok(parts.filter((o) => o.name === 'chair' && up(o) < 0.5).length >= 3)
    assert.ok(parts.filter((o) => o.name === 'plate' && o.position.y > 1.1).length >= 3)
    assert.ok(parts.find((o) => o.name === 'pot').position.y > 1.2)
  }
  for (let i = 0; i < 55; i++) engine.step(1 / 60)
  for (const s of settings) {
    assert.ok(up(s.loose.getObjectByName('table')) < 0, 'table must rotate past vertical')
    for (const o of s.loose.children) assert.ok(o.position.y > -0.2 && o.position.y < 3.9)
  }
  engine.clear()
  for (const [index, s] of settings.entries()) {
    assert.ok(s.intact.visible && !s.loose.visible)
    s.loose.children.forEach((o, i) => assert.ok(o.position.equals(saved[index][i])))
    assert.equal(up(s.loose.getObjectByName('table')), 1)
  }
})
