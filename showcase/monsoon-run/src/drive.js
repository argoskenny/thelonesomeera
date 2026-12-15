import {boundary,moveBody} from './contact.js'
import {course,clamp,mix,smooth} from './course.js'
const {sin,cos,atan,abs,sign,min,max,hypot,tanh,exp}=Math
const damp=(a,b,k,h)=>mix(a,b,1-exp(-h*k))
const ratios=[0,640,445,325,253,206,173]
export class Drive {
 constructor(){this.reset(0)}
 reset(s=0,d=0){
  const p=course.at(s,d)
  Object.assign(this,{s,d,y:p.y,a:p.a,v:0,lateral:0,rate:0,steer:0,roll:0,pitch:0,vy:0,pr:0,rr:0,
   side:0,forward:0,slip:0,spin:0,rpm:1100,gear:1,shift:0,skid:0,body:null,rub:null,cooldown:0,slide:0,scrape:0,hitSide:0,settled:0,flip:0,crash:0,impact:0,land:0,contacts:4,
   wheels:Array.from({length:4},(_,i)=>({r:i%2?.94:-.94,f:i<2?1.39:-1.39,travel:0,contact:true,slip:0}))})
  this.poll()
  this.y=this.wheels.reduce((v,w)=>v+w.y*.25,0)
  this.pitch=(this.wheels[0].y+this.wheels[1].y-this.wheels[2].y-this.wheels[3].y)/5.56
  this.roll=(this.wheels[1].y+this.wheels[3].y-this.wheels[0].y-this.wheels[2].y)/3.76
  this.poll()
 }
 poll(){
  const p=course.at(this.s,this.d),e=this.a-p.a
  this.p=p;this.e=e
  for(const w of this.wheels){
   const s=this.s+w.f*cos(e)-w.r*sin(e),d=this.d+w.r*cos(e)+w.f*sin(e)
   const g=course.at(s,d)
   w.x=p.x+w.f*sin(this.a)+w.r*cos(this.a)
   w.z=p.z-w.f*cos(this.a)+w.r*sin(this.a)
   w.depth=g.depth;w.shoulder=smooth(abs(d)-g.w,-.52,.72);w.y=g.y
   w.travel=clamp(w.y-(this.y+w.f*this.pitch+w.r*this.roll),-.235,.22)
   w.contact=w.travel>-.232
  }
 }
 tick(h,u,rain){
  this.cooldown=max(0,this.cooldown-h)
  this.scrape*=exp(-h*15)
  if(this.body)return moveBody(this,h)
  this.poll()
  const {p,e,wheels}=this
  const speed=abs(this.v),dir=sign(this.v),hand=u.hand?1:0
  let gas=u.gas,brake=u.brake
  if(this.v<-.35) {gas=-u.brake;brake=u.gas}
  else if(speed<.36&&u.brake&&!u.gas){gas=-u.brake;brake=0}
  const g=this.gear
  this.shift=max(0,this.shift-h)
  if(gas<0)this.gear=-1
  else if(this.gear<0&&this.v>=-.35)this.gear=1
  else if(!this.shift&&g>0){
    if(speed*ratios[g]>7120&&g<6)this.gear++
    if(speed*ratios[g]<3960&&g>1)this.gear--
    if(g!==this.gear)this.shift=.18
  }
  this.rpm=damp(this.rpm,clamp(max(990+abs(gas)*1700,speed*(ratios[this.gear]||730))+this.slip*gas*790,950,7930),14,h)
  const steerMax=.53/(1+.00295*speed*speed)
  this.steer=damp(this.steer,u.turn*steerMax,u.turn===0?13:6.8,h)
  let total=0,drive=0,lat=0,yaw=0,pr=0,rr=0,skid=0,contacts=0
  const drag=gas*(gas<0?4.5:7.55/(1+.00118*speed*speed))*(this.shift?.38:1)
  const slowing=min(speed/h,brake*10.1+hand*5.8+.59+.00235*speed*speed)
  const thrust=drag-dir*slowing
  for(const w of wheels){
    const front=w.f>0,delta=front?this.steer:0,water=clamp(w.depth*5.25)
    const travel=w.travel
    const damper=clamp((travel-(w.last??travel))/h,-1.9,1.9)
    w.last=travel
    const suspension=w.contact?clamp(9.81+travel*138+damper*(damper>0?7.9:10.8),0,41)*.25:0
    total+=suspension;pr+=w.f*suspension;rr+=w.r*suspension
    if(w.contact) contacts++
    // Per-wheel slip angle and a combined friction envelope, softened at parking speed.
    const wet=water*smooth(speed,4,23)
    const mu=((p.bridge?1.02:1.16)-.165*rain-.41*w.shoulder)*(1-.76*wet)*(front?1:1-.70*hand-.13*this.skid)
    const traction=max(.001,mu*min(4.4,suspension*.62+1.05))
    const slipAng=atan((this.lateral+w.f*this.rate)/max(3.4,speed))-delta*clamp(this.v/3,-1,1)
    const fx=clamp(thrust*.25,-traction,traction)
    const fy= -traction*tanh(slipAng*(front?10.2:12.9))*Math.sqrt(max(.30,1-.76*(fx/traction)**2))
    const waterDrag=min(9,water*speed*speed*.015)*(front?1:.61)*dir
    const pull=fx-waterDrag-w.shoulder*this.v*.069
    w.slip=clamp(abs(slipAng)*2.8+wet*.9+hand*(front?0:.8))
    skid=max(skid,wet)
    if(w.contact){
      drive+=pull-fy*sin(delta)
      lat+=fy*cos(delta)+fx*sin(delta)
      yaw+=(fy*cos(delta)+fx*sin(delta))*w.f-pull*w.r
    }
  }
  if(this.contacts<2&&contacts>=2)this.land=max(this.land,clamp(-this.vy*.24))
  this.contacts=contacts
  this.skid=max(skid,this.skid*exp(-h*2.65))
  this.slip=damp(this.slip,clamp(abs(this.lateral)*.23+abs(this.rate)*.32+hand*.8+skid*.38)*smooth(speed,1,9),11,h)
  this.forward=damp(this.forward,drive,8,h);this.side=damp(this.side,lat,8,h)
  this.pr+=h*((pr+this.forward*.58)/1.74-this.pr*3.3)
  this.rr+=h*((rr+this.side*.52)/.92-this.rr*4.8)
  this.pitch=clamp(this.pitch+h*this.pr,-.49,.49)
  this.roll=clamp(this.roll+h*this.rr,-.48,.48)
  this.vy+=h*(total-9.81);this.y+=h*this.vy
  const tilt=clamp(this.pitch,-.2,.2)
  this.v=clamp(this.v+h*(drive+this.rate*this.lateral-9.81*tilt*smooth(speed,.3,1.9)), -8.4,43)
  if(speed<.23&&abs(gas)<.01)this.v=0
  this.lateral+=h*(lat-this.rate*this.v-this.lateral*(.34+1.78*(1-smooth(speed,1,8))))
  if(!contacts){this.rr*=exp(-h*3.21);this.pr*=exp(-h*1.32)}
  const yawLimit=max(1.32,abs(this.rate)*exp(-h*3.2))
  this.rate=clamp(this.rate+h*(yaw/1.74-this.rate*(1.01-.53*hand)-this.rate*max(0,speed-9)*.034),-yawLimit,yawLimit)
  this.spin+=this.v*h/.435
  this.a+=h*this.rate
  const ds=this.v*cos(e)-this.lateral*sin(e),dd=this.v*sin(e)+this.lateral*cos(e)
  this.s=max(-3,this.s+ds*h/clamp(1-this.d*(course.base(this.s+.5).a-course.base(this.s-.5).a),.7,1.3))
  this.d+=dd*h
  boundary(this,h)
 }
}
