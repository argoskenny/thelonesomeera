import test from 'node:test'
import assert from 'node:assert/strict'
import { Clash, desk, limit, atReader, separatedByScreen } from '../src/game.js'
import { dist } from '../src/navigation.js'
import { statusOf } from '../src/roster.js'

const dt = 1 / 60
function round(seed = 31) {
  const events = []
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  const g = new Clash((type, data) => events.push([type, data]), random)
  const step = (n = 1, input = {}) => {
    for (let i = 0; i < n; i++) g.update(dt, input)
  }
  return { g, p: g.p, events, step }
}
function isolate(n = 0) {
  const r = round()
  r.g.agents = r.g.agents.slice(0, n)
  r.g.cast = [r.p, ...r.g.agents]
  r.g.agents.forEach((a) => (a.delay = 40))
  return r
}
test('six distinct starting spots, movement and reader access through the center aisle', () => {
  const { g, p, step } = round()
  assert.equal(g.cast.length, 6)
  assert.equal(new Set(g.cast.map((a) => a.x + ',' + a.z)).size, 6)
  step(18, { x: 1 })
  assert.ok(p.x > 0.8)
  step(20, { x: -1 })
  assert.ok(p.x < 0.2)
  step(13, { z: -1 })
  assert.ok(p.z < -0.6)
  assert.equal(p.pay, 0)
})
test('the crown follows progress and resolves ties with the same rule as the final bill', () => {
  const { g, p } = round()
  const uncle = g.agents[0]
  const order = g.cast.slice()
  p.pay = 0.7
  uncle.pay = 0.5
  Object.assign(uncle, desk)
  g.settle(dt, {})
  assert.equal(g.leader, p)
  assert.equal(statusOf(uncle, g.payer), 'paying')
  assert.equal(statusOf(p, g.payer), 'ready')
  uncle.pay = p.pay
  assert.equal(g.leader, uncle)
  g.time = limit
  g.settle(dt, {})
  assert.equal(g.winner, uncle.id)
  assert.deepEqual(g.cast, order)
})
test('the aisle stays open between the two planters when running straight back', () => {
  const { p, step } = isolate()
  step(50, { z: 1 })
  assert.equal(p.x, 0)
  assert.equal(p.z, 2.55)
})
test('a running dash cannot tunnel through a screen and cannot hit across it', () => {
  const { g, p, step } = isolate(1)
  const o = g.agents[0]
  Object.assign(p, { x: 3.2, z: -2.81 })
  Object.assign(o, { x: 3.2, z: -3.88 })
  assert.ok(separatedByScreen(p, o))
  step(1, { dash: true, z: -1 })
  step(18, { z: -1 })
  assert.ok(p.z >= -2.981)
  step(1, { spin: true })
  step(31)
  assert.equal(g.stats.hits + g.stats.bumps, 0)
  assert.equal(o.stun, 0)
})
test('body pressure transfers movement between two people even without an attack', () => {
  const { g, p, step } = isolate(1)
  const o = g.agents[0]
  Object.assign(o, { x: 0, z: -1 })
  step(30, { z: -1 })
  assert.ok(o.z < -1.3)
  assert.ok(dist(p, o) > 0.65)
  assert.equal(g.stats.hits, 0)
  assert.equal(g.stats.bumps, 0)
})
test('one swipe only strikes once, and only on contact', () => {
  const { g, p, step } = isolate(2)
  const [near, far] = g.agents
  Object.assign(near, { x: 0, z: -1.21 })
  Object.assign(far, { x: 0, z: -2.73 })
  step(1, { attack: true })
  assert.ok(p.swing > 0)
  assert.equal(near.stun, 0)
  step(14)
  assert.ok(near.stun > 0)
  assert.equal(far.stun, 0)
  assert.equal(g.stats.hits, 1)
  assert.equal(p.pay, 0)
})
test('charging an occupant knocks them sideways and interrupts payment without wiping progress', () => {
  const { g, p, step } = isolate(1)
  const o = g.agents[0]
  Object.assign(o, desk)
  Object.assign(p, { x: 0, z: -6.25 })
  step(33)
  const paid = o.pay
  assert.ok(paid > 0)
  step(1, { dash: true, z: -1 })
  step(19, { dash: true, z: -1 })
  assert.equal(g.stats.dashes, 1)
  assert.equal(g.stats.bumps, 1)
  assert.equal(g.stats.displaced, 1)
  assert.ok(Math.abs(o.x) > 0.9)
  assert.ok(o.pay >= paid && o.pay < paid + 0.06)
  assert.ok(!atReader(o))
  assert.ok(atReader(p))
})
test('a dash against the register clears either flank and the held card resumes paying', () => {
  for (const side of [-1, 1]) {
    const { g, p, step } = isolate(1)
    const rival = g.agents[0]
    Object.assign(p, desk)
    Object.assign(rival, { ...desk, x: side * 0.85 })
    const forward = { attack: true, z: -1 }
    step(20, forward)
    const progress = p.pay
    assert.ok(progress > 0)
    step(1, { ...forward, dash: true })
    step(64, forward)
    assert.equal(g.stats.bumps, 1)
    assert.ok(rival.x * side > 2)
    assert.equal(g.payer, p)
    assert.ok(p.pay > progress)
  }
})
test('a spin hits in every direction once and respects the cooldown', () => {
  const { g, p, step } = isolate(3)
  const [left, right, back] = g.agents
  Object.assign(left, { x: -1, z: 0 })
  Object.assign(right, { x: 1, z: 0 })
  Object.assign(back, { x: 0, z: 1 })
  step(58, { spin: true })
  assert.equal(g.stats.hits, 3)
  assert.equal(g.stats.spins, 1)
  assert.equal(g.stats.best, 3)
  assert.ok(p.spinCD > 0)
  assert.ok(left.x < -2 && right.x > 2 && back.z > 1.5)
  step(300)
  step(1, { spin: true })
  assert.equal(g.stats.spins, 2)
})
test('only a held card near the terminal pays and there can only be one winner', () => {
  const { g, p, step, events } = isolate()
  step(70, { attack: true })
  assert.equal(p.pay, 0)
  step(54)
  Object.assign(p, desk)
  step(45)
  assert.equal(p.pay, 0)
  step(35, { attack: true })
  const amount = p.pay
  assert.ok(amount > 0)
  step(35, { z: 1, attack: true })
  assert.ok(!atReader(p))
  const away = p.pay
  step(40, { attack: true })
  assert.equal(p.pay, away)
  step(390, { z: -1, attack: true })
  assert.equal(g.winner, 'player')
  g.finish({ id: 'dad' })
  assert.equal(g.winner, 'player')
  assert.equal(events.filter(([k]) => k === 'end').length, 1)
})
test('rivals score and displace each other autonomously while the player watches', () => {
  const { g, step } = round()
  step(61 * limit)
  assert.ok(g.winner && g.winner !== 'player')
  assert.equal(g.stats.meters, 0)
  assert.ok(g.agents.filter((a) => a.pay > 0).length > 1)
})
test('multi-round pressure, impacts and diagonal slides preserve arena bounds', () => {
  for (let seed = 1; seed <= 7; seed++) {
    const { g, p, events } = round(seed * 355)
    for (let k = 0; k < 1850 && !g.ended; k++) {
      g.update(dt, {
        x: k < 400 ? Math.sin(k / 70) : Math.max(-1, Math.min(1, -p.x * 4)),
        z: -1,
        attack: true,
        dash: k % 130 === 0,
        spin: k % 333 === 0,
      })
      for (const a of g.cast) {
        assert.ok(Number.isFinite(a.yaw) && Math.abs(a.x) <= 4.67 && a.z >= desk.z && a.z <= 2.551)
        assert.ok(Math.abs(a.x) <= 2.071 || Math.abs(a.z + 3.4) >= 0.419)
        assert.ok(a.pay <= 1)
      }
    }
    assert.ok(g.winner)
    assert.equal(events.filter(([type]) => type === 'end').length, 1)
    assert.ok(g.stats.hits > 0)
  }
})

test('a shoulder check launches the whole body, lands once, then restores control', () => {
  const { g, p, events, step } = isolate(1)
  const target = g.agents[0]
  Object.assign(target, { x: 0, z: p.z - 0.94, cd: 0 })
  step(1, { dash: true, z: -1 })
  assert.equal(target.flight?.kind, 'dash')
  assert.equal(statusOf(p, g.payer), 'dash')
  assert.equal(statusOf(target, g.payer), 'flying')
  const start = target.z
  step(17)
  assert.ok(target.flight.height > 0.92)
  assert.ok(target.z < start - 2)
  assert.ok(!g.payer)
  step(20)
  assert.equal(target.flight.height, 0)
  assert.ok(target.flight.landed)
  assert.equal(statusOf(target, g.payer), 'down')
  step(27)
  assert.equal(target.flight, null)
  assert.equal(target.stun, 0)
  assert.ok(target.z < start - 3.5)
  assert.equal(events.filter(([type]) => type === 'land').length, 1)
  assert.equal(events.filter(([type]) => type === 'crash').length, 0)
  g.swat(target, p)
  assert.ok(target.swing > 0)
  assert.equal(statusOf(target, g.payer), 'swipe')
})

test('one opening spin launches two relatives, flips only the two struck tables and earns one quip', () => {
  const { g, events, step } = round()
  step(1, { spin: true })
  step(18)
  assert.equal(g.stats.hits, 2)
  assert.equal(g.stats.tables, 2)
  assert.deepEqual(
    g.tables.map((t) => t.down),
    [false, false, true, true],
  )
  assert.ok(g.agents.slice(0, 2).every((a) => a.flight?.height > 1))
  step(100)
  assert.equal(events.filter(([type]) => type === 'crash').length, 2)
  assert.equal(events.filter(([type, data]) => type === 'say' && data.id === 'cashier').length, 1)
  assert.ok(new Clash().tables.every((t) => !t.down))
})

test('walking stops at the chairs but dashing clears them once and opens the lane', () => {
  const { g, p, events, step } = isolate()
  p.z = -6.04
  step(60, { x: 1 })
  assert.ok(p.x > 2.3 && p.x < 2.4)
  assert.equal(g.stats.tables, 0)
  step(1, { x: 1, dash: true })
  assert.equal(g.stats.tables, 1)
  step(120, { x: 1, dash: true })
  assert.ok(p.x > 4.5)
  assert.equal(events.filter(([type]) => type === 'crash').length, 1)
})
