import { test } from 'node:test'
import assert from 'node:assert/strict'
import { obstacles, track, truckPose, pose, gateLift, overlaps, newGame, parkingAllowed, curbWidth, LANE, DOOR } from '../src/chase.js'

// Bounds include the worker, rear platform and mirrors. Local z increases towards
// the chase camera. Check four separating axes on curved roads as well.
function box(p,halfWidth,halfLength,z=0) {
  const right=[Math.cos(p.yaw),-Math.sin(p.yaw)]
  const back=[-right[1],right[0]]
  return {x:p.x+back[0]*z,z:p.z+back[1]*z,axes:[right,back],half:[halfWidth,halfLength]}
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
function radius(b,axis){
  return b.half[0]*Math.abs(dot(b.axes[0],axis))+b.half[1]*Math.abs(dot(b.axes[1],axis))
}
function intersects(a,b){
  const d=[a.x-b.x,a.z-b.z]
  return [...a.axes,...b.axes].every(v=>Math.abs(dot(d,v))<radius(a,v)+radius(b,v))
}
const size={
  crates:[.72,.39], works:[.76,.29], cycle:[.38,.73], cart:[.68,1.04,-.46], stall:[.67,.58],
  runner:[.47,.43], uncle:[.47,1], scooter:[.48,1], cat:[.16,.487,-.101],
  dog:[.24,.695,-.107], aunt:[.395,1.012,.157], door:[1.11,2.48], duck:[3.81,.1]
}
function volumes(o,s,truck){
  if(o.type==='duck' && gateLift(truck-o.s)>2.31)return []
  const p=pose(o,s,truck)
  const body=track(p.s,p.x)
  if(o.type==='door') {
    const car=track(p.s,o.lane*DOOR.parking)
    const hinge=track(s+p.pivot,p.hinge)
    hinge.yaw=car.yaw+p.turn-p.angle
    return [box(car,...size.door),box(hinge,.144,DOOR.width/2,-DOOR.width/2)]
  }
  body.yaw+=p.turn
  return [box(body,...size[o.type])]
}

test('truck clears stationary and moving hazards, including mirrored and extra rows',()=>{
  const failed=new Map()
  for(const night of [1,2,3,4]) {
    for(const o of obstacles(night)){
      for(let i=-180;i<=120;i++){
        const truck=o.s+i*.1
        const volume=box(truckPose(truck,night),1.43,3.56,-2.84)
        for(let gap=6;gap<=45;gap+=.5){
          const s=truck-gap
          if(volumes(o,s,truck).some(v=>intersects(volume,v))) {
            failed.set(night+' '+o.type+'@'+o.s, [truck.toFixed(1),gap])
          }
        }
      }
    }
  }
  assert.deepEqual([...failed],[])
})

test('a closed door or raised sign cannot cause an invisible hit',()=>{
  const state=newGame()
  for(const o of state.hazards.filter(o=>o.type==='door'||o.type==='duck')){
    state.s=o.s
    state.x=o.lane*1.82
    state.truck=o.s+.6
    assert.equal(overlaps(o,state),false)
    state.truck=o.s+12
    assert.equal(overlaps(o,state),true)
  }
})

test('crossing points stay clear and traffic straightens after merging',()=>{
  for(const night of [1,2,3,4]){
    for(const o of obstacles(night)){
      assert.equal(parkingAllowed(o.s),false)
      const arrival=pose(o,o.s,o.s+12)
      if(['cart','runner','uncle'].includes(o.type)){
        assert.ok(Math.abs(Math.sin(arrival.turn))<1e-6)
        assert.ok(Math.abs(arrival.x-o.lane*1.82)<1e-6)
      }
      if(['works','stall','crates'].includes(o.type)){
        assert.deepEqual(pose(o,o.s-19,o.s-3),pose(o,o.s-19,o.s+5))
      }
    }
  }
})

test('side-by-side hazards do not clip during the approach or merge',()=>{
  for(const night of [1,2,3,4]){
    const hazards=obstacles(night)
    for(let i=1;i<hazards.length;i++){
      const a=hazards[i-1],b=hazards[i]
      if(a.s!==b.s)continue
      for(let d=30;d>=-2;d-=.25)for(let gap=6;gap<=45;gap+=.5){
        const s=a.s-d
        const va=volumes(a,s,s+gap),vb=volumes(b,s,s+gap)
        assert.ok(!va.some(v=>vb.some(w=>intersects(v,w))),night+' '+a.s+' '+a.type+' '+b.type+' d='+d+' gap='+gap)
      }
    }
  }
})

test('bikes clear the kerb, the truck and nearby rows throughout each crossing',()=>{
  for(const night of [1,2,3,4]){
    const hazards=obstacles(night)
    assert.ok(!hazards.some(o=>o.type==='step'))
    const riders=hazards.filter(o=>o.type==='cycle')
    assert.equal(riders.length,night>=3?6:4)
    for(const bike of riders){
      const near=hazards.filter(o=>o!==bike&&Math.abs(o.s-bike.s)<18)
      for(const gap of [6,8,11.4,13,18,24,32,45]){
        let last=curbWidth(bike.s)
        for(let i=500;i>=-27;i--){
          const s=bike.s-i/10,truck=s+gap
          const p=pose(bike,s,truck)
          // Never reverse, enter the sidewalk or cut across two lanes at once.
          const x=p.x*bike.dir
          assert.ok(x<=last+1e-6&&Math.abs(x)+size.cycle[1]<curbWidth(bike.s))
          if(i!==500)assert.ok(last-x<.064)
          if(!i)assert.ok(Math.abs(p.x-LANE*bike.lane)<.001)
          last=x
          const [body]=volumes(bike,s,truck)
          const truckBody=box(truckPose(truck,night),1.43,3.56,-2.84)
          assert.ok(!intersects(body,truckBody))
          for(const other of near){
            const q=pose(other,s,truck)
            if(q.ahead< -2.7||q.ahead>50)continue
            assert.ok(!volumes(other,s,truck).some(v=>intersects(body,v)),
              'Night '+night+' bicycle at '+bike.s+' vs '+other.type+' at '+other.s)
          }
        }
      }
    }
  }
})
