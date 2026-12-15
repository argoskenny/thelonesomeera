import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSpire} from '../src/spire.js'
import {createDome} from '../src/dome.js'
for(const make of [createSpire,createDome])test(make.name+' keeps the same rigid assemblies from building to combat',()=>{
 const r=make(),items=[],prev=new Map(),m=new T.Matrix4(),p=new T.Vector3()
 r.root.traverse(n=>{if(n.isMesh)items.push(n)})
 assert.ok(items.length>=30)
 for(let j=0;j<=420;j++){
  r.update({transform:j/420,action:'idle',phase:0,time:j/60,dt:1/60})
  r.root.updateMatrixWorld(true)
  for(const part of items){
   assert.ok(part.parent&&part.visible)
   for(let i=0;i<(part.count||1);i++){
    if(part.isInstancedMesh)part.getMatrixAt(i,m);else m.copy(part.matrixWorld)
    p.setFromMatrixPosition(m)
    const key=part.id+':'+i
    if(j)assert.ok(prev.get(key).distanceTo(p)<1,part.name+' discontinuity at '+j)
    prev.set(key,p.clone())
   }
  }
 }
 for(const k of ['idle','move','dodge','guard','light1','light2','light3','heavy','special1','special2','special3','ult','hit','down','rise','loss','win']){
  for(let j=0;j<=20;j++){
   r.update({action:k,time:j/20,dt:.05,transform:1,phase:j/20,speed:k==='move'?1:0,walk:j*.3,strafe:0,hp:.55,charge:1})
   // A sole marker is centred under the ankle. During a fall the heel or
   // back plates can contact the road instead. Measure actual vertices.
   r.root.updateMatrixWorld(true)
   let ground=Infinity
   for(const obj of items){
    for(let n=0;n<(obj.count||1);n++){
     if(obj.isInstancedMesh){obj.getMatrixAt(n,m);m.premultiply(obj.matrixWorld)}
     else m.copy(obj.matrixWorld)
     const e=m.elements,arr=obj.geometry.attributes.position.array
     for(let c=0;c<arr.length;c+=3)ground=Math.min(ground,e[1]*arr[c]+e[5]*arr[c+1]+e[9]*arr[c+2]+e[13])
    }
   }
   assert.ok(Math.abs(ground)<.082,k+' phase '+j/20+' contact height '+ground)
   assert.ok(r.head.getWorldPosition(p).y>0)
  }
 }
})
