import {createBerth} from './evacuation.js'
import {createRuptures} from './rupture.js'
import {createInterior} from './interior.js'
import {createBossArt} from './bossArt.js'
import * as T from 'three'
import {createTidal} from './tidal.js'
import {createFoeArt} from './foeArt.js'
import {createCity} from './city.js'
import {createLight} from './light.js'
import {createRoute} from './foundry.js'
import {createFilm} from './film.js'
import {createArms,createHunter} from './actors.js'
import {createEffects,stretch} from './effects.js'
import {clamp,mix} from './course.js'
const vec=new T.Vector3()
const {damp}=T.MathUtils
export async function createView(canvas,game,options){
 const r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
 r.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.03,550)
 scene.add(cam)
 const light=await createLight(scene,r),film=createFilm(r,scene,cam)
 const city=createCity(scene)
 const first=await createRoute(scene,game.course(1),city.material)
 const second=await createRoute(scene,game.course(2),city.material,first.sheet)
 const third=await createRoute(scene,game.course(3),city.material,first.sheet)
 const routes=[null,first,second,third]
 const interior=createInterior(scene,city.material),beast=createBossArt(scene,city.material)
 const berth=createBerth(scene,city.material)
 const ruptures=createRuptures(scene,city.material)
 const effects=createEffects(scene,city,routes)
 const tidal=createTidal(scene,city.material)
 const garrison=createFoeArt(scene,city.material)
 const arms=createArms(cam)
 arms.group.traverse(m=>m.layers.set(1))
 const fill=new T.PointLight(0xffdea9,.31,1.61)
 fill.layers.set(1);fill.position.set(.32,.1,-.37);cam.add(fill)
 const cable=new T.Mesh(new T.CylinderGeometry(.008,.009,1,7),new T.MeshStandardMaterial({color:0x9c6231,metalness:.55,roughness:.27}))
 scene.add(cable)
 const hunters=game.hunters.map(()=>{
  const h=createHunter();scene.add(h.group)
  return h
 })
 const red=new T.PointLight(0xff2505,0,4)
 scene.add(red)
 let roll=0,fov=71,phase=0,height=0,prevY=0,exposure=1,lastS=0,shake=0
 let scale=1,w=0,h=0,avg=16,samples=0
 function resize(){
    const q=options.quality
    const pix=Math.min(window.devicePixelRatio,Math.sqrt([1080000,1770000,2304000][q]/(innerWidth*innerHeight)),[1,1.25,1.5][q])*scale
    w=Math.max(64,Math.round(innerWidth*pix));h=Math.max(64,Math.round(innerHeight*pix))
    cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
    film.resize(w,h)
 }
 function changeQuality(){scale=1;avg=16;samples=0;resize()}
 addEventListener('resize',resize);resize()
 function actorPose(p,menu,t,dt){
   const reduce=options.reduced?.22:1
   if(menu){
    cam.position.set(-3.2+Math.sin(t*.083)*1.67,6.96+.5*Math.sin(t*.19),5.9+Math.cos(t*.1)*1.6)
    cam.lookAt(2.5+Math.cos(t*.07)*1.9,9.7,-53)
    if(game.level===2){
      cam.position.set(-2.6+Math.sin(t*.14)*.9,6.8+Math.sin(t*.28)*.46,-8)
      cam.lookAt(-7.3,7.3,-56)
    }
    if(game.level===3){
      cam.position.set(-4.4+Math.sin(t*.21),5.9+Math.sin(t*.33)*.37,-3)
      cam.lookAt(-7.3,6.9,-35)
    }
    cam.fov=clamp(60*1.33/cam.aspect,57,76)
    cam.updateProjectionMatrix()
    return
   }
   phase+=dt*Math.min(12.6,p.speed*1.16)
   const stride=(p.ground&&!p.win?1:0)*Math.min(p.speed/10,1)*(1-p.slide)*reduce
   const turn=clamp((p.vx*Math.cos(p.yaw)-p.vs*Math.sin(p.yaw))*.004,-.058,.058)
   roll=damp(roll,(-p.wall*.178-turn)*reduce,10,dt)
   fov=damp(fov,70+Math.min(12,p.speed*.6)+reduce*(4*p.dash+.87*p.slide),7,dt)
   const caught=p.dead&&game.why==='caught',k=clamp(game.deathT*3.5,0,1)
   let pitch=p.pitch+stride*.0038*Math.sin(phase*2)-p.land*.021*reduce
   let yaw=p.yaw
   if(caught)pitch=mix(pitch,.063,k)
   if(p.dead&&!caught)pitch+=k*.39
   let focus=0
   const b=game.boss
   if(p.win&&b){
     const u=clamp(game.winT/1.37,0,1),turn=u*u*(3-2*u)
     const rise=clamp(game.winT/6.6,0,1)
     const angle=Math.atan2(b.ship.flyX,23+b.ship.flyS)
     const goal=Math.PI+angle
     yaw+=Math.atan2(Math.sin(goal-yaw),Math.cos(goal-yaw))*turn
     pitch=mix(pitch,.175-.135*rise,turn)
   }else if(p.dead&&game.why==='boss'){
     yaw=0;pitch=.55;roll=-.07
   }else if(b?.active){
     const under=b.phase==='under',d=b.s-p.s
     const approach=b.phase==='face'||b.phase==='duel'&&b.age<1.6
     focus=approach?clamp((65-d)/36,0,1)*clamp(1.5-(b.phase==='duel'?b.age:0),0,1):0
     if(Math.cos(yaw)>.7&&Math.abs(p.pitch)<.65){
       const lift=.104*clamp((155-d)/83,0,1)+.19*focus
       pitch+=lift*(under?0:clamp((d-7)/16,0,1))*(options.reduced?.54:1)
       if(under)pitch=mix(pitch,.034,clamp(b.pass*8,0,1))
     }
   }else if(p.win){
     const t=game.winT,u=T.MathUtils.smoothstep(t,0,.74)
     const launch=T.MathUtils.smoothstep(t,.87,2.22)
     const fall=T.MathUtils.smoothstep(t,2.53,4.54)
     const leave=T.MathUtils.smoothstep(t,4.65,6.21)
     pitch=mix(pitch,.49-.294*launch-.711*fall+.43*leave,u)
     yaw+=Math.atan2(Math.sin(.188-yaw),Math.cos(.188-yaw))*u-.482*launch
   }
   if(Math.abs(p.s-lastS)>9||Math.abs(prevY-p.y)>2.5||!height)height=p.y+1.55
   prevY=p.y;lastS=p.s
   const eye=(b&&p.win?0:p.y)+(caught?1.53:1.57-.79*p.slide)
   height=damp(height,eye,p.mantle>0?12:p.slide>.2?33:55,dt)
   if(p.height===1)height=Math.min(height,p.y+1.024)
   const jolts=reduce*(shake+p.hit*.42)
   shake=Math.max(0,shake-dt*2)
   const fly=b&&p.win?b.ship:null
   cam.position.set(p.x+(fly?.flyX||0)+.037*Math.cos(phase)*stride,
       height+stride*Math.sin(phase*2)*.032-p.land*.134*reduce+jolts*.078*Math.sin(t*56)+(fly?fly.flyY:p.win?2.42*T.MathUtils.smoothstep(game.winT,0,1.31)+game.winT*1.51:0),
       -p.s-(fly?.flyS||0))
   cam.rotation.set(pitch+.025*Math.cos(t*45)*jolts,-yaw,roll+stride*.007*Math.cos(phase)+(caught?.132*k:0), 'YXZ')
   cam.fov=fly?65+8*Math.max(0,1-game.winT):p.win?mix(fov,57,T.MathUtils.smoothstep(game.winT,.79,2.33)):caught?mix(fov,60,k):mix(fov,59,focus);cam.updateProjectionMatrix()
 }
 function actorsUpdate(p,menu,t,dt){
   arms.group.visible=!menu
   if(!menu)arms.update(p.win&&game.level===3?{...p,win:false,ground:true,speed:0,dash:0,slide:0}:p,t,dt)
   arms.group.position.x=p.win&&game.level!==3?-.314*T.MathUtils.smoothstep(game.winT,0,.86):0
   cable.visible=!!p.hook&&!menu
   if(cable.visible)stretch(cable,arms.muzzle.getWorldPosition(vec),p.hook)
   red.intensity=0
   for(const h of game.hunters){
    const obj=hunters[h.i],node=obj.group
    const caught=p.dead&&game.why==='caught'&&h===game.nearest
    node.visible=!menu&&h.active&&Math.abs(h.s-p.s)<65&&(!p.dead||caught)&&!p.win
    if(!node.visible)continue
    const a=Math.atan2(p.x-h.x,h.s-p.s)
    node.rotation.y=a
    node.scale.y=1
    node.position.set(h.x,h.y,-h.s)
    if(caught){
      const gap=1.14+.39*Math.exp(-game.deathT*8)
      node.scale.y=1
      node.position.set(p.x+gap*Math.sin(p.yaw),p.y,-p.s-gap*Math.cos(p.yaw))
      node.rotation.y=-p.yaw;red.position.copy(cam.position);red.intensity=1.76+Math.sin(t*32)*.41
    }
    obj.update(t,h.v,h.air,caught,h.duck)
   }
 }
 // Upload the boss geometry and compile the fire, smoke and grille shaders
 // while the briefing is up. Use the same lighting and HDR target format as
 // gameplay. The scene is restored before the visible pass in this frame.
 const ready=new Set()
 function primeFoundry(t,q){
   if(ready.has(q))return
   ready.add(q)
   const sample={...game,boss:{...game.boss,active:true,s:36,phase:'face'},
     rifts:[{...game.rifts[0],s:17,x:-2,y:3,age:.54,fired:true}]}
   beast.update(sample,t,false,q,true)
   ruptures.explode({x:3,s:18,y:3,size:1.2},t-.25)
   ruptures.update(sample,t,false,cam)
   film.prime()
   ruptures.clear()
   // Warm both light rigs and the instanced flash material at 64 x 36.
   // Only a copied pose is used. The real deck and simulation stay put.
   const eye=cam.position.clone(),turn=cam.quaternion.clone()
   const dock={...sample,p:{...game.p,s:1813},winT:0}
   cam.position.set(0,3,-1813);cam.lookAt(0,8,-1842)
   berth.update(dock,t,q,false,cam,true);film.prime()
   dock.p.s=1840;dock.winT=3.42
   cam.position.set(-19,24,-1912);cam.lookAt(0,25,-1817)
   light.update(cam,t,q,false,true,false)
   berth.update(dock,t,q,false,cam,true);film.prime()
   cam.position.copy(eye);cam.quaternion.copy(turn)
   light.update(cam,t,q,false,options.reduced,true)
   berth.update(game,t,q,true,cam,true)
 }
 function animate(dt,t,menu){
   const p=game.p,q=options.quality,s=menu?0:p.s
   if(!menu&&dt>0&&dt<.12){
    avg=mix(avg,dt*1000,.064);samples++
    if(samples>=108){
      const ns=clamp(scale+(avg>19.7?-.08:avg<17.3?.04:0),.69,1)
      if(Math.abs(scale-ns)>.02){scale=ns;resize()}
      samples=0
    }
   }
   actorPose(p,menu,t,dt)
   actorsUpdate(p,menu,t,dt)
   const storm=game.level===2,inside=game.level===3
   city.root.visible=!inside
   first.base.visible=game.level===1
   third.base.visible=inside
   interior.update(cam,s,t,q,inside&&!(p.win&&game.winT>1.3),options.reduced)
   second.base.visible=storm
   const outside=inside&&s>1814
   light.update(cam,t,q,storm,options.reduced,inside&&!outside)
   if(inside&&s>1765)light.sky.visible=true
   if(outside)scene.fog.density=.0057
   const flash=berth.update(game,t,q,menu,cam,options.reduced)
   tidal.update(cam,s,t,q,storm,options.reduced)
   garrison.update(game,t,menu,q)
   if(!inside)city.update(cam.position.x,s,t,q)
   routes[game.level].update(s,t,q,menu)
   if(inside&&menu)primeFoundry(t,q)
   beast.update(game,t,menu,q,options.reduced)
   effects.update(game,t,menu,q)
   ruptures.update(game,t,menu,cam)
   const risk=menu?0:Math.max(p.hit*.85,p.threat>.71?(p.threat-.71)*(.67+.39*Math.cos(game.t*9)):0,p.dead?.42:0)
   exposure=damp(exposure,1.015+Math.max(0,-cam.rotation.x)*.21,3,dt)
   const lens=options.reduced?0:clamp((p.speed-13)*.024+.58*p.dash,0,.93)
   const stop=inside&&p.win?1-.47*T.MathUtils.smoothstep(game.winT,2.44,2.76)*(1-T.MathUtils.smoothstep(game.winT,4.05,5.9)):1
   film.render(!menu,menu||p.win?0:lens,risk,exposure*stop,t,q,flash,effects.spot)
 }
 // Compile first-use character, cable, wrist jet and incoming-fire programs under
 // the loading screen. Keep all gameplay state, clocks and sound untouched.
 function warmup(){
   const q=options.quality
   film.resize(160,90)
   animate(0,0,false)
   for(const {group} of hunters){
     group.visible=true;group.position.set(0,4,-2.2)
     group.rotation.y=0
   }
   cable.visible=true
   stretch(cable,new T.Vector3(-.22,5.3,-.4),new T.Vector3(1,7,-3))
   const sample={...game.p,dash:1,slide:.95,charge:.1,pitch:-.5}
   arms.update(sample,.25,.05)
   effects.update({...game,shots:[{x:0,s:3,y:4.1,at:1,spent:false}]},.2,false,q)
   film.render(true,.35,0,1,.2,q,0,effects.spot)
   for(let i=0;i<25;i++)arms.update(game.p,.3+i*.05,.05)
   resize()
 }
 warmup()
 function explode(e,t){
   ruptures.explode(e,t)
   effects.blast(e.x,e.y,e.s,t,e.size*.57)
 }
 function clear(){effects.clear();ruptures.clear();shake=0}
 return {r,cam,animate,explode,clear,effects,changeQuality,shake:(v)=>shake=Math.max(shake,v),stats:()=>({w,h,scale,avg,calls:r.info.render.calls,tris:r.info.render.triangles})}
}
