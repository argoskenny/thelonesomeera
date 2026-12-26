import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCourse } from '../src/course.js'
import { newRace } from '../src/race.js'
import { createRollout } from '../src/rollout.js'

for (const stage of ['day', 'night', 'sunset']) {
  test(stage + ' rolls through the line without changing race results or exhausting the road', () => {
    const course = createCourse(stage)
    const race = Object.freeze({ ...newRace(), time: 153.12, finished: true, d: course.length, count: 93,
      speed: 114, peak: 114, x: -4.05, lean: -.87, boost: 1, air: 1.3, dy: 4.1 })
    const step = createRollout(race, course)
    let travel = 0
    for (let i = 0; i < 3600; i++) {
      const view = step(1 / 30)
      const next = view.d - course.length + view.scroll
      assert.ok(next > travel && next - travel <= 114 / 30)
      assert.ok(view.d < course.sections.at(-1).end - 12)
      assert.ok(view.air >= 0 && Math.abs(view.x) <= 4.05)
      if (i > 80) {
        assert.equal(view.air, 0)
        assert.ok(Math.abs(view.x) < .1 && view.boost < .01)
      }
      travel = next
    }
    assert.ok(travel > 750)
    assert.equal(race.time, 153.12)
    assert.equal(race.d, course.length)
    assert.equal(race.count, 93)
    assert.equal(race.speed, 114)
  })
}

test('rollout position, landing and camera phase are independent of render frequency', () => {
  const course = createCourse('sunset')
  const race = { ...newRace(), d: course.length, air: 2, dy: 1, x: 2, speed: 88, finished: true }
  const sample = fps => {
    const step = createRollout(race, course)
    let view
    for (let i = 0; i < fps * 16; i++) view = step(1 / fps)
    return view
  }
  const a = sample(15), b = sample(120)
  for (const key of ['d', 'speed', 'scroll', 'air', 'dy', 'x', 'rollTime']) {
    assert.ok(Math.abs(a[key] - b[key]) < 1e-7, key)
  }
})
