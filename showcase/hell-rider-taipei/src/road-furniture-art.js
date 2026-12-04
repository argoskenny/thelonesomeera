import * as THREE from 'three';
import { VoxelMesh } from './vehicles.js';
import { roadFurniture, pointOnFixture } from './road-furniture.js';
import { roads } from './world.js';

const concrete = 0xb6b4a2,
  white = 0xf4ead2,
  metal = 0x788a89,
  yellow = 0xf2b536,
  black = 0x393d3c,
  orange = 0xe76630,
  red = 0xbd4f3f,
  green = 0x52825b;

// Each section uses the same oriented local frame as its collision and lane reservation.
function draw(s, mesh) {
  const yaw = Math.atan2(-s.dx, -s.dz),
    half = s.length / 2;
  const box = (a, y, t, w, h, d, color, rx = 0, rz = 0) => {
    const p = pointOnFixture(s, a, t);
    mesh.box(p.x, y, p.z, w, h, d, color, rx, yaw, rz);
  };
  const delineator = (t, colour = yellow) => {
    box(0, 0.14, t, 0.34, 0.19, 0.33, black);
    box(0, 0.52, t, 0.15, 0.7, 0.15, colour);
    for (const h of [0.57, 0.75]) box(0, h, t, 0.163, 0.075, 0.163, white);
  };
  const beacon = (a, t, h) => {
    box(a, h - 0.09, t, 0.22, 0.11, 0.22, black);
    box(a, h + 0.05, t, 0.19, 0.19, 0.19, 0xffb043);
    box(a, h + 0.15, t, 0.14, 0.035, 0.14, 0xffda7f);
  };
  const bandedCurb = (a, t, w, d) => {
    box(a, 0.18, t, w, 0.25, d, concrete);
    const n = Math.max(1, Math.ceil(d / 0.7));
    for (const side of [-1, 1])
      for (let i = 0; i < n; i++)
        box(
          a + side * (w / 2 - 0.026),
          0.2,
          t - d / 2 + ((i + 0.5) * d) / n,
          0.065,
          0.23,
          d / n + 0.004,
          i % 2 ? black : yellow,
        );
  };
  const hatch = (a, t, w, d) => {
    // Black/yellow paddles face traffic from either end of the road.
    box(a, 0.56, t, w, 0.55, d, black);
    for (const k of [-1, 0, 1])
      for (const sign of [-1, 1])
        box(a + (k * w) / 3.7, 0.56, t + sign * (d / 2 + 0.011), 0.095, 0.48, 0.028, yellow, 0, -0.31);
  };
  switch (s.type) {
    case 'refuge': {
      const width = roads[s.roadId].width;
      for (const direction of [-1, 1]) {
        bandedCurb(0, direction * 1.98, s.width, 1.77);
        delineator(direction * 2.12);
        // Mid-block crossing aligns with the flush channel cut into this island.
        for (let across = 1.55; across < width / 2 - 0.32; across += 1.08)
          box(direction * across, 0.081, 0, 0.49, 0.015, 2.1, white);
        box(0, 0.093, 0.8 * direction, 1.6, 0.06, 0.38, yellow);
      }
      break;
    }
    case 'planting':
      bandedCurb(0, 0, s.width, s.length);
      box(0, 0.32, 0, 1.19, 0.05, s.length - 0.28, 0x735c48);
      for (let i = 0; i < 7; i++) {
        const t = (i - 3) * 1.22,
          a = i % 2 === 0 ? -0.09 : 0.12;
        box(a, 0.56, t, 0.83, 0.48, 1.18, i % 2 ? green : 0x6a8857);
        box(a - 0.05, 0.81, t + 0.04, 0.58, 0.16, 0.85, i % 2 ? 0x789555 : 0x87a664);
      }
      break;
    case 'nose':
      for (let i = 0; i < 8; i++) {
        const t = s.length * ((i + 0.5) / 8 - 0.5),
          width = s.width * Math.min(1, 0.39 + (i / 7) * 0.95);
        box(0, 0.17, t, width, 0.23, s.length / 8 + 0.01, i % 2 ? concrete : yellow);
      }
      delineator(half - 0.5);
      box(0, 0.99, half - 0.5, 0.46, 0.39, 0.093, 0x387195);
      for (const k of [-1, 1]) box(k * 0.072, 0.99, half - 0.56, 0.078, 0.22, 0.035, white, 0, k * 0.6);
      break;
    case 'rail':
      box(0, 0.18, 0, s.width, 0.26, s.length, concrete);
      for (const t of [-3.7, -1.9, 0, 1.9, 3.7]) box(0, 0.54, t, 0.085, 0.8, 0.1, metal);
      for (const h of [0.56, 0.89]) box(0, h, 0, 0.14, 0.074, s.length - 0.22, 0x8ea29c);
      for (let t = -3.6; t <= 3.6; t += 0.6) box(0, 0.7, t, 0.13, 0.37, 0.24, 0x50716a, 0.12);
      for (const sign of [-1, 1]) box(0, 0.74, sign * (half - 0.12), 0.26, 0.15, 0.08, yellow);
      break;
    case 'posts':
      for (let i = -2; i <= 2; i++) delineator(i * 1.6, orange);
      break;
    case 'water':
      for (let i = 0; i < 4; i++) {
        const t = (i - 1.5) * 1.63,
          c = i % 2 ? white : red;
        box(0, 0.23, t, 0.76, 0.34, 1.59, c);
        box(0, 0.55, t, 0.48, 0.35, 1.52, c);
        box(0, 0.75, t, 0.4, 0.09, 1.45, c);
        box(0, 0.808, t + 0.43, 0.12, 0.04, 0.13, black);
        for (const a of [-0.25, 0.25])
          for (const z of [-0.38, 0.38]) box(a, 0.59, t + z, 0.018, 0.08, 0.3, i % 2 ? orange : white);
      }
      break;
    case 'trench':
      box(0, 0.09, 0, s.width, 0.06, s.length, 0x715c4f);
      for (const a of [-0.7, 0.7]) {
        box(a, 0.81, 0, 0.09, 1.24, s.length - 0.15, 0x488c82);
        for (let t = -3.36; t <= 3.4; t += 0.4) box(a * 1.07, 0.84, t, 0.035, 1.13, 0.045, 0x67a69c);
        for (const h of [0.35, 1.45]) box(a, h, 0, 0.13, 0.07, s.length, metal);
      }
      for (const t of [-half + 0.1, half - 0.1]) {
        box(0, 0.85, t, 1.49, 1.3, 0.13, 0x579889);
        hatch(0, t, 1.38, 0.16);
        beacon(0.58, t, 1.53);
      }
      break;
    case 'trestle':
      for (const t of [-1.7, 1.7]) {
        for (const a of [-0.39, 0.39])
          for (const side of [-1, 1]) box(a, 0.45, t + side * 0.17, 0.09, 0.84, 0.09, metal, side * 0.34);
        hatch(0, t, 1.02, 0.11);
        beacon(0.37, t, 0.91);
      }
      for (const a of [-0.43, 0.43]) box(a, 0.55, 0, 0.065, 0.075, 3.38, orange);
      break;
    case 'trailer': {
      box(0, 0.46, 0, 1.03, 0.39, 2.97, yellow);
      box(0, 0.2, -1.43, 0.79, 0.12, 0.82, metal);
      for (const a of [-0.56, 0.56]) for (const t of [-0.43, 0.51]) box(a, 0.31, t, 0.19, 0.45, 0.49, black);
      box(0, 1.12, 0.1, 0.15, 1.19, 0.16, metal);
      box(0, 1.86, 0.12, 1.24, 0.88, 0.19, black);
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 5; i++) box((i - 2) * 0.19, 1.86, 0.12 + sign * 0.105, 0.115, 0.115, 0.033, yellow);
        for (const dir of [-1, 1])
          for (const u of [1, 2])
            box(
              sign * (0.38 - u * 0.14),
              1.86 + dir * u * 0.12,
              0.12 + sign * 0.105,
              0.12,
              0.12,
              0.036,
              0xffba36,
            );
      }
      beacon(0, 0.12, 2.42);
      break;
    }
    case 'platform':
      box(0, 0.19, 0, s.width, 0.25, s.length, 0xaeae98);
      for (let t = -half + 0.46; t < half; t += 0.88) {
        box(0, 0.326, t, 0.57, 0.025, 0.82, 0xd6b768);
        for (const a of [-0.17, 0.02, 0.2]) box(a, 0.35, t, 0.043, 0.024, 0.64, yellow);
      }
      for (const t of [-half + 0.45, half - 0.45]) delineator(t);
      break;
  }
}
export function addRoadFurniture(scene) {
  const batches = new Map();
  for (const s of roadFurniture) {
    const key = Math.floor(s.x / 100) + ',' + Math.floor(s.z / 100);
    if (!batches.has(key)) batches.set(key, new VoxelMesh());
    draw(s, batches.get(key));
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const group = new THREE.Group();
  group.name = '道路安全島與施工設施';
  for (const rig of batches.values()) {
    const mesh = new THREE.Mesh(rig.geometry(), material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}
