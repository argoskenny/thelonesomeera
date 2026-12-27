import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Scene,Texture,TextureLoader,Vector3} from 'three'
import {createStreetCamera} from '../src/perimeter.js'
import {perimeter,streets} from '../src/road-grid.js'
import {createCity} from '../src/city.js'

test('all twenty street ends and the high orbit horizon are backed by geometry', t=>{
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture())
  const scene=new Scene()
  const city=createCity(scene)
  scene.updateMatrixWorld()
  const ray=new Raycaster()
  assert.equal(perimeter.filter(end=>end.avenue).length,6)
  assert.equal(perimeter.filter(end=>!end.avenue).length,14)
  for(const [index,end] of perimeter.entries()) {
    const frontage=scene.children.filter(m=>m.name.startsWith('街廓 '))
    const p=end.at(end.avenue?-12:-100,4)
    city.update(new Vector3(p.x,2,p.z))
    const visible=frontage.filter(m=>m.visible)
    for(const h of [1.6,7.4])for(const offset of [-18,-8,-2,0,5,12,19]) {
      const q=end.at(end.across+3,offset)
      const direction=new Vector3(q.x-p.x,0,q.z-p.z)
      ray.far=direction.length()
      ray.set(new Vector3(p.x,h,p.z),direction.normalize())
      assert.ok(ray.intersectObjects(visible,false).length,'gap at end '+index+' at '+h+'m, offset '+offset)
    }
  }
  // The carriageway is continuous in the renderer as well as the physics.
  const walls=scene.children.filter(m=>m.isMesh && !m.isInstancedMesh)
  for(const track of streets){
    ray.far=track.length
    for(const offset of [-track.half+1,0,track.half-1])for(const y of [.85,2.92]) {
      const p=track.at(0,offset)
      ray.set(new Vector3(p.x,y,p.z),new Vector3(track.dx,0,track.dz))
      const hit=ray.intersectObjects(walls,false)[0]
      assert.ok(!hit,track.zh+' blocked by '+hit?.object.name+' at '+hit?.point.toArray())
    }
  }
  const belt=scene.getObjectByName('外圍街廓')
  assert.ok(belt.visible)
  ray.near=400
  ray.far=1000
  for(let degrees=0;degrees<360;degrees+=5) {
    const angle=degrees*Math.PI/180
    ray.set(new Vector3(300,32,-170),new Vector3(Math.sin(angle),0,Math.cos(angle)))
    assert.ok(ray.intersectObject(belt,false).length,'horizon gap at '+degrees+'°')
  }
})

test('orbit stays in front of the facade and smoothly returns to the selected distance', ()=>{
  const camera=createStreetCamera()
  camera.add({x:16.6,z:0,sn:-1,cs:0},32,15,12)
  const target=new Vector3(8.8,1.4,0)
  const eye=new Vector3(38,4,0)
  assert.ok(camera.retract(target,eye,1/60,true)>1)
  assert.ok(eye.x<16.6 && eye.x>15)
  const limited=eye.distanceTo(target)
  const back=new Vector3(8.8,3,26)
  camera.retract(target,eye.copy(back),1/60,false)
  assert.ok(eye.distanceTo(target)>limited && eye.distanceTo(target)<limited+4)
  for(let i=0;i<65;i++)camera.retract(target,eye.copy(back),1/60,false)
  assert.ok(eye.distanceTo(back)<.01)
})
