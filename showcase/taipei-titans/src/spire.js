import {actuators} from './actuators.js'
// 101 / 天穹巨神. Local +Z forward. The animation never exchanges model data:
// every leaf has a tower-space berth, an FK socket, and a timed latch travel.
import * as T from 'three'
import {Forge,alloy,steel,black,iron,jade,gold,silver,bronze,red,flux,white} from './spire-metal.js'
import {curtain,coin,shoe,leg,waist,breast,helm,arm,fist,edge,skid} from './spire-parts.js'
const {min,max,sin,cos,PI,sqrt}=Math,Q=PI/2, TAU=2*PI
const V=T.Vector3,Quat=T.Quaternion,M=T.Matrix4,sides=[-1,1],one=new V(1,1,1)
function node(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 const n=new T.Group()
 if(parent)parent.add(n)
 n.position.set(x,y,z);n.rotation.set(rx,ry,rz,'YXZ')
 return n
}
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const range=(x,a,b)=>ease((x-a)/(b-a))
const mix=(x,y,t)=>x+(y-x)*t
function polar(face,x,y,z,rx=0,rz=0){
 const a=face*Q
 return [cos(a)*x+sin(a)*z,y,-sin(a)*x+cos(a)*z,rx,a,rz]
}
export function createSpire(){
 const root=node(),rig=node(),pelvis=node(rig),chest=node(pelvis,0,2.54,0),helmPivot=node(chest,0,1.836,.185)
 root.name='TAIPEI 101 • 天穹巨神'
 const link={},batches=new Map(),hydraulics=new Map()
 const paint=alloy()
 // A socket in the unrendered kinematic hierarchy drives one rigid instance.
 function mount(key,build,parent,at,home,t0,t1,via=[0,0,0],roll=0){
   const socket=node(parent,...at)
   let batch=batches.get(key)
   if(!batch){batch={build,parts:[]};batches.set(key,batch)}
   const [x,y,z,rx=0,ry=0,rz=0]=home
   const item={socket,origin:new V(x,y,z),axis:new Quat().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),
    t0,t1,spline:new V(...via),roll}
   batch.parts.push(item)
   return item
 }
 function anchor(item,...offset){
  const target=node(root)
  target.matrixAutoUpdate=false
  item.anchors??=[]
  item.anchors.push([target,new M().makeTranslation(...offset)])
  return target
 }
 function ram(type,base,baseOffset,end,endOffset,count,radius,length){
  if(!hydraulics.has(type))hydraulics.set(type,{count,radius,length,rods:[],stages:[]})
  base.pose??=new M();end.pose??=new M()
  hydraulics.get(type).rods.push({base,end,a:new V(...baseOffset),b:new V(...endOffset)})
 }
 mount('axial bearing',waist,pelvis,[],[0,4.86,0],.08,.51)
 const bridge=mount('damper housing',breast,chest,[],[0,7.82,0],.13,.61)
 const core=anchor(bridge,0,.024,1.17)
 const helmet=mount('crown',helm,helmPivot,[],[0,20.92,0],.36,.79,[0,.64,0],-.16)
 const head=anchor(helmet,0,.04,.36)
 ram('axial hoist',bridge,[0,-.56,-.17],helmet,[0,-.195,-.111],9,.437,1.825)
 for(const s of sides)ram('return guide',bridge,[s*.565,-.57,-.372],helmet,[s*.362,-.279,-.232],9,.172,1.82)
 // Recessed antenna sections slide concentrically into the crown.
 for(let j=0;j<3;j++){
  const r=[.223,.134,.064][j],h=[1.51,1.68,1.63][j],base=[21.96,23.13,23.77][j]
  mount('antenna '+j,f=>{
    f.tube(0,h*.5,0,r,h,steel,10,r*.75)
    for(let k=0;k<5;k++)f.tube(0,(.1+.19*k)*h,0,r*(1.12-.035*k),.067,k===4?gold:iron,10)
    f.tube(0,h-.018,0,r*.85,.04,j===2?red:flux,10)
  },helmPivot,[0,-.012+.16*j,-.408],[0,base,0],.36,.79,[0,.641,0])
 }
 const lines=actuators(root,false)
 let tip
 for(const s of sides){
  const thigh=node(rig),shin=node(rig),foot=node(rig)
  const shoulder=node(chest,s*1.88,.295,-.084),elbow=node(shoulder,0,-1.54,0),wrist=node(elbow,0,-1.65,0)
  const wing=node(chest,s*1.09,.027,-1.065)
  const toe=mount('shoe '+s,f=>shoe(f,s),foot,[],[s*.698,.48,0],.09,.421,[s*.145,.248,0])
  const femur=mount('femur '+s,f=>leg(f,s,false),thigh,[],[s*.692,4.811,0],.09,.48,[s*.15,.27,0])
  const lower=mount('shin '+s,f=>leg(f,s,true),shin,[],[s*.689,2.709,0],.09,.45,[s*.132,.24,0])
  const clavicle=mount('clavicle '+s,f=>arm(f,s,false),shoulder,[],[s*.483,14.172,0],.225,.662,[s*1.65,.762,-.42],-s*.8)
  const radius=mount('ulna '+s,f=>arm(f,s,true),elbow,[],[s*.488,12.632,0],.214,.677,[s*1.77,.603,-.593],-s*.67)
  mount('forearm latch '+s,f=>skid(f,s,true),elbow,[s*.595,-.672,-.021,-.191,s*Q],[s*1.027,13.595,0,0,s*Q],.204,.697,[s*2.332,.671,-.285],-s*.371)
  mount('shin latch '+s,f=>skid(f,s,false),shin,[s*.789,-.914,-.15,-.251,s*Q],[s*.929,6.528,0,0,s*Q],.088,.462,[s*1.811,.349,.228],s*.137)
  mount('calf latch '+s,f=>skid(f,s,false),thigh,[s*.769,-.91,-.083,-.343,s*Q],[s*.929,8.213,0,0,s*Q],.131,.533,[s*1.721,.393,-.039],s*.113)
  const glove=mount('hand '+s,f=>fist(f,s),wrist,[],[s*.731,10.982,0],.2,.681,[s*1.93,.351,-.795],-s*.591)
  lines.pin(clavicle,[s*.612,-.415,-.24],radius,[s*.641,-.658,-.353],s,.088,.966,.483)
  lines.pin(clavicle,[s*.608,-.458,.19],radius,[s*.601,-.552,.22],s,.075,.718,.228)
  lines.pin(femur,[s*.617,-.846,-.38],lower,[s*.679,-.623,-.434],s,.103,.957,.28)
  lines.pin(femur,[s*.582,-1.069,.265],lower,[s*.664,-.666,.312],s,.094,.971,.283)
  lines.pin(lower,[s*.403,-.838,-.514],toe,[s*.371,.077,-.546],s,.085,.619,.256)
  lines.pin(bridge,[s*.415,1.018,.451],helmet,[s*.42,-.131,.29],s,.065,.48,.156)
  const blade=node(wrist,0,-.257,0)
  if(s===-1){
    const bladeUnit=mount('honed edge',edge,blade,[],[-.731,10.731,0],.20,.681,[-1.93,.351,-.795],.24)
    bladeUnit.axis.setFromEuler(new T.Euler(-Q,0,0))
    tip=anchor(bladeUnit,0,0,4.46)
  }
  ram('lateral lift',bridge,[s*.883,.48,-.294],clavicle,[-s*.235,.067,-.263],6,.247,1.266)
  ram('lateral lift',bridge,[s*.87,.331,.265],clavicle,[-s*.319,.119,.256],6,.247,1.266)
  link[s]={thigh,shin,foot,shoulder,elbow,wrist,wing,blade,clavicle,hand:anchor(glove,0,-.179,.384),sole:anchor(toe,0,-.48,0)}
 }
 // Four-face geometry index maps a face leaf to side and final quadrant.
 const bay=(fn)=>{
  for(let face=0;face<4;face++)for(const half of sides){
   const s=face===0?half:face===2?-half:face===1?1:-1
   const q=face===0?0:face===2?2:half*s<0?1:3
   fn(face,half,s,q,link[s])
  }
 }
 // Low tapered podium. Road-level plinth folds in to make articulated boots.
 let y=0,w=2.073
 for(const [row,h] of [1.121,1.54,1.447,1.492].entries()){
  const W=w-.177
  bay((face,half,s,q,b)=>{
    const side=s*Q
    let at,bone
    if(row===0){
      bone=b.foot
      at=[[0,.13,.227,-1.62,side],[s*.587,.148,.234,-.162,side],[0,.046,.18,-1.57,-side],[-s*.461,.223,.128,-.326,-side]][q]
    }else if(row===1){
      bone=b.shin
      at=[[s*.143,-.909,.459,.088,s*.228],[s*.557,-.883,-.074,-.104,side],[0,-.96,-.424,-.096,PI],[-s*.481,-.692,-.235,-.085,-side]][q]
    }else if(row===2){
      bone=b.thigh
      at=[[s*.031,-.824,.387,.048,s*.164],[s*.455,-.986,.016,.044,side],[0,-.891,-.36,.078,PI],[-s*.417,-.876,-.032,.114,-side]][q]
    }else{
      bone=chest
      at=[[s*.707,.076,.769,-.128,s*.113,s*.228],[s*1.078,.017,-.1,-.083,side],[s*.695,.114,-1.017,.101,PI], [s*.987,-.246,-.195,-.122,side]][q]
    }
    const r=w
    mount('pedestal'+row+half,f=>curtain(f,r,W,h,half,Math.round(h*4.71),false),
     bone,at,polar(face,half*r/2,y+h*.5,r),.054+row*.025,.397+row*.068,[s*.288,row===0?.517:.215,q===2?-.371:.241],s*.117)
  })
  w=W;y+=h
 }
 for(let face=0;face<4;face++){
  const s=face===1?1:-1
  const medallion=mount('ancient coin',f=>coin(f,.618),face%2?link[s].shoulder:chest,
   face%2?[s*1.016,.277,.033,0,s*Q]:face===0?[0,.01,1.083]:[0,.162,-1.336,0,PI],
   polar(face,0,4.943,1.537),.099,face%2?.702:.603,face%2?[s*1.83,.48,0]:[0,.16,face===0?.813:-.489])
  if(face%2)ram('shield guide',bridge,[s*.919,.012,-.05],medallion,[0,0,-.048],4,.154,1.031)
 }
 const tierH=1.777
 for(let k=0;k<8;k++){
  bay((face,half,s,q,b)=>{
   const side=s*Q
   const owner=[b.shin,b.thigh,pelvis,chest,b.elbow,b.shoulder,b.wing,b.wing][k]
   const sockets=[
    [[s*.135,-1.094,.468,.156,s*.361],[s*.663,-.865,-.134,-.118,side],[s*.183,-.817,-.665,.102,PI],[-s*.443,-.984,-.023,.105,-side]],
    [[s*.204,-.946,.381,.114,s*.312],[s*.598,-.792,-.025,-.208,side],[0,-.885,-.491,.036,PI],[-s*.401,-.932,-.026,.065,-side]],
    [[s*.825,-.247,.67,.21,s*.312,s*.197],[s*1.189,-.11,-.049,.232,side],[s*.758,-.318,-.648,.234,PI,-s*.107], [s*1.047,.653,-.06,-.111,side]],
    [[s*1.211,.213,.621,-.085,s*.734,s*.329],[s*1.357,.096,-.395,-.052,side],[s*.822,.054,-1.169,.065,PI], [s*.868,-.27,-.893,.116,s*2.553,s*.247]],
    [[s*.051,-.808,.399,-.153,s*.319],[s*.531,-.652,-.008,-.065,side],[s*.035,-.705,-.55,-.098,PI],[-s*.491,-.72,-.045,-.108,-side]],
    [[s*.383,.165,.401,.143,s*.32,s*.443],[s*.873,.146,-.232,-.338,side], [s*.242,.232,-.651,-.234,PI,-s*.31],[s*.319,.697,-.026,-1.21,s*.132,s*.129]],
    [[s*.217,.322,.243,.028,s*.554],[s*.514,.335,-.21,-.084,side],[s*.142,.234,-.594,-.185,PI],[-s*.336,.292,-.068,-.057,-side]],
    [[s*.215,1.69,.153,.094,s*.328],[s*.503,1.62,-.368,-.15,side], [s*.136,1.62,-.704,-.262,PI],[-s*.326,1.693,-.19,-.14,-side]]
   ]
   const begin=[.095,.146,.168,.193,.215,.233,.28,.31][k]
   const end=[.45,.518,.551,.614,.684,.69,.724,.762][k]
   const via=[[s*1.514,.332,.266],[s*1.422,.315,-.279],[s*.787,.441,-.521],[s*.691,.52,.05],[s*2.021,.511,-.327],[s*1.986,.711,-.4],[s*1.243,.641,-1.094],[s*1.17,.768,-1.452]][k]
   if(q===0)via[2]+=.81
   if(q===2)via[2]-=.82
   mount('eight-storey leaf '+half,f=>curtain(f,1.265,1.514,tierH,half),
    owner,sockets[k][q],polar(face,half*1.265/2,5.6+(k+.5)*tierH,1.265),begin+q*.007,end+q*.003,via,s*(k<4?.117:-.23))
  })
  // Eight diaphragm trusses fold down the central elevator guide to the dorsal pack.
  mount('diaphragm',f=>{
   f.box(0,0,0,2.456,.181,2.456,[iron,steel],.26)
   f.box(0,.1,0,2.234,.102,2.234,[black,gold],.23)
   for(let a=0;a<4;a++)f.local(0,.123,0,0,a*Q,0,()=>{
    f.rod([-.91,0,1.032],[.91,0,1.032],.033,silver,4)
    f.box(0,-.103,1.245,1.492,.033,.022,flux)
   })
  },chest,[0,-.607+k*.193,-.315,0,0,0],[0,5.6+tierH*k,0],.118+k*.03,.565+k*.024,[0,.412,-.744],.165)
 }
 // Upper observation decks cleave into paired rear nacelles.
 bay((face,half,s,q,b)=>{
  const at=[[s*.021,.921,.036,0,s*.07],[s*.412,.913,-.043,.045,s*Q],[s*.069,.918,-.486,-.059,PI],[-s*.279,.926,-.08,.059,-s*Q]][q]
  mount('observatory '+half,f=>curtain(f,.914,.834,2.426,half,11,false),
   b.wing,at,polar(face,half*.457,21.029,.914),.321,.754,[s*.838,.681,-1.18],-.242*s)
 })
 mount('spire crown',f=>{
  f.box(0,0,0,1.753,.174,1.753,[iron,bronze],.226,.854)
  f.box(0,.12,0,1.071,.167,1.071,[jade,steel],.135,.765)
 },chest,[0,.894,-.515],[0,22.232,0],.369,.788,[0,.664,-1.281])
 // Dorsal hinge beams carry the shutter packs even before the arms attach.
 for(const s of sides){
  const hinge=mount('shutter axle',f=>{
   f.tube(0,.86,-.11,.314,2.771,iron,10)
   // Louvered exhaust cap closes the dorsal tower and feeds the back ducts.
   f.box(s*.093,2.395,-.218,1.074,.296,.824,[iron,steel],.176,.946)
   f.box(s*.093,2.557,-.219,.961,.114,.748,[black,bronze],.097)
   for(let k=0;k<8;k++){
     const x=s*(.114+(k-3.5)*.102)
     f.box(x,2.626,-.217,.043,.051,.567,k===1?bronze:steel,.012)
   }
   for(let j=0;j<9;j++)f.tube(0,j*.286-.334,-.11,.356,.073,j%2?steel:bronze,10)
   f.tube(0,-.634,-.11,.289,.244,steel,10,.355,.217)
   f.tube(0,-.697,-.11,.215,.077,flux,10)
  },link[s].wing,[],[s*.651,16.731,-.491],.28,.74,[s*1.205,.705,-1.156],-.246*s)
  ram('dorsal jack',bridge,[s*.764,.153,-.724],hinge,[0,.193,-.128],7,.232,1.564)
 }
 // Every hydraulic stage has a constant length and a successively smaller bore.
 // Only the insertion depth changes, from the tower to the locked fighting pose.
 const pump=lines.seal()
 let pistonCount=0
 for(const h of hydraulics.values()){
  for(let k=0;k<h.count;k++){
   const r=h.radius*(1-.674*k/(h.count-1))
   h.stages.push(new V(r,h.length,r))
  }
  pistonCount+=h.count*h.rods.length
 }
 // All cylinders share a lathed profile. Their bore and stock lengths are
 // immutable instance data. The animation changes only position and axis.
 const lathe=new Forge()
 lathe.tube(0,0,0,1,1,steel,8,1,.923)
 lathe.tube(0,.424,0,1.096,.112,iron,8,1.062,.94)
 lathe.tube(0,.434,0,1.106,.033,gold,8,1.103,.953)
 for(let i=0;i<3;i++)lathe.local(0,0,0,0,i*TAU/3,0,()=>{
  lathe.box(0,.024,1,.268,.642,.069,black)
  lathe.box(0,.029,1.045,.081,.584,.035,flux)
 })
 const pistonBank=new T.InstancedMesh(lathe.bake(),paint.mat,pistonCount)
 pistonBank.name='axial, scapular and return rams';pistonBank.frustumCulled=false;pistonBank.receiveShadow=true
 pistonBank.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(pistonBank)
 for(const [name,b] of batches){
  const f=new Forge();b.build(f)
  const mesh=new T.InstancedMesh(f.bake(),paint.mat,b.parts.length)
  mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name=name;root.add(mesh);b.mesh=mesh
 }
 const v=new V(),q=new Quat(),a=new Quat(),temp=new V(),m=new M(),Z=new V(0,0,1),Y=new V(0,1,0),delta=new V(),center=new V()
 // Preserve momentum through cancels, interruptions and a forced knockdown.
 // Cross-fade local joints, never the rendered mesh. Isolated key poses and
 // scrubs bypass the transition if the new animation is already in progress.
 const poseNodes=[pelvis,chest,helmPivot]
 for(const l of Object.values(link))poseNodes.push(l.foot,l.shin,l.thigh,l.shoulder,l.elbow,l.wrist,l.wing)
 const exitPose=poseNodes.map(()=>({position:new V(),rotation:new Quat()}))
 let previous='',cross=1
 function update(s){
  const t=s.transform??1
  if(previous!==s.action){
   cross=previous&&t===1&&s.phase<.18&&s.dt>0?0:1
   if(cross===0)poseNodes.forEach((joint,i)=>{
    exitPose[i].position.copy(joint.position)
    exitPose[i].rotation.copy(joint.quaternion)
   })
   previous=s.action
  }
  pose(s,pelvis,chest,helmPivot,link)
  if(cross<1){
   cross=min(1,cross+(s.dt??.016)/(s.action==='loss'||s.action==='win'?.172:.103))
   const value=1-ease(cross)
   poseNodes.forEach((joint,i)=>{
    joint.position.lerp(exitPose[i].position,value)
    joint.quaternion.slerp(exitPose[i].rotation,value)
   })
  }
  if(s.feet&&t===1){
   // Solve after blending, using absolute contacts, including on interruptions.
   for(const i of sides){
    const g=s.feet[i],l=link[i]
    l.foot.position.set(g.x,.48+g.lift,g.z)
    l.foot.rotation.set(-.22*g.lift,g.yaw+i*.134-.109,0,'YXZ')
    A.set(i*.646,0,.001).applyQuaternion(pelvis.quaternion).add(pelvis.position)
    const reach=4.314**2-(A.x-g.x)**2-(A.z-g.z)**2
    pelvis.position.y-=max(0,A.y-.48-g.lift-sqrt(max(6.5,reach)))
   }
   for(const i of sides){
    const l=link[i]
    A.set(i*.646,0,.001).applyQuaternion(pelvis.quaternion).add(pelvis.position)
    H.set(i*.231,0,1).applyQuaternion(pelvis.quaternion)
    legIK(l,A,l.foot.position,H)
   }
  }
  rig.updateMatrixWorld(true)
  const live=.92+.29*(s.charge??0)+.085*sin((s.time??0)*4.5)
  paint.glow.value=(.57+range(t,.056,.231)*.43)*live+(s.action==='ult'?1.31*sin(s.phase*PI):0)
  paint.damage.value=1-(s.hp??1)
  for(const batch of batches.values()){
   let i=0
   for(const item of batch.parts){
    const u=range(t,item.t0,item.t1)
    if(u===1)m.copy(item.socket.matrixWorld)
    else{
     item.socket.matrixWorld.decompose(v,q,temp)
     const swing=4*u*(1-u)
     v.lerp(item.origin,1-u).addScaledVector(item.spline,swing)
     q.slerp(item.axis,1-u)
     if(item.roll)q.multiply(a.setFromAxisAngle(Z,item.roll*swing))
     m.compose(v,q,one)
    }
    batch.mesh.setMatrixAt(i++,m)
    if(item.pose)item.pose.copy(m)
    if(item.anchors)for(const [target,mat] of item.anchors){target.matrix.multiplyMatrices(m,mat);target.matrixWorldNeedsUpdate=true}
   }
   batch.mesh.instanceMatrix.needsUpdate=true
  }
  let piston=0
  for(const h of hydraulics.values()){
   for(const rod of h.rods){
    v.copy(rod.a).applyMatrix4(rod.base.pose)
    temp.copy(rod.b).applyMatrix4(rod.end.pose)
    delta.subVectors(temp,v)
    const span=delta.length()
    delta.normalize();q.setFromUnitVectors(Y,delta)
    for(let k=0;k<h.count;k++){
     const along=span*.5+(k/(h.count-1)-.5)*max(.049,span-h.length)
     center.copy(v).addScaledVector(delta,along)
     m.compose(center,q,h.stages[k])
     pistonBank.setMatrixAt(piston++,m)
    }
   }
  }
  pistonBank.instanceMatrix.needsUpdate=true
  pump(range(t,.265,.847))
 }
 update({transform:0,time:0,action:'idle',phase:0})
 return {root,update,handL:link[1].hand,handR:link[-1].hand,core,head,footL:link[1].sole,footR:link[-1].sole,tip}
}
// Full two-link solution per leg. The sole and pelvis are independent, so squat,
// recoil, changing torso height and attack weight shifts do not drag both feet.
const A=new V(),B=new V(),C=new V(),D=new V(),E=new V(),F=new V(),G=new V(),H=new V(),frame=new M()
function orient(bone,origin,end,bend){
 E.subVectors(origin,end).normalize()
 F.crossVectors(E,bend).normalize()
 G.crossVectors(F,E).normalize()
 bone.position.copy(origin)
 bone.quaternion.setFromRotationMatrix(frame.makeBasis(F,E,G))
}
function legIK(l,hip,foot,bend){
 const d=B.subVectors(foot,hip),n=min(4.348,d.length())
 d.normalize()
 const along=(n*n+2.12**2-2.23**2)/(2*n)
 bend.addScaledVector(d,-d.dot(bend)).normalize()
 C.copy(hip).addScaledVector(d,along).addScaledVector(bend,sqrt(max(.001,2.12**2-along**2)))
 orient(l.thigh,hip,C,bend)
 orient(l.shin,C,foot,bend)
}
const wristQ=new Quat(),wristR=new Quat(),wristE=new T.Euler()
function pose(s,pelvis,chest,head,links){
 const p=s.phase??0,a=s.action,time=s.time??0,t=s.transform??1,walk=s.walk??0
 const active=range(t,.762,.965)
 const mood=sin(time*1.392),gait=s.speed??0,sidestep=s.strafe??0
 const stride=min(1,Math.hypot(gait,sidestep))
 const hammer=a==='heavy'||a==='ult'
 const wind=range(p,0,.246)*(1-range(p,hammer?.31:.254,.447))
 const strike=range(p,hammer?.299:.253,.454)*(1-range(p,.575,.982))
 const follow=range(p,.445,.596)*(1-range(p,.619,.964))
 const drive=range(p,.203,.415)*(1-range(p,.56,.957))
 const load=range(p,.019,.167)*(1-range(p,.174,.343))
 const braking=range(p,.421,.537)*(1-range(p,.553,.836))
 const movingArm=a.startsWith('light')||hammer||a==='special1'||a==='special2'
 const shock=s.shock||0,stagger=s.stagger||0
 const punch=range(p,.25,.457)*(1-range(p,.678,.995))
 // The waist is caught first. Shoulders roll over the grip, knees trail,
 // then a short chassis rebound replaces the usual standing fall.
 const carry=s.held?sin(PI*p):0
 const rollOver=.598*range(p,.016,.589)+.402*range(p,.583,.985)
 const fall=s.held?rollOver:s.slammed?1:a==='down'||a==='loss'?range(p,.01,.576):a==='rise'?1-range(p,.016,.967):0
 const recoil=s.slammed?.155*sin(PI*range(p,.0,.213)):(a==='down'||a==='loss')?.103*sin(PI*range(p,.558,.785)):0
 const rise=a==='rise'?sin(p*PI):0
 const hit=a==='hit'?range(p,0,.226)*(1-range(p,.28,1)):0
 const guard=a==='guard'?range(p,0,.44):0
 const evade=a==='dodge'?sin(PI*p):0
 const victory=a==='win'?range(p,.12,.61):0
 // Constant angular speed over the three contact beats (.31, .48, .65),
 // with quadratic acceleration in and a long deceleration to the neutral stance.
 const turn=a==='special3'?TAU*(p<.17?max(0,p-.025)**2/(.29*.17):p<.65?(p-.0975)/.17:4-max(0,.905-p)**2/(.51*.17)):0
 const wheel=a==='special3'?range(p,0,.233)*(1-range(p,.729,1)):0
 const spin=turn-.294*wheel
 const open=(1-active)*range(t,.52,.739)
 const land=range(t,.769,.879)*(1-range(t,.885,.996))
 let yaw=-.269+.037*mood,pitch=.14+.014*mood,roll=-.038
 let crouch=.142*stride*(1+.416*cos(walk*2)),side=.045*mood+(s.feet?s.rock:stride*.179*sin(walk))
 let advance=0,swingR=.062,swingL=-.537,foldR=-.781,foldL=-.938,outR=-.183,outL=.211
 if(s.lineup){swingL+=.492;foldL+=.099}
 let swordPitch=.516,swordYaw=-.416,swordRoll=-.14
 switch(a){
  case 'light1':
   yaw+=-.481*wind+.903*strike+.426*follow
   swingR+=.52*wind-1.526*strike-1.012*follow
   outR-=.706*wind+.481*strike
   foldR+=.64*strike
   swingL+=.746*strike
   swordYaw+=-1.328*wind+.272*strike+1.446*follow
   swordPitch+=-1.283*wind-.284*strike+.276*follow
   advance=.383*strike;roll+=.126*strike
   break
  case 'light2':
   yaw+=1.087*wind+.146*strike-.549*follow
   swingR+=-1.04*wind-1.369*strike-.884*follow
   foldR+=.477*strike-.284*wind
   outR+=.475*wind-.641*follow
   swordYaw+=1.72*wind+.881*strike-1.242*follow
   swordPitch+=.048*wind-.599*strike-1.042*follow
   crouch+=.445*wind;roll-=.157*strike
   break
  case 'light3':
   yaw+=-.439*wind+.746*strike
   swingR+=.344*wind-1.146*strike-1.059*follow
   outR-=.718*wind
   foldR+=.647*strike
   crouch+=.667*wind-.123*strike
   pitch+=.203*wind-.217*strike
   swordPitch+=.358*wind-.623*strike-1.172*follow
   swordYaw+=-.934*wind+.494*strike+.665*follow
   advance=.434*strike
   break
  case 'heavy':
  case 'ult': {
   const end=a==='ult'?punch:strike
   yaw+=-.443*wind+.659*end+.207*follow
   swingR+=-2.842*wind-1.37*end+.476*follow
   foldR+=.428*wind+.605*end
   swingL+=-1.047*wind+.278*end
   pitch+=-.316*wind+.419*drive+.159*follow
   outR-=.274*wind
   swordPitch+=-2.369*wind-.46*end+.812*follow
   swordYaw+=.479*wind+.587*end
   crouch+=-.058*wind+.505*drive+.414*braking
   advance=.306*end
   break
  }
  case 'special1':
   crouch+=.605*wind+.672*strike
   yaw+=-.578*wind+.773*strike
   pitch+=.276*wind+.464*strike
   swingR+=.786*wind-2.098*strike
   swingL+=.965*strike
   foldR+=.726*strike
   outR+=.17*strike
   swordPitch+=-.463*wind-.586*strike
   swordYaw+=-.392*wind+.365*strike
   advance=.536*strike
   break
  case 'special2':
   yaw+=.579*wind-.367*punch
   swingL+=.618*wind-1.253*punch
   foldL+=.858*punch
   outL-=.269*punch
   swingR+=.494*punch
   swordYaw-=1.653*punch
   swordPitch-=.271*punch
   pitch+=.179*wind-.09*punch
   crouch+=.363*punch
   break
  case 'special3':
   crouch+=.439*wheel
   yaw+=.401*wheel
   outR-=1.297*wheel
   outL+=.813*wheel
   swingR-=.394*wheel
   foldR+=.681*wheel
   swordYaw+=(-Q+.416)*wheel+spin
   swordPitch+=(-.581+.291*cos(PI*5*p))*wheel
   roll+=.144*wheel*sin(PI*6*p)
   break
 }
 if(movingArm){
  const sign=a==='light2'?-1:1
  // Load the trailing hip first, then pass the turning moment to the chest.
  advance+=-.327*load+.146*drive
  side+=sign*(-.229*load+.184*drive)
  roll+=sign*(.114*load-.132*braking)
  crouch+=(hammer?.432:.183)*load+.104*braking
  foldR-=.308*braking
 }
 crouch+=shock
 pitch+=.29*shock-.73*stagger
 advance-=stagger*.638
 swingL-=.36*stagger
 swingR-=.46*stagger
 pitch+=.184*guard-.396*hit+.331*evade-.099*victory+.211*gait
 yaw+=-.296*guard+.473*hit-.731*evade+.222*victory+.138*stride*sin(walk)
 roll+=-.175*hit+.223*evade-.15*sidestep
 crouch+=.362*guard+.986*evade+.189*hit+.583*land+.777*rise
 swingL+=-.388*guard+.487*hit+.379*evade+.248*victory
 foldL+=-.583*guard-.121*evade
 swingR+=-.636*guard+.665*hit+.624*evade-2.355*victory
 foldR+=-.599*guard+.178*victory
 swordPitch+=-1.726*guard+.384*hit-.503*evade-1.942*victory
 swordYaw+=1.292*guard-1.623*evade+.377*victory
 swordRoll+=-.711*guard+.811*evade
 const h=4.546+.031*mood-crouch
 pelvis.position.set(side*(1-fall),mix(h,1.255,fall)+recoil,mix(advance,-.629,fall))
 const pivot=movingArm?(a==='light2'?-1:1)*(.324*drive-.183*load-.22*braking):0
 const twist=s.twist||0
 pelvis.rotation.set(0,spin+(yaw*.389+pivot+.24*twist)*(1-fall),roll*.225*(1-fall),'YXZ')
 chest.rotation.set(mix(pitch,-1.395,fall),(yaw*.611-.58*pivot+.76*twist)*(1-fall),roll*.762*(1-fall),'YXZ')
 chest.position.set(0,mix(2.55,.52,fall)+recoil*.65,mix(.015,-2.434,fall))
 head.rotation.set(-pitch*.68+.044-.141*victory+.21*fall-.19*stagger,-yaw*.708+.034*sin(time)-twist*.66,-roll*.79,'YXZ')
 for(const i of sides){
  const l=links[i]
  const lift=max(0,sin(walk)*i)*stride
  const fx=i*1.166-cos(walk)*i*sidestep*.995+i*(.295*evade+.166*land)
  const fz=i*.53*(1-stride*.823)-cos(walk)*i*gait*1.093+advance*i*.79
  const ang=spin
  const foot=l.foot.position
  foot.set(cos(ang)*fx+sin(ang)*fz,.48+.414*lift+fall*.285+.021*sin(PI*fall),mix(-sin(ang)*fx+cos(ang)*fz,3.096,fall))
  foot.z-=carry*(.71+.59*i)
  foot.y+=carry*(.61-.362*i)
  l.foot.rotation.set(-.292*carry-.219*lift-.46*fall,ang+i*.134-.109,0,'YXZ')
  A.set(i*.646,0,.001).applyQuaternion(pelvis.quaternion).add(pelvis.position)
  H.set(i*.231,0,1).applyQuaternion(pelvis.quaternion)
  H.y+=3.8*fall
  legIK(l,A,foot,H)
  const swing=mix(i<0?swingR:swingL,.326,fall)
  const spread=mix(i<0?outR:outL,i*.663,fall)+i*.416*carry
  l.shoulder.rotation.set(swing-i*cos(walk)*gait*.414-.046*mood,i*.058,spread+i*.646*open,'ZXY')
  l.elbow.rotation.set(mix(i<0?foldR:foldL,-.411,fall),0,-i*.091,'XYZ')
  l.wing.position.z=-1.065+.339*fall
  l.wing.rotation.set(-.719+.324*stagger-.163*shock-.124*braking*(movingArm?1:0)-.32*open-.211*wheel-.154*evade+.764*fall,0,-i*(.409+.025*mood+.40*open+.24*wheel),'YXZ')
  if(i===-1||a==='special2'){
   // Parallel wrist linkage stabilises the blade and palm during torso rotations.
   wristQ.copy(pelvis.quaternion).multiply(chest.quaternion).multiply(l.shoulder.quaternion).multiply(l.elbow.quaternion).invert()
   wristE.set(i===-1?mix(swordPitch,-.036,fall):0,i===-1?mix(swordYaw,-1.16,fall):0,i===-1?swordRoll:0,'YXZ')
   l.wrist.quaternion.copy(wristQ).multiply(wristR.setFromEuler(wristE))
  }else l.wrist.rotation.set(.139,0,-.072)
 }
}
