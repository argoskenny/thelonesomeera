import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene } from 'three'
import { createCourse, frame } from '../src/course.js'
import { newRace, tick } from '../src/race.js'
import { chooseText } from '../src/text.js'
import { buildRoadMeshes } from '../src/track.js'
import { clubKits } from '../src/rider-forms.js'
import { cyclistGroups, trafficHint } from '../src/traffic.js'
import { festivities } from '../src/sunset-celebration.js'

const course = createCourse('sunset')
const forks = course.sections.filter(s => s.alt)
const jumps = course.sections.filter(s => s.kind === 'gap')
const ascent = course.sections.find(s => s.kind === 'ascent')
const rings = course.events.filter(e => e.kind === 'uplink')
const stunts = course.sections.filter(s => s.end <= ascent.start && ['loop', 'spiral', 'roll'].includes(s.kind))
const orbitalStunts = course.sections.filter(s => s.start >= ascent.end && ['loop', 'spiral', 'roll'].includes(s.kind))
const riders = course.traffic.filter(a => a.kind === 'cyclist')

test('the dusk route passes the Taipei landmarks in order and remains over 20 km on the express lanes', () => {
  const landmarks = ['station', 'quay', 'grand', 'ziqiang', 'shilin', 'palace', 'yangming', 'cape',
    'openSea', 'islets', 'skyward', 'orbit', 'centrifuge', 'arrays', 'zeroG', 'lunarLoop', 'earthrise', 'twinArcs', 'docking', 'terminal']
  assert.deepEqual(course.chapters.map(c => c.name).filter(n => landmarks.includes(n)), landmarks)
  assert.equal(forks.length, 3)
  assert.equal(rings.length, 3)
  assert.deepEqual(jumps.map(j => j.main.size), [161, 89, 141, 155, 261, 140])
  assert.ok(jumps.every(j => j.end < ascent.start))
  const shortest = course.length - forks.reduce((sum, s) => sum + s.main.size - s.alt.size, 0)
  assert.ok(shortest >= 20000)
  assert.equal(course.length, 25000)
  for (const lang of ['zh', 'en']) {
    const text = chooseText(lang)
    for (const { name } of course.chapters) assert.ok(text(name))
    for (const e of course.events) {
      if (e.kind === 'warning') assert.ok(text(e.label))
      if (e.alt) assert.ok(course.find(e.d).alt)
    }
    for (const label of ['sunsetTitle', 'sunsetLocation', 'sunsetName', 'sunset', 'sunsetTips',
      'liftoff', 'transit', 'linked', 'lostLink', 'links', 'align']) assert.ok(text(label))
  }
})

test('both dusk lines have smooth half-metre transitions and their curbs clear ground level', () => {
  const a = frame(), b = frame()
  for (const alt of [false, true]) {
    for (let d = 0; d <= course.length; d += .5) {
      course.at(d, alt, a)
      course.at(d - .5, alt, b)
      assert.ok(a.q.angleTo(b.q) < .035, 'abrupt rotation at ' + d)
      assert.ok(a.p.distanceTo(b.p) < .52, 'discontinuity at ' + d)
      assert.ok(a.p.y - Math.abs(a.right.y) * 4.8 > .025, 'curb under ground at ' + d)
    }
  }
})

test('the ground leg inverts twice, spirals in opposite directions, then rolls over the sea', () => {
  assert.deepEqual(stunts.map(s => s.kind), ['loop', 'loop', 'spiral', 'spiral', 'roll'])
  for (const s of stunts) {
    const entry = s.main.sample(0, frame())
    const middle = s.main.sample(s.main.size / 2, frame())
    const exit = s.main.sample(s.main.size, frame())
    assert.ok(entry.q.angleTo(exit.q) < .001)
    if (s.kind === 'spiral') {
      const climb = s === stunts[2] ? 1 : -1
      assert.ok((exit.p.y - entry.p.y) * climb > 40)
      assert.ok((entry.p.x - middle.p.x) * climb > 120)
      assert.ok(middle.f.z > .95)
    } else {
      assert.ok(middle.up.y < -.96)
      if (s.kind === 'loop') {
        assert.ok(Math.abs(exit.p.x - entry.p.x) > 20)
        assert.ok(middle.p.y - entry.p.y > 110)
      }
    }
  }
})

test('the orbital leg faces the Moon, turns back to Earth and returns through opposed loops', () => {
  assert.deepEqual(orbitalStunts.map(s => s.kind), ['roll', 'loop', 'spiral', 'loop', 'loop'])
  const [, lunar, turn, left, right] = orbitalStunts
  assert.ok(course.at(ascent.end).f.z < -.999 && course.at(course.length).f.z < -.999)
  const midpoint = (turn.start + turn.end) / 2
  for (let d = midpoint - 140; d <= midpoint + 140; d += 2) {
    const view = course.at(d)
    assert.ok(view.f.z > .999 && view.up.y > .999)
  }
  for (const s of [lunar, left, right]) {
    const top = course.at((s.start + s.end) / 2)
    assert.ok(top.up.y < -.9 && top.f.z > .97)
    assert.ok(top.p.y - s.main.end.y > 120)
    if (s !== lunar) assert.ok(top.p.x * (s === left ? -1 : 1) > 45)
  }
  // Check the overpass against earlier sections as well as adjacent ones.
  const path = []
  for (let d = lunar.start - 300; d < course.length; d += 4) {
    const { p } = course.at(d)
    for (let i = 0; i < path.length - 5; i++) {
      assert.ok(path[i].distanceToSquared(p) > 18 ** 2, 'decks too close at ' + d)
    }
    path.push(p)
  }
})

test('station fireworks welcome the rider and ribbons wait for the finish, including on low graphics', () => {
  const entry = course.chapters.at(-1)
  assert.equal(entry.name, 'terminal')
  assert.ok(course.length - entry.d >= 300)
  for (const lite of [false, true]) {
    const room = new Scene()
    const update = festivities(room, new PerspectiveCamera(), lite)
    const [shells, paper] = room.children
    update({ time: 287 }, 300, false)
    assert.ok(!shells.visible && !paper.visible)
    update({ time: 289 }, 120, false)
    assert.ok(shells.visible && !paper.visible)
    update({ time: 291, rollTime: 1 }, -45, false)
    assert.ok(shells.visible && paper.visible && paper.count > 0)
    update({ time: 292, rollTime: 2 }, -53, true)
    assert.ok(!shells.visible && !paper.visible)
    update({ time: 306, rollTime: 16 }, -114, false)
    assert.ok(shells.visible && !paper.visible)
    update({ time: 279 }, 300, false)
    assert.ok(!shells.visible && !paper.visible)
  }
})

test('ground and orbital stunts clear their supports, adjacent road decks and chase camera', () => {
  const paving = new MeshBasicMaterial({ side: DoubleSide })
  const f = frame(), ray = new Raycaster()
  for (const s of [...stunts, ...orbitalStunts]) {
    const scene = new Scene(), solids = []
    const index = course.sections.indexOf(s)
    const sections = course.sections.slice(index - 1, index + 2)
    buildRoadMeshes(scene, sections, Object.fromEntries(sections.map(t => [t.surface, paving])), paving)
    scene.updateMatrixWorld()
    scene.traverse(mesh => {
      if (mesh.isMesh) solids.push({ mesh, bounds: new Box3().setFromObject(mesh) })
    })
    for (let d = s.start - 50; d < s.end + 50; d += 2.5) {
      course.at(d, false, f)
      const nearby = solids.filter(t => t.bounds.distanceToPoint(f.p) < 12).map(t => t.mesh)
      for (const x of [-4.05, 0, 4.05]) {
        const tyre = f.p.clone().addScaledVector(f.right, x)
        const where = s.kind + ' at ' + d.toFixed(1) + ', x=' + x
        ray.ray.origin.copy(tyre).addScaledVector(f.up, .1)
        ray.ray.direction.copy(f.up).negate()
        ray.far = .2
        const ground = ray.intersectObjects(nearby, false)[0]
        assert.ok(ground?.object.material === paving && Math.abs(ground.distance - .1) < .025, where)
        ray.ray.direction.copy(f.up)
        ray.far = 4.8
        assert.equal(ray.intersectObjects(nearby, false).length, 0, 'rider blocked on ' + where)
        ray.ray.origin.copy(tyre).addScaledVector(f.up, 1)
        ray.ray.direction.copy(f.f).multiplyScalar(-4).add(f.up).normalize()
        ray.far = Math.hypot(4, 1)
        assert.equal(ray.intersectObjects(nearby, false).length, 0, 'camera blocked on ' + where)
      }
    }
  }
})

test('sixteen riders keep separate colours, avoid stunt approaches and leave the racing line open', () => {
  assert.equal(riders.length, 16)
  assert.equal(new Set(riders.map(a => clubKits[a.bib][1])).size, riders.length)
  for (const a of riders) {
    const s = course.find(a.d)
    assert.ok(['ramp', 'straight', 'bends'].includes(s.kind) && !s.landing && a.end <= s.end && a.end < ascent.start)
    assert.ok(!course.events.some(e => e.d >= a.d && e.d <= a.end &&
      (['gate', 'post'].includes(e.kind) || (e.kind === 'charge' && Math.abs(e.x - a.x) < .9))))
  }
})

test('both staggered pairs can appear together and be overtaken by changing sides', () => {
  const groups = cyclistGroups(course.traffic)
  assert.equal(groups.length, 2)
  for (const [first, second] of [['14', '24'], ['76', '55']]) {
    const a = riders.find(t => t.bib === first), b = riders.find(t => t.bib === second)
    assert.ok(groups.every(group => group.includes(first) !== group.includes(second)))
    const r = { ...newRace(), speed: 113, d: a.d - 78 }
    r.next = course.events.findIndex(e => e.d >= r.d)
    const hints = new Set()
    let together = false
    while (r.d < b.d + 72 && r.time < 6) {
      const target = -Math.sign(r.d < a.d + 28 ? a.x : b.x) * 2.15
      tick(r, { boost: true, left: r.x > target + .55, right: r.x < target - .55 }, course)
      hints.add(trafficHint(r))
      if (r.traffic.length === 2) together = true
    }
    assert.ok(together && hints.has('passLeft') && hints.has('passRight'))
    assert.ok(r.d >= b.d + 72 && !r.hits)
  }
})

for (const boost of [false, true]) {
  test('all six flights and one injection to orbit ' + (boost ? 'under thrust' : 'at cruise speed'), () => {
    const r = newRace(), sounds = []
    const input = { boost }
    while (!r.finished && r.time < 380) {
      const turn = forks.find(s => r.d >= s.start - 125 && r.d < s.start - 20)
      input.right = turn?.side === 1
      input.left = turn?.side === -1
      tick(r, input, course, cue => sounds.push(cue))
      if (r.d < ascent.ignition || r.d > ascent.end + 2) assert.ok(r.speed <= 114)
    }
    assert.ok(r.finished)
    assert.equal(r.shortcuts, 3)
    assert.equal(r.links, 0)
    assert.equal(r.peak, 272)
    assert.equal(sounds.filter(c => c === 'liftoff').length, 1)
    assert.equal(sounds.filter(c => c === 'land').length, jumps.length)
    assert.equal(sounds.filter(c => c === 'retry').length, 0)
    assert.equal(sounds.at(-1), 'finish')
  })
}

test('low speed at each loop or roll allows another run-up', () => {
  for (const s of [...stunts, ...orbitalStunts].filter(s => s.kind !== 'spiral')) {
    const r = { ...newRace(), d: s.start - .1, speed: 43 }
    r.next = course.events.findIndex(e => e.d >= r.d)
    const controls = { boost: true, left: false, right: false }
    while (r.time < 16 && r.d < s.end) tick(r, controls, course)
    assert.equal(r.hits, 1)
    assert.ok(r.d >= s.end)
  }
})

test('an early fall restores a viable run-up for each jump', () => {
  for (const gap of jumps) {
    const r = { ...newRace(), d: gap.start - .2, speed: 39 }
    r.next = course.events.findIndex(e => e.d >= r.d)
    const input = { left: false, right: false }
    while (r.time < 18 && course.find(r.d).landing !== gap.label) tick(r, input, course)
    assert.equal(r.hits, 1)
    assert.equal(course.find(r.d).landing, gap.label)
  }
})

test('a full-speed tunnel jump settles both wheels before the portal', () => {
  const gate = course.sections.find(s => s.structure === 'ziqiang')
  const gap = jumps.find(s => s.label === 'portalJump')
  const r = { ...newRace(), d: gap.start - .2, speed: 114 }
  r.next = course.events.findIndex(e => e.d >= r.d)
  let touchdown
  while (r.d < gate.start && r.time < 6) {
    tick(r, { boost: true, left: false, right: false }, course, cue => {
      if (cue === 'land') touchdown = r.d
    })
  }
  assert.ok(touchdown > gap.end && gate.start - touchdown > 12)
  assert.ok(r.d >= gate.start && !r.air && !r.hits)
  assert.equal(course.at(gate.start).p.z, -4600)
  assert.equal(course.at(gate.end).p.z, -5320)
})

test('low gravity keeps the three rings reachable without holding jump', () => {
  for (const boost of [true, false]) {
    const r = { ...newRace(), d: rings[0].d - 126, speed: boost ? 113 : 78 }
    r.next = course.events.findIndex(e => e.d >= r.d)
    const input = { boost }, launched = new Set()
    while (r.d < rings.at(-1).d + 145 && r.time < 13) {
      const aim = rings.find(e => e.d > r.d)
      input.right = aim?.x - r.x > .64
      input.left = r.x - aim?.x > .64
      if (aim && aim.d - r.d <= 90 && !launched.has(aim)) {
        input.jump = true
        launched.add(aim)
      }
      tick(r, input, course)
    }
    assert.equal(r.links, 3)
    assert.equal(r.air, 0)
    assert.equal(r.hits, 0)
  }
})
