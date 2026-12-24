import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { bound, cat } from '../src/cat.js'
import { obstacles, pose } from '../src/chase.js'

test('the gallop has four separate strikes, gathered and extended flight, and no sliding in stance',()=>{
  const strikes=[],flight=[]
  let airborne=false
  for(let i=0;i<782;i++){
    const d=i/1000
    let grounded=false
    for(const front of [false,true])for(const left of [false,true]){
      const p=bound(d,front,left)
      if(p.y>0)continue
      grounded=true
      const prev=bound(d-.001,front,left)
      if(prev.y>0)strikes.push([front,left])
      else assert.ok(Math.abs(p.reach-prev.reach+.001)<1e-6)
    }
    if(!grounded&&!airborne)flight.push(bound(d,true,false).reach-bound(d,false,false).reach)
    airborne=!grounded
  }
  assert.deepEqual(strikes,[[false,false],[false,true],[true,false],[true,true]])
  assert.equal(flight.length,2)
  assert.ok(flight[0]>.15&&flight[1]<-.15)
})

test('the tabby stays grounded and the long tail clears the asphalt through a stride',t=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{delete globalThis.document})
  const scene=new Group(),move=cat(scene)
  const skin=scene.children.find(o=>o.isSkinnedMesh)
  const point=new Vector3()
  for(let i=0;i<=40;i++){
    move(i*.782/40,i/40,i===0?0:1)
    scene.updateMatrixWorld(true)
    for(let j=0;j<skin.geometry.attributes.position.count;j+=23){
      skin.getVertexPosition(j,point)
      assert.ok(point.y>-.009&&point.y<.4&&Math.abs(point.x)<.11&&Math.abs(point.z)<.412)
    }
    const tail=skin.skeleton.bones[0].children[0]
    for(let j=0;j<tail.geometry.attributes.position.count;j+=15){
      tail.localToWorld(point.fromBufferAttribute(tail.geometry.attributes.position,j))
      assert.ok(point.y>.05)
    }
  }
})

test('cats ease off the curb and never change direction mid-crossing',()=>{
  for(const n of [1,2,3,4]){
    for(const o of obstacles(n).filter(o=>o.type==='cat')){
      for(const gap of [11.4,18,35]){
        let last=4.07
        for(let j=200;j>=-26;j--){
          const s=o.s-j*.1
          const x=pose(o,s,s+gap).x*o.dir
          assert.ok(x<=last+1e-6&&last-x<.047)
          last=x
        }
      }
    }
  }
})
