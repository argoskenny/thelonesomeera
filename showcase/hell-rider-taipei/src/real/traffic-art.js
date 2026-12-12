import * as THREE from 'three';
import { VEHICLES } from '../vehicles.js';
import { movingAuto } from './auto.js';
import { movingActor } from './traffic-actors.js';

export function realisticModel(kind, variant, distant = false) {
  return VEHICLES[kind].w > 1 ? movingAuto(kind, variant, distant) : movingActor(kind, variant, distant);
}

export function realisticGeometry(kind, variant) {
  return realisticModel(kind, variant).geometry;
}

// InstancedMesh.setMorphAt allocates the weight texture at the active count.
// Do that before resetting the draw count; later frames may show more actors.
export function prepareMotion(mesh) {
  const size = mesh.geometry.morphAttributes.position?.length;
  if (!size) return;
  mesh.userData.pose = { morphTargetInfluences: new Float32Array(size) };
  mesh.setMorphAt(0, mesh.userData.pose);
}

const rotations = new WeakMap();
export function animateWheelsAndLimbs(batch, actor, time) {
  const pose = batch.userData.pose;
  if (!pose) return;
  const weights = pose.morphTargetInfluences;
  if (actor.kind === 'pedestrian') {
    const phase = (actor.walkDistance ?? 0) * ((2 * Math.PI) / 1.24);
    const stride = actor.stepping ? 1 : 0;
    const lift = Math.cos(phase) * stride;
    weights[0] = Math.sin(phase) * stride;
    weights[1] = Math.max(0, -lift);
    weights[2] = Math.max(0, lift);
  } else {
    let rotation = rotations.get(actor);
    if (!rotation || time < rotation.last) {
      rotation = { last: time, metres: 0 };
      rotations.set(actor, rotation);
    }
    rotation.metres += Math.min(0.15, Math.max(0, time - rotation.last)) * (actor.speed ?? 0);
    rotation.last = time;
    const angle = rotation.metres / batch.geometry.userData.radius;
    weights[0] = Math.sin(angle);
    weights[1] = Math.cos(angle) - 1;
    if (weights.length === 4) {
      weights[2] = Math.sin(rotation.metres * 1.15);
      weights[3] = Math.cos(rotation.metres * 1.15);
    }
  }
  batch.setMorphAt(batch.count - 1, pose);
}

// A contact gradient keeps tyres grounded without re-rendering the static
// buildings' shadow map every time the traffic advances.
export function contactGradient() {
  const n = 32,
    pixels = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = (((i % n) + 0.5) * 2) / n - 1;
    const z = ((Math.floor(i / n) + 0.5) * 2) / n - 1;
    const opacity = 1 - THREE.MathUtils.smoothstep(Math.pow(x, 4) + Math.pow(z, 4), 0.025, 1);
    pixels.set([255, 255, 255, Math.round(opacity * 255)], i * 4);
  }
  const gradient = new THREE.DataTexture(pixels, n, n);
  gradient.minFilter = gradient.magFilter = THREE.LinearFilter;
  gradient.needsUpdate = true;
  return gradient;
}

export function carDoor() {
  const components = [];
  const add = (y, w, h, d, tint, z = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, y, z).toNonIndexed();
    const c = new THREE.Color(tint);
    const colors = new Float32Array(3 * g.attributes.position.count);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    components.push(g);
  };
  add(0.645, 0.112, 0.65, 0.97, 0xf9f9f9);
  add(1.182, 0.014, 0.422, 0.93, 0x3b4953);
  add(1.402, 0.04, 0.025, 0.969, 0x242729);
  for (const side of [-1, 1]) add(1.177, 0.04, 0.445, 0.04, 0x1a1c1f, side * 0.462);
  add(0.872, 0.154, 0.032, 0.169, 0xa2aab0, 0.26);
  add(0.636, 0.084, 0.055, 0.015, 0xff2b18, 0.489);
  const door = new THREE.BufferGeometry();
  for (const channel of ['position', 'normal', 'color']) {
    const data = components.flatMap((g) => Array.from(g.attributes[channel].array));
    door.setAttribute(channel, new THREE.Float32BufferAttribute(data, 3));
  }
  return door;
}

export function vehicleLamps(actor, geometry, flashOn, lights, push) {
  if (actor.kind === 'bike' || (!actor.braking && !(flashOn && actor.lightDir))) return;
  const auto = geometry.userData.lights,
    { heading, length, width } = actor;
  const dx = Math.sin(heading),
    dz = -Math.cos(heading);
  function lamp(side, along, y, w, h, colour) {
    push(
      lights,
      actor.x + dx * along - dz * side,
      0.05 + y,
      actor.z + dz * along + dx * side,
      -heading,
      w,
      h,
      0.045,
      colour,
    );
  }
  if (actor.braking) {
    if (auto) {
      const [x, y, z] = auto.rear;
      for (const s of [-1, 1]) lamp(x * s, z, y + 0.014, width * 0.123, 0.058, 0xff2f1e);
    } else lamp(0, -length * 0.445 - 0.023, 0.72, 0.245, 0.052, 0xff3020);
  }
  if (flashOn && actor.lightDir) {
    for (const s of [-1, 1]) {
      if (actor.lightDir !== 2 && s !== actor.lightDir) continue;
      if (auto) {
        for (const [x, y, z] of [auto.rear, auto.front])
          lamp(s * (x + width * 0.066), z, y + 0.025, width * 0.053, 0.082, 0xffac12);
      } else {
        lamp(s * width * 0.214, -length * 0.445 + 0.002, 0.72, 0.084, 0.054, 0xffb411);
        lamp(s * width * 0.205, 0.579, 0.861, 0.075, 0.054, 0xffb411);
      }
    }
  }
}

export function signalLenses() {
  // Warm edge and individual emitters in the foreground, solid colour at distance.
  const n = 64;
  const pixels = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n);
    const radius = Math.hypot(x - 31.5, y - 31.5) / 32;
    const led = Math.hypot((x % 4) - 1.5, (y % 4) - 1.5) < 1.98 ? 1 : 0.52;
    const value = Math.round((radius > 0.93 ? 0.13 : led) * 255);
    pixels.set([value, value, value, 255], i * 4);
  }
  const map = new THREE.DataTexture(pixels, n, n);
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}
