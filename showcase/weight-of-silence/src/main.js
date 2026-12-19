import * as T from 'three'
import clouds from '../assets/sky.webp'
import marble from '../assets/stone.webp'
import {wind,heaven,ocean} from './atmosphere.js'
import {film} from './film.js'
import {monument,quarry,throat,tracery} from './marble.js'
import {createWhale} from './whale.js'
import {ruin} from './ruins.js'
import {petals} from './petals.js'
import dawn from '../assets/dawn.webp'
import dusk from '../assets/dusk.webp'
import {choir} from './choir.js'
import {tide} from './tide.js'
import {breath} from './breath.js'
import {Sound} from './sound.js'

const $=q=>document.querySelector(q)
const smooth=(a,b,p)=>T.MathUtils.smoothstep(p,a,b)
const {sin,cos,exp,min,max,abs}=Math
const clamp=x=>max(0,min(3,x))
const cuts=[.21,.655,1.10,1.52,1.99,2.50]
const seats=[0,.315,.949,1.295,1.724,2.211,3.]
const chapterAt=p=>cuts.filter(at=>p>=at).length
const hashPosition=()=>seats[Number(location.hash.match(/^#act-([1-7])$/)?.[1]||1)-1]
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {lerp}=T.MathUtils
const canvas=$('#world'),sound=new Sound()
const boot=window.silenceBoot
async function start(){
 const model=boot.takeModel()
 await boot.stage(86,'解析材質')
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(36,1,.05,650),mirror=camera.clone()
 const loader=new T.TextureLoader()
 const [atlas,vein,day,nightfall]=await Promise.all([clouds,marble,dawn,dusk].map(url=>loader.loadAsync(url)))
 await boot.stage(89,'建構場景')
 day.colorSpace=nightfall.colorSpace=atlas.colorSpace=vein.colorSpace=T.SRGBColorSpace
 vein.wrapS=vein.wrapT=T.MirroredRepeatWrapping
 vein.anisotropy=4
 const u={}
 for(let key of ['time','echo','age','bob','impact','split','travel','burst','other','aspect','opening','touch','velocity','flash','focus'])u[key]={value:0}
 Object.assign(u,{dawn:{value:day},dusk:{value:nightfall},atlas:{value:atlas},vein:{value:vein},field:{value:wind()},fissure:{value:tracery()},cursor:{value:new T.Vector2(-5,-5)}})
 const post=film(renderer,u)
 const sky=heaven(u)
 scene.add(sky)
 const cubeRT=new T.WebGLCubeRenderTarget(256,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const probe=new T.CubeCamera(.01,50,cubeRT)
 probe.update(renderer,scene)
 const pmrem=new T.PMREMGenerator(renderer)
 scene.environment=pmrem.fromCubemap(cubeRT.texture).texture
 scene.environmentIntensity=.48
 cubeRT.dispose();pmrem.dispose()
 const fog=scene.fog=new T.FogExp2(0xc0d0d9,.0105)
 const sun=new T.DirectionalLight(0xfff2d9,2.9)
 sun.position.set(-9,7,.15)
 const rim=new T.DirectionalLight(0xffecd0,4.1)
 rim.position.set(4,6,-5)
 const hemi=new T.HemisphereLight(0xd4e8ff,0x6989ac,.68)
 const fire=new T.PointLight(0xff7331,0,8,2)
 fire.position.set(.06,5.83,2.41)
 scene.add(sun,rim,hemi,fire)
 const water=ocean(u),head=monument(u,model),rocks=quarry(u),leaves=petals(u)
 const hollow=throat(u)
 scene.add(water.mesh,head,rocks.rocks,leaves,hollow)
 const outer=new T.Group(),inner=new T.Group()
 scene.add(outer,inner)
 const stone=new T.MeshStandardMaterial({vertexColors:true,color:0x6c6458,roughness:.92})
 stone.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{other:u.other,vein:u.vein})
  s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsite=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 site;uniform float other;uniform sampler2D vein;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    float patina=texture2D(vein,(site.xy+site.zz*.53)*.36).g;
    float flake=texture2D(vein,site.xy*.176+site.zz*.054).g;
    if(flake<.185) discard;
    diffuseColor.rgb*=patina*.85;
   `).replace('#include <fog_fragment>',`
    #include <fog_fragment>
    float mist=.52*(1.-smoothstep(.0,4.,site.y))+.25;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.35,.414,.455),mist*(1.-other));
    gl_FragColor.rgb+=other*vec3(.145,.071,.063)*exp(-.32*max(site.y-2.,0.))*(.6+.71*flake);
   `)
 }
 function arch(seed,x,y,z,size,yaw,tilt,upside=false){
  const m=ruin(seed,stone)
  m.position.set(x,y,z);m.rotation.set(0,yaw,tilt+(upside?Math.PI:0))
  m.scale.setScalar(size)
  ;(upside?inner:outer).add(m)
  return m
 }
 arch(3,31,-1,-40,.73,-.51,-.06)
 arch(9,34,13,-62,.36,-.81,-.29)
 arch(0,-34,-.9,-38,.42,.48,.05)
 arch(1,-49,-2,-83,.66,.56,.016)
 arch(2,-24,1.0,-72,.33,.9,-.2)
 arch(3,-30,15.15,-73,1.23,.41,.14,true)
 arch(1,24.2,16.9,-74,1.23,-.65,-.13,true)
 arch(0,-15,16,-54,.56,.6,-.25,true)
 arch(2,13.8,18.5,-56,.46,-.83,-.32,true)
 const whale=createWhale()
 scene.add(whale.group)
 const skin=whale.group.children[0].material
 skin.transparent=true;const oldSkin=skin.onBeforeCompile
 skin.onBeforeCompile=(s,...a)=>{
  oldSkin(s,...a)
  Object.assign(s.uniforms,{time:u.time,field:u.field,other:u.other})
  s.fragmentShader='uniform float time,other;uniform sampler2D field;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 wp=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xy;
   float fogPattern=.58*texture2D(field,(wp*.92+time*.06)/256.).x+.42*texture2D(field,wp*2.8/256.).y;
   float veil=clamp(.8-.61*fogPattern+.13*(12.-wp.y),.12,.93);
   outgoingLight=mix(outgoingLight*.91,vec3(.015,.030,.048),veil*(1.-other));
   outgoingLight*=1.-other*.25;
   #include <opaque_fragment>
  `)
 }
 await boot.stage(91)
 const worlds=[{scene,camera,mirror,water:water.mesh,ring:water.ring},choir(u,scene.environment),tide(u,scene.environment),breath(u,scene.environment)]
 const pointer=new T.Vector2(),glide=new T.Vector2()
 const activeWorld=()=>worlds[p<1.1?0:p<1.99?1:p<2.50?2:3]
 let eventTime=-50,eventAct=-1,returning=false
 const transitions=[[1.057,1.143],[1.959,2.027],[2.456,2.545]]
 let auto=false,t=0,p=hashPosition(),goal=p,last=0,burst=-50,beat=-50,fracture=0,charge=0,lastTouch=-100,canHit=false
 let ratio=1,quality=1,baseline=0,frames=0,bad=0,good=0,refresh=0,forceSound=false,hasSound=false
 const labels=['The Surface','The Fracture','The Other Sea','The Sunken Choir','Heart of Glass','The Red Tide','First Breath']
 const title=$('h1'),hint=$('#hint'),scroll=$('#scroll'),chapter=$('.chapter')
 const toggle=$('#sound'),wave=$('.wave')
 for(const [i,h] of [6,15,24,12,20,13,7].entries()){
  const l=document.createElement('i');l.style.cssText='--h:'+h+'px;--d:-'+(i*.35)+'s';wave.append(l)
 }
 function resize(){
  const w=innerWidth,h=innerHeight
  ratio=u.aspect.value=w/h
  camera.aspect=mirror.aspect=ratio
  const scale=min(devicePixelRatio,Math.sqrt(3750000/(w*h)),2)*quality
  post.resize(Math.round(w*scale),Math.round(h*scale))
  baseline=performance.now()+1500;frames=0
 }
 u.aspect.value=innerWidth/innerHeight
 for(const [i,position] of [1.49,2.211,2.96].entries()){
  const w=worlds[i+1]
  u.travel.value=position
  w.update(position,0,0,0,u.aspect.value,0)
  await boot.stage(94+i,'準備光影')
  post.warm(w)
 }
 u.travel.value=p
 resize()
 addEventListener('resize',resize)
 function audio(active){
  hasSound=active
  if(active)sound.start().catch(()=>audio(false))
  sound.mute(!active)
  toggle.classList.toggle('on',active)
  toggle.setAttribute('aria-pressed',active)
  toggle.setAttribute('aria-label',active?'關閉聲音':'開啟聲音')
  toggle.lastElementChild.textContent=active?'Sound on':'Sound off'
 }
 function awaken(){if(!forceSound&&!hasSound)audio(true)}
 toggle.onclick=()=>{forceSound=true;audio(!hasSound)}
 const full=$('#full')
 if(!document.fullscreenEnabled)full.style.display='none'
 full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 document.onfullscreenchange=()=>{
  full.setAttribute('aria-label',full.title=document.fullscreenElement?'離開全螢幕':'全螢幕')
  full.querySelector('path').setAttribute('d',document.fullscreenElement?'M1 7H7V1M13 1V7H19M19 13H13V19M7 19V13H1':'M1 7V1H7M13 1H19V7M19 13V19H13M7 19H1V13')
 }
 let seeking=false
 const coarse=matchMedia('(pointer:coarse)')
 function manual(){
  // Cancel an automatic trajectory once. Retain untravelled wheel and swipe input.
  if(auto||seeking)goal=p
  auto=false;returning=false;seeking=false
 }
 function seek(to){
  auto=false;returning=to===0;goal=to;seeking=true
  if(returning)fracture=0
 }
 function skip(i){awaken();seek(seats[i%7])}
 $('.mark').onclick=()=>seek(0)
 chapter.onclick=()=>skip(chapterAt(seeking?goal:p)+1)
 window.addEventListener('hashchange',()=>{manual();p=goal=hashPosition();eventAct=-1})
 scroll.onclick=()=>{
  awaken()
  if(!auto&&p>2.962)seek(0)
  else {returning=false;seeking=false;auto=!auto;goal=p}
 }
 addEventListener('wheel',e=>{
  if(e.ctrlKey||!e.deltaY||!document.body.classList.contains('ready'))return
  e.preventDefault();manual()
  goal=clamp(goal+T.MathUtils.clamp(e.deltaY*(e.deltaMode===1?.008:.00041),-.145,.145))
 },{passive:false})
 addEventListener('keydown',e=>{
  if(!document.body.classList.contains('ready'))return
  if(['Home','End','ArrowDown','PageDown','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();manual()}
  if(['ArrowDown','PageDown','ArrowUp','PageUp'].includes(e.key)){awaken();goal=clamp(goal+(/Down/.test(e.key)?.075:-.075))}
  if(e.key==='Home')seek(0)
  if(e.key==='End')seek(3)
  if(!e.metaKey&&!e.altKey&&!e.ctrlKey&&/^[1-7]$/.test(e.key))skip(+e.key-1)
  if(e.key===' '&&!e.target.closest('button')){e.preventDefault();scroll.click()}
 })
 document.addEventListener('visibilitychange',()=>{last=0;baseline=performance.now()+1500;frames=0;if(hasSound)sound.mute(document.hidden)})
 const raycaster=new T.Raycaster(),surface=new T.Plane(vec(0,1,0),0)
 const hit=vec(),local=vec(),ellipsoid=new T.Sphere(vec(),1)
 const previousWater=vec()
 let lastRing=-10,startY=0,prevY=0,drag=false
 function point(e){
  pointer.set(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight)
  lastTouch=t
  u.cursor.value.copy(pointer)
  const world=activeWorld()
  raycaster.setFromCamera(pointer,world.camera)
  const r=raycaster.ray.clone()
  r.origin.sub(head.position)
  const inv=vec(.261,.249,.245)
  r.origin.multiply(inv);r.direction.multiply(inv).normalize()
  canHit=p<.445&&!!r.intersectSphere(ellipsoid,local)
  canvas.style.cursor=canHit||p>1.1?'pointer':'default'
  hint.style.left=e.clientX+47+'px';hint.style.top=e.clientY+'px'
  if(!canHit&&world.water?.visible&&raycaster.ray.intersectPlane(surface,hit)&&hit.distanceTo(world.camera.position)<55&&(t-lastRing>.095||previousWater.distanceTo(hit)>.81)){
   previousWater.copy(hit)
   world.ring(hit.x,hit.z,t,.79)
   lastRing=t
   sound.ripple(pointer.x,.6)
  }
 }
 canvas.onpointermove=e=>{
  point(e)
  if(e.pointerType==='touch'&&e.buttons){
   if(!drag&&Math.abs(e.clientY-startY)>5){manual();drag=true}
   if(!drag)return
   goal=clamp(goal+(prevY-e.clientY)/innerHeight*.42);prevY=e.clientY
  }
 }
 canvas.onpointerleave=()=>{lastTouch=-40;canHit=false;pointer.set(0,0)}
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  startY=prevY=e.clientY;drag=false
  point(e);awaken()
 }
 canvas.onpointerup=e=>{
  if(e.button!==0||drag)return
  point(e)
  if(canHit){
   burst=t
   fracture=min(.95,fracture+.28)
   sound.crack(.56+.43*fracture,pointer.x)
  }else if(p>=1.1){
   eventTime=t;eventAct=chapterAt(p)
   sound.awaken(eventAct+1,pointer.x)
   if(eventAct===6&&raycaster.ray.intersectPlane(surface,hit))activeWorld().ring(hit.x,hit.z,t,1.28)
  }else if(raycaster.ray.intersectPlane(surface,hit)){
   water.ring(hit.x,hit.z,t,1.5);sound.ripple(pointer.x,1)
  }
 }
 const aim=vec(),cam=vec(),skyDay=new T.Color(0xc8d5db),night=new T.Color(0x5e4240)
 let prevStage=-1,overPrompt=false
 scroll.onpointerenter=()=>{overPrompt=true}
 scroll.onpointerleave=()=>{overPrompt=false}
 scroll.onpointermove=()=>{overPrompt=true}
 scroll.addEventListener('click',()=>{overPrompt=false})
 function update(dt){
  let prev=p
  if(auto){
   let speed=.052-.014*smooth(.12,.32,p)+.022*smooth(.54,.8,p)-.012*smooth(.85,1.04,p)
   for(const at of [1.295,1.724,2.211,2.9])speed-=.016*Math.exp(-Math.pow((p-at)/.072,2))
   goal=clamp(goal+dt*speed)
   if(goal>=3)auto=false
  }
  const motion=seeking ? .32+.47*smooth(.37,1.81,abs(goal-p)) : .215
  p+=T.MathUtils.clamp((goal-p)*(1-exp(-5*dt)),-dt*(returning?.82:max(.32,motion)),dt*motion)
  if(abs(goal-p)<.00006){p=goal;seeking=false;returning=false}
  t+=dt
  const velocity=abs(prev-p)/dt
  glide.lerp(pointer,1-exp(-2.34*dt))
  const stage=chapterAt(p)
  u.age.value=stage===eventAct?min(25,t-eventTime):25
  u.echo.value=stage===eventAct?(1-exp(-u.age.value*9))*exp(-u.age.value*.81):0
  const age=t-burst,impact=exp(-age*1.13)*(1-exp(-age*12))
  const other=smooth(.242,.335,p),open=smooth(.59,.93,p)
  if(p>=.64&&prev<.64){beat=t}
  const flash=exp(-Math.pow((p-.645)/.032,2))*.055+exp(-Math.pow((t-beat-.23)/.389,2))*.91
  charge=lerp(charge,fracture,1-exp(-dt*3.05))
  const split=max(smooth(.105,.40,p),charge*.45)
  for(let [key,value] of Object.entries({time:t,travel:p,impact,other,opening:open,velocity,split,burst:age,flash,touch:1-smooth(.25,2.1,t-lastTouch)}))u[key].value=value
  const innerSea=smooth(.565,.77,p)
  if(p<1.143){
  const dive=smooth(.974,1.145,p)
  const tall=ratio<=1?1:0
  const fov=36+4*smooth(0,.37,p)+13*smooth(.25,.59,p)-11*open
  camera.fov=mirror.fov=fov
  camera.updateProjectionMatrix();mirror.updateProjectionMatrix()
  const approach=smooth(0,.405,p)
  const enter=smooth(.13,.46,p)
  
  const d=22.5+max(0,1.17/ratio-1)*8.8
  const pan=-min(4.65,2.19*ratio)*(1-tall*.58)
  const x=glide.x,y=glide.y
  const horizon=tall?.89+d*(3.75/(d-2.)+.023):3.20
  cam.x=(pan-1.05+(.85*x+.22*sin(t*.11)))* (1-approach)+2.2*sin(p*10.)*sin(approach*Math.PI)+innerSea*(.91*x+.32*sin(t*.15))
  cam.y=lerp(.89,5.63,approach)+(.35*y+.065*cos(t*.25))*(1-.88*approach+innerSea)-3.7*innerSea+.65*open
  cam.z=lerp(d,4.87,approach)-2.7*smooth(.34,.48,p)-13.1*smooth(.44,.70,p)-15.6*smooth(.59,1.,p)
  const idle=(1-enter)*.083*sin(t*.49)
  u.bob.value=idle-.94*(1-approach)
  rocks.rocks.position.y=u.bob.value
  fire.position.y=5.83+u.bob.value
  head.position.set(.0,5.56+idle-.94*(1-approach),0)
  head.rotation.set(.063+.025*sin(t*.15),-.024*cos(t*.19),.053+.014*cos(t*.31))
  aim.set(lerp(pan,-.06,approach)+.21*x*(1-enter+innerSea),lerp(horizon,5.63,approach)+.1*y*(1-enter),lerp(0,2.38,approach)-innerSea*39.-smooth(.38,.58,p)*5.)
  aim.z=min(aim.z,cam.z-1.7)
  const stair=smooth(.34,.43,p)
  const pitch=.013+.047*smooth(.37,.51,p)+.072*smooth(.56,.82,p)
  const focal=cam.z-aim.z
  aim.y=lerp(aim.y,cam.y+focal*(pitch+.008*y),stair)
  aim.x=lerp(aim.x,cam.x-focal*(.018*x+.003*sin(t*.21)),stair)
  cam.y=lerp(cam.y,.16,dive)
  cam.z-=6.*dive
  aim.z=min(aim.z,cam.z-3.)
  aim.y=lerp(aim.y,cam.y-.39*(cam.z-aim.z),dive)
  cam.y+=impact*.043*sin(age*26.);cam.x+=impact*.06*cos(age*27.)
  camera.position.copy(cam);camera.lookAt(aim)
  mirror.position.copy(cam);mirror.position.y*=-1;mirror.lookAt(aim.x,-aim.y,aim.z)
  const roll=.075*sin(p*3.142*3.)*sin(Math.PI*p)-dive*.19
  camera.rotateZ(roll);mirror.rotateZ(-roll)
  camera.updateMatrixWorld()
  leaves.geometry.instanceCount=(p>.574&&p<.97&&quality>.6)?24500:14900
  u.focus.value=max(1.7,cam.z-2.8)+smooth(.346,.69,p)*13.
  hollow.visible=p>.14&&p<.72;head.visible=p<.50;water.mesh.visible=true
  outer.visible=p<.31;inner.visible=p>.31
  fog.color.copy(skyDay).lerp(night,other)
  fog.density=.011+.009*other
  scene.environmentIntensity=.49-.37*other
  hemi.intensity=.38-.21*other
  sun.intensity=3.55-3.23*other
  rim.intensity=4.78-1.45*other
  fire.intensity=(2.+23.*split+94.*impact)*(1-smooth(.38,.56,p))
  rocks.draw(t,p,impact,age,other)
  const W=whale.group
  whale.update(t)
  skin.opacity=1-smooth(.201,.29,p)+smooth(.305,.43,p)
  stone.opacity=1-smooth(.236,.307,p)+smooth(.31,.47,p)
  if(stone.transparent!==(stone.opacity<.999)){stone.transparent=stone.opacity<.999;stone.needsUpdate=true}
  if(p<.293){
   W.position.set(lerp(-min(16.8,ratio*11)-2.3*sin(t*.047),(d+23)*ratio*.179+1.5-.64*sin(t*.12),tall),lerp(14.1,.86+(d+23)*Math.tan(Math.atan((horizon-.89)/d)+.20),tall)+.53*sin(t*.21),-23+1.2*sin(t*.16))
   W.scale.setScalar(tall?min(.52,ratio*.88):min(.84,ratio*.57))
   W.rotation.set(-.55,.32,-.13+.071*sin(t*.21))
  }else{
   W.position.set((3.3-open*3.96-1.98*sin(t*.091))*smooth(.42,1.28,ratio),5.25+.77*sin(t*.22),-46.-1.1*cos(t*.12))
   W.rotation.set(-.46,.52-.32*open,-.17+.1*cos(t*.23))
   W.scale.setScalar(min(1.07,ratio*1.045))
  }
  W.visible=p<.29||p>.305
  }
  sound.update(t,p,glide.x)
  if(prevStage!==stage){
   if(prevStage!==-1&&$('.end span').animate)$('.end span').animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:1150})
   prevStage=stage
   chapter.setAttribute('aria-label',chapter.title=stage===6?'回到第一幕':'前往第'+(stage+2)+'幕')
   chapter.firstElementChild.textContent='0'+(1+stage)
   $('.end span').textContent=labels[stage]
  }
  chapter.style.setProperty('--value',.04+.96*p/3)
  title.style.transform='translate3d('+(-glide.x*4-p*100)+'px,calc(-50% + '+(glide.y*3)+'px),0)'
  title.style.opacity=1-smooth(.008,.144,p)
  hint.style.opacity=canHit&&p<.39&&age>2&&lastTouch>0&&t-lastTouch<2?1:0
  const finished=p>2.962&&!auto
  const pause=auto&&(coarse.matches||overPrompt||t-lastTouch<1.6&&pointer.y<-.71&&(innerWidth<621?pointer.x>.38:Math.abs(pointer.x)<.28))
  const idle=!auto&&velocity<.004&&p>.045&&p<=2.962
  scroll.style.opacity=finished||pause||(!auto&&p<=.045)?1:idle?.77:0
  scroll.style.pointerEvents=auto||+scroll.style.opacity>0?'auto':'none'
  scroll.classList.toggle('return',finished)
  const prompt=finished?'Return to surface':auto?'Pause':p>.045?'Continue':coarse.matches?'Swipe to descend':'Scroll to descend'
  if(scroll.firstElementChild.textContent!==prompt)scroll.firstElementChild.textContent=prompt
 }
 function loop(now){
  const dt=last===0?1/60:min(.08,max(.001,(now-last)*.001));last=now
  update(dt)
  let i=0
  while(i<3&&p>=transitions[i][1])i++
  const blend=i<3?smooth(...transitions[i],p):0
  const render=w=>w.update?.(p,t,glide.x,glide.y,ratio,u.echo.value)
  if(blend)render(worlds[i+1])
  render(worlds[i])
  post.draw(worlds[i],blend?worlds[i+1]:null,blend)
  if(now>baseline){
   frames++
   if(now-baseline>2000){
    refresh=frames*1000/(now-baseline)
    bad=refresh<51?bad+1:0;good=refresh>58?good+1:0
    baseline=now;frames=0
    if(bad>=1&&quality>.56){quality=max(.56,quality-.12);bad=0;resize()}
    else if(good>=5&&quality<.99){quality=min(1,quality+.06);good=0;resize()}
   }
  }
  requestAnimationFrame(loop)
 }
 try{sound.prepare()}catch{/* fall back to the live audio graph */}
 await boot.stage(98,'繪製首幀')
 loop(performance.now())
 requestAnimationFrame(()=>boot.finish())
}
start().catch(err=>{console.error(err);boot.fail('無法啟動場景，請確認瀏覽器支援 WebGL 2。')})
