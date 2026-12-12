import * as THREE from 'three';
// Atlas for road paint, utility covers, tiled pavements, and municipal signs.
const COLS = 5,
  CELL = 256,
  PAD = 5;
const regions = new Map();
const atlasTile = {
  white: 0,
  asphalt: 1,
  tile: 2,
  paint: 3,
  concrete: 4,
  scooter: 6,
  direction: 7,
  slow: 8,
  boxJunction: 9,
  busBay: 16,
  roundCover: 17,
  squareCover: 18,
  stormGrate: 19,
  congestion: 20,
};
export function rngFrom(seed) {
  let t = seed | 0;
  return () => {
    t = (Math.imul(t, 1664525) + 1013904223) | 0;
    return (t >>> 0) / 4294967296;
  };
}
export function createAtlas(taichung = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = COLS * CELL;
  const ctx = canvas.getContext('2d');
  let base = document.createElement('canvas');
  function tile(id, w, h, draw) {
    base.width = w;
    base.height = h;
    const b = base.getContext('2d');
    b.imageSmoothingEnabled = true;
    draw(b, w, h);
    const x = (id % COLS) * CELL,
      y = Math.floor(id / COLS) * CELL;
    ctx.imageSmoothingEnabled = true;
    const sign = (id >= 10 && id <= 15) || id === 20,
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
  // The shaded edge of this tile always faces the recessed shop windows.
  tile(atlasTile.tile, 192, 240, (b, w, h) => {
    b.fillStyle = '#9b9996';
    b.fillRect(0, 0, w, h);
    const roll = rngFrom(41);
    for (let j = 0; j < h; j += 12) {
      for (let i = j % 24 ? -12 : 0; i < w; i += 24) {
        b.fillStyle = ['#f1eede', '#ddd9d3', '#dfddda', '#d2c9c0'][Math.floor(roll() * 4)];
        b.fillRect(i, j, 23.1, 11.2);
      }
    }
    const occlusion = b.createLinearGradient(0, 0, w, 0);
    occlusion.addColorStop(0, '#181d2800');
    occlusion.addColorStop(0.39, '#181d2817');
    occlusion.addColorStop(0.64, '#181d286e');
    occlusion.addColorStop(1, '#181d28c3');
    b.fillStyle = occlusion;
    b.fillRect(0, 0, w, h);
  });
  // Weather the markings without introducing transparency or flickering at distance.
  tile(atlasTile.paint, 64, 192, (b, w, h) => {
    const roll = rngFrom(365);
    b.fillStyle = '#f4f3f0';
    b.fillRect(0, 0, w, h);
    for (let i = 0; i < 880; i++) {
      b.fillStyle = roll() > 0.14 ? '#c9c7c2' : '#8d8a85';
      b.fillRect(roll() * w, roll() * h, roll() * 4, roll() * 2.1);
    }
  });
  tile(atlasTile.concrete, 192, 64, (b, w, h) => {
    const roll = rngFrom(112);
    b.fillStyle = '#e6e4e2';
    b.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) {
      b.fillStyle = roll() > 0.85 ? '#c8c5c2' : '#d7d6d5';
      b.fillRect(i, 0, 1, h * roll());
    }
    b.fillStyle = '#87888c';
    b.fillRect(0, 0, w, 6);
    b.fillRect(0, 0, 2, h);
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

  const streets = taichung
    ? [
        ['臺灣大道', 'Taiwan Blvd.'],
        ['公益路', 'Gongyi Rd.'],
        ['文心路', 'Wenxin Rd.'],
        ['英才路', 'Yingcai Rd.'],
        ['河南路', 'Henan Rd.'],
        ['黎明路', 'Liming Rd.'],
      ]
    : [
        ['萬大路', 'Wanda Rd.'],
        ['中華路', 'Zhonghua Rd.'],
        ['和平西路', 'Heping W. Rd.'],
        ['民生東路', 'Minsheng E. Rd.'],
        ['忠孝東路', 'Zhongxiao E. Rd.'],
        ['西園路', 'Xiyuan Rd.'],
      ];
  streets.forEach(([tw, en], i) =>
    tile(i + 10, 252, 98, (b, w, h) => {
      b.fillStyle = '#00674f';
      b.fillRect(0, 0, w, h);
      b.strokeStyle = '#f1f7ed';
      b.lineWidth = 3;
      b.strokeRect(3, 3, w - 6, h - 6);
      b.textAlign = 'center';
      b.fillStyle = '#fff';
      b.font = 'bold 51px "PingFang TC", "Microsoft JhengHei",sans-serif';
      b.fillText(tw, w / 2, 56, 229);
      b.font = 'bold 24px Arial,sans-serif';
      b.fillText(en, w / 2, 86, 230);
    }),
  );
  tile(atlasTile.congestion, 192, 41, (b, w, h) => {
    b.fillStyle = '#252738';
    b.fillRect(0, 0, w, h);
    b.fillStyle = '#ffb655';
    b.font = 'bold 30px "PingFang TC","Microsoft JhengHei",sans-serif';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.fillText('前方車多', w / 2, h / 2 + 1);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  let disposed = false;
  texture.addEventListener('dispose', () => {
    disposed = true;
  });
  const roadSheet = new Image();
  roadSheet.onload = () => {
    if (disposed) return;
    [atlasTile.asphalt, atlasTile.roundCover, atlasTile.squareCover, atlasTile.stormGrate].forEach(
      (id, i) => {
        const size = roadSheet.width / 2;
        tile(id, size, size, (b) =>
          b.drawImage(roadSheet, (i % 2) * size, Math.floor(i / 2) * size, size, size, 0, 0, size, size),
        );
      },
    );
    texture.needsUpdate = true;
  };
  roadSheet.src = new URL('./art/taiwan-road.webp', import.meta.url).href;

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
  top(x, y, z, w, l, col, t = atlasTile.paint) {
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
