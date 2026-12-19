import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, levelConfig, LEVEL_COUNT, PITCH, displayKg } from '../src/game.js'

const dt = 1 / 60

function advance(game, seconds, mold) {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    if (mold) game.aim(mold.x, mold.z)
    game.step(dt)
  }
}

function fill(game, mold) {
  game.pour(true)
  for (let frame = 0; frame < 5 / dt && mold.status === 'open'; frame++) {
    game.aim(mold.x, mold.z)
    game.step(dt)
  }
  assert.equal(mold.status, 'full')
  assert.ok(mold.kg >= 4.5 && mold.kg <= 5.3)
}

test('five timed rounds shorten the interval between molds', () => {
  assert.equal(LEVEL_COUNT, 5)
  const stages = Array.from({ length: LEVEL_COUNT }, (_, i) => levelConfig(i + 1))
  assert.deepEqual(
    stages.map((s) => s.seconds),
    [30, 40, 50, 60, 70],
  )
  assert.deepEqual(
    stages.map((s) => s.interval),
    [6, 5.5, 5, 4.5, 4.3],
  )
  for (const s of stages) assert.ok(Math.abs(s.speed * s.interval - PITCH) < 1e-9)
})

test('molds travel right and pouring outside the inlet adds no mass', () => {
  const game = new Game()
  const center = game.target
  game.aim(0, 0.4)
  game.pour(true)
  advance(game, 2)
  assert.ok(center.x > 0)
  assert.equal(game.target, null)
  assert.ok(game.waste > 0)
  assert.ok(game.molds.every((m) => m.kg === 0))
  game.pour(false)
  assert.equal(game.score, 0)
})

test('release includes both limits and displayed weight never hides a penalty', () => {
  for (const [kg, expected, label] of [
    [4.499, -50, '4.49'],
    [4.5, 100, '4.50'],
    [4.6, 100, '4.60'],
    [4.8, 100, '4.80'],
    [4.9, 100, '4.90'],
    [5, 100, '5.00'],
    [5.1, 100, '5.10'],
    [5.3, 100, '5.30'],
    [5.301, -50, '5.31'],
  ]) {
    const game = new Game()
    game.pour(true)
    advance(game, 0.5, game.target)
    game.active.kg = kg
    game.pour(false)
    assert.equal(game.score, expected)
    assert.equal(game.completed, expected > 0 ? 1 : 0)
    assert.equal(displayKg(kg), label)
  }
})

test('sway and conveyor motion prevent a fixed pour from completing a mold', () => {
  const game = new Game()
  const center = game.target
  game.pour(true)
  advance(game, 0.5)
  assert.ok(Math.abs(game.x) + Math.abs(game.z) > 0)
  advance(game, 4)
  game.pour(false)
  assert.ok(center.kg > 0 && center.kg < 4.5)
  assert.equal(game.completed, 0)
  assert.equal(game.score, -50)
})

test('a short fill is penalized once and the next good mold earns points', () => {
  const game = new Game()
  const mold = game.target
  game.pour(true)
  advance(game, 1.5, mold)
  game.pour(false)
  advance(game, 0.5)
  assert.ok(mold.kg > 0 && mold.kg < 4.5)
  assert.equal(game.completed, 0)
  assert.equal(game.underweight, 1)
  assert.equal(game.score, -50)
  game.pour(true)
  advance(game, 1, mold)
  game.pour(false)
  assert.equal(game.score, -50)
  const next = game.molds.find((m) => m.id === 1)
  fill(game, next)
  game.pour(false)
  assert.equal(game.completed, 1)
  assert.equal(game.score, 50)
})

test('an in-range mold counts exactly once on release', () => {
  const game = new Game()
  const mold = game.target
  fill(game, mold)
  assert.equal(game.completed, 0)
  assert.equal(game.score, 0)
  game.pour(false)
  advance(game, 0.5, mold)
  assert.equal(mold.status, 'done')
  game.pour(true)
  advance(game, 1, mold)
  game.pour(false)
  assert.equal(game.completed, 1)
  assert.equal(game.score, 100)
})

test('moving off a full mold without releasing does not earn credit', () => {
  const game = new Game()
  fill(game, game.target)
  game.aim(0, 0.4)
  advance(game, 1)
  assert.equal(game.completed, 0)
})

test('continuing past full spoils the mold even after release', () => {
  const game = new Game()
  const mold = game.target
  fill(game, mold)
  advance(game, 1, mold)
  assert.equal(game.ready, true)
  assert.equal(game.score, 0)
  advance(game, 1.1, mold)
  assert.ok(mold.kg > 5.3)
  assert.equal(game.score, -50)
  game.pour(false)
  assert.equal(mold.status, 'spoiled')
  assert.equal(game.completed, 0)
  assert.equal(game.spoiled, 1)
  assert.equal(game.score, -50)
})

test('pause freezes the line and the timer, running out of time gives zeroes for an idle round', () => {
  const game = new Game()
  const mold = game.target
  const x = mold.x
  game.pause()
  advance(game, 10)
  assert.equal(game.state, 'paused')
  assert.equal(mold.x, x)
  assert.equal(game.remaining, 30)
  game.resume()
  advance(game, 29)
  assert.equal(game.state, 'playing')
  game.step(2)
  assert.equal(game.remaining, 0)
  assert.equal(game.state, 'finished')
  assert.deepEqual([game.completed, game.failed, game.score], [0, 0, 0])
})

test('timeout counts an active pour once regardless of weight', () => {
  for (const [seconds, expected] of [
    [1, [0, 1, -50]],
    [4, [1, 0, 100]],
    [6, [0, 1, -50]],
  ]) {
    const game = new Game()
    game.step(game.remaining - seconds)
    const m = game.molds.find((m) => Math.abs(m.x) < PITCH / 2)
    game.pour(true)
    advance(game, seconds, m)
    assert.equal(game.state, 'finished')
    game.pour(false)
    game.step(1)
    assert.deepEqual([game.completed, game.failed, game.score], expected)
  }
})

test('each round continues past the old quota and scores until zero', () => {
  for (let level = 1; level <= LEVEL_COUNT; level++) {
    const game = new Game(level)
    let attempts = 0
    while (game.remaining > 4) {
      const m = game.molds.find((m) => m.status === 'open' && m.x >= -0.42 && m.x <= 0.15)
      if (m) {
        fill(game, m)
        advance(game, 0.3, m)
        game.pour(false)
        attempts++
        assert.equal(game.state, 'playing')
        advance(game, 0.4)
      } else game.step(0.1)
    }
    game.step(5)
    assert.equal(game.state, 'finished')
    assert.ok(attempts > [3, 5, 7, 10, 12][level - 1])
    assert.deepEqual([game.completed, game.failed, game.score], [attempts, 0, attempts * 100])
  }
})
