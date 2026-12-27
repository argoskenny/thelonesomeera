import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createMotion} from '../src/motion.js'

test('history follows actors across changing instance order and LOD batches',()=>{
  const motion=createMotion(new T.Group())
  const a={x:2,z:-10,yaw:0},b={x:0,z:-16,yaw:1.2}
  const geometry=new T.BoxGeometry()
  const delta=new T.InstancedBufferAttribute(new Float32Array(8),4)
  geometry.setAttribute('lastPose',delta)
  const batch=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),2)
  batch.userData.actors=[a,b]
  motion.stage(batch)
  assert.deepEqual([...delta.array],[0,0,1,0,0,0,1,0])
  motion.end({children:[batch]})
  const other=new T.InstancedMesh(geometry,batch.material,2)
  a.x+=.125
  b.z-=.25
  b.yaw+=.23
  other.userData.actors=[b,a]
  motion.stage(other)
  assert.deepEqual([...delta.array].slice(4),[-.125,0,1,0])
  assert.equal(delta.getY(0),.25)
  assert.ok(Math.abs(delta.getW(0)-Math.sin(-.23))<1e-6)
  a.x+=100
  motion.stage(other)
  assert.deepEqual([...delta.array].slice(4),[0,0,1,0])
})

test('a fixed dashboard stays steady as the camera translates and turns with the bus',()=>{
  const camera=new T.PerspectiveCamera(70,16/9,.035,1100)
  const bus=new T.Group(), gauge=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
  bus.add(camera,gauge)
  const motion=createMotion(bus)
  const shader={uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'}
  motion.register(gauge,gauge.material)(shader)
  const history=shader.uniforms.toHistory.value
  const p=new T.Vector4(.3,-.2,.66,1)
  bus.updateMatrixWorld(true)
  motion.begin(camera,1920,1080,true)
  motion.end({children:[]})
  bus.position.set(8.94,.03,-193)
  bus.rotation.y=-.65
  bus.updateMatrixWorld(true)
  motion.begin(camera,1920,1080,false)
  assert.ok(p.clone().applyMatrix4(history).sub(p).length()<1e-9)
  camera.rotation.y=.17
  bus.updateMatrixWorld(true)
  motion.begin(camera,1920,1080,false)
  assert.ok(p.clone().applyMatrix4(history).sub(p).length()>.01)
  motion.begin(camera,1920,1080,true)
  assert.ok(p.clone().applyMatrix4(history).sub(p).length()<1e-9)
})

test('a reassigned skeleton discards its previous passenger’s movement',()=>{
  const motion=createMotion(new T.Group())
  const body=new T.SkinnedMesh(new T.BufferGeometry(),new T.MeshStandardMaterial())
  const joint=new T.Bone()
  body.add(joint)
  body.bind(new T.Skeleton([joint]))
  motion.stage(body)
  const shader={uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'}
  motion.register(body,body.material)(shader)
  const {validPose,oldBones}=shader.uniforms
  assert.equal(validPose.value,false)
  joint.position.x=2
  body.updateMatrixWorld(true)
  body.skeleton.update()
  motion.end({children:[]})
  motion.stage(body)
  assert.equal(validPose.value,true)
  assert.equal(oldBones.value.image.data[12],2)
  motion.end({children:[]})
  body.userData.newPose=true
  motion.stage(body)
  assert.equal(validPose.value,false)
  assert.equal(body.userData.newPose,false)
})
