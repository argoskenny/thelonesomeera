// Near-field passengers use the MIT licensed PLATEAU human meshes. See
// public/riders/LICENSE.txt and CREDITS.md. Walking, seat and card-reader
// poses are solved here in metres, with +Z pointing out of the model's face.
import * as T from 'three'
import { leftHand,poseLeft,raiseArm } from './hail.js'
import { fareGrip,cuff,concealed } from './fare-grip.js'
import { fareTarget,poseGrip,handScale } from './fare-pose.js'
import { tailoredMesh,compactRider,faceShield,dressPassenger } from './tailoring.js'
import { strideSample,stairFoot } from './gait.js'
import { portrait,loadPortraits } from './portrait.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

const names = ['female-02','male-01','senior-female-01','male-02','female-01','senior-male-01','male-03']
const clothes = [0x71494b,0x4b677c,0x426e68,0x454051,0xead7b3,0x544736,0x5d7672]
const ids = {0:3,1:6,2:1,3:4,10:5,14:6,17:0,19:5,20:2}
const TAU = 2*Math.PI
const Z = new T.Vector3(0,0,1)
const Y = new T.Vector3(0,1,0), X = new T.Vector3(1,0,0)
const q = () => new T.Quaternion()
const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const identity=q()
const square=n=>n*n
const {lerp,smoothstep,clamp}=T.MathUtils
const upper=vec(), lower=vec(), reach=vec(), bend=vec(), point=vec(), target=vec()
const upperQ=q(), lowerQ=q(), neckQ=q(), torsoQ=q()

function reference(bone) {
  return {
    bone, position:bone.getWorldPosition(vec()), basis:bone.getWorldQuaternion(q()),
    parentInverse:bone.parent.getWorldQuaternion(q()).invert()
  }
}

function aim(joint,parent,rotation) {
  joint.bone.quaternion.copy(parent).invert().premultiply(joint.parentInverse)
    .multiply(rotation).multiply(joint.basis)
}

function limb(a,b,c) {
  const top=b.position.clone().sub(a.position), bottom=c.position.clone().sub(b.position)
  const u=top.length(), v=bottom.length()
  return {a,b,c,top:top.normalize(),bottom:bottom.normalize(),u,v}
}

// Two-bone inverse kinematics. Given a wrist or heel position, compute
// the elbow or knee in a plane whose normal changes with the pose.
function solve(chain,base,end,px,py,pz,parent) {
  const {a,b,c,top,bottom,u,v} = chain
  reach.subVectors(end,base)
  const dist=clamp(reach.length(),Math.abs(u-v)+.005,u+v-.001)
  reach.normalize()
  bend.set(px,py,pz)
  bend.addScaledVector(reach,-bend.dot(reach)).normalize()
  const along=(square(u)+square(dist)-square(v))/(2*dist)
  const off=Math.sqrt(Math.max(0,square(u)-square(along)))
  upper.copy(reach).multiplyScalar(along).addScaledVector(bend,off).normalize()
  lower.copy(reach).multiplyScalar(dist-along).addScaledVector(bend,-off).normalize()
  upperQ.setFromUnitVectors(top,upper)
  lowerQ.setFromUnitVectors(bottom,lower)
  aim(a,parent,upperQ)
  aim(b,upperQ,lowerQ)
  aim(c,lowerQ,chain.foot ? identity : lowerQ)
  return dist
}

function outfit(source,id,riding,muscles,profile) {
  const mat=source.clone()
  mat.roughness=.72
  mat.side=T.FrontSide
  mat.map.anisotropy=4
  mat.emissiveMap=mat.map
  mat.emissive.setScalar(.012)
  // Recover folds before dyeing the jacket or knit in bind space.
  const dye=new T.Color(riding ? ({1:0x907c59,3:0x8f3027,6:0x7a8580})[id] : clothes[id])
  const jacket=new T.Color(profile?.dye??0)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.jacket={value:jacket}
    shader.uniforms.sleeve={value:id===4?503:id===2?555:820}
    shader.uniforms.dye={value:dye}
    shader.uniforms.complexion={value:id===0 ? .94 : .24}
    shader.vertexShader='attribute vec4 tailoring; varying vec4 trim; varying float faceMask;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
        faceMask=smoothstep(-143.,-101.,position.y*1000.-faceOrigin.y);
        trim=tailoring;`
    )
    shader.fragmentShader='varying vec4 trim; varying float faceMask;\nuniform float complexion;\n'+shader.fragmentShader
    shader.fragmentShader='uniform vec3 dye,jacket; uniform float sleeve;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
        // Recover seams in the scanned fabric from the next coarser
        // colour scale. Bound the correction on each side of a collar.
        #ifdef USE_MAP
          vec2 texel=vMapUv*vec2(textureSize(map,0));
          vec2 footprint=fwidth(texel);
          if(trim.w==0. && faceMask<.1 && vViewPosition.z<5.) {
            float mip=log2(max(1.,max(footprint.x,footprint.y)));
            vec3 soft=textureLod(map,vMapUv,max(2.65,mip+1.)).rgb*diffuse;
            vec3 bound=.42*diffuseColor.rgb+.002;
            vec3 seam=clamp(.74*(diffuseColor.rgb-soft),-bound,bound);
            diffuseColor.rgb+=seam*(1.-smoothstep(2.,5.,vViewPosition.z));
          }
        #endif
        vec3 sampleColor=diffuseColor.rgb;
        float v=max(sampleColor.r,max(sampleColor.g,sampleColor.b));
        float chroma=v-min(sampleColor.r,min(sampleColor.g,sampleColor.b));
        float fabric=(1.-smoothstep(.045,.125,chroma/max(.001,v)))*
          smoothstep(.015,.105,v)*(1.-smoothstep(.42,.68,v));
        diffuseColor.rgb*=mix(vec3(1.),.28+1.26*dye, fabric*.93);
        if(jacket.g>0. && trim.w==0.) {
          float chest=-anatomy.y;
          float arm=smoothstep(188.,235.,abs(anatomy.x));
          float hem=mix(654.,sleeve,arm);
          float blouse=smoothstep(136.,166.,chest)*(1.-smoothstep(hem-20.,hem+8.,chest));
          float luminance=dot(sampleColor,vec3(.28,.61,.11));
          vec3 dyed=jacket*(.13+1.79*sqrt(luminance))+sampleColor*.135;
          float lapel=smoothstep(.002,.025,v)*(1.-smoothstep(.63,.99,luminance));
          diffuseColor.rgb=mix(diffuseColor.rgb,dyed,blouse*lapel*.93);
        }
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.16,.84,.66),
          complexion*faceMask*smoothstep(.024,.2,v));
        if(trim.w==0.) diffuseColor.rgb*=mix(vec3(1.),vec3(.91,.84,.77),faceMask);
        // portrait albedo
        if(trim.w>0.) {
          diffuseColor.rgb=trim.rgb;
          sampleColor=trim.rgb;
          fabric=0.;
        }
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        if(trim.w>0.) {
          roughnessFactor=trim.w;
          metalnessFactor=trim.w<.235?.62:.047;
          totalEmissiveRadiance=vec3(0.);
        }
      `).replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 eyeDir=normalize(vViewPosition);
        float edge=pow(max(0.,1.-abs(dot(normal,eyeDir))),3.);
        // Grazing sheen on cloth, warm diffuse wrap at skin terminators.
        vec3 daylight=directionalLights[0].direction;
        float incidence=dot(daylight,normal);
        float backlight=max(0.,dot(-daylight,eyeDir));
        float wrap=clamp((incidence+.47)*.68,0.,1.)-max(0.,incidence)*.68;
        vec3 rim=vec3(1.,.54,.29)*(.45+backlight*.64);
        reflectedLight.indirectDiffuse+=sampleColor*rim*faceMask*wrap;
        reflectedLight.indirectSpecular+=edge*(vec3(.026,.035,.054)+rim*.134)*
          (fabric*.8+faceMask*.36);
      `)
    portrait(shader,id,riding,muscles,profile)
  }
  return mat
}

const frame=new T.Matrix4(), inverseBody=q(), right=vec(), up=vec(), front=vec()

function trackLimb(chain,links,parent=identity) {
  const [a,b,c]=links
  upper.subVectors(b.p,a.p).normalize().applyQuaternion(inverseBody)
  lower.subVectors(c.p,b.p).normalize().applyQuaternion(inverseBody)
  upperQ.setFromUnitVectors(chain.top,upper)
  lowerQ.setFromUnitVectors(chain.bottom,lower)
  aim(chain.a,parent,upperQ)
  aim(chain.b,upperQ,lowerQ)
  const end=links[2]
  const slack=Math.min(1,end.velocity.length()*.18)
  footQ.copy(lowerQ).multiply(neckQ.setFromAxisAngle(X,(chain.foot?.33:-.24)*slack))
  aim(chain.c,lowerQ,footQ)
}

const anchor=vec(),footQ=q()
const motion=new Float32Array(16), stepPose={}

export function createCommuterRig(source,id,riding=false,profile) {
  const root = clone(source)
  root.updateMatrixWorld(true)
  const joints={}
  let mesh
  root.traverse(obj=>{
    if (obj.isBone) joints[obj.name]=reference(obj)
    if (obj.isSkinnedMesh) {
      mesh=obj
      // Conservative bind-space bounds include raised arms, avoiding
      // expensive per-frame skinning just to compute the culling sphere.
      obj.boundingSphere=new T.Sphere(vec(0,.95,0),1.41).applyMatrix4(obj.matrixWorld.clone().invert())
      obj.castShadow=obj.receiveShadow=true
    }
  })
  const {Hips:hip,Spine:spine,Spine2:chest,Neck:neck} = joints
  const coverage=mesh.userData.trafficCoverage={value:1}
  if (riding) {
    const visor=faceShield(id)
    visor.material=visor.material.clone()
    visor.userData.trafficCoverage=coverage
    joints.Head.bone.attach(visor)
  }
  const muscles=new T.Vector4()
  mesh.material=outfit(mesh.material,id,riding,muscles,profile)
  const full=mesh.geometry
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
  const sole=mesh.geometry.boundingBox.min.y
  const inv=hip.bone.parent.matrixWorld.clone().invert()
  const chestInv=chest.bone.parent===hip.bone ? hip.bone.matrixWorld.clone().invert() : null
  const legs=[],arms=[]
  for (const side of ['Left','Right']) {
    const leg=limb(joints[side+'UpLeg'],joints[side+'Leg'],joints[side+'Foot'])
    leg.foot=true
    legs.push(leg)
    arms.push(limb(joints[side+'Arm'],joints[side+'ForeArm'],joints[side+'Hand']))
  }
  const scale=handScale(id),sleeve=cuff(mesh.skeleton,scale)
  const leftCuff=cuff(mesh.skeleton,scale,'Left')
  let card,palm,dressed
  const offset=vec()
  const armShift=vec()
  function fall(body) {
    const {arms:shoulders,legs:thighs,pelvis,neck:base,head}=body
    up.subVectors(base.p,pelvis.p).normalize()
    right.subVectors(shoulders[0][0].p,shoulders[1][0].p).normalize()
    front.crossVectors(right,up).normalize()
    right.crossVectors(up,front)
    root.quaternion.setFromRotationMatrix(frame.makeBasis(right,up,front))
    inverseBody.copy(root.quaternion).invert()
    root.position.copy(hip.position).applyQuaternion(root.quaternion).negate().add(pelvis.p)
    hip.bone.position.copy(hip.position).applyMatrix4(inv)
    // Let the torso curl on deceleration with a short recovery, then
    // settle it with the chest. Counter-rotate the arms below.
    const curl=body.flexion||0
    torsoQ.setFromAxisAngle(X,curl)
    aim(spine,identity,torsoQ)
    if(chestInv) {
      aim(chest,identity,torsoQ)
      chest.bone.position.copy(chest.position).sub(spine.position).applyQuaternion(torsoQ).add(spine.position).applyMatrix4(chestInv)
    }
    up.subVectors(head.p,base.p).normalize().applyQuaternion(inverseBody)
    neckQ.setFromUnitVectors(Y,up)
    if(neckQ.angleTo(identity)>.88) neckQ.rotateTowards(identity,neckQ.angleTo(identity)-.88)
    aim(neck,torsoQ,neckQ)
    for(let i=0;i<2;i++) {
      trackLimb(arms[i],shoulders[i],torsoQ)
      trackLimb(legs[i],thighs[i])
    }
    muscles.set(1,0,-.6,0)
  }
  // Sample the actual IK endpoints, including pedal and stride phase. Keep
  // the previous sample for momentum at release, without reading GPU skin.
  function capture(track,i,p) {
    const dst=track.points[i]??=vec()
    if(track.dt>0) (track.previous[i]??=vec()).copy(dst)
    dst.copy(p).multiplyScalar(root.scale.x).applyQuaternion(root.quaternion).add(root.position)
  }
  function limbSample(track,i,origin,limb,distance) {
    capture(track,i,origin)
    capture(track,i+1,anchor.copy(origin).addScaledVector(upper,limb.u))
    capture(track,i+2,anchor.copy(origin).addScaledVector(reach,distance))
  }
  function pose(time,opts,x,y,z,yaw) {
    if(opts.ragdoll) {
      mesh.geometry=full
      if(card) palm.visible=card.visible=false
      return fall(opts.ragdoll)
    }
    const {walk=null,sit=0,wave=0,hail,hold=0,drive=0,tap=0,reader=null,glance=0,sway=0,
      stride=1,stairs,prepare=tap,bow=0,lookDown=0,twist=0} = opts
    const senior=id===2||id===5
    const slow=clamp((opts.careful??0)+(senior?.57:.04),0,1)
    const period=(senior?1.104:1.342)+.052*Math.sin(id*2.1)-.14*slow
    const cycle=walk==null?0:walk/period
    const walking=walk==null?0:stride*(1-sit)
    if(walking) strideSample(motion,cycle,slow)
    else motion.fill(0)
    const swing = Math.cos(TAU*(cycle+.25))*walking
    const phase=(opts.actor?.id??opts.actor?.walkerId??opts.sequence??profile?.face??id)*2.84+id*.96
    const breath = time*(1.42+.07*Math.sin(phase))+phase
    const interval=3.95+.92*Math.sin(phase)
    const blink=((time+phase*.42+1.18)%interval+interval)%interval
    const closing=smoothstep(blink,0,.07)*(1-smoothstep(blink,.085,.206))
    const scan= Math.sin(phase+time*.84)+.41*Math.sin(time*2.71+phase)
    const focus=Math.tanh(scan*2.7)
    const follow=.84*focus+.12*Math.sin(time*7.1+phase)
    muscles.set(closing,follow*(1-tap*.83),.16*Math.sin(breath)+.42*tap+.3*wave,
      Math.sin(breath)*.27+.66*walking*Math.sin(TAU*cycle-1.15)+sway*3.5)
    const lean=.011*Math.sin(breath)+.013*focus
    const weight=(1-walking)*Math.sin(breath*.44)
    const brace=opts.brake??0
    const height = hip.position.y
    const plant=stairs?Math.sin(clamp((stairs.progress+.62)/1.18,0,1)*TAU):0
    const bob=(motion[1]-.028)*walking
    offset.set(motion[0]*walking+.017*weight*(1-sit)-.036*plant-.027*prepare,
      lerp(-.021+bob-sole-.036*bow,.573-height,sit)+Math.sin(breath)*.003,
      .031*prepare-.055*bow)
    // Settle the hips onto the planted leg before lifting the trailing heel.
    // The shortest character must still reach the street from the doorway.
    if(stairs) {
      let lowerBy=0
      for(let i=0;i<2;i++) {
        const foot=stairFoot(stepPose,stairs.progress,i,stairs.up),leg=legs[i]
        const vertical=leg.a.position.y+offset.y-leg.c.position.y+sole-foot.height
        const reach=leg.u+leg.v-.008
        const slack=Math.sqrt(Math.max(0,reach*reach-foot.forward*foot.forward))
        lowerBy=Math.max(lowerBy,(vertical-slack)*foot.mix)
      }
      offset.y-=Math.min(.093,lowerBy)*(stairs.up?1:smoothstep(stairs.progress,.06,.51))
    }
    const bike=opts.scooter
    if (bike) offset.set(-hip.position.x+(bike.cycle?.013*Math.sin(bike.phase):0),
      (bike.cycle?.948:.89)-height+.003*Math.sin(breath),(bike.cycle?-.185:-.15)-hip.position.z+.009*brace)
    hip.bone.position.copy(hip.position).add(offset).applyMatrix4(inv)
    torsoQ.setFromAxisAngle(Y,motion[2]*walking+glance*.21+.027*focus-.115*prepare+.085*tap+twist)
      .multiply(neckQ.setFromAxisAngle(X,.041+.047*walking+.078*prepare+.089*tap+.12*drive+sway+lean*.54+.274*bow+(bike?(bike.cycle?.35:.206)+brace*.064:0)))
      .multiply(upperQ.setFromAxisAngle(Z,motion[3]*walking+lean+(opts.bank||0)+.051*plant+.043*prepare+.048*wave))
    aim(spine,identity,torsoQ)
    // One rig parents its chest to the pelvis instead of the lower spine.
    // Rotate its shoulders around the same waist pivot as the other riders.
    if (chestInv) {
      aim(chest,identity,torsoQ)
      chest.bone.position.copy(chest.position).sub(spine.position)
        .applyQuaternion(torsoQ).add(spine.position).applyMatrix4(chestInv)
    }
    neckQ.setFromAxisAngle(Y,glance+twist*1.77+(bike?.109:.071)*Math.sin(.67*breath)+focus*.079*(1-tap))
      .multiply(upperQ.setFromAxisAngle(X,(bike?-.021+.085*brace:.025)+tap*.143+.034*Math.sin(breath)+sway*.42-.033*walking+.148*prepare+lookDown+.105*bow))
      .multiply(upperQ.setFromAxisAngle(Z,motion[3]*.44*walking+.027*Math.cos(.69*breath)+.048*prepare-.037*wave))
    aim(neck,torsoQ,neckQ)
    armShift.copy(spine.position).applyQuaternion(torsoQ).negate().add(spine.position).add(offset)
    const carrying=opts.fareCard
    if(card) palm.visible=card.visible=!!carrying
    if(carrying&&!card){
      dressed=dressPassenger(mesh,concealed(concealed(full,sleeve),leftCuff),profile)
      card=fareGrip(id,profile?.tone)
      palm=leftHand(id,profile?.tone)
      root.add(card,palm)
    }
    mesh.geometry=carrying ? dressed : opts.car ? concealed(full) : full
    // The impact solver only needs a recent pose within reach of the bus.
    const track=opts.actor && !opts.car && !(opts.range2>18**2) &&
      (opts.actor.bones??={points:[],previous:[]})
    if(track) {
      track.dt=time-(track.time??time)
      track.time=time
      capture(track,0,anchor.copy(hip.position).add(offset))
      reach.copy(neck.position).applyQuaternion(torsoQ).add(armShift)
      capture(track,1,reach)
      capture(track,2,anchor.copy(joints.Head.position).sub(neck.position).setLength(.16)
        .applyQuaternion(neckQ).add(reach))
    }
    for (let i=0;i<2;i++) {
      const sign=i===0 ? 1 : -1
      const leg=legs[i],arm=arms[i]
      const j=4+6*i
      // The recorded heel, toe angle and shoulder phase are independent.
      // Avoid negative ankle height from the small floor slope in the take.
      let forward=motion[j]*period*walking
      let roll=clamp(motion[j+2],-.335,.85)*walking
      let lift=Math.max(0,motion[j+1]*.86,roll*.114,-roll*.057)*walking
      if(stairs) {
        const step=stairFoot(stepPose,stairs.progress,i,stairs.up)
        forward=lerp(forward,step.forward,step.mix)
        lift=lerp(lift,step.height,step.mix)
        roll=lerp(roll,step.pitch,step.mix)
      }
      point.copy(leg.a.position).add(offset)
      target.set(sign*(.092+.023*sit-.014*walking),leg.c.position.y-sole+lift,
        lerp(forward+sign*.065*prepare,.36,sit))
      if (bike) {
        const foot=leg.c.position.y-sole
        if(bike.cycle) {
          target.set(sign*.114,.313+foot-sign*.143*Math.sin(bike.phase),
            -.065-sign*.143*Math.cos(bike.phase))
          roll=.19*sign*Math.cos(bike.phase)
        } else target.set(sign*(bike.moto?.19:.13),.322+foot,bike.moto?.058:.132)
      }
      const legLength=solve(leg,point,target,sign*(bike?.17:.046),0,1,identity)
      if(track) limbSample(track,3+i*6,point,leg,legLength)
      footQ.setFromAxisAngle(X,roll).multiply(upperQ.setFromAxisAngle(Y,sign*(.069+.055*sit)))
      aim(leg.c,lowerQ,footQ)
      point.copy(arm.a.position).applyQuaternion(torsoQ).add(armShift)
      const length=arm.u+arm.v
      const wristDrop=(motion[j+4]+.468)*walking
      target.set(sign*(.234+lean*.57)+.016*swing+walking*(motion[j+3]-.04*sign)*.54,
        point.y-length+.023+wristDrop+.008*Math.sin(breath+sign),
        lerp(.052,motion[j+5]+.06,walking)+.016*Math.sin(1.37*breath+sign)+.072*bow)
      target.lerp(anchor.set(sign*.146,.704,.22),sit)
      if (drive) target.lerp(anchor.set(sign*.216,.68,.573),drive)
      if (i===0 && carrying) {
        if(id===0)target.x+=.063*(1-sit)
        if(hold)target.lerp(anchor.set(.22,1.493,.05),hold)
      }
      if (i===1 && reader) {
        fareTarget(target,point,reader,root.position,yaw,prepare,tap,scale)
      } else if(i===1 && tap) target.lerp(anchor.set(-.401,1.06,.31),tap)
      if (bike) target.set(sign*bike.grip,1.065,.346)
      const present=i===1&&reader
      const pole=present&&reader.rear?tap:0
      const distance=solve(arm,point,target,lerp(sign*(bike?.57:present?.26+.19*prepare:.13+.5*tap),.44,pole),
        present?-.61:-.55,lerp(-1,.62,pole),torsoQ)
      if(i===0 && carrying) {
        if(hail) {
          raiseArm(upper,lower,hail)
          upperQ.setFromUnitVectors(arm.top,upper)
          // Flex from the shoulder's frame. A direct rotation from the
          // hanging bind pose becomes ambiguous as the forearm turns up.
          anchor.copy(arm.bottom).applyQuaternion(upperQ)
          neckQ.setFromUnitVectors(anchor,lower).multiply(upperQ)
          lowerQ.setFromUnitVectors(arm.bottom,lower).slerp(neckQ,smoothstep(wave,0,.52))
          aim(arm.a,torsoQ,upperQ)
          aim(arm.b,upperQ,lowerQ)
          aim(arm.c,lowerQ,lowerQ)
        }
        poseLeft(palm,point,arm,upper,lower,hail,hold)
      }
      if(track) limbSample(track,6+i*6,point,arm,distance)
      if(i===1&&carrying)poseGrip(card,lower,reach,point,distance,scale,prepare,tap,reader)
    }
  }
  return {root,mesh,pose,coverage,get grip(){return card},get palm(){return palm}}
}

// Shared geometry per outfit and one texture per source, independent skeletons per
// visible instance. Retain these across viewpoints and consecutive shifts.
export function createCommuters(scene,bus) {
  const pool=Array.from({length:names.length*3},()=>({source:null,available:[]}))
  const loader=new GLTFLoader()
  const active=[],retained=new Map(),wardrobe=new Map()
  const ready=typeof document==='undefined'?Promise.resolve():Promise.all([
    loadPortraits(),
    ...names.map(async (name,id)=>{
      // An unavailable scan stays on the same procedural fallback throughout.
      const gltf=await loader.loadAsync('./riders/'+name+'.glb').catch(error=>{
        console.warn('Unavailable commuter model',name,error)
      })
      if(!gltf)return
      const source=gltf.scene
      let skin
      source.traverse(o=>{if(o.isSkinnedMesh) skin=o})
      skin.geometry.setAttribute('tailoring',new T.BufferAttribute(
        new Uint8Array(4*skin.geometry.attributes.position.count),4,true))
      pool[id].source=source
      pool[id].skin=skin
      const make=riding=>{
        const model=clone(source)
        model.traverse(o=>{
          if(o.isSkinnedMesh) o.geometry=tailoredMesh(skin,id,riding)
        })
        pool[id+(riding?2:1)*names.length].source=model
      }
      make(false)
      if([1,3,6].includes(id)) make(true)
    })
  ])
  let low=false
  function begin(compact=false) {
    low=compact
    for(const rig of active) {
      rig.root.visible=false
      if(!rig.actor)rig.slot.available.push(rig)
    }
    active.length=0
  }
  // Keep each actor's skeleton and motion history across changes in draw
  // order, including a rider separating from a bike. Reuse only off stage.
  function end() {
    for(const [actor,rig] of retained) {
      if(rig.root.visible)continue
      retained.delete(actor)
      // Three still traverses the bones of invisible children on matrix
      // updates. Leave pooled rigs detached until their next appearance.
      rig.root.removeFromParent()
      rig.actor=null
      rig.slot.available.push(rig)
    }
  }
  function actorModel(id) {
    for(const [actor,{mesh}] of retained) {
      if((actor.walkerId??actor.id)===id)return {
        rig:mesh.skeleton.uuid,mesh:mesh.uuid,geometry:mesh.geometry.uuid,skin:mesh.material.uuid
      }
    }
  }
  function show(time,variant,x,y,z,yaw,pose) {
    const id = pose.cycle ? 6 : pose.scooter ? [6,3,1][variant%3] : pose.drive ? 3 : ids[variant]??variant%names.length
    const helmet=!!pose.scooter&&!pose.cycle
    // Drivers seen through a car window use the base scan. Everyone on foot,
    // on the bus or on a bicycle keeps the same tailored scan at every range.
    let slot=pool[id+(helmet?2:pose.car?0:1)*names.length]
    if (!slot.source) return false
    const profile=pose.ticket?.profile??pose.actor?.profile
    if(profile) {
      if(!wardrobe.has(profile))wardrobe.set(profile,{source:slot.source,available:[]})
      slot=wardrobe.get(profile)
    }
    const actor=pose.actor??pose.ticket
    const rig=retained.get(actor)??slot.available.pop()??createCommuterRig(slot.source,id,helmet,profile)
    const reassigned=rig.actor!==actor
    if(reassigned)rig.mesh.userData.newPose=true
    rig.slot=slot
    rig.actor=actor
    rig.coverage.value=actor?.coverage??1
    if(actor)retained.set(actor,rig)
    active.push(rig)
    const {root}=rig
    const parent=pose.local?bus:scene
    if (root.parent!==parent) parent.add(root)
    root.visible=true
    root.scale.setScalar(pose.car?.889:actor?.heightScale??1)
    root.position.set(x,y,z)
    root.rotation.set(0,yaw+Math.PI,0,'YXZ')
    if(pose.scooter) {
      root.rotation.set(pose.scooter.pitch,yaw,pose.scooter.roll,'YXZ')
      root.rotateY(Math.PI)
    }
    // Positions are continuous. Stagger only the distant limb solves, using
    // the same skinned mesh, materials and recorded stride at every range.
    const compact=low && !!pose.actor && !pose.car
    const cadence=compact && pose.range2>22**2?15:pose.range2>65**2?20:pose.range2>37**2?30:0
    const tick=cadence?Math.floor(time*cadence+(actor.phase??0)):null
    if(!cadence || reassigned || rig.compact!==compact || rig.tick!==tick || rig.cadence!==cadence){
      rig.pose(time,pose,x,y,z,yaw)
      if(compact) {
        const source=pool[id]
        rig.mesh.geometry=helmet?(source.helmet??=compactRider(source.skin,id)):source.skin.geometry
      }
      rig.compact=compact
      rig.cadence=cadence
      rig.tick=tick
    }
    return true
  }
  return {ready,begin,show,end,actorModel}
}
