import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Fight } from '../src/fight.js'
import { opponents } from '../src/roster.js'

test('a saved difficulty always resolves to a valid rival', () => {
  assert.equal(opponents.length, 4)
  for (const value of [null, -1, 4, NaN, 'ho', 0.5]) {
    const fight = new Fight(value)
    assert.equal(fight.level, 0)
    assert.equal(fight.opponent.role, 'lin')
  }
})

for (const [level, role, move, owner] of [
  [0, 'lin', 'kid', 1],
  [1, 'ho', 'shake', 1],
  [2, 'aunt', 'palm', 0],
  [3, 'matriarch', 'threat', 1],
]) {
  test('level ' + level + ' uses ' + role + ' and favors ' + move + ' within reach', () => {
    const f = new Fight(level, () => 0.05)
    assert.equal(f.opponent.role, role)
    f.owner = owner
    f.ai.next = 0
    f.p[0].x = -0.55
    f.p[1].x = 0.55
    f.step(1 / 120)
    assert.equal(f.p[1].action, move)
    assert.ok(f.p[1].cool > 6 && f.p[1].stamina < 100)
    assert.equal(f.owner, owner)
  })
}

test('a focused Great-Aunt backs away empty handed and uses a fast pass before time runs out', () => {
  const fight = new Fight(3, () => 0.26)
  fight.t = 59.32
  fight.p[0].x = -0.59
  fight.p[1].x = 0.59
  fight.ai.next = 0
  const rival = fight.p[1]
  rival.meter = 100
  fight.step(1 / 120)
  assert.ok(rival.vx > 0)
  assert.equal(rival.action, 'walk')
  fight.owner = 1
  fight.step(1 / 120)
  assert.equal(rival.action, 'attack')
  assert.equal(rival.meter, 100)
  assert.equal(fight.owner, 1)
  for (let n = 0; n < 32; n++) fight.step(1 / 120)
  assert.equal(fight.owner, 0)
})
