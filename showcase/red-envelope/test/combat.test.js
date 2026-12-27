import assert from 'node:assert/strict'
import test from 'node:test'
import { Fight, beatTimes, distance, seeded } from '../src/fight.js'

// Supply both controllers to test exact timings independently of AI decisions.
const dt = 1 / 120
const tap = { press: true, release: true }
const guard = { guard: true }
function closeFight(owner = 0) {
  const f = new Fight(0, seeded(1))
  f.p[0].x = -0.5
  f.p[1].x = 0.5
  f.owner = owner
  return f
}
function advance(f, seconds, input = {}, opponent = {}) {
  for (let i = 0; i < Math.round(seconds / dt); i++) f.step(dt, input, opponent)
}
function count(f, event) {
  return f.events.filter((e) => e.type === event).length
}

test('quick pass lands once, costs stamina and can be sent back', () => {
  const f = closeFight()
  f.step(dt, tap, {})
  assert.equal(f.p[0].stamina, 87)
  advance(f, 0.2)
  assert.equal(f.owner, 0)
  advance(f, 0.7)
  assert.equal(f.owner, 1)
  assert.equal(count(f, 'hit'), 1)
  f.step(dt, {}, tap)
  advance(f, 0.4)
  assert.equal(f.owner, 0)
  assert.deepEqual(
    f.p.map((p) => p.passes),
    [1, 1],
  )
})

test('misses, empty-handed shoves and exhaustion cannot give away the envelope', () => {
  const far = closeFight()
  far.p[1].x = 2
  far.step(dt, tap, {})
  advance(far, 0.4)
  assert.equal(count(far, 'miss'), 1)
  assert.equal(far.owner, 0)
  const f = closeFight(1)
  f.step(dt, tap, {})
  advance(f, 0.28)
  assert.equal(count(f, 'push'), 1)
  assert.equal(f.owner, 1)
  assert.ok(f.p[1].kx > 0)
  const tired = closeFight()
  tired.p[0].stamina = 10
  tired.step(dt, tap, {})
  assert.equal(count(tired, 'tired'), 1)
  assert.equal(tired.p[0].action, 'idle')
})

test('early guard blocks, rewards courtesy, and breaks when the last stamina is spent', () => {
  const f = closeFight()
  f.p[1].stamina = 9
  f.step(dt, tap, guard)
  advance(f, 0.26, {}, guard)
  assert.equal(f.owner, 0)
  assert.equal(f.p[1].blocks, 1)
  assert.equal(f.p[1].meter, 18)
  assert.equal(f.p[1].stamina, 0)
  assert.equal(f.p[1].action, 'stun')
  advance(f, 1)
  assert.ok(f.p[1].stamina > 0)
})

test('a charged pass breaks a settled guard, but a feint cancels the windup', () => {
  const f = closeFight()
  f.step(dt, { press: true }, guard)
  advance(f, 0.46, {}, guard)
  assert.equal(f.p[0].action, 'charge')
  f.step(dt, { release: true }, guard)
  assert.equal(f.p[0].action, 'heavy')
  assert.equal(f.p[0].stamina, 72)
  advance(f, 0.35, {}, guard)
  assert.equal(f.owner, 1)
  assert.ok(f.events.some((e) => e.type === 'hit' && e.broken))
  for (const trap of [guard, { press: true }]) {
    const trick = closeFight()
    trick.step(dt, {}, trap)
    trick.step(dt, { feint: true }, trap)
    assert.equal(trick.p[1].action, 'stun')
    assert.equal(count(trick, 'fooled'), 1)
  }
})

test('late guard returns ownership to the attacker and triggers slow motion', () => {
  for (const owner of [0, 1]) {
    const f = closeFight(owner)
    f.step(dt, tap, {})
    advance(f, 0.16)
    advance(f, 0.09, {}, guard)
    assert.equal(f.owner, 0)
    assert.equal(f.p[1].parries, 1)
    assert.equal(f.p[1].meter, 39)
    assert.ok(f.slow > 0)
    assert.equal(f.p[0].action, 'stun')
  }
})

test('simultaneous grabs start a five-beat tug, each beat scores at most once per player', () => {
  for (const winner of [0, 1]) {
    const f = closeFight()
    f.step(dt, tap, tap)
    advance(f, 0.25)
    assert.ok(f.tug)
    f.step(dt, tap, tap)
    assert.deepEqual(f.tug.points, [0, 0])
    while (f.tug && f.t < 4) {
      const cue = beatTimes.some((at) => Math.abs(f.tug.age - at) < 0.045)
      f.step(dt, cue && winner === 0 ? tap : {}, cue && winner === 1 ? tap : {})
    }
    assert.equal(f.tug, null)
    assert.equal(count(f, 'beat'), 5)
    assert.equal(count(f, 'pull'), 5)
    assert.equal(f.owner, 1 - winner)
    assert.equal(f.p[winner].meter, 30)
  }
})

const specials = [
  ['kid', 0, { special: true }, 'hit'],
  ['palm', 1, { special: true }, 'push'],
  ['shake', 0, { special: true, x: 1 }, 'hit'],
  ['threat', 0, { special: true, x: -1 }, 'awkward'],
  ['family', 0, { ultimate: true }, 'hit'],
]
for (const [move, owner, input, result] of specials) {
  test(move + ' has a distinct effect and can be dodged before contact', () => {
    for (const evade of [false, true]) {
      const f = closeFight(owner)
      if (move === 'family') {
        f.p[0].meter = 99
        f.step(dt, input, {})
        assert.equal(f.p[0].action, 'idle')
      }
      f.p[0].meter = 100
      f.step(dt, input, {})
      const [a, b] = f.p
      assert.equal(a.action, move)
      if (move === 'family') assert.equal(a.meter, 0)
      else assert.ok(a.cool > 0)
      advance(f, a.contact - 0.09)
      if (evade) f.step(dt, {}, { dodge: true, z: 1 })
      advance(f, 0.13)
      if (evade) {
        assert.equal(f.owner, owner)
        assert.equal(b.dodges, 1)
        assert.equal(b.meter, 24)
        assert.equal(count(f, result), 0)
      } else {
        assert.equal(count(f, result), 1)
        assert.equal(f.owner, result === 'hit' ? 1 : owner)
        assert.equal(b.action, 'stun')
        if (move === 'palm') assert.ok(b.kx > 5)
        if (move === 'threat') assert.ok(b.duration > 1)
      }
    }
  })
}

test('furniture collision events, arena bounds and losing a slipper', () => {
  const f = closeFight()
  advance(f, 0.9, { z: -1 })
  assert.equal(count(f, 'table'), 1)
  assert.ok(f.p[0].z >= -0.881)
  f.p[0].x = 1.36
  advance(f, 0.61, { z: -1 })
  assert.ok(count(f, 'sofa') > 0)
  advance(f, 2, { x: 1 })
  assert.ok(f.p[0].x <= 3.35)
  const slip = closeFight()
  slip.step(dt, { dodge: true }, {})
  assert.equal(slip.p[0].slipper, false)
  assert.equal(count(slip, 'slipper'), 1)
})

test('eight complete AI rounds cover all difficulties, four phases and both endings', () => {
  const wins = new Set(),
    plans = new Set()
  for (let level = 0; level < 4; level++)
    for (const seed of [345, 346]) {
      const f = new Fight(level, seeded(seed))
      // A reader of telegraphs and a player who just charges in with quick taps.
      for (let i = 0; i < 61 / dt && !f.done; i++) {
        const [a, b] = f.p,
          d = distance(a, b),
          holding = f.owner === 0
        const move = holding ? Number(d > 1.05) : -Number(d < 1.84)
        const h = { x: a.fx * move, z: a.fz * move }
        if (f.tug) h.press = beatTimes.some((t) => Math.abs(t - f.tug.age) < dt)
        else if (seed === 346 && b.contact && !b.used && b.contact - b.age < 0.085) h.guard = true
        else if (d < 1.45 && holding && i % 80 === 0) Object.assign(h, tap)
        else if (!holding && d < 1.55 && i % 120 < 68) h.guard = true
        else if (a.meter === 100 && d < 2 && holding) h.ultimate = true
        f.step(dt, h)
        plans.add(f.ai.plan)
        assert.ok(f.owner === 0 || f.owner === 1)
        for (const p of f.p) {
          assert.ok(p.stamina >= 0 && p.stamina <= 100 && p.meter >= 0 && p.meter <= 100)
          assert.ok(Number.isFinite(p.x + p.z))
        }
      }
      assert.equal(f.t, 60)
      assert.equal(f.done, true)
      assert.deepEqual(
        f.events.filter((e) => e.type === 'phase').map((e) => e.id),
        [1, 2, 3],
      )
      assert.equal(f.events.at(-1).type, 'end')
      assert.equal(f.events.at(-1).id, 1 - f.owner)
      wins.add(1 - f.owner)
      f.step(dt, tap)
      assert.equal(count(f, 'end'), 1)
    }
  assert.equal(wins.size, 2)
  assert.equal(plans.size, 3)
})
