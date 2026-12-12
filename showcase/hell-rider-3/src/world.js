import * as THREE from 'three';
import { doorPose, doorLength, doorThickness } from './car-door.js';
import { createAtlas, Batch, rngFrom } from './scenery-art.js';
import { buildSegment } from './scenery.js';
import { buildFacades, disposeFacades } from './facades.js';
import { photosReady } from './photos.js';
import { createWeather } from './weather.js';
import { createRider } from './rider.js';
import { createStreetActors } from './street-actors.js';
import { createRoadProps } from './road-props.js';
import { buildAuto, createAutoMaterial, vehicleDecals } from './auto.js';
import { roadFeatureAt, signalAt } from './levels.js';

const clamp = THREE.MathUtils.clamp;
const mod = THREE.MathUtils.euclideanModulo;
const cars = new Set(['car', 'suv', 'van', 'bus', 'truck', 'taxi']);
const props = new Set(['island', 'barrier', 'cones', 'pothole', 'debris']);
const lampColors = [0xff3220, 0xffad0a, 0x20ff94];

// Simulation z increases with mileage. The camera stays near the local origin,
// and the world moves by the player's mileage in the opposite direction.
export function createWorld(
  canvas,
  renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  }),
) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: createAtlas(),
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.27,
  });
  material.map.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const plain = new THREE.MeshBasicMaterial({ vertexColors: false });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.105, 410);
  const weather = createWeather(renderer, scene);
  const rider = createRider();
  const people = createStreetActors();
  const furniture = createRoadProps();
  const autoMat = createAutoMaterial();
  const healthKit = furniture.create('kit');
  const actors = new Map(),
    geometries = new Map(),
    segments = new Map(),
    cache = new Map();
  const roadSurface = new THREE.Group();
  const scratch = new THREE.Object3D(),
    lens = new THREE.Vector3();
  const sharedColor = new THREE.Color();
  let detail = 0,
    frame = 0,
    level = null,
    theme = '',
    quality = '',
    pixelRatio = 1;
  let prevSim = null,
    segmentCenter = null,
    camX = 0,
    w = 0,
    h = 0,
    live = true;
  function reflective(object, cast = true) {
    object.traverse((o) => {
      if (o.isMesh) {
        o.layers.enable(1);
        o.castShadow = cast && !o.material.transparent;
        o.receiveShadow = o.material.isMeshStandardMaterial;
      }
    });
    return object;
  }
  scene.add(reflective(rider.group), reflective(healthKit), roadSurface);
  const solid = new THREE.BoxGeometry(1, 1, 1),
    maxDetails = 384;
  const details = new THREE.InstancedMesh(solid, plain, maxDetails);
  details.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  details.frustumCulled = false;
  details.count = 0;
  scene.add(reflective(details, false));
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
    color: '#070e15',
    transparent: true,
    opacity: 0.77,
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
  const rainN = 810,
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
    opacity: 0.24,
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
      rainPositions[k + 4] = yy + 0.31;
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
  function makeFinish() {
    const b = new Batch(),
      edge = level.roadHalfWidth;
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 2; j++)
        b.top(
          -edge + ((i + 0.5) * edge) / 10,
          0.042,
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

  let finish;
  function clearSegments() {
    roadSurface.clear();
    segments.clear();
    for (const { road, facades } of cache.values()) {
      road.geometry.dispose();
      facades.traverse((o) => o.geometry?.dispose());
    }
    cache.clear();
    segmentCenter = null;
    if (finish) {
      scene.remove(finish);
      finish.geometry.dispose();
    }
  }
  function changeLevel(next) {
    clearSegments();
    // Replace the lettering on both the street furniture and vehicles together.
    const taichung = next.theme === 'rain';
    if (taichung !== (theme === 'rain')) {
      const previous = material.map;
      material.map = createAtlas(taichung);
      material.map.anisotropy = previous.anisotropy;
      previous.dispose();
      autoMat.map.dispose();
      autoMat.map = vehicleDecals(taichung);
    }
    level = next;
    theme = level.theme;
    weather.setLevel(level);
    finish = makeFinish();
    scene.add(finish);
    rain.visible = theme === 'rain';
  }
  function buildBlock(i) {
    const road = new THREE.Mesh(buildSegment(i, level), material);
    const facades = reflective(buildFacades(i, level));
    const group = new THREE.Group();
    group.add(road, facades);
    const bays = new THREE.Group();
    for (const { x, z } of facades.userData.parking) {
      for (let j = -1; j <= 1; j++) {
        const bike = people.parked(mod(i * 3 + j + Math.sign(x), 8));
        bike.position.set(x, 0.175, z + j * 1.35);
        bike.rotation.y = -Math.sign(x) * (0.87 + j * 0.061);
        bays.add(reflective(bike));
      }
    }
    group.add(bays);
    group.userData.shops = facades.userData.shops;
    bays.name = 'scooterBays';
    const feature = roadFeatureAt(i * 48, level);
    const trees = theme === 'night' ? 0 : theme === 'morning' ? 1 : 2;
    for (let k = 0; k < trees; k++) {
      const side = (i + k) % 2 ? 1 : -1;
      const tree = furniture.tree();
      const scale = 0.91 + mod(i * 7 + k, 5) * 0.045;
      tree.position.set(
        side * (level.roadHalfWidth + 0.73),
        0.175,
        (feature === 'intersection' ? 17.6 : 5.7) * side,
      );
      tree.rotation.y = i * 0.61;
      tree.scale.set(scale, scale, scale);
      group.add(reflective(tree));
    }
    return { group, road, facades };
  }
  function fillSegments(center) {
    const start = center - 1,
      end = center + (quality === 'low' ? 3 : 4);
    for (const [i, g] of segments)
      if (i < start || i > end) {
        roadSurface.remove(g);
        segments.delete(i);
      }
    for (let i = start; i <= end; i++) {
      if (segments.has(i)) continue;
      const key = mod(i, 8);
      if (!cache.has(key)) cache.set(key, buildBlock(key));
      const { group } = cache.get(key);
      group.position.z = -i * 48;
      roadSurface.add(group);
      segments.set(i, group);
    }
    segmentCenter = center;
  }

  // Headlights, brake lamps, street lights and signals use one additive batch.
  const soft = document.createElement('canvas');
  soft.width = soft.height = 96;
  const brush = soft.getContext('2d');
  const falloff = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [t, opacity] of [
    [0, 1],
    [0.14, 0.55],
    [0.35, 0.18],
    [0.68, 0.045],
    [1, 0],
  ]) {
    falloff.addColorStop(t, 'rgba(255,255,255,' + opacity + ')');
  }
  brush.fillStyle = falloff;
  brush.fillRect(0, 0, 96, 96);
  const haloTex = new THREE.CanvasTexture(soft);
  const halos = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({
      map: haloTex,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
    420,
  );
  halos.frustumCulled = false;
  halos.renderOrder = 5;
  scene.add(reflective(halos, false));
  const signalGeometry = new THREE.CircleGeometry(0.132, 16);
  const signals = new THREE.InstancedMesh(signalGeometry, plain, 60);
  signals.frustumCulled = false;
  scene.add(reflective(signals, false));
  function glow(x, y, z, w, h, col, strength, floor = false) {
    if (halos.count >= halos.instanceMatrix.count || z > 94 || z < -5) return;
    scratch.position.set(x, y, -z);
    scratch.rotation.set(floor ? -Math.PI / 2 : 0, 0, 0);
    scratch.scale.set(w, h, 1);
    scratch.updateMatrix();
    halos.setMatrixAt(halos.count, scratch.matrix);
    halos.setColorAt(
      halos.count++,
      sharedColor.set(col).multiplyScalar(strength * clamp((94 - z) / 30, 0, 1)),
    );
  }
  function lights(z0, time) {
    const edge = level.roadHalfWidth;
    for (const [i] of segments) {
      const z = i * 48 - z0;
      if (z < -30 || z > 145) continue;
      if (theme === 'night' || theme === 'gridlock' || theme === 'rain')
        for (const s of [-1, 1]) {
          glow(s * (edge - 1.52), 7.52, z + s * 12, 2.4, 1.5, 0xffdda5, 0.62);
          glow(s * (edge - 1.52), 0.061, z + s * 12, 4.45, 10, 0xffac6d, 0.072, true);
        }
      if (theme === 'gridlock' && mod(i, 4) === 1)
        for (let k = -3; k <= 3; k++) glow(k * 3.7, 6.31, z - 2.4, 2.1, 0.85, 0xffb35c, 0.47);
      if (roadFeatureAt(i * 48, level) !== 'intersection') continue;
      const state = signalAt(i * 48, time, level);
      const on = state === 'red' ? 0 : state === 'amber' ? 1 : 2;
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const x = s * (edge - 3.05) + (k - 1) * 0.45,
            d = z + s * 8 - 0.21;
          scratch.position.set(x, 4.95, -d);
          scratch.rotation.set(0, 0, 0);
          scratch.scale.setScalar(1);
          scratch.updateMatrix();
          signals.setMatrixAt(signals.count, scratch.matrix);
          signals.setColorAt(signals.count++, sharedColor.set(k === on ? lampColors[k] : 0x10191a));
          if (k === on) glow(x, 4.95, d - 0.025, 1.36, 1.36, lampColors[k], 0.8);
        }
    }
  }
  function addVisual(a, modelId) {
    const { type, color } = a;
    let group, update;
    if (cars.has(type)) {
      const key = modelId || type + mod(color || 0, 8);
      if (!geometries.has(key)) geometries.set(key, buildAuto(type, color, modelId));
      group = new THREE.Mesh(geometries.get(key), autoMat);
    } else if (props.has(type)) {
      group = furniture.create(type, modelId);
    } else {
      ({ group, update } = people.create(type, color, modelId));
    }
    const v = { group, update, type, color, modelId, stamp: 0 };
    scene.add(reflective(group));
    actors.set(a.id, v);
    return v;
  }
  function renderActor(a, z0, time) {
    const { type, width, length } = a;
    const dz = a.z - z0;
    if (dz < -8 || dz > (quality === 'low' ? 121 : 161)) return;
    // Hide clear rear traffic that would fill the chase lens after an overtake.
    const head = a.heading || 0,
      si = Math.sin(head),
      co = Math.cos(head);
    const halfZ = (Math.abs(co) * length + Math.abs(si) * width) * 0.5;
    const halfX = (Math.abs(co) * width + Math.abs(si) * length) * 0.5;
    if (dz + halfZ < -0.8 && Math.abs(a.x - camX) < halfX + 0.58) return;
    const modelId = a.medianKind ?? a.modelId;
    let v = actors.get(a.id);
    if (v && (v.type !== type || v.color !== a.color || v.modelId !== modelId)) {
      scene.remove(v.group);
      actors.delete(a.id);
      v = null;
    }
    v = v || addVisual(a, modelId);
    v.stamp = frame;
    const sidewalk = type === 'pedestrian' && Math.abs(a.x) > level.roadHalfWidth;
    const feature = sidewalk ? roadFeatureAt(a.z, level) : 'street';
    const gap = feature === 'intersection' ? 7.4 : feature === 'alley' ? 2.65 : 0;
    const pavement = sidewalk && Math.abs(a.z - Math.round(a.z / 48) * 48) >= gap ? 0.175 : 0;
    v.group.position.set(a.x, pavement, -dz);
    v.group.rotation.y = -head;
    v.update?.(a, theme, time);
    const cycle = type === 'ebike' || type === 'bicycle';
    const bike = type === 'scooter' || type === 'delivery' || cycle;
    if (type !== 'pothole') {
      shadow(a.x, dz, width * (bike ? 1.85 : 1.5), length * 1.38, head, pavement + 0.055);
      shadow(a.x, dz, width * 1.1, length * 1.09, head, pavement + 0.056);
    }
    if (!cars.has(type) && !bike) return;
    const dark = theme === 'night' || theme === 'rain' || theme === 'gridlock' || theme === 'hell';
    const brakes = a.braking || a.state === 'crashed';
    const lamps = v.group.geometry?.userData.lights;
    function lamp(x, y, z, col, strength, bright) {
      const xx = a.x + x * co + z * si,
        d = dz + z * co - x * si;
      if (bright) cube(xx, y, d, bike ? 0.133 : 0.16, 0.051, 0.028, col, head);
      glow(xx, y, d - 0.031, 1.17, 0.76, col, strength);
      if (dark && dz < 45) glow(xx, 0.062, d - 0.6, 1.12, 3.92, col, 0.22 * strength, true);
    }
    if (dz < 88) {
      const [x, y, z] = lamps?.rear || [0, 0.72, -length * 0.445];
      const [fx, fy, fz] = lamps?.front || [0, 1.01, length * 0.355];
      for (const s of bike ? [1] : [-1, 1]) {
        if (!cycle && co > -0.32 && (brakes || dark))
          lamp(s * x, y, z - 0.012, 0xff2913, brakes ? 0.98 : 0.45, brakes);
        if (!cycle && co < 0.32 && dark) lamp(s * fx, fy, fz + 0.012, 0xfff3dd, 0.85, true);
      }
      if (a.indicator && Math.floor(time * 2.5) % 2 === 0) {
        const side = Math.sign(a.indicator);
        lamp(side * (bike ? width * 0.21 : x + 0.085), y, z - 0.035, 0xff9709, 1.24, true);
        lamp(
          side * (bike ? width * 0.21 : fx + 0.085),
          bike ? 0.86 : fy,
          fz + 0.035,
          0xff9709,
          1.24,
          true,
        );
      }
    }
    if (a.door > 0.001) {
      const door = doorPose(a.x, dz, head, width, length, a.door);
      const c = Math.cos(door.angle),
        s = Math.sin(door.angle);
      const paint = v.group.geometry?.userData.paint ?? 0x98a5a9;
      function panel(x, y, z, w, h, l, color) {
        cube(door.x + x * c + z * s, y, door.z - x * s + z * c, w, h, l, color, door.angle);
      }
      panel(0, 0.68, 0, doorThickness, 0.54, doorLength, paint);
      panel(0.052, 0.69, 0, 0.025, 0.4, 0.9, '#394052'); // upholstery faces the driver
      panel(0.082, 0.72, 0.02, 0.07, 0.06, 0.41, '#585567');
      panel(-0.061, 0.85, -0.33, 0.035, 0.045, 0.17, '#cbd1cc'); // exterior latch
      panel(0, 0.95, 0, 0.084, 0.045, doorLength, '#303746');
      // Driver-side hinge follows the same pose as the contact test.
      panel(0, 1.16, -0.47, 0.062, 0.42, 0.064, paint);
      for (let i = 0; i < 4; i++) panel(0, 1.0 + i * 0.1, 0.46 - i * 0.045, 0.065, 0.115, 0.085, paint);
      panel(0, 1.38, -0.065, 0.067, 0.055, 0.87, paint);
    }
  }
  function resize(q = 'high') {
    const width = Math.round(canvas.clientWidth || canvas.parentElement?.clientWidth || 800),
      height = Math.round(canvas.clientHeight || canvas.parentElement?.clientHeight || 500);
    const isLow = ['low', '低', 'economy'].includes(q),
      cap = isLow ? 0.76 : q === 'high' ? 1.75 : 1.34;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      cap,
      Math.sqrt((isLow ? 610000 : q === 'high' ? 3686400 : 2073600) / (width * height)),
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
    resize(opts.quality || 'auto');
    frame++;
    detail = shadowCount = halos.count = signals.count = 0;
    if (level !== sim.level) changeLevel(sim.level);
    const { player, time } = sim;
    const z0 = player.z,
      center = Math.round(z0 / 48);
    if (center !== segmentCenter) fillSegments(center);
    roadSurface.position.z = z0;
    for (const [i, block] of segments) {
      // Sidewalk contact and shop light pools are batched with the vehicle lights.
      for (const { x, z, span, open, warm } of block.userData.shops) {
        const d = i * 48 - z - z0;
        if (d < -10 || d > 60) continue;
        const side = Math.sign(x);
        shadow(x + side * 0.16, d + span / 2, 1.49, 1.04, 0, 0.179);
        if (open)
          glow(
            x - side * 0.34,
            0.181,
            d,
            4.9,
            span * 1.43,
            warm ? 0xff9547 : 0x99dfff,
            theme === 'night' ? 0.15 : 0.057,
            true,
          );
      }
      const bays = block.getObjectByName('scooterBays');
      bays.visible = Math.abs(i * 48 - z0) < (quality === 'low' ? 40 : 78);
      if (bays.visible)
        for (const bike of bays.children)
          shadow(bike.position.x, i * 48 - bike.position.z - z0, 1.02, 2.23, -bike.rotation.y, 0.185);
    }
    finish.position.z = -(level.distance - z0);
    finish.visible = level.distance - z0 < 166;
    if (rain.visible) drawRain(z0, time);
    const snap = prevSim !== sim;
    prevSim = sim;
    const reduce = Boolean(opts.reducedMotion),
      narrow = camera.aspect < 0.95;
    const item = sim.healthPickups?.[0];
    healthKit.visible = Boolean(item && item.z - z0 >= -9 && item.z - z0 < 144);
    if (healthKit.visible) {
      const dz = item.z - z0;
      healthKit.position.set(item.x, reduce ? 0.27 : 0.27 + 0.1 * Math.sin(time * 3.5), -dz);
      healthKit.rotation.y = reduce ? 0 : 0.24 * Math.sin(time * 2);
      shadow(item.x, dz, 1.35, 0.88, 0, 0.057);
      glow(item.x, 0.06, dz, 2.4, 2.2, 0x32ff94, 0.48, true);
    }
    const blend = snap ? 1 : 1 - Math.exp(-clamp(dt, 0, 0.1) * (narrow ? 10.5 : 6.6));
    camX += (player.x * (narrow ? 0.966 : 0.89) - camX) * blend;
    const margin = narrow ? clamp(camera.aspect * 1.35, 0.29, 0.87) : 1.43;
    camX = clamp(camX, player.x - margin, player.x + margin);
    const hit = reduce ? 0 : Math.max(0, (player.invulnerable || 0) - 0.98) * 0.17;
    const speed = player.speed || 10;
    camera.fov = (narrow ? 68 : 56) + (speed - 10) * 0.14;
    camera.position.set(
      camX + Math.sin(time * 61) * hit,
      (narrow ? 3.52 : 3.1) + Math.cos(time * 55) * hit,
      narrow ? 5.99 : 5.4,
    );
    lens.set(camX * 0.82 + player.x * 0.18, narrow ? 0.3 : 0.68, -10.5);
    camera.lookAt(lens);
    camera.updateProjectionMatrix();
    rider.group.position.set(player.x, 0, 0);
    rider.group.visible = !(player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 1);
    rider.update(player, theme, time, camera, reduce);
    shadow(player.x, 0, 1.29, 2.74, 0, 0.057);
    shadow(player.x, -0.28, 0.59, 1.64, 0, 0.058);
    if (rider.group.visible)
      glow(
        player.x,
        0.061,
        -1.13,
        0.68,
        1.96,
        0xff2612,
        player.brakeTime > 0 ? 0.62 : theme === 'morning' || theme === 'rush' ? 0.055 : 0.23,
        true,
      );
    for (const a of sim.entities) renderActor(a, z0, time);
    for (const a of sim.pavement) renderActor(a, z0, time);
    for (const [id, v] of actors)
      if (v.stamp !== frame) {
        scene.remove(v.group);
        actors.delete(id);
      }
    lights(z0, time);
    details.count = detail;
    shadows.count = shadowCount;
    for (const m of [details, shadows, signals, halos]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    weather.draw(camera, lens, z0, quality);
  }
  function dispose() {
    if (!live) return;
    live = false;
    clearSegments();
    disposeFacades();
    for (const g of geometries.values()) g.dispose();
    for (const object of [rider, people, furniture, weather]) object.dispose();
    for (const m of [details, shadows, signals, halos]) {
      m.dispose();
      m.geometry.dispose();
    }
    for (const item of [
      halos.material,
      haloTex,
      autoMat.map,
      autoMat,
      shadowMat,
      shadowTex,
      rainGeo,
      rainMat,
      material.map,
      material,
      plain,
    ])
      item.dispose();
    scene.clear();
    renderer.dispose();
  }
  return {
    prepare(next, quality) {
      resize(quality);
      if (level !== next) changeLevel(next);
      fillSegments(0);
      return photosReady();
    },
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
