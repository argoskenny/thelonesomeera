import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createCourse } from '../src/course.js'
import { createWalker } from '../src/traffic-models.js'

const crossings = createCourse().traffic.filter(a => a.kind === 'walker')

// Measure the actual shoe mesh above the .018 m crosswalk paint. The model
// mount is .014 m above the road, so a planted sole should be near .004.
function soleHeight(shoe) {
  const vertices = shoe.children[0].geometry.attributes.position
  const vertex = new Vector3()
  let y = Infinity
  shoe.updateMatrix()
  for (let i = 0; i < vertices.count; i++) {
    vertex.fromBufferAttribute(vertices, i).applyMatrix4(shoe.matrix)
    y = Math.min(y, vertex.y)
  }
  return y
}

test('all four walking speeds keep a support foot planted without skating', () => {
  assert.equal(new Set(crossings.map(a => a.style)).size, 4)
  for (const plan of crossings) {
    const walker = createWalker(plan.style)
    const shoes = ['left-shoe', 'right-shoe'].map(name => walker.root.getObjectByName(name))
    const direction = Math.sign(plan.vx)
    const a = { ...plan, lane: plan.x }
    let contacts = 0, lifts = 0
    const previous = new Map()
    for (let i = 0; i < 120; i++) {
      a.x = -direction + plan.vx * i / 60
      walker.update(1 / 60, a)
      const heights = shoes.map(soleHeight)
      assert.ok(Math.abs(Math.min(...heights) - .004) < .002)
      if (Math.max(...heights) > .042) lifts++
      for (const shoe of shoes) {
        if (Math.abs(shoe.rotation.x) > .001) {
          previous.delete(shoe)
          continue
        }
        const x = a.x - direction * shoe.position.z
        if (previous.has(shoe)) {
          assert.ok(Math.abs(previous.get(shoe) - x) < .0001)
          contacts++
        }
        previous.set(shoe, x)
      }
    }
    assert.ok(lifts > 20 && contacts > 30)
  }
})

test('waiting for a bike settles both feet on the ground', () => {
  const walker = createWalker()
  const plan = crossings[0]
  walker.update(.016, { ...plan, lane: plan.x, x: .3, rest: 1 })
  for (const name of ['left-shoe', 'right-shoe']) {
    const shoe = walker.root.getObjectByName(name)
    assert.equal(Math.abs(shoe.rotation.x), 0)
    assert.ok(Math.abs(soleHeight(shoe) - .004) < .002)
  }
})
