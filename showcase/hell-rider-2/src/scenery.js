import * as THREE from 'three';
import { Batch, rngFrom, signTile, SHOPS, atlasTile } from './scenery-art.js';
import { roadFeatureAt } from './levels.js';
import { buildingForLot } from './building-catalog.js';
import { assembleBuilding } from './building-parts.js';

const themes = {
  menu: {
    road: '#35354d',
    kerb: '#6e6179',
    walk: '#56485e',
    wall: ['#55465b', '#50465a', '#66515d', '#37475a', '#57435a'],
    window: ['#faab81', '#cc86ac', '#5d688b', '#7cbac0', '#442f51'],
    sky: ['#171c42', '#735a82', '#f3ab9a'],
    fog: '#686280',
    fogNear: 49,
    fogFar: 180,
    roof: '#303650',
    line: '#bf9e68',
    wet: true,
  },
  morning: {
    road: '#686575',
    kerb: '#d9c5ad',
    walk: '#ba9f8d',
    wall: ['#e3bc9f', '#cac6aa', '#d3ab91', '#b9cac1', '#e5c69b'],
    window: ['#a2d0d1', '#63858d', '#b8cdcc', '#d6c7ab'],
    sky: ['#5cafcd', '#f7d6b3', '#ffe7bd'],
    fog: '#d9c8be',
    fogNear: 69,
    fogFar: 225,
    roof: '#827574',
    line: '#e4bd70',
  },
  rush: {
    road: '#575d68',
    kerb: '#b7c4c3',
    walk: '#9babad',
    wall: ['#b7cad3', '#b3b6c4', '#b4c9bc', '#cec6b7', '#88a5ac'],
    window: ['#78b3c1', '#bbd3d7', '#729497', '#587b8d'],
    sky: ['#4384b2', '#acd8df', '#f3e0c3'],
    fog: '#c2d3d6',
    fogNear: 65,
    fogFar: 227,
    roof: '#677785',
    line: '#e9c16a',
  },
  night: {
    road: '#35394c',
    kerb: '#988093',
    walk: '#705b69',
    wall: ['#654c64', '#505566', '#7d5665', '#55546d', '#7e6572'],
    window: ['#f4ae83', '#bd89b6', '#72b6c1', '#f3c793', '#4b526e'],
    sky: ['#172145', '#675983', '#e2a39e'],
    fog: '#746486',
    fogNear: 53,
    fogFar: 174,
    roof: '#42415b',
    line: '#d0a163',
    wet: true,
  },
  rain: {
    road: '#465461',
    kerb: '#95a7a7',
    walk: '#7a9296',
    wall: ['#919ea4', '#94b1b4', '#a4a4aa', '#86979f', '#9c9f98'],
    window: ['#698f9c', '#f8d497', '#bad5cc', '#59818c'],
    sky: ['#354b68', '#8098a3', '#b3b7b6'],
    fog: '#849aa6',
    fogNear: 39,
    fogFar: 133,
    roof: '#687d89',
    line: '#d7b16c',
    wet: true,
  },
  gridlock: {
    road: '#393747',
    kerb: '#97808a',
    walk: '#716777',
    wall: ['#705f66', '#535665', '#785e68', '#62586b', '#677078'],
    window: ['#ffd18a', '#e68b63', '#84b9c1', '#bba4cf', '#5d6472'],
    sky: ['#172340', '#695174', '#e29070'],
    fog: '#786679',
    fogNear: 58,
    fogFar: 184,
    roof: '#4a4657',
    line: '#e6ae62',
  },
  hell: {
    road: '#5b5260',
    kerb: '#ad9397',
    walk: '#9d7e82',
    wall: ['#b58b88', '#aa8c98', '#997c83', '#b29c89', '#a8a29c'],
    window: ['#ecb695', '#8c9eb3', '#788a9a', '#ead29f'],
    sky: ['#414363', '#e28d80', '#ffbe89'],
    fog: '#bd8886',
    fogNear: 65,
    fogFar: 193,
    roof: '#695e72',
    line: '#dfae67',
  },
};
export function palette(theme) {
  return themes[theme] || themes.morning;
}
const isAfterDark = (theme) => ['menu', 'night', 'gridlock'].includes(theme);
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function venue(b, glow, side, z, span, edge, theme, r, shop, mode, variant) {
  const p = palette(theme),
    night = isAfterDark(theme),
    office = mode === 'office',
    industry = mode === 'depot';
  const front = edge + 2.1 + (r() - 0.5) * 0.45,
    depth = 5 + r() * 3,
    height = office ? 11 + r() * 12 : industry ? 5 + r() * 3 : 5.3 + r() * 5.2;
  const x = side * (front + depth / 2),
    fx = side * front,
    w = span - 0.18,
    wall = pick(p.wall, r),
    trim = night ? '#806879' : p.kerb;
  const dark = night ? '#303244' : '#647177';
  const cube = (xx, y, d, ww, h, l, col, t) => b.box(side * xx, y, z + d, ww, h, l, col, t);
  // Recessed shops beneath cantilevered upper floors make an actual walkable-looking arcade.
  cube(front + depth / 2 + 1, 1.49, 0, depth - 1.9, 2.9, w, wall, atlasTile.tile);
  cube(front + depth / 2, (height + 3.06) / 2, 0, depth, height - 3.06, w, wall, atlasTile.tile);
  cube(front + depth / 2, 3.11, 0, depth + 0.2, 0.25, w + 0.15, trim);
  cube(front + depth / 2, height - 0.05, 0, depth + 0.2, 0.28, w + 0.14, trim);
  cube(front + depth / 2, height + 0.18, 0, depth - 0.4, 0.26, w - 0.5, p.roof);
  for (const k of [-1, 1]) {
    cube(front + 0.2, 1.5, k * (w / 2 - 0.2), 0.39, 3, 0.37, trim);
    cube(front + 0.2, 0.36, k * (w / 2 - 0.2), 0.5, 0.7, 0.48, dark);
  }
  const cols = Math.max(2, Math.floor(w / (office ? 2.3 : 2.5 + (variant % 4) * 0.42))),
    floors = Math.max(1, Math.floor((height - 3.3) / 2.1));
  for (let j = 0; j < floors; j++) {
    const y = 4.3 + (j * (height - 3.45)) / floors;
    cube(front - 0.07, y - 0.65, 0, 0.13, 0.13, w, trim);
    for (let i = 0; i < cols; i++) {
      const d = ((i + 0.5 - cols / 2) * (w - 0.45)) / cols,
        ww = (w / cols) * 0.7;
      const clr = pick(p.window, r);
      cube(front - 0.055, y, d, 0.09, 1.14, ww + 0.14, dark);
      b.side(
        side,
        fx - side * 0.11,
        y,
        z + d,
        ww,
        1.0,
        clr,
        office ? atlasTile.white : atlasTile.window,
      );
      if (night && r() > 0.47)
        b.side(side, fx - side * 0.12, y + 0.03, z + d + 0.09, ww * 0.66, 0.75, clr);
      if (office || i % 2 === 0) cube(front - 0.13, y, d, 0.13, 1.06, 0.07, dark);
      if (!office && r() > 0.64) {
        cube(front - 0.2, y - 0.53, d + 0.12, 0.37, 0.37, 0.63, night ? '#9a899b' : '#c6bcb2');
        for (let l = 0; l < 3; l++)
          cube(front - 0.4, y - 0.53 + l * 0.07, d + 0.12, 0.035, 0.035, 0.43, dark);
      }
      if (!office && !industry && (i + j + variant) % 4 === 0) {
        cube(front - 0.37, y - 0.62, d, 0.68, 0.13, ww + 0.25, trim);
        cube(front - 0.66, y - 0.32, d, 0.1, 0.11, ww + 0.22, dark);
        for (let l = 0; l < 5; l++)
          cube(front - 0.65, y - 0.45, d + ((l - 2) * ww) / 5, 0.05, 0.35, 0.044, dark);
      }
    }
  }
  if (variant % 4 === 0 || office) {
    cube(front + 0.18, height + 0.53, 0, 0.29, 0.61, w - 0.25, trim);
    for (const d of [-w * 0.35, 0, w * 0.35])
      cube(front + 0.16, height + 0.69, d, 0.39, 0.92, 0.27, wall);
    if (office) {
      for (let c = 0; c <= cols; c++)
        cube(
          front - 0.084,
          (height + 3.4) / 2,
          ((c - cols / 2) * (w - 0.12)) / cols,
          0.17,
          height - 3.4,
          0.16,
          trim,
        );
      cube(front + 1, height + 0.91, 0.12, 1.78, 1.09, 2.61, p.roof);
    }
  } else if (variant % 4 === 3) {
    cube(
      front + 2.3,
      height + 0.87,
      w * 0.19,
      2.77,
      1.47,
      w * 0.32,
      night ? '#53616c' : '#91a4a0',
      atlasTile.shutter,
    );
    cube(front + 2.2, height + 1.66, w * 0.19, 3.05, 0.13, w * 0.36, night ? '#787586' : '#a3ada4');
  }
  // A stepped tank, corrugated lean-to or rooftop machine changes the silhouette.
  if (!industry && r() > 0.27) {
    const tx = front + 1 + r() * depth * 0.5,
      d = (r() - 0.5) * w * 0.63;
    cube(tx, height + 0.52, d, 0.82, 0.68, 0.84, dark);
    cube(tx, height + 1.15, d, 1.32, 1.12, 1.21, night ? '#777587' : '#b7c0bb');
    cube(tx, height + 1.73, d, 1.01, 0.12, 0.95, trim);
    for (const y of [0.75, 1.16, 1.54])
      cube(tx, height + y, d, 1.36, 0.075, 1.25, night ? '#aaa0a8' : '#d2cfbc');
  } else {
    cube(front + depth / 2, height + 0.46, -0.4, 2, 0.74, w * 0.4, p.roof);
  }
  if (variant % 3 === 1 && !office) {
    // Shuttered balconies on older apartments, with planter troughs and hanging washing.
    const bay = w * 0.41,
      pos = w * 0.21;
    cube(front - 0.39, 3.66, pos, 0.85, 0.16, bay, trim);
    cube(front - 0.73, 3.98, pos, 0.1, 0.52, bay, wall);
    for (const k of [-1, 1]) cube(front - 0.38, 3.98, pos + k * (bay / 2 - 0.1), 0.67, 0.51, 0.12, wall);
    cube(front - 0.71, 4.26, pos, 0.22, 0.11, bay + 0.13, trim);
    for (let k = 0; k < 3; k++)
      cube(front - 0.68, 4.45, pos + (k - 1) * 0.29, 0.25, 0.29, 0.27, night ? '#52695d' : '#668a65');
  }
  const shopDepth = front + 1.91;
  for (let k = 0; k < 2; k++) {
    const d = (k - 0.5) * w * 0.45;
    b.side(
      side,
      side * (shopDepth - 0.02),
      1.31,
      z + d,
      w * 0.4,
      2.1,
      night ? (k ? '#efbf9c' : '#a9ded2') : '#fff7df',
      (variant + k) % 4 === 1 ? atlasTile.shutter : atlasTile.glass,
    );
  }
  cube(front - 0.14, 2.99, 0, 0.42, 0.7, w * 0.91, SHOPS[shop][4]);
  b.side(side, side * (front - 0.36), 3.01, z, w * 0.87, 0.6, '#fff8ed', signTile(shop, 1));
  // Shop canopy panels and a thin scalloped valance are visible from the street.
  const accent = SHOPS[shop][3],
    valance = night ? '#b6a0a3' : '#f1e0c3',
    panels = 9;
  for (let k = 0; k < panels; k++) {
    const d = ((k + 0.5 - panels / 2) * w) / panels;
    const c = k % 2 ? accent : valance;
    cube(front - 0.39, 2.52, d, 1.02, 0.16, w / panels + 0.01, c);
    cube(front - 0.86, 2.39, d, 0.11, 0.23, w / panels + 0.01, c);
  }
  // Perpendicular signs always present a legible face to oncoming traffic.
  const tall = variant % 3 !== 1,
    signW = tall ? 1.12 : 1.48,
    signH = tall ? 3.8 : 1.79;
  const signX = side * (front - 1.08),
    signY = (tall ? 5.3 : 4.47) + (variant % 3) * 0.22,
    signZ = z - w * 0.38;
  for (const off of [-0.3, 0.3])
    cube(front - 0.57, signY + off * signH, -w * 0.38, 1.03, 0.1, 0.1, dark);
  b.box(signX, signY, signZ, signW + 0.13, signH + 0.13, 0.27, night ? '#343147' : '#685752');
  b.box(signX, signY, signZ - 0.115, signW + 0.025, signH + 0.024, 0.075, accent);
  b.front(signX, signY, signZ - 0.158, signW, signH, '#ffffff', signTile(shop, tall ? 0 : 2));
  if (!night && side === 1) {
    const verge = edge - 0.09,
      len = w - 0.18,
      reach = clamp(height * 0.29 + 0.81, 2, 4.1);
    const shadow =
      theme === 'morning'
        ? '#636070'
        : theme === 'rush'
          ? '#535b65'
          : theme === 'rain'
            ? '#424e5c'
            : '#524953';
    b.quad(
      [verge - reach, -0.024, z - len / 2 - 1.78],
      [verge, -0.024, z - len / 2],
      [verge, -0.024, z + len / 2],
      [verge - reach, -0.024, z + len / 2 - 1.78],
      shadow,
      atlasTile.asphalt,
    );
  }
  if (night || theme === 'rain') {
    const wetColors = night
      ? ['#766052', '#76475d', '#456765', '#455d77', '#77506b']
      : ['#777a75', '#757480', '#647c7d', '#607787', '#767481'];
    const reflection = wetColors[shop % 5],
      rr = rngFrom(Math.round((z + 51) * 341 + shop));
    for (let k = 0; k < 30; k++) {
      const off = rr();
      b.top(
        side * (edge - 0.35 - off * 2),
        0.015,
        z - w * 0.38 + (rr() - 0.5) * (1.14 + off * 4.1),
        0.065 + rr() * 0.43,
        0.04 + rr() * 0.13,
        reflection,
      );
    }
  }
  if (night) {
    glow.front(signX, signY, signZ - 0.168, signW * 1.58, signH * 1.14, accent, 56);
    glow.side(side, side * (front - 0.375), 3.01, z, w * 0.94, 1.04, accent, 56);
    cube(front - 0.9, 2.3, 0, 0.1, 0.05, w * 0.92, accent);
    for (let i = 0; i < 4; i++)
      b.front(
        signX - signW * 0.5 + 0.035,
        signY - signH * 0.37 + i * signH * 0.24,
        signZ - 0.161,
        0.046,
        0.055,
        '#fff6d2',
      );
  }
  if (industry) {
    b.side(side, side * (shopDepth - 0.046), 1.39, z, w * 0.68, 2.13, '#b8bfba', atlasTile.shutter);
    cube(front + 1.03, 0.48, w * 0.29, 0.86, 0.63, 0.91, '#a98967');
    cube(front + 1.04, 0.83, w * 0.3, 0.56, 0.11, 0.95, '#c5a87c');
    for (const k of [-1, 1]) cube(front + 0.99, 0.48, w * 0.29 + k * 0.33, 0.9, 0.65, 0.036, '#b8a380');
  } else if (theme === 'morning' && shop === 0) {
    cube(front + 0.57, 0.71, 0.72, 0.72, 1.04, 2.04, '#9a8f85');
    cube(front + 0.56, 1.27, 0.72, 0.83, 0.13, 2.16, '#d5d1b8');
    for (let k = 0; k < 3; k++) {
      cube(front + 0.52, 1.41, 0.22 + k * 0.35, 0.3, 0.22, 0.3, '#ceab7b');
      cube(front + 0.52, 1.54, 0.22 + k * 0.35, 0.32, 0.08, 0.32, '#e3c696');
    }
    cube(front + 0.57, 1.47, 1.39, 0.34, 0.29, 0.28, '#b7c6b5');
  } else if (variant % 4 === 2) {
    // A glass refrigerator shows its shelves, coloured bottles and a lit header.
    const d = w * 0.31,
      xx = front + 0.73;
    cube(xx, 0.92, d, 0.7, 1.62, 0.8, night ? '#c3b0b7' : '#ded7c3');
    cube(xx - 0.36, 0.91, d, 0.07, 1.23, 0.67, '#526a75');
    for (let j = 0; j < 3; j++) {
      cube(xx - 0.41, 0.54 + j * 0.31, d, 0.075, 0.035, 0.62, '#c4cbbe');
      for (let k = 0; k < 4; k++)
        cube(
          xx - 0.408,
          0.64 + j * 0.31,
          d + (k - 1.5) * 0.127,
          0.035,
          0.15,
          0.082,
          [accent, '#f0bc69', '#96c29a', '#e1c8a9'][(j + k) % 4],
        );
    }
    cube(xx - 0.377, 1.62, d, 0.086, 0.15, 0.71, accent);
  } else if (variant % 4 === 3) {
    const xx = front + 0.58,
      d = w * 0.32;
    cube(xx, 0.35, d, 0.53, 0.41, 0.53, '#a67157');
    cube(xx, 0.59, d, 0.59, 0.12, 0.58, '#c49271');
    for (const [dx, dy, dz, sz] of [
      [0, 0.93, 0, 0.59],
      [0.18, 1.15, 0.03, 0.38],
      [-0.22, 1.13, 0.1, 0.43],
      [0.05, 1.32, -0.05, 0.37],
    ]) {
      cube(
        xx + dx,
        dy,
        d + dz,
        sz,
        sz * 0.77,
        sz * 0.75,
        night ? '#4d776c' : dy > 1 ? '#70986e' : '#557e64',
      );
    }
  }
  if (theme === 'night' || mode === 'market' || (theme === 'menu' && variant % 3 === 0)) {
    const sx = front - 1.1,
      d = 0.5 + w * 0.15;
    cube(sx, 0.68, d, 0.78, 0.8, 1.9, '#a47868');
    cube(sx, 1.14, d, 1.09, 0.16, 2.2, '#ded4ae');
    for (const f of [-0.8, 0.8]) cube(sx, 1.69, d + f, 0.065, 1.08, 0.065, '#a7a8aa');
    cube(sx, 2.22, d, 1.28, 0.2, 2.24, accent);
    for (let i = 0; i < 4; i++)
      cube(sx, 1.3, d - 0.61 + 0.38 * i, 0.36, 0.18, 0.22, i % 2 ? '#f1a548' : '#bc6f45');
    if (variant % 3 !== 1) {
      const person = sx + 0.68,
        shirt = ['#b08894', '#648c8f', '#b79d73'][variant % 3];
      cube(person, 0.61, d, 0.29, 0.75, 0.23, '#434657');
      cube(person, 1.12, d, 0.34, 0.46, 0.23, shirt);
      cube(person, 1.43, d, 0.23, 0.14, 0.18, '#b98f77');
      cube(person, 1.55, d, 0.24, 0.23, 0.24, '#c99878');
      cube(person, 1.71, d, 0.25, 0.1, 0.24, '#564954');
      for (const a of [-1, 1]) cube(person - 0.02, 1.05, d + a * 0.16, 0.091, 0.27, 0.085, shirt);
    }
    for (let k = 0; k < 3; k++) {
      const q = z + d + (k - 1) * 0.67;
      b.box(side * (sx - 0.49), 1.9, q, 0.25, 0.34, 0.25, '#f36e58');
      b.box(side * (sx - 0.49), 1.68, q, 0.08, 0.12, 0.09, '#f9c06b');
    }
  } else if (variant % 3 === 0) {
    cube(front - 0.67, 0.41, w * 0.29, 0.61, 0.8, 0.42, night ? '#8c788b' : '#c5a579');
    b.front(side * (front - 0.67), 0.49, z + w * 0.29 - 0.217, 0.44, 0.52, '#ffffed', signTile(shop, 2));
  }
}

function markings(b, s, edge, base, paint) {
  const d = base - s * 10;
  const left = 0.32, right = edge - 0.68;
  const cx = s * (left + right) / 2;
  for (const x of [left, right]) b.top(x * s, 0.036, d, 0.12, 4, paint);
  for (const offset of [-2, 2]) b.top(cx, 0.039, d + offset, right - left, 0.2, paint);
  b.top(cx, 0.044, d, s * 1.5, s * 1.65, paint, atlasTile.scooter);
  for (let x = -edge + 0.6; x < edge - 0.3; x += 0.98)
    b.top(x, 0.042, base - s * 5.25, 0.40, 2.8, paint);
  const tx = s * (edge - 1.3), tz = base + s * 8.4;
  for (const dx of [-0.94, 0.94]) b.top(tx + dx, 0.044, tz, 0.1, 1.7, paint);
  for (const dz of [-0.8, 0.8]) b.top(tx, 0.045, tz + dz, 1.98, 0.1, paint);
  // Rotate the marking into the cross street, in the direction of a two-stage left turn.
  const dx = s * 0.66, dz = s * 0.36;
  b.quad([tx + dx, 0.046, tz - dz], [tx + dx, 0.046, tz + dz],
    [tx - dx, 0.046, tz + dz], [tx - dx, 0.046, tz - dz], paint, atlasTile.direction);
}
function tree(b, s, x, d, r, night) {
  const xx = s * x,
    h = 2.8 + r();
  b.box(xx, 0.26, d, 0.92, 0.51, 0.93, '#8f847e');
  b.box(xx, 1.5, d, 0.28, 2.65, 0.28, '#725c55');
  for (const [dx, dy, dz, w, k] of [
    [0, 0, 0, 1.9, 0],
    [0.33, 0.51, 0.15, 1.34, 1],
    [-0.54, 0.12, -0.14, 1.2, 2],
    [0.08, 0.83, 0.02, 0.87, 1],
  ]) {
    b.box(
      xx + dx,
      h + dy,
      d + dz,
      w,
      w * 0.74,
      w * 0.9,
      (night ? ['#344359', '#3c5b63', '#37525d'] : ['#658b73', '#84a384', '#738e70'])[k],
    );
  }
}
function shelter(b, s, edge, z) {
  const x = s * (edge + 1.15);
  b.box(x, 0.68, z, 0.61, 0.14, 2.4, '#91a4a2');
  for (const d of [-1.15, 1.15]) b.box(x, 1.3, z + d, 0.1, 2.61, 0.1, '#798797');
  b.box(x, 2.66, z, 1.55, 0.19, 3.4, '#55a19e');
  b.box(x, 1.75, z - 1.1, 0.62, 0.73, 0.16, '#e7ce99');
  b.box(s * (edge + 0.47), 1.4, z - 2.3, 0.1, 2.8, 0.1, '#878d96');
  b.box(s * (edge + 0.47), 2.68, z - 2.3, 0.54, 0.62, 0.12, '#68beaf');
}
function scaffold(b, s, edge, d) {
  const x = s * (edge + 10),
    steel = '#836f77',
    deck = '#9d8986',
    yellow = '#e7aa66';
  for (let floor = 0; floor < 5; floor++) {
    const y = 6 + floor * 2.25;
    b.box(x, y, d, 5.2, 0.25, 8.2, deck);
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        b.box(x + side * 2.32, y + 1.08, d + end * 3.78, 0.32, 2.12, 0.32, steel);
    for (const end of [-1, 1]) b.box(x, y + 0.64, d + end * 4.1, 5.18, 0.09, 0.1, yellow);
    b.box(x - s * 2.6, y + 0.74, d, 0.1, 0.11, 8.08, yellow);
  }
  const mast = x + s * 2.1;
  for (const dx of [-0.3, 0.3]) b.box(mast + dx, 10.4, d, 0.14, 20.8, 0.15, yellow);
  for (let i = 0; i < 11; i++) b.box(mast, 1.3 + i * 1.78, d, 0.7, 0.14, 0.15, yellow);
  b.box(mast, 20.6, d - 3.2, 0.38, 0.27, 8.2, yellow);
  for (let i = 0; i < 9; i++) b.box(mast, 20.25, d + 1 - i * 0.92, 0.21, 0.57, 0.14, yellow);
  b.box(mast, 19.95, d - 3.2, 0.22, 0.1, 8.2, steel);
  b.box(mast, 18.84, d - 6.6, 0.048, 2.2, 0.05, steel);
  b.box(mast + 0.09, 17.76, d - 6.6, 0.22, 0.14, 0.12, steel);
}
// The cross streets continue past the back of the main shophouses. Both sides have their
// own facing façades, pavements and stop lines, so a rider looking across the junction
// sees an inhabited block rather than the underside of the distant skyline.
function crossStreet(b, side, edge, intersection, p, theme, r) {
  const half = intersection ? 6.9 : 2.45;
  const reach = intersection ? 76 : 36;
  const night = isAfterDark(theme);
  for (let start = 0; start < reach; start += 7) {
    const width = Math.min(7, reach - start);
    for (const flank of [-1, 1])
      b.top(side * (edge + start + width / 2), -0.027, flank * half / 2,
        width + 0.002, half + 0.002, p.road, atlasTile.asphalt);
  }
  for (const flank of [-1, 1]) {
    b.box(side * (edge + reach / 2), 0.055, flank * (half + 0.72), reach, 0.2, 1.44, p.walk);
    b.box(side * (edge + reach / 2), 0.075, flank * (half + 0.1), reach, 0.21, 0.2, p.kerb);
    b.top(side * (edge + reach / 2), 0.017, flank * (half - 0.28), reach, 0.085, p.kerb);
    if (intersection) {
      b.top(side * (edge + reach / 2), 0.025, flank * 0.12, reach, 0.08, p.line);
      for (let d = 8; d < reach; d += 6.8) {
        b.top(side * (edge + d), 0.021, flank * half * 0.51, 2.8, 0.09, p.kerb);
      }
    }
    const frontage = intersection ? 7.5 : 5.8;
    for (let offset = 10; offset < reach; offset += frontage) {
      const x = side * (edge + offset + frontage / 2);
      const height = 4 + r() * (intersection ? 7 : 3),
        depth = 5 + r() * 2;
      const front = flank * (half + 1.58),
        z = front + (flank * depth) / 2;
      const wall = pick(p.wall, r),
        trim = p.kerb;
      b.box(x, height / 2, z, frontage - 0.14, height, depth, wall, atlasTile.tile);
      b.box(x, height + 0.06, z, frontage + 0.1, 0.2, depth + 0.14, trim);
      b.box(x, 2.71, front - flank * 0.28, frontage - 0.14, 0.16, 0.88, trim);
      b.box(
        x - 0.72,
        1.27,
        front - flank * 0.04,
        1.8,
        2.28,
        0.14,
        night ? '#87adb0' : '#a7bdb5',
        atlasTile.shutter,
      );
      b.box(x + 1.56, 1.33, front - flank * 0.047, 1.84, 1.62, 0.15, '#9dbac1', atlasTile.glass);
      if (flank === 1) {
        const index = Math.floor(r() * SHOPS.length);
        b.front(x, 2.99, front - 0.11, frontage * 0.63, 0.46, '#ffecd3', signTile(index, 1));
      }
      for (let y = 3.94; y < height - 0.44; y += 2.03) {
        for (const sx of [-1, 1]) {
          b.box(
            x + sx * frontage * 0.25,
            y,
            front - flank * 0.078,
            1.43,
            1.12,
            0.17,
            pick(p.window, r),
            atlasTile.window,
          );
        }
      }
    }
  }
}
export function buildSegment(index, level, theme) {
  const b = new Batch(),
    glow = new Batch(),
    p = palette(theme),
    r = rngFrom(index * 19477 + (level?.id || 1) * 487 + 1461),
    edge = theme === 'menu' ? 5.85 : level.roadHalfWidth;
  const base = index * 48;
  let previousShop = -1;
  const buildingIds = [];
  const feature =
    theme === 'menu' ? (index % 3 === 1 ? 'intersection' : 'street') : roadFeatureAt(base, level);
  const intersection = feature === 'intersection',
    opening = intersection || feature === 'alley';
  if (theme === 'gridlock' && (index % 8 === 1 || index % 8 === 5)) {
    // A transverse elevated road frames the queue. Its piers stand beyond the sidewalk.
    const z = 0;
    b.box(0, 7.15, z, 76, 0.55, 6.3, '#686675');
    for (const flank of [-1, 1]) {
      b.box(0, 7.72, z + flank * 3.04, 76, 0.70, 0.28, '#8a828d');
      b.box(0, 6.58, z + flank * 2.0, 76, 0.76, 0.48, '#534c60');
      const x = flank * (edge + 3.3);
      // At a junction the pier belongs further along the cross street, beside its footway.
      const pierZ = opening ? z + 9.7 : z;
      b.box(x, 3.18, pierZ, 1.12, 6.36, 1.02, '#7d747c');
      if (opening) b.box(x, 6.54, z + 4.5, 1.38, 0.75, 11.4, '#716a76');
    }
    b.box(edge * .40, 6.20, z - 3.20, 5.3, 1.25, .36, '#343440');
    b.front(edge * .40, 6.20, z - 3.39, 5.1, 1.10, '#ffffff', atlasTile.congestion);
  }
  if (theme === 'hell' && feature === 'works') scaffold(b, 1, edge, 6);
  const paint = isAfterDark(theme) ? '#c5b7b0' : '#eee4d5',
    night = isAfterDark(theme);
  // Ground beneath the complete urban block prevents sky showing between adjoining streets.
  b.top(0, -0.18, 0, 600, 48.02, p.walk);
  const roadW = edge * 2 + 3;
  for (let row = 0; row < 6; row++)
    for (let col = 0; col < 3; col++)
      b.top(
        ((col - 1) * roadW) / 3,
        -0.045,
        (row - 2.5) * 8,
        roadW / 3 + 0.002,
        8.002,
        p.road,
        atlasTile.asphalt,
      );
  const surfaceRandom = rngFrom(index * 1753 + (level?.id || 0) * 51 + 42);
  const metal = night ? '#aaa1aa' : theme === 'rain' ? '#ccd4d6' : '#e1d7cc';
  if (intersection && ['rush', 'hell', 'gridlock'].includes(theme))
    b.top(0, 0.023, 0, Math.min(13, roadW - 4), 7.1, p.line, atlasTile.boxJunction);
  const dividers = theme === 'gridlock' ? [0.405, 0.715] : [0.49];
  for (const s of [-1, 1]) {
    if (opening) {
      crossStreet(b, s, edge, intersection, p, theme, rngFrom(index * 1789 + s * 113 + 59));
    }
    const gap = intersection ? 7.4 : feature === 'alley' ? 2.65 : 0;
    const lengths = gap
      ? [
          [-24, -gap],
          [gap, 24],
        ]
      : [[-24, 24]];
    const busBay = feature === 'stop' && s === 1;
    const parking = !opening && feature === 'street' && (index + s) % 3 !== 0;
    for (const [u, v] of lengths) {
      b.box(s * (edge + 2.0), 0.06, (u + v) / 2, 4, 0.22, v - u, p.walk);
      for (let a = u; a < v; a += 5) {
        const l = Math.min(5, v - a);
        b.top(s * (edge + 2), 0.174, a + l / 2, 3.92, l, p.walk, atlasTile.tile);
      }
      b.box(s * (edge + 0.095), 0.075, (u + v) / 2, 0.2, 0.24, v - u, p.kerb);
      if (!parking && !busBay) {
        const curbPaint = feature === 'works' ? '#d2a14a' : night ? '#a64650' : '#c24f4b';
        b.box(s * (edge + 0.082), 0.15, (u + v) / 2, 0.21, 0.1, v - u, curbPaint);
      }
      b.top(s * (edge - 0.26), -0.018, (u + v) / 2, 0.53, v - u, night ? '#544f59' : '#837f79');
      for (let d = u + 2.3 + surfaceRandom() * 2; d < v - 0.8; d += 8 + surfaceRandom() * 5) {
        b.top(s * (edge - 0.28), 0.015, d, 0.5, 0.83, metal, atlasTile.stormGrate);
      }
      b.top(s * (edge - 0.54), 0.017, (u + v) / 2, 0.09, v - u, paint);
    }
    // Utility lids follow a service alignment in the carriageway; inlets follow the curb.
    for (const end of [-1, 1]) {
      const z = end * (15.2 + surfaceRandom() * 5.6);
      const round = surfaceRandom() < 0.58;
      const x = s * edge * (end === 1 ? 0.64 : 0.37);
      if (!round && feature === 'works')
        b.top(x, -0.022, z, 1.46, 4.6, '#585764', atlasTile.asphalt);
      b.top(x, 0.015, z, round ? 0.96 : 0.78, round ? 0.96 : 1.06, metal,
        round ? atlasTile.roundCover : atlasTile.squareCover);
    }
    const ranges = opening
      ? [
          [-24, -gap - 0.4],
          [gap + 0.4, 24],
        ]
      : [
          [-24, -8],
          [-8, 8],
          [8, 24],
        ];
    let ordinal = 0;
    for (const [start, end] of ranges) {
      const len = end - start,
        units = Math.max(1, Math.round(len / (theme === 'rush' ? 14 : 8.3)));
      const each = len / units;
      for (let i = 0; i < units; i++) {
        const plan = buildingForLot(theme, index, s, ordinal++);
        if (plan) {
          assembleBuilding(b, glow, plan, {
            side: s,
            z: start + each * (i + 0.5),
            width: each,
            edge,
            theme,
            rng: r,
            corner: opening && i === 0 && start > 0,
          });
          buildingIds.push(plan.id);
          continue;
        }
        const variant = Math.floor(r() * 10),
          list =
            theme === 'morning'
              ? [0, 0, 2, 5, 9, 11, 15]
              : theme === 'rush'
                ? [3, 4, 5, 7, 11, 13]
                : theme === 'night'
                  ? [1, 2, 8, 9, 10, 12, 14]
                  : theme === 'rain'
                    ? [3, 6, 7, 11, 13]
                    : theme === 'menu'
                      ? [0, 1, 2, 3, 4, 6, 7, 8, 10, 12, 14]
                      : [0, 1, 3, 6, 11, 12, 14];
        const mode =
          theme === 'rush' && variant % 3 !== 0
            ? 'office'
            : theme === 'rain' && variant % 2 === 0
              ? 'depot'
              : (theme === 'hell' || theme === 'gridlock') && index % 3 === 1
                ? 'office'
                : 'shops';
        let shop = pick(list, r);
        if (shop === previousShop) shop = list[(list.indexOf(shop) + 2) % list.length];
        previousShop = shop;
        venue(b, glow, s, start + each * (i + 0.5), each, edge, theme, r, shop, mode, variant);
      }
    }
    if ((theme === 'rush' || theme === 'morning') && !opening) tree(b, s, edge + 0.92, -s * 6, r, night);
    if (busBay) {
      shelter(b, s, edge, 0);
      const outer = edge - 0.54, inner = outer - 2.45;
      b.top(inner, 0.023, 0, 0.12, 18.1, paint);
      for (const z of [-9, 9]) b.top((inner + outer) / 2, 0.024, z, outer - inner, 0.12, paint);
      b.top((inner + outer) / 2, 0.025, 0, 0.94, 6.5, paint, atlasTile.busBay);
    }
    if (intersection) {
      const signalZ = s * 8;
      b.box(s * (edge + 0.32), 2.62, signalZ, 0.15, 5.25, 0.15, '#72838a');
      b.box(s * (edge - 1.66), 5.2, signalZ, 4.08, 0.14, 0.16, '#84909a');
      b.box(s * (edge - 3.05), 4.95, signalZ, 1.5, 0.57, 0.37, '#28313c');
      markings(b, s, edge, 0, paint);
    }
    for (let d = -22; d < 24; d += 6.25) {
      if (opening && Math.abs(d) < (intersection ? 14 : 5)) continue;
      for (const divider of dividers) b.top(s * edge * divider, 0.02, d, 0.1, 2.65, paint);
      if (parking && Math.abs(d) > 11) {
        b.top(s * (edge - 1.48), 0.018, d, 1.86, 0.07, paint);
        b.top(s * (edge - 2.41), 0.018, d - 0.4, 0.07, 0.86, paint);
      }
    }
    if (feature === 'alley' || feature === 'works' || (theme === 'morning' && index === 0))
      b.top(s * edge * 0.72, 0.030, -s * (opening ? 13 : 8), s * 1.32, s * 2.85, paint, atlasTile.slow);
    if (intersection || feature === 'street')
      b.top(s * edge * 0.25, 0.029, -19 * s, s * 0.88, s * 3.2, paint, atlasTile.direction);
  }
  for (const s of [-1, 1]) {
    if (intersection) {
      for (const k of [-1, 1]) b.top(s * 0.14, 0.021, 16.4 * k, 0.095, 15.2, p.line);
    } else b.top(s * 0.14, 0.021, 0, 0.095, 48, p.line);
  }
  // A deliberately uneven, broken city reflection is painted into the pavement in wet sections.
  if (p.wet) {
    for (let i = 0; i < 190; i++) {
      const s = r() > 0.5 ? 1 : -1,
        xx = edge * (0.39 + r() * 0.59) * s,
        d = (r() - 0.5) * 48;
      const c =
        theme === 'rain'
          ? pick(['#637383', '#71858b', '#657c88', '#6c7b82'], r)
          : pick(['#65516b', '#76516b', '#584963', '#536075', '#796074', '#465a6a'], r);
      b.top(xx, 0.007 + r() * 0.006, d, 0.1 + r() * 0.7, 0.045 + r() * 0.21, c);
    }
  } else {
    for (let i = 0; i < 28; i++)
      b.top((r() - 0.5) * edge * 1.9, 0.002, (r() - 0.5) * 48, 0.05 + r() * 0.4, 0.045, p.roof);
  }
  const geometry = b.geometry();
  geometry.userData.buildings = buildingIds;
  if (glow.i.length) geometry.userData.glow = glow.geometry();
  return geometry;
}

export function makeHorizon(theme) {
  const b = new Batch(),
    p = palette(theme),
    isNight = isAfterDark(theme),
    r = rngFrom(4848);
  const distant = isNight
    ? ['#423e62', '#4c4569', '#494669']
    : theme === 'rain'
      ? ['#718796', '#78909a']
      : ['#9b9dac', '#aab0b2', '#9094a5'];
  for (let band = 0; band < 2; band++) {
    let x = -192;
    while (x < 192) {
      const w = 3 + r() * 8,
        h = 5 + r() * (band ? 13 : 22),
        z = band ? 144 + r() * 9 : 170 + r() * 8,
        col = pick(distant, r);
      b.box(x, h / 2, z, w, h, 5, col);
      if (r() > 0.64) b.box(x, h + 0.45, z, w * 0.58, 0.9, 3.5, col);
      if (isNight)
        for (let i = 0; i < 12; i++)
          if (r() > 0.27)
            b.front(
              x + (r() - 0.5) * w * 0.85,
              r() * h * 0.87 + 0.8,
              z - 2.51,
              0.38,
              0.25,
              pick(['#ad8095', '#9c879c', '#68728a'], r),
            );
      x += w * 0.84;
    }
  }
  // A tiered tower borrows the rhythm of Taipei's skyline.
  const tx = theme === 'menu' ? 11 : 5,
    z = 149,
    col = isNight ? '#465574' : '#8d9ca9',
    rim = isNight ? '#92b2b6' : '#abbcc2';
  b.box(tx, 5, z, 3.7, 10, 4, col);
  for (let i = 0; i < 7; i++) {
    const w = 3.5 - i * 0.26,
      y = 10 + i * 2.19;
    b.box(tx, y + 0.9, z, w, 1.85, w, col);
    b.box(tx, y + 1.82, z, w + 0.35, 0.24, w + 0.35, rim);
  }
  b.box(tx, 26.6, z, 0.76, 4, 0.78, col);
  b.box(tx, 29.2, z, 0.15, 2, 0.15, rim);
  return b.geometry();
}

export function makeSky(theme) {
  const p = palette(theme),
    night = isAfterDark(theme),
    rain = theme === 'rain';
  const uniforms = {
    high: { value: new THREE.Color(p.sky[0]) },
    mid: { value: new THREE.Color(p.sky[1]) },
    low: { value: new THREE.Color(p.sky[2]) },
    night: { value: night ? 1 : 0 },
    overcast: { value: rain ? 1 : 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray;uniform vec3 high,mid,low;uniform float night,overcast;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
      void main(){
        vec3 v=normalize(ray);float h=v.y;vec3 color=mix(low,mid,smoothstep(-.035,.17,h));color=mix(color,high,smoothstep(.09,.46,h));
        vec2 uv=vec2(atan(v.x,-v.z),asin(v.y));vec2 grid=uv*vec2(238.,238.);vec2 local=fract(grid)-.5;
        if(night>.5 && h>.10 && rnd(floor(grid))>.981 && max(abs(local.x),abs(local.y))<.23)color+=vec3(.34,.29,.27)*smoothstep(.08,.29,h);
        vec2 sun=uv-vec2(.065,night>.5?.269:.215);float dist=length(sun);
        color+=vec3(.45,.19,.075)*exp(-dist*22.)*(1.-overcast*.85);
        float disc=step(dist,night>.5?.036:.052);
        if(overcast<.5)color=mix(color,night>.5?vec3(1.,.80,.54):vec3(1.,.90,.65),disc);
        vec2 px=floor(uv*200.)/200.;vec2 cp=px*vec2(16.,42.);vec2 ip=floor(cp),fp=fract(cp);fp=fp*fp*(3.-2.*fp);
        float cloud=mix(mix(rnd(ip),rnd(ip+vec2(1,0)),fp.x),mix(rnd(ip+vec2(0,1)),rnd(ip+1.),fp.x),fp.y);
        cloud=step(.70,cloud)*smoothstep(.08,.19,h)*(1.-smoothstep(.43,.63,h))*(1.-disc);
        color=mix(color,mix(mid,low,.24),cloud*(night>.5?.18:.28));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(350, 28, 14), material);
}
