import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { runnerHead } from '../src/head.js'

test('the runner has a sculpted profile and an ear on either side of the jaw',()=>{
  const neck=new Group()
  runnerHead(neck,null)
  const head=new Box3().setFromObject(neck)
  const size=head.getSize(new Vector3())
  assert.ok(size.x>.17 && size.x<.21)
  assert.ok(size.y>.23 && size.y<.29)
  assert.ok(size.z>.205 && size.z<.255)
  for(const side of [-1,1]){
    const ear=neck.children.find(part=>{
      const bounds=new Box3().setFromObject(part)
      const center=bounds.getCenter(new Vector3())
      return center.x*side>.07 && bounds.getSize(new Vector3()).y>.049
    })
    assert.ok(ear,'missing or collapsed ear')
  }
})

test('jaw and eyebrow expressions leave the crown still',()=>{
  const neck=new Group()
  const animate=runnerHead(neck,null)
  const face=neck.children.find(part=>part.morphTargetInfluences?.length)
  const p=new Vector3(), q=new Vector3()
  let lowered=0, lifted=0
  animate(1,1)
  for(let i=0;i<face.geometry.attributes.position.count;i++){
    p.fromBufferAttribute(face.geometry.attributes.position,i)
    face.getVertexPosition(i,q)
    if(p.y>.21)assert.ok(q.distanceTo(p)<.0001)
    lowered=Math.max(lowered,p.y-q.y)
    lifted=Math.max(lifted,q.y-p.y)
  }
  assert.ok(lowered>.005 && lowered<.01)
  assert.ok(lifted>.003 && lifted<.008)
})
