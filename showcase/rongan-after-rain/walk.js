import * as THREE from 'three';
import {createCity} from './city.js';
import {createCrowd} from './crowd.js';
import {loadAssets} from './assets.js';

function collisionIndex(boxes) {
  const cells=new Map(), step=6;
  for(const box of boxes){
    for(let x=Math.floor((box.minX-.4)/step);x<=Math.floor((box.maxX+.4)/step);x++){
      for(let z=Math.floor((box.minZ-.4)/step);z<=Math.floor((box.maxZ+.4)/step);z++){
        const key=x+','+z;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(box);
      }
    }
  }
  return (x,z,radius)=>{
    const boxes=cells.get(Math.floor(x/step)+','+Math.floor(z/step))||[];
    return boxes.some(b=>{
      const dx=x-THREE.MathUtils.clamp(x,b.minX,b.maxX),dz=z-THREE.MathUtils.clamp(z,b.minZ,b.maxZ);
      return dx*dx+dz*dz<radius*radius;
    });
  };
}

export async function createWalk(container,callbacks){
  callbacks.progress(.03);
  const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  const camera=new THREE.PerspectiveCamera(67,1,.065,340);camera.rotation.order='YXZ';
  const scene=new THREE.Scene();
  const assets=await loadAssets(n=>callbacks.progress(.05+.63*n));
  const city=createCity(scene,assets);callbacks.progress(.78);
  const crowd=createCrowd(scene,city,assets);
  await crowd.ready;
  const staticCollision=collisionIndex(city.colliders);
  const player={...city.spawn,pitch:0};
  const keys=new Set(), pad={x:0,z:0};
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let quality='auto', autoScale=1, moving=false, active=false, last=0, frame=0, sinceHud=.2, phase=0, slowTime=0, average=1/60;
  let dragging=null, stickPointer=null, hadLock=false;
  const surface=renderer.domElement;container.appendChild(surface);
  const stick=document.querySelector('#stick'),thumb=stick.firstElementChild;
  function resize(){
    const cap=quality==='low'?.78:quality==='high'?1.65:Math.min(1.32,autoScale);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,cap));
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  }
  let groundLevel=0;
  function placeCamera(dt=0){
    const surface=city.supportAt(player.x,player.z), height=surface?.height ?? 0;
    groundLevel=dt?THREE.MathUtils.damp(groundLevel,height,17,dt):height;
    player.shop=surface?.shop;
    camera.position.set(player.x,groundLevel+1.64+(!reduce&&moving?.022*Math.sin(phase):0),player.z);
    camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
  }
  function blocked(x,z,previousX,previousZ){
    const b=city.bounds, r=.26;
    if(x<b.minX+r||x>b.maxX-r||z<b.minZ+r||z>b.maxZ-r||staticCollision(x,z,r))return true;
    return crowd.blocksMove(x,z,previousX,previousZ,r);
  }
  function move(dt){
    let strafe=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+pad.x;
    let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-pad.z;
    const length=Math.hypot(strafe,forward);moving=length>.045;if(!moving)return;
    if(length>1){strafe/=length;forward/=length;}
    const distance=(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.7:3.45)*dt;
    const dx=(Math.cos(player.yaw)*strafe-Math.sin(player.yaw)*forward)*distance;
    const dz=(-Math.sin(player.yaw)*strafe-Math.cos(player.yaw)*forward)*distance;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
    for(let i=0;i<steps;i++){
      if(!blocked(player.x+dx/steps,player.z,player.x,player.z))player.x+=dx/steps;
      if(!blocked(player.x,player.z+dz/steps,player.x,player.z))player.z+=dz/steps;
    }
    phase+=distance*3.05;
  }
  function tick(now){
    if(!active)return;
    const elapsed=last?(now-last)/1000:1/60,dt=Math.min(.08,elapsed);last=now;
    move(dt);placeCamera(dt);crowd.update(dt,player);city.update?.(dt,camera);
    renderer.render(scene,camera);
    sinceHud+=dt;if(sinceHud>.12){callbacks.position(player);sinceHud=0;}
    if(quality==='auto'){
      average+=.05*(Math.min(elapsed,.15)-average);
      slowTime=average>.04?slowTime+dt:0;
      if(slowTime>2&&autoScale>.7){autoScale=Math.max(.7,autoScale-.12);slowTime=0;resize();}
    }
    frame=requestAnimationFrame(tick);
  }
  function look(dx,dy,sensitivity){
    player.yaw-=dx*sensitivity;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*sensitivity,-1.23,1.38);
  }
  async function lock(){
    if(!active||!matchMedia('(pointer:fine)').matches||!surface.requestPointerLock||document.pointerLockElement)return;
    try{await surface.requestPointerLock();}catch{/* Drag remains available. */}
  }
  surface.addEventListener('pointerdown',e=>{
    if(!active)return;
    if(e.pointerType==='mouse'&&!document.pointerLockElement)lock();
    if(!document.pointerLockElement){dragging={id:e.pointerId,x:e.clientX,y:e.clientY};surface.setPointerCapture(e.pointerId);}
  });
  surface.addEventListener('pointermove',e=>{
    if(!active||document.pointerLockElement||dragging?.id!==e.pointerId)return;
    look(e.clientX-dragging.x,e.clientY-dragging.y,e.pointerType==='mouse'?.0034:.0048);
    dragging.x=e.clientX;dragging.y=e.clientY;
  });
  surface.addEventListener('lostpointercapture',()=>{dragging=null;});
  document.addEventListener('mousemove',e=>{if(active&&document.pointerLockElement===surface)look(e.movementX,e.movementY,.00215);});
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===surface;
    if(hadLock&&!locked&&active)callbacks.pause();
    hadLock=locked;
  });
  function steer(e){
    const r=stick.getBoundingClientRect();
    const dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2;
    const radius=33,scale=Math.max(radius,Math.hypot(dx,dz));
    pad.x=dx/scale;pad.z=dz/scale;
    thumb.style.transform='translate('+pad.x*radius+'px,'+pad.z*radius+'px)';
  }
  function resetInput(){keys.clear();pad.x=pad.z=0;thumb.style.transform='';stickPointer=null;dragging=null;}
  stick.addEventListener('pointerdown',e=>{if(!active||stickPointer!==null)return;stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);steer(e);});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)steer(e);});
  stick.addEventListener('lostpointercapture',()=>{stickPointer=null;pad.x=pad.z=0;thumb.style.transform='';});
  const moveKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  window.addEventListener('keydown',e=>{if(active&&moveKeys.has(e.code)){e.preventDefault();keys.add(e.code);}});
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{if(active)callbacks.pause();});
  window.addEventListener('resize',resize);
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();callbacks.lost();});
  resize();placeCamera();city.update?.(0,camera);crowd.update(0,player);
  callbacks.progress(.92);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  renderer.render(scene,camera);callbacks.progress(1);
  return {
    city,player,counts:crowd.counts,
    setQuality(value){quality=value;city.setQuality?.(value);crowd.setQuality?.(value);resize();},
    run(requestLock=false){if(active)return;active=true;last=0;frame=requestAnimationFrame(tick);if(requestLock)lock();},
    stop(){active=false;cancelAnimationFrame(frame);resetInput();if(document.pointerLockElement===surface)document.exitPointerLock();},
    travel(point){
      // Choose a free point close to the road centre, including when a walker occupies it.
      const offsets=[[0,0],[.75,0],[-.75,0],[0,.85],[0,-.85],[1.3,1.3],[-1.3,-1.3]];
      const free=offsets.find(([dx,dz])=>!staticCollision(point.x+dx,point.z+dz,.26)&&!crowd.blocks(point.x+dx,point.z+dz,.26))||[0,0];
      Object.assign(player,{x:point.x+free[0],z:point.z+free[1],yaw:point.yaw,pitch:0});placeCamera();callbacks.position(player);
    },
  };
}
