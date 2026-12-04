import * as THREE from 'three';
import { spawn } from './world.js';
import { createMarketArt } from './market-traffic-art.js';
import { VEHICLES, modelGeometry, pedestrianPoseStride, vehicleMaterial, VoxelMesh } from './vehicles.js';
import {
  edges,
  roadPoint,
  signalNodes,
  signalState,
  scooterBox,
  makeSimulation,
  doorPosition,
  workZone,
} from './traffic-simulation.js';

const temp = new THREE.Object3D(),
  tint = new THREE.Color();
const box = new THREE.BoxGeometry(1, 1, 1);
const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
const sidewalkFixtures = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
function transform(x, y, z, yaw, w = 1, h = 1, d = 1, roll = 0) {
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  temp.rotation.set(0, yaw, roll, 'YXZ');
  temp.updateMatrix();
  return temp.matrix;
}
function makeBatch(group, geo, material, count, cast = false) {
  const mesh = new THREE.InstancedMesh(geo, material, count);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = cast;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);
  return mesh;
}
function uploadInstances(attribute, count) {
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}
function pushBox(batch, x, y, z, yaw, w, h, d, color) {
  const index = batch.count++;
  batch.setMatrixAt(index, transform(x, y, z, yaw, w, h, d));
  batch.setColorAt(index, tint.set(color));
}
function fixtures(group) {
  const rig = new VoxelMesh(),
    lenses = [],
    stationSet = edges.filter((e) => e.station);
  for (const e of edges) {
    const angle = -e.angle,
      side = e.road.width * 0.5 + 0.57;
    const add = (offset, y, along, w, h, d, c) => {
      const p = roadPoint(e, e.length + along, offset);
      rig.box(p.x, y, p.z, w, h, d, c, 0, angle);
      return p;
    };
    if (signalNodes.has(e.to)) {
      const waiting = scooterBox(e);
      if (waiting) {
        const {left, right, back, front} = waiting, mid = (left + right) / 2;
        const mark = (offset, along, width, length) => add(offset, 0.087, along - e.length, width, 0.018, length, 0xf1efdd);
        mark(mid, front, right - left, 0.22);
        mark(mid, back, right - left, 0.29);
        for (const side of [left, right]) mark(side, (back + front) / 2, 0.12, front - back);
        // A painted scooter in plan: tyres, tapered footboard, saddle and bars.
        const center = (back + front) / 2;
        for (const end of [-0.95, 0.95]) mark(mid, center + end, 0.24, 0.55);
        mark(mid, center - 0.22, 0.63, 1.02);
        mark(mid, center + 0.43, 0.26, 0.58);
        mark(mid, center + 0.69, 1.05, 0.17);
      }
      add(side, 2.76, 0.15, 0.135, 5.46, 0.147, 0x77898a);
      add(side, 1.03, 0.15, 0.192, 1.93, 0.194, 0x627775);
      add(side - 1.28, 5.425, 0.15, 2.64, 0.136, 0.14, 0x7b9090);
      add(side - 2.6, 5.15, 0.15, 1.43, 0.53, 0.41, 0x35433f);
      add(side - 2.6, 5.46, -0.04, 1.49, 0.084, 0.62, 0x475650);
      for (let i = 0; i < 3; i++) {
        const p = roadPoint(e, e.length - 0.079, side - 2.6 + (i - 1) * 0.397);
        lenses.push({ e, p, i, y: 5.15, yaw: angle });
      }
      // Black-and-yellow striped lower sleeve common on local street poles.
      for (let k = 0; k < 3; k++) add(side, 0.26 + k * 0.23, 0.15, 0.198, 0.079, 0.2, 0xdbac45);
    }
    if (e.station) {
      const p = roadPoint(e, e.length * 0.53, side + 0.54),
        yaw = -e.angle;
      const stationBox = (across, y, along, w, h, d, c) => {
        rig.box(p.x + e.rx * across + e.dx * along, y, p.z + e.rz * across + e.dz * along, w, h, d, c, 0, yaw);
      };
      stationBox(0, 1.35, 0, 0.095, 2.68, 0.095, 0x788d87);
      stationBox(0, 2.35, 0, 0.126, 0.67, 0.66, 0x398273);
      stationBox(0, 1.64, 0, 0.13, 0.61, 0.46, 0xf4e5bc);
      for (let i = 0; i < 4; i++)
        stationBox(-0.075, 1.81 - i * 0.09, 0.015, 0.014, 0.026, 0.27, i % 2 ? 0x509382 : 0x6f8279);
      if (e.length > 54 && stationSet.indexOf(e) % 2 === 0) {
        stationBox(0.4, 2.67, -2.5, 1.76, 0.18, 3.88, 0x559b94);
        stationBox(0.04, 2.57, -2.5, 1.77, 0.064, 3.9, 0xd0cabe);
        for (const i of [-1, 1]) stationBox(0.97, 1.35, -2.5 + i * 1.55, 0.12, 2.58, 0.13, 0x78918c);
        stationBox(0.62, 0.48, -2.5, 0.58, 0.13, 2.82, 0xc69867);
        for (const k of [-1, 1]) stationBox(0.61, 0.23, -2.5 + k * 1.12, 0.33, 0.45, 0.12, 0x6b807e);
      }
    }
  }
  for (const p of workZone.cones) {
    rig.box(p.x, 0.066, p.z, 0.54, 0.1, 0.54, 0x403940);
    rig.box(p.x, 0.23, p.z, 0.34, 0.26, 0.34, 0xef7333);
    rig.box(p.x, 0.385, p.z, 0.237, 0.1, 0.237, 0xffe3ab);
    rig.box(p.x, 0.482, p.z, 0.16, 0.14, 0.16, 0xe55c30);
  }
  const m = new THREE.Mesh(rig.geometry(), sidewalkFixtures);
  m.receiveShadow = true;
  group.add(m);
  const lamps = makeBatch(group, box, glow, lenses.length);
  const colors = [0xff6451, 0xffc650, 0x70f3a0],
    inactive = [0x693c38, 0x655442, 0x325347];
  // Thin housings face the approaching lane. The same phase drives right of way.
  lenses.forEach(({ p, y, yaw }, i) => lamps.setMatrixAt(i, transform(p.x, y, p.z, yaw, 0.272, 0.276, 0.046)));
  lamps.count = lenses.length;
  lamps.instanceMatrix.needsUpdate = true;
  return (time) => {
    for (let i = 0; i < lenses.length; i++) {
      const l = lenses[i],
        phase = signalState(l.e, time),
        on = l.i === (phase === 'green' ? 2 : phase === 'amber' ? 1 : 0);
      lamps.setColorAt(i, tint.set(on ? colors[l.i] : inactive[l.i]));
    }
    if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
  };
}
// Keep the distant silhouette and its original paint. The detailed limbs, trim and
// tiny projections are smaller than a pixel at this distance on a street camera.
const distantModels = new WeakMap();
function distantGeometry(kind, detail) {
  if (distantModels.has(detail)) return distantModels.get(detail);
  const ranked = detail.userData.lodParts
    .map((part) => {
      const { w, h, d } = part;
      // Two broad faces matter more for the outline than the depth of a thin panel.
      let area = Math.max(w * h, h * d, w * d);
      // Preserve the outer tyre where it touches the road. Its hub rings and spokes can drop out.
      if (part.count > 36) {
        const positions = detail.attributes.position;
        let lowest = Infinity;
        for (let i = part.start; i < part.start + part.count; i++) lowest = Math.min(lowest, positions.getY(i));
        if (lowest < 0.014) area = Infinity;
      }
      return { part, area };
    })
    .sort((a, b) => b.area - a.area);
  const limit = kind === 'pedestrian' ? 9 : VEHICLES[kind].w < 1 ? 22 : 26;
  const indices = [];
  for (const { part } of ranked.slice(0, limit)) {
    for (let i = part.start; i < part.start + part.count; i++) indices.push(i);
  }
  const proxy = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(detail.attributes)) proxy.setAttribute(name, attribute);
  proxy.setIndex(indices);
  proxy.boundingSphere = detail.boundingSphere;
  distantModels.set(detail, proxy);
  return proxy;
}

function populationByStyle(actors) {
  const counts = new Map();
  for (const a of actors) {
    const key = a.kind + ':' + a.variant;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

export function createTraffic(scene, seed = 1) {
  let sim = makeSimulation(seed);
  let population = populationByStyle(sim.actors);
  let lastWarningHeading,
    nextSignal = -Infinity;
  const root = new THREE.Group();
  root.name = '信義區車流';
  scene.add(root);
  const updateMarkets = createMarketArt(root, sim.marketPlots);
  const updateSignals = fixtures(root),
    batches = new Map();
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x888e8b });
  const shadeMat = new THREE.MeshBasicMaterial({
    color: 0x403d4f,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const shadeGeo = new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2);
  const frustum = new THREE.Frustum(),
    bounds = new THREE.Sphere();
  const clip = new THREE.Matrix4(),
    lastClip = new THREE.Matrix4();
  const renderStats = {
    submitted: 0,
    near: 0,
    distant: 0,
    vehicles: 0,
    motorcycles: 0,
    bicycles: 0,
    pedestrians: 0,
  };
  let lastTime = -Infinity,
    lastPlayerX,
    lastPlayerZ,
    lastHadCamera;
  let lights, doors, shadows;

  function reserve(mesh, geometry, material, capacity) {
    if (mesh && mesh.instanceMatrix.count >= capacity) return mesh;
    if (mesh) {
      root.remove(mesh);
      mesh.dispose();
    }
    return makeBatch(root, geometry, material, Math.max(1, capacity));
  }
  function reserveEffects() {
    lights = reserve(lights, box, glow, sim.cars.length * 6);
    doors = reserve(doors, box, doorMat, sim.cars.length);
    shadows = reserve(shadows, shadeGeo, shadeMat, sim.actors.length);
  }
  function instanceBatch(actor, pose, distant) {
    const family = actor.kind + ':' + actor.variant;
    const key = distant ? family + ':far' : actor.kind + ':' + pose;
    const current = batches.get(key),
      capacity = population.get(family);
    if (current && current.instanceMatrix.count >= capacity) return current;
    const detail = modelGeometry(actor.kind, pose);
    const geometry = distant ? distantGeometry(actor.kind, detail) : detail;
    const batch = reserve(current, geometry, vehicleMaterial, capacity);
    batches.set(key, batch);
    return batch;
  }
  function draw(player, camera) {
    if (camera) {
      camera.updateMatrixWorld();
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    }
    if (
      lastTime === sim.time &&
      lastPlayerX === player?.x &&
      lastPlayerZ === player?.z &&
      lastHadCamera === !!camera &&
      (!camera || lastClip.equals(clip))
    )
      return;
    lastTime = sim.time;
    lastPlayerX = player?.x;
    lastPlayerZ = player?.z;
    lastHadCamera = !!camera;
    if (camera) {
      frustum.setFromProjectionMatrix(clip);
      lastClip.copy(clip);
    }
    updateMarkets(sim.marketPlots);
    for (const b of batches.values()) b.count = 0;
    for (const key in renderStats) renderStats[key] = 0;
    doors.count = lights.count = shadows.count = 0;
    const flashOn = Math.floor(sim.time * 2.6) % 2 === 0;
    for (const a of sim.actors) {
      const w = a.width,
        l = a.length,
        pedestrian = a.kind === 'pedestrian';
      if (camera) {
        bounds.center.set(a.x, 1.1, a.z);
        bounds.radius = l * 0.5 + 1.45;
        if (!frustum.intersectsSphere(bounds)) continue;
      }
      const dxView = a.x - (camera?.position.x ?? player?.x ?? a.x);
      const dzView = a.z - (camera?.position.z ?? player?.z ?? a.z);
      const dyView = camera?.position.y ?? 0;
      const range2 = dxView * dxView + dzView * dzView + dyView * dyView;
      if (player && range2 > 320 * 320) continue;
      const detailRange = pedestrian ? 47 : w < 1 ? 59 : 78;
      const distant = range2 > detailRange * detailRange || (!player && !camera);
      const moving = pedestrian && a.speed > 0.3;
      const phase = a.age * 8 + Number(a.id.slice(1));
      const gait = moving ? Math.sin(phase) : 0;
      const poseVariant = !distant && gait < 0 ? a.variant + pedestrianPoseStride : a.variant;
      const b = instanceBatch(a, poseVariant, distant);
      const bob = Math.abs(gait) * 0.037;
      const lean = moving ? gait * 0.047 : a.kind === 'scooter' || a.kind === 'moto' ? -a.yaw * 0.31 : 0;
      b.setMatrixAt(
        b.count++,
        transform(a.x, (pedestrian && !a.crossing ? 0.15 : 0.05) + bob, a.z, -a.heading, 1, 1, 1, lean),
      );
      renderStats.submitted++;
      if (distant) renderStats.distant++;
      else renderStats.near++;
      if (pedestrian) renderStats.pedestrians++;
      else if (a.kind === 'bike') renderStats.bicycles++;
      else if (w < 1) renderStats.motorcycles++;
      else renderStats.vehicles++;
      if (range2 < 115 * 115)
        shadows.setMatrixAt(shadows.count++, transform(a.x, 0.072, a.z, -a.heading, w * 0.62, 1, l * 0.54));
      if (pedestrian) continue;
      const dx = Math.sin(a.heading),
        dz = -Math.cos(a.heading),
        rx = -dz,
        rz = dx;
      if (a.door > 0.025 && range2 < 120 * 120) {
        const p = doorPosition(a);
        doors.setMatrixAt(doors.count++, transform(p.x, 0.985, p.z, p.yaw, 0.12, 0.72, 0.99));
      }
      if (range2 > 145 * 145) continue;
      if (a.braking && a.kind !== 'bike') {
        const rear = l * (w > 1 ? 0.505 : 0.41);
        for (const side of [-1, 1])
          pushBox(
            lights,
            a.x - dx * rear + rx * w * side * 0.31,
            w > 1 ? 0.802 : 0.675,
            a.z - dz * rear + rz * w * side * 0.31,
            -a.heading,
            w * 0.145,
            0.075,
            0.058,
            0xff5548,
          );
      }
      if (a.lightDir && flashOn) {
        const sides = a.lightDir === 2 ? [-1, 1] : [a.lightDir];
        for (const side of sides) {
          const aside = side * w * 0.4;
          for (const end of [-1, 1])
            pushBox(
              lights,
              a.x + dx * l * 0.47 * end + rx * aside,
              w > 1 ? 0.818 : 0.697,
              a.z + dz * l * 0.47 * end + rz * aside,
              -a.heading,
              w * 0.105,
              0.105,
              0.065,
              0xffbe42,
            );
        }
      }
    }
    for (const mesh of [...batches.values(), lights, doors, shadows]) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) uploadInstances(mesh.instanceMatrix, mesh.count);
    }
    if (lights.count && lights.instanceColor) uploadInstances(lights.instanceColor, lights.count);
    if (sim.time >= nextSignal) {
      updateSignals(sim.time);
      nextSignal = sim.time + 0.16;
    }
  }
  function reset(newSeed = seed) {
    sim = makeSimulation(newSeed);
    population = populationByStyle(sim.actors);
    reserveEffects();
    nextSignal = lastTime = -Infinity;
    draw(spawn);
  }
  function update(dt, player, difficulty = 0) {
    let remain = Math.min(dt, 0.15);
    while (remain > 0.00001) {
      const step = Math.min(1 / 30, remain);
      sim.tick(step, player, difficulty);
      remain -= step;
    }
    lastWarningHeading = player?.heading;
  }
  reserveEffects();
  draw(spawn);
  return {
    reset,
    update,
    present: draw,
    get actors() {
      return sim.actors;
    },
    get time() {
      return sim.time;
    },
    get stats() {
      return sim.counters;
    },
    get marketState() {
      return sim.marketState;
    },
    get renderStats() {
      return { ...renderStats };
    },
    contacts: (x, z) => sim.contacts(x, z),
    getWarning: (x, z) => sim.warning(x, z, lastWarningHeading),
  };
}
