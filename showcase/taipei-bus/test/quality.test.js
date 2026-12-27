import test from 'node:test'
import assert from 'node:assert/strict'
import {LOW,initialQuality,pixelRatio,presets} from '../src/quality.js'
import {loadRig} from './rig.js'
import {compactRider,tailoredMesh} from '../src/tailoring.js'
import {movingActor} from '../src/traffic-actors.js'

test('touch starts on Low, retains deliberate choices and migrates the old default',()=>{
  assert.equal(initialQuality(true,{}),LOW)
  assert.equal(initialQuality(false,{}),1)
  assert.equal(initialQuality(true,{muted:true,quality:0}),LOW)
  assert.equal(initialQuality(true,{quality:2}),2)
  assert.equal(initialQuality(false,{quality:0}),0)
  assert.equal(initialQuality(false,{quality:99}),1)
  for(const {id} of presets)assert.equal(initialQuality(true,{quality:id,graphicsChosen:true}),id)
})

test('Low caps the internal pixel budget on both orientations and tablets',()=>{
  for(const [w,h] of [[844,390],[390,844],[320,568],[1024,768],[1920,1080]]) {
    const r=pixelRatio(LOW,w,h,3)
    assert.ok(r<=1.05 && Math.floor(w*r)*Math.floor(h*r)<=360000)
    assert.ok(r<pixelRatio(0,w,h,3))
  }
})

test('light riders keep helmet skinning and independent animated wheels',async()=>{
  const skin=await loadRig('male-01')
  const helmet=compactRider(skin,1)
  assert.ok(helmet.index.count>skin.geometry.index.count)
  assert.ok(helmet.index.count<tailoredMesh(skin,1,true).index.count/2)
  assert.equal(helmet.attributes.skinWeight.count,helmet.attributes.position.count)
  for(const type of ['scooter','delivery','bike','moto','electric','retro']){
    const full=movingActor(type,0,false,true).geometry
    const g=movingActor(type,0,false,'compact').geometry
    assert.ok(g.index.count<=full.index.count)
    assert.equal(g.userData.radius,full.userData.radius)
    assert.equal(g.morphAttributes.position.length,full.morphAttributes.position.length)
    assert.ok(g.boundingBox.max.y<1.5)
  }
})
