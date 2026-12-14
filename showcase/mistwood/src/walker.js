import * as T from 'three'
import {height,river,bank,path} from './world.js'

export const views=[
  ['杉林小徑',path(10),10,.084,-.102],
  ['淺灘',river(-14)-1.15,-14,.17,-.16],
  ['巨木谷',path(21.6),21.6,-.043,-.095],
  ['蕨林溪灣',path(-54),-54,-.015,-.084],
  ['林冠',river(-2),-2,.32,.89],
  ['暮光稜線',-47,16,.32,.034]
]
const clamp=T.MathUtils.clamp, lerp=T.MathUtils.lerp
const ease=(d,s)=>1-Math.exp(-d*s)
const $=id=>document.getElementById(id)
export function walker(ctx,actions){
  const {camera,colliders}=ctx,keys=new Set(),panel=$('settings')
  const canvas=ctx.renderer.domElement
  const state={x:0,z:0,yaw:0,pitch:0,speed:0,bob:1, crouch:false,sensitivity:1,cruise:false}
  const joy=$('stick'),nub=joy.firstElementChild
  let vx=0,vz=0,aimX=0,aimY=0,yy=0,eye=1.68,stride=0,head=0,next=0,drag=null,stick=null,right=0,forward=0,touched=false
  camera.rotation.order='YXZ'
  const grids=new Map()
  const hash=(x,z)=>Math.floor(x/4)*1000+Math.floor(z/4)
  for(const c of colliders){
    const r=c.r+.55
    for(let a=Math.floor((c.x-r)/4);a<=Math.floor((c.x+r)/4);a++)
    for(let b=Math.floor((c.z-r)/4);b<=Math.floor((c.z+r)/4);b++){
      const id=a*1000+b
      if(!grids.has(id))grids.set(id,[])
      grids.get(id).push(c)
    }
  }
  const empty=[]
  function resolve(x,z){
    x=clamp(x,-68,68);z=clamp(z,-68,68)
    for(let n=0;n<4;n++){
      const ground=height(x,z)
      let changed=false
      for(const c of grids.get(hash(x,z))||empty){
        const dx=x-c.x,dz=z-c.z,r=c.r+.218
        if(Math.abs(dx)>=r||Math.abs(dz)>=r||c.top<ground+.305)continue
        const len=Math.sqrt(dx*dx+dz*dz)
        if(len>=r)continue
        if(len<.0001){x+=r;changed=true;continue}
        x+=dx*(r-len)/len;z+=dz*(r-len)/len;changed=true
      }
      if(!changed)break
    }
    state.x=x;state.z=z
  }
  function floorY(x,z){
    let h=height(x,z)
    for(const c of grids.get(hash(x,z))||empty){
      if(!c.top||c.top>h+.31)continue
      const d=Math.hypot(c.x-x,c.z-z)/c.r
      if(d<=1.15)h=Math.max(h,lerp(c.top,h,T.MathUtils.smoothstep(d,.32,1.15)))
    }
    return h
  }
  function stop(){
    keys.clear();right=forward=vx=vz=0;stick=drag=null;joy.hidden=true
    state.cruise=false;state.speed=0
  }
  function jump(i,x,z,yaw,pitch){
    const v=views[i]||views[0]
    stop();resolve(x??v[1],z??v[2])
    yy=floorY(state.x,state.z)
    state.yaw=aimX=yaw??v[3];state.pitch=aimY=pitch??v[4]
    state.crouch=false;eye=1.68;stride=head=0
    $('crouch').classList.remove('active')
    camera.position.set(state.x,yy+eye,state.z)
    camera.rotation.set(aimY,-aimX,0,'YXZ')
    camera.updateMatrixWorld()
    actions.reset(i)
  }
  function turn(dx,dy,k){
    aimX+=dx*k*state.sensitivity
    aimY=clamp(aimY-dy*k*state.sensitivity,-1.48,1.52)
  }
  function toggleCrouch(){
    state.crouch=!state.crouch
    $('crouch').classList.toggle('active',state.crouch)
  }
  function start(){
    if(!touched){actions.begin();touched=true}
    actions.idle()
  }
  $('crouch').onclick=toggleCrouch
  $('run').onclick=()=>$('run').classList.toggle('active')
  const keylist=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','KeyC','KeyR','KeyH','KeyF','KeyM','KeyP','KeyG','ControlLeft','ControlRight','ShiftLeft','ShiftRight','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6']
  addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey&&e.code!=='ControlLeft')return
    if(e.code==='Escape'){actions.close();return}
    if(!keylist.includes(e.code))return
    if(e.target.type==='range'&&e.code.startsWith('Arrow'))return
    e.preventDefault()
    if(e.repeat)return
    if(e.code==='KeyP'){actions.settings();return}
    if(e.code==='KeyH'){actions.hide();return}
    if(e.code==='KeyF'){actions.screen();return}
    if(e.code==='KeyM'){actions.audio();return}
    if(e.code==='KeyR'){jump(0);return}
    if(e.code.startsWith('Digit')){jump(+e.code.at(-1)-1);return}
    keys.add(e.code)
    if(e.code==='KeyC'){toggleCrouch();return}
    if(e.code==='KeyG')state.cruise=!state.cruise
    if(/^(Key[WASD]|Arrow)/.test(e.code))state.cruise=false
    if(panel.hidden)start()
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',stop)
  document.addEventListener('visibilitychange',stop)
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    if(actions.close())return
    start()
    if(document.pointerLockElement===canvas)return
    canvas.setPointerCapture(e.pointerId)
    const pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
    if(e.pointerType==='touch'&&e.clientX<innerWidth*.43){
      stick=pointer;joy.hidden=false
      joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px'
      nub.style.transform=''
    }else drag=pointer
  })
  canvas.addEventListener('pointermove',e=>{
    if(stick&&e.pointerId===stick.id){
      const dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=Math.max(41,Math.hypot(dx,dy))
      right=dx/d;forward=-dy/d
      nub.style.transform='translate('+right*32+'px,'+(-forward*32)+'px)'
    }else if(drag&&e.pointerId===drag.id){
      turn(e.clientX-drag.x,e.clientY-drag.y,e.pointerType==='touch'?.0048:.00325)
      drag.x=e.clientX;drag.y=e.clientY
    }
  })
  function release(e){
    if(drag&&e.pointerId===drag.id)drag=null
    if(stick&&e.pointerId===stick.id){stick=null;right=forward=0;joy.hidden=true}
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release)
  canvas.addEventListener('dblclick',async e=>{
    if(e.pointerType!=='touch'&&!matchMedia('(pointer:coarse)').matches){
      try{await canvas.requestPointerLock()}catch{}
    }
  })
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.0022)
  })
  document.addEventListener('pointerlockchange',()=>{drag=null;if(!document.pointerLockElement)stop()})
  const key=(a,b)=>Number(keys.has(a)||keys.has(b))
  function update(dt,t){
    let f=forward+key('KeyW','ArrowUp')-key('KeyS','ArrowDown')
    const s=right+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
    if(state.cruise){
      const z=state.z
      if(z<=-66)state.cruise=false
      else {
        const theta=Math.atan2(path(z-1.65)-state.x,1.65)
        aimX+=Math.atan2(Math.sin(theta-aimX),Math.cos(theta-aimX))*ease(dt,3.8)
        f=1
      }
    }
    aimX+=(key('KeyE')-key('KeyQ'))*dt*1.45
    state.yaw=lerp(state.yaw,aimX,ease(dt,24));state.pitch=lerp(state.pitch,aimY,ease(dt,24))
    const crouching=state.crouch||key('ControlLeft','ControlRight')
    const sprint=key('ShiftLeft','ShiftRight')||$('run').classList.contains('active')
    const speed=(crouching?.83:sprint?3.46:state.cruise?1.23:1.65)/Math.max(Math.hypot(f,s),1)
    const a=Math.sin(state.yaw),b=Math.cos(state.yaw)
    vx=lerp(vx,(f*a+s*b)*speed,ease(dt,f||s?10:15))
    vz=lerp(vz,(-f*b+s*a)*speed,ease(dt,f||s?10:15))
    const ox=state.x,oz=state.z
    if(Math.abs(vx)+Math.abs(vz)>.0001){
      const steps=Math.max(1,Math.ceil(Math.hypot(vx,vz)*dt/.062))
      for(let i=0;i<steps;i++){
        const x=state.x+vx*dt/steps,z=state.z+vz*dt/steps
        const slope=(height(x,z)-height(state.x,state.z))*steps/Math.max(.001,Math.hypot(vx,vz)*dt)
        const ratio=1/(1+Math.max(0,slope-.2)*.64)
        resolve(lerp(state.x,x,ratio),lerp(state.z,z,ratio))
      }
    }
    const dist=Math.hypot(ox-state.x,oz-state.z)
    state.speed=dist/Math.max(dt,.001)
    stride+=dist*Math.PI/(sprint?1.13:crouching?.52:.79)
    if(stride>=next&&dist>.002){
      next=stride+Math.PI;ctx.life.step(state.x,state.z,state.speed)
    }
    const feet=floorY(state.x,state.z)
    yy=lerp(yy,feet,ease(dt,16));eye=lerp(eye,crouching?1.04:1.68,ease(dt,10))
    head=lerp(head,Math.min(1.4,state.speed/1.6),ease(dt,8))
    const bob=head*state.bob
    camera.position.set(state.x,yy+eye+Math.sin(stride*2)*.019*bob+Math.sin(t*1.55)*.002*state.bob,state.z)
    camera.rotation.set(state.pitch+.0018*bob*Math.sin(stride*2+.5),-state.yaw,.005*bob*Math.sin(stride),'YXZ')
    camera.updateMatrixWorld()
  }
  return {update,jump,state,stop}
}
