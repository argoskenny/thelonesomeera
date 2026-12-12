import * as THREE from 'three';
import { GeometryBatch, vec } from '../../shared/geometry';
import type { Palette } from './materials';

const turn = Math.PI / 2;
const axis = new THREE.Euler(turn, 0, 0);
const front = new THREE.Euler();
const xy = (x: number, y: number) => new THREE.Vector2(x, y);

// Two circular arcs, each centred on the opposite jamb. Keeping the same
// construction for glass, archivolts and mullions avoids seams at the crown.
function lancet(r: number, sill: number, spring: number, n: number) {
  const points = [xy(r, sill)];
  for (let i = 0; i <= 2 * n; i++) {
    const a = Math.min(i, 2 * n - i) * Math.PI / (3 * n);
    points.push(xy((i <= n ? r : -r) * (2 * Math.cos(a) - 1), spring + 2 * r * Math.sin(a)));
  }
  points.push(xy(-r, sill));
  return points;
}

// One enamel roundel per stone light. The lead cames remain opaque even
// when the windows face away from the sun.
function roundel(glass: Palette['glass']) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size - .5, v = (y + .5) / size - .5;
    const r = Math.hypot(u, v), a = Math.atan2(v, u);
    const spoke = r * Math.abs(Math.sin(4 * a));
    const petal = .191 + .093 * Math.abs(Math.sin(4 * a));
    const lattice = Math.min(Math.abs(Math.sin((u + v) * 4 * Math.PI)), Math.abs(Math.sin((u - v) * 4 * Math.PI)));
    let tint = 0x254c73;
    if (r < .34) {
      tint = r < .067 ? 0x9b4b35 : r > .309 ? 0xb48240 : r > petal ? 0x2a6879 : 0x345c93;
      if (spoke < .012 || Math.abs(r - petal) < .009 || Math.abs(r - .31) < .008 || Math.abs(r - .067) < .008) tint = 0x101720;
    } else if (r < .358 || lattice < .12) tint = 0x121622;
    const gain = .9 + .12 * Math.sin(230 * r + Math.sin(17 * a)) + .06 * Math.sin(x * 59 + y * 23);
    pixels.set([(tint >> 16) * gain, ((tint >> 8) & 255) * gain, (tint & 255) * gain, 255], 4 * (y * size + x));
  }
  const tile = new THREE.DataTexture(pixels, size, size);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = THREE.LinearFilter;
  tile.minFilter = THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.colorSpace = THREE.SRGBColorSpace;
  tile.needsUpdate = true;
  const mat = glass.clone();
  mat.color.set(0x94a4c2);
  mat.map = mat.emissiveMap = tile;
  mat.emissive.set(0xffffff);
  mat.emissiveIntensity = .21;
  return mat;
}

export function buildBasilica(scene: THREE.Scene, m: Palette) {
  const b = new GeometryBatch(true);
  const box = b.box.bind(b);
  const sides = [-1, 1];
  const enamel = roundel(m.glass);

  function relief(points: THREE.Vector2[], depth: number, z: number, mat: THREE.Material) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth, bevelEnabled: false });
    g.userData.metricUV = true;
    b.add(g, mat, 0, 0, z);
  }
  function arch(r: number, w: number, bottom: number, spring: number, z: number, d: number, mat: THREE.Material, n = 6) {
    relief([...lancet(r + w, bottom, spring, n), ...lancet(r, bottom, spring, n).reverse()], d, z, mat);
  }
  function pane(r: number, bottom: number, spring: number, z: number, mat = enamel) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(lancet(r, bottom, spring, 10)));
    const p = g.attributes.position, uv = g.attributes.uv;
    const columns = Math.max(1, Math.round(r * 2 / 1.75));
    const height = (spring - bottom) / Math.max(1, Math.round((spring - bottom) / 1.6));
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, columns * (.5 + p.getX(i) / (2 * r)), (p.getY(i) - bottom) / height);
    }
    b.add(g, mat, 0, 0, z);
  }

  // Pierced stone wheel, with a ring of cusped lights around the central eye.
  function rose(y: number, z: number, r: number, petals: number) {
    b.cylinder(r, r, .09, 0, y, z, enamel, 32, axis);
    b.torus(r, .072 * r, 0, y, z + .07, m.light, front, 32);
    b.torus(r * .89, .032 * r, 0, y, z + .07, m.gold, front, 28);
    b.torus(.275 * r, .045 * r, 0, y, z + .08, m.trim, front, 16);
    const step = 2 * Math.PI / petals;
    for (let j = 0; j < petals; j++) {
      const a = j * step, dx = Math.cos(a), dy = Math.sin(a);
      b.torus(.63 * r * Math.sin(step / 2), .031 * r, .63 * r * dx, y + .63 * r * dy, z + .085, m.light, front, 10);
      const joint = (t: number) => vec(t * r * Math.cos(a + step / 2), y + t * r * Math.sin(a + step / 2), z + .08);
      b.beam(joint(.26), joint(.91), r * .043, .084, m.trim);
    }
    b.cylinder(.13 * r, .18 * r, .15, 0, y, z + .1, m.gold, 8, axis);
  }

  function pinnacle(x: number, y: number, z: number, r: number) {
    const ring = (a: number, c: number, lo: number, hi: number, mat: THREE.Material) =>
      b.cylinder(a * r, c * r, (hi - lo) * r, x, y + (lo + hi) * r / 2, z, mat, 8);
    ring(1.14, 1.24, 0, .31, m.trim);
    ring(.68, .86, .31, 2.46, m.wall);
    for (let j = 0; j < 8; j++) {
      const angle = j * Math.PI / 4;
      b.cylinder(.105 * r, .14 * r, 2.2 * r, x + .79 * r * Math.sin(angle), y + 1.4 * r, z + .79 * r * Math.cos(angle), m.light, 5);
    }
    ring(1, .86, 2.42, 2.8, m.light);
    ring(.76, 1.09, 2.8, 3.45, m.slate);
    ring(.065, .76, 3.45, 6.2, m.roof);
    ring(.23, .055, 6.05, 6.33, m.gold);
    ring(0, .23, 6.33, 7.42, m.gold);
  }

  // Deep front portals. The jambs and spandrels project from a recessed wall
  // so the sun casts a real shadow down the steps of the moulding.
  function portal() {
    const sill = 22, spring = 41.55;
    const rim = lancet(4.77, sill, spring, 12);
    relief([xy(-6.2, sill), xy(-6.2, 51.3), xy(6.2, 51.3), xy(6.2, sill), ...rim], 1.32, -1.27, m.stone);
    pane(3.63, sill, spring, -1.14, m.shadow);
    pane(3.56, 30.3, spring, -.94);
    arch(3.51, .18, sill, spring, -1.18, .68, m.trim, 12);
    arch(3.68, .12, sill, spring, -.62, .29, m.gold, 12);
    arch(3.79, .48, sill, spring, -1.2, .91, m.wall, 12);
    arch(3.91, .23, sill, spring, -.31, .45, m.light, 12);
    arch(4.21, .6, sill, spring, -1.28, 1.57, m.trim, 12);
    arch(4.39, .16, sill, spring, .26, .26, m.light, 12);
    arch(4.75, .17, sill, spring, .03, .31, m.light, 12);
    for (const s of sides) {
      for (const [offset, z, radius] of [[3.65, -.44, .12], [4.16, -.01, .17], [4.63, .33, .22]]) {
        b.cylinder(radius, radius * 1.08, 19.2, s * offset, 31.94, z, m.light, 10);
        b.cylinder(radius * 1.6, radius, .47, s * offset, 41.35, z, m.trim, 8);
        b.cylinder(radius * 1.32, radius * 1.65, .87, s * offset, 22.44, z, m.trim, 8);
      }
      for (let j = 1; j < 10; j++) {
        const a = j * Math.PI / 30;
        box(.37, .066, .32, s * 4.68 * (2 * Math.cos(a) - 1), spring + 9.36 * Math.sin(a), .36, m.trim, 0, new THREE.Euler(0, 0, s * a));
      }
      box(1.6, .28, 1.37, s * 4.28, 41.68, -.052, m.light);
      box(1.73, .25, 1.58, s * 4.28, 22.2, -.04, m.light);
    }

    // Embossed bronze leaves below a cusped tympanum.
    box(7.1, 8.15, .26, 0, 26.08, -.93, m.stone);
    for (let i = -1; i <= 1; i++) {
      b.at(2.17 * i, 0, 0, () => {
        pane(.98, sill, 26.04, -.77, m.bronze);
        arch(.97, .14, sill, 26.04, -.81, .56, m.light);
        arch(.88, .095, sill, 26.04, -.77, .32, m.gold);
        for (const side of sides) {
          const x = .43 * side;
          for (let j = 0; j < 4; j++) {
            box(.8, .88, .12, x, 22.51 + j, -.69, m.dark);
            box(.62, .72, .13, x, 22.51 + j, -.63, m.bronze);
            box(.19, .19, .07, x, 22.51 + j, -.53, m.gold, 0, new THREE.Euler(0, 0, Math.PI / 4));
          }
          b.torus(.1, .025, .18 * side, 23.4, -.45, m.gold, front, 10);
        }
        b.torus(.38, .076, 0, 26.61, -.52, m.trim, front, 14);
        b.cylinder(.19, .27, .22, 0, 26.61, -.51, m.gold, 8, axis);
      });
    }
    for (let i = -4; i <= 4; i++) {
      b.at(i * .74, 0, 0, () => {
        pane(.29, 28.29, 29.07, -.76, m.shadow);
        arch(.3, .08, 28.29, 29.07, -.78, .23, m.trim, 3);
      });
    }
    for (const y of [28.01, 30.12]) {
      box(7.29, .37, 1, 0, y, -.57, m.trim);
      box(7.33, .12, 1.13, 0, y + .16, -.54, m.light);
    }
    for (let i = 0; i < 4; i++) {
      b.at((i - 1.5) * 1.73, 0, 0, () => {
        arch(.755, .112, 30.35, 40.57, -.95, .48, m.light);
        box(.055, 10.28, .095, 0, 35.5, -.87, m.bronze);
      });
    }
    for (let j = 1; j < 7; j++) box(7.1, .074, .105, 0, 30.38 + j * 1.52, -.86, m.bronze);
    rose(43.79, -.77, 1.99, 12);
    for (const s of sides) b.torus(.45, .114, s * 2.56, 42.51, -.58, m.trim, front, 14);
    b.torus(.39, .1, 0, 46.33, -.57, m.trim, front, 14);
    box(.42, .58, .54, 0, 49.73, .43, m.trim, 0, new THREE.Euler(0, 0, Math.PI / 4));
    for (let k = -7; k <= 7; k++) box(.32, .56, .53, k * .8, 50.81, .253, m.trim);
    box(12.4, .37, .91, 0, 51.14, .25, m.light);
    box(12.4, .17, 1.2, 0, 51.44, .25, m.trim);
  }

  function pediment(height: number) {
    const low = 51.48;
    relief([xy(-6.1, low), xy(6.1, low), xy(0, low + height)], .81, -.8, m.stone);
    for (const s of sides) {
      const a = vec(s * 6.12, low, .08), c = vec(0, low + height, .08);
      b.beam(a, c, .46, .78, m.light);
      b.beam(a.clone().add(vec(0, .27, 0)), c.clone().add(vec(0, .27, 0)), .12, .63, m.gold);
      for (let j = 1; j < 6; j++) {
        const p = a.clone().lerp(c, j / 6);
        b.cylinder(.035, .22, .77, p.x, p.y + .53, p.z, m.trim, 6);
      }
    }
    pinnacle(0, low + height, .04, .33);
    rose(low + .365 * height, .09, height * .29, 8);
  }

  function windowBay(width: number, sill: number, spring: number) {
    pane(width, sill, spring, .035);
    arch(width, .18, sill, spring, .01, .31, m.light);
    box(width * 2 + .64, .23, .56, 0, sill, .18, m.trim);
    box(.13, spring - sill + .46, .19, 0, (sill + spring) * .5 + .23, .152, m.trim);
    b.torus(.36 * width, .066, 0, spring + .61 * width, .16, m.light, front, 12);
    for (let y = sill + 1.6; y < spring; y += 1.6) box(2 * width, .08, .12, 0, y, .11, m.bronze);
  }

  function facade() {
    for (const x of [-12.4, 0, 12.4]) b.at(x, 0, 0, () => {
      portal();
      pediment(x ? 4.17 : 6.03);
    });
    for (const x of [-18.6, -6.2, 6.2, 18.6]) {
      box(1.84, 31, 2.88, x, 37.5, .16, m.stone);
      box(1.2, 31.42, .75, x, 37.71, 1.5, m.trim);
      for (const s of sides) box(.2, 30, .48, x + s * .56, 37.36, 1.85, m.light);
      for (const y of [22.62, 28, 30.15, 41.66, 50.79, 53]) {
        box(2.06, .44, 3.37, x, y, .39, m.trim);
        box(2.34, .16, 3.56, x, y + .24, .39, m.light);
      }
      pinnacle(x, 53.25, .68, Math.abs(x) > 10 ? 1.32 : 1.11);
    }
  }

  function flyingButtress(z: number) {
    // Local X points away from the nave. An arched intrados keeps daylight
    // visible between the raking stone rib and the sloping lead aisle roof.
    b.at(0, z, 0, () => {
      box(1.5, 19, 1.42, 17, 31.5, 0, m.stone);
      for (const y of [22.48, 25, 35.3, 39.45, 41]) box(2.04, .36, 1.69, 17, y, 0, m.light);
      box(.86, 17.22, .96, 17.72, 30.61, 0, m.trim);
      box(.8, 10.4, .83, 6.99, 45.27, 0, m.trim);
      const points = [xy(6.9, 47.98), xy(17, 40.68), xy(17, 38.87)];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        points.push(xy(16.3 - 9.25 * t, 38.87 + 7.14 * t - 8.4 * Math.pow(t, 2) * (1 - t)));
      }
      relief(points, .96, -.48, m.stone);
      b.beam(vec(6.96, 48.16, 0), vec(17, 40.93, 0), .3, 1.33, m.light);
      pinnacle(17, 41.06, 0, .83);
      pinnacle(6.91, 50.31, 0, .52);
    });
  }

  function crossing() {
    const ring = (r: number, y: number, h: number, mat: THREE.Material, n = 32) =>
      b.cylinder(r, r, h, 0, y, 0, mat, n);
    ring(9.42, 54.43, 9.35, m.stone, 16);
    ring(9.68, 53.88, .42, m.light);
    ring(9.8, 58.79, .62, m.trim);
    ring(10.04, 59.24, .28, m.light);
    ring(9.83, 59.49, .24, m.gold);
    for (let j = 0; j < 16; j++) {
      b.at(0, 0, (j + .5) * Math.PI / 8, () => b.at(0, 9.24, 0, () => {
        windowBay(.87, 54.33, 56.4);
        box(.43, 4.46, .68, 1.8, 56.3, .21, m.trim);
      }));
    }
    // The same profile generates both the lead skin and the raised seam ribs.
    const dome = Array.from({ length: 15 }, (_, i) => {
      const a = i / 14 * 1.425;
      return xy(Math.cos(a) * 9.57, 59.59 + Math.sin(a) * 10.34);
    });
    const shell = new THREE.LatheGeometry(dome, 64);
    const uv = shell.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 4);
    b.add(shell, m.roof);
    for (let j = 0; j < 32; j++) {
      const a = j * Math.PI / 16;
      const path = dome.map(p => vec(p.x * Math.sin(a), p.y, p.x * Math.cos(a)));
      b.tube(path, j % 2 ? .036 : .142, j % 2 ? m.bronze : m.gold, 14);
    }
    ring(1.87, 69.79, .41, m.trim, 16);
    ring(1.61, 70.1, .17, m.gold, 16);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4;
      b.cylinder(.128, .16, 2.09, Math.sin(a) * 1.28, 71.21, Math.cos(a) * 1.28, m.light, 8);
    }
    ring(1.57, 72.31, .25, m.gold, 16);
    b.add(new THREE.SphereGeometry(1.48, 20, 8, 0, 2 * Math.PI, 0, turn), m.roof, 0, 72.45, 0);
    b.cylinder(.085, .33, 1.72, 0, 74.59, 0, m.gold, 10);
    b.cylinder(0, .19, 1.7, 0, 76.14, 0, m.gold, 8);
  }

  function gableRoof(y: number, rise: number, r: number, length: number, offset = 0) {
    for (const s of sides) {
      const angle = -s * Math.atan2(rise, r);
      const rotation = new THREE.Euler(0, 0, angle);
      box(Math.hypot(rise, r), .32, length, s * (r / 2 + offset), y + rise / 2, 0, m.slate, 0, rotation);
      for (let z = -length / 2 + .65; z < length / 2; z += 1.35) {
        box(Math.hypot(rise, r), .085, .085, s * (r / 2 + offset), y + rise / 2 + .21, z, m.bronze, 0, rotation);
      }
    }
    if (!offset) box(.37, .44, length, 0, y + rise, 0, m.gold);
  }

  b.at(-14, -17.8, 0, () => {
    box(39, 26.98, 47.5, 0, 8.49, -23.75, m.wall);
    for (const y of [1, 10, 19.6, 21.5]) box(40.3, .78, 49.9, 0, y, -23.25, m.trim);
    box(40.56, .29, 50.12, 0, 21.855, -23.25, m.light);
    box(13.6, 28.3, 46.1, 0, 36.15, -24.25, m.stone);
    box(37.2, 29.4, 5.3, 0, 36.7, -3.85, m.stone);
    box(37.33, .28, 5.42, 0, 51.53, -3.87, m.slate);
    facade();

    box(33.4, 15.32, 40.38, 0, 29.66, -26.71, m.stone);
    for (const y of [22.42, 24.5, 37.2]) box(34.1, .4, 40.6, 0, y, -26.72, m.light);
    b.at(0, -26.62, 0, () => gableRoof(37.41, 4.68, 10.37, 40.62, 6.76));
    b.at(0, -24.1, 0, () => gableRoof(50.37, 6.9, 7.12, 46.18));
    b.at(0, -25, turn, () => gableRoof(50.36, 6.48, 6.77, 37.46));
    for (const z of [-47.53, -1.71]) {
      relief([xy(-6.86, 50.2), xy(0, 57.19), xy(6.86, 50.2)], .81, z, m.stone);
    }
    for (const s of sides) {
      b.at(18.6 * s, -3.85, s * turn, () => {
        windowBay(1.36, 25.12, 35.7);
        windowBay(1.36, 40.1, 47.62);
      });
      b.at(0, 0, s < 0 ? Math.PI : 0, () => {
        for (const z of [-6.8, -12.75, -18.7, -31.3, -36.5, -41.7, -46.9]) flyingButtress(s * z);
      });
      for (const z of [-9.73, -15.7, -33.9, -39.1, -44.3]) {
        b.at(s * 16.7, z, s * turn, () => windowBay(1.71, 25.12, 33.26));
        b.at(s * 6.8, z, s * turn, () => windowBay(1.52, 42.7, 46.51));
      }
      box(11.42, 29.35, 12.4, s * 11.86, 36.675, -25, m.stone);
      for (const t of sides) {
        for (const x of [10.3, 14.89]) {
          b.at(s * x, -25 + t * 6.2, t > 0 ? 0 : Math.PI, () => windowBay(1.54, 41.21, 46.77));
        }
        box(10.74, .42, .52, s * 12.2, 49.92, -25 + t * 6.2, m.trim);
      }
      b.at(s * 18.77, -25, s * turn, () => {
        relief([xy(-6.36, 50.41), xy(0, 56.73), xy(6.36, 50.41)], .86, -1.47, m.stone);
        portal();
        pediment(5.23);
      });
      for (const z of [-18.95, -31.05]) {
        box(1.48, 29.65, 1.03, s * 18.69, 36.825, z, m.trim);
        pinnacle(s * 18.69, 51.61, z, .8);
      }
      b.at(s * 11.79, -46.9, Math.PI, () => {
        for (const x of [-2.3, 2.3]) b.at(x, 0, 0, () => windowBay(1.48, 25.12, 33.26));
      });
      box(1.2, 29.8, 1.68, 6.4 * s, 36.9, -47.92, m.trim);
      pinnacle(6.4 * s, 51.76, -47.92, .85);
      // Back gable closes the sloping aisle vault.
      relief([xy(s * 6.8, 37.26), xy(s * 6.8, 42.14), xy(s * 16.7, 37.26)], .48, -46.88, m.stone);
    }
    b.at(0, -48.44, Math.PI, () => { portal(); pediment(5.81); });
    b.at(0, -25, 0, crossing);
  });
  const cathedral = new THREE.Group();
  cathedral.name = 'Rose basilica';
  b.flush(cathedral);
  scene.add(cathedral);
}
