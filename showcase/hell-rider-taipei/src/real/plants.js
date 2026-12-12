// Camphor cutout from our Hell Rider 3 art set. All meshes are static,
// grouped by shape. The colliders and planting order stay in city / vegetation.
import * as THREE from 'three';

// Bend the foliage around the trunk and close the top for the survey camera.
// The foliage material keeps the leaf normals aligned with the sky on both
// sides, so these patches only need one set of triangles.
function crown(shape) {
  const shrub = shape === 'hedge', cone = shape === 'cypress';
  const positions = [], normals = [], uvs = [], indices = [];
  const count = shrub ? 4 : 5;
  for (let j = 0; j <= count; j++) {
    const top = j === count;
    const a = j * Math.PI * 2 / count + Math.sin(j * 1.3) * 0.13;
    const cs = Math.cos(a), sn = Math.sin(a);
    const base = positions.length / 3;
    const rows = top ? 2 : 4;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      const low = top ? 0.41 : shrub ? 0.407 : 0.307;
      const half = (cone ? 0.51 - 0.36 * v : 0.47) * (1 - 0.026 * (j % 3));
      for (let col = -1; col <= 1; col++) {
        // A radial patch starts at the trunk, arches towards the viewer
        // and returns to the top of the crown. Edges remain irregular.
        const cap = cone ? 0.24 : 0.55;
        const dx = col * (top ? cap / 2 : half);
        const span = shrub ? 0.305 : 0.285;
        const arc = Math.max(0, Math.sin((v - (shrub ? -0.13 : 0.065)) * 3.32));
        const dz = top ? (v - 0.5) * cap : half * (col === 0 ? span * 2.13 : (j % 2 ? 0.1 : 0.23)) * arc;
        const y = top ? 0.755 - (dx * dx + dz * dz) : v * (1 - (j % 3) * 0.043);
        const x = cs * dx - sn * dz, z = sn * dx + cs * dz;
        positions.push(x, y, z);
        normals.push(0.41 * x, 1, 0.41 * z);
        uvs.push((col + 1) / 2, low + (1 - low) * v);
        if (row && col >= 0) {
          const i = base + row * 3 + col + 1;
          indices.push(i - 4, i - 3, i, i - 4, i, i - 1);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// Folded fan leaves, with a highlight along the centre vein and worn tips.
// The texture varies in leaf coordinates, so the veins follow the curvature.
function leafVeins() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const t = y / size;
    for (let x = 0; x < size; x++) {
      const u = Math.abs(2 * x / size - 1);
      const vein = Math.sin(t * 223 - Math.sqrt(u) * 11);
      const midrib = Math.exp(-u * 45);
      const color = 0.71 + 0.16 * vein + 0.06 * Math.sin(543 * (u + t)) + 0.26 * midrib;
      const offset = 4 * (y * size + x);
      const shade = Math.min(255, color * 251);
      pixels[offset] = shade;
      pixels[offset + 1] = shade;
      pixels[offset + 2] = shade;
      pixels[offset + 3] = t > 0.56 && u > 0.7 && vein > 0.9 ? 0 : 255;
    }
  }
  const tex = new THREE.DataTexture(pixels, size, size);
  tex.generateMipmaps = true;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function fronds() {
  const p = [], colors = [], indices = [], uv = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, cs = Math.cos(a), sn = Math.sin(a);
    const reach = (i < 8 ? 0.48 : 0.31) + Math.sin(i * 3.3) * 0.05;
    const rise = (i < 8 ? 0.22 : 0.86) + 0.22 * Math.sin(2 * i);
    const base = p.length / 3;
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      const y = rise * t + 0.52 * Math.sin(t * Math.PI);
      const blade = 0.003 + 0.081 * Math.sin(Math.max(0, t - 0.25) * Math.PI / 0.75);
      for (const side of [-1, 0, 1]) {
        const across = side * blade;
        const brightness = (0.52 + 0.054 * i) * (side === 0 ? 1.22 : 0.85);
        p.push(t * reach * cs - across * sn, y - Math.abs(across) * 1.35, t * reach * sn + across * cs);
        colors.push(brightness, brightness, brightness);
        uv.push((side + 1) / 2, t);
        if (j && side >= 0) {
          const k = base + j * 3 + side + 1;
          indices.push(k, k - 1, k - 4, k, k - 4, k - 3);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function blossom() {
  const p = [0, 0, -0.26], colors = [1, 0.55, 0.1], indices = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const r = i % 2 ? 0.54 : 1;
    const y = Math.cos(a) * r;
    p.push(Math.sin(a) * r, y * 0.8 + r * 0.3, -0.5 * y + r * 0.41);
    colors.push(r, r, r);
    indices.push(0, i + 1, (i + 1) % 10 + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function trunk() {
  const g = new THREE.CylinderGeometry(0.36, 0.53, 1, 12, 1, true).translate(0, 0.5, 0);
  const uv = g.attributes.uv;
  // Unwrap the unbranched portion of the trunk, reversing at every seam.
  for (let i = 0; i < uv.count; i++) {
    const n = uv.getX(i) * 6;
    uv.setXY(i, 0.47 + Math.abs(n % 2 - 1) * 0.032, 0.012 + uv.getY(i) * 0.287);
  }
  return g;
}

// Sink the base below the pavement so a slight grade can't reveal a gap.
function planter(bed = false) {
  const profile = bed
    ? [[0.74, -0.06], [0.74, 0.183], [0.72, 0.194], [0.64, 0.194], [0.62, 0.18], [0.62, 0.17], [0, 0.17]]
    : [[0.31, -0.19], [0.46, 0.53], [0.5, 0.54], [0.5, 0.66], [0.44, 0.66], [0.44, 0.6], [0, 0.6]];
  const g = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 12);
  const colors = [];
  for (let i = 0; i < g.attributes.position.count; i++) {
    const brightness = [0.37, 0.83, 0.62, 1, 0.85, 0.14, 0.1][i % profile.length];
    colors.push(brightness, brightness, brightness);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

const treeTints = { 榕樹: 0xa9d5e2, 黑板樹: 0xa4e0ea, 臺灣欒樹: 0xffe6b2, 落羽松: 0xffaa71 };
const streetTints = [0xb6dbdc, 0xcddcac, 0xa8c6da, 0xcbe9c6];
const bushTints = { 七里香: 0xa7cdd9, 杜鵑: 0xbce2c8, 金露花: 0xfff299, 朱槿: 0x9ad6c9 };
const blossoms = { 七里香: 0xfff9dc, 杜鵑: 0xe88d9e, 金露花: 0xaf87d0, 朱槿: 0xe24630, 臺灣欒樹: 0xe8954e };

export function createPlants(group, image) {
  const map = image ? new THREE.Texture(image) : new THREE.TextureLoader().load('./real/camphor.webp');
  if (image) map.needsUpdate = true;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const leaves = new THREE.MeshLambertMaterial({
    map, alphaTest: 0.29, alphaToCoverage: true, side: THREE.DoubleSide,
  });
  leaves.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    );
  };
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const blade = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: leafVeins(), alphaTest: 0.45 });
  const bark = new THREE.MeshLambertMaterial({ map });
  const batches = new Map();
  const pose = new THREE.Object3D();
  function add(kind, x, y, z, yaw, width, height, color, depth = width, range = 500) {
    if (!batches.has(kind)) batches.set(kind, []);
    pose.position.set(x, y, z);
    pose.rotation.y = yaw;
    pose.scale.set(width, height, depth);
    pose.updateMatrix();
    batches.get(kind).push({ x, z, matrix: pose.matrix.clone(), color: new THREE.Color(color), range2: range ** 2 });
  }
  function flower(name, x, y, z, yaw, w, h) {
    if (!blossoms[name]) return;
    const tree = name === '臺灣欒樹';
    const n = tree ? 5 : 4;
    for (let i = 0; i < n * 2; i++) {
      const j = i % n;
      const a = j * Math.PI * 2 / n + Math.sin(j * 1.3) * 0.13 - yaw;
      const size = (0.023 + 0.008 * Math.sin(a + i)) * w;
      const t = 0.57 + Math.sin(i * 5 + yaw) * 0.1;
      const side = (i < n ? 1 : -1) * 0.12;
      const r = (tree ? 0.226 : 0.16) - Math.sin(i * 5 + yaw) * 0.04;
      add('blossom', x + w * (Math.cos(a) * side - Math.sin(a) * r), y + h * t,
        z + w * (Math.sin(a) * side + Math.cos(a) * r), -a, size, size, blossoms[name], size, 84);
    }
  }
  function woody(name, x, z, yaw, width, h, diameter) {
    const palm = name === '蒲葵';
    const base = h * (palm ? 0.77 : name === '落羽松' ? 0.22 : name === '榕樹' ? 0.32 : 0.39 + Math.sin(yaw) * 0.045);
    add('trunk', x, -0.05, z, yaw, diameter, base + 0.17, 0xd4d0cc);
    if (palm) {
      add('fronds', x, base - 0.1, z, yaw, width, h - base, 0x5a863e);
      return;
    }
    const shape = name === '落羽松' ? 'cypress' : 'crown';
    const color = treeTints[name] ?? streetTints[Math.abs(Math.floor(yaw)) % streetTints.length];
    add(shape, x, base, z, yaw, width, h - base, color, width * 0.93);
    flower(name, x, base, z, yaw, width, h - base);
  }
  function tree(x, z, scale, h, seed) {
    woody('路樹', x, z, seed * 2.4, scale * (3.52 + 0.34 * Math.sin(seed)), h * 1.15, 0.32 * scale);
    add('bed', x, 0, z, 0, scale, 1, 0x9e9380, scale, 155);
  }
  function street(x, z, yaw, model, scale, isTree) {
    const { name, radius, height } = model;
    const w = 1.85 * radius * scale;
    const h = height * scale;
    if (isTree) woody(name, x, z, yaw, w, h * 1.14, (name === '榕樹' ? 0.46 : 0.34) * scale);
    else if (name === '月桃') add('fronds', x, 0.06, z, yaw, w, h, 0x56823d, w, 230);
    else {
      add('hedge', x, -0.05, z, yaw, w, h + 0.22, bushTints[name], w * 0.81, 230);
      flower(name, x, 0, z, yaw, w, h + 0.14);
    }
  }

  const draws = [];
  let lastX = Infinity, lastZ = Infinity, lastOverview = false;
  function update({ x, z }, { overview = false } = {}) {
    // Keep entire plant assemblies together. The placement data is immutable
    // so we only compact instance buffers after crossing a few metres.
    if (overview === lastOverview && (overview || (lastX - x) ** 2 + (lastZ - z) ** 2 < 100)) return;
    lastX = x;
    lastZ = z;
    lastOverview = overview;
    for (const { mesh, instances } of draws) {
      let count = 0;
      for (const item of instances) {
        if (!overview && (item.x - x) ** 2 + (item.z - z) ** 2 > item.range2) continue;
        mesh.setMatrixAt(count, item.matrix);
        mesh.setColorAt(count++, item.color);
      }
      mesh.count = count;
      mesh.visible = count !== 0;
      if (!count) continue;
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }

  function finish(shrubs) {
    // Storefront planters are generated only once, outside the streamed facade
    // rebuilds. Median positions come from pointOnFixture in buildCity.
    for (const { x, z, radius } of shrubs) {
      const yaw = x * 8.2 + z * 2.3;
      if (radius === 0.7) add('hedge', x, 0.31, z, yaw, 1.29, 0.68, 0xc5e7c4);
      else {
        add('pot', x, 0.07, z, yaw, 0.62, 0.62, Math.sin(yaw) < 0 ? 0xa46443 : 0x927767, 0.62, 155);
        if (Math.cos(yaw) < 0) add('fronds', x, 0.43, z, yaw, 0.87, 0.57, 0x578942, 0.87, 155);
        else add('hedge', x, 0.41, z, yaw, 0.93, 0.55, 0xc8e7ac, 0.93, 155);
      }
    }
    const templates = {
      crown: [crown('crown'), leaves],
      cypress: [crown('cypress'), leaves],
      hedge: [crown('hedge'), leaves],
      fronds: [fronds(), blade],
      trunk: [trunk(), bark],
      pot: [planter(), solid],
      bed: [planter(true), solid],
      blossom: [blossom(), solid],
    };
    for (const [kind, instances] of batches) {
      const [geometry, material] = templates[kind];
      const mesh = new THREE.InstancedMesh(geometry, material, instances.length);
      mesh.name = 'taipei-plant-' + kind;
      mesh.castShadow = kind !== 'blossom';
      mesh.receiveShadow = true;
      draws.push({ mesh, instances });
      group.add(mesh);
    }
    update({ x: 0, z: 0 }, { overview: true });
    for (const { mesh } of draws) mesh.computeBoundingSphere();
    batches.clear();
  }
  return { tree, street, finish, update };
}
