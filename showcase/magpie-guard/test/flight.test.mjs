import test from 'node:test'
import assert from 'node:assert/strict'
import { Line3, Vector3 } from 'three'
import { Flight, Controls, Chase, wrap } from '../src/flight.ts'
import { Guard, perch } from '../src/guard.ts'
import { blocked } from '../src/returnPath.ts'
import { Wood, wingRoom } from '../src/wood.ts'

const v = (x, y, z) => new Vector3(x, y, z)
const signedSpeed = (p) => Math.sin(p.heading) * p.vel.x - Math.cos(p.heading) * p.vel.z
const yawDiff = (a, b) => Math.abs(wrap(a - b))
function setup() {
  const p = new Flight([])
  const c = new Controls()
  c.pitch = 0
  p.pos.set(0, 12, 0)
  p.alt = 12
  p.airborne = true
  return [p, c]
}

for (const hz of [30, 60, 120]) {
  test(
    'Forward flight, banking, rapid reversals of the view and air braking at ' + hz + ' Hz',
    () => {
      const [p, c] = setup()
      function step(count) {
        for (let i = 0; i < count; i++) {
          const yaw = p.heading
          p.update(1 / hz, c)
          assert(p.airborne)
          assert(signedSpeed(p) >= -1e-8, 'reversed relative to the beak')
          assert(yawDiff(p.heading, yaw) <= 5.86 / hz, 'instantaneous heading snap')
        }
      }
      c.press('KeyW')
      step(hz)
      assert(p.speed > 8 && p.pos.z < -6)
      c.press('KeyD')
      step(hz * 0.6)
      assert(p.heading > 0.73 && p.bank < -0.35 && p.vel.x > 4)
      c.lift('KeyD')
      c.yaw = wrap(c.yaw + Math.PI)
      step(hz)
      assert(yawDiff(p.heading, c.yaw) < 0.08)
      c.press('KeyS')
      c.press('ShiftLeft')
      const was = p.pos.clone()
      step(hz)
      const after = p.pos.clone()
      assert(p.speed < 0.05 && !p.sprint)
      assert(was.distanceTo(after) < 2)
      step(hz)
      assert(after.setY(0).distanceTo(p.pos.clone().setY(0)) < 0.02)
      c.press('KeyA')
      step(0.5 * hz)
      assert(p.bank > 0.3 && p.speed < 0.01)
      c.lift('KeyS')
      step(0.5 * hz)
      assert(p.speed > 7)
    },
  )
}

test('Braking on the perch does not launch, reverse or consume stamina', () => {
  const p = new Flight([]),
    c = new Controls(),
    game = new Guard(p, c)
  game.reset(true)
  c.press('KeyS')
  for (let i = 0; i < 90; i++) game.update(1 / 60)
  assert.equal(game.action, 'perch')
  assert(p.pos.equals(perch))
  assert.equal(p.stamina, 100)
})

test('Swept bark contact includes horizontal limbs, sloped trunks and end caps', () => {
  const tree = new Wood()
  tree.add([
    [v(-3, 4, 0), 0.17],
    [v(3, 4, 0), 0.17],
  ])
  const pad = 0.17 + wingRoom
  assert(Math.abs(tree.trace(v(0, 0, 0), v(0, 1, 0), 6) - (4 - pad)) < 1e-6)
  assert(Math.abs(tree.trace(v(5, 4, 0), v(-1, 0, 0), 3) - (2 - pad)) < 1e-6)
  assert.equal(tree.trace(v(5, 4, 0), v(1, 0, 0), 5), Infinity)
  const end = v(0, 4, -8),
    vel = v(2, 0, -17)
  assert(tree.slide(v(-2, 4, 9), end, vel))
  assert(end.z >= pad && end.x > -0.1 && vel.z >= -1e-7)
  assert(tree.trace(end, v(0, 0, 1), 3) === Infinity)
  const [p, c] = setup()
  p.wood.add([
    [v(-2, 7, -1), 0.2],
    [v(2, 17, -1), 0.2],
  ])
  const trunk = new Line3(v(-2, 7, -1), v(2, 17, -1))
  p.vel.z = -21
  c.press('KeyW')
  c.press('ShiftLeft')
  for (let i = 0; i < 16; i++) {
    const prev = p.pos.clone()
    p.update(0.06, c)
    assert(!blocked(prev, p.pos, p))
    // The bird may slide along the slope. Check the shortest distance
    // to the angled centreline, independent of the game's ray test.
    const closest = trunk.closestPointToPoint(p.pos, true, new Vector3())
    assert(closest.distanceTo(p.pos) >= wingRoom + 0.2 - 1e-6)
  }
})
test('A camera above a supporting branch can look up without entering the bird or the bark', () => {
  const [p, c] = setup()
  p.pos.copy(perch)
  p.wood.add(
    [
      [v(-1, -0.05, 0), 0.06],
      [v(1, -0.05, 0), 0.06],
    ],
    0,
    v(perch.x, perch.y - 0.14, perch.z),
  )
  const chase = new Chase()
  for (let i = 0; i < 100; i++) {
    c.pitch = 1.28
    c.yaw = i * 0.0628
    chase.update(1 / 60, i / 60, p, c, false, false, true)
    const delta = chase.cam.position.clone().sub(p.pos)
    const len = delta.length()
    assert(len > 0.6)
    assert.equal(p.wood.trace(p.pos, delta.normalize(), len, 0.04), Infinity)
  }
})

test('A blocked arch detours on E. Both the final approach and the dive check the limb.', () => {
  const p = new Flight([]),
    c = new Controls(),
    game = new Guard(p, c)
  game.reset(true)
  game.update(1 / 60)
  const h = game.active[0],
    mid = perch.clone().lerp(h.head, 0.5)
  p.wood.add([
    [v(mid.x, 0, mid.z), 0.31],
    [v(mid.x, 12, mid.z), 0.26],
  ])
  assert(!game.clear)
  c.press('KeyJ')
  game.update(1 / 60)
  assert.equal(game.action, 'perch')
  game.action = 'free'
  p.airborne = true
  p.pos.copy(h.head).setY(3.4)
  c.press('KeyE')
  for (let i = 0; i < 180; i++) {
    const previous = p.pos.clone()
    game.update(1 / 60)
    assert(!blocked(previous, p.pos, p))
    if (game.action === 'perch') break
  }
  assert.equal(game.action, 'perch')
  assert(p.pos.equals(perch))
})
