import test from 'node:test'
import assert from 'node:assert/strict'
import { Floor, point, dist } from '../src/navigation.js'
import { floorPlan } from '../src/restaurant.js'

const floor = new Floor(floorPlan())

test('a dash cannot skip the narrow screen, round table, world edge or another guest', () => {
  const p = point(2, 4.3)
  floor.move(p, 3, 0)
  assert.ok(p.x > 3 && p.x < 3.35)
  const seat = point(0, 6.74)
  floor.move(seat, 0, -5)
  assert.ok(seat.z > 6.69)
  const guest = point(0, 0)
  floor.move(guest, 0, -5, [point(0, -2)])
  assert.ok(guest.z > -1.5 && guest.z < -1.3)
  floor.move(guest, 0, 30)
  assert.ok(guest.z < 3.32)
  const wall = point(-9, 0)
  floor.move(wall, -6, 0)
  assert.ok(wall.x > -10.67 && wall.x < -10.5)
})

test('a relative plans a detour around a moving guest in the center aisle', () => {
  const start = point(0, 2)
  const goal = point(0, -2)
  const guest = point(0, 0)
  assert.ok(floor.path(start, goal).some((step) => dist(step, guest) < 0.01))
  assert.ok(floor.path(start, goal, [guest]).every((step) => dist(step, guest) >= 0.51))
})

test('raycasting respects aquarium glass, screens and the height of low cover', () => {
  assert.equal(floor.visible(point(-8, 0), point(-4, 0)), false)
  assert.equal(floor.visible(point(2, 4), point(5, 4)), false)
  assert.equal(floor.visible(point(0, 3), point(0, 7)), true)
  const low = new Floor([{ x: 0, z: 0, w: 1, h: 1.24, d: 1 }])
  const observer = point(0, -2)
  const guest = point(0, 1)
  assert.equal(low.visible(observer, guest), true)
  assert.equal(low.visible(observer, { ...guest, crouch: true }), false)
})
