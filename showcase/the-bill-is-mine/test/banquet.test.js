import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Scene } from 'three'
import { buildBanquet } from '../src/banquet.js'

// Texture pixels are checked in the browser. The node test needs only a
// drawing surface so the same mesh builders can run without a WebGL context.
function buildTable() {
  const previous = globalThis.document
  const noop = () => {}
  const gradient = () => ({ addColorStop: noop })
  const context = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient,
  }, { get: (target, key) => target[key] ?? noop })
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  try {
    return buildBanquet(new Scene())
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
}

function triangles(root, validate = false) {
  let count = 0
  root.traverseVisible(mesh => {
    if (!mesh.geometry) return
    const { attributes, drawRange, index } = mesh.geometry
    count += Math.min(index.count, drawRange.count) / 3
    if (validate) {
      assert.ok(index.array.every(i => i < attributes.position.count), mesh.name)
      for (const attr of Object.values(attributes)) {
        assert.ok(attr.array.every(Number.isFinite), mesh.name)
      }
    }
  })
  return count
}

test('banquet keeps food depletion across camera distances, then refills on restart', () => {
  const meal = buildTable()
  const camera = new PerspectiveCamera()
  const look = distance => {
    camera.position.set(0, 1, 5 - distance)
    meal.update(0, 0, false, camera)
    return triangles(meal.tray, true)
  }
  const full = look(1)
  const distant = look(8)
  assert.ok(distant > 0 && distant < full / 2)
  assert.equal(meal.eat(), true)
  assert.ok(look(1) < full)
  assert.ok(look(8) < distant)
  let remaining = triangles(meal.tray)
  let bites = 1
  while (meal.eat()) {
    const after = triangles(meal.tray)
    assert.ok(after <= remaining)
    assert.ok(++bites < 200)
    remaining = after
  }
  assert.ok(bites > 10)
  assert.ok(remaining > 0, 'the plates remain')
  meal.reset()
  assert.equal(look(1), full)
  assert.equal(look(8), distant)
})

test('banquet spins, unveils dessert, and rattles nearby crockery when a drink spills', () => {
  const meal = buildTable()
  const cover = meal.tray.getObjectByName('季節水果盤・伸縮蓋')
  const cups = meal.table.children.find(child => child.name === '宴席・clay')
  const positions = cups.geometry.attributes.position.array
  const rest = positions.slice()
  meal.update(0, 0, true)
  assert.equal(cover.visible, false)
  meal.update(0, 0, false)
  assert.equal(cover.visible, true)
  const lidAngle = cover.children[0].rotation.x
  meal.serveFruit()
  meal.turn()
  assert.equal(meal.spill(0), true)
  assert.equal(meal.spill(0), false)
  assert.equal(meal.spill(8), false)
  meal.update(.08, .08)
  assert.ok(meal.tray.rotation.y > 0)
  assert.ok(positions.some((x, i) => x !== rest[i]))
  for (let i = 1; i < 8; i++) assert.equal(meal.spill(i), true)
  for (let i = 0; i < 120; i++) meal.update(1 / 60, i / 60)
  triangles(meal.table, true)
  assert.ok(positions.every((x, i) => x === rest[i]))
  assert.ok(Math.abs(cover.children[0].rotation.x - lidAngle) > 1)
  meal.reset()
  assert.equal(meal.tray.rotation.y, 0)
  assert.equal(cover.children[0].rotation.x, lidAngle)
  assert.equal(meal.spill(0), true)
})
