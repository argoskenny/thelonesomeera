import * as THREE from 'three';
import { loadShopSigns, paintShopSigns } from './shop-signs.js';
import { buildings, buildingSignTile, finishes } from './building-catalog.js';

// All signs and surface tiles are drawn into one local atlas. Each tile has a gutter for mipmaps.
export const SHOPS = [
  ['晨光早餐', '早安', '豆漿・蛋餅', '#fcba60', '#612e35'],
  ['阿春麵線', '麵線', '手作麵線', '#ff7365', '#612f42'],
  ['南街茶行', '茶行', '南街製茶', '#6ef4b9', '#15454a'],
  ['光華電器', '電器', '家庭電器', '#69dafa', '#193868'],
  ['銀河旅社', '旅社', '銀河旅社', '#fc89c5', '#472350'],
  ['小島商行', '商行', '日用百貨', '#f6df92', '#554937'],
  ['金輪車業', '車業', '機車修理', '#ff914a', '#533044'],
  ['春滿藥局', '藥局', '春滿藥局', '#8df3bd', '#245550'],
  ['星光冰室', '冰室', '剉冰甜品', '#a4b7ff', '#392958'],
  ['好味便當', '便當', '每日現做', '#ffb282', '#6b343a'],
  ['福來小吃', '小吃', '現炒小吃', '#ff6f92', '#4e243d'],
  ['永順五金', '五金', '工具材料', '#88d7e5', '#263d55'],
  ['港口海產', '海產', '現撈魚鮮', '#70e8f1', '#284863'],
  ['和風洗衣', '洗衣', '專業洗衣', '#b6b2ff', '#444469'],
  ['青葉檳榔', '檳榔', '青葉商號', '#b8ef6c', '#245243'],
  ['四季果舖', '果舖', '在地鮮果', '#ffd686', '#6a3c45'],
];
const COLS = 12,
  CELL = 168,
  PAD = 4;
const regions = new Map();
const atlasTile = {
  white: 0,
  asphalt: 1,
  tile: 2,
  shutter: 3,
  glass: 4,
  window: 5,
  scooter: 6,
  direction: 7,
  slow: 57,
  boxJunction: 58,
  busBay: 59,
  roundCover: 139,
  squareCover: 140,
  stormGrate: 141,
  brick: 124,
  metal: 125,
  timber: 126,
  screen: 127,
  tiles: 128,
  glazing: 129,
  congestion: 130,
};
export function signTile(index, kind) {
  return 8 + index * 3 + kind;
}

const vehicleLabels = [
  signTile(0, 1),
  signTile(1, 1),
  signTile(2, 1),
  signTile(3, 1),
  signTile(4, 1),
  signTile(5, 1),
  signTile(2, 2),
  signTile(9, 2),
];
export function vehicleLabelTile(index, kind) {
  const source = signTile(index, kind);
  const slot = vehicleLabels.indexOf(source);
  return slot < 0 ? source : 131 + slot;
}

export function rngFrom(seed) {
  let t = seed | 0;
  return () => {
    t = (Math.imul(t, 1664525) + 1013904223) | 0;
    return (t >>> 0) / 4294967296;
  };
}
export function createAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = COLS * CELL;
  const ctx = canvas.getContext('2d');
  let base = document.createElement('canvas');
  function tile(id, w, h, draw) {
    base.width = w;
    base.height = h;
    const b = base.getContext('2d');
    b.imageSmoothingEnabled = false;
    draw(b, w, h);
    const x = (id % COLS) * CELL,
      y = Math.floor(id / COLS) * CELL;
    ctx.imageSmoothingEnabled = false;
    const sign = (id >= 8 && id < 56) || (id >= 60 && id < 120) || id === atlasTile.congestion,
      side = CELL - PAD * 2;
    const sw = sign ? Math.round(side * Math.min(1, w / h)) : side,
      sh = sign ? Math.round(side * Math.min(1, h / w)) : side;
    const ox = Math.floor((CELL - sw) / 2),
      oy = Math.floor((CELL - sh) / 2);
    regions.set(id, [ox, oy, sw, sh]);
    ctx.drawImage(base, x + ox, y + oy, sw, sh);
    ctx.drawImage(base, 0, 0, 1, h, x, y + oy, ox, sh);
    ctx.drawImage(base, w - 1, 0, 1, h, x + ox + sw, y + oy, CELL - ox - sw, sh);
    ctx.drawImage(base, 0, 0, w, 1, x, y, CELL, oy);
    ctx.drawImage(base, 0, h - 1, w, 1, x, y + oy + sh, CELL, CELL - oy - sh);
  }
  tile(0, 8, 8, (b) => {
    b.fillStyle = '#fff';
    b.fillRect(0, 0, 8, 8);
  });
  tile(1, 96, 96, (b, w, h) => {
    const roll = rngFrom(431);
    b.fillStyle = '#dbdbe3';
    b.fillRect(0, 0, w, h);
    for (let i = 0; i < 1100; i++) {
      b.fillStyle = roll() > 0.46 ? '#bfc0cf' : '#eef0f1';
      b.fillRect(roll() * w, roll() * h, 1 + roll() * 2, 1);
    }
    b.fillStyle = '#b6baba';
    for (let i = 0; i < 6; i++) b.fillRect(i * 3, 9 + i * 2, 4, 1);
  });
  tile(2, 60, 70, (b, w, h) => {
    b.fillStyle = '#e6e1df';
    b.fillRect(0, 0, w, h);
    const roll = rngFrom(41);
    for (let i = 0; i < w; i += 6)
      for (let j = 0; j < h; j += 4) {
        b.fillStyle = roll() > 0.35 ? '#f4f2ee' : '#dcd9d8';
        b.fillRect(i, j, 5, 3);
      }
  });
  tile(3, 64, 64, (b, w, h) => {
    b.fillStyle = '#d9d1cf';
    b.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      b.fillStyle = '#777986';
      b.fillRect(0, y, w, 1);
      b.fillStyle = '#f0e8e0';
      b.fillRect(0, y + 1, w, 1);
    }
  });
  tile(4, 96, 72, (b, w, h) => {
    b.fillStyle = '#437479';
    b.fillRect(0, 0, w, h);
    b.fillStyle = '#5f9d9e';
    b.fillRect(4, 3, 38, 46);
    b.fillStyle = '#345363';
    b.fillRect(49, 4, 42, 54);
    for (let i = 0; i < 3; i++) {
      b.fillStyle = '#5d969e';
      b.fillRect(54 + 8 * i, 13 + 6 * i, 15, 2);
    }
    b.fillStyle = '#263748';
    b.fillRect(44, 0, 4, h);
    b.fillRect(0, 50, w, 3);
    b.fillStyle = '#9ac9be';
    b.fillRect(40, 28, 2, 7);
    b.fillStyle = '#ffb66d';
    b.fillRect(7, 20, 14, 11);
    b.fillStyle = '#677b83';
    b.fillRect(0, h - 4, w, 4);
  });
  tile(5, 48, 40, (b, w, h) => {
    b.fillStyle = '#315363';
    b.fillRect(0, 0, w, h);
    b.fillStyle = '#67a8aa';
    b.fillRect(3, 4, 19, 29);
    b.fillStyle = '#aac3b8';
    b.fillRect(5, 4, 6, 25);
    b.fillStyle = '#597b82';
    b.fillRect(26, 4, 19, 29);
    b.fillStyle = '#334954';
    b.fillRect(0, 30, w, 2);
    b.fillRect(22, 0, 3, h);
  });
  tile(6, 64, 64, (b) => {
    b.fillStyle = '#fff';
    b.strokeStyle = '#fff';
    b.lineWidth = 3;
    for (const x of [15, 48]) {
      b.beginPath();
      b.arc(x, 45, 8, 0, 2 * Math.PI);
      b.stroke();
    }
    b.beginPath();
    b.moveTo(7, 40);
    b.lineTo(14, 34);
    b.lineTo(26, 34);
    b.lineTo(29, 39);
    b.lineTo(39, 39);
    b.lineTo(40, 13);
    b.lineTo(48, 14);
    b.lineTo(52, 37);
    b.lineTo(45, 41);
    b.lineTo(27, 45);
    b.lineTo(17, 40);
    b.closePath();
    b.fill();
  });
  tile(7, 48, 64, (b) => {
    b.fillStyle = '#fff';
    b.beginPath();
    b.moveTo(24, 4);
    b.lineTo(43, 28);
    b.lineTo(29, 25);
    b.lineTo(29, 60);
    b.lineTo(19, 60);
    b.lineTo(19, 25);
    b.lineTo(5, 28);
    b.closePath();
    b.fill();
  });
  tile(atlasTile.slow, 64, 64, (b) => {
    b.font = 'bold 59px "PingFang TC","Microsoft JhengHei",sans-serif';
    b.fillStyle = '#fff';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.fillText('慢', 32, 34, 60);
  });
  tile(atlasTile.busBay, 32, 160, (b) => {
    b.fillStyle = '#fff';
    b.font = 'bold 30px "PingFang TC","Microsoft JhengHei",sans-serif';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    Array.from('公車停靠區').forEach((char, i) => b.fillText(char, 16, 16 + 32 * i, 30));
  });
  tile(atlasTile.boxJunction, 128, 96, (b, w, h) => {
    b.strokeStyle = '#fff';
    b.lineWidth = 2;
    b.strokeRect(1, 1, w - 2, h - 2);
    b.beginPath();
    for (let x = -h; x < w + h; x += 27) {
      b.moveTo(x, 0);
      b.lineTo(x + h, h);
      b.moveTo(x, 0);
      b.lineTo(x - h, h);
    }
    b.stroke();
  });
  // Transparent until the ironwork sprites decode.
  for (const id of [atlasTile.roundCover, atlasTile.squareCover, atlasTile.stormGrate])
    tile(id, 1, 1, () => {});
  SHOPS.forEach(([name, short, sub, accent, ink], i) => {
    const font = (n) =>
      'bold ' + n + 'px "PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif';
    tile(signTile(i, 0), 54, 190, (b, w, h) => {
      b.fillStyle = ink;
      b.fillRect(0, 0, w, h);
      b.strokeStyle = accent;
      b.lineWidth = 2;
      b.strokeRect(3, 3, w - 6, h - 6);
      b.fillStyle = accent;
      b.fillRect(7, 8, 12, 2);
      b.fillRect(w - 18, h - 11, 11, 2);
      b.font = font(37);
      b.textAlign = 'center';
      b.textBaseline = 'middle';
      [...name].forEach((c, k) => {
        b.fillStyle = accent;
        b.fillText(c, w / 2, 31 + k * 42);
      });
    });
    tile(signTile(i, 1), 260, 55, (b, w, h) => {
      b.fillStyle = i % 3 ? accent : ink;
      b.fillRect(0, 0, w, h);
      b.fillStyle = i % 3 ? ink : accent;
      b.fillRect(4, 4, w - 8, 2);
      b.fillRect(4, h - 6, w - 8, 2);
      b.font = font(37);
      b.textAlign = 'center';
      b.textBaseline = 'middle';
      [...name].forEach((c, k) => b.fillText(c, 47 + k * 54, 28));
    });
    tile(signTile(i, 2), 78, 93, (b, w, h) => {
      b.fillStyle = accent;
      b.fillRect(0, 0, w, h);
      b.strokeStyle = ink;
      b.lineWidth = 3;
      b.strokeRect(4, 4, w - 8, h - 8);
      b.fillStyle = ink;
      b.textAlign = 'center';
      b.textBaseline = 'middle';
      b.font = font(30);
      b.fillText(short, w / 2, h * 0.43);
      b.font = font(11);
      b.fillText(sub, w / 2, h * 0.72);
    });
  });
  for (const plan of buildings) {
    const [, ink, paper] = finishes[plan.finish];
    tile(buildingSignTile(plan), 156, 48, (b, w, h) => {
      b.fillStyle = ink;
      b.fillRect(0, 0, w, h);
      b.strokeStyle = paper;
      b.lineWidth = 2;
      b.strokeRect(3, 3, w - 6, h - 6);
      b.textBaseline = 'middle';
      b.textAlign = 'center';
      b.fillStyle = paper;
      b.font = 'bold 31px "PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif';
      b.fillText(plan.sign, w / 2, h / 2 + 1);
    });
  }
  tile(atlasTile.congestion, 192, 41, (b, w, h) => {
    b.fillStyle = '#252738';
    b.fillRect(0, 0, w, h);
    b.fillStyle = '#ffb655';
    b.font = 'bold 30px "PingFang TC","Microsoft JhengHei",sans-serif';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.fillText('前方車多', w / 2, h / 2 + 1);
  });
  tile(atlasTile.brick, 64, 48, (b, w, h) => {
    b.fillStyle = '#b9a79a';
    b.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6)
      for (let x = -6; x < w; x += 12) {
        b.fillStyle = ((x + 6) / 12 + y / 6) % 3 ? '#e4c1a9' : '#f2cdac';
        b.fillRect(x + (y % 12 ? 6 : 0), y, 11, 5);
      }
  });
  tile(atlasTile.metal, 64, 48, (b, w, h) => {
    b.fillStyle = '#cad1d3';
    b.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 5) {
      b.fillStyle = '#788792';
      b.fillRect(x, 0, 1, h);
      b.fillStyle = '#f0eeeb';
      b.fillRect(x + 1, 0, 1, h);
    }
  });
  tile(atlasTile.timber, 64, 48, (b, w, h) => {
    b.fillStyle = '#826c5e';
    b.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) {
      b.fillStyle = y % 2 ? '#d5b69b' : '#e1c4a6';
      b.fillRect(0, y, w, 4);
    }
  });
  tile(atlasTile.screen, 48, 48, (b, w, h) => {
    b.fillStyle = '#c8bda2';
    b.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12)
      for (let x = 0; x < w; x += 12) {
        b.fillStyle = '#526766';
        b.fillRect(x + 2, y + 2, 8, 8);
        b.fillStyle = '#b4a78d';
        b.fillRect(x + 5, y + 3, 2, 6);
        b.fillRect(x + 3, y + 5, 6, 2);
      }
  });
  tile(atlasTile.tiles, 64, 64, (b, w, h) => {
    b.fillStyle = '#bec8c8';
    b.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4)
      for (let x = 0; x < w; x += 4) {
        b.fillStyle = (x + y) % 12 ? '#e2e5df' : '#eeede4';
        b.fillRect(x, y, 3, 3);
      }
  });
  tile(atlasTile.glazing, 64, 48, (b, w, h) => {
    b.fillStyle = '#869fad';
    b.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 12) {
      b.fillStyle = '#d5ddd8';
      b.fillRect(x, 0, 2, h);
      b.fillStyle = '#758995';
      b.fillRect(x + 2, 0, 1, h);
    }
    for (let y = 0; y < h; y += 14) {
      b.fillStyle = '#53646f';
      b.fillRect(0, y, w, 2);
    }
  });
  // The same atlas carries an additive neon bloom, rendered outside the physical sign frame.
  tile(56, 96, 96, (b, w, h) => {
    const pixels = b.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const radius = Math.max(Math.abs(x - 47.5) / 47.5, Math.abs(y - 47.5) / 47.5);
        const fade = radius < 0.57 ? 0.05 : Math.max(0, 1 - (radius - 0.57) / 0.43) ** 2;
        const o = (y * w + x) * 4;
        pixels.data[o] = pixels.data[o + 1] = pixels.data[o + 2] = 255;
        pixels.data[o + 3] = Math.round(fade * 131);
      }
    b.putImageData(pixels, 0, 0);
  });
  for (const [index, source] of vehicleLabels.entries()) {
    const target = 131 + index;
    regions.set(target, regions.get(source));
    ctx.drawImage(
      canvas,
      (source % COLS) * CELL,
      Math.floor(source / COLS) * CELL,
      CELL,
      CELL,
      (target % COLS) * CELL,
      Math.floor(target / COLS) * CELL,
      CELL,
      CELL,
    );
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  let disposed = false;
  texture.addEventListener('dispose', () => {
    disposed = true;
  });
  const roadSheet = new Image();
  roadSheet.onload = () => {
    if (disposed) return;
    [atlasTile.asphalt, atlasTile.roundCover, atlasTile.squareCover, atlasTile.stormGrate].forEach((id, i) => {
      const size = roadSheet.width / 2;
      tile(id, size, size, (b) => b.drawImage(roadSheet, (i % 2) * size,
        Math.floor(i / 2) * size, size, size, 0, 0, size, size));
    });
    texture.needsUpdate = true;
  };
  roadSheet.src = new URL('./art/taiwan-road.webp', import.meta.url).href;
  loadShopSigns().then((sheet) => {
    if (!sheet || disposed) return;
    paintShopSigns(sheet, tile, SHOPS, signTile, buildings, buildingSignTile);
    texture.needsUpdate = true;
  });
  return texture;
}
const colors = new Map();
function linear(color) {
  if (!colors.has(color)) colors.set(color, new THREE.Color(color));
  return colors.get(color);
}
export class Batch {
  constructor() {
    this.p = [];
    this.c = [];
    this.u = [];
    this.i = [];
  }
  quad(a, b, c, d, col, t = 0, shade = 1) {
    const k = this.p.length / 3,
      color = linear(col),
      tx = t % COLS,
      ty = Math.floor(t / COLS);
    const [ox, oy, sw, sh] = regions.get(t) || [PAD, PAD, CELL - 2 * PAD, CELL - 2 * PAD];
    const u0 = (tx + (ox + 0.5) / CELL) / COLS,
      u1 = (tx + (ox + sw - 0.5) / CELL) / COLS,
      v0 = 1 - (ty + (oy + sh - 0.5) / CELL) / COLS,
      v1 = 1 - (ty + (oy + 0.5) / CELL) / COLS;
    for (const pos of [a, b, c, d]) {
      this.p.push(pos[0], pos[1], -pos[2]);
      this.c.push(color.r * shade, color.g * shade, color.b * shade);
    }
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  box(x, y, z, w, h, l, col, t = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      d = y + h / 2,
      e = z - l / 2,
      f = z + l / 2;
    this.quad([a, c, e], [b, c, e], [b, d, e], [a, d, e], col, t, 0.91);
    this.quad([b, c, f], [a, c, f], [a, d, f], [b, d, f], col, t, 0.49);
    this.quad([b, c, e], [b, c, f], [b, d, f], [b, d, e], col, t, 0.53);
    this.quad([a, c, f], [a, c, e], [a, d, e], [a, d, f], col, t, 0.76);
    this.quad([a, d, e], [b, d, e], [b, d, f], [a, d, f], col, t, 1.08);
    this.quad([a, c, f], [b, c, f], [b, c, e], [a, c, e], col, t, 0.52);
  }
  front(x, y, z, w, h, col, t = 0) {
    this.quad(
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      col,
      t,
    );
  }
  side(s, x, y, z, l, h, col, t = 0) {
    this.quad(
      [x, y - h / 2, z + (s * l) / 2],
      [x, y - h / 2, z - (s * l) / 2],
      [x, y + h / 2, z - (s * l) / 2],
      [x, y + h / 2, z + (s * l) / 2],
      col,
      t,
    );
  }
  top(x, y, z, w, l, col, t = 0) {
    this.quad(
      [x - w / 2, y, z - l / 2],
      [x + w / 2, y, z - l / 2],
      [x + w / 2, y, z + l / 2],
      [x - w / 2, y, z + l / 2],
      col,
      t,
    );
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
export { atlasTile };
