const $=id=>document.getElementById(id)

export function input(canvas,touch,enabled,turn,reload){
  const keys=new Set()
  const cmd={fire:false,pressed:false,focus:false,crouch:false,x:0,y:0}
  // Consume single presses separately from held fire, including quick clicks
  // that land between two animation frames.
  function trigger(down){
    cmd.fire=down
    if(down)cmd.pressed=true
  }
  function clear(){
    keys.clear()
    Object.assign(cmd,{fire:false,pressed:false,focus:false,crouch:false,x:0,y:0})
    $('focus').classList.remove('active')
    $('duck').classList.remove('active')
    $('stick').firstElementChild.style.transform=''
    lookId=stickId=null
  }
  addEventListener('keydown',e=>{
    if(!enabled()||e.repeat)return
    keys.add(e.code)
    if(e.code==='KeyR')reload()
    if(e.code==='KeyC')cmd.crouch=!cmd.crouch
    if(e.code==='ShiftLeft'||e.code==='ShiftRight')cmd.crouch=false
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onmousedown=e=>{
    if(!enabled()||touch)return
    if(e.button===0)trigger(true)
    if(e.button===2)cmd.focus=true
  }
  addEventListener('mouseup',e=>{
    if(touch)return
    if(e.button===0)trigger(false)
    if(e.button===2)cmd.focus=false
  })
  addEventListener('mousemove',e=>{
    if(!enabled()||touch)return
    if(document.pointerLockElement===canvas||e.buttons||e.target===canvas)turn(e.movementX,e.movementY)
  })
  // Direct pointer capture keeps simultaneous movement, look and fire separate.
  let lookId=null,stickId=null,lastX,lastY
  function control(el,start,move,end){
    el.onpointerdown=e=>{
      if(!enabled())return
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      start(e)
    }
    el.onpointermove=e=>{if(enabled()&&el.hasPointerCapture(e.pointerId))move?.(e)}
    el.onlostpointercapture=e=>end?.(e)
  }
  if(touch){
    control(canvas,e=>{
      if(lookId!==null)return
      lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY
    },e=>{
      if(lookId!==e.pointerId)return
      turn((e.clientX-lastX)*2.05,(e.clientY-lastY)*2.05)
      lastX=e.clientX;lastY=e.clientY
    },e=>{if(e.pointerId===lookId)lookId=null})
    control($('shoot'),()=>trigger(true),null,()=>trigger(false))
    control($('focus'),()=>{$('focus').classList.toggle('active',cmd.focus=!cmd.focus)})
    control($('duck'),()=>{$('duck').classList.toggle('active',cmd.crouch=!cmd.crouch)})
    control($('reload'),reload)
    const stick=$('stick')
    const push=e=>{
      if(e.pointerId!==stickId)return
      const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
      const k=Math.max(Math.hypot(x,y),45)
      cmd.x=x/k;cmd.y=-y/k
      stick.firstElementChild.style.transform='translate('+cmd.x*36+'px,'+(-cmd.y*36)+'px)'
    }
    control(stick,e=>{stickId=e.pointerId;push(e)},push,e=>{
      if(e.pointerId!==stickId)return
      stickId=null;cmd.x=cmd.y=0;stick.firstElementChild.style.transform=''
    })
  }
  function read(dt){
    if(!touch){
      cmd.x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
      cmd.y=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
    }
    cmd.run=touch?cmd.y>.86:keys.has('ShiftLeft')||keys.has('ShiftRight')
    const dir=k=>Number(keys.has('Arrow'+k))
    turn((dir('Right')-dir('Left'))*dt*875,(dir('Down')-dir('Up'))*dt*655)
    return cmd
  }
  return {clear,read}
}
