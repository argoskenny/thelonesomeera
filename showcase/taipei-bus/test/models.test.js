import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadRig} from './rig.js'
import {movingAuto} from '../src/traffic-cars.js'
import {movingActor} from '../src/traffic-actors.js'
import {VEHICLES,fleetStyles} from '../src/traffic-fleet.js'
import {tailoredMesh} from '../src/tailoring.js'
import {handScale} from '../src/fare-pose.js'
import {concealed,cuff} from '../src/fare-grip.js'

function validate(g) {
  const n=g.attributes.position.count
  for(const attr of Object.values(g.attributes)) {
    assert.equal(attr.count,n)
    assert.ok(attr.array.every(Number.isFinite))
  }
  assert.equal(g.index.count%3,0)
  assert.ok(g.index.array.every(i=>i<n))
}

test('detailed cars keep the collision envelope and both animated axles',()=>{
  for(const type of ['taxi','car','hatch','suv','van']) {
    for(const v of fleetStyles(type).keys()) {
      const {geometry:g}=movingAuto(type,v,false,true)
      const lod=movingAuto(type,v,false).geometry
      assert.notEqual(g,lod)
      assert.equal(g.userData.optics,true)
      assert.ok(g.userData.driver?.every(Number.isFinite))
      validate(g)
      const {min,max}=g.boundingBox
      assert.ok(Math.abs(max.x-min.x-VEHICLES[type].w)<1e-5)
      assert.ok(Math.abs(max.z-min.z-VEHICLES[type].l)<1e-5)
      const {pivot}=g.attributes
      const axles=new Set()
      for(let i=0;i<pivot.count;i++) if(pivot.getX(i)>0) axles.add(pivot.getY(i))
      assert.equal(axles.size,2)
    }
  }
})

test('separate rider LOD keeps rotating wheels and does not affect fallback scooters',()=>{
  for(const type of ['scooter','retro','electric','delivery','moto']) {
    for(const i of fleetStyles(type).keys()) {
      const {geometry:g}=movingActor(type,i,false,true)
      const simple=movingActor(type,i,false,false).geometry
      validate(g)
      assert.notEqual(g,simple)
      assert.ok(g.boundingBox.max.y<simple.boundingBox.max.y)
      assert.equal(g.userData.radius,simple.userData.radius)
      assert.equal(g.morphAttributes.position.length,2)
      for(const attr of g.morphAttributes.position) {
        assert.ok(attr.array.some(v=>v!==0))
        assert.ok(attr.array.every(Number.isFinite))
      }
    }
  }
})

test('close-up scans retain normalized four-joint weights, UVs and shared masked buffers',async()=>{
  for(const [id,name] of ['female-02','male-01','senior-female-01','male-02','female-01','senior-male-01','male-03'].entries()) {
    const skin=await loadRig(name)
    for(const riding of [1,3,6].includes(id)?[false,true]:[false]) {
      const g=tailoredMesh(skin,id,riding)
      validate(g)
      const {skinWeight:w,skinIndex:b}=g.attributes
      assert.ok(g.index.count>skin.geometry.index.count*3)
      assert.ok(b.array.every(v=>v<skin.skeleton.bones.length))
      for(let j=0;j<w.count;j++) assert.ok(Math.abs(w.getX(j)+w.getY(j)+w.getZ(j)+w.getW(j)-1)<.0001)
      if(riding) continue
      for(const cut of [concealed(g),concealed(g,cuff(skin.skeleton,handScale(id)))]) {
        assert.equal(cut.attributes.uv,g.attributes.uv)
        validate(cut)
        assert.ok(cut.index.count<g.index.count)
      }
    }
  }
})
