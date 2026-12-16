// Walking and support are integrated at combat rate. A foot carries a fixed
// world contact until its mate has taken the load. Moving the root never
// advances a planted foot. Dash, spin and collapse have their own foot poses.
const {sin,cos,abs,max,min,hypot,PI}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const angle=a=>Math.atan2(sin(a),cos(a))
export function heading(a){return a.yaw-a.fx*(a.id?.245:.335)}
const rest=(a,s)=>{
 const yaw=heading(a),x=s*(a.id?1.214:1.128),z=s*(a.id?.245:.455)
 return {x:a.x+x*cos(yaw)+z*sin(yaw),z:a.z-x*sin(yaw)+z*cos(yaw),yaw,s,lift:0}
}
function stepTo(a,s,dx,dz,duration,height,power,kind){
 const from=a.soles[s]
 a.swing={s,t:0,duration,height,power,kind,from:{...from},dx,dz}
}
function stride(a,g,dt){
 const {action:k,id,phase:p}=a,h=heading(a)
 const moving=k==='move'&&hypot(a.vx,a.vz)>1.05,kit=a.kit[k]
 const isFree=k==='idle'||k==='guard'||k==='move'||k==='hit'
 const special=k==='special1'||(!id&&k==='special3')||k==='dodge'
 const falling=k==='down'||k==='loss'||k==='rise'
 if(!a.soles||special||falling||a.held||k==='win'){
   a.soles={1:rest(a,1),[-1]:rest(a,-1)}
   a.swing=null;a.nextSide=1;a.feet=null
 }
 if(special||falling||a.held||k==='win'){
   if(falling&&(k==='down'||k==='loss')){
    const threshold=id?k==='loss'?.73:.63:.565
    if(p>=threshold&&!a.landed&&!a.slammed){impact(g,a,'land',0,k==='loss'?2.2:1.8);a.landed=true}
   }else if(k==='rise'&&p>.43&&!a.landed){impact(g,a,'land',0,.72);a.landed=true}
   else if(special){
    const mark=k==='special1'?.404:k==='dodge'?.72:.7
    if(p>=mark&&!a.landed){impact(g,a,'step',1,k==='special1'?1.46:.94);a.landed=true}
   }
   return
 }
 const error=s=>{const t=rest(a,s),q=a.soles[s];return hypot(t.x-q.x,t.z-q.z)+.54*abs(angle(h-q.yaw))}
 if(!a.swing){
   if(moving){
    const s=a.nextSide
    const duration=id?.483:.365
    stepTo(a,s,0,0,duration,id?.515:.425,id?1.25:.96,'walk')
   }else if(kit&&p<.31&&!a.striding&&!(k==='special2'&&!id)){
     a.striding=true
     const s=k==='light2'||id&&(k==='heavy'||k==='special2')?-1:1,other=g.actors[1-id]
     const space=max(0,hypot(other.x-a.x,other.z-a.z)-4.7)
     const dist=min(kit.travel,space,1.5)+(k.startsWith('light')?.238:.429)
     const end=k==='special3'?.292:.369
     const duration=max(.14,a.duration*(end-p))
     stepTo(a,s,a.fx*dist,a.fz*dist,duration,kit.armour?.48:.314,kit.armour?1.34:.83,'lunge')
   }else if(isFree||kit&&p>.55){
     const s=error(1)>error(-1)?1:-1
     if(error(s)>.215)stepTo(a,s,0,0,id?.312:.24,.22,.69,'gather')
   }
 }
 const move=a.swing
 if(move){
   const {s,from}=move,foot=a.soles[s],home=rest(a,s)
   // Track a predicted landing during lift. The last 20% of the arc is ballistic.
   if(move.kind==='walk'&&!moving||move.kind==='lunge'&&!kit){
     move.dx=move.dz=0
     move.kind='gather'
   }
   if(!move.target||move.t<move.duration*.8){
     if(move.kind==='walk'){
       const dtLead=(move.duration*1.43-move.t)
       home.x+=a.vx*dtLead;home.z+=a.vz*dtLead
     }else if(move.kind==='lunge'){
       const flight=1-ease((p-.176)/.283)
       home.x+=move.dx*flight+a.fx*.27
       home.z+=move.dz*flight+a.fz*.27
     }
     if(!move.target)move.target=home
     else{
       const u=1-Math.exp(-dt*23)
       move.target.x=lerp(move.target.x,home.x,u);move.target.z=lerp(move.target.z,home.z,u)
       move.target.yaw+=angle(h-move.target.yaw)*u
     }
   }
   const t=min(1,(move.t+=dt)/move.duration),u=ease((t-.038)/.92)
   foot.lift=move.height*sin(PI*t)**1.25*(1.05-.23*t)
   foot.x=lerp(from.x,move.target.x,u);foot.z=lerp(from.z,move.target.z,u)
   foot.yaw=from.yaw+angle(move.target.yaw-from.yaw)*u
   if(t>=1){
     foot.lift=0;a.swing=null;a.nextSide=-s
     if(hypot(from.x-foot.x,from.z-foot.z)>.17||move.kind==='lunge')impact(g,a,'step',s,move.power)
   }
 }
 const feet={}
 for(const s of [1,-1]){
   const f=a.soles[s],x=f.x-a.x,z=f.z-a.z
   feet[s]={x:x*cos(h)-z*sin(h),z:x*sin(h)+z*cos(h),yaw:angle(f.yaw-h),lift:f.lift}
 }
 a.feet=feet
}
function impact(g,a,type,side,power){
 g.events.push({type,i:a.id,j:1-a.id,action:a.action,side,power})
 a.shockV+=power*(type==='land'?2.57:1.8)
 a.rockV-=side*power*.84
}
export function suspension(g,a,dt){
 stride(a,g,dt)
 // Damped suspension travels after touchdown. The torso has a lower
 // natural frequency than the ankle pistons and trails sudden changes.
 const freq=a.id?13.6:17
 const tilt=a.swing?-a.swing.s*sin(PI*a.swing.t/a.swing.duration):0
 a.shockV-=(a.shock*freq*freq+freq*1.05*a.shockV)*dt
 a.shock+=a.shockV*dt
 a.rockV+=((tilt*.238-a.rock)*134-14.2*a.rockV)*dt
 a.rock+=a.rockV*dt
 a.staggerV-=((a.id?109:147)*a.stagger+14*a.staggerV)*dt
 a.stagger+=a.staggerV*dt
}
