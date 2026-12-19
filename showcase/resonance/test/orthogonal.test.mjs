import test from 'node:test'
import assert from 'node:assert/strict'
import { Orthogonal, nextMovement } from '../src/orthogonal.js'

test('an oblique gesture has two perpendicular strokes and a square joint', () => {
  const rects = []
  const plot = Object.assign(Object.create(Orthogonal.prototype), {
    hx: 500,
    hy: 500,
    rect: (x, y, a, b) => rects.push([Math.abs(a - x), Math.abs(b - y)]),
  })
  plot.strings({
    time: 1,
    space: 0.5,
    strokes: [
      [
        { x: 0.25, y: 0.25, time: 0 },
        { x: 0.75, y: 0.75, time: 1 },
      ],
    ],
  })
  assert.equal(rects.length, 15)
  assert.equal(rects.filter(([w, h]) => w > 500 && h < 3).length, 7)
  assert.equal(rects.filter(([w, h]) => h > 500 && w < 3).length, 7)
  assert.deepEqual(rects.at(-1), [4, 4])
})

test('a charged release picks a different orthogonal composition', () => {
  const groups = [
    [0, 3, 6],
    [1, 5, 7],
    [2, 4],
  ]
  for (const group of groups)
    for (const source of group) {
      for (let k = 0; k < 128; k++) {
        const target = nextMovement(source, k / 128)
        assert.ok(Number.isInteger(target) && target >= 0 && target < 8)
        assert.ok(!group.includes(target))
      }
    }
})
