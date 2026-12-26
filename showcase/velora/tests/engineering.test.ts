import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
import { createBattery } from '../src/battery'
import { createDrive } from '../src/drive'
import { parts } from '../src/parts'
import { createReduction } from '../src/reduction'
import { cue, engineeringTime, filmTime, mechanisms, scrollFraction, systemAt } from '../src/sections'
import { createDamper } from '../src/suspension'
import { createLift } from '../src/wing'

test('chapter links and scroll holds land on the same camera stops', () => {
  assert.equal(engineeringTime('#engineering'), 2)
  assert.equal(engineeringTime('#unrelated'), null)
  for (let i = 0; i <= 5; i++) assert.ok(Math.abs(filmTime(scrollFraction(i)) - i) < 1e-10)
  for (const [i, name] of mechanisms.entries()) {
    assert.equal(engineeringTime('#engineering/' + name), cue(i))
    for (const delta of [-0.01, 0, 0.01]) {
      const p = filmTime(scrollFraction(cue(i)) + delta)
      assert.equal(p, cue(i))
      assert.equal(systemAt(p), i)
    }
  }
  for (let i = 1; i <= 1000; i++) assert.ok(filmTime(i / 1000) >= filmTime((i - 1) / 1000))
})

test('all six mechanisms have distinct bilingual part names and explanations', () => {
  for (const language of [0, 1]) {
    const entries = mechanisms.flatMap((key) => parts[key].parts)
    assert.equal(new Set(entries.map((item) => item.name[language])).size, 30)
    assert.equal(new Set(entries.map((item) => item.body[language])).size, 30)
    for (const key of mechanisms) {
      assert.equal(parts[key].parts.length, 5)
      assert.ok(parts[key].parts.every((item) => item.name[language] && item.body[language]))
    }
  }
})

for (const [name, build] of [
  ['suspension', createDamper],
  ['battery', createBattery],
  ['motor', createDrive],
  ['reduction', createReduction],
  ['wing', createLift],
] as const) {
  test(name + ' can be exploded and returned to the original positions', () => {
    const unit = build()
    assert.equal(parts[name].parts.length, unit.targets.length)
    function pose(amount: number) {
      unit.update(amount, 0)
      unit.root.updateMatrixWorld()
      const box = new Box3().setFromObject(unit.root)
      assert.ok(!box.isEmpty())
      return unit.targets.map((marker) => {
        marker.update()
        assert.ok(marker.position.toArray().every(Number.isFinite))
        return marker.position.clone()
      })
    }
    const initial = pose(0)
    pose(0.5)
    const exploded = pose(1)
    assert.ok(exploded.some((v, i) => v.distanceTo(initial[i]) > 0.1))
    assert.deepEqual(pose(0), initial)
  })
}

test('the 24-tooth sun drives the carrier through a fixed 60-tooth ring', () => {
  const unit = createReduction()
  const [ring, sun, planets, carrier, output] = unit.root.children
  for (const t of [0.5, 2, 5]) {
    unit.update(0, t)
    assert.equal(ring.rotation.x, 0)
    assert.ok(Math.abs(sun.rotation.x - 3.5 * carrier.rotation.x) < 1e-8)
    assert.equal(carrier.rotation.x, output.rotation.x)
    assert.equal(carrier.rotation.x, planets.rotation.x)
    assert.equal(planets.children.length, 3)
    for (const gear of planets.children) {
      const spin = gear.rotation.x - Math.PI / 18
      assert.ok(Math.abs(18 * spin + 24 * (sun.rotation.x - carrier.rotation.x)) < 1e-8)
    }
  }
})
