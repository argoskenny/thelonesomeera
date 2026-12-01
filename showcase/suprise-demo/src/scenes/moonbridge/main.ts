import * as THREE from 'three';
import { Navigation } from '../../shared/navigation';
import { bindNavigationUI } from '../../shared/navigation-ui';
import { toast } from '../../shared/ui';
import type { Obstacle, SceneView } from '../../shared/types';
import { CityAudio } from '../vertigo/audio';
import { buildBridge } from './bridge';
import { buildRiverfront } from './riverfront';
import { towpaths } from './river-city';
import { buildLife } from './life';
import { lightBridge } from './lighting';
import './style.css';

const byId = (id: string) => document.getElementById(id)!;
const coarse = matchMedia('(pointer: coarse)').matches;
const portrait = () => innerWidth / innerHeight < .92;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const openingPosition = () => v(.42, 1.7, portrait() ? 25 : 22);
const openingTarget = () => v(portrait() ? .38 : 1.65, portrait() ? 11.3 : 10.85, -35);
const paths = towpaths();
const views: SceneView[] = [
  { name: '橋南入口', label: '橋南入口', position: openingPosition(), target: openingTarget() },
  { name: '紫光拱下', label: '紫光拱下', position: v(2.4, 1.7, -8), target: v(-1, 7, -53) },
  { name: '橙紅橋跨', label: '橙紅橋跨', position: v(-2.8, 1.7, -70), target: v(.6, 6.1, -103) },
  { name: '沿欄望河', label: '沿欄望河', position: v(-3.9, 1.7, -42), target: v(-43, .45, -62) },
  { name: '河上回望', label: '河上回望', position: v(-78, 12, 10), target: v(.4, 5.2, -43) },
  { name: '北岸步道', label: '北岸步道', position: v(-24, 1.665, -125), target: v(-1, 4.35, -68) },
];
function fail(message: string) {
  byId('loading').hidden = true;
  byId('error-text').textContent = message;
  byId('error').hidden = false;
}

function bindControls(nav: Navigation, canvas: HTMLCanvasElement, draw: () => void) {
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
    byId('controls-hint').textContent = coarse ? '左側搖桿移動 · 右側滑動環顧' : 'WASD 移動 · 滑鼠環顧 · F 切換模式';
    if (nav.active) closeMenu();
  };
  nav.onChange();
  views.forEach((view, index) => {
    const item = document.createElement('button');
    item.textContent = view.label;
    item.setAttribute('aria-current', String(index === 0));
    item.addEventListener('click', () => {
      nav.setMode(index === 4 ? 'fly' : 'walk');
      nav.goTo(index);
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

  const audio = new CityAudio();
  byId('audio').addEventListener('click', async () => {
    try {
      const enabled = await audio.toggle();
      byId('audio').setAttribute('aria-pressed', String(enabled));
      byId('audio').setAttribute('aria-label', enabled ? '關閉河畔環境音' : '開啟河畔環境音');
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
      link.download = '夜渡光橋-' + Date.now() + '.png';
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
  let pixelRatio = Math.min(devicePixelRatio, coarse ? 1.5 : 1.7);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '夜渡光橋 3D 環境。點擊開始漫遊。');
  byId('stage').append(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x12192a);
  scene.fog = new THREE.FogExp2(0x202638, .0030);
  const fov = () => portrait() ? 77 : 50;
  const camera = new THREE.PerspectiveCamera(fov(), innerWidth / innerHeight, .08, 1800);
  camera.position.copy(views[0].position);
  camera.lookAt(views[0].target);
  lightBridge(scene, renderer);
  const manager = THREE.DefaultLoadingManager;
  const assetsReady = new Promise<void>((resolve, reject) => {
    manager.onLoad = resolve;
    manager.onError = url => reject(new Error('無法載入素材 ' + url.split('/').pop()));
  });
  manager.itemStart('moonbridge');
  buildBridge(scene);
  const obstacles: Obstacle[] = [];
  const water = buildRiverfront(scene, obstacles);
  const people = buildLife(scene);
  manager.itemEnd('moonbridge');
  await assetsReady;

  const deck = { x: 0, z: -43, w: 9.5, d: 150, y: 0 };
  const planter = { x: 0, z: -12, w: 1.16, d: 8, h: .72 };
  const anchor = { x: 0, z: -65.6, w: 3.44, d: 1.35, h: .39 };
  const nav = new Navigation(camera, canvas, [planter, anchor, ...obstacles], views,
    { minX: -110, maxX: 110, minZ: -165, maxZ: 80, maxY: 55 }, [deck, ...paths], true);
  const draw = () => renderer.render(scene, camera);
  bindControls(nav, canvas, draw);
  let lastPortrait = portrait();
  function resize() {
    const atOpening = !nav.active && camera.position.distanceTo(views[0].position) < .01;
    camera.aspect = innerWidth / innerHeight;
    camera.fov = fov();
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(innerWidth, innerHeight);
    views[0].position.copy(openingPosition());
    views[0].target.copy(openingTarget());
    if (atOpening && lastPortrait !== portrait()) nav.goTo(0);
    lastPortrait = portrait();
  }
  window.addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    fail('3D 繪圖已中斷，請重新載入夜渡光橋。');
  });
  water(0);
  people(0);
  draw();
  byId('loading').hidden = true;
  let last = 0, start = 0, frames = 0;
  renderer.setAnimationLoop((now: number) => {
    if (document.hidden) { last = 0; start = 0; frames = 0; return; }
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    nav.update(dt);
    if (!reducedMotion.matches) { water(dt); people(dt); }
    draw();
    if (!start) start = now;
    if (++frames >= 75) {
      if ((now - start) / frames > 40 && pixelRatio > .85) {
        pixelRatio = Math.max(.85, pixelRatio * .87);
        resize();
      }
      frames = 0; start = now;
    }
  });
  Object.assign(window, { moonbridge: { get state() { return {
    position: camera.position.toArray(), direction: camera.getWorldDirection(new THREE.Vector3()).toArray(),
    mode: nav.mode, active: nav.active, draws: renderer.info.render.calls, triangles: renderer.info.render.triangles,
  }; } } });
}
init().catch(error => {
  console.error(error);
  fail(error instanceof Error && error.message.startsWith('無法載入') ? error.message :
    '無法開啟夜渡光橋。請使用支援 WebGL 2 的瀏覽器，並開啟硬體加速。');
});
