import * as THREE from 'three';
import { CITY_DETAIL_RADIUS } from './city-streaming.js';
import { createMarketArt } from './market-traffic-art.js';
import { VEHICLES, modelGeometry, pedestrianPoseStride, vehicleMaterial } from './vehicles.js';
import {
  realisticGeometry,
  realisticModel,
  animateWheelsAndLimbs,
  prepareMotion,
  carDoor,
  contactGradient,
  vehicleLamps,
  signalLenses,
} from './real/traffic-art.js';
import { edges, roadPoint, signalNodes, signalState, makeSimulation, doorPosition } from './traffic-simulation.js';

const temp = new THREE.Object3D(),
  tint = new THREE.Color();
const box = new THREE.BoxGeometry(1, 1, 1);
const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
function transform(x, y, z, yaw, w = 1, h = 1, d = 1, roll = 0) {
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  temp.rotation.set(0, yaw, roll, 'YXZ');
  temp.updateMatrix();
  return temp.matrix;
}
function makeBatch(group, geo, material, count, cast = false) {
  const mesh = new THREE.InstancedMesh(geo, material, count);
  prepareMotion(mesh);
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
function trafficLights(group, realistic) {
  const signals = edges
    .filter((edge) => signalNodes.has(edge.to))
    .map((edge) => {
      const offset = edge.road.width * 0.5 + 0.57 - 2.6;
      const center = roadPoint(edge, edge.length - 0.079, offset);
      const lenses = [-1, 0, 1].map((side) => {
        const p = roadPoint(edge, edge.length - 0.079, offset + side * 0.397);
        return transform(p.x, 5.15, p.z, -edge.angle, 0.272, 0.276, 0.046).clone();
      });
      return { edge, center, lenses, phase: -1 };
    });
  const lens = realistic ? new THREE.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2) : box;
  const lamps = makeBatch(group, lens, realistic ? signalLenses() : glow, signals.length * 3);
  lamps.name = '交通號誌燈';
  const lit = realistic ? [0xff3020, 0xffb518, 0x19ff87] : [0xff6451, 0xffc650, 0x70f3a0];
  const unlit = realistic ? [0x271d1d, 0x24231f, 0x152222] : [0x693c38, 0x655442, 0x325347];
  const local = [];
  let lastX = Infinity,
    lastY = Infinity,
    lastZ = Infinity,
    lastUpdate = -Infinity,
    hadFocus;
  return (time, focus) => {
    const x = focus?.x ?? 0,
      y = focus?.y ?? 0,
      z = focus?.z ?? 0;
    const moved = !!focus !== hadFocus || Math.hypot(x - lastX, y - lastY, z - lastZ) > 5;
    if (moved) {
      local.length = 0;
      hadFocus = !!focus;
      lastX = x;
      lastY = y;
      lastZ = z;
      for (const signal of signals) {
        // The 27 cm lens occupies about one pixel at this distance on a street camera.
        if (focus && (x - signal.center.x) ** 2 + (y - 5.15) ** 2 + (z - signal.center.z) ** 2 > 210 ** 2)
          continue;
        const first = local.length * 3;
        signal.lenses.forEach((matrix, i) => lamps.setMatrixAt(first + i, matrix));
        local.push(signal);
      }
      lamps.count = local.length * 3;
      lamps.visible = lamps.count > 0;
      if (lamps.count) uploadInstances(lamps.instanceMatrix, lamps.count);
    }
    if (!moved && time >= lastUpdate && time - lastUpdate < 0.16) return;
    lastUpdate = time;
    let changed = false;
    local.forEach((signal, i) => {
      const state = signalState(signal.edge, time);
      const phase = state === 'green' ? 2 : state === 'amber' ? 1 : 0;
      if (!moved && signal.phase === phase) return;
      signal.phase = phase;
      for (let j = 0; j < 3; j++) {
        tint.set(j === phase ? lit[j] : unlit[j]);
        if (realistic && j === phase) tint.multiplyScalar(1.65);
        lamps.setColorAt(i * 3 + j, tint);
      }
      changed = true;
    });
    if (changed) uploadInstances(lamps.instanceColor, lamps.count);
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

export function createTraffic(scene, seed = 1, simulate = makeSimulation, realistic = false) {
  let sim = simulate(seed);
  let population = populationByStyle(sim.actors);
  let lastWarningHeading;
  const root = new THREE.Group();
  root.name = '信義區車流';
  scene.add(root);
  const updateMarkets = sim.marketPlots ? createMarketArt(root, sim.marketPlots) : null;
  const updateSignals = simulate === makeSimulation ? trafficLights(root, realistic) : null,
    batches = new Map();
  const doorMat = realistic
    ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.25 })
    : new THREE.MeshLambertMaterial({ color: 0x888e8b });
  const doorGeo = realistic ? carDoor() : box;
  const lightGeo = realistic ? new THREE.SphereGeometry(0.5, 12, 6) : box;
  const shadeMat = new THREE.MeshBasicMaterial({
    color: realistic ? 0x090e12 : 0x403d4f,
    map: realistic ? contactGradient() : null,
    transparent: true,
    opacity: realistic ? 0.61 : 0.19,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const shadeGeo = (realistic ? new THREE.PlaneGeometry(2, 2) : new THREE.CircleGeometry(1, 10)).rotateX(
    -Math.PI / 2,
  );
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
    lights = reserve(lights, lightGeo, glow, sim.cars.length * 6);
    doors = reserve(doors, doorGeo, doorMat, sim.cars.length);
    shadows = reserve(shadows, shadeGeo, shadeMat, sim.actors.length);
  }
  function instanceBatch(actor, pose, distant) {
    const family = actor.kind + ':' + actor.variant;
    const key = distant ? family + ':far' : actor.kind + ':' + pose;
    const current = batches.get(key),
      capacity = population.get(family);
    if (current && current.instanceMatrix.count >= capacity) return current;
    let geometry,
      material = vehicleMaterial;
    if (realistic) {
      ({ geometry, material } = realisticModel(actor.kind, actor.variant, distant));
    } else {
      const detail = modelGeometry(actor.kind, pose);
      geometry = distant ? distantGeometry(actor.kind, detail) : detail;
    }
    const batch = reserve(current, geometry, material, capacity);
    batch.receiveShadow = realistic && !distant;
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
    updateMarkets?.(sim.marketPlots);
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
      if ((player && range2 > 320 * 320) || (!player && camera && range2 > CITY_DETAIL_RADIUS ** 2)) continue;
      const detailRange = pedestrian ? 47 : w < 1 ? 59 : 78;
      const distant = range2 > detailRange * detailRange || (!player && !camera);
      let poseVariant = a.variant;
      if (pedestrian && !realistic) {
        const phase = Math.floor(((a.walkDistance ?? 0) * 8) / 0.95) % 8;
        const slot = a.stepping && !distant ? [0, 2, 3, 4, 1, 5, 6, 7][phase] : 8;
        poseVariant += slot * pedestrianPoseStride;
      }
      const b = instanceBatch(a, poseVariant, distant);
      const lean = a.kind === 'scooter' || a.kind === 'moto' ? -a.yaw * 0.31 : 0;
      b.setMatrixAt(
        b.count++,
        transform(a.x, pedestrian && !a.crossing ? 0.15 : 0.05, a.z, -a.heading, 1, 1, 1, lean),
      );
      if (realistic && !distant) animateWheelsAndLimbs(b, a, sim.time);
      renderStats.submitted++;
      if (distant) renderStats.distant++;
      else renderStats.near++;
      if (pedestrian) renderStats.pedestrians++;
      else if (a.kind === 'bike') renderStats.bicycles++;
      else if (w < 1) renderStats.motorcycles++;
      else renderStats.vehicles++;
      if (range2 < 115 * 115) {
        const y = realistic && pedestrian && !a.crossing ? 0.175 : 0.072;
        const halfWidth = realistic && w < 1 && !pedestrian ? w * 0.49 : w * 0.62;
        shadows.setMatrixAt(shadows.count++, transform(a.x, y, a.z, -a.heading, halfWidth, 1, l * 0.54));
      }
      if (pedestrian) continue;
      const dx = Math.sin(a.heading),
        dz = -Math.cos(a.heading),
        rx = -dz,
        rz = dx;
      if (a.door > 0.025 && range2 < 120 * 120) {
        const p = doorPosition(a);
        if (realistic) {
          doors.setColorAt(doors.count, tint.set(b.geometry.userData.paint));
          doors.setMatrixAt(doors.count++, transform(p.x, 0.05, p.z, p.yaw));
        } else doors.setMatrixAt(doors.count++, transform(p.x, 0.985, p.z, p.yaw, 0.12, 0.72, 0.99));
      }
      if (range2 > 145 * 145) continue;
      if (realistic) {
        vehicleLamps(a, b.geometry, flashOn, lights, pushBox);
        continue;
      }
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
      if (mesh.visible) {
        uploadInstances(mesh.instanceMatrix, mesh.count);
        if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true;
      }
    }
    if (doors.count && doors.instanceColor) uploadInstances(doors.instanceColor, doors.count);
    if (lights.count && lights.instanceColor) uploadInstances(lights.instanceColor, lights.count);
    updateSignals?.(sim.time, player ?? camera?.position);
  }
  function reset(newSeed = seed) {
    sim = simulate(newSeed);
    population = populationByStyle(sim.actors);
    reserveEffects();
    lastTime = -Infinity;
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
  return {
    geometryFor: realistic ? realisticGeometry : modelGeometry,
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
