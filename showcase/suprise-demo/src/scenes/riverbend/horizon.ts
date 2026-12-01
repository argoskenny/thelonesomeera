import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const asset = (file: string) => new URL('../assets/riverbend/horizon/' + file, document.baseURI).href;
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const up = vec(0, 1, 0);
const tau = Math.PI * 2;

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Cable stays, tower bracing and lamps share draw calls while retaining full 3D silhouettes.
class Structure {
  private groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  constructor(private scene: THREE.Scene) {}

  geometry(material: THREE.Material, geometry: THREE.BufferGeometry) {
    let group = this.groups.get(material);
    if (!group) {
      group = [];
      this.groups.set(material, group);
    }
    group.push(geometry);
  }

  box(material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.geometry(material, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  }

  strut(material: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, radius: number, top = radius, sides = 6) {
    const delta = b.clone().sub(a);
    const tube = new THREE.CylinderGeometry(top, radius, delta.length(), sides, 1, true);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, delta.normalize()));
    const mid = a.clone().lerp(b, .5);
    this.geometry(material, tube.translate(mid.x, mid.y, mid.z));
  }

  finish() {
    this.groups.forEach((items, material) => {
      const mesh = new THREE.Mesh(mergeGeometries(items), material);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      items.forEach(g => g.dispose());
    });
  }
}

function lambert(color: number) {
  return new THREE.MeshLambertMaterial({ color });
}

function oppositeShore(angle: number) {
  return 194 + 18 * Math.cos(angle + .2) - 27 * Math.sin(angle) +
    18 * Math.sin(2 * angle - .35) + 16 * Math.sin(3 * angle + .3);
}

function riverBank(scene: THREE.Scene, loader: THREE.TextureLoader) {
  const sections = 220;
  const pos: number[] = [], uv: number[] = [], color: number[] = [], triangles: number[] = [];
  const ramp = [
    [-1.8, -1.65, 0x5e5e48], [0, -.75, 0x817f67], [1.8, -.34, 0x7e8164],
    [4.4, .05, 0x737f57], [8, .64, 0x809252], [14, 1.15, 0x788653],
    [22, 1.48, 0x8e9971], [38, 2.08, 0x949779], [92, 1.8, 0x829070],
    [250, 1.1, 0x91917b],
  ];
  for (let i = 0; i <= sections; i++) {
    const a = i / sections * tau;
    ramp.forEach(([offset, h, shade], j) => {
      const r = oppositeShore(a) + offset;
      const edgeNoise = .28 * Math.sin(a * 29 + j * .32) + .22 * Math.sin(a * 51 + j);
      const x = Math.sin(a) * r, z = -Math.cos(a) * r;
      pos.push(x, h + edgeNoise * (j / ramp.length), z);
      uv.push(x / 9, z / 9);
      const clr = new THREE.Color(shade).multiplyScalar(.9 + .10 * Math.cos(a * 49 + j));
      color.push(clr.r, clr.g, clr.b);
      if (i && j) {
        const q = i * ramp.length + j;
        triangles.push(q - ramp.length - 1, q, q - 1, q - ramp.length - 1, q - ramp.length, q);
      }
    });
  }
  const land = new THREE.BufferGeometry();
  land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  land.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  land.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  land.setIndex(triangles);
  land.computeVertexNormals();
  const mesh = new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  scene.add(mesh);

  const treeMap = loader.load(new URL('../assets/hanami/promenade-copse.webp', document.baseURI).href);
  treeMap.colorSpace = THREE.SRGBColorSpace;
  const trees = new THREE.MeshLambertMaterial({ map: treeMap, alphaTest: .45, side: THREE.DoubleSide, color: 0xa4b19c });
  const random = randomSequence(2581), dummy = new THREE.Object3D();
  for (const slot of [1, 2, 3]) {
    const panel = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    const u = panel.attributes.uv;
    for (let j = 0; j < u.count; j++) u.setXY(j, (slot + .008 + u.getX(j) * .984) / 4, .506 + u.getY(j) * .488);
    const count = 430;
    const vegetation = new THREE.InstancedMesh(panel, trees, count * 2);
    for (let j = 0; j < count; j++) {
      const a = random() * tau;
      const r = oppositeShore(a) + 11 + 16 * random();
      const h = 1.45 + 4.1 * random();
      dummy.position.set(Math.sin(a) * r, .8, -Math.cos(a) * r);
      dummy.scale.set(h * (1.08 + .5 * random()), h, 1);
      const shade = new THREE.Color().setRGB(.72 + .21 * random(), .74 + .22 * random(), .66 + .28 * random());
      const turn = a + (random() - .5) * 1.15;
      for (let side = 0; side < 2; side++) {
        dummy.rotation.y = turn + Math.PI / 2 * side;
        dummy.updateMatrix();
        vegetation.setMatrixAt(j * 2 + side, dummy.matrix);
        vegetation.setColorAt(j * 2 + side, shade);
      }
    }
    scene.add(vegetation);
  }
}

// The panoramic image is cut at the mountain silhouette. Sloping base-to-crest strips
// put the hills at different depths, allowing the skyline to move in front of them.
function mountainRange(scene: THREE.Scene, loader: THREE.TextureLoader) {
  const map = loader.load(asset('basin-ridges.webp'));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.wrapS = THREE.MirroredRepeatWrapping;
  const points: number[] = [], tex: number[] = [], indices: number[] = [];
  const bands = [0, .18, .38, .58, .8, 1];
  const steps = 440;
  for (let i = 0; i <= steps; i++) {
    const a = tau * i / steps;
    const radius = 402 + 17 * Math.sin(a * 2 + .3) + 25 * Math.cos(a * 3 - .3);
    const azimuth = Math.atan2(Math.sin(a), Math.cos(a));
    const notch = Math.exp(-((azimuth + .205) ** 2) / .037);
    const amp = 73 + 11 * Math.cos(a * 2 - .9) + 7 * Math.sin(a * 5) -
      46 * notch + 8.2 * Math.sin(a * 13 - .7) + 5.7 * Math.cos(a * 27 + .7) +
      4.9 * Math.sin(a * 44 + .34);
    bands.forEach((t, j) => {
      const r = radius - (1 - t) * (80 + 15 * Math.sin(a * 11));
      points.push(Math.sin(a) * r, -2.4 + amp * t, -Math.cos(a) * r);
      tex.push(i / steps * 6 + .29, t);
      if (i && j) {
        const q = i * bands.length + j;
        indices.push(q - bands.length - 1, q, q - 1, q - bands.length - 1, q - bands.length, q);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  g.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({ map, alphaTest: .34, fog: false, toneMapped: false, side: THREE.DoubleSide });
  scene.add(new THREE.Mesh(g, material));
}

function city(scene: THREE.Scene, loader: THREE.TextureLoader, structures: Structure) {
  const blocks: THREE.BufferGeometry[] = [];
  const random = randomSequence(189320);
  const atlas = loader.load(asset('taipei-facades.webp'));
  atlas.anisotropy = 6;
  atlas.colorSpace = THREE.SRGBColorSpace;
  const rooftop = lambert(0xaaaaa2), rooftopShade = lambert(0x888c88);
  const roofTanks = lambert(0xa6aca7);
  function building(x: number, z: number, width: number, height: number, depth: number, angle: number, slot: number) {
    const base = 1.15;
    const geom = new THREE.BoxGeometry(width, height, depth);
    const coords = geom.attributes.uv;
    for (let i = 0; i < coords.count; i++) {
      const horizontal = (i >= 16 || i < 8);
      const span = Math.min(1, Math.max(.31, width / 14.5));
      // Keep UV edges within the photographed facade and outside the neighbouring tile.
      const u = (slot % 4 + .018 + coords.getX(i) * .964 * (horizontal ? span : .85)) / 4;
      const v = (1 - Math.floor(slot / 4) + .014 + coords.getY(i) * .972 * Math.min(1, Math.max(.32, height / 15))) / 2;
      coords.setXY(i, u, v);
    }
    geom.rotateY(angle).translate(x, base + height / 2, z);
    const normal = geom.attributes.normal, colors: number[] = [];
    const tint = new THREE.Color([0xfff8eb,0xe4e7e2,0xe7f0e9,0xffffff,0xf4d8cb,0xe5e7ea,0xf6eadc,0xe6ded8][slot]);
    for (let i = 0; i < normal.count; i++) {
      const light = .86 + normal.getX(i)*.095 + normal.getZ(i)*.065;
      colors.push(tint.r*light,tint.g*light,tint.b*light);
    }
    geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    blocks.push(geom);
    const roof = new THREE.BoxGeometry(width + .12, .27, depth + .13);
    structures.geometry(rooftop, roof.rotateY(angle).translate(x, base + height, z));
    if (height > 7) {
      const lean = new THREE.BoxGeometry(width * (.28 + random() * .25), .62 + random() * .82, depth * .55);
      const bx = x + (random() - .5) * width * .3;
      structures.geometry(rooftopShade, lean.rotateY(angle).translate(bx, base + height + .52, z));
      if (random() < .34) {
        const bx2 = x + (random() - .5) * width * .65;
        structures.geometry(roofTanks, new THREE.CylinderGeometry(.37, .37, .88, 8).translate(bx2, base + height + .67, z + depth * .26));
      }
    }
  }
  for (let layer = 0; layer < 2; layer++) {
    let a = -.72;
    while (a < tau - .72) {
      const coastal = oppositeShore(a);
      const setBack = layer * 24 + 34 + 10 * random();
      const r = coastal + setBack;
      const cluster = .53 + .34 * Math.sin(a * 10 + .38) + .16 * Math.sin(a * 27 - .6);
      const width = 3.3 + random() ** 1.55 * 12.3;
      const height = 2.8 + (2 + 12.5 * Math.max(.02, cluster) + (layer ? 3.2 : 0)) * random() ** .8;
      building(Math.sin(a) * r, -Math.cos(a) * r, width, height, 4.1 + random() * 6.3, -a + (random() - .5) * .28, Math.floor(random() * 8));
      a += (width + 1 + random() * (layer ? 9 : 5.4)) / r;
    }
  }
  // Some apartment clusters are set back from the lower waterfront factories.
  for (const [x,w,h,d,slot] of [
    [-66,6.7,11,6.2,4],[-58,3.8,14,5.3,1],[-38,6,10,7,6],[-32,4.2,12.8,5,4],
    [-17,5,9.6,6,2],[-4,6.1,8.4,6.5,4],[12,6.8,13.6,6.2,6],[21,4.9,15.7,5.1,3],
    [39,6.6,14.8,6.6,4],[46.8,4.3,13.9,7,6],[62,9.6,13.5,5.2,0],
    [79,5.8,11.5,7,2],[92,5.5,16.2,5.7,6],[110,9.4,16.7,7.2,0],
    [123,6.3,15.1,6.4,4],[141,4.8,19,4.7,3],[149,7.4,17.2,5.8,6],
  ]) {
    const azimuth = Math.atan2(x, 225);
    const r = oppositeShore(azimuth) + 31;
    building(x, -Math.sqrt(r*r-x*x), w, h, d, (random()-.5)*.2, slot);
  }
  const facade = new THREE.MeshBasicMaterial({ map: atlas, vertexColors:true });
  facade.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = diffuseColor.rgb * .84 + vec3(.115,.12,.123);');
  };
  scene.add(new THREE.Mesh(mergeGeometries(blocks), facade));
  blocks.forEach(g => g.dispose());

  // Distinctive waterfront flue with red service bands and a tapered cap.
  const x = -28, z = -218;
  const chimney = lambert(0xbfc1ba), red = lambert(0x976b60);
  structures.strut(chimney, vec(x, 1.3, z), vec(x, 14.25, z), .69, .47, 12);
  for (const h of [9.6, 12.6]) structures.strut(red, vec(x, h, z), vec(x, h + .62, z), .64, .63, 12);
  structures.strut(rooftopShade, vec(x, 14.2, z), vec(x, 15.2, z), .4, .18, 10);
}

function cableBridge(scene: THREE.Scene, structure: Structure) {
  const z = -155, deck = 2.75;
  const asphalt = lambert(0x70716d), aged = lambert(0xa09e91), side = lambert(0x898a7f);
  const edge = lambert(0xbbbbb1), gold = lambert(0xe1c58c), inset = lambert(0xb8a584);
  gold.emissive.setHex(0x6c593c);
  gold.emissiveIntensity = .49;
  const steel = lambert(0x8b9091);
  structure.box(aged, 6, deck - .3, z, 446, .66, 4.9);
  structure.box(asphalt, 6, deck + .04, z, 446, .08, 4.8);
  for (const flank of [-1, 1]) {
    structure.box(side, 6, deck - .20, z + flank * 2.43, 446, .42, .1);
    structure.box(edge, 6, deck + .15, z + flank * 2.37, 446, .3, .18);
    structure.box(steel, 6, deck + .59, z + flank * 2.36, 446, .07, .08);
    for (let x = -212; x < 230; x += 4.5) structure.box(steel, x, deck + .39, z + flank * 2.36, .055, .42, .06);
  }
  // Split box girders carry the approach spans; the center spans are supported by the stay fans.
  for (const dz of [-1.35, 1.35]) structure.box(side, 6, deck - .59, z + dz, 445, .62, .54);
  for (const x of [-207, -184, -161, -138, -115, -92, -69, 66, 89, 112, 135, 158, 181, 204, 226]) {
    structure.box(aged, x, deck - .78, z, 1.4, .46, 4.25);
    structure.box(side, x, .35, z, .83, 3.1, 2.32);
    structure.box(aged, x, -.55, z, 1.46, .78, 3.14);
  }

  const wirePositions: number[] = [];
  for (const x of [-25, 18]) {
    structure.box(aged, x, -.55, z, 3.4, .72, 6.6);
    structure.box(gold, x, 1.17, z, 1.48, 3.33, 5.6);
    for (const flank of [-1, 1]) {
      const towerX = x + flank * .52, towerZ = z + flank * 2.62;
      const top = 16.72 + flank * .22;
      structure.box(gold, towerX, (top + 1.2) / 2, towerZ, .85, top - 1.2, .84);
      structure.box(inset, towerX - .025, 8.15, towerZ + flank * .426, .19, 2.5, .016);
      structure.box(gold, towerX, top - .09, towerZ, .92, .19, .9);
      structure.box(aged, towerX, 1.78, towerZ, 1.06, .8, 1.02);
      for (let n = 1; n <= 12; n++) {
        const t = n / 12;
        for (const direction of [-1, 1]) {
          const start = vec(towerX + direction * .39, top - .65 - (1 - t) * 3.53, towerZ);
          const length = 3.4 + 17.85 * t;
          const anchor = vec(x + length * direction, deck + .35, z + flank * 2.26);
          wirePositions.push(start.x, start.y, start.z, anchor.x, anchor.y, anchor.z);
        }
      }
    }
    structure.strut(gold, vec(x - .5, 6.8, z - 2.65), vec(x + .5, 7.02, z + 2.65), .29, .29, 8);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(wirePositions, 3));
  const cables = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8c9c4, transparent: true, opacity: .33, depthWrite: false }));
  scene.add(cables);

  for (let x = -205; x <= 218; x += 10) {
    structure.strut(steel, vec(x, deck + .22, z - 2.18), vec(x, deck + 2.1, z - 2.18), .045, .03);
    structure.strut(steel, vec(x, deck + 2.09, z - 2.18), vec(x, deck + 2.23, z - 1.67), .03, .025);
    structure.box(edge, x, deck + 2.23, z - 1.64, .09, .06, .22);
  }
}

function transmissionTower(scene: THREE.Scene, structures: Structure) {
  const zinc = lambert(0x98978d), ochre = lambert(0xac9882), rust = lambert(0x927762);
  const steel = lambert(0x646966), foot = lambert(0x827f72), concrete = lambert(0xaaa592);
  const ceramic = lambert(0x637774);
  const tiers = [[1.0,3.08],[3.95,2.66],[6.8,2.14],[9.52,1.78],[12.5,1.43],[15.12,1.14],[17.45,.90],[20.55,.72],[23.02,.48],[25.2,.28]];
  const lines: number[] = [];
  function pylon(x: number, z: number, y: number, scale: number) {
    const p = (dx: number, h: number, dz: number) => vec(x + dx * scale, y + h * scale, z + dz * scale);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        structures.box(concrete, x + sx * 3.03 * scale, y + .46 * scale, z + sz * 3.03 * scale, .82 * scale, 1.08 * scale, .82 * scale);
        for (let j = 1; j < tiers.length; j++) {
          const [h, r] = tiers[j - 1], [h2, r2] = tiers[j];
          structures.strut(j < 5 ? ochre : zinc, p(r * sx, h, r * sz), p(r2 * sx, h2, r2 * sz), .087 * scale, .060 * scale, 4);
          for (const face of [0, 1]) {
            // Each upright owns one half-bay of diagonal and one horizontal edge.
            const otherHalf = face ? p(0, (h + h2) / 2, sz * (r + r2) / 2) : p(sx * (r + r2) / 2, (h + h2) / 2, 0);
            structures.strut((j + sz) % 3 === 0 ? rust : zinc, p(sx * r, h, sz * r), otherHalf, .042 * scale, .036 * scale, 4);
            structures.strut(zinc, otherHalf, p(sx * r2, h2, sz * r2), .038 * scale, .036 * scale, 4);
          }
          if (sz === 1) structures.strut(zinc, p(sx * r, h, -r), p(sx * r, h, r), .056 * scale, .053 * scale, 4);
          if (sx === 1) structures.strut(ochre, p(-r, h, sz * r), p(r, h, sz * r), .057 * scale, .053 * scale, 4);
        }
      }
    }
    // Narrow center maintenance ladder with staggered rungs and weathered crossarms.
    for (const s of [-1,1]) structures.strut(rust, p(s * .24, .9, .02), p(s * .24, 24.9, .02), .041 * scale);
    for (let h = 1.3; h <= 24.8; h += .43) structures.strut(zinc, p(-.24,h,.02), p(.24,h,.02), .025 * scale);
    for (const [h, w] of [[16.75,3.24],[20.05,3.71],[23.36,2.6]]) {
      for (const flank of [-1,1]) {
        for (const side of [-1,1]) {
          structures.strut(zinc, p(flank * .72, h, side * .67), p(flank * w, h, 0), .077 * scale, .041 * scale, 4);
          structures.strut(ochre, p(flank * .64, h + .97, side * .70), p(flank * w, h, 0), .056 * scale, .036 * scale, 4);
        }
        const dx = flank * (w - .16);
        structures.strut(steel, p(dx, h, 0), p(dx, h - .87, 0), .050 * scale);
        for (let k = 0; k < 5; k++) structures.strut(ceramic, p(dx, h - .20 - k * .11, 0), p(dx, h - .15 - k * .11, 0), .15 * scale, .082 * scale, 8);
      }
    }
  }

  const x = -11.25, z = -51;
  structures.box(foot, x, -.08, z, 7.8, 1.82, 7.4);
  structures.box(concrete, x, .83, z, 8.09, .32, 7.71);
  structures.box(foot, x - 4.24, -.48, z, 2.4, .72, 3.5);
  pylon(x, z, .92, 1);
  const back = vec(-63, 5.72, 66), front = vec(-102, 5.72, -164);
  pylon(back.x, back.z, back.y, .90);
  pylon(front.x, front.z, front.y, .88);

  for (const [h, w] of [[16.75,3.24],[20.05,3.71],[23.36,2.6]]) {
    for (const flank of [-1,1]) {
      const start = vec(x + flank * (w - .16), .92 + h - .87, z);
      for (const endBase of [front, back]) {
        const s = endBase === front ? .88 : .90;
        const end = vec(endBase.x + flank * (w - .16)*s, endBase.y + (h - .87)*s, endBase.z);
        let last = start;
        for (let j = 1; j <= 28; j++) {
          const t = j / 28;
          const next = start.clone().lerp(end,t);
          next.y -= 4 * t * (1 - t) * 3.2;
          lines.push(last.x,last.y,last.z,next.x,next.y,next.z);
          last = next;
        }
      }
    }
  }
  const lineGeom = new THREE.BufferGeometry();
  lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(lines,3));
  scene.add(new THREE.LineSegments(lineGeom,new THREE.LineBasicMaterial({ color:0x626767, transparent: true, opacity: .36, depthWrite:false })));
}

export function buildHorizon(scene: THREE.Scene): void {
  const loader = new THREE.TextureLoader();
  // Kloofendal Overcast (CC0), the Hanami sky, and cloud detail from the supplied photograph.
  const sky = loader.load(asset('basin-sky.webp'));
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky;
  scene.backgroundRotation.y = 1.26;
  const structures = new Structure(scene);
  riverBank(scene,loader);
  mountainRange(scene,loader);
  city(scene,loader,structures);
  cableBridge(scene,structures);
  transmissionTower(scene,structures);
  structures.finish();
}
