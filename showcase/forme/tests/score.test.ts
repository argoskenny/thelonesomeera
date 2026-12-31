import test from 'node:test'
import assert from 'node:assert/strict'
import { END, GALLERY, HOME, STOPS, nearestAngle, periodOfDay, score, settle, timeOfDay } from '../src/score'
import { chapters, collection, finish, hours, parts, samples } from '../src/catalogue'

test('the six stops have a distinct composition in both motion settings', () => {
  for (const quiet of [false, true]) {
    const stops = STOPS.map((t) => score(t, quiet))
    assert.deepEqual(
      stops.map((s) => s.chapter),
      [0, 1, 2, 3, 4, 5],
    )
    assert.equal(stops[0].title, 0)
    assert.deepEqual(stops[1].spread, [1, 1, 1, 1, 1])
    assert.equal(stops[1].anatomy, 1)
    assert.equal(stops[2].surface, 1)
    assert.equal(stops[3].position, 0)
    assert.equal(stops[4].room, 1)
    assert.equal(stops[5].end, 1)
  }
  assert.deepEqual(score(3.68).spread, [0, 0, 0, 0, 0])
  assert.deepEqual(score(2.08, true), score(1.38, true))
  assert.equal(score(8.143, true).position, 2)
})

test('all scrubbed values are bounded, continuous and exactly reversible', () => {
  const timeline = Array.from({ length: Math.round(END * 200) + 1 }, (_, i) => score(i / 200))
  let last = timeline[0]
  for (const s of timeline) {
    for (const v of [
      s.studio,
      s.title,
      s.macro,
      s.surface,
      s.anatomy,
      s.enter,
      s.portal,
      s.pull,
      s.end,
      ...s.spread,
    ]) {
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 1)
    }
    for (const transition of [
      'studio',
      'title',
      'macro',
      'anatomy',
      'end',
      'pull',
      'portal',
      'surface',
    ] as const)
      assert.ok(Math.abs(s[transition] - last[transition]) < 0.03, transition)
    for (let i = 0; i < 5; i++) assert.ok(Math.abs(s.spread[i] - last.spread[i]) < 0.015)
    last = s
  }
  for (const s of timeline.reverse()) assert.deepEqual(score(s.t), s)
  assert.equal(score(5.27).surface, 1)
  for (const t of [12.38, 12.39, 12.4]) assert.equal(score(t).portal, 1)
})

test('one viewport advances one item and one sun interval', () => {
  for (let i = 0; i < 6; i++) assert.equal(score(GALLERY + i).index, i)
  for (let i = 0; i < 4; i++) assert.equal(score(HOME + i).day, i)
  assert.deepEqual([0, 1, 2, 3].map(timeOfDay), ['06:15', '14:00', '18:30', '21:45'])
  for (let i = 1; i <= 300; i++) assert.ok(timeOfDay(i / 100) > timeOfDay((i - 1) / 100))
})

test('reset, measurements and gallery return never unwind previous orbits', () => {
  const tau = 2 * Math.PI
  for (const { angle } of collection) {
    for (const turns of [-9.1, -3, -1, 0, 1, 2.3, 8]) {
      const yaw = turns * tau
      const current = angle + yaw
      for (const [from, target] of [
        [yaw, 0],
        [current, -0.55],
        [angle, current],
        [0.948, current],
      ]) {
        const end = nearestAngle(from, target)
        assert.ok(Math.abs(end - from) <= Math.PI + 1e-12)
        assert.ok(Math.abs(Math.cos(end - target) - 1) < 1e-12)
      }
      if (Number.isInteger(turns)) assert.ok(Math.abs(nearestAngle(angle, current) - angle) < 1e-12)
    }
  }
})

test('the daylight label follows the displayed clock between lighting keyframes', () => {
  assert.equal(timeOfDay(0.5), '10:08')
  assert.deepEqual(
    [0, 0.5, 0.75, 1, 1.5, 1.75, 2, 2.25, 2.5, 3].map(periodOfDay),
    [0, 0, 1, 1, 1, 2, 2, 2, 3, 3],
  )
  for (const [t, label, period] of [
    [345 / 465, '12:00', 1],
    [1 + 180 / 270, '17:00', 2],
    [2 + 60 / 195, '19:30', 3],
  ] as const) {
    assert.equal(timeOfDay(t), label)
    assert.equal(periodOfDay(t), period)
    assert.equal(periodOfDay(t - 0.004), period - 1)
  }
})

test('small wheel steps advance and the two edges always allow an exit', () => {
  assert.equal(settle(GALLERY, GALLERY + 0.09), GALLERY + 1)
  assert.equal(settle(GALLERY + 2, GALLERY + 1.89), GALLERY + 1)
  assert.equal(settle(GALLERY, GALLERY + 2.75), GALLERY + 3)
  assert.equal(settle(GALLERY, GALLERY - 0.1), undefined)
  assert.equal(settle(GALLERY + 5, GALLERY + 5.12), undefined)
  assert.equal(settle(13.5, 14), undefined)
})

test('each object has a distinct story, physical finish and localized labels', () => {
  assert.equal(new Set(collection.map((row) => row.name)).size, 6)
  assert.equal(new Set(collection.map((row) => row.story.zh)).size, 6)
  assert.equal(samples.length, 5)
  const strings = [
    ...hours,
    ...chapters,
    ...parts,
    ...samples.flatMap((m) => [m.name, m.note]),
    ...collection.flatMap((p) => [p.kind, p.story]),
  ]
  for (const pair of strings) {
    assert.match(pair.zh, /\p{Script=Han}/u)
    assert.doesNotMatch(pair.en, /\p{Script=Han}/u)
  }
  collection.forEach((item, i) => {
    assert.ok(item.palette[item.initial])
    const palettes = Object.keys(item.palette).map((k) => finish(i, Number(k)).join('/'))
    assert.equal(palettes.length, new Set(palettes).size)
    assert.ok(palettes.length >= 3)
    assert.deepEqual(finish(i, 999), item.palette[item.initial])
  })
})
