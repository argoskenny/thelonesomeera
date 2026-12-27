import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { Footwork } from '../src/footwork.js'
import { Follow } from '../src/motion.js'

// Move the rig at the same speed as the visible character, including
// the critically damped travel limiter used for rapid direction changes.
function trace(size, side, fps, duration, motion) {
  const dt = 1 / fps
  const gait = new Footwork(size, side)
  const travel = new Follow()
  const root = new Vector3()
  const goal = new Vector3()
  const scale = new Vector3().setScalar(0.01 * size)
  const stats = { maxAir: 0, maxLift: 0, slides: 0, spread: 0, support: [0, 0], steps: 0, transfer: [0, 0], maxHip: 0 }
  const prior = [null, null]
  let flight = 0
  for (let n = 0; n <= fps * duration; n++) {
    const t = n * dt
    const [x, z, progress = 0, yaw = 0] = motion(t)
    goal.set(x, 0, z)
    travel.step(root, goal, dt, !n, 54, 4.9)
    const mat = new Matrix4().makeRotationY(yaw).scale(scale).setPosition(root)
    gait.update({
      matrixWorld: mat,
      inverse: mat.clone().invert(),
      dt,
      reset: !n,
      action: progress ? 'dodge' : 'walk',
      progress,
      evade: Math.sin(Math.PI * progress),
    })
    const feet = gait.feet
    flight = feet.every((f) => f.lift > 0.01) ? flight + dt : 0
    stats.maxAir = Math.max(stats.maxAir, flight)
    stats.maxHip = Math.max(stats.maxHip, Math.abs(gait.hipYaw))
    stats.spread = Math.max(stats.spread, scale.x * feet[0].position.distanceTo(feet[1].position))
    stats.transfer[0] = Math.min(stats.transfer[0], gait.sway)
    stats.transfer[1] = Math.max(stats.transfer[1], gait.sway)
    for (const [j, f] of feet.entries()) {
      const p = f.position.clone().applyMatrix4(mat)
      stats.maxLift = Math.max(stats.maxLift, p.y - 9 * scale.y)
      if (f.lift === 0) {
        if (prior[j] && p.distanceTo(prior[j]) > 0.001) stats.slides++
        stats.support[j] += dt
        prior[j] = p
      } else {
        if (prior[j]) stats.steps++
        prior[j] = null
      }
    }
  }
  stats.settled = gait.feet.every((f) => f.lift === 0 && f.print.distanceTo(f.home) < 0.05)
  return stats
}

for (const [name, size, side] of [
  ['uncle', 1, -1],
  ['aunt', 0.93, 1],
]) {
  test(name + ' walks with alternating support and runs with a brief flight phase', () => {
    for (const speed of [1.46, 2.83]) {
      const s = trace(size, side, 60, 3, (t) => [0, speed * t])
      assert.equal(s.slides, 0)
      assert.ok(s.support.every((t) => t > 0.78))
      assert.ok(s.steps >= 8 && s.steps <= 19)
      assert.ok(s.maxAir < 0.105)
      assert.ok(s.maxLift > 0.043 && s.maxLift < 0.13)
      assert.ok(s.transfer[0] < -1 && s.transfer[1] > 1)
      assert.ok(s.maxHip > 0.04 && s.maxHip < 0.12)
    }
  })
  test(name + ' recovers a planted stance after dodging, even at reduced display rates', () => {
    for (const fps of [30, 60, 120]) {
      for (const angle of [0, Math.PI / 2, -Math.PI / 2, Math.PI, 1.1, -2.1]) {
        const s = trace(size, side, fps, 1.6, (t) => {
          const phase = Math.min(0.48, t)
          const reach = (8.3 / 6) * (1 - Math.exp(-6 * phase))
          return [Math.sin(angle) * reach, Math.cos(angle) * reach, t < 0.48 ? t / 0.48 : 0]
        })
        assert.ok(s.maxAir <= 0.14, 'continuous hang time ' + s.maxAir)
        assert.ok(s.maxLift < 0.14)
        assert.ok(s.spread < 0.74, 'feet too far apart ' + s.spread)
        assert.equal(s.slides, 0)
        assert.ok(s.settled)
      }
    }
  })
  test(name + ' checks a lateral sprint and changes direction without dragging a sandal', () => {
    const s = trace(size, side, 60, 3, (t) => {
      const x = Math.min(t, 1.8)
      return [2.83 * (x < 0.9 ? x : 1.8 - x), 0]
    })
    assert.equal(s.slides, 0)
    assert.ok(s.spread < 0.69)
    assert.ok(s.maxAir <= 0.14)
    assert.ok(s.settled)
  })
}
