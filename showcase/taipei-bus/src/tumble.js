// Scooter, bicycle and pedestrian impacts. World coordinates are metres. The
// chassis is a rigid body with contact balls at the wheels, bars, cowl and
// seat. The rider uses mass-weighted distance constraints at 120 Hz.
import {Vector3 as V, Quaternion, Euler, MathUtils} from 'three'
const {clamp}=MathUtils
const Y=new V(0,1,0)
const q=new Quaternion(),r=new V(),dv=new V(),edge=new V(),tangent=new V(),rotation=new Euler(0,0,0,'YXZ')
const com=.583
const shell=[
  [0,.232,-.607,.232],[0,.232,.608,.232],
  [-.174,.36,0,.115],[.174,.36,0,.115],
  [-.235,1.035,-.392,.072],[.235,1.035,-.392,.072],
  [0,.861,-.547,.161],[0,.623,.428,.195],[0,.61,-.39,.167]
]

const cycleShell=[
  [0,.327,-.545,.327],[0,.327,.545,.327],[0,.84,.185,.081],
  [-.253,1.02,-.408,.05],[.253,1.02,-.408,.05],
  [-.162,.31,0,.06],[.162,.31,0,.06],[0,.758,-.545,.166]
]
const sideVector=new V(), torsoAxis=new V(), facing=new V(), local=new V()

export function eject(v,b,normal,closing,torque) {
  const walking=v.type==='pedestrian', cycle=v.type==='bike'
  const {vx,vz}=v.skid
  const heading=new Quaternion().setFromAxisAngle(Y,v.yaw)
  const impulse=clamp(closing,0,19)
  const roll=Math.sign((v.x-b.x)*normal.z-(v.z-b.z)*normal.x||torque||1)
  const lateral=new V(normal.z,0,-normal.x).multiplyScalar(roll)
  const speed=new V(vx,0,vz)
  const pop=clamp((cycle?.273:walking?.212:.253)*(impulse-1.3),0,4.2)
  const spin=new V(impulse*(cycle?.286:.211),-torque,roll*(1.08+impulse*(cycle?.387:.298))).applyQuaternion(heading)
  const position=new V(v.x+v.skid.dx,com,v.z+v.skid.dz)
  const body=walking?null:{position,speed:speed.clone().addScaledVector(lateral,pop*(cycle?.48:.37)+.68),
    spin,heading,shell:cycle?cycleShell:shell}
  if(body) body.speed.y=pop*(cycle?.926:.63)
  const rider={points:[],links:[],arms:[],legs:[],joints:[],pop,roll}
  const bones=v.bones && b.time-v.bones.time<.08?v.bones:null
  function joint(x,y,z,radius,kg) {
    const index=rider.points.length
    const p=new V(x,y-com,z).applyQuaternion(heading).add(position)
    if(bones) {
      p.copy(bones.points[index])
      p.x+=v.skid.dx
      p.z+=v.skid.dz
      y=p.y
    }
    const velocity=speed.clone().addScaledVector(lateral,pop*(.68+y*.239))
    if(bones?.previous[index] && bones.dt>.001 && bones.dt<.04) {
      dv.subVectors(bones.points[index],bones.previous[index]).divideScalar(bones.dt)
      dv.x+=Math.sin(v.yaw)*v.speed
      dv.z+=Math.cos(v.yaw)*v.speed
      velocity.addScaledVector(dv.clampLength(0,2.8),.59)
    }
    // The impulse enters close to the bumper. Delayed upper-body motion
    // and uneven off-axis loading drive rotation, including low-speed falls.
    velocity.y+=pop*(1.11+(y-.68)*.175)
    velocity.addScaledVector(normal,(1.13-y)*impulse*(walking?.32:.272))
    velocity.addScaledVector(lateral,(y-.76)*(walking?.87:.59))
    velocity.addScaledVector(normal,torque*x*.65)
    const part={p,velocity,radius,w:1/kg,previous:new V()}
    rider.points.push(part)
    return part
  }
  function link(a,b,length=a.p.distanceTo(b.p),minimum=false) {
    rider.links.push({a,b,length,minimum})
  }
  const base=walking?.902:cycle?.948:.894
  const seat=walking?0:cycle?.185:.15
  const lean=walking?.035:cycle?.194:.124
  const pelvis=rider.pelvis=joint(0,base,seat,.153,15)
  const neck=rider.neck=joint(0,base+.522,seat-lean,.105,12)
  const head=rider.head=joint(0,base+.684,seat-lean-.046,walking?.128:.149,6)
  link(pelvis,neck)
  link(neck,head)
  link(head,pelvis,.94*head.p.distanceTo(pelvis.p),true)
  const phase=(v.odometer||0)*(cycle?1.15:4.95)
  for(const s of [-1,1]) {
    const hip=joint(s*.091,base-.02,seat,.09,3)
    const stride=walking?s*.212*Math.sin(phase):0
    const knee=joint(s*.139,walking?.49:.65,walking?-.091+stride*.46:-.213,.081,6)
    const heel=joint(s*.134,walking?.093:cycle?.392+s*.143*Math.sin(phase):.344,
      walking?stride:cycle?.05-s*.143*Math.cos(phase):.009,.089,3)
    const shoulder=joint(s*.178,base+.504,seat-lean,.092,4)
    const elbow=joint(s*.256,base+.261,walking?.04-stride*.36:-.101,.068,3)
    const hand=joint(s*.251,walking?.88:1.062,walking?-.071-stride:-.359,.069,1.4)
    // Hands let go of the grips, the outside leg swings out. The initial
    // lateral velocity is larger on the side opposite the strike.
    const out=new V(s,0,0).applyQuaternion(heading)
    hand.velocity.addScaledVector(out,pop*(.61+.29*s*roll))
    hand.velocity.y+=pop*(.73+s*roll*.52)
    elbow.velocity.addScaledVector(out,pop*.32)
    heel.velocity.addScaledVector(out,pop*(.25-.15*s*roll))
    heel.velocity.addScaledVector(normal,pop*(.69*s*roll-.28))
    knee.velocity.y+=pop*.25*s*roll
    rider.arms.push([shoulder,elbow,hand])
    rider.legs.push([hip,knee,heel])
    link(pelvis,hip);link(hip,neck);link(shoulder,hip)
    link(pelvis,shoulder);link(neck,shoulder);link(head,shoulder,.205,true)
    // Ratios express flexion limits independent of the height of each scan.
    for(const chain of [rider.arms.at(-1),rider.legs.at(-1)]) {
      const [a,m,c]=chain
      link(a,m);link(m,c)
      const length=a.p.distanceTo(m.p)+m.p.distanceTo(c.p)
      const leg=a===hip
      link(a,c,(leg?.396:.333)*length,true)
      rider.joints.push({a,m,c,leg,s,length})
    }
    link(pelvis,elbow,.206,true);link(pelvis,hand,.18,true);link(head,hand,.18,true)
    link(pelvis,knee,.362,true);link(knee,neck,.42,true)
  }
  // Prevent the limbs folding back through the torso.
  for(const side of [0,1]) {
    link(rider.legs[side][2],neck,.66,true)
    link(rider.arms[side][2],rider.arms[1-side][0],.29,true)
    link(rider.legs[side][1],rider.legs[1-side][0],.363,true)
  }
  link(rider.arms[0][0],rider.arms[1][0])
  link(rider.legs[0][0],rider.legs[1][0])
  for(let i=0;i<2;i++) {
    link(rider.arms[i][0],rider.legs[1-i][0])
    link(rider.legs[i][1],rider.arms[i][0],.47,true)
    link(rider.legs[0][i+1],rider.legs[1][i+1],.165,true)
  }
  const resume=walking?{speed:v.speed,x:v.x,z:v.z,yaw:v.yaw,y:v.y}:null
  // Keep the pre-impact forward direction on the neck/shoulder frame.
  return {body,rider,age:0,resume,origin:new V(),pitch:0,roll:0}
}

function advanceBody(body,h) {
  const {speed,heading,position,spin}=body
  speed.y-=9.81*h
  position.addScaledVector(speed,h)
  const angle=spin.length()*h
  if(angle>1e-6) heading.premultiply(q.setFromAxisAngle(r.copy(spin).normalize(),angle)).normalize()
  spin.multiplyScalar(1-.34*h)
  // The effective inverse inertia is expressed per unit mass. Choose the
  // lowest support, resolve normal restitution, then a Coulomb friction cone.
  for(let i=0;i<3;i++) {
    let penetration=0
    for(const [x,y,z,radius] of body.shell) {
      r.set(x,y-com,z).applyQuaternion(heading)
      const d=radius-position.y-r.y
      if(d>penetration) {penetration=d;edge.copy(r);edge.y-=radius}
    }
    if(!penetration) break
    position.y+=penetration
    dv.crossVectors(spin,edge).add(speed)
    if(dv.y>=0) continue
    r.crossVectors(edge,Y)
    const normal=-dv.y*(dv.y<-1.2?1.24:1)/(1+4*r.lengthSq())
    speed.y+=normal
    spin.addScaledVector(r,4*normal)
    tangent.set(dv.x,0,dv.z)
    const motion=tangent.length()
    tangent.normalize()
    r.crossVectors(edge,tangent)
    const drag=Math.min(.61*normal,motion/(1+4*r.lengthSq()))
    speed.addScaledVector(tangent,-drag)
    spin.addScaledVector(r,-4*drag).multiplyScalar(1-h*2.4)
  }
}

// Keep elbows and knees on their anatomical bend side. The hinge plane
// follows the torso as it spins. A soft limit allows axial rotation.
function flex(rider) {
  const {arms,pelvis,neck}=rider
  torsoAxis.subVectors(neck.p,pelvis.p).normalize()
  sideVector.subVectors(arms[0][0].p,arms[1][0].p).normalize()
  facing.crossVectors(sideVector,torsoAxis).normalize()
  for(const {a,m,c,leg,s,length} of rider.joints) {
    edge.subVectors(c.p,a.p)
    const span=edge.length()
    if(span<.01) continue
    edge.divideScalar(span)
    local.copy(facing).multiplyScalar(leg?1:-1)
      .addScaledVector(sideVector,-s*(leg?.16:.62))
    local.addScaledVector(edge,-local.dot(edge)).normalize()
    const bend=dv.subVectors(m.p,a.p).dot(local)
    const target=leg?.009:-.032
    if(bend<target) {
      const amount=Math.min(.014,(target-bend)*.156)
      m.p.addScaledVector(local,amount)
      c.p.addScaledVector(local,-amount*.64)
      a.p.addScaledVector(local,-amount*.36)
    }
    if(span>length*.992) c.p.addScaledVector(edge,(length*.992-span)*.45)
  }
}

// A body can contact the moving bus again while it is sliding. Enforce a
// unilateral contact only, without generating another ticket or brake input.
function separate(p,radius,b,body=null) {
  if(!b || p.y>3.18 || Math.abs(p.x-b.x)>7 || Math.abs(p.z-b.z)>7) return
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const x=(p.x-b.x)*c-(p.z-b.z)*s,z=(p.x-b.x)*s+(p.z-b.z)*c
  const w=b.width?b.width*.5:1.209, l=b.length?b.length*.5:5.955
  const dx=w+radius-Math.abs(x),dz=l+radius-Math.abs(z)
  if(dx<=0 || dz<=0)return
  const side=dx<dz
  const sx=side?Math.sign(x):0,sz=side?0:Math.sign(z)
  const nx=c*sx+s*sz,nz=c*sz-s*sx
  const depth=side?dx:dz
  p.x+=nx*depth
  p.z+=nz*depth
  if(body) {
    const {speed,spin}=body
    const sign=b.reverse?-1:1
    const rel=nx*(speed.x+sign*s*b.speed)+nz*(speed.z+sign*c*b.speed)
    if(rel>=0) return
    const j=Math.min(21,-1.08*rel)
    speed.x+=nx*j
    speed.z+=nz*j
    // An off-centre second strike redirects the sliding wheel assembly.
    spin.y=clamp(spin.y+(z*sx-x*sz)*j*.17,-7,7)
    const deflect=side?0:Math.sign(x)*Math.min(.94,.135*j)
    speed.x+=c*deflect
    speed.z-=s*deflect
  }
}

function advanceRider(rider,h,body,age,bus) {
  const {points,links}=rider
  for(const pt of points) {
    const {velocity,p}=pt
    velocity.y-=9.81*h
    velocity.multiplyScalar(1-h*.257)
    pt.previous.copy(p)
    p.addScaledVector(velocity,h)
  }
  // Reflexively open the arms, then brace for ground contact. Stop driving
  // them once weight is supported by the hands, hip or shoulder.
  if(age>.08 && age<.86 && rider.pelvis.p.y>.43) {
    for(const [shoulder,,hand] of rider.arms) {
      const fallSpeed=-shoulder.velocity.y
      if(fallSpeed>.7 && hand.p.y>.178 && shoulder.p.y<1.49) {
        const brace=MathUtils.smoothstep(fallSpeed,.7,4.4)
        hand.p.y-=h*h*brace*13
        hand.p.addScaledVector(shoulder.velocity,h*h*brace*.81)
      }
    }
  }
  for(let pass=0;pass<9;pass++) {
    if(pass%2===0) flex(rider)
    for(const {a,b,length,minimum} of links) {
      r.subVectors(b.p,a.p)
      const d=r.length()
      if(d<.0001 || (minimum && d>=length)) continue
      r.multiplyScalar((d-length)/(d*(a.w+b.w)))
      a.p.addScaledVector(r,a.w)
      b.p.addScaledVector(r,-b.w)
    }
    for(const {p,radius} of points) {
      if(body) r.subVectors(p,body.position)
      const d=r.length()
      // The legs straddle the seat at release. Blend in separation over time
      // so the initial sitting pose cannot inject a one-frame launch impulse.
      const reach=.21*MathUtils.smoothstep(age,0,.22)+radius
      if(body && d<reach && d>.001) p.addScaledVector(r,(reach-d)/d)
      if(pass%2===0) separate(p,radius,bus)
      p.y=Math.max(p.y,radius+.009)
    }
  }
  for(const {p,velocity,previous,radius} of points) {
    const incoming=velocity.y
    velocity.subVectors(p,previous).multiplyScalar(1/h).clampLength(0,31)
    if(p.y<=radius+.0091) {
      const slippage=Math.hypot(velocity.x,velocity.z)
      const drag=Math.max(0,1-(.51*Math.max(0,-incoming)+1.7*h)/Math.max(.01,slippage))
      velocity.x*=drag;velocity.z*=drag
      velocity.y=incoming<-.95?-.14*incoming:0
    }
  }
}

export function tumble(v,axis,dt,bus) {
  const f=v.fall
  if(f.sleep) {v.speed=0;return}
  const {body,rider,origin}=f
  f.age+=dt
  const curl=rider.pop*.086*Math.sin(f.age*11.5)*Math.exp(-3.1*f.age)
  rider.flexion=curl+.119*MathUtils.smoothstep(-rider.neck.velocity.y,.9,4)
  const n=Math.ceil(dt*120),h=dt/n
  for(let i=0;i<n;i++) {
    if(body) {
      advanceBody(body,h)
      separate(body.position,.437,bus,body)
      // A frame deflected into a neighbouring car should strike its flank
      // rather than passing through the doors. The car is much heavier.
      for(const car of axis.cars??[]) {
        if(car.small || car===v || body.position.y>1.61 || Math.abs(car.x-body.position.x)>6 ||
          Math.abs(car.z-body.position.z)>6) continue
        separate(body.position,.386,car,body)
      }
    }
    advanceRider(rider,h,body,f.age,bus)
  }
  if(!body) {
    origin.copy(rider.pelvis.p)
    v.x=origin.x;v.z=origin.z
    if(f.age>1.3 && rider.points.every(pt=>pt.velocity.length()<.25)) f.sleep=true
    return
  }
  rotation.setFromQuaternion(body.heading,'YXZ')
  f.roll=rotation.z; f.pitch=rotation.x
  origin.set(0,-com,0).applyQuaternion(body.heading).add(body.position)
  const dx=origin.x-v.x,dz=origin.z-v.z
  v.yaw=rotation.y
  v.d-=dx*axis.sin+dz*axis.cos
  v.offset+=dx*axis.cos-dz*axis.sin
  v.speed=Math.hypot(body.speed.x,body.speed.z)
  v.odometer+=v.speed*dt
  v.braking=false
  v.turn=0
  if(f.age>1.3 && v.speed<.105 && Math.abs(body.speed.y)<.16 && body.spin.length()<.29 &&
    rider.points.every(pt=>pt.velocity.length()<.25)) {f.sleep=true;v.speed=0}
}
