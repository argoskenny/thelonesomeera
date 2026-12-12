import * as THREE from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import type { Obstacle, WalkSurface } from '../../shared/types';
import type { Palette } from './materials';

const circle = 2 * Math.PI;
const horizontal = new THREE.Euler(-Math.PI / 2, 0, 0);
const profile = (points: number[][], n: number) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);

// Veins turn across four cut slabs. A single small tile covers both the
// tiled court and its perimeter passage, including on a headless renderer.
function marble(m: Palette) {
  const n = 512, data = new Uint8Array(n * n * 4), rng = seededRandom(7391);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i % 256, y = j % 256, alt = (i < 256) === (j < 256);
    const a = alt ? x : y, b = alt ? y : x;
    const warp = Math.sin(a * .044 - b * .017) * 7 + Math.sin(b * .11 + a * .054) * 3;
    const stria = (a * .34 + b * .59 + warp) * .091;
    const ridge = Math.abs(Math.sin(stria + Math.sin(a * .13 + b * .08) * .16));
    const joint = Math.min(x, y, 255 - x, 255 - y);
    const cloudy = .5 + .5 * Math.cos(.082 * a - .034 * b);
    const vein = (18 * Math.exp(-8 * ridge) + 30 * Math.exp(-41 * ridge)) * cloudy;
    const tone = (alt ? 226 : 211) + 6 * Math.cos(stria) - vein + 9 * (rng() - .5);
    let rgb = [tone, tone * .967, tone * .893];
    if (joint < 1) rgb = [94, 87, 80];
    else if (joint < 3) rgb = [247, 235, 214];
    data.set([...rgb, 255], (j * n + i) * 4);
  }
  const map = new THREE.DataTexture(data, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  const slab = m.light.clone();
  slab.map = map;
  slab.roughness = .51;
  slab.metalness = .15;
  slab.normalScale.set(.055, .055);
  return slab;
}

export function buildClose(scene: THREE.Scene, m: Palette) {
  const b = new GeometryBatch(true), rng = seededRandom(1143);
  const box = b.box.bind(b);
  // The landing search checks each surface's centre as well as the point
  // below the flyer. Give every passage a clear landing of its own.
  const surfaces: WalkSurface[] = [
    { x: -26.5, z: 8.25, w: 25, d: 49.5, y: 22 },
    { x: -2, z: 8.25, w: 24, d: 49.5, y: 22 },
    { x: -36.65, z: -41.8, w: 4.7, d: 50.6, y: 22 },
    { x: 8.15, z: -41.8, w: 3.7, d: 50.6, y: 22 },
    { x: -14.5, z: -68.55, w: 49, d: 2.9, y: 22 },
  ];
  const obstacles: Obstacle[] = [];
  function block(x: number, z: number, w: number, d: number, height: number) {
    obstacles.push({ x, z, w, d, minY: 21.96, h: 22 + height });
  }
  // Leave the passages at the sides and behind the church accessible.
  block(-14, -41.8, 40.58, 50.6, 55);
  for (const x of [-32.6, -20.2, -7.8, 4.6]) block(x, -16.02, 2.36, 1.12, 41);
  for (const x of [-38.65, 9.65]) block(x, -18.5, .81, 103, 1.55);
  for (const z of [-69.65, 32.65]) block(-14.5, z, 49, .81, 1.55);

  box(49, 26.93, 103, -14.5, 8.465, -18.5, m.wall);
  for (const y of [1, 16.8, 20.53, 21.48]) box(49.9, .56, 103.9, -14.5, y, -18.5, m.trim);
  box(49.32, .215, 103.32, -14.5, 21.88, -18.5, m.dark);
  const pavement = new THREE.PlaneGeometry(49, 103);
  const uv = pavement.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 38);
  b.add(pavement, marble(m), -14.5, 22.004, -18.5, horizontal);

  const flame = new THREE.MeshStandardMaterial({ color: 0xffd497, emissive: 0xffab4a, emissiveIntensity: 1.7 });
  function lamp(x: number, z: number) {
    b.at(x, z, 0, () => {
      b.add(profile([[.39, 0], [.39, .14], [.21, .2], [.19, .4], [.13, .55], [.09, 2.41], [.24, 2.55], [.32, 2.7]], 10), m.bronze);
      b.cylinder(.29, .31, .12, 0, 2.73, 0, m.gold, 8);
      b.cylinder(.31, .19, .69, 0, 3.09, 0, flame, 6);
      for (let j = 0; j < 6; j++) b.at(0, 0, j * circle / 6, () => {
        b.beam(vec(0, 2.76, .2), vec(0, 3.45, .32), .037, .043, m.bronze);
      });
      b.cylinder(.38, .35, .085, 0, 3.46, 0, m.gold, 6);
      b.cylinder(.077, .41, .38, 0, 3.67, 0, m.roof, 6);
      b.cylinder(0, .097, .42, 0, 4.01, 0, m.gold, 8);
    }, 22);
    block(x, z, .8, .8, 4.2);
  }

  // A continuous coping and regularly spaced stone piers return around all
  // four corners. Each baluster has a diamond-section carved waist.
  const spindle = profile([[.18, .23], [.18, .31], [.106, .38], [.151, .56], [.075, .82], [.16, .95]], 4);
  function parapet(length: number, spans: number) {
    const bay = length / spans;
    box(length, .27, .64, 0, 22.137, 0, m.trim);
    box(length, .19, .53, 0, 23.016, 0, m.light);
    box(length, .04, .535, 0, 23.074, 0, m.gold);
    for (let i = 0; i < spans; i++) {
      const x = -length / 2 + i * bay;
      box(.68, 1.25, .71, x, 22.63, 0, m.stone);
      box(.83, .16, .85, x, 23.26, 0, m.trim);
      box(.7, .13, .73, x, 23.38, 0, m.light);
      for (let k = 1; k <= 7; k++) b.add(spindle.clone(), m.light, x + .24 + k * (bay - .48) / 8, 22, 0);
      // Projecting buttresses support the raised plaza over the cloud bank.
      box(.87, 25.2, 1.62, x, 7.6, 0, m.stone);
      box(1.24, .57, 1.86, x, 20.12, 0, m.trim);
      box(1.62, .49, 2.08, x, 20.56, 0, m.light);
      box(1.05, .32, 1.73, x, 16.78, 0, m.light);
    }
  }
  b.at(-14.5, 32.65, 0, () => parapet(48.3, 10));
  b.at(-14.5, -69.65, Math.PI, () => parapet(48.3, 10));
  b.at(-38.65, -18.5, -Math.PI / 2, () => parapet(102.3, 21));
  b.at(9.65, -18.5, Math.PI / 2, () => parapet(102.3, 21));

  // Fine brass bands divide the processional way from the two garden aisles.
  for (const side of [-1, 1]) {
    const x = -14 + side * 13.42;
    box(.64, .026, 46.8, x, 22.009, 8.75, m.slate);
    for (const t of [-1, 1]) box(.07, .026, 46.8, x + t * .27, 22.021, 8.75, m.gold);
    for (const z of [-11, -3.1, 4.8, 12.7, 20.6, 28.5]) {
      box(1.13, .038, 1.13, x, 22.029, z, m.bronze, 0, new THREE.Euler(0, Math.PI / 4, 0));
      box(.77, .043, .77, x, 22.04, z, m.light, 0, new THREE.Euler(0, Math.PI / 4, 0));
    }
  }
  function compass(r: number) {
    for (const [a, c, mat] of [
      [.22, .86, m.light], [.86, .9, m.gold], [.9, .98, m.slate], [.98, 1, m.bronze],
    ] as const) b.add(new THREE.RingGeometry(a * r, c * r, 96), mat, 0, 22.027, 0, horizontal);
    for (let i = 0; i < 16; i++) b.at(0, 0, i * circle / 16, () => {
      const tip = i % 2 ? .65 : .86;
      for (const side of [-1, 1]) {
        const wing = new THREE.Shape([new THREE.Vector2(0, r * tip), new THREE.Vector2(side * r * .08, r * .388), new THREE.Vector2(0, r * .16)]);
        b.add(new THREE.ShapeGeometry(wing), side > 0 ? m.gold : m.roof, 0, 22.044, 0, horizontal);
      }
      box(.046 * r, .022, .046 * r, 0, 22.036, .94 * r, m.gold, 0, new THREE.Euler(0, Math.PI / 4, 0));
    });
  }
  b.at(-14, 9.25, 0, () => compass(8.44));

  // Still water and an armillary sphere on a fluted, two-tier stone basin.
  const water = m.glass.clone();
  water.color.set(0x407587);
  water.metalness = .74;
  water.roughness = .24;
  water.normalScale.set(.23, .23);
  b.at(-14, 9.25, 0, () => {
    const ring = (r: number, y: number, h: number, mat: THREE.Material) => b.cylinder(r, r, h, 0, y, 0, mat, 48);
    ring(2.76, .11, .23, m.wall);
    ring(2.54, .305, .16, m.light);
    b.add(profile([[2.23, .35], [2.2, .48], [2.27, .77], [2.4, .83], [2.4, .97], [2.08, .97], [2.08, .67]], 48), m.trim);
    ring(2.1, .821, .055, water);
    b.torus(2.38, .044, 0, .889, 0, m.gold, horizontal, 48);
    b.add(profile([[.75, .78], [.75, .94], [.45, 1.04], [.294, 1.39], [.41, 1.6], [1.16, 1.87], [1.18, 1.99], [1, 1.99], [.92, 1.85]], 32), m.light);
    ring(1.01, 1.91, .048, water);
    b.torus(1.17, .044, 0, 1.94, 0, m.gold, horizontal, 36);
    for (let i = 0; i < 12; i++) b.at(0, 0, i * circle / 12, () => {
      b.cylinder(.055, .11, .42, 0, 1.23, .33, m.trim, 6);
      b.cylinder(.062, .097, .18, 0, .632, 2.23, m.gold, 6, horizontal);
    });
    ring(.26, 2.038, .27, m.bronze);
    b.cylinder(.11, .33, .38, 0, 2.28, 0, m.gold, 12);
    b.sphere(.247, 0, 3.09, 0, m.gold);
    b.torus(.75, .049, 0, 3.09, 0, m.bronze, new THREE.Euler(.28, .18, .15), 36);
    b.torus(.67, .035, 0, 3.09, 0, m.gold, new THREE.Euler(.12, 1.26, .03), 36);
    b.torus(.79, .044, 0, 3.09, 0, m.gold, new THREE.Euler(1.21, .55, .2), 40);
    b.beam(vec(-.39, 2.31, .04), vec(.41, 3.91, -.04), .041, .041, m.bronze);
  }, 22);
  // Three nested strips approximate a circular plinth for the walker.
  for (const [w, d] of [[5.47, 2.23], [4.19, 4.19], [2.23, 5.47]]) block(-14, 9.25, w, d, 4);

  const needles = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, flatShading: true });
  function cypress(x: number, z: number) {
    const height = 6.68 + rng() * 2.53;
    box(2.56, .22, 2.56, x, 22.12, z, m.light);
    box(2.24, .83, 2.24, x, 22.59, z, m.wall);
    box(2.52, .19, 2.52, x, 23, z, m.trim);
    box(2.11, .08, 2.11, x, 23.079, z, m.dark);
    b.cylinder(.126, .24, 2.61, x, 24.3, z, m.dark, 8);
    block(x, z, 2.56, 2.56, height + 2);
    const segments = 26, rows = 28;
    const foliage = new THREE.SphereGeometry(1, segments, rows);
    const p = foliage.attributes.position, rgb: number[] = [];
    const lean = (rng() - .5) * .43;
    for (let i = 0; i < p.count; i++) {
      const column = i % (segments + 1);
      if (column && (column === segments || i < segments + 1 || i >= rows * (segments + 1))) {
        const start = i - column;
        p.setXYZ(i, p.getX(start), p.getY(start), p.getZ(start));
        rgb.push(rgb[3 * start], rgb[3 * start + 1], rgb[3 * start + 2]);
        continue;
      }
      const t = (p.getY(i) + 1) / 2;
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const variation = .86 + .18 * Math.sin(9 * a + 4.7 * t) + .3 * rng();
      const width = (.49 + 1.08 * (1 - t)) * variation;
      p.setXYZ(i, p.getX(i) * width + t * lean, t * height + .17 * (variation - 1), p.getZ(i) * width);
      const tint = new THREE.Color(0x1e352d).lerp(new THREE.Color(0x678052), Math.min(1, .39 * t + .49 * rng()));
      rgb.push(tint.r, tint.g, tint.b);
    }
    foliage.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    foliage.computeVertexNormals();
    b.add(foliage, needles, x, 23.64, z);
  }
  for (const side of [-1, 1]) {
    for (const z of [-8.5, 2.2, 13.4, 24.5]) cypress(-14 + side * 19.45, z);
    for (const z of [-5.1, 7.74, 20.12, 29.8]) lamp(-14 + side * 15.34, z);
    for (const z of [-3.2, 7.8, 19.1]) {
      const x = -14 + side * 19.01;
      box(.84, .155, 3.28, x, 22.47, z, m.light);
      box(.81, .051, 3.05, x, 22.375, z, m.trim);
      for (const t of [-1, 1]) box(.62, .37, .29, x, 22.19, z + t * 1.07, m.wall);
      block(x, z, .84, 3.28, .55);
    }
  }

  const group = new THREE.Group();
  group.name = 'Basilica close';
  b.flush(group);
  scene.add(group);
  return { surfaces, obstacles };
}
