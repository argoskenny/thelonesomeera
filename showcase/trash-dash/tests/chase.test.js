import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newGame, tick, act, overlaps, pose, track, TURNS, obstacles, approach, LANE, LIMIT, LAST_NIGHT, tolerance } from '../src/chase.js'

const dt=1/120
function advance(g,seconds,sprint=false) {
  for(let frame=0;frame<Math.round(seconds/dt);frame++)tick(g,sprint,dt)
}
function play(night,{sprint=false,skipFirst=false}={}){
  const g=newGame(night)
  for (let f=0;f<150/dt && g.mode==='run';f++) {
    const next=g.hazards.find(o=>o.s>g.s+1.15)
    if(next&&next.s-g.s<10) {
      const row=g.hazards.filter(o=>o.s===next.s)
      const blocked=row.filter(o=>o.type!=='duck'&&!o.low).map(o=>o.lane)
      if(blocked.includes(g.lane)) {
        const safe=[0,1,-1].find(lane=>!blocked.includes(lane))
        act(g,safe>g.lane?'right':'left')
      }
      if(next.s-g.s<g.speed*.35) {
        if(row.some(o=>o.low&&o.lane===g.lane)&&!g.height)act(g,'jump')
        if(next.type==='duck'&&!g.slide)act(g,'slide')
      }
    }
    if(g.aiming&&Math.abs(g.aim)<.19&&(!skipFirst||g.stop)) act(g,'throw')
    tick(g,typeof sprint==='function'?sprint(g):sprint,dt)
  }
  return g
}

test('scenery, lane positions and collisions use the same continuous turns',()=>{
  for(const [start,len] of TURNS) {
    for(let s=start-1;s<=start+len+1;s+=.1){
      const p=track(s),q=track(s+.01),r=track(s,LANE)
      assert.ok(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-.01)<.00001)
      assert.ok(Math.abs(Math.hypot(p.x-r.x,p.z-r.z)-LANE)<.00001)
    }
  }
})
test('jogging falls behind even with clean dodges, and one short sprint is insufficient',()=>{
  for(const sprint of [false,g=>g.s>78&&g.s<92]){
    const g=play(1,{sprint})
    assert.equal(g.hits,0)
    assert.equal(g.mode,'lost')
    assert.ok(g.truck-g.s>LIMIT)
  }
})
test('timed bursts catch the truck on both legs within 90–120 seconds',()=>{
  let active=false
  const g=play(1,{sprint:state=>{
    const gap=state.truck-state.s
    active=gap>30||(active&&gap>22)
    return active
  }})
  assert.equal(g.mode,'won')
  assert.equal(g.bags,0)
  assert.equal(g.hits,0)
  assert.ok(g.finishTime>=90&&g.finishTime<=120)
})
test('a collision costs ground, and releasing an exhausted sprint recovers sooner',()=>{
  const clean=newGame(),hit=newGame()
  clean.hazards=[]
  advance(clean,6.3)
  advance(hit,6.3)
  assert.equal(hit.hits,1)
  assert.ok((hit.truck-hit.s)-(clean.truck-clean.s)>5)
  const held=newGame(),released=newGame()
  for(const state of [held,released]){
    state.hazards=[]
    advance(state,4.5,true)
    assert.ok(state.tired)
  }
  advance(held,2.2,true)
  advance(released,2.2)
  assert.ok(held.tired&&!released.tired)
})
test('three nights use the original 1, 5 and 7 presets, including the capped last level',()=>{
  assert.equal(LAST_NIGHT,3)
  for(const [night,route,level] of [[1,1,0],[2,5,4],[3,7,5]]){
    const g=newGame(night)
    assert.equal(g.night,night)
    assert.equal(g.route,route)
    assert.equal(g.level,level)
    assert.deepEqual(g.hazards,obstacles(route))
  }
  assert.throws(()=>newGame(4),RangeError)
})

test('a missed appointment is recoverable and successive nights are playable',()=>{
  assert.equal(play(1,{skipFirst:true,sprint:true}).mode,'won')
  for(const night of [2,3]) {
    const g=play(night,{sprint:true})
    assert.equal(g.mode,'won')
    assert.equal(g.hits,0)
    assert.ok(tolerance(g)<tolerance(newGame()))
  }
})
test('edge of shoulder, overhead clearance and moving scooters',()=>{
  const hazards=obstacles(1)
  for(const o of hazards) {
    const g=newGame()
    g.s=o.s
    g.truck=g.s+11.4
    g.x=o.lane*LANE
    assert.ok(overlaps(o,g),o.type)
    if(o.low) {g.height=.81;assert.ok(!overlaps(o,g))}
    else if(o.type==='duck'){g.slide=1;assert.ok(!overlaps(o,g))}
    else {g.x=g.x===0?LANE:0;assert.ok(!overlaps(o,g))}
    if(o.type==='scooter'||o.type==='cycle')assert.notEqual(pose(o,o.s-6).x,pose(o,o.s).x)
  }
})
test('one obstacle cannot drain multiple hits. A dirty run loses the truck',()=>{
  const g=newGame()
  advance(g,5.5)
  assert.equal(g.hits,1)
  advance(g,120)
  assert.equal(g.mode,'lost')
  assert.ok(g.truck-g.s>LIMIT)
  assert.ok(g.events.includes('split'))
})

test('cyclists require the same lane change as crossing scooters',()=>{
  for(const night of [1,2,3]){
    const g=newGame(night)
    for(const o of g.hazards.filter(o=>o.type==='cycle')){
      g.lane=o.lane
      g.s=o.s-5
      g.truck=g.s+15
      const cue=approach(g)
      assert.equal(cue.obstacle,o)
      assert.match(cue.icon,/^[←→↔]$/)
      g.s=o.s
      for(const lane of [-1,0,1]){
        g.x=lane*LANE
        for(const [height,slide] of [[0,0],[1,0],[0,1]]){
          Object.assign(g,{height,slide})
          assert.equal(overlaps(o,g),lane===o.lane)
        }
      }
    }
  }
})
test('bad aim costs time, not a bag, and a fresh attempt clears the state',()=>{
  const g=newGame()
  g.truck=354
  g.s=348
  g.hold=1
  advance(g,.04)
  act(g,'throw')
  advance(g,.76)
  assert.equal(g.misses,1)
  assert.equal(g.bags,2)
  assert.equal(g.aiming,true)
  assert.deepEqual(newGame().events,[])
})
test('sprint needs recovery and lane changes stay bounded',()=>{
  const g=newGame()
  g.hazards=[]
  act(g,'left');act(g,'left')
  advance(g,4.5,true)
  assert.equal(g.lane,-1)
  assert.equal(g.tired,true)
  assert.ok(g.stamina<4)
  advance(g,2.5)
  assert.ok(g.stamina>17)
  assert.equal(g.tired,false)
})

test('dense routes have a free lane, correct action cues and space for recovery',()=>{
  for(const night of [1,2,3]){
    const g=newGame(night)
    const rows=[...new Set(g.hazards.map(o=>o.s))]
    assert.ok(rows.filter(s=>s<746).length>=47)
    let last=0
    for(const s of rows){
      assert.ok(s-last>=8)
      last=s
      const row=g.hazards.filter(o=>o.s===s)
      assert.ok(new Set(row.map(o=>o.lane)).size===row.length&&row.length<3)
      g.s=s-4
      for(const o of row){
        g.lane=o.lane
        const cue=approach(g)
        assert.equal(cue.obstacle,o)
        if(o.low)assert.equal(cue.icon,'↑')
        else if(o.type==='duck')assert.equal(cue.icon,'↓')
        else if(row.length===2){
          const free=[-1,0,1].find(lane=>!row.some(o=>o.lane===lane))
          const offset={'←':-1,'⇇':-2,'→':1,'⇉':2}[cue.icon]
          assert.equal(o.lane+offset,free)
        }
      }
    }
  }
})
