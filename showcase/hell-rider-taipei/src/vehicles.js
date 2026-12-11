import * as THREE from 'three';
import { fleetStyles, pedestrianPoseStride } from './fleet-styles.js';
import {
  motorcycleEquipment,
  cycleEquipment,
  carEquipment,
  workBody,
  busRoof,
  pedestrianWear,
} from './fleet-equipment.js';
export { fleetStyles, pedestrianPoseStride };

// Original voxel recipes. All dimensions are in metres, with the front at negative Z.
// Each recipe shares one vertex-colour material and one draw call across its instances.
const unit = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const wheelUnit = new THREE.CylinderGeometry(1, 1, 1, 10, 1).rotateZ(Math.PI / 2).toNonIndexed();
const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const cache = new Map();
const C = {
  tyre: 0x252a38,
  dark: 0x334452,
  glass: 0x578b9e,
  shine: 0xbbe6dc,
  alloy: 0xb7c5bf,
  ivory: 0xffe9bd,
  coral: 0xe35441,
  tail: 0xff4731,
  lamp: 0xfff0a9,
  amber: 0xffb930,
  skin: 0xdca485,
  pants: 0x3a4a62,
  jade: 0x287c78,
};
const leatherSeat = 0x9c765a;
const coat = [0x387f80, 0xb76955, 0x705d87, 0xe4a53e, 0x4e76a0, 0x768f60];
const skin = [0xefbd98, 0xbd8468, 0xd99f80, 0xe6af8d];
export const VEHICLES = {
  scooter: { w: 0.76, l: 1.88, v: 8.1, a: 3.4 },
  retro: { w: 0.8, l: 1.95, v: 7.2, a: 2.8 },
  electric: { w: 0.73, l: 1.74, v: 8.4, a: 3.8 },
  delivery: { w: 0.86, l: 2.05, v: 9.0, a: 3.4 },
  moto: { w: 0.85, l: 2.22, v: 10.3, a: 4.2 },
  bike: { w: 0.62, l: 1.76, v: 4.1, a: 1.25 },
  car: { w: 1.78, l: 4.12, v: 8.5, a: 2.3 },
  suv: { w: 1.94, l: 4.64, v: 8.2, a: 2 },
  hatch: { w: 1.71, l: 3.55, v: 8, a: 2.5 },
  taxi: { w: 1.81, l: 4.3, v: 9.0, a: 2.65 },
  bus: { w: 2.32, l: 8.3, v: 7.2, a: 1.45 },
  van: { w: 1.92, l: 4.5, v: 7.6, a: 1.95 },
  truck: { w: 2.18, l: 5.82, v: 7.2, a: 1.55 },
  garbage: { w: 2.2, l: 6.12, v: 6.5, a: 1.55 },
  pedestrian: { w: 0.52, l: 0.45, v: 1.3, a: 1.5 },
};
const pose = new THREE.Object3D(),
  vec = new THREE.Vector3(),
  normal = new THREE.Matrix3(),
  tint = new THREE.Color();
export class VoxelMesh {
  constructor() {
    this.lodParts = [];
    this.positions = [];
    this.normals = [];
    this.colors = [];
  }
  shape(geometry, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    normal.getNormalMatrix(pose.matrix);
    tint.set(color);
    const { position, normal: n } = geometry.attributes;
    this.lodParts.push({ start: this.positions.length / 3, count: position.count, w, h, d });
    for (let i = 0; i < position.count; i++) {
      vec.fromBufferAttribute(position, i).applyMatrix4(pose.matrix);
      this.positions.push(vec.x, vec.y, vec.z);
      vec.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      this.normals.push(vec.x, vec.y, vec.z);
      this.colors.push(tint.r, tint.g, tint.b);
    }
  }
  box(...args) {
    this.shape(unit, ...args);
  }
  wheel(x, z, r, w, cycle = false, y = r) {
    this.shape(wheelUnit, x, y, z, w, r, r, C.tyre);
    this.shape(wheelUnit, x, y, z, w + 0.018, r * (cycle ? 0.79 : 0.56), r * (cycle ? 0.79 : 0.56), C.alloy);
    this.shape(
      wheelUnit,
      x,
      y,
      z,
      w + 0.025,
      r * (cycle ? 0.63 : 0.34),
      r * (cycle ? 0.63 : 0.34),
      cycle ? C.dark : 0x738897,
    );
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, list] of [
      ['position', this.positions],
      ['normal', this.normals],
      ['color', this.colors],
    ])
      g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    g.userData.lodParts = this.lodParts;
    g.computeBoundingSphere();
    return g;
  }
}
function glyph(b, rows, color, cx, y, z, p) {
  rows.forEach((row, j) =>
    [...row].forEach((char, i) => {
      if (char === '1')
        b.box(cx + (i - (row.length - 1) / 2) * p, y - j * p, z, p * 1.02, p * 1.02, 0.009, color);
    }),
  );
}
function head(b, y, z, color, helmet = true, hero = false) {
  b.box(0, y, z, 0.29, 0.29, 0.26, color);
  if (!helmet) {
    b.box(0, y + 0.145, z + 0.018, 0.305, 0.105, 0.28, 0x453a3e);
    return;
  }
  b.box(0, y + 0.035, z + 0.009, 0.405, 0.285, 0.386, hero ? C.ivory : 0xe0dcbb);
  b.box(0, y + 0.175, z + 0.009, 0.337, 0.085, 0.31, hero ? 0xffefd2 : 0xf0e7ce);
  b.box(0, y + 0.01, z - 0.19, 0.35, 0.137, 0.046, C.dark);
  b.box(0, y + 0.045, z - 0.219, 0.3, 0.039, 0.01, 0x87bcbb);
  b.box(0, y - 0.098, z + 0.013, 0.408, 0.062, 0.37, hero ? 0x9f483c : C.dark);
  if (hero) {
    b.box(0, y + 0.22, z, 0.058, 0.012, 0.27, C.coral);
    b.box(0, y + 0.07, z + 0.205, 0.056, 0.185, 0.014, C.coral);
    b.box(-0.059, y + 0.069, z + 0.207, 0.017, 0.181, 0.014, 0xe4a64d);
    b.box(0, y - 0.057, z + 0.208, 0.24, 0.024, 0.021, 0x785e59);
    for (const side of [-1, 1]) {
      b.box(side * 0.123, y + 0.098, z + 0.208, 0.045, 0.024, 0.013, 0x9d9c91);
      b.box(side * 0.129, y + 0.052, z + 0.208, 0.045, 0.023, 0.013, 0x9d9c91);
    }
    for (const side of [-1, 1]) b.box(side * 0.206, y - 0.02, z + 0.02, 0.015, 0.092, 0.095, C.alloy);
  }
}
function rider(b, i, hero = false, cycle = false) {
  const j = hero ? C.jade : coat[i % coat.length],
    s = skin[i % skin.length],
    z = cycle ? 0.04 : 0.13;
  b.box(0, 0.875, z, 0.34, 0.2, 0.35, C.pants);
  for (const side of [-1, 1]) {
    b.box(side * 0.153, 0.73, z - 0.13, 0.14, 0.18, 0.36, C.pants);
    b.box(side * 0.165, 0.555, z - 0.27, 0.132, 0.27, 0.14, 0x46556c, -0.07);
    b.box(side * 0.17, 0.41, z - 0.3, 0.15, 0.085, 0.24, C.tyre);
    b.box(side * 0.17, 0.37, z - 0.335, 0.153, 0.035, 0.19, C.ivory);
  }
  b.box(0, 1.11, z - 0.015, 0.392, 0.42, 0.286, j, -0.065);
  b.box(0, 1.26, z - 0.049, 0.45, 0.18, 0.275, j);
  b.box(0, 0.93, z + 0.012, 0.39, 0.06, 0.295, 0x28555c);
  for (const side of [-1, 1]) {
    b.box(side * 0.225, 1.17, z - 0.14, 0.128, 0.21, 0.198, j, 0.18);
    b.box(side * 0.232, 1.08, z - 0.31, 0.11, 0.11, 0.24, j);
    b.box(side * 0.232, 1.08, z - 0.46, 0.105, 0.093, 0.096, hero ? C.dark : s);
    if (hero) b.box(side * 0.245, 1.17, z - 0.13, 0.102, 0.043, 0.203, C.ivory);
  }
  b.box(0, 1.37, z - 0.07, 0.17, 0.13, 0.15, s);
  head(b, 1.56, z - 0.075, s, true, hero);
  if (hero) {
    b.box(0, 1.26, z + 0.119, 0.45, 0.083, 0.045, 0x428f88);
    b.box(0, 1.225, z + 0.148, 0.42, 0.049, 0.021, 0xe3e5b7);
    for (const side of [-1, 1]) {
      b.box(side * 0.245, 1.22, z - 0.051, 0.135, 0.159, 0.2, j);
      b.box(side * 0.26, 1.237, z + 0.056, 0.1, 0.052, 0.017, 0xe7dfab);
    }
    for (const side of [-1, 1])
      b.box(side * 0.127, 1.08, z + 0.145, 0.047, 0.22, 0.02, 0x154e59, 0, 0, side * 0.1);
  }
}
function cargo(builder, hero) {
  // Drop the hero's box below the shoulder silhouette for the close chase camera.
  const b = hero
    ? {
        box: (x, y, z, w, h, d, c) =>
          builder.box(x * 0.94, 0.76 + (y - 0.83) * 0.79, z, w * 0.94, h * 0.79, d, c),
      }
    : builder;
  const color = hero ? 0xef703c : 0x40a399;
  b.box(0, 0.89, 0.665, 0.65, 0.102, 0.56, 0x273c46);
  b.box(0, 1.145, 0.665, 0.65, 0.49, 0.53, color);
  b.box(0, 1.405, 0.665, 0.696, 0.082, 0.58, hero ? 0xff994f : 0x74cec0);
  b.box(0, 1.353, 0.665, 0.668, 0.045, 0.551, 0x763f38);
  if (hero) {
    for (const s of [-1, 1]) {
      b.box(s * 0.223, 1.448, 0.665, 0.037, 0.016, 0.56, 0x8d4a38);
      b.box(s * 0.223, 1.411, 0.956, 0.037, 0.078, 0.019, 0xb66143);
    }
    b.box(0, 1.459, 0.692, 0.19, 0.012, 0.086, 0xf6be73);
  }
  for (const s of [-1, 1]) {
    b.box(s * 0.296, 1.126, 0.937, 0.041, 0.36, 0.02, C.dark);
    b.box(s * 0.295, 1.045, 0.955, 0.058, 0.062, 0.02, C.alloy);
    b.box(s * 0.33, 1.085, 0.66, 0.02, 0.049, 0.41, C.ivory);
  }
  b.box(0, 1.145, 0.937, 0.445, 0.244, 0.02, 0x2e4551);
  glyph(b, ['00110', '01100', '11111', '00110', '01100'], C.ivory, 0, 1.23, 0.953, 0.038);
}
function scooter(b, kind, i, hero = false, includeRider = true) {
  const retro = kind === 'retro',
    ev = kind === 'electric',
    big = kind === 'moto';
  const style = hero ? null : fleetStyles(kind)[i],
    shape = style?.body;
  const col = hero ? C.coral : style.color,
    l = VEHICLES[kind].l;
  const wheelRadius = hero
    ? 0.271
    : shape === 'mini'
      ? 0.227
      : shape === 'enduro'
        ? 0.344
        : big
          ? 0.317
          : shape === 'wide'
            ? 0.284
            : 0.271;
  const frontWidth = shape === 'sport' ? 0.19 : shape === 'mini' ? 0.125 : 0.153;
  b.wheel(0, -l * (shape === 'mini' ? 0.32 : 0.35), wheelRadius, frontWidth);
  b.wheel(0, l * 0.34, wheelRadius * 0.988, big ? 0.185 : 0.17);
  b.box(0, 0.338, 0, 0.22, 0.16, l * 0.74, C.dark);
  b.box(0, 0.39, -0.075, 0.408, 0.075, 0.8, 0x667780);
  b.box(0, 0.541, 0.405, 0.445, 0.255, 0.71, col, 0.07);
  b.box(0, 0.672, 0.385, 0.492, 0.15, 0.68, col);
  b.box(0, 0.767, 0.225, 0.428, 0.103, 0.7, C.tyre);
  b.box(0, 0.526, -0.41, 0.367, 0.392, 0.155, col, -0.12);
  b.box(0, 0.748, -0.49, ev ? 0.45 : 0.37, 0.277, 0.17, col, -0.14);
  b.box(0, 0.935, -0.5, retro ? 0.2 : 0.322, retro ? 0.19 : 0.17, 0.18, col);
  b.box(0, 0.94, -0.602, retro ? 0.166 : 0.22, retro ? 0.135 : 0.08, 0.036, C.lamp);
  b.box(0, 0.52, -l * 0.353, 0.274, 0.095, 0.45, col);
  b.box(0, 0.625, l * 0.387, 0.33, 0.09, 0.047, C.tail);
  b.box(0, 0.443, l * 0.41, 0.225, 0.15, 0.034, C.ivory);
  b.box(0.2, 0.36, 0.418, 0.129, 0.14, 0.54, C.alloy);
  for (const side of [-1, 1]) {
    b.box(side * 0.136, 0.39, -l * 0.335, 0.04, 0.29, 0.057, C.alloy, -0.14);
    b.box(side * 0.195, 0.646, 0.697, 0.07, 0.051, 0.052, C.amber);
    b.box(side * 0.25, 1.064, -0.34, 0.17, 0.059, 0.08, C.tyre);
    b.box(side * 0.294, 1.156, -0.39, 0.029, 0.165, 0.03, C.alloy, 0, 0, side * -0.16);
    b.box(side * 0.348, 1.254, -0.398, 0.145, 0.084, 0.046, C.dark, 0, 0, side * 0.1);
    b.box(side * 0.35, 1.258, -0.368, 0.102, 0.052, 0.01, C.shine);
  }
  if (big) {
    b.box(0, 0.833, -0.1, 0.4, 0.25, 0.43, col, -0.12);
    b.box(0, 1.12, -0.47, 0.26, 0.22, 0.052, C.glass, -0.22);
  }
  if (ev) b.box(0, 0.69, -0.599, 0.344, 0.051, 0.025, C.shine);
  if (retro) b.box(0, 0.947, -0.618, 0.13, 0.112, 0.016, C.ivory);
  if (hero) {
    b.box(0, 0.649, 0.777, 0.37, 0.135, 0.061, 0x763b40);
    b.box(0, 0.664, 0.813, 0.265, 0.087, 0.028, 0xff6450);
    b.box(0, 0.68, 0.832, 0.18, 0.027, 0.012, 0xffa16e);
    b.box(0, 0.465, 0.841, 0.238, 0.131, 0.026, 0xf5e8cc);
    for (const s of [-1, 0, 1]) b.box(s * 0.055, 0.466, 0.861, 0.019, 0.047, 0.009, C.dark);
  }
  if (hero || style?.equipment === 'mealBox') cargo(b, hero);
  if (!hero) {
    if (shape === 'sport' || shape === 'tourer') b.box(0, 0.78, -0.37, 0.43, 0.24, 0.39, col, -0.23);
    if (shape === 'cruiser' || shape === 'cafe') b.box(0, 0.81, -0.16, 0.35, 0.16, 0.44, leatherSeat, 0.13);
    if (shape === 'enduro') b.box(0, 0.86, 0.23, 0.29, 0.13, 0.63, C.tyre);
    if (shape === 'wide') b.box(0, 0.65, 0.4, 0.55, 0.16, 0.68, col);
    motorcycleEquipment(b, style);
  }
  if (includeRider) rider(b, i, hero);
}
function bike(b, i) {
  const style = fleetStyles('bike')[i],
    fold = style.body === 'fold',
    trail = style.body === 'trail';
  const r = fold ? 0.225 : 0.315,
    w = trail ? 0.109 : 0.054;
  b.wheel(0, fold ? -0.52 : -0.57, r, w, true);
  b.wheel(0, fold ? 0.52 : 0.55, r, w, true);
  b.box(0, 0.51, 0.04, 0.082, 0.095, 0.78, style.color, -0.28);
  if (!fold && style.body !== 'step') b.box(0, 0.68, -0.045, 0.055, 0.065, 0.64, style.color, -0.13);
  b.box(0, 0.52, -0.56, 0.057, 0.46, 0.055, C.alloy, -0.13);
  b.box(0, 0.61, 0.253, 0.065, 0.46, 0.06, style.color, 0.22);
  b.box(0, 0.79, 0.226, 0.18, 0.063, 0.23, C.tyre);
  b.box(0, 0.84, -0.499, 0.05, 0.29, 0.05, C.alloy);
  b.box(0, 0.983, -0.51, 0.45, 0.045, 0.05, C.dark);
  cycleEquipment(b, style);
  rider(b, i, false, true);
}
// Cabin height, length relative to wheelbase, and longitudinal centre in metres.
const passengerBodies = {
  sedan: [1.49, 0.454, -0.018],
  coupe: [1.35, 0.422, -0.11],
  wagon: [1.57, 0.665, 0.13],
  formal: [1.51, 0.525, 0.01],
  crossover: [1.71, 0.587, 0.07],
  tall: [1.89, 0.669, 0.16],
  boxy: [1.85, 0.71, 0.05],
  fastSUV: [1.65, 0.526, -0.03],
  longSUV: [1.78, 0.718, 0.16],
  short: [1.56, 0.604, 0.08],
  hot: [1.44, 0.553, 0.045],
  compactEV: [1.57, 0.62, -0.08],
  cube: [1.76, 0.697, 0.04],
};
function passenger(b, kind, i) {
  const { w, l } = VEHICLES[kind],
    taxi = kind === 'taxi';
  const style = fleetStyles(kind)[i],
    c = style.color;
  const [height, roofRatio, rz] = passengerBodies[style.body];
  b.box(0, 0.398, 0, w * 0.94, 0.22, l * 0.952, C.tyre);
  b.box(0, 0.683, 0, w, 0.468, l * 0.987, c);
  b.box(0, 0.935, 0, w * 0.97, 0.118, l * 0.93, c);
  const roofL = l * roofRatio;
  b.box(0, 1.005 + (height - 1.005) / 2, rz, w * 0.868, height - 1.005, roofL, C.glass);
  b.box(0, height + 0.015, rz, w * 0.889, 0.087, roofL, c);
  b.box(0, 1.05, rz - roofL / 2 - 0.11, w * 0.883, 0.2, 0.31, C.glass, -0.21);
  b.box(0, 1.05, rz + roofL / 2 + 0.07, w * 0.875, 0.19, 0.2, C.glass, 0.19);
  b.box(0, 0.984, -l * 0.365, w * 0.817, 0.035, l * 0.2, c);
  for (const side of [-1, 1]) {
    for (const f of [-0.318, 0.321]) b.wheel(side * w * 0.455, l * f, 0.316, 0.18);
    for (const pos of [-0.485, -0.02, 0.485])
      b.box(side * w * 0.438, (height + 1) / 2, rz + pos * roofL, 0.048, height - 1, 0.078, c);
    b.box(side * w * 0.46, 1.098, -l * 0.204, 0.201, 0.13, 0.174, c);
    b.box(side * w * 0.501, 0.888, 0.084, 0.022, 0.035, 0.19, C.alloy);
    b.box(side * w * 0.353, 0.773, -l * 0.496, w * 0.207, 0.146, 0.035, C.lamp);
    b.box(side * w * 0.368, 0.766, l * 0.496, w * 0.202, 0.126, 0.035, C.tail);

    if (taxi) b.box(side * w * 0.503, 0.741, 0, 0.015, 0.045, l * 0.68, 0x7c543b);
  }
  b.box(0, 0.548, -l * 0.498, w * 0.56, 0.092, 0.039, C.tyre);
  b.box(0, 0.605, l * 0.5, 0.34, 0.146, 0.02, C.ivory);
  carEquipment(b, style, w, l, height, roofL);
  if (taxi && !['adPanel', 'hire'].includes(style.equipment)) {
    b.box(0, height + 0.138, -0.07, 0.59, 0.19, 0.27, C.ivory);
    b.box(0, height + 0.146, -0.215, 0.47, 0.083, 0.013, C.amber);
    b.box(0, height + 0.146, 0.073, 0.47, 0.083, 0.013, C.amber);
  }
}
const busDigits = {
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
};
function commercial(b, kind, i) {
  const { w, l } = VEHICLES[kind],
    bus = kind === 'bus';
  const style = fleetStyles(kind)[i],
    body = style.color;
  b.box(0, 0.56, 0, w * 0.91, 0.28, l * 0.955, C.dark);
  for (const side of [-1, 1]) {
    for (const f of [-0.326, 0.318]) b.wheel(side * w * 0.448, l * f, bus ? 0.44 : 0.363, 0.254);
    b.box(side * w * 0.37, 0.866, -l * 0.5, 0.31, 0.151, 0.05, C.lamp);
    b.box(side * w * 0.393, 0.84, l * 0.5, 0.237, 0.166, 0.04, C.tail);
  }
  if (bus) {
    const windowCount =
      style.body === 'shuttle' ? 5 : style.body === 'coach' ? 6 : style.body === 'school' ? 8 : 7;
    const display = busDigits[style.detail];
    b.box(0, 1.49, 0, w, 1.77, l * 0.99, body);
    b.box(0, 2.28, 0, w * 0.982, 1.05, l * 0.98, C.dark);
    b.box(0, 2.86, 0, w, 0.154, l * 0.986, C.ivory);
    b.box(0, 2.143, -l * 0.496, w * 0.875, 0.746, 0.033, C.glass);
    b.box(0, 2.659, -l * 0.5, w * 0.733, 0.213, 0.026, C.tyre);
    glyph(
      b,
      display.map((row, j) => '1110' + busDigits[3][j] + '0' + row),
      C.amber,
      0,
      2.739,
      -l * 0.505,
      0.037,
    );
    for (const side of [-1, 1]) {
      b.box(side * w * 0.501, 1.23, 0, 0.024, 0.19, l * 0.94, C.ivory);
      for (let k = 0; k < windowCount; k++) {
        const z = ((k - (windowCount - 1) / 2) * l * 0.9) / windowCount;
        b.box(
          side * w * 0.496,
          2.285,
          z,
          0.025,
          0.752,
          (l * 0.84) / windowCount,
          k % 3 === 1 ? 0x739fa5 : C.glass,
        );
        b.box(side * w * 0.502, 2.485, z, 0.018, 0.035, (l * 0.84) / windowCount, C.dark);
      }
    }
    for (const f of style.equipment === 'threeDoors'
      ? [-0.36, -0.02, 0.3]
      : style.body === 'coach' || style.body === 'school'
        ? [-0.34]
        : [-0.333, 0.132]) {
      b.box(w * 0.507, 1.71, l * f, 0.023, 1.87, 0.7, C.dark);
      for (const d of [-1, 1]) b.box(w * 0.517, 1.87, l * f + d * 0.165, 0.023, 1.39, 0.263, C.glass);
    }
    busRoof(b, style, w, l, 2.92);
    b.box(0, 2.31, l * 0.494, w * 0.837, 0.679, 0.03, C.glass);
  } else {
    b.box(0, 1.07, -l * 0.32, w, 0.91, l * 0.333, body);
    b.box(0, 1.91, -l * 0.32, w * 0.951, 0.91, l * 0.31, body);
    b.box(0, 1.91, -l * 0.481, w * 0.854, 0.635, 0.025, C.glass);
    for (const side of [-1, 1]) b.box(side * w * 0.482, 1.92, -l * 0.326, 0.028, 0.59, l * 0.24, C.glass);
    workBody(b, style, w, l);
  }
}
function walker(b, i, step, swing) {
  const style = fleetStyles('pedestrian')[i],
    j = style.color;
  const h = (i % 5) * 0.027;
  for (const s of [-1, 1]) {
    const lift = Math.max(0, s * swing) * 0.085;
    b.box(s * 0.088, lift / 2 + 0.387 + h / 2, s * 0.11 * step, 0.125, 0.6 + h, 0.166, C.pants, -s * 0.32 * step);
    b.box(s * 0.088, 0.055 + lift, s * 0.20 * step - 0.025, 0.145, 0.103, 0.23, C.dark);
    b.box(s * 0.217, 0.983 + h, -s * 0.04 * step, 0.11, 0.37, 0.131, j, s * 0.19 * step);
    b.box(s * 0.214, 0.752 + h, -s * 0.084 * step, 0.097, 0.15, 0.11, skin[i % 4]);
  }
  b.box(0, 0.991 + h, 0, 0.366, 0.526, 0.24, j);
  head(b, 1.445 + h, 0, skin[i % 4], false);
  pedestrianWear(b, style, h);
}
export function modelGeometry(kind, variant = 0) {
  const person = kind === 'pedestrian',
    count = fleetStyles(kind).length;
  const styleIndex = ((variant % count) + count) % count;
  // Slots 0 and 1 retain the two original opposite strides; 8 is standing.
  const slot = person ? Math.floor(variant / pedestrianPoseStride) : 0;
  const key = kind + ':' + styleIndex + ':' + slot;
  if (cache.has(key)) return cache.get(key);
  const b = new VoxelMesh();
  if (person) {
    const phase = [0, 4, 1, 2, 3, 5, 6, 7][slot] * Math.PI / 4;
    walker(b, styleIndex, slot === 8 ? 0 : Math.cos(phase), slot === 8 ? 0 : Math.sin(phase));
  }
  else if (kind === 'bike') bike(b, styleIndex);
  else if (['bus', 'van', 'truck', 'garbage'].includes(kind)) commercial(b, kind, styleIndex);
  else if (['car', 'taxi', 'suv', 'hatch'].includes(kind)) passenger(b, kind, styleIndex);
  else scooter(b, kind, styleIndex);
  const geo = b.geometry();
  geo.name = fleetStyles(kind)[styleIndex].name;
  cache.set(key, geo);
  return geo;
}
export const vehicleMaterial = material;
export function makePlayer() {
  const group = new THREE.Group(),
    rig = new THREE.Group(),
    body = new VoxelMesh(),
    person = new VoxelMesh();
  scooter(body, 'delivery', 0, true, false);
  rider(person, 0, true);
  const mesh = new THREE.Mesh(body.geometry(), material),
    human = new THREE.Mesh(person.geometry(), material);
  mesh.castShadow = human.castShadow = true;
  rig.add(mesh, human);
  group.add(rig);
  group.userData.rig = rig;
  group.userData.rider = human;
  return group;
}
export function animatePlayer(group, { speed = 0, steer = 0, time = 0, lean = 0 }) {
  const { rig, rider: person } = group.userData;
  rig.rotation.z = lean;
  rig.position.y =
    0.018 + Math.sin(time * (8 + Math.abs(speed) * 0.4)) * 0.012 * Math.min(1, Math.abs(speed) / 5);
  person.rotation.x = -Math.min(0.065, Math.abs(speed) * 0.003);
  person.rotation.z = -steer * 0.022;
  person.position.y = Math.sin(time * 12) * 0.004;
}
