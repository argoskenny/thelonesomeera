import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Frustum, Group, Matrix4, MeshStandardMaterial, PerspectiveCamera, Vector3 } from 'three'
import { Nursery, ridgeLibrary, treeLibrary } from '../src/woodland.js'
import { groundLibrary, tropicalLibrary } from '../src/botany.js'
import { flexible, plantWeather } from '../src/plant-motion.js'
import { vegetation } from '../src/flora.js'
import { point, random } from '../src/route.js'
import { landscapeWindow } from '../src/environment.js'
import { slopeLibrary, surfaceSample } from '../src/slope.js'
import { terrainChunk } from '../src/terrain.js'

const trees=treeLibrary(), ridge=ridgeLibrary(), ground=groundLibrary(), palms=tropicalLibrary()
const materials={trees,ridge,ground,palms,shoots:{},stems:{},leaf:{},blade:{},shade:{transparent:true}}
const templates=[...trees,...ridge,...palms,ground].flatMap(x=>Object.values(x)).filter(Boolean)

function checkGeometry(g){
  const count=g.attributes.position.count
  assert.ok(count>0)
  for(const attr of Object.values(g.attributes)){
    assert.equal(attr.count,attr.isInstancedBufferAttribute?1:count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  assert.equal(g.index.count%3,0)
  assert.ok(g.index.array.every(i=>i<count))
}

test('trees, crops and small plants have valid geometry with locked roots and flexible tips',()=>{
  for(const g of templates){
    checkGeometry(g)
    const {bend}=g.attributes
    assert.equal(bend.itemSize,4)
    const coarse=g.userData.coarse
    if(coarse){
      checkGeometry(coarse)
      assert.ok(coarse.index.count<g.index.count)
      assert.equal(coarse.attributes.position,g.attributes.position)
      assert.equal(coarse.attributes.bend,bend)
    }
  }
  for(const g of [...Object.values(ground),...trees.map(t=>t.stems),...palms.map(t=>t.wood||t.leaf)]){
    const {bend}=g.attributes
    assert.equal(bend.getX(0)+bend.getY(0)+bend.getZ(0),0)
    assert.ok(bend.array.some((x,i)=>i%4!==3&&x>0))
  }
})

test('coastal, village and cliff sections instance the shared plants and cull them by distance',()=>{
  const shared=new Set(templates.flatMap(g=>[g,g.userData.coarse]))
  const seen=new Set()
  for(const s of [0,160,480,1600]){
    for(const near of [false,true]){
      const group=vegetation(s,s+160,materials,near)
      group.userData.select?.(point(s+80),2)
      for(const mesh of group.children){
        const g=mesh.geometry
        if(mesh.isInstancedMesh){
          assert.ok(shared.has(g))
          assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
          assert.ok(mesh.instanceColor.array.every(Number.isFinite))
          assert.equal(mesh.visible,mesh.count>0)
          seen.add(g)
        } else checkGeometry(g)
      }
      if(near){
        group.userData.select(point(s+1600),0)
        assert.ok(group.children.every(mesh=>!mesh.isInstancedMesh||!mesh.visible))
      }
    }
  }
  for(const g of templates)if(g!==ground.rice)assert.ok(seen.has(g))
})

test('crowns overlap throughout the transition with a common transform and no empty frame',()=>{
  const group=new Group()
  const nursery=new Nursery(materials,group)
  nursery.plant([0,0,0],7,random(512))
  nursery.finish()
  const rendered=mat=>group.children.filter(mesh=>mesh.visible&&mesh.material===mat)
  for(const quality of [0,2,1,2]){
    const factor=[.58,.81,1][quality]
    for(let d=0;d<.84*224*factor;d+=.47){
      group.userData.select(new Vector3(d,0,0),quality)
      const [stem]=rendered(materials.stems)
      const crowns=[...rendered(materials.leaf),...rendered(materials.shoots)]
      assert.ok(crowns.length===1||crowns.length===2)
      if(d/factor>22&&d/factor<39)assert.equal(crowns.length,2)
      for(const crown of crowns)assert.deepEqual(crown.instanceMatrix.array,stem.instanceMatrix.array)
    }
  }
})

test('a turn in place updates visible vegetation without waiting for the next distance cell',()=>{
  const group=new Group(), camera=new PerspectiveCamera(60,1,.075,500)
  const nursery=new Nursery(materials,group)
  for(const z of [-48,48]){
    nursery.place(ridge[0].crown,materials.shoots,[0,0,z],0,1,1,
      new Color(0xffffff),false,Infinity)
  }
  nursery.finish()
  const [mesh]=group.children
  const frustum=new Frustum(), projection=new Matrix4()
  for(const z of [-48,48,-48]){
    camera.lookAt(0,0,z)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    group.userData.select(camera.position,2,frustum,camera.quaternion,camera.fov)
    assert.equal(mesh.count,1)
    assert.equal(mesh.instanceMatrix.array[14],z)
  }
})

test('gust inertia is time-based and rain accumulates and drains gradually after a storm',()=>{
  function simulate(rate) {
    const wind=plantWeather()
    const c=wind.climate.value
    wind.update(0,0)
    const calm=c.clone()
    wind.update(0,2)
    assert.equal(c.x,calm.x)
    assert.equal(c.z,0)
    for(let i=1;i<=rate*5;i++){
      wind.update(i/rate,2)
      assert.ok(c.toArray().every(Number.isFinite))
      assert.ok(c.x>0&&c.x<2&&c.y>0&&c.y<2)
      assert.ok(Math.abs(Math.hypot(wind.flow.value.x,wind.flow.value.y)-1)<1e-7)
      if(i===rate)assert.ok(c.z>.68&&c.z<.88)
    }
    assert.ok(c.z>.99)
    const wet=c.clone()
    wind.update(5.1,0)
    assert.ok(c.z>.92&&c.z<1)
    assert.equal(c.w,0)
    for(let i=1;i<=16;i++)wind.update(5.1+i*.5,0)
    assert.ok(c.z<.04)
    wind.update(0,0)
    assert.deepEqual(c,calm)
    return wet
  }
  assert.ok(simulate(30).sub(simulate(120)).length()<.035)
})

test('the depth pass uses the same wind field and deformation as the colour pass',()=>{
  const wind=plantWeather()
  const m=flexible(new MeshStandardMaterial(),wind)
  const shaders=[m,m.windDepth].map(material=>{
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>'}
    material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.plantClimate,wind.climate)
    assert.equal(shader.uniforms.plantFlow,wind.flow)
    assert.equal(shader.uniforms.plantEye,wind.eye)
    assert.match(shader.vertexShader,/transformed\+=displacement/)
    assert.match(shader.vertexShader,/amount\*shapeDelta/)
    return shader
  })
  assert.equal(shaders[0].vertexShader,shaders[1].vertexShader)
})

test('fine leaf strips collapse to the surviving coarse vertices before switching the triangle list',()=>{
  for(const g of templates){
    const coarse=g.userData.coarse
    if(!coarse)continue
    const keep=new Set(coarse.index.array)
    const {shapeDelta,position}=g.attributes
    const q=new Vector3(), d=new Vector3(), p=new Vector3()
    for(let i=0;i<position.count;i++){
      q.fromBufferAttribute(position,i)
      d.fromBufferAttribute(shapeDelta,i)
      if(keep.has(i)){
        assert.equal(d.lengthSq(),0)
        continue
      }
      q.sub(d)
      let matched=false
      for(let j=Math.max(0,i-20);j<=Math.min(position.count-1,i+20);j++){
        if(keep.has(j)&&p.fromBufferAttribute(position,j).distanceToSquared(q)<1e-10){
          matched=true
          break
        }
      }
      assert.ok(matched)
    }
  }
})

test('slope samples follow both faces of the real terrain diagonal',()=>{
  const land={positions:[0,0,0, 6,3,0, 0,-4,-4, 6,22,-4],columns:[0,6],rows:[0,4]}
  const p=[0,0,0]
  assert.equal(surfaceSample(land,0,0,.75,.25,p),Math.hypot(.5,19/4))
  assert.deepEqual(p,[4.5,7,-1])
  surfaceSample(land,0,0,.25,.75,p)
  assert.deepEqual(p,[1.5,3.5,-3])
  surfaceSample(land,0,0,.5,.5,p)
  assert.deepEqual(p,[3,11,-2])
})

test('low and high quality use rooted instanced forest coverage over the same steep relief',()=>{
  const slope=slopeLibrary(),canopy={}
  slope.forEach(checkGeometry)
  const land=terrainChunk(1760,1920).userData.land
  const totals=[]
  for(const quality of [0,2]){
    const group=vegetation(1760,1920,{...materials,slope,canopy},false,land,quality)
    group.userData.select(point(1850),quality)
    const trees=group.children.filter(m=>m.material===canopy)
    assert.ok(trees.every(m=>m.isInstancedMesh&&m.instanceMatrix.array.every(Number.isFinite)))
    assert.ok(trees.reduce((n,m)=>n+m.count,0)>100)
    totals.push(trees.reduce((n,m)=>n+m.count*m.geometry.index.count,0))
  }
  assert.ok(totals[0]<totals[1]*.65)
})

test('streaming has headroom for camera travel and staggers loading in either direction',()=>{
  for(const quality of [0,1,2]){
    const factor=[.58,.81,1][quality]
    let old=landscapeWindow(-1,quality)
    for(let s=0;s<8400;s++){
      const now=landscapeWindow(s,quality)
      let loads=0,reverse=0
      for(const k of ['ridge','forest','bank']){
        if(old[k][1]!==now[k][1])loads++
        if(old[k][0]!==now[k][0])reverse++
      }
      assert.ok(loads<=1&&reverse<=1)
      for(const [key,d] of [['forest',596],['bank',224]]){
        assert.ok(now[key][0]*160<=s-d*factor-50)
        assert.ok((now[key][1]+1)*160>=s+d*factor+50)
      }
      old=now
    }
  }
})

test('mobile plants have compact leaves, continuous twig coverage and lighter palm fronds',()=>{
  const low={...materials,trees:treeLibrary(true),palms:tropicalLibrary(true),low:true}
  for(const [i,tree] of low.trees.entries()){
    for(const g of Object.values(tree))checkGeometry(g)
    assert.ok(tree.leaves.attributes.position.count<trees[i].leaves.attributes.position.count*.24)
    assert.equal(tree.leaves.userData.coarse,undefined)
    assert.ok(tree.leaves.attributes.shapeDelta.array.some(x=>x!==0))
  }
  for(const [i,palm] of low.palms.entries()){
    checkGeometry(palm.leaf)
    assert.ok(palm.leaf.index.count<palms[i].leaf.index.count*.46)
  }
  const group=new Group(), nursery=new Nursery(low,group)
  nursery.plant([0,0,0],7,random(177))
  nursery.finish()
  for(let x=39;x>=0;x-=.33){
    group.userData.select(new Vector3(x,2,0),0)
    const active=group.children.filter(m=>m.visible)
    const leaves=active.some(m=>m.material===low.leaf)
    const shoots=active.some(m=>m.material===low.shoots)
    assert.ok(leaves||shoots)
    if(x>22*.58&&x<39*.58)assert.ok(leaves&&shoots)
  }
})
