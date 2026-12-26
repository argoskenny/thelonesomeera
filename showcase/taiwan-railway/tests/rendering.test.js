import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Vector3, Vector4, Quaternion } from 'three'
import { clipTransform, cameraCut, jitter } from '../src/motion.js'

function projection(s,yaw=0) {
  const camera=new PerspectiveCamera(62,16/9,.075,3900)
  camera.position.set(8,20,s)
  camera.rotation.y=yaw
  camera.updateMatrixWorld()
  return new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
}

test('reprojection follows a rotating carriage and a moving observer',()=>{
  const then=projection(-6802,.18), now=projection(-6802.34,.181)
  const car=new Matrix4().makeRotationY(.173).setPosition(5,17,-6813)
  const moved=new Matrix4().makeRotationY(.174).setPosition(5.02,17,-6812.55)
  const vertex=new Vector4(.75,1.43,4.2,1)
  const projected=vertex.clone().applyMatrix4(moved).applyMatrix4(now)
  const reprojected=projected.clone().divideScalar(projected.w).applyMatrix4(
    clipTransform(new Matrix4(),then,car,moved,now.clone().invert()))
  const expected=vertex.clone().applyMatrix4(car).applyMatrix4(then)
  const scale=expected.w/projected.w
  assert.ok(Math.abs(reprojected.w-scale)<1e-8)
  const a=reprojected.divideScalar(reprojected.w)
  const b=expected.divideScalar(expected.w)
  assert.ok(a.sub(b).length()<1e-8)
})

test('a camera and dashboard moving together have no translational smear',()=>{
  const then=projection(-3010),now=projection(-3010.45)
  const a=new Matrix4().makeTranslation(8,20,-3010)
  const b=new Matrix4().makeTranslation(8,20,-3010.45)
  const reprojection=clipTransform(new Matrix4(),then,a,b,now.invert())
  const identity=new Matrix4()
  assert.ok(reprojection.elements.every((x,i)=>Math.abs(x-identity.elements[i])<1e-8))
})

test('camera and lighting discontinuities reject stale samples',()=>{
  const frame={position:new Vector3(),rotation:new Quaternion(),time:32,mode:0,fov:62,weather:0,quality:2}
  assert.ok(cameraCut(null,frame))
  assert.equal(cameraCut(frame,{...frame,time:32.016,position:new Vector3(0,0,-.43)}),false)
  for(const jump of [{time:1},{time:36},{mode:1},{quality:0},{weather:2},{fov:90},
    {position:new Vector3(0,0,73)},{rotation:new Quaternion().setFromAxisAngle(new Vector3(0,1,0),1)}]) {
    assert.ok(cameraCut(frame,{...frame,...jump}))
  }
})

test('projection jitter stays inside a pixel and has zero mean on both axes',()=>{
  for(const axis of [0,1]){
    const samples=jitter.map(v=>v[axis])
    assert.ok(samples.every(x=>Math.abs(x)<.5))
    assert.ok(Math.abs(samples.reduce((a,b)=>a+b,0))<1e-10)
  }
})
