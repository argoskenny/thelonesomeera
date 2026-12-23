import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Visitor, Guard, boundary } from '../src/guard.ts'
import { Flight, Controls } from '../src/flight.ts'
import { pond } from '../src/terrain.ts'
import { paths } from '../src/walkways.ts'

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)

test('Timed rounds stage the entire walk-in. Markers arrive independently of the actors.', () => {
  const bird = new Flight([]),
    events = []
  const game = new Guard(bird, new Controls(), (cue) => {
    if (cue === 'approach') events.push(game.time)
  })
  game.reset()
  const people = game.visitors.filter((v) => v.active)
  const second = people.find((v) => v.serial === 1)
  assert.equal(people.length, 24)
  assert.equal(second.type, 'walker')
  assert.ok(second.radius > boundary + 4)
  const begin = second.pos.clone()
  const prev = people.map((v) => v.pos.clone())
  const serial = people.map((v) => v.serial)
  for (let i = 0; i <= 90 * 60; i++) {
    game.update(1 / 60)
    if (i === 0) {
      assert.equal(game.active.length, 1)
      assert.equal(game.active[0].serial, 0)
      assert.equal(game.active[0].type, 'student')
    }
    if (i === 120) {
      assert.ok(distance(begin, second.pos) > 1.6)
      assert.ok(!second.marked && !second.targetable)
    }
    people.forEach((v, index) => {
      assert.equal(v.serial, serial[index])
      assert.ok(distance(prev[index], v.pos) < 0.102)
      if (v.targetable) assert.ok(v.radius <= boundary)
      prev[index].copy(v.pos)
    })
    for (const v of game.active) v.exit(true, v.serial % 4)
  }
  assert.equal(game.result, 'win')
  assert.equal(events.length, 24)
  assert.ok(events[1] > 4.55 && events[1] < 4.8)
  assert.equal(game.visitors.length, 24)
})

test('A chased visitor keeps walking past every exit. Only distant exits release their models.', () => {
  // Keep the bird on the playable side of the boundary, following each
  // visitor long enough to walk along the perimeter after the straight path.
  const bird = new Vector3(),
    previous = new Vector3()
  const obs = [
    { x: -3.44, z: -14.23, r: 0.18, bottom: -0.1, top: 1.95, kind: 'prop' },
    { x: -8.6, z: -10.6, r: 0.21, bottom: -0.2, top: 8, kind: 'tree' },
    { x: 6.53, z: 17.28, r: 0.13, bottom: -0.2, top: 4.4, kind: 'prop' },
    { x: 10.55, z: 9.78, r: 0.37, bottom: -0.2, top: 0.87, kind: 'prop' },
  ]
  for (let lane = 0; lane < paths.length; lane++)
    for (const hit of [true, false]) {
      const v = new Visitor(lane, ['walker', 'runner', 'student', 'umbrella'][lane % 4])
      v.spawn(lane, lane, 0.5)
      v.exit(hit, lane % 4)
      let edge
      for (let i = 0; i < 90 * 30; i++) {
        previous.copy(v.pos)
        bird.copy(previous).setY(0).clampLength(0, 55)
        v.step(1 / 30, obs, bird)
        assert.ok(v.active && !v.targetable)
        assert.ok(distance(previous, v.pos) < 0.2)
        assert.ok(pond(v.pos.x, v.pos.z) > 0.45)
        assert.ok(Math.max(Math.abs(v.pos.x), Math.abs(v.pos.z)) < 87)
        if (!edge && Math.hypot(v.pos.x, v.pos.z) > 81) edge = v.pos.clone()
      }
      assert.ok(edge && distance(edge, v.pos) > 30)
      // Fly away. The actor is now on the far side of the park.
      bird.negate()
      v.step(1 / 30, obs, bird)
      assert.ok(!v.active && distance(v.pos, bird) > 76)
    }
})

test('Practice creates and retires models outside 76 m, even while patrolling the edge', () => {
  const bird = new Flight([])
  let running = false,
    starts = 0,
    stops = 0,
    models = 0
  const make = () => {
    models++
    const last = new Vector3()
    let visible = false,
      first = false
    return {
      show(on) {
        if (!on && running && visible) {
          assert.ok(distance(last, bird.pos) > 76, 'model removed nearby')
          stops++
        }
        first = visible = on
      },
      move(pos, yaw, dt, speed, fright, shield, head) {
        assert.ok(visible)
        if (first && running) {
          assert.ok(distance(pos, bird.pos) > 76, 'new or recycled model appeared nearby')
          starts++
        }
        first = false
        head.copy(pos).y += 1.7
        last.copy(pos)
      },
    }
  }
  const game = new Guard(bird, new Controls(), () => {}, make)
  game.reset(true)
  running = true
  for (let i = 0; i < 600 * 20; i++) {
    const a = i * 0.0042
    bird.pos.set(Math.sin(a) * 55, 2, Math.cos(a) * 55)
    game.update(0.05)
    for (const h of game.active) if (h.serial % 2) h.exit(true, h.serial % 4)
  }
  assert.ok(starts > 90 && stops > 80)
  assert.ok(game.count > 90 && game.fled > 35)
  assert.ok(models <= 48 && game.visitors.length <= 48)
  assert.equal(game.saves, 3)
})
