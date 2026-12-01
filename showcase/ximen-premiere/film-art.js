// Original print artwork. The same three printing plates feed the worktables, film and souvenir.
const W = 720,
  H = 405;
const ink = '#172a2a',
  paper = '#f1dfb5';
const mono = '"Courier New", monospace';
const serif = '"Songti TC","Noto Serif TC","PMingLiU",serif';
export const palettes = [
  ['朱砂', '#f07757', '●'],
  ['海松', '#58a59a', '◆'],
  ['琥珀', '#e7b551', '▲'],
  ['靛藍', '#738bc2', '■'],
];
export const titles = ['末班月光', '銀幕下的雨', '放映機睡著後'];
export const tracks = { steps: ['鞋底慢步', 88], shutter: ['鐵門快切', 116] };

function poly(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function line(c, a, b, color, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function type(c, t, x, y, size, color = ink, family = mono, weight = 700) {
  c.fillStyle = color;
  c.font = weight + ' ' + size + 'px ' + family;
  c.fillText(t, x, y);
}
function star(c, x, y, r, color) {
  poly(
    c,
    [
      [x, y - r],
      [x + r * 0.23, y - r * 0.22],
      [x + r, y],
      [x + r * 0.23, y + r * 0.22],
      [x, y + r],
      [x - r * 0.23, y + r * 0.22],
      [x - r, y],
      [x - r * 0.23, y - r * 0.22],
    ],
    color
  );
}
function printDots(c, x, y, w, h, color, interval = 5) {
  for (let row = y; row < y + h; row += interval) {
    for (let col = x + ((((row - y) / interval) % 2) * interval) / 2; col < x + w; col += interval)
      circle(c, col, row, 0.85, color);
  }
}
function seed(n) {
  const r = Math.sin(n * 78.23 + 18.5) * 43758.54;
  return r - Math.floor(r);
}
function redHouse(c, x, y, scale, color, detail) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  poly(
    c,
    [
      [-122, 0],
      [-106, -7],
      [-102, -45],
      [-82, -63],
      [-77, -100],
      [-48, -117],
      [-29, -135],
      [0, -150],
      [29, -135],
      [48, -117],
      [77, -100],
      [82, -63],
      [102, -45],
      [106, -7],
      [122, 0],
    ],
    color
  );
  poly(
    c,
    [
      [-92, -62],
      [-52, -85],
      [0, -92],
      [52, -85],
      [92, -62],
      [48, -77],
      [0, -82],
      [-48, -77],
    ],
    detail
  );
  poly(
    c,
    [
      [-72, -101],
      [-36, -110],
      [0, -122],
      [36, -110],
      [72, -101],
      [34, -105],
      [0, -115],
      [-34, -105],
    ],
    detail
  );
  for (let i = -3; i <= 3; i++) {
    const yy = -28 - Math.cos(i * 0.42) * 15;
    c.fillStyle = detail;
    c.beginPath();
    c.arc(i * 24, yy, 7, Math.PI, 0);
    c.lineTo(i * 24 + 7, -8);
    c.lineTo(i * 24 - 7, -8);
    c.closePath();
    c.fill();
  }
  line(c, [-90, -4], [90, -4], detail, 2);
  c.restore();
}
function houses(c, x, y, scale, color, windows) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  for (let i = 0; i < 9; i++) {
    const bw = 23 + seed(i + 51) * 17,
      bh = 22 + seed(i + 9) * 47;
    rect(c, i * 28, -bh, bw, bh, color);
    rect(c, i * 28 + 4, -bh - 6, bw * 0.65, 7, color);
    if (i % 2 === 1) line(c, [i * 28 + 5, -bh], [i * 28 + 5, -bh - 17], color, 2);
    for (let k = 0; k < 3; k++) rect(c, i * 28 + 4 + k * 8, -bh + 7, 4, 6, windows);
  }
  c.restore();
}
function registration(c) {
  c.lineWidth = 1;
  c.strokeStyle = '#172a2a70';
  for (const [x, y] of [
    [17, 17],
    [703, 17],
    [17, 388],
    [703, 388],
  ]) {
    c.beginPath();
    c.arc(x, y, 5, 0, Math.PI * 2);
    c.stroke();
    line(c, [x - 9, y], [x + 9, y], c.strokeStyle);
    line(c, [x, y - 9], [x, y + 9], c.strokeStyle);
  }
}
export function poster(
  c,
  { colors = [palettes[0][1], palettes[1][1]], title = titles[0], layers = 3, offset = 0 } = {}
) {
  const a = colors[0],
    b = colors[1];
  c.save();
  c.scale(c.canvas.width / W, c.canvas.height / H);
  rect(c, 0, 0, W, H, paper);
  if (layers >= 1) {
    c.save();
    c.translate(offset, 0);
    poly(
      c,
      [
        [29, 44],
        [447, 44],
        [374, 312],
        [29, 312],
      ],
      b
    );
    circle(c, 218, 157, 83, paper);
    circle(c, 234, 138, 73, b);
    printDots(c, 41, 58, 363, 241, paper, 8);
    poly(
      c,
      [
        [28, 269],
        [70, 251],
        [120, 261],
        [196, 223],
        [255, 242],
        [321, 210],
        [356, 230],
        [410, 203],
        [504, 284],
        [678, 299],
        [678, 312],
        [29, 312],
      ],
      b
    );
    for (let i = 0; i < 8; i++) line(c, [442 + i * 18, 52], [392 + i * 18, 224], b, 2);
    c.restore();
  }
  if (layers >= 2) {
    c.save();
    c.translate(-offset, 1);
    circle(c, 233, 159, 66, a);
    for (let y = 161; y < 224; y += 8) {
      const dx = Math.sqrt(66 * 66 - (y - 159) ** 2);
      line(c, [233 - dx, y], [233 + dx, y], paper, 1.8);
    }
    poly(
      c,
      [
        [28, 309],
        [282, 198],
        [389, 204],
        [502, 159],
        [676, 139],
        [690, 140],
        [690, 158],
        [510, 181],
        [388, 225],
        [294, 222],
        [72, 310],
      ],
      a
    );
    rect(c, 447, 45, 11, 125, a);
    rect(c, 465, 45, 4, 98, a);
    rect(c, 475, 45, 2, 76, a);
    star(c, 543, 110, 31, a);
    star(c, 591, 77, 14, a);
    star(c, 608, 118, 7, a);
    printDots(c, 490, 196, 199, 103, a, 6);
    c.restore();
  }
  if (layers >= 3) {
    houses(c, 30, 295, 0.68, ink, paper);
    houses(c, 466, 291, 0.87, ink, paper);
    redHouse(c, 342, 282, 0.91, ink, paper);
    poly(
      c,
      [
        [29, 278],
        [166, 272],
        [249, 279],
        [332, 276],
        [431, 284],
        [555, 271],
        [689, 270],
        [689, 310],
        [29, 310],
      ],
      ink
    );
    for (let i = 0; i < 5; i++) line(c, [178 + i * 93, 309], [289 + i * 42, 285], paper, 1.4);
    line(c, [28, 118], [134, 138], ink, 1.4);
    line(c, [134, 138], [255, 118], ink, 1.4);
    for (let i = 0; i < 5; i++) {
      const x = 45 + i * 44,
        y = 121 + Math.sin(i * 0.77) * 15;
      line(c, [x, y], [x, y + 7], ink, 1.2);
      circle(c, x, y + 9, 2.5, ink);
    }
    type(c, '西門町  /  特別放映', 30, 30, 11);
    type(c, 'XIMEN PICTURE WORKSHOP', 489, 30, 11);
    type(c, title, 29, 364, Math.min(47, 588 / Math.max(1, Array.from(title).length)), ink, serif, 900);
    const titleWidth = c.measureText(title).width;
    type(c, 'A XIMEN PICTURE', 34, 387, 10);
    line(c, [Math.min(524, 45 + titleWidth), 351], [579, 351], ink, 1);
    rect(c, 594, 327, 96, 50, ink);
    type(c, '晚  場', 607, 354, 17, paper, serif);
    type(c, 'OPEN-AIR', 610, 368, 9, paper);
  }
  registration(c);
  c.restore();
}
export function makePlate(options) {
  const el = document.createElement('canvas');
  el.width = W;
  el.height = H;
  poster(el.getContext('2d'), options);
  return el;
}
export function drawJoin(canvas, state) {
  const c = canvas.getContext('2d'),
    plate = makePlate({ title: state.title });
  c.save();
  c.scale(canvas.width / W, canvas.height / H);
  rect(c, 0, 0, W, H, '#1b2d2d');
  for (let i = 0; i < 3; i++) {
    const x = i * 240,
      dy = [0, 43, -45][state.panels[i]];
    c.save();
    c.beginPath();
    c.rect(x, 0, 240, H);
    c.clip();
    c.drawImage(plate, x, 0, 240, H, x, dy, 240, H);
    c.restore();
    if (i > 0) {
      c.save();
      c.setLineDash([5, 5]);
      line(c, [x, 0], [x, H], ink, 1);
      c.restore();
    }
    rect(c, x + 7, 8, 27, 22, ink);
    type(c, 'ABC'[i], x + 15, 24, 13, paper);
  }
  c.restore();
}
export function drawFloor(canvas, turned, docked) {
  const c = canvas.getContext('2d');
  c.save();
  c.scale(canvas.width / W, canvas.height / H);
  rect(c, 0, 0, W, H, '#214341');
  for (let x = 12; x < W; x += 24) line(c, [x, 0], [x, H], '#5f82744d');
  for (let y = 12; y < H; y += 24) line(c, [0, y], [W, y], '#5f82744d');
  const oct = (x, y, s) =>
    Array.from({ length: 8 }, (_, i) => [
      x + s * Math.cos((i * Math.PI) / 4 + Math.PI / 8),
      y + s * Math.sin((i * Math.PI) / 4 + Math.PI / 8),
    ]);
  const cross = [
    [-92, -24],
    [-27, -24],
    [-27, -62],
    [18, -62],
    [18, -24],
    [85, -24],
    [85, 24],
    [18, 24],
    [18, 62],
    [-27, 62],
    [-27, 24],
    [-92, 24],
  ];
  const endX = 401,
    cy = 203;
  c.save();
  c.translate(endX, cy);
  c.setLineDash([5, 6]);
  c.strokeStyle = '#e9d8b1';
  c.lineWidth = 2.5;
  c.beginPath();
  cross.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.stroke();
  c.restore();
  poly(c, oct(241, cy, 75), '#dfbba1');
  poly(c, oct(241, cy, 63), '#b95e48');
  for (let i = 0; i < 8; i++) line(c, [241, cy], oct(241, cy, 64)[i], '#e0a587', 2);
  poly(c, oct(241, cy, 21), '#dfbba1');
  c.save();
  c.translate(docked ? endX : 509, cy);
  c.rotate(turned ? Math.PI / 2 : 0);
  poly(
    c,
    cross.map(([x, y]) => [x + 3, y + 5]),
    '#122e2c'
  );
  poly(c, cross, '#e7c478');
  line(c, [-81, 0], [75, 0], '#a37a45', 2);
  line(c, [-4, -52], [-4, 52], '#a37a45', 2);
  for (let i = -72; i < 80; i += 15) line(c, [i, -19], [i, 19], '#c99b5b', 1);
  c.restore();
  type(c, '八角樓', 202, 320, 22, '#f3dbb9', serif);
  type(c, '十字樓', 456, 320, 22, '#f3dbb9', serif);
  type(c, 'THE RED HOUSE  /  PLAN STUDY', 24, 32, 12, '#ede0bf');
  type(c, 'A—A′', 24, 383, 11, '#ede0bf');
  c.restore();
}
export function drawWave(canvas, mix = 'steps', time = 0) {
  const c = canvas.getContext('2d');
  c.save();
  c.scale(canvas.width / W, canvas.height / H);
  rect(c, 0, 0, W, H, '#172c2d');
  for (let x = 22; x < W; x += 32) line(c, [x, 55], [x, H - 35], '#63878340');
  for (let y = 70; y < H - 22; y += 38) line(c, [20, y], [700, y], '#63878340');
  const pulse = tracks[mix]?.[1] ?? 88;
  type(c, 'FIELD RECORDINGS   /   STEREO', 23, 33, 13, paper);
  type(c, pulse + ' BPM', 610, 33, 13, paper);
  [0, 1].forEach((ch) => {
    const y = 119 + ch * 156,
      col = ch === 0 ? '#ef9b72' : '#8ac7b6';
    for (let i = 0; i < 153; i++) {
      const x = 62 + i * 4.05,
        pos = (i / (mix === 'steps' ? 22 : 15) + ch * 0.36) % 1;
      const env = ch === 0 ? Math.exp(-pos * 5) : Math.max(0, 1 - Math.abs(pos - 0.42) * 3.1);
      const h = 3 + (12 + seed(i + ch * 200) * 32) * env;
      line(c, [x, y - h], [x, y + h], col, 2.4);
    }
    type(c, 'AB'[ch], 25, y + 4, 14, col);
  });
  line(c, [54 + time * 623, 62], [54 + time * 623, 341], paper, 2);
  type(c, '鞋底踏點', 60, 194, 16, paper, serif);
  type(c, '鐵門刷聲', 60, 351, 16, paper, serif);
  c.restore();
}
export function drawTicket(canvas, p, img) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  c.save();
  c.scale(w / 980, h / 492);
  rect(c, 0, 0, 980, 492, '#192e2e');
  rect(c, 12, 12, 956, 468, paper);
  const a = p.colors[0],
    b = p.colors[1],
    theme = tracks[p.track] || tracks.steps;
  rect(c, 25, 27, 927, 6, a);
  type(c, '西門町・今晚首映', 39, 76, 27, ink, serif);
  type(c, 'XIMEN OPEN AIR • ADMIT ONE', 39, 100, 13, ink);
  type(c, '首映紀念票', 743, 74, 26, ink, serif);
  type(c, 'PREMIERE EDITION', 744, 96, 13, ink);
  line(c, [37, 115], [940, 115], ink, 1.5);
  c.save();
  c.beginPath();
  c.rect(38, 137, 325, 221);
  c.clip();
  if (img) {
    const sc = Math.max(325 / img.width, 221 / img.height);
    c.drawImage(
      img,
      38 + (325 - img.width * sc) / 2,
      137 + (221 - img.height * sc) / 2,
      img.width * sc,
      img.height * sc
    );
  } else c.drawImage(makePlate({ colors: p.colors, title: p.title }), 38, 137, 325, 221);
  c.restore();
  rect(c, 38, 358, 325, 26, ink);
  type(c, 'FRAME 01   /   西門紅樓', 48, 376, 12, paper);
  type(c, '片  名   /   FEATURE', 394, 159, 13);
  type(c, p.title, 390, 228, Math.min(44, 329 / Math.max(1, Array.from(p.title).length)), ink, serif);
  line(c, [394, 249], [691, 249], ink, 1);
  type(c, '配  樂', 394, 284, 15, ink, serif);
  type(c, theme[0] + '  /  ' + theme[1] + ' BPM', 470, 284, 17, ink, serif);
  type(c, '油  墨', 394, 328, 15, ink, serif);
  rect(c, 470, 306, 38, 27, a);
  rect(c, 517, 306, 38, 27, b);
  c.save();
  c.setLineDash([5, 6]);
  line(c, [719, 127], [719, 457], '#786a4f', 1.5);
  c.restore();
  circle(c, 823, 225, 61, ink);
  circle(c, 823, 225, 51, paper);
  type(c, '夜  場', 791, 222, 22, ink, serif);
  type(c, 'NIGHT SHOW', 787, 246, 13);
  const marks = p.discoveries ?? [];
  type(c, '票 背 暗 記', 751, 334, 16, ink, serif);
  const backs = [
    ['dusk', '晚霞'],
    ['misprint', '錯版'],
    ['chimney', '廠影'],
  ];
  backs.forEach(([id, l], i) => {
    const x = 770 + i * 57,
      has = marks.includes(id);
    circle(c, x, 373, 18, has ? b : '#cdbf9e');
    if (has) star(c, x, 373, 11, ink);
    else circle(c, x, 373, 12, paper);
    type(c, l, x - 15, 413, 14, ink, serif);
  });
  line(c, [38, 405], [687, 405], ink, 1);
  type(c, '臺北市電影主題公園   /   露天自由席', 39, 442, 18, ink, serif);
  for (let i = 0, x = 550; i < 41; i++) {
    const ww = 1 + Math.floor(seed(i + 103) * 4);
    rect(c, x, 420, ww, 26, ink);
    x += ww + 1;
  }
  c.restore();
}
const filmPlates = new WeakMap();
export function drawFilm(canvas, p, img, t, reduced) {
  const c = canvas.getContext('2d');
  c.save();
  c.scale(canvas.width / W, canvas.height / H);
  const base = '#0e191b',
    [a, b] = p.colors;
  rect(c, 0, 0, W, H, base);
  if (t < 3) {
    const beat = Math.ceil(3 - t),
      r = 100;
    rect(c, 0, 0, W, H, '#deceab');
    circle(c, 360, 194, r, ink);
    circle(c, 360, 194, r - 3, '#deceab');
    circle(c, 360, 194, r - 10, ink);
    circle(c, 360, 194, r - 12, '#deceab');
    line(c, [27, 194], [693, 194], ink, 1);
    line(c, [360, 27], [360, 377], ink, 1);
    const a = (t % 1) * Math.PI * 2 - Math.PI / 2;
    if (!reduced) line(c, [360, 194], [360 + Math.cos(a) * 150, 194 + Math.sin(a) * 150], ink, 2);
    type(c, String(beat), 325, 243, 132, ink, serif);
    type(c, 'XIMEN  •  PICTURE LEADER', 27, 36, 11);
  } else if (t < 9) {
    const sc = Math.max(W / img.width, H / img.height) * (reduced ? 1 : 1 + (t - 3) * 0.012);
    c.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc);
    const shade = c.createLinearGradient(0, 270, 0, 405);
    shade.addColorStop(0, '#10191a00');
    shade.addColorStop(1, '#10191ae8');
    rect(c, 0, 270, W, 135, shade);
    type(c, '你按下快門的那一刻。', 28, 365, 24, paper, serif);
    type(c, '01   /   THE RED HOUSE', 30, 388, 11, paper);
  } else if (t < 15.5) {
    const lay = t < 10 ? 1 : t < 11.15 ? 2 : 3;
    const slide = reduced ? 0 : Math.sin(Math.max(0, t - 9) * 3) * Math.max(0, 6 - (t - 9) * 2.6);
    if (!filmPlates.has(p))
      filmPlates.set(
        p,
        [1, 2, 3].map((layers) => makePlate({ title: p.title, colors: p.colors, layers }))
      );
    c.drawImage(filmPlates.get(p)[lay - 1], slide, 0, W, H);
  } else {
    const elapsed = t - 15.5,
      phase = (elapsed * (tracks[p.track]?.[1] ?? 88)) / 60;
    const size = reduced ? 1 : 1 + 0.04 * Math.exp(-((phase % 1) * 6));
    c.save();
    c.translate(W / 2, H / 2 - 20);
    c.scale(size, size);
    star(c, 0, 0, 94, b);
    circle(c, 0, 0, 52, ink);
    circle(c, 0, 0, 45, a);
    type(c, '完', -23, 17, 46, ink, serif, 900);
    c.restore();
    c.textAlign = 'center';
    type(c, p.title, W / 2, 322, 29, paper, serif, 900);
    type(c, '西門町外景   /   ' + (tracks[p.track]?.[0] ?? ''), W / 2, 354, 15, paper, serif);
  }
  c.restore();
}
