import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {loadRig} from './rig.js'
import {stops,roads,point} from '../src/route.js'
import {initial} from '../src/simulation.js'
import {queues} from '../src/passengers.js'
import {createRiders} from '../src/traffic-riders.js'
import {hailPose} from '../src/hail.js'
import {createCommuterRig} from '../src/commuters.js'
import {tailoredMesh} from '../src/tailoring.js'

const names=['female-02','male-01','senior-female-01','male-02','female-01','senior-male-01','male-03']
const vec=(...a)=>new T.Vector3(...a)

test('one distinct likeness per boarding passenger across the five queues',()=>{
  assert.deepEqual(queues.map(q=>q.length),stops.map(stop=>stop.board))
  const all=queues.flat()
  assert.equal(new Set(all.map(p=>p.face)).size,18)
  assert.equal(new Set(all.map(p=>p.model)).size,names.length)
})

test('only the first person signals an approaching bus and releases on door opening',()=>{
  const signals=[]
  for(const [index,stop] of stops.entries()) {
    if(!stop.board)continue
    const crowd=createRiders(),b=initial()
    const line=(time,distance,opening)=>{
      Object.assign(b,point(stop.road,stop.s-distance,8.94),{stop:index,time,road:stop.road,
        yaw:roads[stop.road].yaw,arrived:opening>0,front:opening})
      const visible=[]
      crowd.draw(b,(variant,x,y,z,yaw,pose)=>{if(pose.fareCard)visible.push({...pose,yaw})})
      return visible
    }
    assert.equal(line(0,80,0).some(p=>p.wave),false)
    const start=line(2,51,0)
    assert.equal(start[0].wave,0)
    const raised=line(3.42,36,0)
    assert.equal(raised.filter(p=>p.wave).length,1)
    assert.equal(raised[0].wave,1)
    assert.ok(Math.cos(raised[0].yaw-roads[stop.road].yaw)<-.75)
    signals.push(raised[0].hail.bend)
    assert.equal(line(4,4.67,1).some(p=>p.wave),false)
    b.boardProgress=.88
    const entering=line(5.45,4.67,1)
    assert.equal(entering[0].ticket,start[0].ticket)
    assert.equal(entering[0].ticket.profile,queues[index][0])
    assert.ok(entering[0].reader&&!entering[0].hail)
    b.boardProgress=0
    b.boarded=b.riders=1
    const aboard=line(5.71,4.67,1)
    assert.equal(aboard.at(-1).ticket,start[0].ticket)
    assert.equal(aboard.some(p=>p.hail),false)
  }
  assert.equal(new Set(signals).size,5)
})

test('every rig lifts the palm clear of the face without a wrist flip or a mesh swap',async()=>{
  for(const [id,name] of names.entries()) {
    const skin=await loadRig(name)
    skin.geometry=tailoredMesh(skin,id,false)
    skin.material=new T.MeshStandardMaterial({map:new T.Texture()})
    let root=skin
    while(root.parent)root=root.parent
    const profile=queues.flat().find(p=>p.model===id)
    const rig=createCommuterRig(root,id,false,profile)
    const bone=k=>rig.mesh.skeleton.getBoneByName(k)
    const at=k=>bone(k).getWorldPosition(vec())
    let maxMove=0,maxTurn=0,maxTwist=0,minSide=1,maxError=0
    let hand,body
    for(const style of [0,2,3]) {
      let prev,rotation,sleeve
      for(let frame=0;frame<258;frame++) {
        const t=frame/60
        const opening=style===3?Math.max(0,t-1.59)*1.15:0
        const hail=hailPose(t,opening,style)
        rig.pose(t,{fareCard:true,hail,wave:hail?.lift||0,glance:.32},0,0,0,0)
        rig.root.updateMatrixWorld(true)
        const {palm}=rig
        hand??=palm
        body??=rig.mesh.geometry
        assert.equal(palm,hand)
        assert.equal(rig.mesh.geometry,body)
        assert.ok(palm.visible&&rig.grip.visible)
        const elbow=at('LeftForeArm'),shoulder=at('LeftArm')
        const twist=bone('LeftForeArm').getWorldQuaternion(new T.Quaternion())
        maxError=Math.max(maxError,palm.position.distanceTo(at('LeftHand')))
        const tip=vec(0,.166,.007).applyQuaternion(palm.quaternion).add(palm.position)
        if(prev){
          maxMove=Math.max(maxMove,prev.distanceTo(tip))
          maxTurn=Math.max(maxTurn,rotation.angleTo(palm.quaternion))
          maxTwist=Math.max(maxTwist,sleeve.angleTo(twist))
        }
        if(hail?.lift===1){
          assert.ok(elbow.y<shoulder.y,name+' raised the elbow above the shoulder')
          assert.ok(vec(0,0,1).applyQuaternion(palm.quaternion).z>.92,name+' palm faces away')
          minSide=Math.min(minSide,tip.x-at('Head').x)
        }
        prev=tip
        rotation=palm.quaternion.clone()
        sleeve=twist
      }
    }
    const label=name+' '+JSON.stringify({maxMove,maxTurn,maxTwist,minSide,maxError})
    assert.ok(maxError<.001,label)
    assert.ok(minSide>.128,label)
    assert.ok(maxMove<.069&&maxTurn<.22&&maxTwist<.21,label)
  }
})
