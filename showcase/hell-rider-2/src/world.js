import { sidewalkPose } from './sidewalk.js';
import { doorPose, doorLength, doorThickness } from './car-door.js';
import * as THREE from 'three';
import { createAtlas, Batch, rngFrom } from './scenery-art.js';
import { makeHorizon } from './skyline.js';
import { buildSegment, makeSky, palette } from './scenery.js';
import { buildVehicle, buildLimb, buildHealthPickup, sizes, doorPaint } from './models.js';
import { LEVELS, roadFeatureAt, signalAt } from './levels.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (v, n) => ((v % n) + n) % n;
const dynamics = [
  'car',
  'suv',
  'taxi',
  'van',
  'truck',
  'bus',
  'scooter',
  'player',
  'delivery',
  'ebike',
  'bicycle',
];
const twoWheel = new Set(['scooter', 'player', 'delivery', 'ebike', 'bicycle']);
const propTypes = new Set(['cones', 'barrier', 'debris', 'pothole', 'island']);
const trafficColors = {
  red: [0xff615d, 0x584e49, 0x315650],
  amber: [0x563f49, 0xffc761, 0x315650],
  green: [0x563f49, 0x584e49, 0x77f5a8],
};

/** Scene units are metres. Simulation z increases forward, which maps to negative WebGL z. */
export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const atlas = createAtlas();
  atlas.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const material = new THREE.MeshBasicMaterial({
    map: atlas,
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.27,
  });
  const plain = new THREE.MeshBasicMaterial({ vertexColors: false });
  const bloomMaterial = new THREE.MeshBasicMaterial({
    map: atlas,
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(59, 1, 0.11, 410);
  const healthKit = new THREE.Mesh(buildHealthPickup(), material);
  healthKit.visible = false;
  scene.add(healthKit);
  const scratch = new THREE.Object3D(),
    lens = new THREE.Vector3();
  const geometries = new Map(),
    segments = new Map(),
    actors = new Map(),
    limbs = new Map();
  const solid = new THREE.BoxGeometry(1, 1, 1),
    maxDetails = 2048;
  const details = new THREE.InstancedMesh(solid, plain, maxDetails);
  details.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  details.frustumCulled = false;
  details.count = 0;
  scene.add(details);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 48;
  shadowCanvas.height = 64;
  const sc = shadowCanvas.getContext('2d'),
    mask = sc.createImageData(48, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 48; x++) {
      const dx = (x - 23.5) / 23.5,
        dz = (y - 31.5) / 31.5,
        r = Math.pow(Math.abs(dx), 2.8) + Math.pow(Math.abs(dz), 2.8);
      const o = (y * 48 + x) * 4;
      mask.data[o] = mask.data[o + 1] = mask.data[o + 2] = 255;
      mask.data[o + 3] = Math.round(192 * Math.max(0, 1 - r) ** 0.82);
    }
  sc.putImageData(mask, 0, 0);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas),
    shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    color: '#282739',
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
  });
  const shadows = new THREE.InstancedMesh(shadowGeo, shadowMat, 320);
  shadows.frustumCulled = false;
  shadows.count = 0;
  shadows.renderOrder = 2;
  scene.add(shadows);
  let shadowCount = 0;
  function shadow(x, z, width, length, heading, y) {
    if (shadowCount >= shadows.instanceMatrix.count) return;
    scratch.position.set(x, y, -z);
    scratch.rotation.set(0, -heading, 0);
    scratch.scale.set(width, 1, length);
    scratch.updateMatrix();
    shadows.setMatrixAt(shadowCount++, scratch.matrix);
  }
  let detail = 0,
    theme = '',
    level = null,
    sky,
    horizon,
    finish,
    roadCache = new Map();
  let elapsed = 0,
    segmentCenter = null,
    prevSim = null,
    camX = 0,
    prevMenu = false,
    quality = '',
    pixelRatio = 1,
    w = 0,
    h = 0;
  let live = true;
  function geom(type, color, modelId) {
    const variant = propTypes.has(type) || type === 'player' ? 0 : mod(color || 0, 8);
    const key = modelId || type + variant;
    if (!geometries.has(key)) geometries.set(key, buildVehicle(type, variant, modelId));
    return geometries.get(key);
  }
  const rainN = 200,
    rainPositions = new Float32Array(rainN * 6),
    rainSeeds = new Float32Array(rainN * 3);
  const roll = rngFrom(7853);
  for (let i = 0; i < rainSeeds.length; i++) rainSeeds[i] = roll();
  const rainGeo = new THREE.BufferGeometry(),
    rainAttr = new THREE.BufferAttribute(rainPositions, 3).setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position', rainAttr);
  const rainMat = new THREE.LineBasicMaterial({
    color: '#b4d5df',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  scene.add(rain);
  const drawRain = (z, t) => {
    for (let i = 0; i < rainN; i++) {
      const k = i * 6,
        j = i * 3;
      const xx = (rainSeeds[j] - 0.5) * 25,
        yy = mod(rainSeeds[j + 1] * 14 - t * 12, 14),
        dd = mod(rainSeeds[j + 2] * 35 - z, 35) - 4;
      rainPositions[k] = xx;
      rainPositions[k + 1] = yy;
      rainPositions[k + 2] = -dd;
      rainPositions[k + 3] = xx - 0.08;
      rainPositions[k + 4] = yy + 0.46;
      rainPositions[k + 5] = -dd - 0.05;
    }
    rainAttr.needsUpdate = true;
  };
  function cube(x, y, z, sx, sy, sz, color, heading = 0, spin = 0) {
    if (detail >= maxDetails) return;
    scratch.position.set(x, y, -z);
    scratch.scale.set(sx, sy, sz);
    scratch.rotation.set(spin, -heading, 0, 'YXZ');
    scratch.updateMatrix();
    details.setMatrixAt(detail, scratch.matrix);
    details.setColorAt(detail, sharedColor.set(color));
    detail++;
  }
  const sharedColor = new THREE.Color(),
    roadSurface = new THREE.Group();
  scene.add(roadSurface);
  function clearSegments() {
    segments.forEach((s) => roadSurface.remove(s));
    segments.clear();
    for (const g of roadCache.values()) {
      g.userData.glow?.dispose();
      g.dispose();
    }
    roadCache.clear();
    segmentCenter = null;
  }
  function makeFinish() {
    const b = new Batch(),
      edge = level.roadHalfWidth;
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 2; j++)
        b.top(
          -edge + ((i + 0.5) * edge) / 10,
          0.055,
          j * 0.5,
          (edge * 2) / 20,
          0.5,
          (i + j) % 2 ? '#f7e6c2' : '#625765',
        );
    for (const s of [-1, 1]) {
      b.box(s * (edge + 0.7), 2.3, 0, 0.24, 4.6, 0.24, '#688286');
      b.box(s * (edge + 0.7), 3.9, 0, 0.91, 0.93, 0.19, '#55afa0');
      b.front(s * (edge + 0.7), 3.94, -0.1, 0.43, 0.38, '#f4dcb3', 7);
      for (let k = 0; k < 4; k++)
        b.box(s * (edge + 0.7), 0.4 + k * 0.4, 0, 0.251, 0.14, 0.252, '#e9bb74');
    }
    return new THREE.Mesh(b.geometry(), material);
  }
  function newTheme(next, nextLevel) {
    clearSegments();
    if (sky) {
      scene.remove(sky, horizon, finish);
      sky.geometry.dispose();
      sky.material.dispose();
      horizon.geometry.dispose();
      finish.geometry.dispose();
    }
    theme = next;
    level = nextLevel;
    const p = palette(theme);
    scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
    sky = makeSky(theme);
    sky.renderOrder = -10;
    scene.add(sky);
    // An unfogged distant silhouette establishes the horizon even in a short draw-distance mode.
    horizon = new THREE.Mesh(makeHorizon(theme), skylineMaterial);
    scene.add(horizon);
    finish = makeFinish();
    scene.add(finish);
    rain.visible = theme === 'rain';
  }
  const skylineMaterial = material.clone();
  skylineMaterial.fog = false;
  function fillSegments(center, menu, low) {
    const start = center - 1,
      end = center + (low ? 3 : 4);
    for (const [i, m] of segments)
      if (i < start || i > end) {
        roadSurface.remove(m);
        segments.delete(i);
      }
    for (let i = start; i <= end; i++) {
      if (segments.has(i)) continue;
      // Each 8-section traffic pattern uses matching authored geometry; at most eight modules remain resident.
      const key = mod(i, menu ? 6 : 8);
      if (!roadCache.has(key)) roadCache.set(key, buildSegment(key, level, theme));
      const g = roadCache.get(key),
        m = new THREE.Mesh(g, material);
      if (g.userData.glow) {
        const bloom = new THREE.Mesh(g.userData.glow, bloomMaterial);
        bloom.renderOrder = 3;
        m.add(bloom);
      }
      m.position.z = -i * 48;
      roadSurface.add(m);
      segments.set(i, m);
    }
    segmentCenter = center;
  }
  function addVisual(key, type, color, modelId) {
    const group = new THREE.Group(),
      mesh = new THREE.Mesh(geom(type, color, modelId), material);
    group.add(mesh);
    scene.add(group);
    const actor = { group, mesh, type, color, modelId, feet: null, stamp: 0 };
    actors.set(key, actor);
    if (type === 'pedestrian') {
      const id = mod(color || 0, 2);
      if (!limbs.has(id)) limbs.set(id, buildLimb(id));
      actor.feet = [-1, 1].map((side) => {
        const m = new THREE.Mesh(limbs.get(id), material);
        const transform = mesh.geometry.userData.bodyTransform;
        if (transform) {
          const { sx, sy, sz, cx, cz } = transform;
          m.position.set((side * 0.084 - cx) * sx, 0.72 * sy, -cz * sz);
          m.scale.set(sx, sy, sz);
        } else m.position.set(side * 0.084, 0.72, 0);
        group.add(m);
        return m;
      });
    }
    return actor;
  }
  let frame = 0;
  function renderActor(a, key, z0, isPlayer, menu, t) {
    const type = isPlayer ? 'player' : a.type,
      col = a.color || 0;
    const modelId = a.medianKind ?? a.modelId;
    let v = actors.get(key);
    if (v && (type !== v.type || v.color !== col || modelId !== v.modelId)) {
      scene.remove(v.group);
      actors.delete(key);
      v = null;
    }
    v = v || addVisual(key, type, col, modelId);
    v.stamp = frame;
    const dz = a.z - z0;
    const head = a.heading || 0,
      si = Math.sin(head),
      co = Math.cos(head);
    const lean = isPlayer ? a.lean || 0 : 0;
    const scale = menu && isPlayer ? 1.14 : 1;
    v.group.position.set(a.x, 0, -dz);
    v.group.rotation.order = 'YXZ';
    v.group.rotation.y = -head;
    v.group.rotation.z = -lean * 0.17;
    v.group.scale.set(scale * (isPlayer ? 1.15 : 1), scale, scale);
    v.group.visible = !(isPlayer && a.invulnerable > 0 && Math.floor(a.invulnerable * 12) % 2 === 1);
    if (!v.group.visible) return;
    const fallbackSize = sizes[type] || sizes.car;
    const width = a.width ?? fallbackSize[0],
      length = a.length ?? fallbackSize[1];
    function part(lx, ly, lz, sx, sy, sz, color, spin = 0) {
      const xx = lx * scale,
        zz = lz * scale;
      cube(
        a.x + xx * co + zz * si,
        ly * scale,
        dz + zz * co - xx * si,
        sx * scale,
        sy * scale,
        sz * scale,
        color,
        head,
        spin,
      );
    }
    // Contact shadows are stepped and restricted to the footprint, so they also work on low quality.
    if (type !== 'pothole') {
      const two = twoWheel.has(type),
        offset = theme === 'morning' || theme === 'hell' ? 0.4 : theme === 'rain' ? 0.09 : 0.19;
      shadow(
        a.x - offset,
        dz - 0.23,
        width * scale * (two ? 2.2 : 1.49),
        length * scale * 1.35,
        head,
        0.055,
      );
      shadow(a.x, dz, width * scale * (two ? 1.12 : 1.02), length * scale * 1.04, head, 0.056);
    }
    if (v.feet) {
      const phase = t * (a.speed || 0) * 4.6 + (Number(a.id) || 0);
      const startled = a.state === 'startled',
        looking = a.state === 'yieldTraffic';
      const stride = startled ? -0.17 : Math.sin(phase) * Math.min(1, (a.speed || 0) / 0.75) * 0.52;
      v.feet[0].rotation.x = stride;
      v.feet[1].rotation.x = -stride;
      const pose = (a.sidewalk || a.crossingName) && sidewalkPose(a.state, t + a.style * 7);
      v.mesh.rotation.x = startled ? -0.16 : (pose?.[0] || 0);
      v.mesh.rotation.y = looking ? Math.sin(t * 3) * 0.4 : (pose?.[1] || 0) * -a.dir * Math.sign(a.x);
      v.mesh.position.y = startled ? -0.075 : (pose?.[2] || 0);
    }
    if (a.state === 'hail') {
      part(0.22, 1.38, 0.09, 0.09, 0.31, 0.10, '#b98369');
      part(0.22, 1.58, 0.09, 0.11, 0.12, 0.11, '#d49b79');
    }
    if (!dynamics.includes(type)) return;
    const bike = twoWheel.has(type),
      bus = type === 'bus',
      truck = type === 'truck';
    if (a.braking || (isPlayer && a.brakeTime > 0)) {
      if (bike) part(0, 0.715, -0.83, 0.27, 0.105, 0.02, '#ff9b93');
      else
        for (const s of [-1, 1])
          part(s * width * 0.36, 0.75, -length * 0.5 - 0.045, width * 0.18, 0.14, 0.024, '#ff8a80');
    }
    if (a.indicator && Math.floor(t * 2.5) % 2 === 0) {
      const s = Math.sign(a.indicator);
      part(
        s * width * (bike ? 0.26 : 0.43),
        bike ? 0.74 : 0.765,
        -length * (bike ? 0.43 : 0.5) - 0.04,
        width * (bike ? 0.12 : 0.11),
        0.11,
        0.035,
        '#ffc55e',
      );
      part(
        s * width * (bike ? 0.23 : 0.43),
        bike ? 0.98 : 0.77,
        length * (bike ? 0.3 : 0.5) + 0.04,
        width * 0.11,
        0.11,
        0.035,
        '#ffd279',
      );
    }
    if (a.door > 0.001) {
      const door = doorPose(a.x, dz, head, width, length, a.door);
      const c = Math.cos(door.angle), s = Math.sin(door.angle);
      const paint = doorPaint(col, a.modelId);
      function panel(x, y, z, w, h, l, color) {
        cube(door.x + x*c + z*s, y, door.z - x*s + z*c, w, h, l, color, door.angle);
      }
      panel(0, 0.68, 0, doorThickness, 0.54, doorLength, paint);
      panel(0.052, 0.69, 0, 0.025, 0.40, 0.90, '#394052'); // upholstery faces the driver
      panel(0.082, 0.72, 0.02, 0.07, 0.06, 0.41, '#585567');
      panel(-0.061, 0.85, -0.33, 0.035, 0.045, 0.17, '#cbd1cc'); // exterior latch
      panel(0, 0.95, 0, 0.084, 0.045, doorLength, '#303746');
      // Rolled-down window: a stepped A-pillar meets the upper rail.
      panel(0, 1.16, -0.47, 0.062, 0.42, 0.064, paint);
      for (let i=0;i<4;i++) panel(0,1.00+i*0.10,0.46-i*0.045,0.065,0.115,0.085,paint);
      panel(0, 1.38, -0.065, 0.067, 0.055, 0.87, paint);
    }
    if (dz < 28 && dz > -5) {
      // Side hub markers rotate around each axle with road speed; the tires retain a voxel silhouette.
      const axles = v.mesh.geometry.userData.axles;
      const r = axles?.radius ?? (bus || truck ? 0.4 : type === 'van' ? 0.32 : bike ? 0.263 : 0.295);
      const phase = ((a.z * (a.dir || 1)) / r) % 6.283;
      for (const s of [-1, 1])
        for (const front of [-1, 1]) {
          const zz = axles
            ? front > 0
              ? axles.front
              : axles.rear
            : front * (bike ? 0.59 : length * (bus && !a.modelId ? 0.32 : 0.31));
          part(
            s * (bike ? 0.096 : width * 0.5 + 0.035),
            r + Math.sin(phase) * r * 0.28,
            zz + Math.cos(phase) * r * 0.28,
            0.017,
            r * 0.2,
            r * 0.16,
            '#d4d4c9',
          );
        }
    }
  }
  const menuActors = [
    { id: 's1', type: 'taxi', color: 0, x: -2.7, z: 11, heading: Math.PI, speed: 0 },
    { id: 's2', type: 'scooter', color: 2, x: 3.5, z: 16, heading: 0, speed: 0 },
    { id: 's3', type: 'car', color: 7, x: 4.2, z: 29, heading: 0, speed: 0 },
    { id: 's4', type: 'van', color: 5, x: -3.9, z: 33, heading: Math.PI, speed: 0 },
    { id: 's5', type: 'bus', color: 4, x: -3.3, z: 57, heading: Math.PI, speed: 0 },
  ];
  function lights(z0, time, menu) {
    for (const [i] of segments) {
      if (
        (menu ? mod(i, 6) % 3 === 1 : roadFeatureAt(i * 48, level) === 'intersection') &&
        Math.abs(i * 48 - z0) < 145
      ) {
        const colors = trafficColors[menu ? 'green' : signalAt(i * 48, time, level)];
        const edge = menu ? 5.85 : level.roadHalfWidth;
        for (const s of [-1, 1])
          for (let k = 0; k < 3; k++) {
            cube(
              s * (edge - 3.05) + (k - 1) * 0.45,
              4.95,
              i * 48 + s * 8 - z0 - 0.193,
              0.23,
              0.23,
              0.035,
              colors[k],
            );
          }
      }
    }
  }
  function resize(q = 'high') {
    const width = Math.round(canvas.clientWidth || canvas.parentElement?.clientWidth || 800),
      height = Math.round(canvas.clientHeight || canvas.parentElement?.clientHeight || 500);
    const isLow = ['low', '低', 'economy'].includes(q),
      cap = isLow ? 0.76 : q === 'high' ? 1.42 : 1.14;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      cap,
      Math.sqrt((isLow ? 580000 : 1550000) / (width * height)),
    );
    if (width === w && height === h && Math.abs(ratio - pixelRatio) < 0.001 && q === quality) return;
    w = width;
    h = height;
    quality = q;
    pixelRatio = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    segmentCenter = null;
  }
  function render(sim, opts = {}, dt = 1 / 60) {
    if (!live) return;
    resize(opts.quality || 'high');
    frame++;
    detail = 0;
    shadowCount = 0;
    elapsed += Math.min(dt || 0, 0.1);
    const menu = Boolean(opts.menu) || !sim,
      nextLevel = sim?.level || LEVELS[0];
    const desired = menu ? 'menu' : nextLevel.theme;
    if (desired !== theme || level?.id !== nextLevel.id) newTheme(desired, nextLevel);
    const player = menu ? { x: 1.48, z: 0, speed: 0, heading: -0.14, lean: 0 } : sim.player;
    const time = menu ? elapsed : sim.time,
      z0 = player.z,
      center = Math.round(z0 / 48);
    if (center !== segmentCenter) fillSegments(center, menu, quality === 'low');
    roadSurface.position.z = z0;
    horizon.position.x = menu ? 0 : player.x * 0.28;
    finish.position.z = -(level.distance - z0);
    finish.visible = !menu && level.distance - z0 < 165;
    if (rain.visible) drawRain(z0, time);
    const snap = prevSim !== sim || menu !== prevMenu;
    prevSim = sim;
    prevMenu = menu;
    const reduce = Boolean(opts.reducedMotion),
      narrow = camera.aspect < 0.95;
    const item = !menu && sim.healthPickups?.[0];
    healthKit.visible = Boolean(item && item.z - z0 >= -9 && item.z - z0 < 144);
    if (healthKit.visible) {
      const dz = item.z - z0;
      healthKit.position.set(item.x, reduce ? 0.52 : 0.52 + 0.12 * Math.sin(time * 3.5), -dz);
      healthKit.rotation.y = reduce ? 0 : 0.24 * Math.sin(time * 2);
      shadow(item.x, dz, 1.35, 0.88, 0, 0.057);
    }
    const blend = snap ? 1 : 1 - Math.exp(-clamp(dt || 0, 0, 0.1) * (narrow ? 10.5 : 5.5));
    if (menu) {
      const breathe = reduce ? 0 : Math.sin(time * 0.23) * 0.05;
      camera.fov = narrow ? 62 : 54;
      camera.position.set(narrow ? -0.32 : -0.42 + breathe, 1.79, 5.15);
      lens.set(narrow ? 0.45 : -4.2, 2.4, -30);
      camera.lookAt(lens);
    } else {
      camX += (player.x * (narrow ? 0.96 : 0.78) - camX) * blend;
      // Portrait view has much less lateral space. Bound lag in world units so mirrors
      // stay inside the frame even during a full-speed reversal at either kerb.
      if (narrow) {
        const margin = clamp(camera.aspect * 1.45, 0.36, 0.91);
        camX = clamp(camX, player.x - margin, player.x + margin);
      }
      const hit = reduce ? 0 : Math.max(0, (player.invulnerable || 0) - 0.98) * 0.17;
      const speed = player.speed || 10;
      camera.fov = (narrow ? 67 : 59) + (speed - 10) * 0.14;
      camera.position.set(
        camX + Math.sin(time * 61) * hit,
        3.57 + Math.cos(time * 55) * hit,
        narrow ? 5.85 : 5.45,
      );
      lens.set(camX * 0.84 + player.x * 0.16, narrow ? 0.34 : 0.48, -10.5);
      camera.lookAt(lens);
    }
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    renderActor(player, 'rider', z0, true, menu, time);
    for (const a of menu ? menuActors : sim.entities || [])
      if (a.z - z0 > -9 && a.z - z0 < (quality === 'low' ? 125 : 167))
        renderActor(a, 'a' + a.id, z0, false, menu, time);
    if (!menu) for (const a of sim.pavement || []) {
      if (a.z - z0 > -9 && a.z - z0 < (quality === 'low' ? 125 : 167))
        renderActor(a, 'a' + a.id, z0, false, menu, time);
    }
    for (const [id, v] of actors)
      if (v.stamp !== frame) {
        scene.remove(v.group);
        actors.delete(id);
      }
    lights(z0, time, menu);
    shadows.count = shadowCount;
    shadows.instanceMatrix.needsUpdate = true;
    details.count = detail;
    details.instanceMatrix.needsUpdate = true;
    if (details.instanceColor) details.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function dispose() {
    if (!live) return;
    live = false;
    clearSegments();
    healthKit.geometry.dispose();
    geometries.forEach((g) => g.dispose());
    limbs.forEach((g) => g.dispose());
    if (sky) {
      sky.geometry.dispose();
      sky.material.dispose();
      horizon.geometry.dispose();
      finish.geometry.dispose();
    }
    shadows.dispose();
    shadowMat.dispose();
    shadowTex.dispose();
    shadowGeo.dispose();
    solid.dispose();
    details.dispose();
    rainGeo.dispose();
    rainMat.dispose();
    atlas.dispose();
    bloomMaterial.dispose();
    material.dispose();
    plain.dispose();
    skylineMaterial.dispose();
    renderer.dispose();
  }
  return {
    render,
    resize,
    dispose,
    get stats() {
      const { render, memory } = renderer.info;
      return {
        calls: render.calls,
        triangles: render.triangles,
        geometries: memory.geometries,
        textures: memory.textures,
        segments: segments.size,
        actors: actors.size,
        pixelRatio,
      };
    },
  };
}
