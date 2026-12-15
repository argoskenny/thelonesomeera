import {Vector3, Euler, Quaternion} from 'three'
import {course,clamp,smooth} from './course.js'
const {sin,cos,abs,max,min,exp,hypot,sign}=Math
const V=(...v)=>new Vector3(...v)
// Distances in metres, impulses per unit mass. The local axes are right,
// up, rear. The model origin sits below the centre of mass.
export const cg=.79
const yawI=1.81,rollI=.63,pitchI=1.72
const rails=course.bends.filter(b=>abs(b[2])>=90)
function edge(s,k){
 const m=course.base(s)
 const bridge=smooth(s,251,256)*smooth(s,335,330)
 const guard=rails.some(([l,r,a])=>s>=l-1&&s<=r+1&&sign(a)===-k)
 return {x:m.w+(guard?.11:.63)-bridge*.77,hard:bridge>.45||guard,bridge}
}
// Sample the actual swept ends and the axle bulges. During an oblique
// contact the nose can strike first while the rear keeps travelling.
const outline=[[2.18,.91],[1.39,1.145],[-1.39,1.145],[-2.17,.91]]
export function boundary(c,h){
 const p=course.base(c.s),e=c.a-p.a,S=sin(e),C=cos(e)
 if(abs(c.d)+2.22*abs(S)+1.2<p.w-.42)return
 const ds=c.v*C-c.lateral*S,dd=c.v*S+c.lateral*C
 let hit=null
 for(const k of [-1,1])for(const [f,width] of outline){
   const r=k*width*(C<0?-1:1),s=c.s+f*C-r*S,b=edge(s,k)
   const depth=k*(c.d+f*S+r*C)-b.x
   if(depth>0&&(!hit||hit.depth<depth))hit={f,r,s,k,b,depth}
 }
 if(!hit)return
 const {f,r,s,k,b,depth}=hit
 const slope=clamp((edge(s+.36,k).x-edge(s-.36,k).x)/.72,-.32,.32)
 const norm=1/hypot(1,slope)
 const nx=(-k*C-slope*S)*norm,nf=(-k*S+slope*C)*norm
 const arm=f*nx-r*nf
 const closing=-(c.lateral*nx+c.v*nf+c.rate*arm)
 // Separate penetration without rotating or teleporting the chassis.
 c.d-=k*min(depth*.72,.13)
 if(closing<=0)return
 const lateralIn=(k*dd-ds*slope)*norm
 const slide=c.v*nx-c.lateral*nf-c.rate*(r*nx+f*nf)
 const hard=b.hard
 const restitution=(hard?.21:.105)*smooth(closing,.7,6)
 const normal=closing*(1+restitution)/(1+arm*arm/yawI)
 const drag=clamp(-slide/(1+(r*nx+f*nf)**2/yawI),-normal*(hard?.21:.46),normal*(hard?.21:.46))
 const jx=nx*normal-nf*drag,jf=nf*normal+nx*drag
 if(closing>1.05){
   c.impact=max(c.impact,clamp((closing-.65)*.104))
   c.hitSide=k
 }
 c.scrape=max(c.scrape,smooth(abs(slide),2,21)*min(1,normal*5)*(hard?1:.46))
 // Conservation of angular momentum about the snagged outer tyre.
 // A raised rail takes its load closer to the centre of mass than a rut.
 const lever=hard?.40:cg
 const pivot=.91
 const terrainVy=ds*(course.base(c.s+1).y-course.base(c.s-1).y)*.5
 const compression=clamp(c.vy-terrainVy,-1.8,1.8)
 const angular=(abs(C)*lateralIn*lever-k*c.rr*rollI-pivot*compression)/(rollI+lever*lever+pivot*pivot)
 const energy=.5*max(0,angular)**2*(rollI+lever*lever+pivot*pivot)
 const barrier=9.81*(hypot(pivot,cg)-cg+k*c.roll*pivot)
 if(abs(C)>.53&&lateralIn>(hard?11:8.4)&&energy>max(2.8,barrier)*1.4&&c.contacts>=2&&c.cooldown<=0){
   // The outside wheel digs in. Keep the tangential momentum, redirect
   // the normal component into lifting the mass and rotating the body.
   const tangent=(ds+k*slope*dd)*norm
   const along=sign(tangent)*max(0,abs(tangent)-lateralIn*(hard?.21:.41))
   const out=-lateralIn*restitution
   const u=(along-out*slope)*norm,w=k*(out+along*slope)*norm
   c.v=u*C+w*S;c.lateral=w*C-u*S
   // The tyre rides up the soft bank as it catches. Account for the
   // initial upslope velocity without launching the car on a descent.
   const lift=hard?0:min(1.45,lateralIn*.135)
   c.rr=-k*angular;c.vy=terrainVy+pivot*angular+lift
   c.rate+=clamp((f*jx-r*jf)/yawI,-1.7,1.7)
   c.pr+=clamp(jf*.15/pitchI,-.55,.55)
   startBody(c,h)
   return
 }
 c.v+=jf;c.lateral+=jx
 c.rate=clamp(c.rate+(f*jx-r*jf)/yawI,-3.6,3.6)
 c.rr+=clamp(jx*(hard?.14:.32)/rollI,-2.65,2.65)
 c.pr+=clamp(jf*.24/pitchI,-1.17,1.17)
}

// Rounded support points for the roof, lamp pod, wing, sills, bumpers
// and tyres. Dynamic wheels use their current suspension extension.
const hull=[]
for(const k of [-1,1]){
 for(const z of [-1.39,1.39]){
   hull.push([k*1.085,.44,z,.07],[k*1.013,1.01,z,.07])
 }
 for(const z of [-2.1,2.1])hull.push([k*.87,.48,z,.115],[k*.86,1.01,z,.09])
 hull.push([k*.61,1.741,-.244,.108],[k*.61,1.608,1.02,.095],
   [k*.99,1.49,2.02,.087],[k*1.05,1.222,-.63,.106])
}
hull.push([0,1.664,.53,.095])
function startBody(c,h){
 const q=new Quaternion().setFromEuler(new Euler(c.pitch,-c.a,c.roll,'YXZ'))
 const p=course.at(c.s,c.d)
 const center=V(0,cg,0).applyQuaternion(q).add(V(p.x,c.y,p.z))
 const v=V(c.lateral,c.vy,-c.v).applyAxisAngle(V(0,1,0),-c.a)
 const omega=V(c.pr,0,c.rr).applyAxisAngle(V(0,1,0),-c.a)
 omega.y=-c.rate
 c.body={q,center,v,omega,contact:0,initial:c.roll,wheelSpeed:c.v}
 c.crash=h;c.settled=0
}
const inertia=V(1/pitchI,1/yawI,1/rollI)
const up=V(0,1,0)
function contacts(c,dt){
 const {q,center,v,omega}=c.body,inv=q.clone().conjugate()
 c.rub=null
 const p=course.base(c.s),S=sin(p.a),C=cos(p.a)
 const side=V(C,0,S),ahead=V(S,0,-C)
 const rows=[]
 let floor=0
 const invI=m=>m.applyQuaternion(inv).multiply(inertia).applyQuaternion(q)
 function add(r,n,over,mu,bounce,ground){
   if(over<-.004)return
   const b=invI(r.clone().cross(n))
   const approach=-n.dot(omega.clone().cross(r).add(v))
   const speed=min(1.65,max(0,over-.004)*.17/dt)+(approach>1.35?approach*bounce:0)
   rows.push({r,n,b,mu,speed,eff:1/(1+b.clone().cross(r).dot(n)),j:0,tangent:V()})
   if(ground){
     floor++
     if(!c.rub||c.rub.y>center.y+r.y)c.rub=center.clone().add(r)
   }
   if(approach>1.5){
     c.impact=max(c.impact,clamp((approach-1)*.13))
     c.hitSide=sign(r.dot(side))
   }
 }
 function sample(x,y,z,radius,w=null){
   const rel=V(x,y-cg,z).applyQuaternion(q),world=center.clone().add(rel)
   const delta=world.clone().sub(V(p.x,0,p.z))
   const s=c.s+delta.dot(ahead),d=delta.dot(side),k=sign(d)
   const b=edge(s,k)
   const yAt=(s,d)=>course.at(s,clamp(d,-b.x+.11,b.x-.11)).y
   const height=yAt(s,d)
   const over=height+radius-world.y
   if(w){
     w.x=world.x;w.z=world.z;w.y=height;w.depth=course.at(s,d).depth
     w.contact=over>-.024;w.slip=.92
   }
   if(over>-.01){
     const dy=clamp((yAt(s+.23,d)-yAt(s-.23,d))/.46,-.38,.38)
     const dx=clamp((yAt(s,d+.23)-yAt(s,d-.23))/.46,-.35,.35)
     const n=up.clone().addScaledVector(ahead,-dy).addScaledVector(side,-dx).normalize()
     add(rel.clone().addScaledVector(n,-radius),n,over*n.y,w?.44:.63,w?.26:.18,true)
   }
   const overlap=abs(d)+radius-b.x
   if(overlap>-.004){
     const n=side.clone().multiplyScalar(-k)
     add(rel.addScaledVector(n,-radius),n,overlap,b.hard?.24:.45,.13,false)
   }
 }
 for(const a of hull)sample(...a)
 for(const w of c.wheels){
   w.travel+=((w.contact?.035:-.13)-w.travel)*(1-exp(-dt*13))
   // Lowest point on a rounded tyre, including its outer tread edge.
   const axis=V(0,1,0).applyQuaternion(inv)
   const len=hypot(axis.y,axis.z)||1
   const px=w.r-clamp(axis.x*1.7,-1,1)*.13
   sample(px,.435+w.travel-.355*axis.y/len,-w.f-.355*axis.z/len,.08,w)
 }
 // Projected Gauss-Seidel contact impulses with a Coulomb friction disk.
 for(let pass=0;pass<9;pass++)for(const t of rows){
   const {r,n,b,mu}=t,vel=omega.clone().cross(r).add(v)
   const prev=t.j
   t.j=max(0,prev+(t.speed-vel.dot(n))*t.eff)
   v.addScaledVector(n,t.j-prev);omega.addScaledVector(b,t.j-prev)
   const tangent=omega.clone().cross(r).add(v)
   tangent.addScaledVector(n,-tangent.dot(n))
   const speed=tangent.length()
   if(speed<1e-6)continue
   tangent.multiplyScalar(1/speed)
   const torque=invI(r.clone().cross(tangent))
   const target=t.tangent.clone().addScaledVector(tangent,-speed/(1+torque.cross(r).dot(tangent)))
   target.clampLength(0,mu*t.j)
   const impulse=target.clone().sub(t.tangent)
   t.tangent.copy(target)
   v.add(impulse);omega.add(invI(r.clone().cross(impulse)))
 }
 return floor
}
export function moveBody(c,h){
 const body=c.body,{center,q,v,omega}=body
 c.crash+=h
 const dt=h/2
 for(let iter=0;iter<2;iter++){
   v.y-=9.81*dt
   v.multiplyScalar(exp(-dt*.058))
   omega.multiplyScalar(exp(-dt*.19))
   body.contact=contacts(c,dt)
   // Rolling resistance in soft ground arrests the final rocking motion.
   if(body.contact){
     const drag=1-smooth(v.length(),.4,3.4)
     omega.multiplyScalar(exp(-dt*drag*2.9))
     v.multiplyScalar(exp(-dt*drag*1.06))
   }
   center.addScaledVector(v,dt)
   const speed=omega.length()
   if(speed>1e-6)q.premultiply(new Quaternion().setFromAxisAngle(omega.clone().normalize(),speed*dt)).normalize()
   const p=course.base(c.s),S=sin(p.a),C=cos(p.a)
   const u=(center.x-p.x)*S-(center.z-p.z)*C
   c.s=max(-3,c.s+u)
   const m=course.base(c.s)
   c.d=(center.x-m.x)*cos(m.a)+(center.z-m.z)*sin(m.a)
 }
 c.p=course.at(c.s,c.d)
 const rot=new Euler().setFromQuaternion(q,'YXZ')
 c.a+=Math.atan2(sin(-rot.y-c.a),cos(-rot.y-c.a))
 c.pitch=rot.x;c.roll=rot.z
 const angle=rot.z-body.initial
 c.flip+=Math.atan2(sin(angle-c.flip),cos(angle-c.flip))
 c.y=center.y-cg;c.vy=v.y;c.rate=-omega.y
 c.v=v.x*sin(c.a)-v.z*cos(c.a)
 c.lateral=v.x*cos(c.a)+v.z*sin(c.a)
 c.rr=omega.x*-sin(c.a)+omega.z*cos(c.a)
 c.pr=omega.x*cos(c.a)+omega.z*sin(c.a)
 c.contacts=c.wheels.filter(w=>w.contact).length
 c.spin+=body.wheelSpeed*h/.435;body.wheelSpeed*=exp(-1.5*h)
 c.rpm+=(980-c.rpm)*(1-exp(-3.8*h))
 const upright=up.dot(up.clone().applyQuaternion(q))
 c.slide=body.contact?smooth(v.length(),.35,10):0
 if(body.contact&&upright<.86&&v.length()<.64&&omega.length()<.59)c.settled+=h
 else c.settled=0
 // A recovered car can continue without a time penalty.
 if(c.crash>.27&&upright>.933&&abs(c.roll)<.27&&c.contacts>=2&&abs(c.rr)<1.6&&abs(c.pr)<1.45){
   // Return the world-space chassis origin to the suspension model.
   const base=V(0,-cg,0).applyQuaternion(q).add(center)
   const p=course.base(c.s)
   c.s=max(-3,c.s+(base.x-p.x)*sin(p.a)-(base.z-p.z)*cos(p.a))
   const m=course.base(c.s)
   c.d=(base.x-m.x)*cos(m.a)+(base.z-m.z)*sin(m.a)
   c.y=base.y
   c.body=c.rub=null;c.crash=c.settled=c.flip=c.slide=0;c.cooldown=.32
   c.poll()
   for(const w of c.wheels)w.last=w.travel
 }
}
