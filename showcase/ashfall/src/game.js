import {signal} from './extraction.js'
import {navigation} from './navigation.js'
import {input} from './input.js'
import {hud} from './hud.js'
import * as T from 'three'
import {town} from './town.js'
import {createActor,loadActors} from './actors.js'
import {createViewmodel} from './viewmodel.js'
import {effects} from './effects.js'

const V=(...a)=>new T.Vector3(...a)

const {clamp,damp,lerp}=T.MathUtils
const {sin,cos,hypot,max,min,abs,PI}=Math
const reinforcements=[[-3.2,-7,0],[6.2,-9,0],[-14.5,-18,6],[12.6,-14,6],[-5.5,-10.5,12],[4.2,-7.65,12]]
const squads=[
 [-.64,11],[-2.55,5.3],[4.35,1.41],
 [-1.7,-6.45],[5.12,-8.54],[-5.4,-13.18],
 [3.4,-20.63],[-7.85,-24.7],[9.92,-30.15],[-2.95,-33.6]
]

export async function createGame(canvas,audio,settings,touch,finish,isPlaying,pause){
  const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance',alpha:false})
  renderer.autoClear=false
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.05,128)
  const [map]=await Promise.all([town(scene),loadActors()])
  const fx=effects(scene)
  const overlay=createViewmodel()
  const spawns=[...squads,...reinforcements]
  const actors=spawns.map(([x,z])=>{
    const a=createActor()
    scene.add(a.root)
    a.root.traverse(mesh=>mesh.castShadow=false)
    a.root.position.set(x,0,z)
    return a
  })
  function resize(){
    const aspect=innerWidth/innerHeight
    const scale={low:touch?1:.77,normal:touch?1.35:1,high:1.6}[settings.quality]
    renderer.setPixelRatio(min(devicePixelRatio,scale,2100/innerWidth))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=aspect;camera.updateProjectionMatrix()
  }
  function draw(dt,pose){
    map.update(dt,camera)
    fx.update(dt,camera)
    overlay.update(dt,{aspect:camera.aspect,...pose})
    renderer.clear()
    renderer.render(scene,camera)
    renderer.clearDepth()
    renderer.render(overlay.scene,overlay.camera)
  }
  const nav=navigation(map.solids),ui=hud(touch)
  const exit=V(1,0,-34.65)
  const flare=signal(scene,V(-.65,0,-35.05))
  const enemies=actors.map((a,i)=>({actor:a,at:a.root.position,group:i<3?0:i<6?1:i<squads.length?2:4,i}))
  const p={at:new T.Vector3()}
  const config={
    easy:{damage:8,accuracy:.22,cadence:1.9,delay:4.4},
    regular:{damage:11,accuracy:.34,cadence:1.56,delay:3.45},
    hard:{damage:15,accuracy:.46,cadence:1.21,delay:2.5}
  }
  const rand=(lo,hi)=>lo+(hi-lo)*Math.random()
  const dist=a=>hypot(a.x-p.at.x,a.z-p.at.z)
  let stage=0,stageTime=0,step=0,checkpoint=null
  function reset(resume=false){
    Object.assign(p,{yaw:0,pitch:.002,swayX:0,swayY:0,ammo:30,reserve:120,aim:0,run:0,crouch:0,
      phase:0,move:0,time:0,shots:0,hits:0,kills:0,reload:0,kick:0,cooldown:0,hp:100,
      pain:0,bearing:0,injured:-10,rattle:0,vx:0,vz:0})
    p.at.set(0,1.63,24)
    step=stageTime=0
    if(resume&&checkpoint){
      Object.assign(p,checkpoint)
      p.at.copy(exit);p.at.y=1.63
      p.yaw=PI;stage=4;p.countdown=21;p.outside=p.turnAround=false
    }else{
      checkpoint=null;stage=0
    }
    for(const e of enemies){
      const [x,z]=spawns[e.i]
      e.at.set(x,0,z)
      Object.assign(e,{hp:100,dead:false,hit:0,firing:0,active:false,cooldown:0,strafe:rand(1.4,3.2),
        sign:e.i%2?-1:1,burst:0,blind:0,speed:0,age:0})
      e.deployed=e.group!==4&&!checkpoint
      e.actor.root.visible=e.deployed
      e.actor.root.rotation.y=0
      e.actor.update(0,e)
    }
    flare(p.time,stage>=3)
    fx.reset();ui.reset();controls.clear()
    camera.position.copy(p.at);camera.rotation.set(0,p.yaw,0,'YXZ')
    camera.fov=64;camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    ui.update(0,p,camera,stage,p.kills,squads.length,null,true)
    draw(0,p)
  }

  function turn(x,y){
    if(!x&&!y)return
    const k=(.00046+settings.sensitivity*.000033)*(1-p.aim*.48)
    p.yaw-=x*k;p.pitch=clamp(p.pitch-y*k,-1.39,1.37)
    p.swayX=clamp(p.swayX+x*.009,-1,1)
    p.swayY=clamp(p.swayY+y*.009,-1,1)
  }
  function reload(){
    if(p.reload||p.ammo>=30||!p.reserve)return
    p.reload=.001
    audio.fx('reload')
  }
  const controls=input(canvas,touch,isPlaying,turn,reload)
  function player(dt,c){
    const fire=c.fire||c.pressed
    p.cooldown=max(-.024,p.cooldown-dt)
    p.kick=max(0,p.kick-dt/.13)
    p.pain=max(0,p.pain-dt/.78)
    p.rattle=damp(p.rattle,0,12,dt)
    p.swayX=damp(p.swayX,0,9,dt);p.swayY=damp(p.swayY,0,9,dt)
    if(p.time-p.injured>3.6)p.hp=min(100,p.hp+dt*20)
    if(p.reload){
      p.reload+=dt/1.45
      if(p.reload>=1){
        const n=min(30-p.ammo,p.reserve)
        p.ammo+=n;p.reserve-=n;p.reload=0
      }
    }
    const running=c.run&&c.y>.1&&!fire&&!c.crouch&&!c.focus&&!p.reload
    p.aim=damp(p.aim,c.focus&&!p.reload?1:0,16,dt)
    p.run=damp(p.run,+running,14,dt)
    p.crouch=damp(p.crouch,+c.crouch,13,dt)
    const speed=lerp(3.95,6.74,p.run)*(1-p.aim*.49)*(1-p.crouch*.48)
    const scale=speed/max(1,hypot(c.x,c.y))
    p.vx=damp(p.vx,(c.x*cos(p.yaw)-c.y*sin(p.yaw))*scale,16,dt)
    p.vz=damp(p.vz,(-c.y*cos(p.yaw)-c.x*sin(p.yaw))*scale,16,dt)
    const oldX=p.at.x,oldZ=p.at.z
    nav.move(p.at,p.vx*dt,p.vz*dt,.365)
    const d=hypot(oldX-p.at.x,oldZ-p.at.z)
    p.move=damp(p.move,min(d/dt/3.25,1),13,dt)
    p.phase+=d*2.42
    const n=Math.floor(p.phase/PI)
    if(n!==step){audio.fx(running?'sprint':'step',n%2?-.13:.13,c.crouch?.34:.8);step=n}
    const bob=settings.shake?p.move*(1-p.aim*.73):0
    p.at.y=1.63-.69*p.crouch+.028*bob*sin(p.phase*2)
    camera.position.copy(p.at)
    const shake=settings.shake?p.rattle:0
    camera.rotation.set(p.pitch+p.kick*.008+shake*.028,p.yaw,cos(p.phase)*bob*.008+sin(p.time*46)*shake*.018,'YXZ')
    const fov=64+5*p.run-27*p.aim+max(0,1-camera.aspect)*22
    if(abs(camera.fov-fov)>.015){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld()
    if(fire&&p.cooldown<=0&&!p.reload)shoot()
    c.pressed=false
  }
  // Test the cast against three overlapping body volumes. Shortening the ray
  // at the first solid keeps both high and low cover effective.
  const ray=new T.Ray(),sphere=new T.Sphere(),contact=V()
  function shoot(){
    if(p.ammo<=0){audio.fx('empty');p.cooldown=.23;reload();return}
    const origin=camera.position
    const dir=camera.getWorldDirection(V())
    const spread=(.0017+p.move*.007+p.kick*.016)*(1-p.aim*.91)
    dir.x+=rand(-spread,spread);dir.y+=rand(-spread,spread);dir.z+=rand(-spread,spread)
    dir.normalize()
    ray.set(origin,dir)
    const wall=nav.ray(origin,dir)
    let distance=wall?.distance??91,target=null,head=false
    for(const e of enemies){
      if(!e.deployed||e.dead)continue
      for(const [y,r] of [[1.61,.214],[1.18,.39],[.79,.333],[.4,.29]]){
        sphere.center.copy(e.at);sphere.center.y=y
        sphere.radius=r*(touch?1.29:1)
        if(!ray.intersectSphere(sphere,contact))continue
        const d=contact.distanceTo(origin)
        if(d<distance){distance=d;target=e;head=y>1.5}
      }
    }
    p.ammo--;p.shots++;p.kick=1;p.cooldown+=.108
    audio.fx('shot')
    const end=ray.at(distance,V())
    if(target){
      p.hits++
      target.hp-=head?105:39
      target.dead=target.hp<=0;target.hit=1
      target.cooldown=max(target.cooldown,.24)
      ui.hit(target.dead)
      if(target.dead){
        p.kills++
        ui.feedback(head?'精準擊倒':'擊倒敵軍',.83)
        audio.fx('kill')
      }else audio.fx('hit')
      fx.impact(end,dir.clone().negate(),true)
    }else if(wall){
      fx.impact(end,wall.normal)
      audio.fx('impact',0,min(.55,6/distance))
    }
    const start=camera.localToWorld(V(.155*(1-p.aim),-.133,-.78))
    if(distance>1)fx.tracer(start,end)
    if(!p.ammo){
      if(!p.reserve){p.reserve=30;ui.feedback('緊急補給　+30',1.7)}
      reload()
    }
  }
  function attack(e,level,d,u,dir){
    e.firing=1
    const aim=p.at.clone()
    const chance=level.accuracy*clamp(1.4-d*.022,.54,1.35)*(touch?.75:1)*(1-p.run*.3)
    const hit=Math.random()<chance
    const pan=clamp((-dir.x*cos(p.yaw)+dir.z*sin(p.yaw)),-1,1)
    audio.fx('enemy',pan,min(.93,10/d))
    const start=u.addScaledVector(dir,.74)
    if(hit){
      p.hp=max(0,p.hp-level.damage)
      p.injured=p.time;p.pain=1;p.rattle=1
      p.bearing=Math.atan2(-dir.x,dir.z)
      audio.fx('hurt',pan*.55,.78)
    }else{
      aim.y+=rand(-1.36,.62)
      aim.x+=rand(-1.75,1.75);aim.z+=rand(-1.75,1.75)
      const line=aim.clone().sub(start).normalize()
      const surface=nav.ray(start,line,d+8)
      if(surface){
        aim.copy(surface.point);fx.impact(aim,surface.normal)
        if(dist(aim)<4)audio.fx('impact',pan,.54)
      }else aim.addScaledVector(line,4)
    }
    fx.tracer(start,aim,true)
  }
  function brain(e,dt){
    const level=config[settings.difficulty],d=max(.01,dist(e.at))
    e.firing=max(0,e.firing-dt/.145);e.hit=max(0,e.hit-dt/.17);e.speed=0
    if(e.dead){e.actor.update(dt,e);return}
    if(!e.active&&(e.group===4||(stage>=e.group&&d<25)||d<11||e.hp<100)){
      e.active=true
      e.cooldown=(e.group===4?2.6:e.group===0&&p.time<1?level.delay:1.1)+rand(.08,.95)
    }
    if(e.active){
      const eyes=V(e.at.x,1.42,e.at.z),dir=p.at.clone().sub(eyes)
      const length=dir.length();dir.normalize()
      const visible=!nav.ray(eyes,dir,length)
      e.blind=visible?0:e.blind+dt
      e.aimPitch=Math.asin(dir.y)
      e.actor.root.rotation.y=Math.atan2(dir.x,dir.z)
      e.cooldown-=dt;e.strafe-=dt;e.age+=dt
      if(e.strafe<0){e.sign*=-1;e.strafe=rand(1.4,3.4)}
      let dx=0,dz=0
      if(!visible||d>(e.group===4?10.2:17.9)){
        const path=nav.chase(e.at,p.at)
        dx=path.x*2.55;dz=path.z*2.55
      }else if(e.age>1.18&&e.burst===0&&e.strafe>1.3){
        const advance=d<3.7?-1.4:d>12?.9:0
        dx=e.sign*dir.z*.98+dir.x*advance
        dz=-e.sign*dir.x*.98+dir.z*advance
      }
      // Keep neighbouring soldiers and the player's capsule separated.
      const separate=(v,range)=>{
        const x=e.at.x-v.x,z=e.at.z-v.z,k=max(.01,hypot(x,z))
        if(k<range){dx+=x/k*(range-k)*5;dz+=z/k*(range-k)*5}
      }
      separate(p.at,1.53)
      for(const other of enemies)if(other!==e&&other.deployed&&!other.dead)separate(other.at,1.18)
      const x=e.at.x,z=e.at.z
      nav.move(e.at,dx*dt,dz*dt)
      e.speed=hypot(e.at.x-x,e.at.z-z)/dt
      if(!visible)e.cooldown=max(.44,e.cooldown)
      if(visible&&e.cooldown<=0&&d<31&&e.hit<.55){
        attack(e,level,d,eyes,dir)
        e.burst=(e.burst+1)%2
        e.cooldown=e.burst?.168:level.cadence*rand(.85,1.42)
      }
    }
    e.actor.update(dt,e)
  }
  function tick(dt,locked){
    p.time+=dt;stageTime+=dt
    player(dt,controls.read(dt))
    for(const e of enemies){
      if(!e.deployed&&e.group===4&&stage===4&&stageTime>=spawns[e.i][2]){
        e.actor.root.visible=e.deployed=true
      }
      if(e.deployed)brain(e,dt)
    }
    let left=enemies.filter(e=>e.deployed&&e.group===stage&&!e.dead)
    while(!left.length&&stage<3){
      stage++;stageTime=0
      audio.fx('objective')
      if(stage!==3){
        p.reserve+=30
        ui.feedback('區域已清空　／　彈藥 +30',2.4)
        const at=stage===1?V(3.61,.87,2.81):V(8.05,.89,-18.71)
        fx.blast(at);audio.fx('blast',.35,.84)
        p.rattle=.84
      }else ui.feedback('街區安全　／　前往撤離點',3.1)
      left=enemies.filter(e=>e.deployed&&e.group===stage&&!e.dead)
    }
    const range=dist(exit)
    if(stage===3&&range<2.65&&p.hp>0){
      stage=4;stageTime=0
      p.hp=100;p.pain=0;p.reserve+=60
      checkpoint={time:p.time,kills:p.kills,shots:p.shots,hits:p.hits,reserve:p.reserve}
      audio.fx('objective')
      ui.feedback('撤離訊號已發出　／　檢查點已儲存',3.1)
    }
    let target=null
    const nearest=left.sort((a,b)=>dist(a.at)-dist(b.at))[0]
    if(stage===4){
      p.outside=range>9
      if(p.outside)stageTime-=dt
      p.countdown=Math.max(0,Math.ceil(21-stageTime))
      const back=camera.getWorldDirection(V()).z<0
      p.turnAround=back&&stageTime<6&&!p.outside
      if(p.outside)target=exit
      else if(back&&nearest)target=nearest.at
      if(stageTime>=5&&stageTime-dt<5&&!p.outside){
        fx.blast(V(-10.7,1,-30));audio.fx('blast',.72);p.rattle=.76
      }
    }else if(stage===3)target=exit
    else if(nearest&&(left.length===1||!nearest.active||stageTime>22))target=nearest.at
    flare(p.time,stage>=3)
    ui.update(dt,p,camera,stage,p.kills,squads.length,target,locked)
    draw(dt,{...p,move:settings.shake?p.move:0})
    if(p.hp<=0||stage===4&&!p.outside&&p.countdown===0)finish(p.hp>0,p,!!checkpoint)
  }
  return {resize,clearInput:controls.clear,reset,tick}
}
