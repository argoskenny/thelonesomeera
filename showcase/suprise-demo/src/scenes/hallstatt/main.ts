import * as THREE from 'three';
import { Navigation } from '../../shared/navigation';
import { bindNavigationUI } from '../../shared/navigation-ui';
import type { SceneView } from '../../shared/types';
import { toast } from '../../shared/ui';
import { RiverAmbience } from '../hanami/ambience';
import { buildChurches } from './churches';
import { buildVillage } from './village';
import { buildLandscape } from './landscape';
import { makeBelvedere, overlookSurface } from './belvedere';
import { makeQuay } from './quay';
import { laneX, shoreX } from './land';
import './style.css';
const el = (id: string) => document.getElementById(id)!;
const touch = matchMedia('(pointer: coarse)').matches;
const portrait = () => innerWidth / innerHeight < .92;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const v = (x: number, y: number, z: number) => new THREE.Vector3(x,y,z);
const openingTarget = () => portrait() ? v(8.4,12.6,-34) : v(23.5,15.7,-34);
const views: SceneView[] = [
  { name:'湖畔眺台', label:'湖畔眺台', position:v(-2,13.2,35), target:openingTarget() },
  { name:'木棧船埠', label:'木棧船埠', position:v(shoreX(14)-6.8,2.57,14), target:v(1.5,6.1,-38) },
  { name:'尖塔湖堤', label:'尖塔湖堤', position:v(laneX(-34),2.75,-34), target:v(shoreX(-51)+7,10.6,-51) },
  { name:'山壁鐘樓', label:'山壁鐘樓', position:v(shoreX(6)+21,12.25,6), target:v(21.3,19,-21) },
  { name:'對岸全景', label:'對岸全景', position:v(-58,20,1), target:v(4,10,-31) },
];

function fail(message: string) {
  el('loading').hidden = true;
  el('error-text').textContent = message;
  el('error').hidden = false;
}

function setUpControls(nav: Navigation, renderer: THREE.WebGLRenderer, draw: () => void) {
  bindNavigationUI(nav);
  const navChange = nav.onChange;
  const locations = el('locations'), button = el('location');
  function closeMenu() {
    locations.hidden = true;
    button.setAttribute('aria-expanded','false');
  }
  nav.onChange = () => {
    navChange();
    el('explore').textContent = nav.active ? '暫停漫遊' : '開始漫遊';
    el('controls-hint').textContent = touch ? '左手移動 · 右手滑動環顧' : 'WASD 移動 · 滑鼠環顧 · F 切換模式';
    if (nav.active) {
      closeMenu();
      if (!touch && !document.pointerLockElement) el('movement-help').textContent = 'WASD 移動 · 拖曳環顧 · F 切換模式 · Esc 暫停';
    }
  };
  nav.onChange();
  views.forEach((view,index) => {
    const item = document.createElement('button');
    item.textContent = view.label;
    item.setAttribute('aria-current',String(index===0));
    item.addEventListener('click', () => {
      views[0].target.copy(openingTarget());
      nav.setMode(index===4?'fly':'walk');
      nav.goTo(index);
      el('current-spot').textContent = view.name;
      locations.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
      closeMenu();
      button.focus({preventScroll:true});
    });
    locations.append(item);
  });
  button.addEventListener('click',()=>{
    locations.hidden = !locations.hidden;
    button.setAttribute('aria-expanded',String(!locations.hidden));
  });
  document.addEventListener('pointerdown',event=>{if (!(event.target as Element).closest('.spots')) closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!locations.hidden){closeMenu();button.focus();}});

  const ambience = new RiverAmbience();
  const audio = el('audio');
  audio.addEventListener('click',async()=>{
    try {
      const enabled = await ambience.toggle();
      audio.setAttribute('aria-pressed',String(enabled));
      audio.setAttribute('aria-label',enabled?'關閉湖畔環境音':'開啟湖畔環境音');
    } catch { toast('瀏覽器目前無法播放環境音。'); }
  });
  document.addEventListener('visibilitychange',()=>ambience.update());
  const fullscreen = el('fullscreen');
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await el('experience').requestFullscreen();
    } catch { toast('瀏覽器目前無法切換全螢幕。'); }
  });
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement;
    fullscreen.setAttribute('aria-pressed',String(full));
    fullscreen.setAttribute('aria-label',full?'離開全螢幕':'進入全螢幕');
  });
  el('photo').addEventListener('click',()=>{
    draw();
    renderer.domElement.toBlob(blob=>{
      if(!blob) {toast('這次未能儲存照片，請再試一次。');return;}
      const link=document.createElement('a');
      const url=URL.createObjectURL(blob);
      link.href=url;link.download='霧湖山城-'+Date.now()+'.png';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),15000);toast('已儲存目前風景。');
    });
  });
}

async function init() {
  const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  let pixelRatio=Math.min(devicePixelRatio,touch?1.42:1.65);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth,innerHeight);
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','霧湖山城 3D 環境。點擊開始移動，Esc 暫停。');
  el('stage').append(canvas);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xd8e0dc);
  scene.fog=new THREE.FogExp2(0xc4cfca,.00138);
  const fieldOfView=()=>portrait()?54:39;
  const camera=new THREE.PerspectiveCamera(fieldOfView(),innerWidth/innerHeight,.09,2000);
  camera.position.copy(views[0].position);
  camera.lookAt(views[0].target);

  scene.add(new THREE.HemisphereLight(0xfffbef,0xb7b4a8,2.10));
  const sun=new THREE.DirectionalLight(0xfff7e8,1.78);
  sun.position.set(-53,72,34);sun.target.position.set(7,4,-22);
  Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,near:1,far:216});
  sun.shadow.mapSize.setScalar(touch?1024:2048);
  sun.castShadow=true;sun.shadow.bias=-.00025;sun.shadow.normalBias=.033;
  sun.shadow.intensity=.70;scene.add(sun,sun.target);

  const manager=THREE.DefaultLoadingManager;
  const decoded=new Promise<void>((resolve,reject)=>{
    manager.onLoad=resolve;
    manager.onError=url=>reject(new Error('無法載入場景素材 '+url.split('/').pop()));
  });
  manager.itemStart('hallstatt-construction');
  makeBelvedere(scene);
  const quay=makeQuay(scene,touch);
  const mountains=buildLandscape(scene);
  const obstacles=[...quay.obstacles, ...buildVillage(scene), ...buildChurches(scene)];
  manager.itemEnd('hallstatt-construction');
  await decoded;
  renderer.shadowMap.needsUpdate=true;
  const nav=new Navigation(camera,canvas,obstacles,views,
    {minX:-124,maxX:69,minZ:-106,maxZ:52,maxY:72},[...quay.surfaces,overlookSurface],true);

  const draw=()=>renderer.render(scene,camera);
  setUpControls(nav,renderer,draw);
  let lastPortrait=portrait();
  function resize() {
    camera.aspect=innerWidth/innerHeight;
    camera.fov=fieldOfView();camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);renderer.setSize(innerWidth,innerHeight);
    if (lastPortrait!==portrait() && !nav.active && camera.position.distanceTo(views[0].position)<.01) {
      views[0].target.copy(openingTarget());
      nav.goTo(0);
    }
    lastPortrait=portrait();
  }
  window.addEventListener('resize',resize);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();renderer.setAnimationLoop(null);
    fail('3D 繪圖已中斷，請重新載入霧湖山城。');
  });
  let last=0,elapsed=0,windowStart=0,frames=0;
  mountains(0);quay.animate(0);draw();el('loading').hidden=true;
  renderer.setAnimationLoop((now:number)=>{
    if(document.hidden){last=0;return;}
    const dt=last?Math.min(.1,(now-last)/1000):0;
    last=now;
    nav.update(dt);
    if(!reducedMotion.matches){elapsed+=dt;quay.animate(elapsed);mountains(elapsed);}
    draw();
    if(!windowStart)windowStart=now;
    if(++frames>=65){
      if((now-windowStart)/frames>42 && pixelRatio>.88){pixelRatio=Math.max(.88,pixelRatio*.87);resize();}
      frames=0;windowStart=now;
    }
  });
  Object.assign(window,{hallstatt:{get state(){return {
    position:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),
    mode:nav.mode,active:nav.active,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  };}}});
}
init().catch(error=>{
  console.error(error);
  fail(error instanceof Error && error.message.startsWith('無法載入') ? error.message : '無法開啟霧湖山城。請使用支援 WebGL 2 的瀏覽器，並開啟硬體加速。');
});
