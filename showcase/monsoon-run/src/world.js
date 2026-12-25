import * as T from 'three'
import {cg} from './contact.js'
import {course,clamp,mix,smooth} from './course.js'
import {lighting} from './light.js'
import {ground,groundAssets} from './ground.js'
import {post} from './post.js'
import {createCar} from './car.js'
import {createForest} from './forest.js'
import {createSpray} from './spray.js'
import {rally} from './rally.js'
import {weather} from './storm.js'
import {createBridge} from './bridge.js'
import {createFalls} from './falls.js'
const {sin,cos,abs,max,min,exp}=Math
export async function world(){
 const canvas=document.querySelector('#view')
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('lab')&&!location.search.includes('benchmark')})
 renderer.info.autoReset=false
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.964
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,16/9,.086,370)
 const car=createCar()
 // Soft, vehicle-relative light from the two roof pods. The road shader
 // additionally resolves the beam footprint and the red tail-light lobes.
 const lamps=new T.SpotLight(0xfff0c9,49,26,.52,.78,1.8)
 lamps.position.set(0,1.88,-.54);lamps.target.position.set(0,.2,-11.2)
 car.root.add(lamps,lamps.target)
 scene.add(car.root)
 const vars={vehicle:{value:new T.Vector4()},heading:{value:new T.Vector2()},storm:{value:new T.Vector4()}}
 const [light,forest,falls,assets]=await Promise.all([
   lighting(scene,renderer),createForest(scene,course),createFalls(scene,course),groundAssets()
 ])
 const terrain=ground(scene,light,vars,assets)
 const bridge=await createBridge(scene,course,vars)
 const signage=rally(scene)
 const storm=weather(scene,light.clouds,vars)
 const spray=createSpray(scene)
 const fx=post(renderer,camera)
 let camA=0,camY=0,camGrade=0,kick=0,cut=true,oldmode=''
 const target=new T.Vector3()
 const shot=(c,i,mode)=>{
  if(cut||mode!==oldmode)fx.reset()
  const t=i.time,v=c.body?c.body.v.length():abs(c.v),s=c.s,h=i.dt,p=c.p
  const k=mode!==oldmode||cut?1:1-exp(-8*h)
  oldmode=mode;cut=false
  const ahead=course.base(s+13),back=course.base(s-5)
  const grade=clamp((ahead.y-back.y)/18,-.195,.195)
  const yawError=Math.atan2(sin(c.a-p.a),cos(c.a-p.a))
  const follow=c.body?p.a:p.a+.69*yawError+.073*c.rate
  camA+=Math.atan2(sin(follow-camA),cos(follow-camA))*k
  camGrade=mix(camGrade,grade,k)
  camY=mix(camY,c.body?mix(p.y,c.y,.38):c.y,k)
  kick=Math.max(i.impact,i.land,kick*exp(-h*7))
  const shake=kick*.088+v*.00037+Math.min(1,abs(c.vy-grade*v))*.008
  const ratio=camera.aspect
  let fov=54+v*.31
  if(mode==='hero'){
   // Keep the portrait camera on the road. Widen the lens on tall screens
   // instead of pulling the camera back through the hillside.
   const portrait=ratio<1
   const theta=p.a+(portrait?.34:.592)+.054*sin(.198*t)
   const range=portrait?8.4:7.9*max(1,1.67/ratio)
   camera.position.set(p.x-sin(theta)*range,c.y+1.58+cos(.32*t)*.13,p.z+cos(theta)*range)
   const pan=portrait?-.31:ratio>1.17?Math.min(2.48,ratio*.92):0
   target.set(p.x-pan*cos(theta),c.y+(portrait?1.85:ratio<1.17?3.96:1.26),p.z-pan*sin(theta))
   fov=40
  } else if(mode==='hood'){
   fov=68+v*.24
   camera.position.set(0,1.443,-.794).applyMatrix4(car.root.matrixWorld)
   target.set(p.x+sin(c.a)*11,c.y+.63+mix(camGrade,c.pitch,.58)*11+shake*sin(t*58),p.z-cos(c.a)*11)
  } else {
   const r=7.15+.036*v
   const y=max(back.y+1.55,camY+2.93-camGrade*6.9+(c.body?.24:.13*abs(c.roll)))
   camera.position.set(p.x-sin(camA)*r,y+shake*cos(t*63),p.z+cos(camA)*r)
   // Keep the boom inside the corridor when the car spins across the road.
   {
     const sideways=(camera.position.x-back.x)*cos(back.a)+(camera.position.z-back.z)*sin(back.a)
     const margin=back.w-.5
     const adjust=clamp(sideways,-margin,margin)-sideways
     camera.position.x+=adjust*cos(back.a);camera.position.z+=adjust*sin(back.a)
   }
   const look=camA+.29*Math.atan2(sin(ahead.a-camA),cos(ahead.a-camA))
   target.set(p.x+sin(look)*5.66+shake*sin(t*38),camY+.99+camGrade*4.75,p.z-cos(look)*5.66)
  }
  camera.fov=fov+(ratio<1.16?9:0)
  if(mode==='hero'&&ratio<1)camera.fov=max(49,2*Math.atan(.27/ratio)*180/Math.PI)
  camera.updateProjectionMatrix();camera.lookAt(target)
  if(mode!=='hero')camera.rotateZ((c.body?0:c.roll*(i.hood?.68:.105)+clamp(c.rate,-.64,.64)*.037)+shake*.04*sin(t*42))
 }
 function draw(c,i,mode,thunder){
   const {s,p,a}=c,t=i.time
   const root=car.root
   if(c.body){
     root.quaternion.copy(c.body.q)
     root.position.set(0,-cg,0).applyQuaternion(c.body.q).add(c.body.center)
   }else{
     root.rotation.set(c.pitch,-a,c.roll,'YXZ')
     root.position.set(p.x,c.y,p.z)
   }
   root.updateMatrixWorld()
   i.car=root
   vars.vehicle.value.set(p.x,c.y,p.z,c.body?-1:i.brake)
   vars.heading.value.set(sin(a),-cos(a))
   Object.assign(i,storm.update(c,t,i.dt,thunder))
   light.tick(s,t,i.flash,i.rain)
   forest.update(s,t,i.wind,i.flash)
   falls.update(s,t,i.wind,i.flash)
   bridge.update(s,t,i.flash)
   terrain(s);signage(s)
   car.update({...i,spin:c.spin,steer:c.steer,travel:c.wheels.map(w=>w.travel)})
   spray.update(i)
   shot(c,i,c.crash?'chase':mode)
   fx.render(scene,abs(c.v),t,root,i)
 }
 function resize(w,h,scale=1){
   camera.aspect=w/h
   renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
   fx.resize(canvas.width,canvas.height)
 }
 return {renderer,scene,car,camera,fx,draw,resize,light,vars,reset(){cut=true;spray.reset()}}
}
