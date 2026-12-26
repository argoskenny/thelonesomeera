// Distances, rather than wall-clock animation frames, drive the feet. Each
// leg has a planted phase and a swing phase with matching endpoint velocity.
import * as T from 'three'
import { clamp, ease } from './route.js'

const { sin,cos,PI,sqrt }=Math, tau=2*PI
const vec=(...args)=>new T.Vector3(...args)
const quat=()=>new T.Quaternion()
const X=vec(1,0,0), Y=vec(0,1,0), Z=vec(0,0,1)
const ramp=t=>.5*(t-sin(PI*t)/PI)

// Move along a clear lane, brake and settle on both feet, turn in place
// and only then accelerate again. The integral of the two ramps is exact.
export function promenade(time,length,speed) {
  const cruise=length/speed, brake=.9, turn=2.9
  const leg=cruise+brake, half=leg+turn
  const lap=Math.floor(time/half)
  const u=time-lap*half
  const distance=speed*(u<brake ? brake*ramp(u/brake) : u<=cruise ? u-.5*brake :
    u<leg ? cruise-brake*ramp((leg-u)/brake) : cruise)
  const reverse=lap%2
  const pivot=ease(leg+.37,leg+2.3,u)
  return {
    distance,
    position:reverse?length-distance:distance,
    facing:PI*(reverse?1-pivot:pivot),
    turning:sin(PI*pivot),
    pace:.5-.5*cos(PI*clamp(Math.min(u,leg-u)/brake))
  }
}

export function step(phase,stride) {
  const contact=.57, airborne=1-contact
  const t=phase-Math.floor(phase)
  const swing=clamp((t-contact)/airborne)
  const advance=stride*(.5*contact-t+swing*swing*(3-2*swing))
  // Roll off the ball of the foot, clear the surface, then lead with
  // the heel. Both the angle and its derivative match across phase zero.
  const pitch=.39*ease(.39,.63,t)*(1-ease(.63,.91,t))
    -.115*(ease(.81,.972,t)+1-ease(0,.131,t))
  const lift=.068*sin(PI*swing)**2
  return {advance,pitch,lift}
}

function joint(bone) {
  return {bone,at:bone.getWorldPosition(vec()),basis:bone.getWorldQuaternion(quat()),
    inverse:bone.parent.getWorldQuaternion(quat()).invert()}
}

function apply(j,parent,rotation) {
  j.bone.quaternion.copy(parent).invert().premultiply(j.inverse).multiply(rotation).multiply(j.basis)
}

function chain(a,b,c) {
  const upper=b.at.clone().sub(a.at), lower=c.at.clone().sub(b.at)
  const u=upper.length(), v=lower.length()
  return {a,b,c,u,v,upper:upper.normalize(),lower:lower.normalize(),base:vec(),goal:vec(),end:quat()}
}
const reach=vec(),bend=vec(),dir=vec(),above=quat(),below=quat(),temp=quat()
function solve(limb,parent,x,y,z) {
  const {a,b,c,u,v,upper,lower,base,goal}=limb
  reach.subVectors(goal,base)
  const d=clamp(reach.length(),Math.abs(u-v)+.001,u+v-.0005)
  reach.normalize()
  bend.set(x,y,z)
  bend.addScaledVector(reach,-bend.dot(reach)).normalize()
  const along=(u*u+d*d-v*v)/(2*d)
  const off=sqrt(Math.max(0,u*u-along*along))
  above.setFromUnitVectors(upper,dir.copy(reach).multiplyScalar(along).addScaledVector(bend,off).normalize())
  below.setFromUnitVectors(lower,dir.copy(reach).multiplyScalar(d-along).addScaledVector(bend,-off).normalize())
  apply(a,parent,above)
  apply(b,above,below)
  if(limb.end)apply(c,below,limb.end)
}

// Read the support polygon from each shoe, including its own heel height.
function shoe(mesh,leg,toe) {
  const {position,skinWeight,skinIndex}=mesh.geometry.attributes
  const foot=mesh.skeleton.bones.indexOf(leg.c.bone)
  const front=mesh.skeleton.bones.indexOf(toe.bone)
  let floor=Infinity,min=Infinity,max=-Infinity
  for(let i=0;i<position.count;i++) {
    for(let j=0;j<4;j++){
      const id=skinIndex.getComponent(i,j)
      if((id!==foot && id!==front) || skinWeight.getComponent(i,j)<.33)continue
      floor=Math.min(floor,position.getY(i))
      max=Math.max(max,position.getZ(i))
      min=Math.min(min,position.getZ(i))
    }
  }
  leg.sole=leg.c.at.y-floor
  leg.heel=leg.c.at.z-min
  leg.toe=max-leg.c.at.z
  leg.pivot=toe
}

// Adjust the telescopic handle to the actual arm span of this traveller.
// Reserve a slight bend at the elbow without lifting the shoulder.
export function handleHeight(skin) {
  const joint=name=>skin.skeleton.getBoneByName('Right'+name).getWorldPosition(vec())
  const a=joint('Arm'), b=joint('ForeArm'), c=joint('Hand')
  const reach=a.distanceTo(b)+b.distanceTo(c)-.036
  const drop=sqrt(Math.max(0,reach**2-(.345+a.x)**2-(.131+a.z)**2))
  return clamp(a.y-drop-.119,.697,.93)
}

// All goals are in the rig's unscaled, Y-up bind frame. Convert the solved
// directions back into the individual bone bases of each PLATEAU armature.
export function skeletonPose(root,mesh,profile) {
  root.updateMatrixWorld(true)
  const bones={}
  for(const bone of mesh.skeleton.bones)bones[bone.name]=joint(bone)
  const {Hips:hip,Spine:spine,Spine2:chest,Neck:neck}=bones
  const hipsFrame=hip.bone.parent.matrixWorld.clone().invert()
  const chestFrame=chest.bone.parent===hip.bone ? hip.bone.matrixWorld.clone().invert() : null
  const legs=[], arms=[]
  for(const side of ['Left','Right']) {
    const leg=chain(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'])
    shoe(mesh,leg,bones[side+'ToeBase'])
    legs.push(leg)
    const arm=chain(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'])
    arm.end=null // Orient the hand from the solved forearm and its grip.
    arms.push(arm)
  }
  const {seated,prop,age,seed,handle}=profile
  const grip=quat().setFromAxisAngle(Y,-PI/2)
  const stride=(legs[0].u+legs[0].v)*(age?1.23:1.51)
  const pelvis=quat(),torso=quat(),head=quat(),shift=vec(),pivot=vec()
  const nominal=legs[0].sole-legs[0].c.at.y
  const phase=seed*.721
  return (time,travel,pace,turn,item)=>{
    const cycle=travel/stride+phase
    const wave=cos(tau*(cycle-.026))*pace
    const support=sin(tau*(cycle-.029))*pace
    const breath=sin(time*1.96+seed)
    const idle=sin(.87*time+seed)*.72+sin(.43*time+phase)*.28
    const glance=sin(.63*time+seed)*.24+.15*sin(1.18*time+phase)
    const rest=1-pace
    const look=prop==='phone'?.95-.87*ease(.58,.99,idle):0
    pelvis.setFromAxisAngle(Y,-.069*wave).multiply(temp.setFromAxisAngle(Z,-.034*support))
    shift.set(.023*support+.017*idle*rest,
      nominal-.023-.017*wave*wave+.002*breath,0)
    if(seated)shift.set(.008*idle,.535/profile.scale-hip.at.y,-.014)
    for(let i=0;i<2;i++){
      const leg=legs[i],side=1-2*i
      const strideAt=step(cycle+i*.5,stride)
      const a=strideAt.pitch*pace
      const rise=pace*strideAt.lift+Math.max(0,sin(a))*leg.toe+Math.max(0,-sin(a))*leg.heel
      const walkZ=strideAt.advance*pace
      const lift=turn*.036*Math.max(0,sin(time*10.8+seed+i*PI))**2
      leg.goal.set(side*(seated?.118:.092-.007*pace),leg.sole*cos(a)+rise+lift,
        seated?.384+side*.041:walkZ-.036+side*rest*.059)
      leg.base.copy(leg.a.at).sub(hip.at).applyQuaternion(pelvis).add(hip.at)
      if(!seated){
        // Limit the pelvis rather than extending the straight knee past
        // its reach. The foot therefore stays planted across weight transfer.
        const dx=leg.base.x+shift.x-leg.goal.x,dz=leg.base.z-leg.goal.z
        const ceiling=leg.goal.y+sqrt(Math.max(0,(leg.u+leg.v-.003)**2-dx*dx-dz*dz))-leg.base.y
        shift.y=Math.min(shift.y,ceiling)
      }
      leg.end.setFromAxisAngle(X,a)
    }
    hip.bone.position.copy(hip.at).add(shift).applyMatrix4(hipsFrame)

    // The animated root can already have a platform heading. Hip rotations,
    // like all other joints, must be local to the original bind frame.
    hip.bone.quaternion.copy(hip.inverse).multiply(pelvis).multiply(hip.basis)
    for(let i=0;i<2;i++){
      const leg=legs[i]
      leg.base.add(shift)
      solve(leg,pelvis,(1-2*i)*(seated?.113:.034),0,1)
      leg.pivot.bone.quaternion.copy(leg.pivot.inverse)
        .multiply(temp.setFromAxisAngle(X,-.21*pace*ease(.41,.58,(cycle+i*.5)%1)*(1-ease(.58,.73,(cycle+i*.5)%1))))
        .multiply(leg.pivot.basis)
    }
    torso.setFromAxisAngle(Y,.104*wave+.135*glance+.22*turn)
      .multiply(temp.setFromAxisAngle(X,.022+.042*pace+.012*breath+.07*look+(age?.084:0)+(seated?.158:0)))
      .multiply(temp.setFromAxisAngle(Z,-.019*support+.018*rest*idle))
    apply(spine,pelvis,torso)
    pivot.copy(spine.at).sub(hip.at).applyQuaternion(pelvis).add(hip.at)
    if(chestFrame){
      // The oldest female scan parents the upper torso directly to hips.
      apply(chest,pelvis,torso)
      chest.bone.position.copy(chest.at).sub(spine.at).applyQuaternion(torso)
        .add(pivot).sub(hip.at).applyQuaternion(temp.copy(pelvis).invert()).add(hip.at).applyMatrix4(chestFrame)
    }
    pivot.add(shift)
    head.setFromAxisAngle(Y,glance*(1-.8*look)+.38*turn)
      .multiply(temp.setFromAxisAngle(X,(seated?-.094:.017)+.438*look+.026*breath))
    apply(neck,torso,head)
    for(let i=0;i<2;i++){
      const arm=arms[i],side=1-2*i
      arm.base.copy(arm.a.at).sub(spine.at).applyQuaternion(torso).add(pivot)
      const swing=-side*cos(tau*(cycle-.064))*pace
      const reachZ=.065+.189*swing+.014*idle+.023*pace
      const length=arm.u+arm.v
      const drop=sqrt(Math.max(.01,(length-.012)**2-reachZ**2-.003))
      arm.goal.set(arm.base.x+side*(.054+.012*breath),arm.base.y-drop,arm.base.z+reachZ)
      if(seated)arm.goal.set(side*.166,shift.y+hip.at.y+.085+.004*breath,.245)
      if(i===1 && prop==='phone'){
        arm.goal.set(-.081,arm.base.y-.209+.016*idle,.26)
        item.position.copy(arm.goal).add(dir.set(.026,.056,.062))
        item.rotation.set(.51+.06*idle,.09,-.1)
      }
      if(i===1 && prop==='case'){
        const tilt=(.259+.009*wave)*pace
        item.position.set(-.37,.123*sin(tilt)+.034*(1-cos(tilt)),-.073-(handle+.112)*sin(tilt))
        item.rotation.x=tilt
        arm.goal.set(.017,handle+.077,-.048).applyQuaternion(item.quaternion).add(item.position)
      }
      solve(arm,torso,side*(prop==='case' && i===1?.085:.31),-.46,-1)
      if(i===1 && prop==='phone'){
        temp.setFromUnitVectors(arm.lower,dir.set(.24,.67,.69).normalize())
      } else if(i===1 && prop==='case'){
        temp.setFromUnitVectors(arm.lower,dir.set(-.074,-1,-.043).normalize()).premultiply(grip)
      } else temp.copy(below)
      apply(arm.c,below,temp)
    }
  }
}
