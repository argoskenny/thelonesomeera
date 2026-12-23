import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { Flock, species } from '../src/flock.ts'
import { floorAt, pond } from '../src/terrain.ts'

function park(obstacles = []) {
  const scene = new Scene()
  const flock = new Flock(scene, obstacles)
  const camera = new PerspectiveCamera(58, 16 / 9, 0.01, 250)
  camera.position.set(0, 3, 6)
  camera.lookAt(0, 0.25, 0)
  const player = new Vector3(0, 3, 4)
  const velocity = new Vector3()
  let time = 0
  function step(dt = 1 / 60, quiet = false) {
    time += dt
    flock.update(dt, time, player, velocity, camera, quiet)
  }
  return { flock, birds: flock.birds, step, player, velocity, scene }
}

const perches = Array.from({ length: 32 }, (_, i) => {
  const a = (2 * Math.PI * i) / 32
  const x = 43 * Math.cos(a),
    z = 43 * Math.sin(a)
  const top = floorAt(x, z) + (i % 2 === 0 ? 4.17 : 0.78)
  return { x, z, r: 0.23, top, bottom: -0.65, kind: 'prop', perch: new Vector3(x, top, z) }
})

test('Six species forage in scattered patches with independent poses and accurate perch heights', () => {
  const { flock, birds, step } = park(perches)
  assert.equal(birds.length, 158)
  assert.equal(new Set(birds.map((b) => b.species)).size, 6)
  assert.equal(new Set(species.map((s) => s.beat)).size, 6)
  assert.equal(new Set(birds.map((b) => b.phase)).size, birds.length)
  const seated = birds.filter((b) => b.perched)
  assert.equal(seated.length, 29)
  for (const b of seated) {
    const contact = b.pos.clone().add(new Vector3(0, -0.1 * b.size, 0))
    assert.ok(perches.some((o) => o.perch.distanceTo(contact) < 1e-6))
  }
  const ground = birds.filter((b) => !b.perched && !b.flying)
  assert.ok(ground.length > 100)
  assert.ok(ground.every((b) => pond(b.pos.x, b.pos.z) > 0 && Math.hypot(b.pos.x, b.pos.z - 4) >= 1.6))
  assert.ok(new Set(ground.map((b) => b.patch)).size === 20)
  const poses = birds.map((b) => b.pos.clone())
  for (let i = 0; i < 80; i++) step(1 / 60, true)
  assert.ok(flock.view.visible > 15 && flock.view.visible < 120)
  assert.ok(ground.filter((b) => b.mode === 'walk').length > 10)
  assert.ok(ground.some((b) => b.peck > 0.5))
  assert.ok(ground.some((b) => b.hop > 0.015))
  flock.reset()
  assert.ok(birds.every((b, i) => b.pos.equals(poses[i])))
})

test('A local disturbance spreads with a delay, then the feeding party settles', () => {
  const { flock, birds, step } = park()
  const first = birds[0],
    near = birds.filter((b) => b.patch === first.patch && !b.flying)
  const distant = birds.filter((b) => !b.flying && b.pos.distanceTo(first.pos) > 12)
  flock.scare(first.pos, 0.05)
  assert.equal(birds.filter((b) => b.pending >= 0).length, 1)
  assert.equal(first.flying, false)
  let launch = -1,
    spread = -1
  for (let i = 0; i < 90; i++) {
    step()
    if (launch < 0 && first.flying) launch = i
    if (spread < 0 && near.some((b) => b !== first && b.flying)) spread = i
  }
  assert.ok(launch > 0 && spread > launch)
  assert.ok(near.filter((b) => b.flying).length >= 3)
  assert.ok(distant.every((b) => b.mode !== 'flee'))
  let returned = false
  for (let i = 0; i < 60 * 17; i++) {
    step()
    if (!first.flying && first.pos.distanceTo(first.home) < 1) returned = true
  }
  assert.ok(returned)
})

test('A passing visitor disturbs birds at shoe and bench height while sparing higher perches', () => {
  const { flock, birds, step } = park(perches)
  const bench = birds.find((b) => b.perched && b.pos.y < 2)
  const lamp = birds.find((b) => b.perched && b.pos.y > 3)
  const byFoot = birds[3]
  const walkers = [bench, lamp, byFoot].map(
    ({ pos: p }) => new Vector3(p.x + 0.31, floorAt(p.x, p.z), p.z),
  )
  for (let i = 0; i < 20; i++) {
    flock.warnWalkers(walkers)
    step()
  }
  assert.equal(bench.mode, 'flee')
  assert.equal(byFoot.mode, 'flee')
  assert.equal(lamp.mode, 'perch')
  assert.ok(byFoot.vel.x < 0)
})

test('Fast flyby is sensed ahead of the magpie, a receding bird leaves the lawn undisturbed', () => {
  const { flock, birds, step, player, velocity } = park()
  const first = birds[0]
  player.copy(first.pos).add(new Vector3(-2.8, 0.86, 0))
  velocity.set(-14, 0, 0)
  step()
  assert.ok(first.pending < 0)
  velocity.x = 14
  step()
  assert.ok(first.pending >= 0)
  for (let i = 0; i < 7; i++) step()
  assert.equal(first.mode, 'flee')
  assert.ok(first.vel.x > 0 && first.vel.y > 0)
  player.set(0, 64, 0)
  velocity.setScalar(0)
  for (let i = 0; i < 1200; i++) step(1 / 30)
  assert.ok(flock.birds.every((b) => b.pos.y < 36))
})

test('Three minutes of moving visitors, group flyovers, returns and pond clearance', () => {
  const { flock, birds, step, player, velocity } = park(perches)
  const walker = new Vector3()
  let groups = 0,
    landings = 0,
    pondPasses = 0
  const routes = new Set()
  for (let i = 0; i < 180 * 30; i++) {
    const a = i / 210
    player.set(15 * Math.sin(a), 4 + 3.6 * Math.sin(5 * a), 15 * Math.cos(a))
    velocity.set((15 / 7) * Math.cos(a), (18 / 7) * Math.cos(5 * a), (-15 / 7) * Math.sin(a))
    walker.set(16.5 * Math.sin(a * 0.6), 0, 16.5 * Math.cos(a * 0.6))
    walker.y = floorAt(walker.x, walker.z)
    flock.warnWalkers([walker])
    step(1 / 30)
    if (i % 15 !== 0) continue
    const sizes = new Map()
    for (const b of birds) {
      assert.ok(b.active && Number.isFinite(b.pos.lengthSq() + b.vel.lengthSq() + b.bank + b.tilt))
      if (b.mode === 'land') landings++
      if (b.circuit && b.flying) sizes.set(b.circuit, (sizes.get(b.circuit) ?? 0) + 1)
      if (pond(b.pos.x, b.pos.z) < 0) {
        assert.ok(b.flying)
        assert.ok(b.pos.y > floorAt(b.pos.x, b.pos.z) + 0.24)
        pondPasses++
      }
    }
    for (const [route, size] of sizes) {
      if (size >= 3 && !routes.has(route)) {
        groups++
        routes.add(route)
      }
    }
  }
  assert.ok(groups >= 6)
  assert.ok(landings > 100)
  assert.ok(pondPasses > 10)
  assert.ok(birds.filter((b) => !b.flying).length > 90)
  assert.ok(birds.filter((b) => b.perched).length > 10)
})
