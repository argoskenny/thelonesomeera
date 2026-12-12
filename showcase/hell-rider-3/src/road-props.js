import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MEDIANS } from './medians.js';
import { loadPhoto } from './photos.js';

const steel = 0x869191,
  rubber = 0x27292b,
  ivory = 0xf5f7ee,
  amber = 0xf5b322;
const sides = [-1, 1];
const rightAngle = Math.PI / 2;

// Bake the shape, color and transform of every component into one mesh per material.
// All returned objects use ordinary Three.js coordinates (+Z faces an approaching rider).
class Parts {
  constructor() {
    this.pieces = [];
  }
  add(g, color, x, y, z) {
    if (g.index) g = g.toNonIndexed();
    g.translate(x, y, z);
    const attr = g.attributes.position;
    const c = new THREE.Color(color);
    const colors = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.pieces.push(g);
  }
  block(x, y, z, w, h, d, color, radius = 0) {
    this.add(
      radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d),
      color,
      x,
      y,
      z,
    );
  }
  cylinder(x, y, z, radius, height, color, top = radius, n = 12) {
    this.add(new THREE.CylinderGeometry(top, radius, height, n), color, x, y, z);
  }
  disc(y, z, radius, depth, color) {
    this.add(new THREE.CylinderGeometry(radius, radius, depth, 32).rotateX(rightAngle), color, 0, y, z);
  }
  finish(material) {
    const g = mergeGeometries(this.pieces);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function cone(b) {
  b.block(0, 0.033, 0, 0.5, 0.066, 0.5, rubber, 0.022);
  b.cylinder(0, 0.078, 0, 0.206, 0.04, 0xaa3216, 0.19, 20);
  const wall = (h) => 0.188 - (0.145 * (h - 0.095)) / 0.6;
  let from = 0.095;
  for (const [to, color] of [
    [0.295, 0xf4470c],
    [0.385, ivory],
    [0.48, 0xfe5a11],
    [0.57, ivory],
    [0.695, 0xf65009],
  ]) {
    b.cylinder(0, (to + from) / 2, 0, wall(from), to - from, color, wall(to), 20);
    from = to;
  }
  b.cylinder(0, 0.701, 0, 0.044, 0.014, 0xf86917);
  b.cylinder(0, 0.709, 0, 0.029, 0.003, 0x501f13);
}

function barrier(b) {
  for (const s of sides) {
    b.block(s * 0.75, 0.052, 0, 0.31, 0.104, 0.55, rubber, 0.02);
    b.cylinder(s * 0.75, 0.42, 0, 0.044, 0.71, steel);
    b.cylinder(s * 0.75, 0.838, 0, 0.087, 0.05, rubber);
    b.cylinder(s * 0.75, 0.918, 0, 0.073, 0.116, 0xff6f0b, 0.066);
    b.cylinder(s * 0.75, 0.936, 0, 0.074, 0.027, 0xffdb78);
  }
  b.block(0, 0.58, 0, 1.96, 0.49, 0.116, 0x4f5659, 0.025);
  b.block(0, 0.58, 0, 1.914, 0.448, 0.122, 0xfab821);
  for (let i = -2; i <= 2; i++) {
    const slash = new THREE.Shape();
    slash.moveTo(-0.18, -0.223);
    slash.lineTo(-0.01, -0.223);
    slash.lineTo(0.18, 0.223);
    slash.lineTo(0.01, 0.223);
    slash.closePath();
    b.add(
      new THREE.ExtrudeGeometry(slash, { depth: 0.126, bevelEnabled: false }),
      0x242627,
      i * 0.38,
      0.58,
      -0.063,
    );
  }
  for (const s of sides)
    for (const y of [0.405, 0.755])
      b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8).rotateX(rightAngle), steel, s * 0.9, y, 0);
}

function debris(b) {
  b.block(0, 0.251, 0, 1.08, 0.5, 0.9, 0xb48453, 0.01);
  b.block(0, 0.503, 0, 0.142, 0.008, 0.895, 0xf0b978);
  for (const s of sides) {
    b.block(0, 0.342, s * 0.449, 0.142, 0.316, 0.005, 0xddaa69);
    b.block(0.28, 0.27, s * 0.452, 0.294, 0.188, 0.004, 0xf3efe5);
    for (let i = 0; i < 14; i++) {
      b.block(0.166 + i * 0.017, 0.286, s * 0.455, i % 3 ? 0.006 : 0.012, 0.088, 0.003, 0x292722);
    }
    b.block(0.235, 0.211, s * 0.455, 0.147, 0.014, 0.003, 0x44382b);
    b.block(s * 0.54, 0.32, 0, 0.006, 0.058, 0.202, 0x4e351f, 0.003);
  }
}

function healthKit(b) {
  b.block(0, 0.39, 0, 1.05, 0.725, 0.646, 0x005e44, 0.1);
  for (const s of sides) {
    b.block(0, 0.387, s * 0.198, 1.03, 0.7, 0.248, 0x03c17e, 0.084);
    b.block(0, 0.39, s * 0.321, 0.47, 0.146, 0.008, 0xffffff);
    b.block(0, 0.39, s * 0.321, 0.146, 0.47, 0.009, 0xffffff);
    b.block(s * 0.185, 0.811, 0, 0.08, 0.176, 0.113, ivory, 0.026);
    b.block(s * 0.384, 0.734, 0, 0.119, 0.038, 0.177, 0xffc94e, 0.013);
    b.block(s * 0.35, 0.392, 0.319, 0.014, 0.443, 0.013, 0x087e57);
  }
  b.block(0, 0.9, 0, 0.445, 0.083, 0.113, ivory, 0.032);
}

// An irregular rim and dark interior sit just above the paint layer, including the
// outer crumbled edge. Actual speed changes are entirely under simulation control.
function pothole(b) {
  const count = 28;
  function ring(scale) {
    return Array.from({ length: count }, (_, i) => {
      const a = (i * 2 * Math.PI) / count;
      const r = (0.92 + 0.08 * Math.cos(i * 18.17)) * scale;
      return new THREE.Vector2(Math.cos(a) * r * 0.675, Math.sin(a) * r * 0.5);
    });
  }
  for (const [outer, inner, color] of [
    [1, 0.93, 0x48443f],
    [0.93, 0.78, 0x252523],
    [0.78, 0.53, 0x101519],
    [0.53, 0, 0x36404a],
  ]) {
    const rim = new THREE.Shape(ring(outer));
    if (inner) rim.holes.push(new THREE.Path(ring(inner)));
    b.add(new THREE.ShapeGeometry(rim).rotateX(-rightAngle), color, 0, 0.044, 0);
  }
  for (const [i, v] of ring(0.91).entries()) {
    if (i % 3 === 0) continue;
    b.add(
      new THREE.IcosahedronGeometry(0.025 + (i % 4) * 0.005).scale(1, 0.4, 1),
      i % 2 ? 0x625e58 : 0x3e3833,
      v.x,
      0.05,
      -v.y,
    );
  }
}

function noseSign(b, side, z) {
  b.cylinder(0, 0.268, z, 0.16, 0.145, 0x686c6d, 0.145);
  b.cylinder(0, 0.8, z, 0.041, 1.03, steel);
  b.cylinder(0, 0.605, z, 0.047, 0.183, ivory);
  b.disc(1.27, z, 0.311, 0.063, ivory);
  b.disc(1.27, z + side * 0.034, 0.282, 0.008, 0x0054bd);
  const arrow = new THREE.Shape(
    [
      [-0.177, 0.103],
      [-0.104, 0.176],
      [0.094, -0.022],
      [0.094, 0.066],
      [0.183, 0.066],
      [0.183, -0.177],
      [-0.061, -0.177],
      [-0.061, -0.088],
      [0.014, -0.088],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const face = new THREE.ShapeGeometry(arrow);
  if (side < 0) face.rotateY(Math.PI);
  b.add(face, ivory, 0, 1.27, z + side * 0.04);
}

function median(b, kind) {
  const { width, length, taper } = MEDIANS[kind];
  const half = length / 2,
    edge = width / 2,
    shoulder = half - taper;
  const outline = [
    [0, half],
    [edge, shoulder],
    [edge, -shoulder],
    [0, -half],
    [-edge, -shoulder],
    [-edge, shoulder],
  ];
  const slab = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  b.add(
    new THREE.ExtrudeGeometry(slab, {
      depth: 0.172,
      bevelEnabled: false,
    }).rotateX(-rightAngle),
    0x989487,
    0,
    0,
    0,
  );
  // Keep the pointed ends and painted sidewalls tied to the collision taper.
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [x2, z2] = outline[(i + 1) % outline.length];
    const dx = x2 - x,
      dz = z2 - z,
      run = Math.hypot(dx, dz);
    const n = Math.ceil(run / 0.48);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      b.add(
        new THREE.BoxGeometry(run / n - 0.008, 0.145, 0.016).rotateY(-Math.atan2(dz, dx)),
        j % 2 ? rubber : amber,
        x + dx * t,
        0.09,
        z + dz * t,
      );
    }
  }
  for (const s of sides) {
    noseSign(b, s, s * (half - 1.04));
    for (let i = 0; i < 5; i++) {
      const span = width * 0.47 * (1 - i * 0.145);
      for (const k of sides) {
        const bar = new THREE.BoxGeometry(Math.hypot(span, 0.64), 0.004, 0.115);
        bar.rotateY(Math.atan2(0.64 * k * s, span));
        b.add(bar, amber, (k * span) / 2, 0.048, s * (half + 1.15 + i * 1.5));
      }
    }
  }
  if (kind === 'refuge') {
    b.block(0, 0.186, 0, width - 0.15, 0.028, 1.25, 0xf0b83c);
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        b.cylinder(0.22 * i, 0.207, j * 0.22, 0.034, 0.016, 0xffd573, 0.027, 7);
  } else if (kind === 'bollards') {
    for (const z of [-1.53, 0, 1.53]) {
      b.cylinder(0, 0.221, z, 0.148, 0.1, rubber, 0.118);
      b.cylinder(0, 0.575, z, 0.072, 0.732, 0xf76318, 0.064);
      for (const y of [0.69, 0.823]) b.cylinder(0, y, z, 0.071, 0.082, ivory);
    }
  } else if (kind === 'rail') {
    for (let i = -4; i <= 4; i++) b.cylinder(0, 0.626, i * 0.726, 0.035, 0.915, steel);
    for (const y of [0.382, 1.074])
      b.add(new THREE.CylinderGeometry(0.048, 0.048, 5.89, 10).rotateX(rightAngle), steel, 0, y, 0);
  } else if (kind === 'beacon') {
    b.block(0, 0.383, 0, 0.51, 0.422, 0.49, 0x787e85, 0.03);
    b.cylinder(0, 1.2, 0, 0.065, 1.41, rubber);
    b.block(0, 1.98, 0, 0.49, 0.53, 0.25, 0x292e32, 0.048);
    b.disc(1.98, 0, 0.192, 0.295, 0x111110);
    b.disc(1.98, 0, 0.154, 0.304, 0xffac00);
    b.disc(1.98, 0, 0.105, 0.31, 0xffe699);
  } else {
    b.block(0, 0.18, 0, width - 0.32, 0.035, 2 * shoulder - 0.2, 0x443527);
    if (kind === 'flowers') {
      for (let i = 0; i < 65; i++) {
        const z = (i / 65 - 0.5) * (2 * shoulder - 0.47);
        const x = Math.sin(12.27 * i) * 0.49;
        b.add(
          new THREE.IcosahedronGeometry(0.075).scale(1, 0.7, 1),
          [0xf8abc2, 0xf9931f, 0xd73850, 0xffe96a][i % 4],
          x,
          0.535 + Math.cos(i * 4) * 0.129,
          z,
        );
      }
    }
  }
}

// Use three intersecting, differently proportioned crowns to retain the silhouette
// when passing a camphor tree. The trunk of each photograph shares the same axis.
function foliage(material, bedLength = 0, flowers = false) {
  const b = new Parts();
  const count = bedLength ? Math.ceil(bedLength / 0.62) : 1;
  for (let i = 0; i < count; i++) {
    const dz = bedLength ? ((i + 0.5) / count - 0.5) * (bedLength - 0.46) : 0;
    for (let j = 0; j < 3; j++) {
      const w = bedLength ? 1.08 : 3.67 - j * 0.135;
      const h = bedLength ? (flowers ? 0.48 : 0.73) + 0.12 * Math.sin(i * 34 + j) : 5.83 - j * 0.078;
      const plane = new THREE.PlaneGeometry(w, h);
      const uv = plane.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        if (bedLength) uv.setY(k, 0.48 + 0.52 * uv.getY(k));
        // The source is sunlit, so avoid applying the full side-to-side contrast twice.
        plane.attributes.normal.setXYZ(k, 0, 0.966, 0.259);
      }
      // Both faces receive light from above, even when the tree is turned around.
      for (const side of sides) {
        const face = plane.clone();
        if (side < 0) {
          face.rotateY(Math.PI);
          const uv = face.attributes.uv;
          for (let k = 0; k < uv.count; k++) uv.setX(k, 1 - uv.getX(k));
        }
        face.translate(w * 0.012, 0, 0).rotateY((j * Math.PI) / 3 + i * 0.63);
        b.add(face, j === 0 ? 0xffffff : 0xe4e9db, 0, h / 2 + (bedLength ? 0.182 : -0.038), dz);
      }
    }
  }
  return b.finish(material);
}

export function createRoadProps() {
  const cache = new Map();
  const solid = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.77,
    metalness: 0.046,
  });
  const reflective = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.39,
    metalness: 0.1,
  });
  const pickup = reflective.clone();
  pickup.emissive.set(0x006440);
  const treeTexture = loadPhoto('camphor');
  const leaves = new THREE.MeshLambertMaterial({
    map: treeTexture,
    vertexColors: true,
    alphaTest: 0.36,
    alphaToCoverage: true,
  });
  const builders = { cones: cone, barrier, debris, pothole, kit: healthKit };
  function create(type, medianKind) {
    const kind = type === 'island' ? (medianKind ?? 'refuge') : null;
    const key = kind ? 'island-' + kind : type;
    if (!cache.has(key)) {
      let prototype;
      if (type === 'tree') {
        prototype = foliage(leaves);
      } else {
        const b = new Parts();
        if (kind) median(b, kind);
        else builders[type](b);
        prototype = b.finish(type === 'kit' ? pickup : type === 'cones' ? reflective : solid);
        if (kind === 'tree') {
          const tree = create('tree');
          tree.position.y = 0.19;
          tree.scale.set(0.79, 0.85, 0.85);
          prototype.add(tree);
        } else if (kind === 'flowers' || kind === 'shrubs') {
          const { length, taper } = MEDIANS[kind];
          prototype.add(foliage(leaves, length - 2 * taper, kind === 'flowers'));
        }
      }
      cache.set(key, prototype);
    }
    return cache.get(key).clone();
  }
  function dispose() {
    const unique = new Set();
    for (const model of cache.values()) model.traverse((m) => unique.add(m.geometry));
    for (const g of unique) g.dispose();
    cache.clear();
    solid.dispose();
    reflective.dispose();
    pickup.dispose();
    leaves.dispose();
    treeTexture.dispose();
  }
  return { create, tree: () => create('tree'), dispose };
}
