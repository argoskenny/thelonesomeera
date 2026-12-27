import assert from 'node:assert/strict'
import test from 'node:test'
import { Show, evaluation, gates, grades } from '../src/show.js'

const frame = 1 / 120

function stage(t, choice = 'balls', mode = 'play', fixedRandom) {
  // Keep variety in the crowd and timing drift, and replay the same sequence on CI.
  let seed = 0x654321
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return fixedRandom ?? seed / 4294967296
  })
  const events = []
  const game = new Show((e) => events.push(e))
  events.length = 0
  game.start(mode, choice, 0, false)
  return { game, events, of: (type) => events.filter((e) => e.type === type) }
}

function until(game, condition, seconds = 5) {
  for (let i = 0; i < seconds / frame; i++) {
    if (condition()) return
    game.tick(frame)
  }
  assert.fail(`Condition not reached after ${seconds}s in ${game.mode} / ${game.act}`)
}

// Approach the next catch through the real clock, including tutorial slow motion.
// Positive lead means an early tap. Negative lead waits until after the target.
function approach(game, lead) {
  const target = game.next
  assert.ok(target)
  for (let i = 0; i < 640 && game.left - lead > 1e-7; i++) {
    game.tick(Math.min(frame, game.left - lead))
  }
  assert.equal(game.next, target)
  assert.ok(Math.abs(game.left - lead) < 1e-6)
}

function tap(game, action) {
  game.key(action)
  game.key(action, false)
}

function juggle(game, lead = 0.01, modifier) {
  const target = game.next
  approach(game, lead)
  if (modifier) tap(game, modifier)
  tap(game, target.side < 0 ? 'left' : 'right')
  until(game, () => game.next !== target)
  assert.ok(['hit', 'rescue'].includes(game.lastEvent?.type), game.lastEvent?.reason)
  return game.lastEvent
}

test('the menu keeps juggling and occasionally fumbles without player input', (t) => {
  const { game, of } = stage(t, 'balls', 'menu')
  tap(game, 'save')
  until(game, () => of('miss').length > 0, 10)
  assert.ok(of('hit').length >= 5)
  assert.equal(game.tips, 0)
  assert.equal(game.elapsed, 0)
  assert.equal(game.mode, 'menu')
  until(game, () => game.combo === 0 && game.lastEvent?.type === 'hit')
})

test('timing grades change the score, combo and next flight of the same prop', (t) => {
  const { game } = stage(t)
  const scores = [],
    times = []
  for (const [rank, fraction] of [0.1, 0.35, 0.62, 0.91].entries()) {
    game.start('play', 'balls')
    const first = game.next
    const lead = game.window * fraction
    const event = juggle(game, lead)
    const nextFlight = game.slots.at(-1)
    assert.equal(event.grade, grades[rank])
    assert.equal(event.delta, -Math.round(lead * 1000))
    assert.equal(game.count[rank], 1)
    assert.equal(game.combo, rank === 3 ? 0 : 1)
    assert.equal(nextFlight.id, first.id)
    assert.equal(nextFlight.side, -first.side)
    assert.equal(nextFlight.n, first.n + 3)
    assert.equal(game.score, event.points)
    if (rank) assert.notEqual(nextFlight.variance, 0)
    scores.push(event.points)
    times.push(nextFlight.airtime)
  }
  for (let i = 1; i < 4; i++) {
    assert.ok(scores[i] < scores[i - 1])
    assert.ok(times[i] < times[i - 1])
  }
  assert.equal(juggle(game, -0.066).delta, 66)
})

test('a queued valid catch is resolved once on contact, even after repeated taps', (t) => {
  const { game, of } = stage(t)
  approach(game, 0.061)
  tap(game, 'left')
  tap(game, 'right')
  tap(game, 'left')
  assert.equal(game.hits, 0)
  assert.equal(of('danger').length, 0)
  until(game, () => game.hits > 0)
  assert.equal(of('hit').length, 1)
  assert.equal(game.lastEvent.delta, -61)
  assert.equal(game.next.side, 1)
})

test('ball and baton centres follow continuous arcs and the grip returns to the palm', (t) => {
  const { game } = stage(t)
  for (const act of ['balls', 'torches', 'clubs']) {
    game.start('play', act)
    const n = game.next
    const flight = Array.from({ length: 121 }, (_, i) =>
      game.projectile(n, n.launch + ((n.due - n.launch) * i) / 120),
    )
    const first = flight[0],
      last = flight.at(-1)
    assert.ok(Math.abs(first.x - n.release.x) < 1e-7)
    assert.ok(Math.abs(first.y - n.release.y - n.offset) < 1e-7)
    assert.ok(Math.abs(last.x - n.target.x) < 1e-7)
    assert.ok(Math.abs(last.y - n.target.y - n.offset) < 1e-7)
    assert.ok(Math.abs(last.z - n.target.z) < 1e-7)
    assert.ok(first.vy > 0 && last.vy < 0)
    assert.ok(flight[60].y > first.y + 0.6)
    for (let i = 1; i < flight.length; i++) {
      const a = flight[i - 1],
        b = flight[i]
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.09)
      assert.ok(b.vy < a.vy)
      assert.ok(Number.isFinite(b.spin) && Number.isFinite(b.angle))
    }
  }
})

for (const [reason, lead, key] of [
  ['wrong', 0.04, 'right'],
  ['early', 0.24, 'left'],
  ['late', -0.2, 'left'],
  ['miss', 0, null],
]) {
  test(`${reason} drops one catch and scatters the other objects without extra penalties`, (t) => {
    const { game, of } = stage(t)
    approach(game, lead)
    if (key) tap(game, key)
    assert.deepEqual(
      of('danger').map((e) => e.reason),
      key ? [reason] : [],
    )
    until(game, () => game.count[4] === 1)
    assert.equal(game.lastEvent.reason, reason)
    assert.equal(game.lastEvent.grade, 'Miss')
    assert.equal(of('miss').length, 1)
    assert.equal(of('scatter').length, 2)
    assert.deepEqual(game.count, [0, 0, 0, 0, 1])
    assert.equal(game.combo, 0)
    assert.equal(game.next, undefined)
    assert.equal(game.objects.length, 0)
    until(game, () => !!game.next)
    assert.equal(game.next.side, 1)
    juggle(game)
    assert.deepEqual(game.count, [1, 0, 0, 0, 1])
  })
}

test('Space saves a wrong hand, respects cooldown, and can catch a late fall', (t) => {
  const { game, of } = stage(t)
  tap(game, 'save')
  assert.equal(game.canSave, true)
  assert.equal(of('wait').length, 1)
  approach(game, 0.11)
  tap(game, 'right')
  tap(game, 'save')
  assert.equal(of('armed').length, 1)
  until(game, () => game.saves === 1)
  assert.equal(game.lastEvent.type, 'rescue')
  assert.equal(game.lastEvent.grade, 'Good')
  assert.equal(game.canSave, false)
  approach(game, 0.12)
  tap(game, 'save')
  assert.equal(of('cooldown').length, 1)
  assert.equal(game.next.saved, false)
  while (game.time < game.rescueAt) juggle(game)
  assert.equal(game.canSave, true)
  approach(game, -0.207)
  tap(game, 'save')
  assert.equal(game.saves, 2)
  assert.equal(of('miss').length, 0)
})

test('the tutorial requires the requested actions and stops on the ready screen', (t) => {
  const { game, of } = stage(t, 'balls', 'learn')
  for (let i = 0; i < 3; i++) juggle(game)
  assert.equal(game.step, 1)
  juggle(game)
  assert.equal(game.step, 1)
  const ordinary = game.slots.at(-1)
  const high = juggle(game, 0.03, 'high')
  assert.equal(high.high, true)
  assert.ok(game.slots.at(-1).airtime > ordinary.airtime)
  juggle(game, 0.03, 'low')
  assert.equal(game.step, 3)
  juggle(game, 0.1, 'save')
  assert.equal(game.saves, 1)
  const trick = juggle(game, 0.03, 'trick')
  assert.ok(trick.trick)
  assert.ok(trick.points > high.points)
  assert.deepEqual(
    of('lesson').map((e) => e.step),
    [1, 2, 3, 4, 5],
  )
  assert.equal(game.mode, 'ready')
  const frozen = game.time
  game.tick(1)
  assert.equal(game.time, frozen)
  game.start('play')
  assert.equal(game.step, 0)
  assert.equal(game.hits, 0)
  assert.equal(game.canSave, true)
})

test('a low torch needs crouch and a miss catches the costume on fire', (t) => {
  const { game } = stage(t, 'torches')
  for (let i = 0; i < 3; i++) juggle(game)
  assert.equal(game.next.low, true)
  assert.ok(juggle(game, 0.03, 'low').low)
  for (let i = 0; i < 3; i++) juggle(game)
  approach(game, 0.03)
  tap(game, 'right')
  until(game, () => game.lastEvent.type === 'miss')
  assert.equal(game.lastEvent.reason, 'stand')
  assert.equal(game.lastEvent.gag, 'burn')
})

test('club grip orientation can reject a tap inside the hand timing window', (t) => {
  const { game, of } = stage(t, 'balls', 'play', 0.18)
  const normalWindow = game.window
  game.start('play', 'clubs')
  assert.ok(game.window < normalWindow)
  // A poor double turn creates a handle-angle error on its next return.
  assert.equal(juggle(game, 0.094, 'trick').grade, 'Bad')
  assert.equal(juggle(game).grade, 'Perfect')
  assert.equal(juggle(game).grade, 'Perfect')
  approach(game, game.window * 0.94)
  tap(game, 'right')
  assert.equal(of('danger').at(-1)?.reason, 'grip')
  until(game, () => game.lastEvent.type === 'miss')
  assert.equal(game.lastEvent.reason, 'grip')
  assert.equal(game.lastEvent.gag, 'bonk')
})

test('countersteering a unicycle stabilizes it and a pre-launch crash drops a held prop', (t) => {
  const { game } = stage(t, 'cycle')
  assert.ok(game.lift > 0)
  game.key('balanceR')
  until(game, () => game.lean > 0.45)
  game.key('balanceR', false)
  game.key('balanceL')
  until(game, () => game.lean < 0.1)
  assert.equal(game.count[4], 0)
  game.start('play', 'cycle')
  game.key('balanceR')
  until(game, () => game.lean > 0.92)
  const held = game.objects.find((o) => o.id === game.next.id)
  until(game, () => game.count[4] > 0)
  assert.equal(game.lastEvent.kind, 'wheel')
  assert.equal(game.lastEvent.reason, 'tilt')
  assert.equal(game.lastEvent.gag, 'trip')
  assert.ok(Math.abs(game.lastEvent.object.y - held.y) < 0.06, 'the dropped prop must start at the hand')
  assert.equal(game.lean, 0)
})

test('skill attracts spectators, a comic accident earns tips and repeated misses lose the crowd', (t) => {
  const { game } = stage(t)
  const initial = game.crowd
  for (let i = 0; i < 12; i++) juggle(game)
  assert.equal(game.combo, 12)
  assert.ok(game.tips > 0 && game.fame > 0 && game.crowd > initial)
  const { crowd, tips, fame } = game
  until(game, () => game.count[4] === 1)
  assert.ok(game.lastEvent.comedy)
  assert.ok(game.crowd > crowd && game.tips > tips && game.fame > fame)
  assert.equal(game.combo, 0)
  assert.equal(game.best, 12)
  const first = { audience: game.crowd, mood: game.mood, shame: game.shame }
  until(game, () => game.count[4] === 2)
  assert.equal(game.lastEvent.comedy, false)
  assert.ok(game.crowd < first.audience && game.mood < first.mood && game.shame > first.shame)
})

test('a full 180-second tour progresses through three acts, bows once, pays out and restarts', (t) => {
  const { game, of } = stage(t, 'tour')
  assert.equal(game.duration, 180)
  for (let i = 0; i < 10802 && game.mode === 'play'; i++) {
    if (game.next && game.left < 0.009) {
      if (game.next.low) tap(game, 'low')
      tap(game, game.next.side < 0 ? 'left' : 'right')
    }
    game.tick(1 / 60)
  }
  assert.equal(game.mode, 'ending')
  assert.ok(Math.abs(game.elapsed - 180) < 0.02)
  assert.deepEqual(
    of('act').map((e) => e.act),
    ['balls', 'torches', 'taiwan'],
  )
  assert.deepEqual(
    new Set(of('hit').map((e) => e.kind)),
    new Set(['ball', 'torch', 'tea', 'pineapple', 'sandal', 'melon', 'chicken', 'rice']),
  )
  assert.equal(of('miss').length, 0)
  assert.ok(game.hits > 300)
  assert.equal(game.hits, game.count[0])
  assert.equal(game.combo, game.hits)
  assert.equal(game.peak, 20)
  assert.equal(
    game.score,
    of('hit').reduce((sum, e) => sum + e.points, 0),
  )
  assert.equal(
    game.tips,
    of('tip').reduce((sum, e) => sum + e.amount, 0),
  )
  const fame = game.fame
  until(game, () => game.bow > 0.9)
  until(game, () => game.mode === 'done')
  assert.equal(evaluation(game), 'legend')
  assert.ok(game.fame > fame && game.fame >= Math.max(...gates))
  const paid = game.fame
  game.tick(5)
  assert.equal(game.fame, paid)
  assert.equal(of('bow').length, 1)
  assert.equal(of('done').length, 1)
  const normal = game.window
  game.start('play', 'finale', 2)
  assert.ok(game.window < normal)
  assert.equal(game.elapsed, 0)
  assert.equal(game.fame + game.best + game.combo + game.score + game.tips + game.shame, 0)
  assert.deepEqual(game.count, [0, 0, 0, 0, 0])
  assert.deepEqual(game.controls, {})
  assert.equal(juggle(game).kind, 'club')
})

test('a no-input tour ends on time and can become a viral comic performance', (t) => {
  const { game, of } = stage(t, 'tour')
  until(game, () => game.mode === 'done', 184)
  assert.ok(game.elapsed >= 180 && game.elapsed < 180.02)
  assert.equal(game.hits, 0)
  assert.equal(game.score, 0)
  assert.equal(game.count[4], of('miss').length)
  assert.ok(game.laughs >= 6 && game.tips > 0 && game.fame > 0)
  assert.ok(game.shame <= 100 && game.crowd >= 2)
  assert.equal(evaluation(game), 'viral')
})

test('audience requests pay once, then expire without taking away a combo', (t) => {
  const { game, of } = stage(t)
  while (game.elapsed < 9) juggle(game)
  assert.equal(game.request.how, 'high')
  juggle(game, 0.01, 'high')
  assert.equal(game.request.count, 1)
  const { prize } = game.request
  const income = game.tips
  juggle(game, 0.01, 'high')
  assert.equal(game.request, null)
  assert.ok(game.tips >= income + prize)
  assert.equal(of('requestDone').length, 1)
  while (game.elapsed < 29) juggle(game)
  while (game.elapsed < 38) juggle(game, 0.097)
  assert.equal(game.request, null)
  assert.equal(of('requestDone').length, 1)
  assert.equal(game.combo, game.hits)
})

test('successful spins release first and finish before the next contact', (t) => {
  const { game } = stage(t)
  const event = juggle(game, 0.01, 'trick')
  assert.ok(event.trick)
  const trick = game.slots.at(-1)
  assert.ok(trick.launch < game.turnAt)
  assert.ok(game.turnAt + game.turnLength < game.next.due)
  until(game, () => game.spin > 2.9)
  assert.ok(game.objects.every((o) => o.hand === undefined))
})

test('the mixed finale takes a prop behind the body and brings it back into play', (t) => {
  const { game } = stage(t, 'finale')
  for (let i = 0; i < 4; i++) juggle(game, 0.01, game.next.low ? 'low' : undefined)
  assert.ok(game.next.behind)
  const n = game.next
  const palm = game.projectile(n, n.due)
  assert.ok(palm.z < 0 && Math.abs(palm.x) > 0.4)
  const event = juggle(game)
  assert.equal(event.behind, true)
  const nextThrow = game.slots.at(-1)
  assert.ok(nextThrow.grip.z < 0 && nextThrow.release.z > 0)
})

test('two-button play is the default and completes training with four alternating catches', () => {
  const game = new Show()
  game.start('learn')
  assert.equal(game.assisted, true)
  juggle(game, 0.14)
  juggle(game, -0.089)
  assert.equal(game.step, 1)
  juggle(game, 0.06)
  juggle(game, 0.025)
  assert.equal(game.mode, 'ready')
  assert.equal(game.count[4], 0)
  game.start('play')
  assert.equal(game.beat, 0.6)
  assert.equal(game.hits, 0)
})

test('green cues protect the streak at all three speeds and a wrong-side correction awards one save', () => {
  const game = new Show()
  for (const difficulty of [0, 1, 2]) {
    game.start('play', 'balls', difficulty)
    until(game, () => game.cueOpen)
    assert.equal(juggle(game, game.left).grade !== 'Bad', true)
    const edge = -game.window * 0.884
    approach(game, edge)
    assert.equal(game.cueOpen, true)
    juggle(game, edge)
    assert.equal(game.combo, 2)
    approach(game, 0.048)
    tap(game, 'right')
    assert.equal(game.next.error, 'wrong')
    approach(game, -0.081)
    tap(game, 'left')
    assert.equal(game.saves, 1)
    assert.equal(game.combo, 3)
    assert.equal(game.lastEvent.type, 'rescue')
    assert.equal(game.hits, 3)
    approach(game, 0.065)
    tap(game, 'left')
    until(game, () => game.count[4] === 1)
    assert.equal(game.lastEvent.reason, 'wrong')
  }
})

test('two-button medley lands all acts, requests and tricks, with no outstanding cue at transitions', (t) => {
  const { game, of } = stage(t)
  game.start('play', 'tour', 0, true)
  let lastAct, lastCue
  const hands = new Set()
  let minDistance = Infinity
  for (let i = 0; i < 22000 && game.mode !== 'done'; i++) {
    if (lastAct && lastAct !== game.act) assert.equal(lastCue, undefined)
    lastAct = game.act
    if (game.cueOpen && game.left < 0.01 && game.next.tap === undefined) {
      const action = game.next.side < 0 ? 'left' : 'right'
      hands.add(action)
      tap(game, action)
    }
    const balls = game.objects.filter((o) => o.kind === 'ball')
    for (const a of balls)
      for (const b of balls)
        if (a.id < b.id) minDistance = Math.min(minDistance, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z))
    lastCue = game.next
    game.tick(frame)
  }
  assert.equal(game.mode, 'done')
  assert.deepEqual(hands, new Set(['left', 'right']))
  assert.equal(game.count[4], 0)
  assert.ok(game.hits > 275)
  assert.ok(minDistance > 0.164, 'the three balls must clear one another, including high throws')
  assert.equal(of('requestDone').length, 9)
  for (const action of ['high', 'low', 'trick']) assert.ok(of('hit').some((e) => e[action]))
  assert.equal(of('done').length, 1)
})

test('low catches bend the knees early, and a heavier prop transfers more weight to the knees', (t) => {
  const { game } = stage(t)
  game.start('play', 'torches', 0, true)
  for (let i = 0; i < 3; i++) juggle(game)
  approach(game, 0.13)
  assert.ok(game.low > 0.72)
  assert.ok(juggle(game).low)
  game.start('play', 'taiwan', 0, true)
  juggle(game)
  for (let i = 0; i < 14; i++) game.tick(frame)
  const light = game.weight
  while (game.next.kind !== 'rice') juggle(game)
  juggle(game)
  for (let i = 0; i < 14; i++) game.tick(frame)
  assert.ok(game.weight > light + 0.6)
})

test('assisted unicycle balances without steering, and holding one button does not play the game', (t) => {
  const { game } = stage(t)
  game.start('play', 'cycle', 0, true)
  for (let i = 0; i < 60; i++) {
    juggle(game, 0.11)
    assert.ok(Math.abs(game.lean) < 0.4)
  }
  assert.equal(game.count[4], 0)
  approach(game, 0.04)
  game.key('left')
  until(game, () => game.count[4] >= 1)
  assert.equal(game.hits, 61)
  assert.equal(game.lastEvent.reason, 'miss')
})

test('the finale switches between handle and palm catches on each individual hand', (t) => {
  const { game } = stage(t)
  game.start('play', 'finale', 0, true)
  for (let i = 0; i < 5; i++) {
    approach(game, 0.045)
    const item = game.next
    const h = item.side < 0 ? 0 : 1
    const handle = ['club', 'torch'].includes(item.kind)
    assert.equal(game.handles[h], handle ? 1 : 0)
    juggle(game)
    assert.equal(game.handles[h], handle ? 1 : 0)
  }
})

test('even the friendliest crowd loses patience by the third consecutive miss', (t) => {
  const { game, of } = stage(t, 'balls', 'play', 0.1)
  for (let i = 0; i < 9; i++) juggle(game)
  until(game, () => game.count[4] === 2, 9)
  const before = game.crowd
  until(game, () => game.count[4] === 3)
  assert.equal(of('miss')[2].comedy, false)
  assert.ok(game.crowd < before)
})

test('two-button swing changes the real catch time and returns to the music grid', (t) => {
  const { game } = stage(t)
  game.start('play', 'balls', 0, true)
  const gaps = [],
    cues = []
  const start = game.next.due
  for (let i = 0; i < 16; i++) {
    const n = game.next
    gaps.push(Math.round(n.gap * 1000))
    cues.push(n.pace)
    if (i === 6) {
      approach(game, 0.2)
      assert.equal(game.cueOpen, false)
      assert.ok(game.window < 0.2)
    }
    const event = juggle(game)
    assert.equal(event.grade, 'Perfect')
    assert.equal(event.pace, n.pace)
    if (n.pace) {
      const normal = 150 * (1 + game.combo * 0.043) * (1 + (event.high ? 0.35 : 0)) * (1 + n.mass * 0.12)
      assert.equal(event.points, Math.round(normal * 1.2))
    }
  }
  assert.deepEqual(gaps.slice(0, 8), [600, 600, 600, 600, 600, 600, 800, 400])
  assert.deepEqual(gaps.slice(14), [400, 800])
  assert.deepEqual(cues.slice(5, 8), ['', 'slowBeat', 'quickBeat'])
  assert.ok(Math.abs(game.next.due - start - 16 * game.beat) < 1e-6)
})

test('a steady early tap on a delayed beat can be corrected and followed by a quick catch', (t) => {
  const { game } = stage(t)
  game.start('play', 'balls', 0, true)
  for (let i = 0; i < 6; i++) juggle(game)
  approach(game, 0.2)
  tap(game, 'left')
  assert.equal(game.next.error, 'early')
  assert.equal(juggle(game, 0.037).type, 'rescue')
  assert.equal(game.next.pace, 'quickBeat')
  assert.equal(juggle(game, -0.048).grade, 'Perfect')
  assert.equal(game.combo, 8)
  assert.equal(game.saves, 1)
})

test('all speeds and prop sets keep readable spacing even with imperfect catches', (t) => {
  const { game } = stage(t)
  for (const act of ['balls', 'torches', 'taiwan', 'clubs', 'cycle', 'finale']) {
    for (const level of [0, 1, 2]) {
      game.start('play', act, level, true)
      const cues = new Set()
      for (let i = 0; i < 68; i++) {
        const n = game.next
        assert.ok(n.gap >= (game.beat * 2) / 3 - 1e-6, act)
        assert.ok(n.launch < n.due - 0.48, act)
        assert.equal(n.side, i % 2 ? 1 : -1)
        cues.add(n.pace)
        const lead = (i % 2 ? -0.59 : 0.69) * game.window
        approach(game, lead)
        assert.equal(game.cueOpen, true)
        juggle(game, lead)
      }
      assert.deepEqual(cues, new Set(['', 'slowBeat', 'quickBeat']))
      assert.equal(game.combo, 68)
    }
  }
})

test('consecutive ball misses vary the gag and restart with a regular count-in', (t) => {
  const { game } = stage(t)
  game.start('play', 'balls', 0, true)
  let last
  for (let i = 1; i <= 6; i++) {
    until(game, () => game.count[4] === i)
    const { gag } = game.lastEvent
    if (i === 1) assert.equal(gag, 'bonk')
    assert.notEqual(gag, last)
    last = gag
    until(game, () => game.next)
    assert.ok(game.slots.every((n) => !n.pace))
    assert.ok(game.left > 1.4)
  }
  game.start('learn')
  assert.equal(game.lastGag, '')
  assert.equal(game.window, 0.29)
})

test('retiring one prop leaves time to reach the next even in a fast pair', (t) => {
  const { game } = stage(t)
  for (const act of ['balls', 'taiwan'])
    for (const difficulty of [0, 2]) {
      game.start('play', act, difficulty, true)
      while (game.mode === 'play') {
        const before = game.hands.slice()
        if (game.next && game.left < 0.01 && game.next.tap === undefined)
          tap(game, game.next.side < 0 ? 'left' : 'right')
        game.tick(frame)
        game.tick(frame)
        if (game.elapsed < 177) continue
        game.hands.forEach((p, i) => {
          const q = before[i]
          assert.ok(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 0.063, 'Wrist snapped back at the end of ' + act)
        })
      }
      assert.equal(game.count[4], 0)
    }
})
