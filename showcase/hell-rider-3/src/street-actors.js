// All parts of an actor share one material, one indexed mesh and one draw call.
// Coordinates are metres in Three's world space (-Z points down the street).
import * as THREE from 'three';
import { fleetModel } from './fleet.js';
import { loadPhoto } from './photos.js';
import { sidewalkById, sidewalkPose } from './sidewalk.js';

const TAU = Math.PI * 2,
  sides = [-1, 1];
const paint = [0xb91c26, 0x364256, 0xe3e1dc, 0x1e2127, 0xa9b4b4, 0x766e64, 0x0d5899, 0x1d2828];
const fabric = [0x236977, 0x9f4842, 0x4b5465, 0xc2b697, 0x3b3b39, 0xdca54e, 0xedf1ee, 0x587979];
const skin = [0xbd896e, 0xe3b297, 0xb17454, 0xe4b397];
const jeans = [0x273746, 0x212327, 0x496176, 0x3d3736];
const rubber = 0x141519,
  alloy = 0xb0b6bc,
  frame = 0x323537,
  white = 0xfafaf8;
const matte = [0.86, 0, 0],
  gloss = [0.23, 0.28, 0],
  chrome = [0.23, 0.73, 0],
  lamp = [0.26, 0.1, 1.05];

function streetMaterial() {
  const map = loadPhoto('street-actors');
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map });
  // Surface channels are roughness, metallic fraction and lamp emission.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 surface; varying vec3 vSurface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSurface=surface;',
      );
    shader.fragmentShader =
      'varying vec3 vSurface;\n' +
      shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
        float metalnessFactor=vSurface.y;
        roughnessFactor=vSurface.x;
        totalEmissiveRadiance+=diffuseColor.rgb*vSurface.z;`,
      );
  };
  return material;
}

// Equal-size texture tiles in the upper half of the atlas. The bottom holds
// licence plates, delivery emblems and a white area for untextured surfaces.
function tile(index, u, v) {
  return [(index % 2) * 256 + (index > 3 ? 512 : 0) + 6 + u * 244, (index & 2 ? 256 : 0) + 6 + v * 244];
}
const neutral = [128, 964];
const rgb = new THREE.Color();
const point = new THREE.Vector3(),
  rotation = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);

class Builder {
  positions = [];
  colors = [];
  surface = [];
  uv = [];
  indices = [];
  joints = [];

  vertex(x, y, z, color, surface, uv = neutral, shade = 1) {
    this.positions.push(x, y, z);
    rgb.setHex(color);
    this.colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade);
    this.uv.push(uv[0] / 1024, 1 - uv[1] / 1024);
    this.surface.push(...surface);
  }

  // Closed elliptical sections along a curve, with optional planar texturing.
  // Each row is [y, halfWidth, halfDepth, z, x, ambientOcclusion].
  loft(rows, color, finish = matte, n = 10, project, exponent = 1) {
    const base = this.positions.length / 3;
    for (let i = 0; i < rows.length; i++) {
      const [y, w, d, z = 0, x = 0, ao = 1] = rows[i];
      for (let j = 0; j < n; j++) {
        const theta = (j * TAU) / n,
          u = Math.sin(theta),
          v = -Math.cos(theta);
        const dx = w * Math.sign(u) * Math.abs(u) ** exponent;
        const dz = d * Math.sign(v) * Math.abs(v) ** exponent;
        this.vertex(x + dx, y, z + dz, color, finish, project?.(dx, y, dz, u, v), ao);
        if (i) {
          const a = base + (i - 1) * n + j,
            b = base + (i - 1) * n + ((j + 1) % n);
          this.indices.push(a, a + n, b, b, a + n, b + n);
        }
      }
    }
    const cap = base + (rows.length - 1) * n;
    for (let j = 1; j < n - 1; j++)
      this.indices.push(base, base + j, base + j + 1, cap, cap + j + 1, cap + j);
  }

  oval(x, y, z, w, h, d, color, finish = matte, n = 10) {
    this.loft(
      [
        [-1, 0.12],
        [-0.65, 0.78],
        [0, 1],
        [0.65, 0.78],
        [1, 0.12],
      ].map(([f, k]) => [y + h * f, k * w, k * d, z, x, 0.89 + 0.11 * f]),
      color,
      finish,
      n,
    );
  }

  // A rounded, tapered limb or a piece of tubing between arbitrary endpoints.
  link(a, b, r, color, end = r, finish = matte, soft = false) {
    const start = this.positions.length;
    point.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = point.length();
    rotation.setFromUnitVectors(up, point.normalize());
    if (soft) {
      this.loft(
        [
          [-r * 0.56, r * 0.62, r * 0.62, 0, 0, 0.72],
          [0, r, r],
          [length * 0.47, r * 0.96, r * 0.96],
          [length * 0.83, end * 1.06, end * 1.06],
          [length, end, end],
          [length + end * 0.57, end * 0.49, end * 0.49, 0, 0, 0.74],
        ],
        color,
        finish,
        8,
      );
    } else
      this.loft(
        [
          [0, r, r],
          [length, end, end],
        ],
        color,
        finish,
        8,
      );
    for (let i = start; i < this.positions.length; i += 3) {
      point.fromArray(this.positions, i).applyQuaternion(rotation);
      this.positions[i] = a[0] + point.x;
      this.positions[i + 1] = a[1] + point.y;
      this.positions[i + 2] = a[2] + point.z;
    }
  }

  // Bevelled cargo boxes, luggage, etc.
  box(x, y, z, width, height, depth, color, finish = matte) {
    const w = width / 2,
      h = height / 2,
      d = depth / 2,
      b = Math.min(w, h, d) * 0.18;
    this.loft(
      [
        [y - h, w - b, d - b, z, x, 0.64],
        [y - h + b, w, d, z, x, 0.88],
        [y + h - b, w, d, z, x],
        [y + h, w - b, d - b, z, x],
      ],
      color,
      finish,
      12,
      null,
      0.23,
    );
  }

  label(y, z, w, h, u, v, width, height, slope = 0) {
    const start = this.positions.length / 3;
    for (const i of sides)
      for (const j of sides)
        this.vertex((j * w) / 2, y + (i * h) / 2, z - slope * i, white, matte, [
          u + (width * (1 + j)) / 2,
          v + (height * (1 - i)) / 2,
        ]);
    this.indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  }

  // Only the specified ranges need deformation vectors. Shoes and handlebars
  // otherwise share the exact same vertex data across every instance.
  animate(start, fn) {
    this.joints.push({ start, end: this.positions.length, fn });
  }

  geometry(count) {
    const g = new THREE.BufferGeometry();
    const attr = (arr, n = 3) => new THREE.Float32BufferAttribute(arr, n);
    g.setAttribute('position', attr(this.positions));
    g.setAttribute('color', attr(this.colors));
    g.setAttribute('surface', attr(this.surface));
    g.setAttribute('uv', attr(this.uv, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    if (!count) return g;
    g.morphTargetsRelative = true;
    const poses = Array.from({ length: count }, () => new Float32Array(this.positions.length));
    for (const { start, end, fn } of this.joints)
      for (let i = start; i < end; i += 3)
        fn(poses, i, this.positions[i], this.positions[i + 1], this.positions[i + 2]);
    g.morphAttributes.position = poses.map((a) => new THREE.BufferAttribute(a, 3));
    return g;
  }
}

function head(b, id, y, z) {
  const hair = [0x1a1515, 0x211b18, 0x514844, 0x291c1a][id];
  // Taper from cheekbones to jaw. Texture coordinates use the face centre,
  // keeping the sides of the head inside the photographed skin.
  b.loft(
    [
      [y - 0.11, 0.031, 0.032, z - 0.042],
      [y - 0.082, 0.06, 0.076, z - 0.012],
      [y - 0.03, 0.079, 0.094, z],
      [y + 0.011, 0.081, 0.092, z],
      [y + 0.063, 0.078, 0.089, z],
      [y + 0.1, 0.067, 0.067, z],
      [y + 0.125, 0.028, 0.032, z],
    ],
    white,
    matte,
    16,
    (dx, yy) => tile(id, 0.5 - dx * 4.48, 0.474 - (yy - y) * 4.58),
  );
  b.oval(0, y + 0.034, z + 0.041, 0.09, 0.107, 0.083, hair);
  b.oval(0, y + 0.094, z + 0.005, 0.091, 0.047, 0.097, hair);
  if (id === 1) b.oval(0, y + 0.005, z + 0.14, 0.046, 0.081, 0.045, hair);
  for (const s of sides) b.oval(s * 0.077, y - 0.017, z, 0.016, 0.03, 0.016, skin[id], matte, 6);
}

function helmet(b, id, y, z, cycle) {
  const shell = [0xe7e6e0, 0x181922, 0x8b2432, 0x4b5864, 0xf4f4ee, 0x342c2c, 0xf19a26, 0x161b1e][id];
  if (cycle) {
    head(b, id % 4, y, z);
    b.oval(0, y + 0.108, z, 0.112, 0.076, 0.155, shell, gloss);
    for (const s of sides) {
      b.oval(s * 0.044, y + 0.168, z, 0.014, 0.014, 0.085, rubber);
      b.link([s * 0.09, y + 0.068, z], [s * 0.055, y - 0.094, z - 0.037], 0.008, rubber);
    }
    return;
  }
  b.loft(
    [
      [y - 0.133, 0.095, 0.111, z, 0, 0.65],
      [y - 0.114, 0.124, 0.137, z],
      [y - 0.045, 0.132, 0.156, z + 0.005],
      [y + 0.049, 0.132, 0.146, z + 0.01],
      [y + 0.112, 0.111, 0.127, z + 0.009],
      [y + 0.155, 0.064, 0.081, z],
      [y + 0.165, 0.018, 0.028, z],
    ],
    shell,
    gloss,
    16,
  );
  b.oval(0, y + 0.001, z - 0.087, 0.132, 0.101, 0.096, rubber, gloss, 16);
  b.oval(0, y - 0.004, z - 0.097, 0.129, 0.085, 0.094, 0x182833, [0.09, 0.57, 0], 16);
  b.oval(0, y - 0.114, z - 0.09, 0.096, 0.043, 0.088, shell, gloss);
  b.oval(0, y - 0.129, z + 0.019, 0.113, 0.024, 0.118, rubber);
  b.box(0, y - 0.024, z + 0.159, 0.065, 0.017, 0.005, alloy);
  for (const s of sides) {
    b.oval(s * 0.132, y - 0.006, z - 0.023, 0.009, 0.019, 0.019, frame, chrome, 8);
    b.link([s * 0.061, y + 0.094, z + 0.12], [s * 0.091, y + 0.091, z + 0.095], 0.009, rubber);
  }
}

function torso(b, i, hip, seat, lean, riding, cycle) {
  const face = i % 4,
    tint = fabric[i],
    jacket = (riding && !cycle) || i % 3 === 0;
  const z = (h) => seat - h * lean;
  const clothing = jacket ? 4 : i % 2 ? 6 : 7;
  b.loft(
    [
      [-0.039, 0.156, 0.118, 0.65],
      [0.003, 0.174, 0.124, 0.93],
      [0.051, 0.178, 0.125, 1],
      [0.07, 0.17, 0.108, 0.8],
      [0.085, 0.183, 0.129, 1],
      [0.167, 0.163, 0.114, 0.94],
      [0.263, 0.174, 0.122, 1],
      [0.375, 0.19, 0.121, 1],
      [0.448, 0.205, 0.109, 0.94],
      [0.49, 0.175, 0.094, 0.94],
      [0.528, 0.086, 0.069, 0.73],
    ].map(([h, w, d, ao]) => [hip + h, w, d, z(h), 0, ao]),
    tint,
    matte,
    16,
    (dx, y, dz) => tile(dz > 0 ? (jacket ? 5 : 7) : clothing, 0.5 - dx * 2.3, 0.91 - (y - hip) * 1.69),
  );
  b.link([0, hip + 0.5, z(0.5)], [0, hip + 0.62, z(0.62)], 0.066, skin[face], 0.057);
  if (jacket) b.oval(0, hip + 0.467, z(0.46) + 0.084, 0.15, 0.081, 0.084, tint);
  if (riding) helmet(b, i, hip + 0.671, z(0.68) - 0.039, cycle);
  else head(b, face, hip + 0.665, z(0.67) - 0.027);
}

function trainers(b, x, y, z, i) {
  b.oval(x, y - 0.023, z - 0.041, 0.058, 0.058, 0.126, i % 3 === 0 ? 0xe2dccd : rubber, matte, 8);
  b.oval(x, y - 0.063, z - 0.04, 0.06, 0.018, 0.129, i % 2 ? 0xb9b8b1 : 0x594e46, matte, 8);
}

function walker(b, m, i) {
  const id = i % 4,
    leg = jeans[id],
    kit = m.kit;
  const hip = 0.891,
    yArm = hip + 0.435;
  const prop = sidewalkById.get(kit);
  const held = [
    'parcel',
    'cart',
    'umbrella',
    'pavement-breakfast-tray',
    'pavement-newspaper',
    'pavement-map-reader',
    'pavement-fish-crate',
  ].includes(kit);
  b.oval(0, 0.855, 0, 0.165, 0.111, 0.122, leg);
  torso(b, i, hip, 0, 0.044, false, false);
  for (const s of sides) {
    const x = s * 0.092,
      start = b.positions.length;
    b.link([x, 0.854, 0], [x, 0.48, -0.024], 0.087, leg, 0.065, matte, true);
    b.link([x, 0.48, -0.024], [x, 0.1, 0.005], 0.065, leg, 0.05, matte, true);
    trainers(b, x, 0.083, 0.005, i);
    // Stride and two independent knee flexion channels.
    b.animate(start, ([stride, left, right], j, xx, y) => {
      const lift = s === 1 ? right : left;
      stride[j + 2] = s * Math.max(0, 0.86 - y) * 0.355;
      lift[j + 1] = 0.105 * Math.min(1, Math.max(0, (0.86 - y) * 1.75));
      lift[j + 2] = 0.086 * Math.cos(y * 7.1);
    });
    const arm = b.positions.length;
    const carrying = held || (s === 1 && prop && prop.boxes[0][1] > 0.97);
    const elbow = [s * 0.222, 1.073, carrying ? -0.061 : 0.012];
    const hand = [s * (held ? 0.16 : 0.222), carrying ? 1.115 : 0.826, carrying ? -0.225 : -0.069];
    b.link([s * 0.182, yArm, -0.02], elbow, 0.068, fabric[i], 0.051, matte, true);
    b.link(elbow, hand, 0.051, i % 3 === 0 ? fabric[i] : skin[id], 0.034, matte, true);
    if (i % 3 === 0) b.oval(...elbow, 0.054, 0.057, 0.055, fabric[i], matte, 8);
    b.oval(hand[0], hand[1] - 0.036, hand[2], 0.041, 0.072, 0.042, skin[id], matte, 8);
    b.animate(arm, ([stride, , , hail], j, xx, y, z) => {
      if (!carrying && !(s === 1 && ['suitcase', 'tote', 'pavement-helmet-bag'].includes(kit)))
        stride[j + 2] = -s * Math.max(0, yArm - y) * 0.34;
      if (s === 1) {
        hail[j] = 0.24 * (yArm - y);
        hail[j + 1] = 1.94 * (yArm - y);
        hail[j + 2] = -z - 0.13;
      }
    });
  }
  if (prop)
    for (const [x, y, z, w, h, d, color] of prop.boxes)
      b.box(x, y, -z, w, h, d, Number.parseInt(color.slice(1), 16));
  if (kit === 'umbrella') {
    b.link([0.15, 1.09, -0.21], [0, 1.971, 0], 0.011, alloy);
    b.loft(
      [
        [1.738, 0.457, 0.411],
        [1.758, 0.454, 0.407],
        [1.843, 0.382, 0.36],
        [1.92, 0.231, 0.23],
        [1.969, 0.014, 0.015],
      ],
      0x334573,
      matte,
      16,
    );
  }
  if (kit === 'tote' || kit === 'suitcase') {
    const bag = kit === 'tote',
      x = 0.239;
    b.link([x, 0.51, 0], [x, 0.81, -0.074], 0.015, bag ? 0xba926b : alloy);
    b.box(
      x,
      bag ? 0.54 : 0.298,
      bag ? -0.018 : 0.058,
      0.135,
      bag ? 0.31 : 0.45,
      0.313,
      bag ? 0xdcccb0 : 0x22405a,
    );
    if (!bag) for (const s of sides) b.oval(x, 0.04, 0.058 + s * 0.106, 0.033, 0.041, 0.041, rubber);
  }
  if (kit === 'parcel') b.box(0, 1.126, -0.229, 0.41, 0.253, 0.29, 0xb6885a);
  if (kit === 'cart') {
    b.box(0, 0.69, -0.34, 0.452, 0.31, 0.394, 0x8d9e9a);
    for (const s of sides) {
      b.link([0.17 * s, 0.12, -0.36], [0.17 * s, 1.12, -0.21], 0.016, alloy);
      b.oval(0.17 * s, 0.112, -0.36, 0.026, 0.11, 0.11, rubber);
    }
  }
  if (kit === 'schoolpack' || kit === 'camera') {
    b.box(0, 1.16, 0.135, 0.29, 0.405, 0.155, 0x664232);
    for (const s of sides)
      b.link([s * 0.134, 1.356, -0.075], [s * 0.155, 1.013, -0.11], 0.016, 0x664232);
  }
  if (kit === 'poncho') b.oval(0, 1.568, 0.047, 0.134, 0.165, 0.12, fabric[i]);
  if (kit === 'apron') b.box(0, 0.947, -0.129, 0.315, 0.571, 0.032, 0x752b28);
  if (kit === 'visor') b.oval(0, 1.634, -0.099, 0.114, 0.017, 0.119, 0xe4e3db);
  if (kit === 'camera') {
    b.link([-0.113, 1.34, -0.09], [-0.062, 1.061, -0.162], 0.01, rubber);
    b.link([0.113, 1.34, -0.09], [0.062, 1.061, -0.162], 0.01, rubber);
    b.box(0, 1.065, -0.158, 0.155, 0.099, 0.087, rubber);
    b.link([0, 1.061, -0.176], [0, 1.061, -0.246], 0.041, frame, 0.041, chrome);
  }
  return b.geometry(4);
}

function wheel(b, z, r, tire, cycle) {
  // The tire and polished rim are surfaces of revolution. Spin only the
  // asymmetrical parts, so we don't spend transforms on the rubber itself.
  function rim(radius, width, depth, color, finish) {
    const base = b.positions.length / 3,
      n = 24,
      m = 6;
    for (let j = 0; j < n; j++)
      for (let k = 0; k < m; k++) {
        const angle = (j * TAU) / n,
          phase = (k * TAU) / m,
          ring = radius + depth * Math.cos(phase);
        b.vertex(
          width * Math.sin(phase),
          r + ring * Math.cos(angle),
          z + ring * Math.sin(angle),
          color,
          finish,
        );
        const a = base + j * m + k,
          c = base + j * m + ((k + 1) % m),
          next = base + ((j + 1) % n) * m;
        b.indices.push(a, next + k, c, c, next + k, next + ((k + 1) % m));
      }
  }
  rim(r - tire, tire * 1.06, tire, rubber, matte);
  rim(r - 2 * tire, tire * 0.71, cycle ? 0.011 : 0.016, alloy, chrome);
  b.link([-0.07, r, z], [0.07, r, z], cycle ? 0.026 : 0.066, frame, undefined, chrome);
  const start = b.positions.length,
    spokes = cycle ? 12 : 6;
  for (let j = 0; j < spokes; j++) {
    const t = (j * TAU) / spokes;
    b.link(
      [0, r, z],
      [0, r + (r - 2 * tire) * Math.cos(t), z + (r - 2 * tire) * Math.sin(t)],
      cycle ? 0.003 : 0.027,
      cycle ? alloy : frame,
      cycle ? 0.003 : 0.014,
      chrome,
    );
  }
  b.animate(start, ([sin, cos], j, x, y, zz) => {
    sin[j + 1] = zz - z;
    sin[j + 2] = r - y;
    cos[j + 1] = y - r;
    cos[j + 2] = zz - z;
  });
}

function basket(b, z, y, w, h, d, ink) {
  b.box(0, y, z, w, 0.022, d, ink);
  for (const s of sides) {
    b.box(w * 0.481 * s, y + h, z, 0.021, 0.034, d, ink);
    b.box(0, y + h, z + s * d * 0.473, w, 0.034, 0.022, ink);
    for (let k = -2; k <= 2; k++) {
      b.link([s * w * 0.48, y, z + k * d * 0.235], [s * w * 0.48, y + h, z + k * d * 0.235], 0.007, ink);
      b.link([k * w * 0.24, y, z + s * d * 0.47], [k * w * 0.24, y + h, z + s * d * 0.47], 0.007, ink);
    }
  }
}

function trunk(b, z, y, w, h, d, color, label) {
  b.box(0, y + h / 2, z, w, h, d, color);
  b.box(0, y + h - 0.017, z, w + 0.013, 0.059, d + 0.01, rubber);
  b.box(0, y + h + 0.013, z, w + 0.02, 0.043, d + 0.017, color);
  if (label != null)
    b.label(y + h * 0.46, z + d * 0.5 + 0.005, 0.309, 0.152, 256 * label + 12, 790, 232, 100);
  for (const s of sides) b.box(s * w * 0.344, y + h * 0.5, z, 0.019, h, d + 0.006, frame);
}

function twoWheeler(b, m, i, type) {
  const cycle = type === 'ebike' || type === 'bicycle',
    delivery = type === 'delivery';
  const { width: w, length: l, kit } = m;
  const shared = kit === 'dock' || kit === 'frontdock';
  const sport = ['sport', 'cruiser', 'trail', 'standard', 'road', 'mtb'].includes(m.frame);
  const mini = m.frame === 'fold' || m.frame === 'bmx';
  const color = shared ? 0xe4a526 : paint[i];
  const r = cycle ? (mini ? 0.222 : 0.327) : sport ? 0.313 : kit === 'smallwheel' ? 0.226 : 0.261;
  const tire = cycle ? (kit === 'fatrim' ? 0.042 : 0.021) : 0.059;
  const axle = l * 0.5 - r - 0.008,
    barZ = -Math.min(0.408, axle - 0.102);
  const barY = cycle ? (sport ? 0.907 : 1.026) : 1.037;
  const hip = cycle ? 0.938 : 0.87,
    seat = cycle ? 0.185 : 0.153,
    lean = sport ? 0.37 : cycle ? 0.256 : 0.135;
  const grip = cycle ? w * 0.5 - 0.076 : w * 0.344,
    hipX = cycle ? 0.114 : 0.158;
  const front = -l * 0.355,
    rear = l * 0.445;
  for (const s of sides) {
    wheel(b, s * axle, r, tire, cycle);
    b.link(
      [s * 0.073, r, -axle],
      [s * 0.073, barY - 0.09, barZ],
      cycle ? 0.014 : 0.023,
      alloy,
      undefined,
      chrome,
    );
    b.link(
      [s * 0.07, r, axle],
      [s * 0.043, 0.347, 0],
      cycle ? 0.011 : 0.038,
      cycle ? color : frame,
      undefined,
      gloss,
    );
    b.link(
      [s * 0.072, r, axle],
      [s * 0.038, 0.706, seat],
      cycle ? 0.01 : 0.023,
      cycle ? color : alloy,
      undefined,
      chrome,
    );
    b.link([s * grip, barY, barZ], [s * (grip + 0.034), barY, barZ], 0.021, rubber);
  }
  b.link([-grip, barY, barZ], [grip, barY, barZ], 0.018, frame);
  b.link([0, barY, barZ], [0, 0.685, barZ - 0.052], 0.022, alloy, undefined, chrome);
  if (cycle) {
    b.link([0, 0.304, 0], [0, 0.834, seat], 0.025, color, undefined, gloss);
    b.link(
      [0, 0.306, 0],
      [0, 0.683, barZ - 0.052],
      type === 'ebike' ? 0.047 : 0.026,
      color,
      undefined,
      gloss,
    );
    b.link([0, m.frame === 'step' ? 0.434 : 0.721, seat * 0.72], [0, 0.756, barZ - 0.038], 0.021, color);
    b.oval(0, 0.841, seat, 0.081, 0.041, 0.128, rubber);
    b.link(
      [-0.079, 0.293, 0],
      [0.079, 0.293, 0],
      type === 'ebike' ? 0.103 : 0.067,
      frame,
      undefined,
      chrome,
    );
    for (const h of sides)
      b.link([0.064, 0.293 + h * 0.062, 0], [0.064, r + h * 0.022, axle], 0.006, frame);
    b.link([0, 0.767, seat - 0.019], [0, 0.743, seat + 0.112], 0.009, frame);
    b.oval(0, 0.743, seat + 0.112, 0.039, 0.022, 0.018, 0xcc1823, lamp);
    if (kit === 'drops')
      for (const s of sides) {
        b.link([s * grip, barY, barZ], [s * grip, barY - 0.107, barZ - 0.048], 0.016, rubber);
        b.link(
          [s * grip, barY - 0.107, barZ - 0.048],
          [s * grip, barY - 0.135, barZ + 0.085],
          0.016,
          rubber,
        );
      }
    if (kit === 'framebag') b.box(0, 0.637, 0.018, 0.104, 0.131, 0.298, frame);
    if (kit === 'hinge' || kit === 'rearcell')
      b.box(0, 0.437, -0.128, 0.084, 0.091, 0.084, alloy, chrome);
    if (kit === 'pegs') b.link([-0.165, r, axle], [0.165, r, axle], 0.016, alloy, undefined, chrome);
    if (kit === 'chainguard')
      b.oval(0.076, 0.322, axle * 0.475, 0.024, 0.061, axle * 0.604, color, gloss);
    if (kit === 'suspension')
      for (const s of sides)
        b.link([s * 0.069, r, -axle], [s * 0.069, r + 0.284, -axle + 0.058], 0.024, rubber);
    if (shared || kit === 'basket' || kit === 'fronttray' || kit === 'cargo') {
      basket(b, -axle, 0.695, 0.38, 0.183, 0.324, shared ? 0xdfae25 : frame);
      b.link([0, r, -axle], [0, 0.695, -axle], 0.011, frame);
    }
    if (
      ['deliverybox', 'hardbags', 'tourbags', 'rearcell', 'rearcrate', 'childseat', 'rack'].includes(kit)
    ) {
      b.box(0, 0.697, axle, 0.183, 0.024, 0.433, frame);
      if (kit === 'rearcrate') basket(b, axle, 0.718, 0.351, 0.216, 0.35, frame);
      else if (kit === 'childseat') {
        b.box(0, 0.75, axle, 0.284, 0.082, 0.246, frame);
        b.box(0, 0.935, axle + 0.104, 0.297, 0.364, 0.065, frame);
        b.box(0, 0.935, axle + 0.066, 0.228, 0.233, 0.026, 0x9e5432);
      } else if (kit === 'hardbags' || kit === 'tourbags') {
        for (const s of sides)
          b.box(s * 0.169, 0.587, axle, 0.157, 0.312, 0.314, kit === 'hardbags' ? frame : 0x893227);
      } else if (kit === 'rearcell') b.box(0, 0.737, axle, 0.163, 0.057, 0.322, frame);
      else if (kit !== 'rack') trunk(b, axle, 0.714, 0.328, 0.237, 0.336, 0x139287, 0);
    }
  } else {
    // Step-through floor, rear fairing and saddle.
    b.box(0, 0.256, 0.031, 0.391, 0.088, 0.951, frame);
    b.box(0, 0.309, -0.091, 0.392, 0.042, 0.56, rubber);
    b.loft(
      [
        [0.287, 0.124, 0.16, 0.267, 0, 0.52],
        [0.43, 0.173, 0.224, 0.338, 0, 0.68],
        [0.553, 0.197, 0.32, 0.395],
        [0.674, 0.227, rear * 0.433, rear * 0.535],
        [0.732, 0.212, rear * 0.442, rear * 0.534],
        [0.775, 0.163, 0.305, 0.331],
      ],
      color,
      gloss,
      16,
      null,
      0.61,
    );
    b.loft(
      [
        [0.73, 0.182, 0.321, 0.322, 0, 0.51],
        [0.775, 0.19, 0.353, 0.35],
        [0.811, 0.154, 0.313, 0.36],
      ],
      rubber,
      matte,
      16,
      null,
      0.67,
    );
    b.oval(0, 0.798, 0.491, 0.182, 0.062, 0.198, rubber);
    // Shrouded steering column, front fender and headlight surround.
    b.loft(
      [
        [0.241, 0.142, 0.078, -0.28],
        [0.456, 0.196, 0.093, barZ + 0.023],
        [0.697, 0.212, 0.142, barZ - 0.052],
        [0.821, 0.21, 0.136, barZ - 0.045],
        [0.922, 0.104, 0.091, barZ - 0.033],
      ],
      color,
      gloss,
      14,
      null,
      0.73,
    );
    b.oval(0, r * 1.983, -axle, 0.106, 0.066, r * 0.961, color, gloss);
    const round = kit === 'round' || kit === 'basket' || kit === 'rack';
    b.oval(0, 1.018, (barZ + front) / 2 + 0.04, 0.182, 0.113, 0.15, color, gloss);
    b.oval(0, 1.011, front + 0.043, round ? 0.108 : 0.148, round ? 0.099 : 0.067, 0.048, alloy, chrome);
    b.oval(0, 1.011, front + 0.034, round ? 0.096 : 0.139, round ? 0.089 : 0.056, 0.044, 0xffefd6, lamp);
    b.oval(0, 0.72, rear - 0.034, 0.15, 0.061, 0.046, 0x520606, gloss);
    b.oval(0, 0.72, rear - 0.027, 0.137, 0.047, 0.046, 0xe5190c, lamp);
    b.box(0, 0.732, rear + 0.018, 0.124, 0.012, 0.003, 0xff968e, lamp);
    b.box(0, 0.629, rear + 0.021, 0.126, 0.026, 0.023, 0x990602, gloss);
    b.oval(0, 0.752, barZ - 0.184, 0.021, 0.029, 0.009, alloy, chrome);
    b.oval(0, 0.567, barZ - 0.117, 0.059, 0.076, 0.027, rubber);
    for (const s of sides) {
      b.oval(s * w * 0.208, 0.72, rear - 0.046, 0.043, 0.027, 0.038, 0xea7324, gloss);
      b.oval(s * w * 0.208, 0.863, barZ - 0.126, 0.034, 0.029, 0.026, 0xf19221, gloss);
      b.link([s * 0.163, 1.06, barZ], [s * w * 0.373, 1.221, barZ - 0.04], 0.009, frame);
      b.oval(s * w * 0.399, 1.234, barZ - 0.045, 0.074, 0.047, 0.029, rubber);
      b.oval(s * w * 0.399, 1.234, barZ - 0.021, 0.062, 0.035, 0.011, 0xa4babc, chrome);
      b.link([s * 0.106, r, axle], [s * 0.172, 0.601, axle - 0.127], 0.025, rubber);
      b.link(
        [s * 0.111, r + 0.033, axle - 0.01],
        [s * 0.163, 0.556, axle - 0.11],
        0.028,
        alloy,
        undefined,
        chrome,
      );
      b.link([s * 0.194, 0.535, 0.324], [s * 0.222, 0.654, 0.582], 0.019, frame);
      b.link([s * 0.211, 0.63, 0.241], [s * 0.227, 0.698, 0.568], 0.011, alloy, undefined, chrome);
      b.link([s * 0.195, 0.79, 0.479], [s * 0.166, 0.805, rear - 0.067], 0.014, frame);
      b.link([s * 0.195, 0.79, 0.479], [s * 0.184, 0.734, 0.479], 0.014, frame);
      b.link([s * 0.166, 0.805, rear - 0.067], [s * 0.125, 0.737, rear - 0.122], 0.014, frame);
      b.link(
        [s * 0.165, 0.627, barZ - 0.113],
        [s * 0.194, 0.781, barZ - 0.139],
        0.012,
        alloy,
        undefined,
        chrome,
      );
      b.link(
        [s * 0.213, 1.02, barZ - 0.054],
        [s * 0.331, 0.995, barZ - 0.047],
        0.008,
        alloy,
        undefined,
        chrome,
      );
    }
    if (m.frame !== 'electric') {
      b.link([0.16, 0.22, 0.277], [0.185, 0.338, rear - 0.023], 0.057, frame, 0.069, chrome);
      b.link([0.198, 0.235, 0.39], [0.216, 0.332, rear - 0.036], 0.052, alloy, 0.045, chrome);
      b.oval(0.185, 0.336, rear - 0.023, 0.039, 0.037, 0.013, rubber);
    }
    b.box(0, 0.546, rear - 0.025, 0.159, 0.289, 0.059, rubber);
    b.label(
      0.539,
      rear + 0.023,
      0.271,
      0.128,
      256 * (i % 4) + 10,
      522 + 128 * Math.floor(i / 4),
      236,
      108,
      0.016,
    );
    if (sport) b.oval(0, 0.742, -0.101, 0.177, 0.173, 0.236, color, gloss);
    if (kit === 'screen') b.oval(0, 1.161, front + 0.103, 0.223, 0.261, 0.063, 0x334752, gloss);
    if (kit === 'backrest') b.box(0, 0.904, axle, 0.323, 0.235, 0.083, rubber);
    if (kit === 'apron')
      b.loft(
        [
          [0.319, 0.212, 0.204, -0.197],
          [0.72, 0.254, 0.224, -0.191],
          [0.796, 0.196, 0.24, -0.121],
        ],
        0x415581,
        matte,
      );
    if (kit === 'guard') b.oval(0, 0.809, -axle, 0.089, 0.038, 0.252, color, gloss);
    if (kit === 'fairing') b.oval(0, 0.909, barZ, 0.249, 0.158, 0.214, color, gloss);
    if (kit === 'basket' || kit === 'doublecrate') basket(b, -axle, 0.653, 0.392, 0.232, 0.29, frame);
    if (kit === 'rack') b.box(0, 0.82, axle, 0.328, 0.032, 0.407, alloy, chrome);
    if (kit === 'panniers' || kit === 'mailbags')
      for (const s of sides)
        b.box(s * 0.266, 0.619, axle, 0.202, 0.315, 0.389, kit === 'mailbags' ? 0x035339 : frame);
    if (delivery || kit === 'metalbox') {
      const tag = kit === 'drinkbox' ? 1 : kit === 'mailbags' ? 2 : kit === 'milkcrate' ? 3 : 0;
      const shade = [0x04836f, 0x324a78, 0x097644, 0xd7d8d8][tag];
      if (kit === 'doublecrate') basket(b, axle, 0.858, 0.515, 0.28, 0.392, 0xaa431f);
      else if (kit === 'rollbag') {
        b.link([-0.238, 1.033, axle], [0.238, 1.033, axle], 0.176, 0x842220, 0.176, matte, true);
        for (const s of sides) b.box(s * 0.154, 1.022, axle, 0.031, 0.338, 0.292, frame);
      } else {
        trunk(
          b,
          axle - 0.042,
          0.852,
          0.533,
          delivery ? (kit === 'stackbox' ? 0.554 : 0.414) : 0.318,
          0.417,
          delivery ? shade : alloy,
          delivery ? tag : null,
        );
        if (kit === 'stackbox') b.box(0, 0.964, axle - 0.042, 0.54, 0.032, 0.427, frame);
      }
    }
  }

  if (type === 'parked') {
    for (const side of sides) b.link([0, 0.29, 0.26], [side * 0.124, 0.012, 0.19], 0.012, frame);
    const parked = b.geometry(0);
    const surface = parked.attributes.surface;
    for (let n = 0; n < surface.count; n++) surface.setZ(n, 0);
    return parked;
  }
  // A continuous seated silhouette. Knees clear the bars and both hands
  // terminate on the bar grips for every wheelbase in the fleet.
  torso(b, i, hip, seat, lean, true, cycle);
  const pants = jeans[i % 4];
  b.oval(0, hip - 0.016, seat, 0.163, 0.099, 0.127, pants);
  for (const s of sides) {
    const elbow = [s * (grip + 0.018), hip + 0.217, cycle ? -0.178 : -0.141];
    const hand = [s * grip, barY + 0.014, barZ];
    b.link([s * 0.178, hip + 0.429, seat - 0.429 * lean], elbow, 0.073, fabric[i], 0.054, matte, true);
    b.link(elbow, hand, 0.06, cycle ? skin[i % 4] : fabric[i], 0.041, matte, true);
    b.oval(hand[0], hand[1], hand[2], 0.049, 0.046, 0.062, cycle ? skin[i % 4] : rubber, matte, 8);
    const x = s * hipX,
      thigh = [x, hip - 0.015, seat],
      knee = [x * 1.155, cycle ? 0.635 : 0.731, cycle ? -0.196 : -0.202];
    const ankle = [x, cycle ? 0.394 : 0.408, cycle ? 0.035 : -0.086];
    const start = b.positions.length;
    b.link(thigh, knee, 0.084, pants, 0.071, matte, true);
    b.link(knee, ankle, 0.069, pants, 0.05, matte, true);
    trainers(b, x, ankle[1], ankle[2], i);
    if (cycle) {
      b.box(x, 0.298, 0, 0.084, 0.024, 0.091, frame);
      b.animate(start, ([, , rise, reach], j, xx, y) => {
        const influence = THREE.MathUtils.clamp((hip - y) / 0.525, 0, 1);
        const bend = Math.max(0, 1 - Math.abs(y - 0.63) * 4);
        rise[j + 1] = s * influence * 0.143;
        rise[j + 2] = -s * bend * 0.078;
        reach[j + 2] = -s * influence * 0.143;
      });
    }
  }
  const geometry = b.geometry(cycle ? 4 : 2);
  geometry.userData.radius = r;
  return geometry;
}

const defaults = {
  scooter: [0.78, 1.87],
  delivery: [0.84, 1.98],
  bicycle: [0.62, 1.72],
  ebike: [0.68, 1.82],
  pedestrian: [0.5, 0.47],
};

export function createStreetActors() {
  const material = streetMaterial();
  const assets = new Map();
  function create(type, color = 0, modelId) {
    const [width, length] = defaults[type];
    const m = fleetModel(modelId) ?? { width, length, kit: '', frame: '', paint: color };
    const walking = type === 'pedestrian',
      i = m.paint & 7;
    const key = modelId || type + i;
    if (!assets.has(key)) {
      const b = new Builder();
      assets.set(key, walking ? walker(b, m, i) : twoWheeler(b, m, i, type));
    }
    const mesh = new THREE.Mesh(assets.get(key), material);
    const group = new THREE.Group();
    group.add(mesh);
    if (walking) mesh.scale.setScalar(m.frame === 'short' ? 0.847 : m.frame === 'tall' ? 1.06 : 1);
    const weights = mesh.morphTargetInfluences;
    let previous = null,
      phase = 0;
    function update(a, theme, time) {
      const speed = Math.abs(a.speed || 0),
        dt = previous == null ? 0 : THREE.MathUtils.clamp(time - previous, 0, 0.12);
      if (previous == null) phase = (a.style || 0) * TAU;
      previous = time;
      // Integrate speed so a stop freezes the wheels instead of snapping them backwards.
      phase += dt * speed;
      if (walking) {
        const wave = phase * 4.55;
        const stride = Math.min(1, speed / 0.85),
          sine = Math.sin(wave) * stride;
        weights[0] = sine;
        weights[1] = Math.max(0, -Math.cos(wave)) * stride;
        weights[2] = Math.max(0, Math.cos(wave)) * stride;
        weights[3] = a.state === 'hail' ? 0.985 + 0.04 * Math.sin(time * 5) : 0;
        const pose = sidewalkPose(a.state, time + (a.style || 0) * 7);
        mesh.rotation.x = a.state === 'startled' ? -0.11 : (pose?.[0] || 0) * 0.47;
        mesh.rotation.y =
          a.state === 'yieldTraffic'
            ? Math.sin(time * 3) * 0.4
            : (pose?.[1] || 0) * -(a.dir || 1) * Math.sign(a.x || 0);
        mesh.rotation.z = sine * 0.028;
        mesh.position.y = 0.022 * Math.abs(sine) + (pose?.[2] || 0) * 0.32;
      } else {
        const angle = phase / mesh.geometry.userData.radius;
        weights[0] = Math.sin(angle);
        weights[1] = Math.cos(angle) - 1;
        if (weights.length > 2) {
          weights[2] = Math.sin(phase * 1.15);
          weights[3] = Math.cos(phase * 1.15);
        }
        const steering = Math.sin(a.heading || 0) * Math.cos(a.heading || 0);
        mesh.rotation.z = -steering * Math.min(0.23, speed * 0.029);
      }
    }
    return { group, update };
  }
  function dispose() {
    for (const g of assets.values()) g.dispose();
    assets.clear();
    material.map.dispose();
    material.dispose();
  }
  function parked(i) {
    const key = 'parked' + i;
    const model = {
      width: 0.715,
      length: 1.72,
      kit: i % 3 === 0 ? 'round' : '',
      frame: i % 2 ? 'compact' : 'electric',
    };
    if (!assets.has(key)) assets.set(key, twoWheeler(new Builder(), model, i, 'parked'));
    return new THREE.Mesh(assets.get(key), material);
  }
  return { create, parked, dispose };
}
