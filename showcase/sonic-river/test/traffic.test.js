import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCourse } from '../src/course.js'
import { newRace, step, tick } from '../src/race.js'
import { clubKits } from '../src/rider-forms.js'
import { shoulder, trafficHint } from '../src/traffic.js'

const course = createCourse()
const walkers = course.traffic.filter(a => a.kind === 'walker')
const riders = course.traffic.filter(a => a.kind === 'cyclist')
const keys = { left: false, right: false }
const start = (d, x, speed) => ({
  ...newRace(), d, x, speed, next: course.events.findIndex(e => e.d >= d)
})

test('each slower rider has a unique bib and jersey colour', () => {
  const kits = riders.map(rider => clubKits[rider.bib])
  assert.ok(kits.every(Boolean))
  assert.equal(new Set(kits.map(kit => kit[1])).size, riders.length)
})

test('pedestrians use clear ground-level crossings and cyclists never enter a stunt or a landing', () => {
  assert.equal(walkers.length, 4)
  assert.equal(riders.length, 8)
  for (const a of walkers) {
    const s = course.find(a.d)
    assert.equal(s.kind, 'straight')
    assert.ok(!s.structure && !s.landing && course.at(a.d).p.y < .1)
    assert.ok(course.events.some(e => e.kind === 'crosswalk' && e.d === a.d))
    assert.ok(course.crossings.every(c => Math.abs(c.z - course.at(a.d).p.z) > 15))
    assert.ok(a.vx * a.x < 0)
  }
  for (const a of riders) {
    const s = course.find(a.d)
    assert.ok(!s.landing && ['straight', 'bends'].includes(s.kind) && a.end <= s.end)
    assert.ok(a.speed >= 7 && a.speed < 11)
    assert.ok(!course.events.some(e => ['post', 'gate'].includes(e.kind) && e.d >= a.d && e.d <= a.end))
    assert.ok(!course.events.some(e => e.kind === 'charge' && e.d >= a.d && e.d <= a.end && Math.abs(e.x - a.x) < .9))
  }
  for (const list of [riders, walkers]) {
    for (let i = 1; i < list.length; i++) assert.ok(list[i].d - (list[i - 1].end ?? list[i - 1].d) > 340)
  }
})

test('pedestrians cross once, clear both lanes and stay off the road when the player yields', () => {
  for (const a of walkers) {
    const r = start(a.d - 65, 0, 0)
    const brake = { ...keys, brake: true }
    for (let i = 0; i < 11 / step; i++) tick(r, brake, course)
    assert.equal(r.traffic[0].x, Math.sign(a.vx) * shoulder)
    assert.equal(r.traffic[0].vx, 0)
    assert.equal(trafficHint(r), undefined)
    for (let i = 0; i < 3 / step; i++) tick(r, keys, course)
    assert.ok(r.d > a.d && !r.hits)
  }
})

test('stopping on the crossing does not let a pedestrian drag the bike sideways', () => {
  const r = start(walkers[0].d - .3, 0, 0)
  for (let i = 0; i < 8 / step; i++) tick(r, { ...keys, brake: true }, course)
  assert.equal(r.x, 0)
  assert.ok(r.traffic[0].x < -.9 && !r.hits)
  const pedestrian = r.traffic[0]
  const stoppedAt = pedestrian.x
  assert.equal(pedestrian.rest, 1)
  r.x = 2.5
  for (let i = 0; i < .3 / step; i++) tick(r, { ...keys, brake: true }, course)
  assert.equal(pedestrian.rest, 0)
  assert.ok(pedestrian.x > stoppedAt)
})

test('riders advance with time, remain in their lane and eventually pull over', () => {
  const plan = riders[0]
  const r = newRace()
  const brake = { ...keys, brake: true }
  for (let i = 0; i < 2 / step; i++) tick(r, brake, course)
  const a = r.traffic[0]
  assert.ok(Math.abs(a.d - plan.d - 2 * plan.speed) < 1e-6)
  assert.equal(a.x, plan.x)
  for (let i = 0; i < 22 / step; i++) tick(r, brake, course)
  assert.equal(a.d, plan.end)
  assert.ok(a.x > 3.8 && !a.speed)
  assert.equal(newRace().traffic.length, 0)
  assert.equal(riders[0].d, 129)
})

test('at top speed, only an occupied line triggers one emergency brake and the models stay apart', () => {
  for (const plan of [riders[0], walkers[1]]) {
    const bike = plan.kind === 'cyclist'
    for (const clear of [false, true]) {
      const x = clear ? -3.25 : bike ? plan.x : .98
      const r = start(plan.d - (bike ? 109 : 321), x, 113)
      const log = [], hints = new Set()
      const controls = { ...keys, boost: true }
      let passed = false
      while (r.time < 5 && !passed) {
        tick(r, controls, course, s => log.push(s))
        const a = r.traffic.find(t => t.kind === plan.kind)
        assert.ok(a)
        hints.add(trafficHint(r))
        if (Math.abs(a.d - r.d) <= 1) assert.ok(Math.abs(a.x - r.x) >= .8)
        passed = r.d > a.d + 2
      }
      assert.ok(passed && hints.has(bike ? 'passLeft' : 'walkLeft'))
      assert.equal(log.filter(s => s === 'avoid').length, +!clear)
      assert.equal(r.hits, +!clear)
      assert.equal(r.speed > 100, clear)
    }
  }
})

test('steering into the path of a slower bike cannot snap the player across it', () => {
  const plan = riders[0]
  for (const direction of [-1, 1]) {
    for (const offset of [.5, .75, 1, 1.25]) {
      const r = start(plan.d - 50, plan.x - direction * offset, 113)
      const input = { ...keys, boost: true }
      for (let i = 0; i < 1 / step; i++) {
        const x = r.x
        const cyclist = r.traffic[0]
        if (cyclist && cyclist.d - r.d < 14) {
          input.left = direction < 0
          input.right = direction > 0
        }
        tick(r, input, course)
        assert.ok(Math.abs(r.x - x) < .14)
        if (cyclist && Math.abs(cyclist.d - r.d) < 1.8) assert.ok(Math.abs(r.x - cyclist.x) >= .87)
        if (r.d > plan.d + 14) break
      }
      assert.ok(r.hits <= 1 && r.d > plan.d + 14)
    }
  }
})
