import * as THREE from 'three';
import { loadPhoto } from './photos.js';
import { buildingForLot, buildings } from './building-catalog.js';
import { roadFeatureAt, ROAD_SEGMENT } from './levels.js';

// Each photographic elevation is split into rooms, fascia and shop interior.
// Their depths differ in the world, so there is parallax under the arcades.
const elevations = {
  day: { levels: [0, 225, 451, 690], counter: 787 },
  city: { levels: [0, 255, 511, 767], counter: 847 },
  night: { levels: [0, 220, 452, 714], counter: 832 },
};
const signIDs = new Map(buildings.map((p, i) => [p.id, i]));
const materials = new Map();
function surface(name) {
  if (!materials.has(name)) {
    const halo = name === 'glow';
    let map;
    if (halo) map = surface('signs').map;
    else if (typeof document !== 'undefined') {
      map = loadPhoto('facades-' + name);
      map.anisotropy = 8;
    }
    const m = new THREE.MeshBasicMaterial({
      map: map ?? null,
      side: THREE.DoubleSide,
      vertexColors: true,
      toneMapped: false,
      transparent: halo,
      depthWrite: !halo,
      blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending,
      fog: !halo,
    });
    m.name = 'facades-' + name;
    if (halo) m.forceSinglePass = true;
    materials.set(name, m);
  }
  return materials.get(name);
}

export function disposeFacades() {
  for (const [name, mat] of materials) {
    if (name !== 'glow') mat.map?.dispose();
    mat.dispose();
  }
  materials.clear();
}

// Photo coordinates are in pixels from top left. Sign atlas contains 60 district
// signs in catalog order, 12 storefronts and 8 small architectural materials.
function photo(col, start, end, left = 3, right = 381) {
  return [(384 * col + left) / 1536, 1 - end / 1024, (384 * col + right) / 1536, 1 - start / 1024];
}
function tile(id) {
  const x = (id % 16) * 96,
    y = Math.floor(id / 16) * 384;
  return [(x + 4) / 1536, 1 - (y + (id === 76 ? 92 : 380)) / 1920, (x + 92) / 1536, 1 - (y + 4) / 1920];
}
const white = tile(72),
  steel = tile(77),
  ceramic = tile(74);
const color = new THREE.Color();
class Strip {
  p = [];
  c = [];
  t = [];
  i = [];
  quad(a, b, c, d, region, paint, light, top = light) {
    const [u, v, s, t] = region,
      i = this.p.length / 3;
    this.p.push(...a, ...b, ...c, ...d);
    this.t.push(u, v, s, v, s, t, u, t);
    color.set(paint);
    for (const w of [light, light, top, top]) this.c.push(color.r * w, color.g * w, color.b * w);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  face(x, y, z, w, h, reg, paint, light, top) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      a = b + h;
    this.quad([l, b, z], [r, b, z], [r, a, z], [l, a, z], reg, paint, light, top);
  }
  wall(x, y, z, w, h, reg, paint, light, top) {
    const l = z - w / 2,
      r = z + w / 2,
      b = y - h / 2,
      a = b + h;
    this.quad([x, b, l], [x, b, r], [x, a, r], [x, a, l], reg, paint, light, top);
  }
  box(x, y, z, w, h, l, paint, light, reg = white) {
    const x1 = x - w / 2,
      x2 = x + w / 2,
      z1 = z - l / 2,
      z2 = z + l / 2,
      a = y + h / 2,
      b = y - h / 2;
    this.face(x, y, z2, w, h, reg, paint, light * 0.62, light * 0.76);
    this.face(x, y, z1, w, h, reg, paint, light * 0.45);
    for (const dx of [x1, x2]) this.wall(dx, y, z, l, h, reg, paint, light * 0.8, light);
    this.quad([x1, b, z2], [x2, b, z2], [x2, b, z1], [x1, b, z1], white, paint, light * 0.29);
    this.quad([x1, a, z2], [x2, a, z2], [x2, a, z1], [x1, a, z1], white, paint, light * 1.2);
  }
  mesh(name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, surface(name));
    if (name === 'glow') m.renderOrder = 4;
    return m;
  }
}

// Thin luminous blade signs facing approaching riders. Unlike the shop frontage,
// these are close to square-on to the camera even in a narrow portrait view.
function sign(b, glow, s, x, y, z, w, h, id, light, lit) {
  const mid = x - s * (w * 0.5 + 0.47);
  for (const dy of [-0.35, 0.35])
    b.box(x - 0.32 * s, y + h * dy, z, 0.84, 0.075, 0.074, 0x827c71, light, steel);
  b.box(mid, y, z, w + 0.06, h + 0.08, 0.19, 0x6c655d, light, steel);
  b.face(mid, y, z + 0.105, w, h, tile(id), 0xfff8ea, lit ? 1.46 : 0.91, lit ? 1.24 : 0.83);
  if (lit) glow.face(mid, y, z + 0.12, w * 3, h * 1.45, tile(76), 0xff9553, 0.024);
}

// The same lettering can be read on the horizontal fascia. Keep every
// character upright on both sides of the road, including three-character signs.
function letterStore(b, x, z, span, id, light) {
  const count = buildings[id].sign.length;
  const left = (id % 16) * 96,
    top = Math.floor(id / 16) * 384 + 32;
  const step = span / count;
  for (let i = 0; i < count; ++i) {
    const y = top + (320 * i) / count;
    const uv = [(left + 6) / 1536, 1 - (y + 320 / count) / 1920, (left + 90) / 1536, 1 - y / 1920];
    const middle = z + (i + 0.5 - count / 2) * step;
    b.wall(x, 3.69, middle, step, 1.14, uv, 0xfff9ea, light, light * 0.88);
  }
}

function tank(b, x, y, z, tint, light) {
  const [left, bottom, right, top] = tile(73);
  const point = (angle, rise) => [x + Math.sin(angle) * 0.72, y + rise, z + Math.cos(angle) * 0.72];
  for (let k = 0; k < 12; ++k) {
    const a = (k * Math.PI) / 6,
      c = ((k + 1) * Math.PI) / 6;
    const uv = [left + (k * (right - left)) / 12, bottom, left + ((k + 1) * (right - left)) / 12, top];
    b.quad(point(a, 0), point(c, 0), point(c, 1.56), point(a, 1.56), uv, tint, light * 0.77, light);
  }
  b.box(x, y - 0.07, z, 1.43, 0.14, 1.43, 0x605f57, light);
  b.box(x, y + 1.59, z, 0.42, 0.1, 0.42, 0x85867f, light);
}

function lantern(b, glow, x, y, z) {
  b.box(x, y + 0.28, z, 0.025, 0.26, 0.025, 0x29201a, 1);
  b.box(x, y - 0.3, z, 0.045, 0.18, 0.045, 0xd43219, 1);
  const rings = [
    [-0.23, 0.085],
    [-0.16, 0.16],
    [0, 0.191],
    [0.16, 0.16],
    [0.23, 0.085],
  ];
  for (let i = 1; i < rings.length; i++) {
    const [a, ra] = rings[i - 1],
      [c, rc] = rings[i];
    b.quad(
      [x - ra, y + a, z],
      [x + ra, y + a, z],
      [x + rc, y + c, z],
      [x - rc, y + c, z],
      tile(75),
      0xffffff,
      2.2,
    );
    b.quad(
      [x, y + a, z - ra],
      [x, y + a, z + ra],
      [x, y + c, z + rc],
      [x, y + c, z - rc],
      tile(75),
      0xffffff,
      2.2,
    );
  }
  glow.face(x, y, z + 0.09, 1.36, 1.4, tile(76), 0xff6a19, 0.24);
}

export function buildFacades(index, level, theme = level.theme) {
  const group = new THREE.Group();
  group.name = 'Taiwan street frontages';
  group.userData.buildings = [];
  group.userData.parking = [];
  group.userData.shops = [];
  const strips = {
    day: new Strip(),
    city: new Strip(),
    night: new Strip(),
    signs: new Strip(),
    glow: new Strip(),
  };
  const b = strips.signs,
    glow = strips.glow;
  const road = roadFeatureAt(index * ROAD_SEGMENT, level);
  const gap = road === 'intersection' ? 7.84 : road === 'alley' ? 3.18 : 0;
  const edge = level.roadHalfWidth;
  const market = theme === 'night',
    dark = market || theme === 'gridlock' || theme === 'menu';
  const lit = dark || theme === 'hell' || theme === 'rain';
  const ambient = dark ? 0.25 : theme === 'rain' ? 0.57 : theme === 'hell' ? 0.67 : 0.92;
  const urban = theme === 'rush' || theme === 'rain' || theme === 'gridlock';
  let seed = ((index + 17) * 4711 + level.id * 2179) >>> 0;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (n) => Math.floor(rand() * n);
  const ranges = gap
    ? [
        [24, gap],
        [-gap, -24],
      ]
    : [[24, -24]];
  for (const side of [-1, 1]) {
    let ordinal = 0;
    const skyTint = dark
      ? 0xb1dbff
      : theme === 'rain'
        ? 0xc0dcf9
        : theme === 'hell'
          ? side < 0
            ? 0xffbf91
            : 0xd7daef
          : theme === 'morning'
            ? side < 0
              ? 0xffedcf
              : 0xd5e6ff
            : 0xf0f8ff;
    const daylight = ambient * (side > 0 && !lit ? 0.83 : 1);
    for (const [near, far] of ranges) {
      const units = Math.max(2, Math.round((near - far) / (urban ? 8.3 : 6.65)));
      const span = (near - far) / units;
      for (let j = 0; j < units; j++) {
        const plan = buildingForLot(theme, index, side, ordinal++);
        if (plan) group.userData.buildings.push(plan.id);
        const z = near - (j + 0.5) * span;
        const corner = gap && j === 0 && near < 0;
        const office =
          plan?.form === 'tower' ||
          plan?.form === 'civic' ||
          rand() < (market ? 0.07 : urban ? 0.63 : theme === 'hell' ? 0.42 : 0.16);
        const exposure = daylight * (0.84 + 0.28 * rand());
        const front = edge + 2.12 + 0.48 * rand(),
          x = side * front;
        const recessed = front + 1.34 + rand() * 0.46;
        // Choose sheltered bays between the pillars, leaving the footway and junction open.
        if (
          !market &&
          !corner &&
          (j + side + index * 3 + 2) % 4 === 1 &&
          !(road === 'stop' && Math.abs(z) < 6)
        ) {
          group.userData.parking.push({ x: side * (recessed - 1.02), z });
        }
        const column = Math.abs(index * 7 + ordinal + 3 * side + 10) % 4;
        const floorH = office ? 3.43 : 2.82 + 0.38 * rand();
        const count = Math.max(2, plan?.floors || (office ? 4 + pick(4) : 2 + pick(3)));
        const wallName = dark && !office ? 'night' : office ? 'city' : 'day';
        const opening = theme === 'morning' && index === 0 && ordinal === 6;
        const shopName = opening
          ? 'day'
          : dark && !office
            ? 'night'
            : office || rand() < 0.22
              ? 'city'
              : 'day';
        const shopCol = opening ? (side > 0 ? 0 : 2) : (column + (side < 0 ? 1 : 2) + index) & 3;
        const shopID = (shopName === 'city' ? 64 : shopName === 'night' ? 68 : 60) + shopCol;
        const custom = !opening && plan && (index + ordinal + side * 2) % 3 !== 0;
        const shutter = !opening && !market && !office && (index * 9 + ordinal + side) % 7 === 0;
        group.userData.shops.push({
          x,
          z,
          span,
          open: !shutter && lit,
          warm: shopName === 'night' || shopCol === 2,
        });
        const store = strips[shopName],
          wall = strips[wallName];
        const fascia = elevations[shopName],
          wallRows = elevations[wallName].levels;
        const top = 4.23 + count * floorH;
        const depth = 8.08 + rand() * 2;
        const tileLight = wallName === 'night' ? 0.77 : exposure;
        const plaster = [0xe1d9c9, 0xb5b4ad, 0xe6d6c8, 0xb2b9b7][column];
        // Recess the open shop. Ceramic pillars support a projecting floor above,
        // leaving the first two metres of the footway free for passing pedestrians.
        if (shutter)
          b.wall(
            side * recessed,
            1.635,
            z,
            side * span,
            3.09,
            tile(78),
            0x83978f,
            exposure * 0.44,
            exposure * 0.25,
          );
        else
          store.wall(
            side * recessed,
            1.635,
            z,
            side * span,
            3.09,
            photo(shopCol, fascia.counter, 1022),
            0xffffff,
            shopName === 'night' ? 0.87 : 0.57,
            shopName === 'night' ? 1.04 : 0.51,
          );
        b.box(side * (front + 1.1), 3.13, z, 2.43, 0.24, span, plaster, exposure);
        for (const end of [-1, 1]) {
          const zz = z + (span / 2 - 0.105) * end;
          b.box(x + 0.18 * side, 1.53, zz, 0.36, 3.05, 0.205, plaster, exposure * 0.89, ceramic);
          b.box(x + 0.18 * side, 0.32, zz, 0.398, 0.55, 0.219, 0x687177, exposure, ceramic);
          b.box(side * (recessed + 0.02), 1.52, zz, 0.5, 3.06, 0.22, plaster, exposure * 0.55, ceramic);
        }
        b.box(x - 0.035 * side, 3.69, z, 0.38, 1.21, span - 0.03, 0x777674, exposure, steel);
        if (custom)
          letterStore(
            b,
            x - 0.24 * side,
            z,
            side * (span - 0.068),
            signIDs.get(plan.id),
            lit && !shutter ? 1.19 : exposure,
          );
        else
          store.wall(
            x - 0.24 * side,
            3.69,
            z,
            side * (span - 0.068),
            1.13,
            photo(shopCol, fascia.levels[3] + 1, fascia.counter - 2),
            0xffffff,
            lit ? 1.04 : exposure,
          );
        b.box(x + 0.48 * side, 2.974, z, 0.07, 0.056, span * 0.64, 0xffecd0, lit ? 2.3 : 1);
        if (lit) glow.wall(x - 0.28 * side, 3.59, z, span * 1.3, 2.9, tile(76), 0xff9752, 0.048);
        // Repeat complete storeys only, wrapping the width of the corner
        // so cross streets and the sides of shorter buildings remain enclosed.
        for (let floor = 0; floor < count; floor++) {
          const row = 2 - (floor % 3);
          const room = photo(column, wallRows[row] + 1, wallRows[row + 1] - 1);
          const bottom = 4.23 + floorH * floor,
            y = bottom + floorH / 2;
          const light = tileLight * (floor ? 1 : 0.92);
          wall.wall(x, y, z, side * span, floorH, room, skyTint, light, light * 0.94);
          wall.face(
            x + (depth * side) / 2,
            y,
            z + span / 2 - 0.008,
            depth,
            floorH,
            room,
            skyTint,
            light * 0.72,
            light * 0.61,
          );
          if (!office || column === 2) {
            b.box(
              x - side * 0.107,
              bottom + floorH * 0.83,
              z,
              0.27,
              0.049,
              span * 0.96,
              column === 1 ? 0x538783 : 0xc1beb0,
              exposure,
              steel,
            );
            // Air conditioners with a grille, side vents and mounting brackets.
            if (floor < 4 && (floor % 3 !== 1 || dark)) {
              const acZ = z + side * span * (column === 0 || (column === 1 && !floor) ? -0.36 : 0.36);
              const acY = bottom + floorH * 0.337;
              b.box(x - 0.21 * side, acY, acZ, 0.43, 0.65, 1.04, 0xe7e3d9, exposure, tile(78));
              const ac =
                wallName === 'night'
                  ? photo(2, 577, 640, 270, 343)
                  : office
                    ? photo(2, 670, 735, 282, 357)
                    : photo(3, 594, 642, 307, 366);
              wall.wall(x - side * 0.439, acY, acZ, side * 1.05, 0.65, ac, 0xffffff, light);
              b.box(x - 0.22 * side, acY - 0.365, acZ, 0.48, 0.06, 1.04, 0x53514e, exposure);
            }
          } else {
            b.box(x, bottom, z, 0.26, 0.12, span, 0x999b9b, exposure, steel);
          }
        }
        b.box(
          x - 0.08 * side,
          (4.2 + top) / 2,
          z + span * 0.48,
          0.105,
          top - 4.19,
          0.09,
          0xa29e96,
          exposure,
          steel,
        );
        b.box(x + 0.12 * side, top + 0.06, z, 0.61, 0.23, span, plaster, exposure);
        if (rand() > 0.39) {
          b.box(x + side * 2.3, top + 0.8, z - 1.1, 3.48, 1.72, span * 0.5, plaster, exposure, tile(78));
          b.box(x + side * 2.3, top + 1.72, z - 1.1, 3.77, 0.15, span * 0.55, 0x5d6c71, exposure);
          tank(b, x + side * 1.57, top + 1.84, z - 0.6, skyTint, exposure);
        }
        if (corner) {
          const end = near - 0.012;
          for (let d = 0; d < 4; ++d) {
            const xx = x + side * (depth / 2 + d * depth);
            const col = (shopCol + d + 1) % 4;
            store.face(
              xx,
              2.13,
              end,
              depth,
              4.24,
              photo(col, fascia.levels[3], 1022),
              0xffecd8,
              lit ? 0.96 : exposure * 0.77,
            );
            if (d)
              wall.face(
                xx,
                8.79,
                end,
                depth,
                9.08,
                photo(col, 2, wallRows[3]),
                skyTint,
                tileLight * 0.72,
              );
          }
        }
        if (opening || plan || rand() > 0.53) {
          const width = 0.91 + rand() * 0.54,
            height = width * (3.05 + rand() * 0.92);
          const bottom = 3.78 + rand() * 1.56;
          sign(
            b,
            glow,
            side,
            x,
            bottom + height * 0.5,
            z + span * 0.36,
            width,
            height,
            custom ? signIDs.get(plan.id) : shopID,
            exposure,
            lit && !shutter,
          );
        }
        if (!office && (market || plan?.facade === 'striped' || rand() < 0.32)) {
          const outer = x - side * 1.29,
            a = z - 0.46 * span,
            c = z + 0.46 * span;
          const cloth = market ? white : tile(79);
          const tint = market ? [0xbe3220, 0x396561, 0x9a1914, 0x282a30][shopCol] : 0xf7eedb;
          const light = market ? 0.76 : exposure;
          b.quad(
            [outer, 2.66, a],
            [outer, 2.66, c],
            [x, 3.08, c],
            [x, 3.08, a],
            cloth,
            tint,
            light * 0.69,
            light,
          );
          b.wall(outer, 2.57, z, span * 0.92, 0.18, cloth, tint, light * 0.85);
          for (const zz of [a, c]) b.box(x - 0.59 * side, 2.66, zz, 1.35, 0.046, 0.042, 0x81847b, light);
        }
        if (market && shopName === 'night') {
          const stall = side * (front + 0.41);
          b.box(stall, 0.72, z, 1.15, 1.07, span * 0.77, 0xc3b7aa, 0.71, tile(78));
          store.wall(
            stall - 0.59 * side,
            0.82,
            z,
            side * span * 0.76,
            0.85,
            photo(shopCol, 942, 1022),
            0xffffff,
            0.82,
          );
          b.box(stall, 1.24, z, 1.26, 0.08, span * 0.79, 0xb68763, 0.87, steel);
          for (const k of [-1, 0, 1]) lantern(b, glow, x - side * 1.095, 2.23, z + k * span * 0.315);
        }
      }
    }
  }
  for (const [name, strip] of Object.entries(strips)) if (strip.i.length) group.add(strip.mesh(name));
  return group;
}
