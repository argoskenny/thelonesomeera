// Fitted to the simulation's vehicle envelopes. Three coordinates are used throughout
// construction (the windscreen faces -Z). All trim shares one draw call per vehicle.
import * as THREE from 'three';
import { fleetModel } from './fleet.js';

const base = {
  car: [1.74, 3.96, 'notch'],
  suv: [1.86, 4.28, 'estate'],
  taxi: [1.78, 4.12, 'notch'],
  bus: [2.34, 8.35, 'transit'],
  truck: [2.27, 6.9, 'cabover', 'liftgate'],
  van: [1.86, 4.75, 'panel'],
};
const palette = [0xe9e9e4, 0x76808b, 0x94272b, 0x323942, 0xdce2e5, 0x264460, 0xa7967c, 0x182026];
const white = 0xffffff,
  ink = 0x111519,
  trim = 0x272b2e,
  steel = 0xacb6be,
  ivory = 0xe7e9e5;
const sides = [-1, 1],
  tau = 2 * Math.PI;

// Atlas coordinates leave a gutter around every decal to keep distance mipmaps usable.
const columns = 4,
  rows = 12,
  cellW = 256,
  cellH = 96,
  pad = 8;
const atlasW = columns * cellW,
  atlasH = rows * cellH;
const plate = 1,
  grille = 11,
  head = 12,
  tail = 13,
  wheel = 14,
  windowPane = 15;
export function vehicleDecals(taichung = false) {
  const sheet = document.createElement('canvas');
  sheet.width = atlasW;
  sheet.height = atlasH;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, atlasW, atlasH);
  const rect = (col, ...args) => {
    ctx.fillStyle = col;
    ctx.fillRect(...args);
  };
  function tile(id, gradient) {
    ctx.setTransform(1, 0, 0, 1, (id % columns) * cellW + pad, Math.floor(id / columns) * cellH + pad);
    const g = ctx.createLinearGradient(0, 0, 0, 80);
    gradient.split(' ').forEach((s, i, a) => g.addColorStop(i / (a.length - 1), '#' + s));
    rect(g, -pad, -pad, cellW, cellH);
  }
  function lettering(text, color, size, y = 42, width = 221) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + size + 'px "Arial Narrow", "PingFang TC", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, 120, y, width);
  }
  [
    'BFK-3715',
    'ACQ-7829',
    'BLE-6316',
    'AKN-1268',
    'BQE-7031',
    'AJX-3026',
    'BJQ-8961',
    'AYX-5073',
    'TDA-5158',
    'KLA-3217',
  ].forEach((number, i) => {
    tile(plate + i, i === 8 ? 'ffffff fef3eb' : 'cecdcc faf8ed e9e8dd');
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#555858';
    ctx.strokeRect(1, 1, 238, 78);
    for (const x of [49, 186]) rect('#666666', x, 5, 6, 5);
    lettering(number, i >= 8 ? '#ac2028' : '#16171b', 57, 43);
  });
  tile(grille, '16171a 101014 1b1d1e');
  for (let y = 2; y < 80; y += 11) {
    rect('#53585b', 0, y, 240, 1.7);
    rect('#080b0c', 0, y + 2, 240, 3);
  }
  tile(head, '182026 5a6468 232933 111318');
  for (const x of [54, 123, 184]) {
    const g = ctx.createRadialGradient(x, 33, 0, x, 33, 31);
    ['#ffffff', '#e9faff', '#d3e1e2', '#68747b', '#adbfc5', '#2a3641'].forEach((c, i) =>
      g.addColorStop(i / 5, c),
    );
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, 33, 31, 0, tau);
    ctx.fill();
  }
  rect('#edfaff', 10, 64, 220, 6);
  tile(tail, '400408 9e1724 610208 1f090b');
  for (let x = 10; x < 228; x += 7) rect('#d51319', x, 10, 5, 25);
  rect('#fe5340', 7, 19, 225, 8);
  rect('#ff2112', 14, 34, 211, 5);
  rect('#ecdbcd', 29, 50, 177, 12);
  for (let x = 29; x < 205; x += 8) rect('#bba79b', x, 50, 2, 12);
  tile(wheel, '080910 272d33 070708');
  ctx.translate(120, 40);
  ctx.scale(3, 1);
  const ring = (r, tint) => {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fill();
  };
  ring(39, '#363939');
  ring(38, '#1c2022');
  ring(31, '#101214');
  ring(29, '#b4b8bb');
  ring(27, '#393e42');
  ring(25, '#111316');
  for (let k = 0; k < 10; k++) {
    ctx.rotate(tau / 10);
    rect('#8f9396', -3, 3, 6, 25);
    rect('#ebebea', -2, 7, 2.5, 21);
  }
  ring(9, '#a2a8a8');
  ring(4, '#262b33');
  tile(windowPane, '111c22 425462 29393f 16232b 0d171f');
  // Faint streaks and top tint provide depth in the glass at grazing angles.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 240, 80);
  ctx.clip();
  ctx.transform(1, 0, -0.78, 1, 0, 0);
  for (const [x, w] of [
    [16, 35],
    [57, 2],
    [165, 19],
    [187, 5],
    [257, 29],
  ])
    rect('#d6e5ec16', x, 0, w, 80);
  ctx.restore();
  rect('#0b1119', 0, 0, 240, 5);
  rect('#080f13', 0, 76, 240, 4);
  rect('#18262a', 0, 5, 240, 1.5);
  ['TAXI', taichung ? '台中市' : '台北市', '計程車', '多元車隊'].forEach((s, i) => {
    tile(16 + i, 'fffcdd ffe795');
    lettering(s, '#a21618', 59);
  });
  const routes = taichung
    ? ['臺中車站', '臺灣大道', '市政府', '臺中港']
    : ['307  台北車站', '信義幹線', '藍 5  市政府', '台北 ↔ 台中'];
  routes.forEach((s, i) => {
    tile(20 + i, '111616 151512');
    lettering(s, '#ff9a30', 54);
    for (let y = 0; y < 80; y += 4) rect('#181716aa', 0, y, 240, 1);
    for (let x = 0; x < 240; x += 4) rect('#181716aa', x, 0, 1, 80);
  });
  [
    taichung ? '台中客運' : '台北客運',
    '電動公車',
    '市民小巴',
    '東海假期',
    '早安麵包',
    taichung ? '中部宅配' : '大台北宅配',
    '低溫配送',
    '鮮乳專送',
  ].forEach((s, i) => {
    tile(24 + i, 'e6eaeb fdfdf9');
    lettering(s, ['#20736a', '#3152a4', '#ca3422'][i % 3], 53);
  });
  tile(32, '125195 0d417e');
  lettering('BCT-5023', '#f5f5ef', 62);
  tile(33, 'ffc021 ffba14');
  lettering(taichung ? '中市  5158' : '北市  5158', '#aa1918', 54);
  tile(34, 'a5b0b3 e1e3de c1c8c9');
  for (let x = 4; x < 240; x += 14) {
    rect('#8c9799', x, 0, 1.5, 80);
    rect('#e1e4e3', x + 2, 0, 2, 80);
  }
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A single atlas and per-vertex finish let lacquer, glass, rubber and lit signs share
// a material and still respond differently to the same moving reflection.
export function createAutoMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: vehicleDecals() });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 finish; varying vec3 vFinish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vFinish = finish;',
      );
    shader.fragmentShader =
      'varying vec3 vFinish;\n' +
      shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        roughnessFactor = vFinish.x;
        metalnessFactor = vFinish.y;
        totalEmissiveRadiance += diffuseColor.rgb * vFinish.z;`,
      );
  };
  return material;
}

const lacquer = [0.235, 0.32, 0],
  rubber = [0.8, 0, 0],
  chrome = [0.2, 0.72, 0],
  glass = [0.105, 0.4, 0],
  vinyl = [0.48, 0.06, 0],
  lamp = [0.16, 0.05, 0.72],
  display = [0.35, 0, 0.95];
const pigments = new Map();
function shade(color, m = 1) {
  if (!pigments.has(color)) pigments.set(color, new THREE.Color(color));
  const c = pigments.get(color);
  return [c.r * m, c.g * m, c.b * m];
}
class Shell {
  position = [];
  color = [];
  finish = [];
  uv = [];
  index = [];
  point(p, c, f, tile = 0, u = 0.5, v = 0.5) {
    const index = this.position.length / 3;
    this.position.push(...p);
    this.color.push(...c);
    this.finish.push(...f);
    this.uv.push(
      ((tile % columns) * cellW + pad + u * (cellW - 2 * pad)) / atlasW,
      1 - (Math.floor(tile / columns) * cellH + pad + (1 - v) * (cellH - 2 * pad)) / atlasH,
    );
    return index;
  }
  quad(a, b, c, d, color, finish = lacquer, tile = 0) {
    const tint = shade(color);
    const i = this.point(a, tint, finish, tile, 0, 0);
    this.point(b, tint, finish, tile, 1, 0);
    this.point(c, tint, finish, tile, 1, 1);
    this.point(d, tint, finish, tile, 0, 1);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Horizontal perimeter rings, from sill to roof. Duplicating the cap vertices keeps
  // the top folds crisp while the corners blend continuously around the bodywork.
  loft(rows, color, finish = lacquer, radius = 0.18) {
    const rings = rows.map(([y, x, front, back, m = 1]) => {
      const r = Math.min(x * 0.78, (back - front) * 0.36, radius);
      const points = [];
      for (const [sx, sz] of [
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ]) {
        const cx = sx * (x - r),
          cz = (sz === 1 ? back : front) - sz * r;
        const angle = (points.length * tau) / 16 - Math.PI / 2;
        for (let k = 0; k < 4; k++) {
          const a = angle + (k * Math.PI) / 6;
          points.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
        }
      }
      return { points, tint: shade(color, m) };
    });
    let last;
    for (const { points, tint } of rings) {
      const ids = points.map((p) => this.point(p, tint, finish));
      if (last)
        for (let k = 0; k < ids.length; k++) {
          const j = (k + 1) % ids.length;
          this.index.push(last[k], ids[k], ids[j], last[k], ids[j], last[j]);
        }
      last = ids;
    }
    for (const dir of sides) {
      const { points, tint } = rings.at(dir === 1 ? -1 : 0);
      const ids = points.map((p) => this.point(p, tint, finish));
      if (dir > 0) ids.reverse();
      for (let i = 2; i < ids.length; i++) this.index.push(ids[0], ids[i - 1], ids[i]);
    }
  }
  // Front and tail graphics use d = -1 and +1 respectively.
  face(d, x, y, z, w, h, c, f, tile, taper = 1, rake = 0) {
    const l = (d * w) / 2,
      b = y - h / 2,
      t = y + h / 2;
    this.quad(
      [x - l, b, z],
      [x + l, b, z],
      [x + l * taper, t, z + rake],
      [x - l * taper, t, z + rake],
      c,
      f,
      tile,
    );
  }
  side(d, x, y, z, l, h, c, f, tile) {
    const a = (d * l) / 2,
      b = y - h / 2,
      t = y + h / 2;
    this.quad([x, b, z + a], [x, b, z - a], [x, t, z - a], [x, t, z + a], c, f, tile);
  }
  box(x, y, z, w, h, l, c, f = vinyl) {
    for (const d of sides) {
      this.face(d, x, y, z + (d * l) / 2, w, h, c, f);
      this.side(d, x + (d * w) / 2, y, z, l, h, c, f);
      const a = (d * w) / 2,
        b = y + (d * h) / 2,
        k = l / 2;
      this.quad([x - a, b, z + k], [x + a, b, z + k], [x + a, b, z - k], [x - a, b, z - k], c, f);
    }
  }
  geometry(width, length, lights, axles, paint) {
    const g = new THREE.BufferGeometry();
    for (const key of ['position', 'color', 'finish', 'uv'])
      g.setAttribute(key, new THREE.Float32BufferAttribute(this[key], key === 'uv' ? 2 : 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const sx = width / (max.x - min.x),
      sz = length / (max.z - min.z);
    const cz = (min.z + max.z) / 2;
    g.translate(-(min.x + max.x) / 2, 0, -cz);
    g.scale(sx, 1, sz);
    for (const v of Object.values(lights)) {
      v[0] *= sx;
      v[2] = (v[2] + cz) * sz;
    }
    axles.front = (axles.front + cz) * sz;
    axles.rear = (axles.rear + cz) * sz;
    g.userData = { lights, axles, paint };
    return g;
  }
}

// Bevelled tyres, tyre wells and alloy wheels. Disks use radial UVs so their
// markings stay centred even on the small delivery trucks.
function tyres(b, x, r, positions) {
  const steps = 20;
  for (const z of positions)
    for (const d of sides) {
      const vertex = (a, depth, k, color, material, tile) => {
        const dy = Math.cos(a),
          dz = Math.sin(a);
        return b.point(
          [d * (x + depth), Math.max(0, r + k * r * dy), z + d * k * r * dz],
          shade(color),
          material,
          tile,
          0.5 - dz * 0.5,
          0.5 + (k ? dy * 0.5 : 0),
        );
      };
      const circle = (depth, k, c, f, tile) =>
        Array.from({ length: steps }, (_, i) => vertex((tau * i) / steps, depth, k, c, f, tile));
      const tyre = [
        circle(-0.16, 1, ink, rubber),
        circle(0.037, 1, ink, rubber),
        circle(0.061, 0.91, trim, rubber),
      ];
      const rim = circle(0.062, 0.91, white, vinyl, wheel);
      const hub = vertex(0, 0.062, 0, white, vinyl, wheel);
      const arc = (depth, k, c) =>
        Array.from({ length: 13 }, (_, i) => vertex((tau * (i - 6)) / steps, depth, k, c, rubber));
      const arch = arc(0.017, 1.12, 0x0a0b0c);
      const edge = arc(0.018, 1.18, trim);
      for (let i = 0; i < steps; i++) {
        const j = (i + 1) % steps;
        for (let k = 1; k < tyre.length; k++) {
          const lo = tyre[k - 1],
            hi = tyre[k];
          b.index.push(lo[i], lo[j], hi[j], lo[i], hi[j], hi[i]);
        }
        b.index.push(hub, rim[i], rim[j]);
        if (i < 12) b.index.push(arch[i], edge[i], edge[j], arch[i], edge[j], arch[j]);
        if (i >= 2 && i <= 12) b.index.push(arch[0], arch[i - 1], arch[i]);
      }
    }
}

function mirrors(b, x, y, z, paint) {
  for (const d of sides) {
    b.box(d * (x - 0.014), y - 0.048, z, 0.15, 0.045, 0.085, ink);
    b.box(d * (x + 0.051), y, z, 0.143, 0.093, 0.099, paint, lacquer);
    b.face(1, d * (x + 0.051), y, z + 0.051, 0.126, 0.073, 0x849092, glass, 0, 0.85);
    b.face(-1, d * (x + 0.051), y - 0.012, z - 0.051, 0.126, 0.012, 0xdadbd2, chrome);
  }
}

function trimEnds(b, x, end, height, id, heavy = false) {
  for (const d of sides) {
    const front = d === -1,
      z = end * d;
    const low = heavy ? 0.54 : 0.44;
    const lightX = x * (heavy ? 0.74 : 0.702);
    const wide = x * (heavy ? 0.26 : 0.422);
    for (const s of sides) {
      const sign = d * s;
      const inner = s * lightX - (d * wide) / 2,
        outer = s * lightX + (d * wide) / 2;
      const h = heavy ? 0.162 : 0.148;
      const ly = height + (front ? -0.035 : 0);
      const p = (xx, top) => {
        const k = (Math.abs(xx) - lightX) / wide;
        const offset = heavy ? 0 : 0.093 * Math.max(0, k) + (top ? 0.018 : 0);
        return [
          xx,
          ly + (top ? 1 : -1) * h * (0.48 + k * 0.22) + (heavy ? 0 : 0.061 * k),
          z + d * (0.012 - offset),
        ];
      };
      const texture = front ? head : tail;
      const tint = shade(white);
      // Split across the bumper's rounded corner without restarting the lamp texture.
      const i = b.point(p(inner, false), tint, lamp, texture, 0, 0);
      b.point(p(s * lightX, false), tint, lamp, texture, 0.5, 0);
      b.point(p(outer, false), tint, lamp, texture, 1, 0);
      b.point(p(outer, true), tint, lamp, texture, 1, 1);
      b.point(p(s * lightX, true), tint, lamp, texture, 0.5, 1);
      b.point(p(inner, true), tint, lamp, texture, 0, 1);
      b.index.push(i, i + 1, i + 4, i, i + 4, i + 5, i + 1, i + 2, i + 3, i + 1, i + 3, i + 4);
      const xx = s * x;
      // Thin wraparound edge of lens on the quarter panel.
      if (!heavy) {
        const a = p(sign > 0 ? outer : inner, false),
          c = p(sign > 0 ? outer : inner, true);
        const m = [xx, ly + 0.047, z - d * 0.26],
          n = [xx * 0.985, ly + 0.09, z - d * 0.26];
        const col = front ? 0xcad5dc : 0xb2141b;
        if (sign > 0) b.quad(a, m, n, c, col, lamp);
        else b.quad(m, a, c, n, col, lamp);
      }
      b.face(
        d,
        s * x * 0.73,
        low - 0.021,
        z + d * 0.005,
        x * 0.19,
        0.035,
        front ? 0xe2edf6 : 0x940818,
        lamp,
      );
    }
    if (front) {
      b.face(d, 0, height - 0.065, z + d * 0.008, x * 0.984, 0.194, ink, vinyl, 0, 0.88);
      b.face(d, 0, height - 0.064, z + d * 0.01, x * 0.9, 0.155, white, vinyl, grille, 0.89);
      b.face(d, 0, height + 0.033, z + d * 0.013, x * 0.91, 0.016, steel, chrome);
      b.face(d, 0, low - 0.046, z + d * 0.013, x * 1.21, 0.116, white, vinyl, grille, 0.85);
    } else if (!heavy) {
      b.face(d, 0, height + 0.03, z + d * 0.008, x * 1.1, 0.023, 0x7c0a13, lamp);
      b.face(d, 0, height - 0.056, z + d * 0.008, x * 0.72, 0.022, steel, chrome);
      b.face(d, 0, low - 0.108, z + d * 0.001, x * 1.47, 0.052, ink, rubber);
    }
    b.face(d, 0, low + 0.088, z + d * 0.019, 0.42, 0.161, trim, rubber, 0, 1.15);
    b.face(d, 0, low + 0.088, z + d * 0.022, 0.39, 0.134, white, vinyl, id);
    b.face(d, 0, height - 0.012, z + d * 0.019, 0.078, 0.042, steel, chrome, 0, 0.83);
  }
  const place = x * (heavy ? 0.74 : 0.702);
  return { rear: [place, height, -end - 0.03], front: [place, height - 0.035, end + 0.03] };
}

// Fractions of wheel-to-bumper length used for front and rear glass rake.
const profiles = {
  hatch: [1.49, -0.265, -0.087, 0.435, 0.336],
  estate: [1.56, -0.253, -0.08, 0.466, 0.394],
  fastback: [1.424, -0.29, -0.089, 0.414, 0.143],
  notch: [1.45, -0.252, -0.081, 0.347, 0.172],
  micro: [1.53, -0.32, -0.086, 0.452, 0.368],
  mpv: [1.77, -0.348, -0.17, 0.468, 0.407],
  utility: [1.74, -0.262, -0.131, 0.448, 0.415],
  lift: [1.47, -0.304, -0.066, 0.441, 0.21],
  panel: [1.98, -0.39, -0.251, 0.477, 0.437],
};

// Curved glass reflects the sky at the centre and more street near the pillars.
function windscreen(b, d, bottom, top, z, zt, baseX, roofX, wiper) {
  const segments = 8,
    tint = shade(white);
  const glassPoint = (u, v, offset = 0) => {
    const s = u * 2 - 1;
    const crown = 0.04 * (1 - s * s);
    return [
      d * s * (baseX + (roofX - baseX) * v) * 0.915,
      bottom + (top - bottom) * v,
      z + (zt - z) * v + d * (0.009 + crown + offset),
    ];
  };
  for (let j = 0; j <= segments; j++) {
    const u = j / segments;
    const i = b.point(glassPoint(u, 0), tint, glass, windowPane, u, 0);
    b.point(glassPoint(u, 1), tint, glass, windowPane, u, 1);
    if (j) b.index.push(i - 2, i, i + 1, i - 2, i + 1, i - 1);
  }
  function stripe(u1, v1, u2, v2, thickness, color, finish) {
    b.quad(
      glassPoint(u1, v1, 0.007),
      glassPoint(u2, v2, 0.007),
      glassPoint(u2, v2 + thickness, 0.007),
      glassPoint(u1, v1 + thickness, 0.007),
      color,
      finish,
    );
  }
  if (d > 0) {
    stripe(0.387, 0.901, 0.613, 0.901, 0.051, 0xf8281c, lamp);
    if (wiper) {
      stripe(0.32, 0.083, 0.51, 0.026, 0.029, trim, rubber);
      stripe(0.192, 0.093, 0.468, 0.093, 0.041, ink, rubber);
    }
  } else {
    for (const u of [0.074, 0.479]) stripe(u, 0.024, u + 0.373, 0.074, 0.028, ink, rubber);
  }
}
function passenger(b, m, body, number) {
  const { type, width, length: l, frame, kit } = m;
  const x = width * 0.482,
    e = l * 0.492;
  const tall = type === 'suv' || frame === 'mpv',
    panel = frame === 'panel';
  const y = tall || panel ? 1.048 : 0.931;
  const [h, a, u, c, v] = profiles[frame];
  const roof = h + (tall && h < 1.6 ? 0.157 : 0);
  const height = y - 0.16;
  b.loft(
    [
      [0.175, x * 0.92, -e + 0.21, e - 0.19, 0.28],
      [0.233, x * 0.98, -e + 0.115, e - 0.1, 0.47],
      [0.32, x * 0.992, -e + 0.014, e - 0.024, 0.61],
      [0.404, x, -e, e, 0.91],
      [0.507, x, -e, e, 0.82],
      [height - 0.11, x * 0.986, -e, e, 0.92],
      [height + 0.032, x, -e, e, 1.04],
      [height + 0.064, x * 0.998, -e + 0.016, e - 0.006, 0.85],
      [height + 0.11, x * 0.984, -e + 0.096, e - 0.036, 0.95],
      [y, x * 0.946, -e + 0.43, e - 0.084],
      [y + 0.026, x * 0.921, a * l, c * l],
    ],
    body,
    lacquer,
    0.218,
  );
  const baseX = x * 0.926,
    roofX = x * (panel ? 0.891 : tall ? 0.793 : 0.76);
  const bottom = y + 0.016,
    top = roof - 0.106;
  const f = l * a,
    r = l * c,
    ft = l * u,
    rt = l * v;
  b.loft(
    [
      [bottom - 0.01, baseX, f, r],
      [top, roofX, ft, rt],
      [roof - 0.042, roofX * 0.97, ft + 0.039, rt - 0.026],
      [roof, roofX * 0.86, ft + 0.14, rt - 0.143],
      [roof + 0.018, roofX * 0.65, ft + 0.288, rt - 0.26],
    ],
    body,
    lacquer,
    0.123,
  );
  for (const d of sides) {
    const z = d === 1 ? r : f,
      zt = d === 1 ? rt : ft;
    windscreen(b, d, bottom, top, z, zt, baseX, roofX, frame !== 'notch');
    if (d === 1 && frame !== 'notch')
      b.box(0, roof - 0.082, rt + 0.028, roofX * 1.93, 0.048, 0.14, body, lacquer);
    const bar = (f + r) * 0.5 - 0.08;
    const spans = [[f + 0.108, ft + 0.069, bar - 0.041, bar - 0.031]];
    if (!panel) {
      const rear = r - (tall ? 0.259 : 0.167);
      if (frame === 'estate' || frame === 'mpv') {
        spans.push(
          [bar + 0.04, bar + 0.049, rear - 0.46, rt - 0.536],
          [rear - 0.397, rt - 0.47, rear, rt - 0.122],
        );
      } else spans.push([bar + 0.04, bar + 0.049, rear, rt - 0.091]);
    }
    for (const [az, atz, bz, btz] of spans) {
      const bx = d * (baseX + 0.006),
        tx = d * (roofX + 0.006);
      const p = [bx, bottom, az],
        q = [bx, bottom, bz],
        s = [tx, top, btz],
        t = [tx, top, atz];
      if (d > 0) b.quad(q, p, t, s, white, glass, windowPane);
      else b.quad(p, q, s, t, white, glass, windowPane);
    }
    b.side(d, d * (baseX + 0.018), bottom - 0.016, (f + r) / 2, r - f - 0.176, 0.022, steel, chrome);
    b.side(d, d * x, 0.29, 0, l * 0.52, 0.058, tall ? trim : body, vinyl);
    for (const z of [bar - 0.156, bar + 0.747])
      b.box(d * (x - 0.006), y - 0.13, z, 0.039, 0.034, 0.157, steel, chrome);
    for (const z of [bar, bar - 0.94, bar + 0.894]) {
      const seam = [
        [0.34, 0.998],
        [0.5, 1.004],
        [height - 0.11, 0.992],
        [height + 0.043, 1.005],
        [y, 0.951],
      ];
      for (let i = 1; i < seam.length; i++) {
        const [lo, bx] = seam[i - 1],
          [hi, tx] = seam[i];
        b.quad(
          [d * x * bx, lo, z + d * 0.005],
          [d * x * bx, lo, z - d * 0.005],
          [d * x * tx, hi, z - d * 0.005],
          [d * x * tx, hi, z + d * 0.005],
          trim,
          rubber,
        );
      }
    }
    if (tall || kit === 'rails' || kit === 'roofbox')
      b.box(d * roofX * 0.79, roof + 0.045, (ft + rt) / 2, 0.047, 0.062, rt - ft - 0.332, steel, chrome);
    if (type === 'taxi') b.side(d, d * (x + 0.008), 0.605, bar - 0.435, 0.619, 0.169, white, vinyl, 33);
    if (panel && kit === 'bakery') b.side(d, d * baseX, 1.366, 0.551, 1.78, 0.494, white, vinyl, 28);
  }
  mirrors(b, x, bottom + 0.069, f + 0.223, body);
  if (type === 'taxi') {
    const z = 0.04;
    b.loft(
      [
        [roof, 0.293, z - 0.162, z + 0.162],
        [roof + 0.171, 0.23, z - 0.116, z + 0.116],
        [roof + 0.19, 0.211, z - 0.107, z + 0.107],
      ],
      0xffe5a1,
      lamp,
      0.048,
    );
    for (const d of sides)
      b.face(d, 0, roof + 0.088, z + d * 0.168, 0.379, 0.141, white, display, 16, 0.96, -d * 0.038);
  }
  if (kit === 'roofbox')
    b.loft(
      [
        [roof + 0.068, 0.386, -0.63, 1.05],
        [roof + 0.21, 0.532, -0.855, 1.159],
        [roof + 0.33, 0.484, -0.522, 1],
        [roof + 0.384, 0.291, -0.264, 0.83],
      ],
      trim,
      lacquer,
      0.241,
    );
  if (kit === 'ladder') {
    for (const d of sides) b.box(d * 0.26, roof + 0.112, 0.078, 0.052, 0.071, l * 0.666, steel, chrome);
    for (let i = -4; i <= 4; i++)
      b.box(0, roof + 0.105, i * 0.342 + 0.074, 0.543, 0.041, 0.045, steel, chrome);
  }
  if (kit === 'spoiler') {
    for (const d of sides) b.box(d * 0.478, y + 0.068, e - 0.29, 0.046, 0.151, 0.115, ink);
    b.box(0, y + 0.151, e - 0.289, x * 1.71, 0.042, 0.17, body, lacquer);
  }
  return trimEnds(b, x, e, height, number);
}

function transit(b, m, body, number) {
  const { width, length: l, frame, kit } = m;
  const x = width * 0.482,
    e = l * 0.495;
  const shuttle = frame === 'shuttle',
    coach = frame === 'coach';
  const route = shuttle ? 2 : coach ? 3 : kit === 'battery' ? 1 : 0;
  const roof = shuttle ? 2.673 : coach ? 3.318 : 3.101;
  const sill = coach ? 1.481 : 1.132;
  b.loft(
    [
      [0.236, x * 0.962, -e + 0.063, e - 0.041, 0.45],
      [0.316, x, -e, e, 0.88],
      [0.88, x, -e, e],
      [1.06, x, -e + 0.03, e - 0.021],
    ],
    body,
    lacquer,
    0.14,
  );
  b.loft(
    [
      [1.056, x - 0.005, -e + 0.031, e - 0.022],
      [roof - 0.119, x, -e + 0.18, e - 0.094],
      [roof, x * 0.92, -e + 0.302, e - 0.212],
    ],
    ivory,
    lacquer,
    0.157,
  );
  const panes = shuttle ? 5 : coach ? 7 : 8;
  const span = (2 * e - 0.504) / panes;
  for (const d of sides) {
    const sx = x * d;
    b.side(d, sx * 1.004, (roof - 0.209 + sill) / 2, 0, l - 0.439, roof - 0.212 - sill, ink, vinyl);
    for (let i = 0; i < panes; i++) {
      const z = -e + 0.252 + (i + 0.5) * span;
      const door = d === 1 && (i === 0 || (i === 4 && !shuttle && !coach));
      const y = (roof - 0.307 + sill) / 2;
      if (door) {
        b.side(1, x + 0.009, (roof - 0.023) / 2, z, span - 0.028, roof - 0.493, trim, rubber);
        for (const s of sides)
          b.side(
            1,
            x + 0.013,
            (roof + 0.3) / 2,
            z + s * span * 0.222,
            span * 0.393,
            roof - 1.002,
            white,
            glass,
            windowPane,
          );
      } else {
        b.side(d, sx * 1.009, y, z, span - 0.077, roof - sill - 0.412, white, glass, windowPane);
        b.side(d, sx * 1.011, y + 0.193, z, span - 0.076, 0.029, ink, rubber);
        if (coach) b.side(d, sx * 1.012, 0.713, z, span - 0.037, 0.487, 0x9cabb1, chrome);
      }
    }
    b.side(d, sx * 1.008, 0.91, 0, l - 0.465, 0.052, 0xf9b429, vinyl);
    b.side(d, sx * 1.021, 0.623, -l * 0.055, 1.682, 0.428, white, vinyl, 24 + route);
    const h = roof - 1.147;
    b.face(
      d,
      0,
      1.02 + h / 2,
      d * e,
      x * 1.854,
      h,
      white,
      glass,
      windowPane,
      0.982,
      d * (d === 1 ? -0.041 : -0.115),
    );
    b.face(d, 0, roof - 0.408, d * (e - 0.015), x * 1.591, 0.366, white, display, 20 + route);
    if (d === 1) {
      b.face(1, 0, 1.275, e + 0.012, x * 1.154, 0.393, white, vinyl, 24 + route);
      b.face(1, 0, 0.807, e + 0.012, x * 0.947, 0.234, white, vinyl, grille);
    } else {
      b.box(0, 1.117, -e - 0.028, x * 1.46, 0.039, 0.042, ink);
    }
    b.box(d * (x + 0.038), 2.106, -e + 0.32, 0.125, 0.453, 0.133, trim);
    b.box(d * (x - 0.03), 2.311, -e + 0.32, 0.22, 0.059, 0.07, trim);
  }
  for (const p of route === 1 ? [-0.244, 0, 0.244] : [0.211]) {
    b.loft(
      [
        [roof, 0.76, l * p - 0.865, l * p + 0.865],
        [roof + 0.161, 0.709, l * p - 0.697, l * p + 0.697],
      ],
      0xb1b9ba,
      vinyl,
      0.102,
    );
    for (let i = -3; i <= 3; i++) b.box(0, roof + 0.163, l * p + i * 0.137, 0.983, 0.011, 0.066, trim);
  }
  return trimEnds(b, x, e, 0.784, number, true);
}

function tanker(b, x, start, end, deck, mixer) {
  const n = 18,
    ride = x * 0.892;
  const profile = mixer
    ? [
        [0.01, 0.46],
        [0.26, 0.943],
        [0.52, 1],
        [0.96, 0.38],
        [1, 0.315],
      ]
    : [
        [0, 0.82],
        [0.039, 1],
        [0.951, 1],
        [1, 0.83],
      ];
  const rings = profile.map(([t, k]) => {
    const y = deck + ride * (1 + (mixer ? t * 0.493 : 0));
    return Array.from({ length: n }, (_, i) => {
      const a = (i * tau) / n;
      const paint = mixer ? (i % 6 < 2 ? 0x267bc5 : ivory) : steel;
      return b.point(
        [x * k * Math.cos(a), y + ride * k * Math.sin(a), start + (end - start) * t],
        shade(paint),
        mixer ? lacquer : chrome,
      );
    });
  });
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n,
        a = rings[i - 1],
        c = rings[i];
      b.index.push(a[j], a[k], c[k], a[j], c[k], c[j]);
    }
  for (let i = 2; i < n; i++) {
    const a = rings[0],
      c = rings.at(-1);
    b.index.push(a[0], a[i], a[i - 1], c[0], c[i - 1], c[i]);
  }
  for (const d of sides)
    b.box(d * x * 0.69, deck + ride * 0.23, end - 0.52, 0.128, ride * 0.6, 0.267, ink);
}

function commercial(b, m, body, number) {
  const { width, length: l, type, kit } = m;
  const large = type === 'truck',
    x = width * 0.485,
    e = l * 0.493;
  const roof = large ? 2.709 : 2.024;
  const divider = -e + (large ? 2.021 : 1.544);
  const deck = large ? 1.035 : 0.847;
  const sill = roof * 0.583;
  b.box(0, 0.537, 0, x * 1.66, 0.397, l * 0.946, ink, rubber);
  b.loft(
    [
      [0.294, x * 0.957, -e + 0.044, divider, 0.511],
      [0.382, x, -e, divider],
      [0.759, x, -e, divider],
      [sill, x, -e + 0.054, divider],
      [roof - 0.102, x * 0.964, -e + 0.289, divider],
      [roof, x * 0.871, -e + 0.433, divider - 0.095],
    ],
    body,
    lacquer,
    0.137,
  );
  b.face(
    -1,
    0,
    (roof - 0.174 + sill) / 2,
    -e + 0.023,
    x * 1.787,
    roof - 0.174 - sill,
    white,
    glass,
    windowPane,
    0.962,
    0.222,
  );
  b.face(
    1,
    0,
    (roof - 0.213 + sill) / 2,
    divider + 0.013,
    x * 1.621,
    roof - 0.213 - sill,
    white,
    glass,
    windowPane,
  );
  b.face(-1, 0, sill - 0.251, -e - 0.01, x * 1.48, 0.24, white, vinyl, grille);
  for (const d of sides) {
    const p = [d * (x + 0.007), sill, -e + 0.195],
      q = [p[0], sill, divider - 0.158];
    const r = [d * x * 0.98, roof - 0.172, divider - 0.158],
      s = [r[0], r[1], -e + 0.407];
    if (d > 0) b.quad(q, p, s, r, white, glass, windowPane);
    else b.quad(p, q, r, s, white, glass, windowPane);
    b.box(d * x, sill - 0.088, divider - 0.264, 0.036, 0.042, 0.197, ink);
    b.box(d * x * 0.973, 0.486, 0.011, 0.04, 0.091, l * 0.303, steel, chrome);
    b.box(d * x * 0.973, 0.683, 0.011, 0.04, 0.091, l * 0.303, steel, chrome);
    b.box(d * x * 0.781, 0.58, e - 0.126, 0.413, 0.268, 0.229, ink, rubber);
  }
  mirrors(b, x, sill + 0.214, -e + 0.288, trim);
  b.box(0, deck - 0.096, (divider + e) / 2, x * 2, 0.166, e - divider - 0.087, body, lacquer);
  b.box(0, 0.431, e - 0.059, x * 1.854, 0.17, 0.12, steel, chrome);
  if (kit === 'tank' || kit === 'mixer') {
    tanker(b, x * 0.973, divider + 0.126, e - 0.142, deck, kit === 'mixer');
  } else if (['freezer', 'liftgate', 'cooler', 'canvas', 'sweeper'].includes(kit)) {
    const h = roof - deck + (large ? 0.769 : 0.538);
    const canvas = kit === 'canvas';
    const start = divider + 0.086,
      z = (start + e - 0.057) / 2;
    b.loft(
      [
        [deck - 0.047, x, start, e - 0.057],
        [deck + h - 0.121, x, start, e - 0.057],
        [deck + h, x * (canvas ? 0.72 : 0.969), start + 0.043, e - 0.099],
      ],
      canvas ? 0x456648 : ivory,
      vinyl,
      0.063,
    );
    for (const d of sides) {
      if (!canvas) {
        b.side(d, d * (x + 0.003), deck + h / 2, z, e - start - 0.18, h - 0.104, white, vinyl, 34);
        b.side(
          d,
          d * (x + 0.007),
          deck + h * 0.548,
          z,
          (e - start) * 0.697,
          h * 0.304,
          white,
          vinyl,
          kit === 'cooler' ? 31 : kit === 'freezer' ? 30 : 29,
        );
      }
      b.box(d * x * 0.951, deck + h / 2, e - 0.052, 0.063, h, 0.05, steel, chrome);
      b.box(d * x * 0.324, deck + h / 2, e - 0.03, 0.043, h * 0.942, 0.054, steel, chrome);
      b.box(d * x * 0.237, deck + h * 0.267, e + 0.006, 0.285, 0.041, 0.026, trim);
      for (const t of [0.141, 0.498, 0.867])
        b.box(d * x * 0.847, deck + h * t, e - 0.02, 0.222, 0.061, 0.026, steel, chrome);
    }
    b.box(0, deck + h / 2, e - 0.04, 0.031, h, 0.043, trim);
    b.box(0, deck + h, e - 0.068, x * 1.93, 0.066, 0.092, steel, chrome);
    b.face(1, 0, deck + h * 0.744, e + 0.012, 0.685, 0.232, white, vinyl, number);
  } else {
    const h = kit === 'tipper' ? 1.151 : 0.453;
    const z = (divider + e) / 2;
    b.box(0, deck + h / 2, e - 0.061, x * 2, h, 0.085, body, lacquer);
    b.face(1, 0, deck + h / 2, e - 0.009, 1.04, 0.291, white, vinyl, 32);
    for (const d of sides) {
      b.box(d * (x - 0.023), deck + h / 2, z, 0.061, h, e - divider - 0.112, body, lacquer);
      for (let i = 0; i < 4; i++)
        b.box(
          d * (x + 0.012),
          deck + h / 2,
          divider + 0.153 + (i * (e - divider - 0.285)) / 3,
          0.055,
          h + 0.036,
          0.052,
          steel,
          chrome,
        );
      if (kit === 'cage' || kit === 'bottles') {
        for (let i = 0; i < 7; i++)
          b.box(
            d * x,
            deck + 0.838,
            divider + 0.119 + (i * (e - divider - 0.242)) / 6,
            0.032,
            1.476,
            0.033,
            steel,
            chrome,
          );
        for (let i = 0; i < 5; i++)
          b.box(d * x, deck + 0.642 + i * 0.236, z, 0.031, 0.039, e - divider - 0.143, steel, chrome);
      }
      if (kit === 'produce' || kit === 'bottles')
        for (let i = 0; i < 3; i++) {
          const pos = z + (i - 1) * 0.75;
          b.box(
            d * 0.364,
            deck + 0.426,
            pos,
            0.63,
            0.852,
            0.644,
            kit === 'produce' ? [0x9e3423, 0x378541, 0xb1802a][i] : steel,
          );
          b.box(d * 0.364, deck + 0.881, pos, 0.668, 0.059, 0.708, kit === 'produce' ? 0xd6dcac : trim);
        }
    }
  }
  return trimEnds(b, x, e, large ? 0.694 : 0.67, number, true);
}

export function buildAuto(type, color = 0, modelId) {
  const [width, length, frame, kit] = base[type];
  const m = fleetModel(modelId) ?? { type, width, length, frame, kit };
  const id = (m.paint ?? color) & 7;
  const bus = type === 'bus',
    truck = type === 'truck',
    taxi = type === 'taxi',
    cab = m.frame === 'cabover';
  const body = taxi
    ? 0xffba09
    : bus
      ? [0x278879, 0x245ca4, 0xbd3c2b, 0x237f9a][id % 4]
      : cab && !truck
        ? 0x135698
        : truck
          ? [0xe8e6dc, 0x2771af, 0xb94622, 0x237769][id % 4]
          : palette[id];
  const number = plate + (taxi ? 8 : bus || truck ? 9 : id);
  const b = new Shell();
  const lights = (bus ? transit : cab ? commercial : passenger)(b, m, body, number);
  const radius = bus ? 0.436 : truck ? 0.448 : type === 'suv' ? 0.355 : type === 'van' ? 0.333 : 0.303;
  const front = cab ? m.length * 0.34 : m.length * (bus ? 0.285 : 0.307);
  const rear = -m.length * (cab || bus ? 0.276 : 0.304);
  const tandem = truck && ['mixer', 'tipper', 'tank'].includes(m.kit);
  tyres(b, m.width * 0.48, radius, tandem ? [-front, -rear - 0.602, -rear + 0.465] : [-front, -rear]);
  return b.geometry(m.width, m.length, lights, { radius, front, rear }, body);
}
