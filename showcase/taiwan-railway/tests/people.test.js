import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { promenade, step, skeletonPose, handleHeight } from '../src/gait.js'
import { tailoredMesh, grasp } from '../src/wardrobe.js'

test('a planted foot cancels forward translation, clearing the ground on the return',()=>{
  for(const stride of [.86,1.17,1.43]){
    for(const t of [.08,.27,.45,.56])
      assert.ok(Math.abs(step(t,stride).advance+t*stride-step(0,stride).advance)<1e-8)
    assert.equal(step(.34,stride).lift,0)
    assert.ok(step(.78,stride).lift>.06)
    for(const key of ['pitch','lift','advance'])
      assert.ok(Math.abs(step(1-1e-7,stride)[key]-step(0,stride)[key])<1e-6)
  }
})

test('a walker slows down, pivots while stopped and accelerates without reversing instantly',()=>{
  for(const speed of [.87,1.21,1.38]){
    const length=17.07, dt=1/120
    let prior=promenade(0,length,speed), turns=0
    for(let i=1;i<=7200;i++){
      const p=promenade(i*dt,length,speed)
      assert.ok(p.position>=-1e-6 && p.position<=length+1e-6)
      assert.ok(Math.abs(p.position-prior.position)<=speed*dt+1e-6)
      assert.ok(Math.abs(p.pace-prior.pace)<.016)
      assert.ok(Math.abs(p.facing-prior.facing)<.021)
      if(p.turning>.001){
        assert.equal(p.pace,0)
        assert.ok(p.position<1e-6 || Math.abs(p.position-length)<1e-6)
        if(prior.turning<=.001)turns++
      }
      prior=p
    }
    assert.ok(turns>=2)
  }
})

test('both wardrobes of every passenger remain bound through a complete stride',async()=>{
  // Load the real GLB skeleton and weights without a browser image decoder.
  const loader=new GLTFLoader().register(()=>({name:'Rig',loadMaterial:async()=>new T.MeshStandardMaterial()}))
  const files=['female-02','male-01','senior-female-01','male-02','female-01','senior-male-01','male-03']
  for(const [id,file] of files.entries()){
    const bytes=await readFile(new URL('../public/people/'+file+'.glb',import.meta.url))
    const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
    let skin
    scene.traverse(node=>{if(node.isSkinnedMesh)skin=node})
    for(const casual of [true,false]){
      const g=tailoredMesh(skin,id,casual)
      assert.ok(g.index.count>=4*skin.geometry.index.count)
      const {position,skinWeight,skinIndex,tailoring}=g.attributes
      assert.equal(tailoring.count,position.count)
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(skinIndex.array.every(n=>n<skin.skeleton.bones.length))
      for(let i=0;i<position.count;i++){
        const w=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
        assert.ok(Math.abs(w-1)<.002)
      }
    }
    const handle=handleHeight(skin)
    const bag=new T.Object3D()
    if([0,2,4,5,6].includes(id)){
      const closed=grasp(skin.geometry,skin)
      assert.ok(closed.attributes.position.array.some((v,i)=>Math.abs(v-skin.geometry.attributes.position.array[i])>.01),file)
    }
    const pose=skeletonPose(scene,skin,{age:id===2||id===5,seed:id+1,scale:1,prop:'case',handle})
    const foot=skin.skeleton.getBoneByName('LeftFoot')
    let last=null
    for(let frame=0;frame<=120;frame++){
      pose(frame/60,frame/60,1,0,bag)
      const wheel=bag.localToWorld(new T.Vector3(0,.034,.123))
      assert.ok(Math.abs(wheel.y-.034)<1e-7)
      const grip=bag.localToWorld(new T.Vector3(0,handle,-.035))
      const wrist=skin.skeleton.getBoneByName('RightHand').getWorldPosition(new T.Vector3())
      assert.ok(grip.distanceTo(wrist)<.11,file+' grip')
      scene.updateMatrixWorld(true)
      const here=foot.getWorldPosition(new T.Vector3())
      assert.ok(here.y>0 && here.y<.31,file+' '+here.y)
      if(last)assert.ok(here.distanceTo(last)<.068,file+' foot motion')
      last=here
    }
  }
})
