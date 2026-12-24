import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { dog, pawStep } from '../src/dog.js'

test('walk has four beats and trot has diagonal support, with stationary planted paws',()=>{
  for(const running of [false,true]){
    const stride=running?1.04:.656
    const contacts=new Set()
    for(let i=0;i<180;i++){
      const d=stride*i/180
      const support=[]
      for(const front of [false,true])for(const side of [-1,1]){
        const step=pawStep(d,front,side,running)
        const next=pawStep(d+.0001,front,side,running)
        if(step.y===0&&next.y===0){
          assert.ok(Math.abs(step.reach-next.reach-.0001)<1e-6)
          support.push((front?'F':'H')+side)
        }
      }
      contacts.add(support.join(','))
      assert.ok(running?support.length<=2:support.length>=2)
    }
    if(running)assert.ok(contacts.has('H1,F-1')&&contacts.has('H-1,F1')&&contacts.has(''))
    else assert.ok(contacts.size>=8)
  }
})

test('the skinned coat stays on the skeleton from toe-off through landing',t=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{delete globalThis.document})
  for(const leashed of [true,false]){
    const root=new Group()
    const pose=dog(root,leashed)
    const skin=root.children.find(o=>o.isSkinnedMesh)
    const p=skin.geometry.attributes.position
    const point=new Vector3()
    for(let i=0;i<40;i++){
      const clip=pose(i*.033,i/30)
      assert.ok(clip.y>.52&&clip.y<.71)
      root.updateMatrixWorld(true)
      for(let j=0;j<p.count;j+=29){
        skin.getVertexPosition(j,point)
        assert.ok(point.y>-.012&&point.y<.76&&Math.abs(point.x)<.19&&Math.abs(point.z)<.58)
      }
    }
  }
})
