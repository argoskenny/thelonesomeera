import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCourse, frame } from '../src/course.js'
import { newRace, tick } from '../src/race.js'
import { chooseText } from '../src/text.js'

const course = createCourse('night')
const forks = course.sections.filter(s => s.alt)
const jumps = course.sections.filter(s => s.kind === 'gap')

test('night has two express lanes, longer transfers and localized navigation', () => {
  assert.equal(course.stage, 'night')
  assert.equal(forks.length, 2)
  for (const s of forks) assert.ok(s.alt.size + 25 < s.main.size)
  assert.deepEqual(jumps.map(s => s.main.size), [140, 175, 225])
  for (const lang of ['zh', 'en']) {
    const text = chooseText(lang)
    for (const { name } of course.chapters) assert.ok(text(name))
    for (const e of course.events) {
      if (e.kind === 'warning') assert.ok(text(e.label))
      if (e.alt) assert.ok(course.find(e.d).alt)
    }
  }
})

test('both night routes have smooth axes and clear the ground through banked turns', () => {
  const before = frame(), now = frame()
  for (const alt of [false, true]) {
    for (let d = 0; d < course.length; d += .5) {
      course.at(d, alt, now)
      course.at(d - .5, alt, before)
      assert.ok(now.q.angleTo(before.q) < .055, 'abrupt rotation at ' + d)
      assert.ok(now.p.distanceTo(before.p) < .78)
      assert.ok(now.p.y - Math.abs(now.right.y) * 4.5 > .02, 'edge below grade at ' + d)
    }
  }
})

for (const boost of [false, true]) {
  test('night finish with ' + (boost ? 'boost and both shortcuts' : 'automatic cruise'), () => {
    const r = newRace(), landings = []
    const input = { boost }
    while (!r.finished && r.time < 180) {
      const turn = boost && forks.find(s => r.d >= s.start - 90 && r.d < s.start - 10)
      input.right = turn?.side === 1
      input.left = turn?.side === -1
      tick(r, input, course, cue => {
        if (cue === 'land') landings.push(course.find(r.d).landing)
        assert.notEqual(cue, 'retry')
      })
    }
    assert.ok(r.finished && r.time > 120)
    assert.equal(r.shortcuts, boost ? 2 : 0)
    assert.deepEqual(landings, jumps.map(s => s.label))
  })
}

test('each missed night jump resets onto a safe approach and can be cleared', () => {
  for (const gap of jumps) {
    const r = { ...newRace(), speed: 42, d: gap.start - .2 }
    r.next = course.events.findIndex(e => e.d >= r.d)
    const input = { left: false, right: false }
    let landed = false
    while (r.time < 15 && !landed) tick(r, input, course, name => {
      if (name === 'land') landed = true
    })
    assert.equal(r.hits, 1)
    assert.equal(course.find(r.d).landing, gap.label)
    assert.ok(landed)
  }
})

test('no overhead signs intersect a full-power night jump', () => {
  for (const gap of jumps) {
    const r = { ...newRace(), speed: 114, d: gap.start - .1 }
    r.next = course.events.findIndex(e => e.d >= r.d)
    const input = { left: false, right: false, boost: true }
    do tick(r, input, course)
    while (r.launch && r.time < 6)
    assert.equal(course.find(r.d).landing, gap.label)
    for (const e of course.events.filter(e => e.kind === 'warning')) {
      assert.ok(e.d < gap.start || e.d > r.d + 10, 'overhead sign in ' + gap.label)
    }
  }
})

test('Xinyi crests above the city and dives without reusing the day inversions', () => {
  assert.ok(!course.sections.some(s => ['loop', 'roll', 'spiral'].includes(s.kind)))
  const dive = course.sections.find(s => s.kind === 'dive')
  let highest = 0, steepest = 0
  for (let d = dive.start; d < dive.end; d++) {
    const { p, f } = course.at(d)
    highest = Math.max(p.y, highest)
    steepest = Math.min(f.y, steepest)
  }
  assert.ok(highest > 180 && steepest < -.97)
  const r = { ...newRace(), d: dive.start - .1, speed: 50 }
  r.next = course.events.findIndex(e => e.d > r.d)
  tick(r, { left: false, right: false }, course)
  assert.equal(r.hits, 1)
  assert.equal(r.notice, 'retry')
  while (r.time < 18 && r.d < dive.end) tick(r, { left: false, right: false }, course)
  assert.ok(r.d >= dive.end && r.hits === 1)
})

function approach(d, speed = 105) {
  const r = { ...newRace(), d, speed }
  r.next = course.events.findIndex(e => e.d >= d)
  return r
}

test('Dome rewards all four gates once and missed gates stay passable', () => {
  const gates = course.events.filter(e => e.kind === 'relay')
  assert.deepEqual(gates.map(e => Math.sign(e.x)), [1, -1, 1, -1])
  for (const aim of [true, false]) {
    const r = approach(gates[0].d - 90)
    const log = []
    while (r.d < gates.at(-1).d + 5 && r.time < 10) {
      const next = gates.find(e => e.d > r.d)
      const steer = aim && next ? next.x - r.x - r.dx * .09 : 0
      tick(r, { left: steer < -.11, right: steer > .11, boost: true }, course, cue => log.push(cue))
    }
    assert.equal(r.bases, aim ? 4 : 0)
    assert.equal(log.filter(n => n === 'homeRun').length, aim ? 1 : 0)
    assert.equal(log.filter(n => n === 'missedBase').length, aim ? 0 : 4)
    assert.equal(r.hits, 0)
    assert.equal(r.pad > 3, aim)
  }
})

test('both steerable high lines charge the battery and meet the road smoothly', () => {
  const tube = course.sections.find(s => s.kind === 'tube')
  const lanes = [-4.05, 0, 4.05]
  for (const x of lanes) {
    let prior
    for (let d = tube.start - 1; d <= tube.end + 1; d += .25) {
      const f = course.ridingFrame(d, false, x)
      const tyre = f.p.clone().addScaledVector(f.right, x)
      if (prior) {
        assert.ok(prior.tyre.distanceTo(tyre) < .28)
        assert.ok(prior.q.angleTo(f.q) < .015)
      }
      if (d > tube.start + 230 && d < tube.end - 230) {
        assert.ok(Math.abs(Math.hypot(tyre.x, tyre.y - tube.main.end.y - 8) - 8.08) < 1e-6)
        if (x) assert.ok(f.up.y < -.8)
      }
      prior = { tyre, q: f.q }
    }
    const r = approach(tube.start)
    r.power = 35
    const input = { left: x < 0, right: x > 0, boost: true }
    while (r.d < tube.start + 275 && r.time < 5) tick(r, input, course)
    assert.equal(r.magnetic, Boolean(x))
    const before = r.power
    while (r.d < tube.start + 420 && r.time < 7) tick(r, input, course)
    if (x) assert.ok(r.power >= before && r.speed > 107 && !r.flash)
    input.left = input.right = false
    while (r.d < tube.end + 1 && r.time < 12) tick(r, input, course)
    assert.ok(!r.magnetic && Math.abs(r.x) < 1)
  }
})

test('floating bridge rewards three timed taps and never auto-jumps', () => {
  const deck = course.sections.find(s => s.kind === 'pontoon')
  const crests = course.events.filter(e => e.kind === 'crest')
  assert.equal(crests.length, 3)
  for (const offsets of [[1, 37, 24], [23, 19, 22], []]) {
    const r = approach(deck.start, 114)
    let pressed = 0
    while (r.d < deck.end && r.time < 7) {
      const jump = pressed < offsets.length && crests[pressed].d - r.d <= offsets[pressed]
      if (jump) pressed++
      tick(r, { left: false, right: false, boost: true, jump }, course)
    }
    assert.equal(r.waves, offsets.length)
    assert.equal(r.air, 0)
    assert.ok(r.d >= deck.end)
  }
})
