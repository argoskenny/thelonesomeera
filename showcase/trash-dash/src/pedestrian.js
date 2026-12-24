import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { vec, pi, group, mesh, loft, bake, rod, egg, lit } from './kit.js'
import { clamp, smooth } from './chase.js'
import { footfall } from './motion.js'

// Local axes on the imported skeletons vary between people and even sides.
// Store the bone's bind frame and child vector before posing the character.
export function character(parent,source){
  const actor=clone(source.scene)
  actor.updateMatrixWorld(true)
  const find=name=>actor.getObjectByName(name)
  const joint=name=>{
    const bone=find(name)
    const base=bone.getWorldQuaternion(new T.Quaternion())
    const start=bone.getWorldPosition(vec())
    const dir=bone.children[0].getWorldPosition(vec()).sub(start)
    const length=dir.length()
    return {bone,base,start,length,dir:dir.normalize(),neutral:bone.quaternion.clone()}
  }
  const sides=['Left','Right'].map((prefix,i)=>({
    sign:i?-1:1,thigh:joint(prefix+'UpLeg'),leg:joint(prefix+'Leg'),foot:joint(prefix+'Foot'),
    arm:joint(prefix+'Arm'),elbow:joint(prefix+'ForeArm'),hand:find(prefix+'Hand')
  }))
  const spine=joint('Spine'),skull=joint('Head'),hips=joint('Hips')
  const base=hips.bone.position.clone()
  const local=new T.Matrix4()
  const origin=vec(),dir=vec(),bend=vec(),tip=vec(),temp=vec()
  const rotation=new T.Quaternion(),frame=new T.Quaternion()
  const actorRotation=new T.Quaternion(),target=vec()
  actor.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}})
  parent.add(actor)

  function pose(x,y,z,turn,roll,lean,twist,nod,look){
    // Hips are in centimetres, with local -Z up.
    hips.bone.position.copy(base).add(temp.set(x*100,z*100,-y*100))
    hips.bone.quaternion.copy(hips.neutral)
    hips.bone.rotateY(turn)
    hips.bone.rotateZ(roll)
    spine.bone.quaternion.copy(spine.neutral)
    spine.bone.rotateX(lean)
    spine.bone.rotateY(twist-turn)
    spine.bone.rotateZ(-roll*.71)
    skull.bone.quaternion.copy(skull.neutral)
    skull.bone.rotateX(nod-lean*.81)
    skull.bone.rotateY(look-twist*.75)
    actor.updateWorldMatrix(true,true)
    local.copy(actor.matrixWorld).invert()
    actor.getWorldQuaternion(actorRotation).invert()
  }

  function parentFrame(node){
    return node.bone.parent.getWorldQuaternion(frame).premultiply(actorRotation)
  }
  function align(node,vector){
    rotation.setFromUnitVectors(node.dir,vector.normalize()).multiply(node.base)
    node.bone.quaternion.copy(parentFrame(node).invert()).multiply(rotation)
  }
  // Two-link inverse kinematics in metres. A knee points forward while
  // the elbows fold down and out, including when a hand is holding a prop.
  function reach(first,second,to,pole){
    origin.setFromMatrixPosition(first.bone.matrixWorld).applyMatrix4(local)
    dir.subVectors(to,origin)
    const a=first.length,b=second.length
    const distance=clamp(dir.length(),Math.abs(a-b)+.001,a+b-.0003)
    dir.normalize()
    bend.copy(pole).addScaledVector(dir,-dir.dot(pole)).normalize()
    const along=(distance*distance+a*a-b*b)/(2*distance)
    tip.copy(dir).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
    align(first,temp.copy(tip))
    align(second,temp.copy(dir).multiplyScalar(distance).sub(tip))
  }
  function leg(side,x,y,z,pitch,splay=.035){
    reach(side.thigh,side.leg,target.set(x,y,z),axis.set(splay*side.sign,0,1))
    rotation.setFromAxisAngle(horizontal,pitch).multiply(side.foot.base)
    side.foot.bone.quaternion.copy(parentFrame(side.foot).invert()).multiply(rotation)
  }
  const axis=vec(),horizontal=vec(1,0,0)
  function grasp(side,x,y,z,spread=.46){
    reach(side.arm,side.elbow,target.set(x,y,z),axis.set(spread*side.sign,-1,-.32))
  }
  function swing(side,upper,lower,out){
    // Keep natural shoulder rotation and relaxed, slightly bent elbows.
    align(side.arm,axis.set(out*side.sign,-Math.cos(upper),Math.sin(upper)))
    align(side.elbow,axis.set(.024*side.sign,-Math.cos(lower),Math.sin(lower)))
  }
  return {actor,sides,skull,spine,pose,leg,grasp,swing}
}

// Attach props in the joint's neutral frame. The rig is scaled by 0.01.
export function socket(joint){
  const mount=group(joint.bone)
  mount.scale.setScalar(100)
  mount.quaternion.copy(joint.base).invert()
  return mount
}

export function trimMesh(actor,keep){
  actor.traverse(o=>{
    if(!o.isSkinnedMesh)return
    const g=o.geometry.clone(),p=g.attributes.position,index=g.index,indices=[]
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      if(keep(p,a)&&keep(p,b)&&keep(p,c))indices.push(a,b,c)
    }
    g.setIndex(indices)
    o.geometry=g
  })
}

function trainers(rig){
  trimMesh(rig.actor,(p,i)=>p.getY(i)>.128)
  for(const {foot,sign} of rig.sides){
    const shoe=socket(foot)
    const sole=[
      [-.081,.004,.004],[-.067,.035,.015],[-.048,.043,.019],[.015,.044,.017],
      [.087,.047,.018],[.128,.05,.016],[.153,.043,.014],[.172,.018,.009],[.177,.001,.001]
    ]
    mesh(shoe,loft(sole,18),0xeee6da,0,-.074,0).rotation.x=pi/2
    mesh(shoe,loft([[-.073,.01,.03],[-.061,.035,.054],[-.038,.042,.057],
      [.006,.044,.057],[.051,.044,.046,.009],[.091,.045,.034,.021],
      [.139,.045,.023,.029],[.172,.01,.009,.032]],20),0x384758,0,-.018,0).rotation.x=pi/2
    mesh(shoe,loft([[-.041,.039,.053],[.023,.041,.046],[.061,.034,.036],
      [.088,.035,.038]],18),0x373c46,0,0,-.008)
    for(let j=0;j<4;j++)rod(shoe,0xe2ddd2,[-.024,.021-j*.008,.039+j*.014],[.024,.022-j*.008,.044+j*.014],.003)
    shoe.rotation.y=sign*.044
    shoe.scale.x*=.944
    shoe.scale.z*=.924
    bake(shoe,new T.MeshStandardMaterial({roughness:.76}))
  }
}

// Zero is heel strike. The ankle moves backwards at walking speed during
// support. Roll over the toe, clear the pavement and extend for the next step.
export function walkStep(phase,stride,height){
  const t=((phase%1)+1)%1
  const swing=clamp((t-.566)/.434)
  const heel=smooth((.115-t)/.115)+smooth((t-.887)/.113)
  const toe=smooth((t-.374)/.23)*(1-smooth((t-.604)/.247))
  const pitch=.61*toe-.152*heel
  const z=(.246-t+smooth(swing))*stride
  const y=height*Math.cos(pitch)+(pitch>0?.166:-.068)*Math.sin(pitch)+.049*Math.sin(pi*swing)**2
  return {z,y,pitch}
}

export function pedestrian(parent,source){
  const rig=character(parent,source)
  const {actor,sides,leg,swing,grasp}=rig
  const woman=!!actor.getObjectByName('evening-walker')
  if(woman)trainers(rig)
  const ankle=woman?.093:.123
  const {thigh,leg:calf}=sides[0]
  const level=ankle+thigh.length+calf.length-thigh.start.y-.009
  function move(metres,clock,mode='walk',amount=1){
    const running=mode==='run',crew=mode==='crew',cart=mode==='cart',dog=mode==='dog'
    const stride=running?1.94:cart?.91:dog?1.21:woman?1.094:1.16
    const cycle=metres/(stride*actor.scale.y)
    const t=cycle*2*pi
    const weight=crew?0:amount
    const swingPhase=Math.cos(t-.13)*weight
    const steps=sides.map(({sign})=>walkStep(cycle+(sign>0?0:.5),stride,ankle))
    // Let the supporting leg extend. A fixed hip dip leaves the longer
    // female rig in a perpetual crouch and the shorter male one floating.
    const turn=-.098*swingPhase
    const roll=.032*Math.sin(t+.33)*weight
    const width=crew?.135:cart?.104:woman?.068:.083
    let bounce=level+.004
    for(const [i,side] of sides.entries()){
      const {x,y}=side.thigh.start
      const z=steps[i].z*weight+x*Math.sin(turn)
      const dx=x+.024*Math.sin(t)*weight-side.sign*width
      const reach=side.thigh.length+side.leg.length-.004
      const lift=(steps[i].y-ankle)*weight
      const limit=ankle+lift+Math.sqrt(Math.max(0,reach*reach-z*z-dx*dx))-y-x*roll
      // Round off the change of support to avoid a jolt at heel strike.
      bounce=Math.min(bounce,limit)-.0045*clamp(1-Math.abs(bounce-limit)/.018)**2
    }
    if(running)bounce=-.071-.035*Math.cos(2*t)
    if(crew)bounce=.004*Math.sin(clock*4)
    const lean=crew?.056:running?.19:cart?.138:dog?.058:.041
    const twist=(cart?.019:running?.151:.091)*swingPhase
    rig.pose(.024*Math.sin(t)*weight,bounce,0,turn,roll,
      lean,twist,.011*Math.cos(2*t)+.012*Math.sin(clock*2.2),.095*Math.sin(clock*.88)+(dog?.141:0))
    for(const [i,side] of sides.entries()){
      const {sign}=side
      const phase=cycle+(sign>0?0:.5)
      const step=steps[i]
      if(running){
        const point=footfall(phase*2*pi,5)
        step.z=-point.z*.77
        step.y=ankle+(point.y-.11)*.76
        step.pitch=-point.pitch*.85
      }
      leg(side,sign*width,ankle+(step.y-ankle)*weight,thigh.start.z+step.z*weight,
        step.pitch*weight,.05)
      const drive=sign*(running?.53*Math.sin(t):-.288*swingPhase)
      const upper=drive-(running?.41:.083)
      if(cart)grasp(side,sign*.281,1.011,.297,.73)
      else if(dog&&sign>0)grasp(side,.254,.957+.013*Math.sin(t),.197,.34)
      else if(crew)swing(side,sign<0?1.05:-.15,sign<0?1.82:.18,sign<0?.52:.16)
      else swing(side,upper,upper+(running?.81:.284+.075*drive),.102)
    }
    return bounce
  }
  return {...rig,move,head:rig.skull.bone}
}

// Replace the open hand on props that call for a grip. Fingers curl round
// the bar and the wrist is solved back from the centre of the palm.
export function grippingHands(rig,signs,gloves=false){
  trimMesh(rig.actor,(p,i)=>{
    const x=p.getX(i),y=p.getY(i)
    return !signs.includes(Math.sign(x)) || Math.abs(x)<.217 || y>.899 || y<.621
  })
  const grip=gloves?0x24282d:rig.actor.getObjectByName('evening-walker')?0xe2bba9:0xcc9778
  return signs.map(sign=>{
    const palm=group(rig.actor)
    if(gloves)rod(palm,grip,[0,.018,-.037],[-sign*.01,.059,-.132],.041)
    else egg(palm,grip,0,.022,-.048,.031,.03,.053)
    egg(palm,grip,0,.022,-.022,.049,.038,.055)
    for(let j=0;j<4;j++){
      const x=sign*(j-1.5)*.021
      egg(palm,grip,x,.019,.016,.0118,.021,.031)
      egg(palm,grip,x,-.001,.033,.012,.024,.013)
    }
    egg(palm,grip,-sign*.044,-.014,-.009,.018,.018,.038)
    return bake(palm,lit(0xffffff,.61))
  })
}
