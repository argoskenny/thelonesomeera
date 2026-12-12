import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { colliders, measure } from '../scripts/area.mjs'
import { sectors, squads, reinforcements } from '../src/mission.js'
import { navigation } from '../src/navigation.js'

// Original town sampled on the same 5 cm grid with the same 36.5 cm player.
const originalArea = 1274.6575
const start = { x:0, z:24 }
const exit = { x:1, z:-34.65 }
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
let map, nav

before(async () => {
  const solids = await colliders()
  map = measure(solids,.05)
  nav = navigation(solids)
})

test('the enclosed playable area connected to spawn is five times the original', t => {
  const ratio = map.area/originalArea
  t.diagnostic(map.area.toFixed(4)+' m² reachable, '+ratio.toFixed(4)+'× original')
  assert.ok(ratio>=5 && ratio<=5.03, 'unexpected area ratio '+ratio)
})

test('all patrols are reachable and can walk their complete beat in both directions', () => {
  for (const {x,z,group,patrol} of squads) {
    const post = {x,z}
    const label = sectors[group].name+' ('+x+', '+z+')'
    for (const [from,to] of [[post,patrol],[patrol,post]]) {
      assert.ok(map.reachable(from.x,from.z), label+' outside playable area')
      assert.deepEqual(nav.guide(from,to,.36),to,label+' requires a detour')
      const walked = nav.move({...from},to.x-from.x,to.z-from.z,.36)
      assert.ok(distance(walked,to)<1e-5,label+' blocked on patrol')
    }
  }
})

test('objective directions can be followed through every sector to extraction', () => {
  const p = {...start}
  for (const goal of [...squads,exit]) {
    for (let turn=0; turn<40 && distance(p,goal)>.001; turn++) {
      const next = nav.guide(p,goal)
      assert.ok(next,'unreachable objective at '+goal.x+', '+goal.z)
      nav.move(p,next.x-p.x,next.z-p.z,.365)
      assert.ok(distance(p,next)<1e-5,'route marker hidden behind a solid')
    }
    assert.ok(distance(p,goal)<.001,'stuck en route to '+goal.x+', '+goal.z)
  }
})

test('each reinforcement has clear ground and can reach the extraction point', () => {
  for (const {x,z} of reinforcements) {
    const p = {x,z}
    assert.ok(map.reachable(x,z))
    assert.deepEqual(nav.move(p,0,0,.36),{x,z})
    for (let step=0; step<1000 && distance(p,exit)>.15; step++) {
      const d = nav.chase(p,exit)
      nav.move(p,d.x*.15,d.z*.15)
    }
    assert.ok(distance(p,exit)<.15,'stuck from '+x+', '+z)
  }
})
