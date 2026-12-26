import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCourse, frame } from '../src/course.js'
import { createMotionSampler, newRace, step, tick } from '../src/race.js'
import { clock } from '../src/text.js'

const course = createCourse()
const control = { left: false, right: false, brake: false }
const at = (d, speed = 90) => ({
  ...newRace(), d, speed, next: course.events.findIndex(e => e.d >= d)
})
const ride = (r, input, seconds, cue) => {
  for (let i = 0; i < seconds / step && !r.finished; i++) tick(r, input, course, cue)
}

test('smooth orthonormal track axes, even through both inversions', () => {
  for (const alt of [false, true]) {
    const before = frame(), now = frame()
    for (let d = 0; d < course.length; d += .5) {
      course.at(d, alt, now)
      course.at(d - .5, alt, before)
      assert.ok(now.q.angleTo(before.q) < .055, 'abrupt camera rotation at ' + d)
      assert.ok(Math.abs(now.f.dot(now.up)) < 1e-6)
      assert.ok(now.p.distanceTo(before.p) < .78)
      assert.ok(now.up.lengthSq() > .99999)
      assert.ok(now.p.y - Math.abs(now.right.y) * 4.5 > .02, "road edge sinks below grade at " + d)
    }
  }
  for (const s of course.sections.filter(s => ['loop', 'roll'].includes(s.kind))) {
    assert.ok(course.at((s.start + s.end) / 2).up.y < -.99)
  }
})

test('both forks select by lateral position and save real riding time', () => {
  for (const s of course.sections.filter(s => s.alt)) {
    const route = shortcut => {
      const r = at(s.start - .1)
      if (shortcut) r.x = 1.6 * s.side
      while (r.d < s.end && r.time < 8) tick(r, control, course)
      assert.equal(r.shortcuts, Number(shortcut))
      assert.ok(r.d >= s.end && !r.alt)
      return r.time
    }
    assert.ok(route(true) < route(false) - .15)
  }
})

test('fast riders hit barriers only once, can jump clear and pass on either side', () => {
  const item = course.events.find(e => e.kind === 'gate')
  for (const [x, jump, hits] of [[0, false, 1], [0, true, 0], [-3, false, 0], [3, false, 0]]) {
    const r = at(item.d - 36, 113)
    r.x = x
    ride(r, { ...control, jump }, .66)
    assert.equal(r.hits, hits)
    assert.equal(r.speed < 80, hits === 1)
  }
})

test('one input accelerates and boosts, with priority for braking', () => {
  const r = at(745)
  r.x = 3 // Stay clear of the energy pickups while measuring drain.
  const energy = r.power
  ride(r, { ...control, boost: true }, 1.8)
  assert.ok(r.jet && r.power < energy && r.speed > 107)
  ride(r, { ...control, boost: true, brake: true }, 1)
  assert.ok(!r.jet && r.speed < 71)
})

test('holding acceleration through depletion waits for a recharge before boosting again', () => {
  const r = at(5, 78)
  const input = { ...control, boost: true }
  r.power = .1
  ride(r, input, .2)
  assert.ok(!r.jet && r.speed > 78 && r.power < 1)
  r.power = 20
  tick(r, input, course)
  assert.ok(r.jet)
  tick(r, control, course)
  assert.ok(!r.jet)
})

test('underspeed at loop, wall or water returns to approach, preserving the timer', () => {
  for (const kind of ['loop', 'roll', 'wall', 'gap']) {
    const s = course.sections.find(s => s.kind === kind)
    const r = at(s.start - .01, 33)
    ride(r, { ...control, brake: true }, 2.1)
    assert.equal(r.hits, 1)
    assert.ok(r.d < s.start - 100 && !r.launch && !r.alt)
    const before = r.time
    ride(r, control, 11)
    assert.ok(r.d > s.end && r.time > before)
  }
})

test('full course with or without boost clears all three jumps in two to three minutes', () => {
  for (const boost of [true, false]) {
    const r = newRace(), log = []
    ride(r, { ...control, boost }, 185, name => log.push(name))
    assert.ok(r.finished && r.time >= 120 && r.time <= 180, clock(r.time))
    assert.ok(r.peak * 3.6 > 400 && r.count > 30)
    assert.equal(log.filter(name => name === 'land').length, 3)
    assert.ok(!log.includes('retry'))
    const time = r.time
    tick(r, control, course)
    assert.equal(r.time, time)
  }
})

test('leaps grow in size and land on their own decks at full speed', () => {
  const gaps = course.sections.filter(s => s.kind === 'gap')
  assert.deepEqual(gaps.map(s => Math.round(s.main.size)), [88, 146, 205])
  let previous = 0
  for (const gap of gaps) {
    const r = at(gap.start - .4, 114)
    const cues = []
    let peak = 0
    while (!cues.includes('land') && r.time < 5) {
      tick(r, { ...control, boost: true }, course, name => cues.push(name))
      peak = Math.max(peak, r.air)
    }
    assert.equal(course.find(r.d).landing, gap.label)
    assert.ok(peak > previous && r.air === 0 && r.hits === 0)
    previous = peak
    const miss = at(gap.start - .1, 43)
    ride(miss, control, 2.5)
    assert.equal(miss.hits, 1)
    assert.ok(miss.d < gap.start && !miss.launch)
  }
})

test('each cell chimes once at full power and the launch pad has its own cue', () => {
  const r = at(12)
  r.power = 100
  const calls = []
  ride(r, control, 1.25, n => calls.push(n))
  assert.equal(r.count, 4)
  assert.deepEqual(calls, ['charge', 'charge', 'charge', 'charge', 'burst'])
  assert.ok(r.pad > 0)
})

test('unique districts and in-world signs, with no obstacles in any landing area', () => {
  const names = course.chapters.map(c => c.name)
  const signs = course.events.filter(e => e.kind === 'sign').map(e => e.name)
  assert.equal(new Set(names).size, names.length)
  assert.equal(new Set(signs).size, signs.length)
  for (const e of course.events) {
    const s = course.find(e.d)
    if (e.alt) assert.ok(s.alt)
    if (['gate', 'post'].includes(e.kind)) assert.ok(!s.landing && s.kind !== 'gap')
  }
})

test('the rendered rider follows the same flight at uneven frame intervals', () => {
  const motion = createMotionSampler()
  const r = at(35, 95)
  const input = { ...control, jump: true }
  let clock = 0, remainder = 0
  for (let i = 0; i < 56; i++) {
    const dt = [.006, .012, .018, .015][i % 4]
    clock += dt
    remainder += dt
    while (remainder >= step) {
      motion.capture(r)
      tick(r, input, course)
      remainder -= step
    }
    const view = motion.sample(r, remainder / step)
    const t = Math.max(0, clock - step)
    assert.ok(Math.abs(view.time - t) < 1e-9)
    assert.ok(Math.abs(view.air - (8.1 * t - 9 * t * (t + step))) < .0002)
  }
  assert.equal(motion.sample(newRace(), .5).air, 0)
  motion.capture(r)
  r.d = 1
  assert.equal(motion.sample(r, .5).d, 1)
})
