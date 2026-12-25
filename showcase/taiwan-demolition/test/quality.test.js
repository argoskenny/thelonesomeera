import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { initialQuality, pixelRatio } from '../src/quality.js'
import { buildings } from '../src/debris.js'
import { shadowReach } from '../src/light.js'

test('low graphics defaults to touch devices and respects either saved selection', () => {
  const stored = value => () => ({getItem: () => value})
  const denied = () => { throw new Error('storage disabled') }
  for (const mobile of [false,true]) {
    for (const storage of [stored(null),stored('invalid'),denied]) {
      assert.equal(initialQuality(mobile,storage),mobile)
    }
    assert.equal(initialQuality(mobile,stored('on')),true)
    assert.equal(initialQuality(mobile,stored('off')),false)
  }
})

test('rotating a phone preserves the reduced pixel budget and adaptive resolution', () => {
  for (const [w,h] of [[390,844],[844,390],[1180,820],[1920,1080]]) {
    const density = pixelRatio(w,h,3,1,true)
    assert.ok(w*h*density*density <= 430001)
    assert.equal(density,pixelRatio(h,w,3,1,true))
    assert.ok(density < pixelRatio(w,h,3,1,false))
    assert.equal(pixelRatio(w,h,3,.66,true),density*.66)
  }
})

test('distant railing detail returns on approach or quality switch without removing the structure', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(65,1,.035,265)
  const model = new T.Group()
  const shape = new T.BoxGeometry()
  const material = new T.MeshStandardMaterial()
  const trim = new T.Mesh(shape,material)
  trim.scale.set(.05,1,.05)
  model.add(trim,new T.Mesh(shape,material))
  const piece = { model, pos:new T.Vector3(0,0,-40), half:new T.Vector3(.5,.5,.5), quat:new T.Quaternion() }
  const draw = buildings(scene,[piece],shadowReach)
  for (const [low,z,count] of [[true,0,1],[false,0,2],[true,0,1],[true,-20,2]]) {
    camera.position.z = z
    draw(camera,false,480,low)
    assert.equal(scene.children[0].count,count)
  }
})
