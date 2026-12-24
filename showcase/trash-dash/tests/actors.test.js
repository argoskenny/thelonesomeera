import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Group, Vector3, Triangle } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pedestrian } from '../src/pedestrian.js'
import { obstacles, pose, curbWidth, LANE } from '../src/chase.js'
import { splitSedan } from '../src/sedan.js'
import { motorist } from '../src/scooter.js'
import { cyclist } from '../src/cyclist.js'

// Exercise the shipped geometry and bind poses in Node. Strip image references
// in memory, leaving the binary chunk and all its offsets intact.
async function model(name){
  const glb=readFileSync(new URL('../../suprise-demo/public/assets/'+name+'.glb',import.meta.url))
  const end=20+glb.readUInt32LE(12)
  const json=JSON.parse(glb.subarray(20,end))
  delete json.images
  delete json.materials
  delete json.textures
  for(const mesh of json.meshes)for(const part of mesh.primitives)delete part.material
  glb.fill(32,20,end)
  glb.write(JSON.stringify(json),20,end-20)
  return new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
}

test('walking feet stay planted during support on both imported skeletons',async()=>{
  for(const [name,mode,stride,height] of [
    ['riverside-walker','walk',1.16,.123],['evening-walker','walk',1.094,.093],
    ['evening-walker','dog',1.21,.093],['riverside-walker','cart',.91,.123]
  ]){
    const parent=new Group()
    const rig=pedestrian(parent,await model('moonbridge/life/'+name))
    for(const [i,side] of rig.sides.entries()){
      const foot=side.foot.bone
      let plant
      for(let frame=0;frame<=100;frame++){
        const phase=frame/100
        parent.position.z=(phase+i*.5)*stride
        rig.move(parent.position.z,phase,mode)
        const p=foot.getWorldPosition(new Vector3())
        assert.ok(p.y>=height-.004,name+' ankle below ground')
        if(frame>=12&&frame<=37){
          plant??=p
          assert.ok(p.distanceTo(plant)<.004,name+' foot sliding')
          assert.ok(Math.abs(p.y-height)<.004,name+' foot hovering')
        }
        if(frame===72)assert.ok(p.y>height+.06,name+' missing swing')
        if(mode==='cart'){
          const wrist=side.hand.getWorldPosition(new Vector3())
          const grip=new Vector3(side.sign*.281,1.011,parent.position.z+.297)
          assert.ok(wrist.distanceTo(grip)<.01,'wrist detached from cart')
        }
      }
    }
  }
})

test('both riders stay on the saddle, inside the gloves and on the footboard',async t=>{
  const rider=await model('moonbridge/life/commuter')
  const bike=await model('night-market/scooter/far')
  const bounds=new Box3().setFromObject(bike.scene)
  const center=bounds.getCenter(new Vector3())
  bike.scene.position.set(-center.x,-bounds.min.y,-center.z)
  // Stub only the two radial textures used by the headlight and ground shadow.
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{delete globalThis.document})
  for(const oncoming of [false,true]){
    const root=new Group()
    const move=motorist(root,{bike,rider},oncoming)
    const chassis=root.children[0]
    const point=name=>chassis.worldToLocal(root.getObjectByName(name).getWorldPosition(new Vector3()))
    for(let i=0;i<60;i++){
      move(i/20,3,{s:20,dir:1},18,{s:20-i/10,x:3-i/10,turn:.3})
      assert.ok(point('Hips').distanceTo(new Vector3(0,1.01,-.22))<.006)
      for(const [prefix,sign] of [['Left',1],['Right',-1]]){
        const ankle=new Vector3(sign*.158,.477,.046)
        const cuff=new Vector3(sign*.29,1.23,.3)
        assert.ok(point(prefix+'Foot').distanceTo(ankle)<.004)
        assert.ok(point(prefix+'Hand').distanceTo(cuff)<.036)
      }
    }
  }
})

test('the child pushes off, holds both grips and pedals with the wheels',async t=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{delete globalThis.document})
  const root=new Group()
  const move=cyclist(root,{man:await model('moonbridge/life/riverside-walker')})
  const bike=root.children[0]
  const child=obstacles(1).find(o=>o.type==='cycle')
  const part=name=>bike.getObjectByName(name)
  const point=name=>bike.worldToLocal(part(name).getWorldPosition(new Vector3()))
  for(let i=0;i<=90;i++){
    const d=15-i*.19,p=pose(child,child.s-d,child.s+14)
    const travel=curbWidth(child.s)-.81-child.dir*p.x
    move(i/30,d,child,14+d,p)
    root.updateMatrixWorld(true)
    const box=new Box3().setFromObject(bike,true)
    assert.ok(box.min.x>-.38&&box.max.x<.38&&box.min.z>-.73&&box.max.z<.73)
    assert.ok(Math.abs(box.min.y)<.004,'tyres or shoe off the road')
    if(!i){
      const rider=new Box3().setFromObject(part('riverside-walker'),true)
      assert.ok(Math.abs(rider.min.y)<.004,'push-off toe hovering')
    }
    for(const name of ['FrontWheel','RearWheel']){
      assert.ok(Math.abs(part(name).rotation.x*.252-travel)<1e-6)
    }
    for(const [prefix,sign] of [['Left',1],['Right',-1]]){
      const wrist=point(prefix+'Hand')
      assert.ok(wrist.distanceTo(new Vector3(sign*.19,.889,.154))<.01)
      if(sign<0&&travel<.5)continue
      const pedal=part(prefix+'Pedal')
      const ankle=pedal.worldToLocal(part(prefix+'Foot').getWorldPosition(new Vector3()))
      assert.ok(ankle.distanceTo(new Vector3(-sign*.012,.099,-.073))<.004,'shoe detached from pedal')
    }
  }
})

test('a dog walker leaves the curb without reversing or dashing between lanes',()=>{
  for(const night of [1,2,3,4]){
    for(const o of obstacles(night).filter(o=>o.type==='aunt')){
      for(const gap of [11.4,18,35]){
        let last
        for(let i=500;i>=0;i--){
          const distance=o.s-i/10
          const p=pose(o,distance,distance+gap)
          if(last!==undefined){
            const travel=(last-p.x)*o.dir
            assert.ok(travel>=-1e-8 && travel<=.02501)
          }
          last=p.x
        }
        assert.ok(Math.abs(last-o.lane*LANE)<.12)
      }
    }
  }
})

function area(geometry){
  const tri=new Triangle(),position=geometry.attributes.position
  const index=geometry.index
  let sum=0
  for(let i=0;i<(index?.count??position.count);i+=3){
    tri.setFromAttributeAndIndices(position,index?.getX(i)??i,index?.getX(i+1)??i+1,index?.getX(i+2)??i+2)
    sum+=tri.getArea()
  }
  return sum
}

test('the moving driver door and the remaining body partition the original painted shell',async()=>{
  const {scene}=await model('hanami/parked-cars')
  const skin=scene.getObjectByName('Sedan').children.find(o=>o.name.includes('Vehicle_Sedan'))
  const {body,door}=splitSedan(skin.geometry)
  assert.ok(area(door)>1)
  assert.ok(Math.abs(area(body)+area(door)-area(skin.geometry))<.00001)
  door.computeBoundingBox()
  assert.ok(door.boundingBox.min.x>.58)
  assert.ok(door.boundingBox.max.y>1.3)
  assert.ok(door.boundingBox.max.x>1)
})
