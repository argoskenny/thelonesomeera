import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { buildings } from '../src/debris.js'
import { sunlight, shadowReach } from '../src/light.js'
import { limits } from '../src/street-layout.js'

test('the sun covers the outer roads and rooftops at both shadow resolutions', () => {
  for (const compact of [false,true]) {
    const sun = sunlight({maxTextureSize:4096},compact)
    sun.updateMatrixWorld()
    sun.target.updateMatrixWorld()
    sun.shadow.updateMatrices(sun)
    for (const x of [-limits.x-12,limits.x+12]) {
      for (const z of [limits.north-12,limits.south+12]) {
        for (const y of [0,25]) {
          const uv = new T.Vector3(x,y,z).applyMatrix4(sun.shadow.matrix)
          assert.ok(uv.toArray().every(n => n>0 && n<1), `outside shadow at ${x},${y},${z}`)
        }
      }
    }
  }
})

function part(pos, size=1) {
  const mesh = new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
  mesh.scale.setScalar(size)
  return {pos, half:mesh.scale.clone().multiplyScalar(.5), quat:new T.Quaternion(), model:mesh}
}

test('a distant building outside the view stays active when its shadow falls on a visible road', () => {
  const camera = new T.PerspectiveCamera(65,1,.035,265)
  camera.position.y = 2
  const road = new T.Vector3(-29,0,-50)
  const caster = part(road.clone().addScaledVector(shadowReach,20/shadowReach.y))
  const other = part(new T.Vector3(70,2,-30))
  const draw = buildings(new T.Scene(),[caster,other],shadowReach)
  for (const yaw of [-.02,0,.02]) {
    camera.rotation.y = yaw
    draw(camera)
    assert.ok(Math.abs(road.clone().project(camera).x)<1)
    assert.ok(caster.pos.clone().project(camera).x < -1)
    assert.equal(caster.culled,false)
    assert.equal(other.culled,true)
  }
  caster.hidden = true
  draw(camera)
  assert.equal(caster.culled,true)
})

test('detail survives crossing 25 metres and does not flicker at the resolution boundary', () => {
  const camera = new T.PerspectiveCamera(65,1,.035,265)
  const scene = new T.Scene()
  const draw = buildings(scene,[part(new T.Vector3(0,0,-30),.28)],shadowReach)
  function count(z,height=900) {
    camera.position.z = z
    draw(camera,false,height)
    return scene.children[0].count
  }
  assert.equal(count(-6),1)
  assert.equal(count(0),1)
  assert.equal(count(100),1)
  assert.equal(count(130),0)
  assert.equal(count(100),0)
  assert.equal(count(100,980),0)
  assert.equal(count(0),1)
})

test('rubble fades independently of an intact instance and its attribute follows slot compaction', () => {
  const camera = new T.PerspectiveCamera(65,1,.035,265)
  const scene = new T.Scene()
  const a = part(new T.Vector3(0,0,-8))
  const b = part(new T.Vector3(0,0,-9))
  b.model.material = a.model.material
  b.model.geometry = a.model.geometry
  const draw = buildings(scene,[a,b],shadowReach)
  draw(camera)
  const mesh = scene.children[0]
  const fade = mesh.geometry.attributes.clearing
  assert.equal(mesh.count,2)
  Object.assign(a,{loose:true,hidden:true,fade:.5,body:null})
  draw(camera)
  assert.equal(fade.getX(0),.5)
  assert.equal(fade.getX(1),0)
  a.fade = 0
  draw(camera)
  assert.equal(mesh.count,1)
  assert.equal(fade.getX(0),0)
  assert.equal(b.graphics[0].slot,0)
})
