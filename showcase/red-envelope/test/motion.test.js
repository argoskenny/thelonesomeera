import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Quaternion, Matrix4 } from 'three'
import { inBetween, Follow, Turn } from '../src/motion.js'
import { Footwork } from '../src/footwork.js'

const up = new Vector3(0, 1, 0)
const yaw = (angle) => new Quaternion().setFromAxisAngle(up, angle)

test('wrist follower is independent of display rate and retains momentum when interrupted', () => {
  const targets = [30, 60, 120].map((fps) => {
    const spring = new Follow()
    const palm = new Vector3()
    const hold = new Vector3(0.26, 0.03, 0.14)
    for (let i = 0; i < fps / 10; i++) spring.step(palm, hold, 1 / fps, false, 26, 12)
    const near = palm.clone()
    spring.step(palm, new Vector3(-0.22, 0.12, 0.18), 1 / fps, false, 26, 0.97)
    assert.ok(palm.distanceTo(near) <= 0.97 / fps + 1e-7)
    spring.step(palm, hold, 0, true, 26, 12)
    assert.equal(spring.velocity.length(), 0)
    assert.deepEqual(palm, hold)
    return near
  })
  for (const x of targets) assert.ok(x.distanceTo(targets[0]) < 1e-7)
})

test('a turn through the yaw seam follows the short arc at limited angular speed', () => {
  const turn = new Turn()
  const a = yaw(Math.PI - 0.23)
  const b = yaw(-Math.PI + 0.23)
  turn.step(a, 0, true, 24, 5)
  for (let i = 0; i < 40; i++) {
    const prev = turn.value.clone()
    const next = turn.step(b, 1 / 60, false, 24, 5)
    assert.ok(prev.angleTo(next) <= 5 / 60 + 1e-7)
    assert.ok(next.angleTo(b) <= prev.angleTo(b) + 1e-7)
  }
  assert.ok(turn.value.angleTo(b) < 0.001)
})

test('replay interpolates motion, keeps ownership until contact and leaves recordings untouched', () => {
  const actor = { x: -1, z: 0.2, vx: 1, vz: 0.2, fx: 0.05, fz: -0.999, action: 'heavy', age: 0.12 }
  const a = { t: 1, clock: 0.93, slow: 0.06, p: [actor], owner: 0, props: [[0, 1, 2, 0, 0, 0, 1], null], impact: null }
  const b = {
    t: 1.04,
    clock: 0.942,
    slow: 0.02,
    p: [{ ...actor, x: -0.88, fx: -0.05, age: 0.132 }],
    owner: 1,
    props: [
      [0, 1, 4, ...yaw(1).toArray()],
      [0, 2, 3, 0, 0, 0, 1],
    ],
    impact: { id: 0 },
  }
  const copy = structuredClone([a, b])
  const mid = inBetween(a, b, 1.02)
  assert.ok(Math.abs(mid.clock - 0.936) < 1e-8)
  assert.ok(Math.abs(mid.p[0].age - 0.126) < 1e-8)
  assert.equal(mid.owner, 0)
  assert.equal(mid.impact, null)
  assert.equal(mid.p[0].x, -0.94)
  assert.ok(mid.p[0].fz < -0.99999)
  assert.equal(mid.props[0][2], 3)
  assert.ok(new Quaternion().fromArray(mid.props[0], 3).angleTo(yaw(0.5)) < 1e-6)
  assert.equal(mid.props[1], null)
  assert.equal(inBetween(a, b, b.t).owner, 1)
  assert.deepEqual([a, b], copy)
})

for (const [role, size, side] of [
  ['uncle', 1, -1],
  ['aunt', 0.93, 1],
]) {
  test(role + ' plants both feet during advance, reversal, sidestep and pivot', () => {
    for (const direction of ['straight', 'lateral', 'pivot']) {
      const gait = new Footwork(size, side)
      const prior = [null, null]
      const hits = [0, 0]
      for (let i = 0; i < 240; i++) {
        const t = i / 60
        const walk = t <= 2 ? t : 4 - t
        const location = new Vector3(
          direction === 'lateral' ? walk * 1.1 : 0,
          0,
          direction === 'straight' ? 1.75 * walk : 0,
        )
        const mat = new Matrix4().compose(
          location,
          yaw(direction === 'pivot' ? t * 1.4 : 0),
          new Vector3().setScalar(size * 0.01),
        )
        gait.update({ matrixWorld: mat, inverse: mat.clone().invert(), dt: 1 / 60, reset: i === 0, action: 'walk' })
        gait.feet.forEach((foot, j) => {
          const world = foot.position.clone().applyMatrix4(mat)
          assert.ok(Number.isFinite(world.length()))
          if (!foot.lift && prior[j]) {
            assert.ok(world.distanceTo(prior[j]) < 0.001, direction + ' sliding foot ' + j + ' at ' + i)
            hits[j]++
          }
          prior[j] = foot.lift ? null : world
        })
      }
      assert.ok(
        hits.every((n) => n > 25),
        direction + ' has no support phase',
      )
    }
  })
}
