import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { point, yaw, stations, benchOffsets } from './route.js'
import { skeletonPose, promenade, handleHeight } from './gait.js'
import { tailoredMesh, grasp } from './wardrobe.js'
import { apparel, carryOn, contactShadow } from './travel-kit.js'

const files=['female-02','male-01','senior-female-01','male-02','female-01','senior-male-01','male-03']
// s is relative to the stop marker. Keep the walking lane between
// catenary masts, the tactile tiles and the bases of the canopy pillars.
const walk=(id,s,end,speed,dye,prop,scale=1)=>({id,s,end,speed,dye,prop,scale,x:3.64})
const wait=(id,s,x,heading,dye,prop,scale=1)=>({id,s,x,heading,dye,prop,scale})
const seat=(id,bench,place,dye,prop)=>({
  ...wait(id,-benchOffsets[bench]-1.47+.587*place,4.77,-1.57,dye,prop),seated:true
})
const profiles=[
  walk(0,5.97,-11.1,1.21,0x70b5b4,'case'),
  wait(4,3.39,5.01,-1.46,0xf2c1a4,'phone'),
  wait(6,1.78,5.39,-1.11,0xc8d9ed),
  wait(2,-1.27,4.85,-1.72,0xf7cdc4,'case',.98),
  wait(3,-6.38,4.85,-1.25,0xaacbe2,'phone'),
  walk(1,-33,-12.7,1.32,0xc8c8b3),
  seat(5,0,1,0x91b7bd),
  seat(4,0,4,0x8cbabb,'phone'),
  wait(0,-24.3,5.71,-2.05,0xe8b3a7),
  wait(6,-30.4,4.78,-1.25,0xbfc9a1,'case',.97),
  walk(2,-34.7,-51.7,.87,0xa4bf8b),
  seat(1,1,2,0xa4afc9,'phone'),
  seat(0,1,5,0xe5b6aa),
  wait(4,-46.6,5.4,-2.08,0xffefec),
  wait(3,-54,5.04,1.58,0xecdfcd),
  walk(6,-74,-53.6,1.13,0xe3c7a1),
  wait(5,-61.3,4.97,-1.09,0xb9bbd1,'case'),
  wait(2,-62.75,4.9,-2.36,0xe3c9bf),
  seat(3,2,3,0xf2eae5,'phone'),
  walk(4,-75.5,-95,1.03,0x99bfc2,'case'),
  wait(1,-87.4,4.78,-.98,0xadc3c8),
  seat(2,3,4,0xebab8f),
  seat(5,3,2,0xffd0b1),
  walk(3,-124.1,-97,1.38,0xe6d3b3),
  wait(0,-112.8,4.55,-1.42,0xbfc5a5,'phone'),
  wait(4,-121.4,5.11,-1.81,0xf1ba96),
  wait(1,7.07,5.86,-1.03,0xf6bc78,null,1.018),
  wait(5,-8.3,5.36,-.79,0x85bdc2,null,.982)
]

// Fewer commuters at the small intermediate station, more tourists on
// the coast. Reuse rigs across platforms, including their fitted geometry.
const absent=[[],[1,4,6,9,12,16,17,19,21,23,24,26,27],[0,2,5,7,11,13,18,20,22,27]]
function passenger(model,mesh,fitted,profile,index,shadow) {
  const {id,prop,scale,x,s,end,speed,heading}=profile
  const actor=clone(model)
  let skin
  actor.traverse(node=>{ if(node.isSkinnedMesh)skin=node })
  skin.material=apparel(mesh.material,id,profile.dye)
  skin.castShadow=skin.receiveShadow=true
  const handle=prop==='case'?handleHeight(skin):0
  const pose=skeletonPose(actor,skin,{...profile,handle,age:id===2||id===5,seed:index+1.49})
  const footprint=shadow.clone()
  footprint.position.y=.013
  actor.add(footprint)
  const item=prop?carryOn(prop,[0x983d28,0x38716a,0x6c4e44,0x235269][index%4],handle):null
  if(item)actor.add(item)
  actor.name='Platform '+files[id]+' '+index
  actor.userData.motionGroup=true
  actor.visible=false
  const lane=speed?3.35:x
  actor.scale.setScalar(scale)
  return {actor,move(t,stop,q) {
    if(stop<0||absent[stop].includes(index)){actor.visible=false;return}
    const station=stations[stop]
    const time=t.time+station.s*.028
    const path=speed?promenade(time,Math.abs(end-s),speed):null
    const chain=station.s+s+(path?Math.sign(end-s)*path.position:0)
    const distance=Math.abs(chain-t.s)
    actor.visible=distance<[83,127,169][q]
    if(!actor.visible)return
    const facing=path?(end>s?Math.PI:0)+path.facing:heading
    // At Xikou only the first walker has a case, clear of the short shelter.
    actor.position.copy(point(chain,stop===1 && prop!=='case'?lane:x,1.158))
    actor.rotation.y=yaw(chain)+facing
    const close=distance<[23,34,47][q]
    skin.geometry=close?fitted:mesh.geometry
    if(item)item.visible=close||prop==='case'
    footprint.visible=distance<43
    pose(time,(path?.distance??0)/scale,path?.pace??0,path?.turning??0,item)
  }}
}

export function createPassengers(scene) {
  const people=[], loader=new GLTFLoader()
  const shadow=contactShadow()
  const ready=Promise.all(files.map(async(file,id)=>{
    const {scene:model}=await loader.loadAsync('./people/'+file+'.glb')
    let mesh
    model.traverse(node=>{if(node.isSkinnedMesh)mesh=node})
    const fitted=tailoredMesh(mesh,id)
    const casual=tailoredMesh(mesh,id,true)
    let occurrence=0
    const count=mesh.geometry.attributes.position.count
    mesh.geometry.setAttribute('tailoring',new T.BufferAttribute(new Uint8Array(count*4),4,true))
    profiles.forEach((p,i)=>{
      if(p.id!==id)return
      const clothing=occurrence++%2?casual:fitted
      const variant=p.prop==='case'?grasp(clothing,mesh):clothing
      const entry=passenger(model,mesh,variant,p,i,shadow)
      scene.add(entry.actor)
      people.push(entry.move)
    })
  }))
  return {ready,update(t,q){
    const stop=stations.findIndex(st=>t.s>st.s-320 && t.s<st.s+175)
    for(const move of people)move(t,stop,q)
  }}
}
