import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Guard, perch, boundary, length, reactions } from '../src/guard.ts'
import { Controls, Flight, bodyHeight, wrap } from '../src/flight.ts'

// Exercise the same input edges, flight integrator and visitor clock as the game.
// The no-model pose gives us an independent contact position in metres.
function fixture({ practice = false, hz = 60, obstacles = [] } = {}) {
  const bird = new Flight(obstacles)
  const keys = new Controls()
  const events = []
  const game = new Guard(bird, keys, (cue, where) => {
    events.push({ cue, time: game.time, where: where?.clone(), bird: bird.pos.clone() })
  })
  game.reset(practice)
  const frame = () => game.update(1 / hz)
  const run = (seconds) => {
    for (let i = 0; i < Math.round(seconds * hz); i++) frame()
  }
  function until(check, timeout = 3) {
    const steps = Math.ceil(timeout * hz)
    for (let i = 0; i < steps && !check(); i++) frame()
    assert.ok(check(), 'Condition timed out at ' + game.time + 's (' + game.action + ')')
  }
  function tap(...inputs) {
    for (const input of inputs) {
      keys.press(input)
      keys.lift(input)
    }
  }
  const cues = (cue) => events.filter((e) => e.cue === cue)
  return { game, bird, keys, events, cues, frame, run, until, tap }
}

test('Three missed visitors disturb the nest exactly once each and end the round', () => {
  const { game, bird, frame, cues, run } = fixture()
  assert.equal(game.saves, 3)
  assert.equal(game.action, 'perch')
  const remaining = []
  for (let i = 0; i < 90 * 60 && !game.result; i++) {
    const before = game.saves
    frame()
    if (before !== game.saves) remaining.push(game.saves)
    assert.ok(game.danger >= 0 && game.danger <= 1)
    assert.ok(bird.pos.equals(perch))
  }
  assert.deepEqual(remaining, [2, 1, 0])
  assert.equal(game.result, 'fail')
  assert.equal(game.score, 0)
  assert.equal(game.fled, 3)
  assert.ok(game.time > 5 && game.time < length)
  assert.equal(cues('disturb').length, 3)
  assert.ok(cues('warn')[0].time < cues('disturb')[0].time)
  const time = game.time
  run(2)
  assert.equal(game.time, time)
  assert.equal(cues('fail').length, 1)
  assert.equal(cues('win').length, 0)
  game.reset()
  assert.equal(game.result, '')
  assert.equal(game.saves, 3)
  assert.equal(game.fled, 0)
  assert.equal(game.time, 0)
  frame()
  assert.ok(game.time > 0 && game.active.length === 1)
})

test('Ordinary takeoff and E return use a flight path and settle onto the branch', () => {
  const { game, bird, keys, tap, frame, run, until, cues } = fixture()
  keys.press('KeyW')
  keys.press('Space')
  run(0.64)
  keys.lift('KeyW')
  keys.lift('Space')
  assert.equal(game.action, 'free')
  assert.ok(bird.airborne && bird.pos.distanceTo(perch) > 3)
  const away = bird.pos.clone()
  tap('KeyE')
  frame()
  assert.equal(game.action, 'home')
  assert.ok(bird.pos.distanceTo(away) < 1 && bird.pos.distanceTo(perch) > 2)
  tap('KeyE')
  frame()
  until(() => game.action === 'perch')
  assert.equal(cues('return').length, 1)
  assert.equal(cues('land').length, 1)
  assert.ok(bird.pos.equals(perch))
  assert.equal(bird.vel.lengthSq(), 0)
  assert.equal(bird.airborne, false)
  assert.equal(bird.stamina, 100)
  assert.equal(game.taps, 0)
})

test('Right-click turns toward a marked visitor, cycles focus and yields to manual turning', () => {
  const { game, bird, keys, tap, frame, until } = fixture()
  until(() => game.active.length >= 2, 9)
  const [first, second] = game.active
  assert.ok(first.marked && first.radius <= boundary)
  keys.turn(320, 0)
  frame()
  tap('Mouse2')
  frame()
  assert.equal(game.watched, first)
  const direction = first.head.clone().sub(bird.pos)
  assert.ok(Math.abs(wrap(keys.yaw - Math.atan2(direction.x, -direction.z))) < 0.015)
  assert.equal(game.taps, 0)
  tap('Mouse2')
  frame()
  assert.equal(game.watched, second)
  keys.turn(160, 15)
  const yaw = keys.yaw
  frame()
  assert.equal(game.watched, null)
  assert.equal(keys.yaw, yaw)
  assert.equal(game.action, 'perch')
})

test('Left-click must physically reach a moving head before awarding a single tap', () => {
  const { game, bird, keys, tap, frame, run, cues } = fixture()
  frame()
  const visitor = game.active[0]
  const head = visitor.head.clone()
  assert.ok(bird.pos.distanceTo(head) > 8)
  tap('Mouse2')
  frame()
  keys.press('Mouse0')
  frame()
  assert.equal(game.action, 'dive')
  assert.equal(game.victim, visitor)
  assert.equal(game.score, 0)
  for (let i = 0; i < 120 && game.taps === 0; i++) {
    frame()
    if (bird.pos.distanceTo(visitor.head) > 0.4) {
      assert.equal(game.taps, 0)
      assert.equal(cues('slap').length, 0)
    }
  }
  assert.ok(head.distanceTo(visitor.head) > 0.5)
  assert.ok(bird.pos.distanceTo(visitor.head) < 0.32)
  assert.equal(game.taps, 1)
  assert.equal(game.score, 100)
  assert.equal(game.combo, 1)
  assert.equal(game.action, 'rise')
  assert.equal(visitor.phase, 'flee')
  assert.equal(visitor.targetable, false)
  run(1)
  keys.lift('Mouse0')
  assert.equal(game.taps, 1)
  assert.equal(cues('slap').length, 1)
  assert.ok(cues('slap')[0].bird.distanceTo(cues('slap')[0].where) < 0.33)
})

test('No remote tap through an obstacle, out of range, or after cancelling with E', () => {
  const blocked = fixture()
  blocked.frame()
  const mid = blocked.bird.pos.clone().lerp(blocked.game.active[0].head, 0.5)
  blocked.bird.obs.push({ x: mid.x, z: mid.z, r: 0.44, bottom: -0.4, top: 10, kind: 'tree' })
  blocked.tap('Mouse2', 'Mouse0')
  blocked.frame()
  assert.equal(blocked.game.clear, false)
  assert.equal(blocked.game.action, 'perch')
  assert.equal(blocked.game.score, 0)
  assert.equal(blocked.cues('dive').length, 0)

  const distant = fixture()
  distant.keys.press('Space')
  distant.run(3.1)
  distant.keys.lift('Space')
  distant.tap('Mouse2', 'Mouse0')
  distant.frame()
  assert.ok(distant.game.target && distant.game.reach > distant.game.range)
  assert.equal(distant.game.action, 'free')
  assert.equal(distant.cues('dive').length, 0)
  assert.equal(distant.game.score, 0)

  const cancel = fixture()
  cancel.frame()
  cancel.tap('Mouse2', 'Mouse0')
  cancel.run(0.3)
  assert.equal(cancel.game.action, 'dive')
  cancel.tap('KeyE')
  cancel.frame()
  assert.equal(cancel.game.action, 'home')
  cancel.until(() => cancel.game.action === 'perch')
  assert.equal(cancel.game.victim, null)
  assert.equal(cancel.game.taps, 0)
  assert.equal(cancel.cues('slap').length, 0)
})

test('Raised umbrella blocks the first pass, then a turn and a second pass succeed', () => {
  const { game, bird, keys, tap, frame, until, cues } = fixture({ practice: true })
  until(() => game.active[0]?.type === 'umbrella' && game.active[0].cover, 55)
  const walker = game.active[0]
  tap('Mouse2', 'Mouse0')
  frame()
  assert.equal(game.victim, walker)
  until(() => game.action === 'rise')
  assert.equal(game.blocked, 1)
  assert.equal(game.taps, 0)
  assert.equal(game.score, 0)
  assert.equal(game.combo, 0)
  assert.equal(cues('canopy').length, 1)
  assert.equal(cues('slap').length, 0)
  assert.ok(walker.targetable && walker.held > 0)
  assert.ok(bird.pos.y - walker.head.y > 0.43)
  const incomingYaw = keys.yaw
  until(() => game.action === 'free' && game.cool <= 0)
  assert.ok(!walker.cover && walker.held > 0)
  // With no steering input the bird turns back automatically after the rebound.
  assert.ok(Math.cos(keys.yaw - incomingYaw) < -0.5)
  assert.equal(game.watched, walker)
  assert.equal(game.target, walker)
  tap('Mouse0')
  frame()
  assert.equal(game.victim, walker)
  until(() => game.taps > 0)
  assert.equal(walker.phase, 'flee')
  assert.equal(game.taps, 1)
  assert.equal(game.blocked, 1)
  assert.equal(cues('slap').length, 1)
  assert.ok(game.score >= 150)
})

test('A low free-flight pass from behind rewards a close approach only', () => {
  // Match the same first visitor and flight speed. Change only the lateral clearance.
  for (const offset of [1.1, 0]) {
    const { game, bird, keys, frame, run, cues } = fixture()
    frame()
    const walker = game.active[0]
    keys.press('KeyW')
    frame()
    const side = new Vector3(walker.dir.z, 0, -walker.dir.x)
    bird.pos.copy(walker.head).addScaledVector(walker.dir, -0.56).addScaledVector(side, offset)
    bird.pos.y += bodyHeight + 0.04
    bird.vel.copy(walker.dir).multiplyScalar(9)
    keys.yaw = Math.atan2(walker.dir.x, -walker.dir.z)
    keys.pitch = 0
    run(0.14)
    assert.equal(cues('dive').length, 0)
    assert.equal(game.taps, offset ? 0 : 1)
    assert.equal(game.behind, offset ? 0 : 1)
    assert.equal(game.score, offset ? 0 : 150)
  }
})

for (const hz of [30, 60, 120]) {
  test('A complete round stops at 90 s with normal controls at ' + hz + ' Hz', () => {
    const { game, tap, frame, cues, run } = fixture({ hz })
    assert.equal(length, 90)
    for (let i = 0; i < 91 * hz && !game.result; i++) {
      if (game.action === 'perch' && game.active.length && game.cool <= 0) tap('Mouse2', 'Mouse0')
      else if (game.action === 'rise') tap('KeyE')
      frame()
      assert.ok(game.time <= 90)
      if (game.time < 90) assert.equal(game.result, '')
    }
    assert.equal(game.result, 'win')
    assert.equal(game.time, 90)
    assert.equal(game.endTime, 0)
    assert.ok(game.saves > 0 && game.score > 0 && game.taps > 10 && game.best > 1)
    assert.equal(game.taps, cues('slap').length)
    assert.equal(game.blocked, cues('canopy').length)
    const score = game.score
    tap('Mouse0')
    run(1)
    assert.equal(game.score, score)
    assert.equal(cues('win').length, 1)
    assert.equal(cues('fail').length, 0)
    game.reset()
    assert.equal(game.time, 0)
    assert.equal(game.result, '')
    assert.equal(game.score + game.taps + game.blocked + game.best, 0)
    frame()
    assert.equal(game.action, 'perch')
  })
}

test('Practice continues past the round limit without spending the three chances', () => {
  const { game, run, cues } = fixture({ practice: true })
  run(95)
  assert.equal(game.result, '')
  assert.equal(game.saves, 3)
  assert.ok(game.fled > 3 && game.time > 90)
  assert.equal(cues('disturb').length, 0)
})

test('Restart clears pending inputs, transient feedback, moving visitors and previous points', () => {
  const { game, keys, bird, frame, tap, until } = fixture()
  frame()
  tap('Mouse0')
  until(() => game.taps === 1)
  assert.ok(game.score > 0 && game.feedback > 0 && game.positions.length > 0)
  keys.press('Space')
  keys.press('KeyE')
  keys.turn(172, 20)
  game.reset()
  for (const key of [
    'time',
    'score',
    'taps',
    'best',
    'combo',
    'blocked',
    'behind',
    'fled',
    'strike',
    'stun',
    'notice',
    'flash',
    'bounce',
    'cool',
    'feedback',
    'homeBlink',
    'focusTime',
    'added',
  ]) {
    assert.equal(game[key], 0, key)
  }
  assert.ok(game.point.lengthSq() === 0)
  assert.equal(game.saves, 3)
  assert.equal(game.action, 'perch')
  assert.equal(game.result, '')
  assert.equal(game.pop, '')
  assert.equal(game.hint, '')
  assert.equal(game.watched, null)
  assert.equal(game.target, null)
  assert.equal(game.victim, null)
  assert.equal(game.count, 1)
  const present = game.visitors.filter((v) => v.active).length
  assert.equal(present, 24)
  assert.equal(game.positions.length, 0)
  assert.equal(keys.down.size, 0)
  assert.equal(keys.once.size, 0)
  assert.equal(keys.turned, false)
  assert.ok(bird.pos.equals(perch))
  frame()
  assert.equal(game.action, 'perch')
  assert.equal(game.positions.length, present)
  assert.equal(game.active.length, 1)
})
test('A curving dive cannot clear a roof or cross an obstacle that enters the flight path', () => {
  for (const addLate of [false, true]) {
    const { game, bird, tap, frame, run, cues } = fixture()
    frame()
    const p = bird.pos.clone().lerp(game.active[0].head, 0.5)
    const roof = { x: p.x, z: p.z, r: 0.54, bottom: p.y + 0.42, top: p.y + 1.2, kind: 'prop' }
    if (!addLate) bird.obs.push(roof)
    tap('Mouse2', 'Mouse0')
    frame()
    assert.equal(game.action, addLate ? 'dive' : 'perch')
    if (addLate) bird.obs.push(roof)
    run(1.8)
    assert.equal(game.taps, 0)
    assert.equal(cues('slap').length, 0)
    assert.equal(game.action, addLate ? 'free' : 'perch')
  }
})

test('Sixteen arrival patterns preserve a first visitor in view and play through without losing a life', () => {
  const approaches = new Set()
  for (let route = 0; route < 16; route++) {
    const { game, frame, tap } = fixture()
    game.reset(false, route)
    frame()
    assert.ok(game.target && game.clear)
    let previous = '',
      clock = 0
    for (let i = 0; i < 91 * 60 && !game.result; i++) {
      if (game.action !== previous) {
        clock = 0
        previous = game.action
      }
      clock += 1 / 60
      if (game.action === 'perch' && game.active.length && game.cool <= 0 && clock > 0.42) {
        if (game.active[0].serial === 2) approaches.add(game.active[0].origin.toArray().join(','))
        tap('Mouse2', 'Mouse0')
      } else if (game.action === 'rise' && clock > 0.43) tap('KeyE')
      frame()
    }
    assert.equal(game.result, 'win')
    assert.equal(game.fled, 0)
  }
  assert.ok(approaches.size >= 5)
})

test('Four hits play distinct reactions. Hands and crouch precede acceleration. No second scoring during flight.', () => {
  const { game, frame, run, until, tap, cues } = fixture()
  const played = []
  for (let i = 0; i < 4; i++) {
    until(() => game.action === 'perch' && game.active.length > 0, 10)
    tap('Tab', 'KeyJ')
    frame()
    until(() => game.action === 'rise')
    const actor = game.reacting,
      start = actor.pos.clone()
    assert(actor && actor.fright > 0)
    played.push(actor.reaction)
    const action = reactions[actor.reaction]
    assert.equal(actor.targetable, false)
    run(action.wait - 0.04)
    assert(actor.pos.distanceTo(start) < 0.001)
    tap('KeyE')
    frame()
    assert(!game.reacting && game.action === 'home')
    run(0.63)
    assert(actor.speed > 3.2 && actor.pos.distanceTo(start) > 0.65)
    assert.equal(cues('slap').length, i + 1)
  }
  assert.deepEqual(played, [0, 1, 3, 2])
  game.reset()
  assert(!game.reacting)
})

test('The player can steer out of the reaction camera before the pedestrian finishes responding', () => {
  const { game, tap, keys, run, until, frame } = fixture()
  tap('KeyJ')
  until(() => game.taps === 1)
  const h = game.reacting
  run(0.155)
  keys.press('KeyW')
  frame()
  assert.equal(game.action, 'free')
  assert(!game.reacting)
  assert(h.fright > 0.75 && h.phase === 'flee')
})
