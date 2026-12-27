import assert from 'node:assert/strict'
import test from 'node:test'
import {strideSample,stairFoot} from '../src/gait.js'
import {movingActor} from '../src/traffic-actors.js'

test('periodic recorded strides and slow walks have continuous, opposing foot contacts',()=>{
  for(const slow of [0,.5,1]) {
    const out=new Float32Array(16)
    strideSample(out,0,slow)
    const first=out.slice()
    assert.ok(out[4]>.19 && out[10]<-.14)
    strideSample(out,.5,slow)
    assert.ok(out[4]<-.14 && out[10]>.19)
    strideSample(out,1,slow)
    assert.deepEqual(out,first)
    for(let i=1;i<=200;i++) {
      const prev=out.slice()
      strideSample(out,i/200,slow)
      assert.ok(out.every((n,j)=>Number.isFinite(n)&&Math.abs(prev[j]-n)<.092))
    }
  }
})

test('feet straddle the sill and plant on different elevations on ascent and descent',()=>{
  for(const up of [false,true]) {
    const left=stairFoot({},-.06,0,up),right=stairFoot({},-.06,1,up)
    assert.ok(left.forward>.29 && right.forward<-.2)
    assert.ok(Math.abs((left.height-right.height)*(up?1:-1)-.252)<.002)
    for(const index of [0,1]) {
      let prev
      for(let i=-96;i<=96;i++) {
        const f=stairFoot({},i/100,index,up)
        if(prev)assert.ok(Math.abs(f.height-prev.height)<.04 && Math.abs(f.forward-prev.forward)<.036)
        prev=f
      }
    }
  }
})

test('detached bicycle keeps its wheels and crank morphs without a baked rider',()=>{
  const {geometry}=movingActor('bike',0,false,'fallen')
  assert.ok(geometry.boundingBox.max.y<1.2)
  assert.equal(geometry.morphAttributes.position.length,4)
  assert.ok(geometry.morphAttributes.position[2].array.some(x=>Math.abs(x)>.14))
})
