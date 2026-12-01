import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ContactShadows } from '../raohe/contact-shadows';
import { Navigation } from '../../shared/navigation';
import { bindNavigationUI } from '../../shared/navigation-ui';
import type { SceneView } from '../../shared/types';
import { toast } from '../../shared/ui';
import { RiverSound } from './sound';
import { buildViaduct } from './viaduct';
import { buildHorizon } from './horizon';
import { buildRiver, pathX, riverObstacles } from './river';
import { buildEmbankment } from './embankment';
import './style.css';
const el = (id: string) => document.getElementById(id)!;
const touch = matchMedia('(pointer: coarse)').matches;
const portrait = () => innerWidth / innerHeight < .92;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const v = (x: number, y: number, z: number) => new THREE.Vector3(x,y,z);
const openingTarget = () => portrait() ? v(8.8,3.5,-12) : v(9.5,3.25,-12);
const views: SceneView[] = [
  { name:'橋下車道', label:'橋下車道', position:v(2.5,1.7,16), target:openingTarget() },
  { name:'水邊石欄', label:'水邊石欄', position:v(pathX(-11)+2.9,1.7,-11), target:v(18,2,-46) },
  { name:'河堤彎道', label:'河堤彎道', position:v(pathX(-34),1.7,-34), target:v(2.4,4.5,6) },
  { name:'彩繪橋墩', label:'彩繪橋墩', position:v(-1.6,1.7,5), target:v(-6.1,2.4,-3) },
  { name:'河面上空', label:'河面上空', position:v(25,15,33), target:v(-2,3,-12) },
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

  const ambience = new RiverSound();
  const audio = el('audio');
  audio.addEventListener('click',async()=>{
    try {
      const enabled = await ambience.toggle();
      audio.setAttribute('aria-pressed',String(enabled));
      audio.setAttribute('aria-label',enabled?'關閉河岸環境音':'開啟河岸環境音');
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
      link.href=url;link.download='橋下河灣-'+Date.now()+'.png';link.click();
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
  canvas.setAttribute('aria-label','橋下河灣 3D 環境。點擊開始移動，Esc 暫停。');
  el('stage').append(canvas);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xcbd7e3);
  scene.fog=new THREE.FogExp2(0xbdcad7,.0017);
  const fieldOfView=()=>portrait()?68:57;
  const camera=new THREE.PerspectiveCamera(fieldOfView(),innerWidth/innerHeight,.09,2000);
  camera.position.copy(views[0].position);
  camera.lookAt(views[0].target);

  scene.add(new THREE.HemisphereLight(0xe5eeff,0xa39983,1.3));
  const sun=new THREE.DirectionalLight(0xfff1dc,1.65);
  sun.position.set(35,65,16);sun.target.position.set(7,4,-22);
  Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,near:1,far:216});
  sun.shadow.mapSize.setScalar(touch?1024:2048);
  sun.castShadow=true;sun.shadow.bias=-.00025;sun.shadow.normalBias=.033;
  sun.shadow.intensity=.65;scene.add(sun,sun.target);

  const manager=THREE.DefaultLoadingManager;
  const decoded=new Promise<void>((resolve,reject)=>{
    manager.onLoad=resolve;
    manager.onError=url=>reject(new Error('無法載入場景素材 '+url.split('/').pop()));
  });
  manager.itemStart('riverbend-build');
  const skyLight=new HDRLoader().load(new URL('../assets/shirasagi/overcast.hdr',document.baseURI).href);
  skyLight.mapping=THREE.EquirectangularReflectionMapping;
  scene.environment=skyLight;
  scene.environmentIntensity=.32;
  scene.environmentRotation.y=2.0;
  const animateWater=buildRiver(scene);
  buildViaduct(scene);
  buildHorizon(scene);
  buildEmbankment(scene);
  manager.itemEnd('riverbend-build');
  await decoded;
  renderer.shadowMap.needsUpdate=true;
  const ground={x:-80,z:-76,w:240,d:260,y:0,heightAt:(x:number,z:number)=>{
    const offset=x-pathX(z);
    return offset>=-2.18 && offset<=4.05 ? 0 : undefined;
  }};
  const nav=new Navigation(camera,canvas,riverObstacles(),views,
    {minX:-166,maxX:112,minZ:-205,maxZ:48,maxY:44},[ground],true);

  let composer:EffectComposer|undefined;
  if(!touch && renderer.extensions.has('EXT_color_buffer_float')){
    const target=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{
      type:THREE.HalfFloatType,samples:Math.min(2,renderer.capabilities.maxSamples),depthTexture:new THREE.DepthTexture(innerWidth,innerHeight)
    });
    composer=new EffectComposer(renderer,target);
    composer.addPass(new RenderPass(scene,camera));
    composer.addPass(new ContactShadows(camera));
    composer.addPass(new OutputPass());
    composer.setPixelRatio(pixelRatio);
    composer.setSize(innerWidth,innerHeight);
  }
  renderer.info.autoReset=false;
  const draw=()=>{
    renderer.info.reset();
    if(composer)composer.render();else renderer.render(scene,camera);
  };
  setUpControls(nav,renderer,draw);
  let lastPortrait=portrait();
  function resize() {
    camera.aspect=innerWidth/innerHeight;
    camera.fov=fieldOfView();camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);renderer.setSize(innerWidth,innerHeight);
    composer?.setPixelRatio(pixelRatio);composer?.setSize(innerWidth,innerHeight);
    if (lastPortrait!==portrait() && !nav.active && camera.position.distanceTo(views[0].position)<.01) {
      views[0].target.copy(openingTarget());
      nav.goTo(0);
    }
    lastPortrait=portrait();
  }
  window.addEventListener('resize',resize);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();renderer.setAnimationLoop(null);
    fail('3D 繪圖已中斷，請重新載入橋下河灣。');
  });
  let last=0,elapsed=0,windowStart=0,frames=0;
  animateWater(0);draw();el('loading').hidden=true;
  renderer.setAnimationLoop((now:number)=>{
    if(document.hidden){last=0;return;}
    const dt=last?Math.min(.1,(now-last)/1000):0;
    last=now;
    nav.update(dt);
    if(!reducedMotion.matches) elapsed+=dt;
    animateWater(elapsed);
    draw();
    if(!windowStart)windowStart=now;
    if(++frames>=65){
      if((now-windowStart)/frames>42 && pixelRatio>.88){pixelRatio=Math.max(.88,pixelRatio*.87);resize();}
      frames=0;windowStart=now;
    }
  });
  Object.assign(window,{riverbend:{get state(){return {
    position:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),
    mode:nav.mode,active:nav.active,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  };}}});
}
init().catch(error=>{
  console.error(error);
  fail(error instanceof Error && error.message.startsWith('無法載入') ? error.message : '無法開啟橋下河灣。請使用支援 WebGL 2 的瀏覽器，並開啟硬體加速。');
});
