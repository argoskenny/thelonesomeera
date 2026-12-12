import * as THREE from 'three';
import { Navigation } from '../../shared/navigation';
import { bindNavigationUI } from '../../shared/navigation-ui';
import { toast } from '../../shared/ui';
import { VesperAudio } from './audio';
import { views, bounds } from './views';
import { loadPalette } from './materials';
import { buildBasilica } from './basilica';
import { buildClose } from './close';
import { buildQuarter } from './quarter';
import { buildSkyline } from './skyline';
import { buildCupolas } from './cupolas';
import { buildRamparts } from './ramparts';
import { bridgeSurface } from './bridge';
import { weather } from './weather';
import './style.css';

const byId = (id: string) => document.getElementById(id)!;
const coarse = matchMedia('(pointer: coarse)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function fail(message: string) {
  byId('loading').hidden = true;
  byId('error-text').textContent = message;
  byId('error').hidden = false;
}

function bindControls(nav: Navigation, canvas: HTMLCanvasElement, draw: () => void, select: (index:number) => void) {
  bindNavigationUI(nav);
  const updateUI = nav.onChange;
  const menu = byId('locations'), picker = byId('location');
  function closeMenu() {
    menu.hidden = true;
    picker.setAttribute('aria-expanded', 'false');
  }
  nav.onChange = () => {
    updateUI();
    byId('explore').textContent = nav.active ? '暫停漫遊' : '開始漫遊';
    byId('controls-hint').textContent = coarse ? '左側搖桿移動 · 右側滑動環顧' : 'WASD 移動 · Q 降 E 升 · F 切換模式';
    if (nav.active) closeMenu();
  };
  nav.onChange();
  views.forEach((view, index) => {
    const item = document.createElement('button');
    item.textContent = view.label;
    item.setAttribute('aria-current', String(index === 0));
    item.addEventListener('click', () => {
      select(index);
      byId('current-spot').textContent = view.name;
      Array.from(menu.children).forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
      closeMenu();
      picker.focus({ preventScroll: true });
    });
    menu.append(item);
  });
  picker.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    picker.setAttribute('aria-expanded', String(!menu.hidden));
  });
  document.addEventListener('pointerdown', e => {
    if (!(e.target as Element).closest('.spots')) closeMenu();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) { closeMenu(); picker.focus(); }
  });

  const audio = new VesperAudio();
  document.addEventListener('visibilitychange', () => audio.visibility());
  byId('audio').addEventListener('click', async () => {
    try {
      const enabled = await audio.toggle();
      byId('audio').setAttribute('aria-pressed', String(enabled));
      byId('audio').setAttribute('aria-label', enabled ? '關閉風聲與鐘聲' : '開啟風聲與鐘聲');
    } catch { toast('瀏覽器目前無法播放環境音。'); }
  });
  const full = byId('fullscreen');
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await byId('experience').requestFullscreen();
    } catch { toast('瀏覽器目前無法切換全螢幕。'); }
  });
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-pressed', String(!!document.fullscreenElement));
    full.setAttribute('aria-label', document.fullscreenElement ? '離開全螢幕' : '進入全螢幕');
  });
  byId('photo').addEventListener('click', () => {
    draw();
    canvas.toBlob(blob => {
      if (!blob) { toast('這次未能儲存照片，請再試一次。'); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '暮鐘之城-' + Date.now() + '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      toast('已儲存目前風景。');
    });
  });
}

async function init() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Only the air moves. Keep the entire sun shadow map between frames.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const canvas = renderer.domElement;
  const stage = byId('stage');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label','暮鐘之城 3D 環境。點擊開始自由飛行。');
  stage.append(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.12,1800);
  camera.position.copy(views[0].position);
  const m=await loadPalette();
  buildBasilica(scene,m);
  buildCupolas(scene,m);
  buildQuarter(scene,m);
  buildSkyline(scene,m);
  buildRamparts(scene,m);
  const {surfaces,obstacles}=buildClose(scene,m);
  const update=weather(scene,m.sky,coarse);
  const nav=new Navigation(camera,canvas,obstacles,views,bounds,[bridgeSurface(),...surfaces],true);
  nav.setMode('fly');
  let viewpoint=0, elapsed=0, pending=0;
  let ratio=Math.min(devicePixelRatio,coarse?1.35:1.7);
  function draw(){
    update(camera,elapsed);
    renderer.render(scene,camera);
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight;
    const portrait=Math.min(1,Math.max(0,(1.2-camera.aspect)/.7));
    camera.fov=views[viewpoint].fov+(viewpoint===0?26:14)*portrait;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(ratio,Math.sqrt(3600000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight);
    draw();
  }
  function select(index:number){
    nav.pause();
    clearTimeout(pending);
    // A short dip to black avoids flying through opaque buildings on long jumps.
    if (!reducedMotion.matches) stage.classList.add('switching');
    pending=window.setTimeout(()=>{
      nav.goTo(index);
      nav.update(2);
      nav.setMode(views[index].walk?'walk':'fly');
      viewpoint=index;
      resize();
      stage.classList.remove('switching');
    }, reducedMotion.matches?0:245);
  }
  window.addEventListener('resize',resize);
  bindControls(nav,canvas,draw,select);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    renderer.setAnimationLoop(null);
    nav.pause();
    fail('3D 繪圖已中斷，請重新載入暮鐘之城。');
  });
  resize();
  byId('loading').hidden=true;
  let previous=0, frames=0, sampleStart=0, lastFrame=0;
  renderer.setAnimationLoop((now:number)=>{
    if(document.hidden){ previous=sampleStart=frames=0;return; }
    const dt=previous?Math.min(.1,(now-previous)/1000):0;
    previous=now;
    nav.update(dt);
    if (!reducedMotion.matches) elapsed+=dt;
    if(!nav.active){
      frames=sampleStart=0;
      if(now-lastFrame<50&&!reducedMotion.matches)return;
      if(reducedMotion.matches) {
        camera.updateMatrix();
        if(camera.matrixWorld.equals(camera.matrix))return;
      }
    }else{
      if(!sampleStart)sampleStart=now;
      if(++frames>=70){
        if((now-sampleStart)/frames>34 && ratio>.85){
          ratio=Math.max(.85,ratio*.82);
          resize();
        }
        frames=sampleStart=0;
      }
    }
    lastFrame=now;
    draw();
  });
  Object.assign(window,{vesper:{get state(){return {
    position:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),
    mode:nav.mode,active:nav.active,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  };}}});
}

init().catch(error=>{
  console.error(error);
  fail('無法開啟暮鐘之城。請確認瀏覽器支援 WebGL 2、已開啟硬體加速，並檢查網路連線。');
});
