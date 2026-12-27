import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {loadRig} from './rig.js'
import {initial} from '../src/simulation.js'
import {createRiders} from '../src/traffic-riders.js'
import {createCommuterRig} from '../src/commuters.js'
import {handScale,wristOnCard} from '../src/fare-pose.js'
import {handGeometry} from '../src/fare-grip.js'
import {tailoredMesh} from '../src/tailoring.js'

const names=['female-02','male-01','senior-female-01','male-02','female-01','senior-male-01','male-03']
const vec=(...p)=>new T.Vector3(...p)
const degrees=x=>Math.round(T.MathUtils.radToDeg(x))
const frames=[]
const state=initial(),riders=createRiders()
const step=()=>{
  state.time+=1/60
  riders.draw(state,(_,x,y,z,yaw,pose)=>{
    if(pose.reader)frames.push({x,y,z,yaw,pose})
  })
}
Object.assign(state,{arrived:true,front:1})
for(let i=0;i<52;i++)step()
for(let i=1;i<=97;i++){state.boardProgress=i/97.2;step()}
Object.assign(state,{boarded:1,boardProgress:0,riders:1})
for(let i=0;i<60;i++)step()
Object.assign(state,{stop:1,z:-196.33,rear:1,alighting:1,front:0})
for(let i=0;i<=60;i++){state.exitProgress=i/77.4;step()}

test('all passenger rigs align the transit card at both NFC pads',async()=>{
  for(const [id,name] of names.entries()){
    const skin=await loadRig(name)
    skin.geometry=tailoredMesh(skin,id,false)
    skin.material=new T.MeshStandardMaterial({map:new T.Texture()})
    let root=skin
    while(root.parent)root=root.parent
    const rig=createCommuterRig(root,id),{skeleton}=rig.mesh
    const get=n=>skeleton.getBoneByName(n).getWorldPosition(vec())
    for(const rear of [false,true]){
      let error=0,angle=0,turn=0,dist=0,contact=0,prev,rot,index=0
      for(const {x,y,z,yaw,pose} of frames.filter(f=>f.pose.reader.rear===rear)){
        rig.root.position.set(x,y,z)
        rig.root.rotation.set(0,yaw+Math.PI,0)
        rig.pose(1+index/60,pose,x,y,z,yaw)
        rig.root.updateMatrixWorld(true)
        const q=rig.grip.getWorldQuaternion(new T.Quaternion())
        const p=rig.grip.getWorldPosition(vec())
        const wrist=get('RightHand'),forearm=get('RightForeArm').sub(wrist)
        const bend=degrees(forearm.angleTo(vec(1,0,0).applyQuaternion(q)))
        const speed=rot?degrees(rot.angleTo(q)):0
        if(pose.tap===1){
          contact++
          assert.ok(q.angleTo(pose.reader.rotation)<.00001, name+' card tilted during contact')
          error=Math.max(error,p.distanceTo(pose.reader.pad))
        }
        const drift=wrist.distanceTo(p.clone().addScaledVector(wristOnCard.clone().applyQuaternion(q),handScale(id)))
        assert.ok(drift<.00001,'hand detached by '+drift)
        angle=Math.max(angle,bend)
        turn=Math.max(turn,speed)
        dist=Math.max(dist,prev?p.distanceTo(prev):0)
        index++
        prev=p
        rot=q
      }
      const label=name+(rear?' rear':' front')
      assert.ok(contact>=5,label+' hold too short')
      assert.ok(error<.001,label+' missed pad by '+error+' m')
      assert.ok(angle<=48,label+' wrist bent '+angle+' degrees')
      assert.ok(turn<12,label+' rotated '+turn+' degrees in one frame')
      assert.ok(dist<.1,label+' moved '+dist+' m in one frame')
    }
  }
})

test('fingers stay on opposite faces of the fare card throughout the pinch',()=>{
  const g=handGeometry(),p=g.attributes.position,f=g.morphAttributes.position[0]
  // The card is a fixed 86 × 54 × 1 mm, so it occupies the most space
  // relative to the smallest hand. Check whole triangles at both morph limits.
  const scale=Math.min(...names.map((_,i)=>handScale(i)))
  const a=g.index.array
  for(const t of [0,1]){
    let above=0,below=0
    for(let i=0;i<a.length;i+=3){
      let minX=Infinity,minY=Infinity,maxY=-Infinity,low=Infinity,high=-Infinity
      for(let j=i;j<i+3;j++){
        const k=a[j],x=p.getX(k)+f.getX(k)*t,y=p.getY(k)+f.getY(k)*t,z=p.getZ(k)+f.getZ(k)*t
        minX=Math.min(minX,x)
        minY=Math.min(minY,y)
        maxY=Math.max(maxY,y)
        low=Math.min(low,z)
        high=Math.max(high,z)
      }
      if(minX*scale>.043||minY*scale>.027||maxY*scale<-.027)continue
      assert.ok(high<=0||low*scale>=.001,'finger intersects the card')
      if(low*scale>=.001 && low*scale<.0016)above++
      if(high<=0 && high>-.0006)below++
    }
    assert.ok(above>0 && below>0,'missing contact with one side of card')
  }
})

test('passengers keep independent motion history from queue to exit, even in identical outfits',()=>{
  const b=initial(),crowd=createRiders()
  function draw(){
    b.time+=1/60
    const all=[]
    crowd.draw(b,(variant,x,y,z,yaw,pose)=>{
      if(pose.fareCard)all.push({variant,...pose})
    })
    assert.ok(all.every(a=>a.ticket))
    assert.equal(new Set(all.map(a=>a.ticket)).size,all.length)
    return all
  }
  const line=draw()
  assert.equal(line.length,5)
  Object.assign(b,{arrived:true,front:1,boardProgress:.98})
  assert.equal(draw().find(a=>a.reader).ticket,line[0].ticket)
  Object.assign(b,{boarded:5,boardProgress:0,riders:5})
  assert.deepEqual(draw().map(a=>a.ticket),line.map(a=>a.ticket))
  Object.assign(b,{stop:1,z:-196.33,rear:1,boarded:0,alighting:1,exitProgress:.22})
  const both=draw()
  assert.equal(both.find(a=>a.reader?.rear).ticket,line[0].ticket)
  const entering=both.find(a=>!a.local && a.variant===line[3].variant)
  assert.ok(entering)
  assert.notEqual(entering.ticket,line[3].ticket)
  Object.assign(b,{exitProgress:0,exited:1,riders:4,boardProgress:.91})
  const exchanged=draw()
  assert.equal(exchanged.find(a=>a.reader && !a.reader.rear).ticket,entering.ticket)
  assert.ok(exchanged.some(a=>!a.local && a.ticket===line[0].ticket))
  Object.assign(b,{boarded:1,riders:5,boardProgress:0})
  assert.ok(draw().some(a=>a.local && a.ticket===entering.ticket))
})
