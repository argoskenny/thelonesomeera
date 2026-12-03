import { Batch, rngFrom } from './scenery-art.js';

// All dimensions are in world metres. Keep a recognisable outline near the
// road axis so that the landmark survives portrait framing and street occlusion.
const districts = {
  morning: { seed: 217, height: 8, width: 10, colors: ['#a9afa3', '#b0a999', '#aba397'] },
  rush: { seed: 383, height: 16, width: 8, colors: ['#98aeb7', '#8c9da9', '#b0b6b4'] },
  night: { seed: 521, height: 9, width: 6, colors: ['#494466', '#514565', '#56506d'] },
  rain: { seed: 769, height: 12, width: 12, colors: ['#81949d', '#778d98', '#899ca4'] },
  hell: { seed: 947, height: 22, width: 7, colors: ['#a28c91', '#927f8c', '#a18f9b'] },
  gridlock: { seed: 1061, height: 23, width: 10, colors: ['#51455d', '#57495e', '#655165'] },
};

function neighborhood(b, theme, district) {
  const r = rngFrom(district.seed);
  for (const depth of [175, 153]) {
    for (let x = -190; x < 190;) {
      const w = 4 + r() * district.width;
      const h = 3 + r() * district.height * (depth === 175 ? 1 : 0.7);
      const z = depth + r() * 5;
      const color = district.colors[Math.floor(r() * district.colors.length)];
      b.box(x, h / 2, z, w, h, 5, color);
      if (theme === 'morning') {
        b.box(x + w * 0.22, h + 0.9, z, 1.9, 1.8, 1.8, '#9a9991');
      } else if (theme === 'gridlock' || theme === 'night') {
        for (let y = 2; y < h - 1; y += 2.5)
          if (r() > 0.35) b.front(x, y, z - 2.53, w * 0.48, 0.45, '#a78d85');
      }
      x += w * 0.94;
    }
  }
}

function hills(b) {
  for (const [z, base, phase, color] of [[201, 23, 2, '#939fa4'], [188, 16, 0, '#829994']]) {
    for (let x = -193; x <= 193; x += 3) {
      const h = Math.round(base + 7 * Math.cos(x / 25 + phase) + 4 * Math.sin(x / 13));
      b.front(x, h / 2, z, 3.03, h, color);
    }
  }
}

function civicClock(b) {
  const x = -5, z = 145;
  b.box(x, 9, z, 19, 18, 6, '#9c8a80');
  b.box(x, 13, z, 6.8, 26, 6.4, '#b09e8f');
  b.box(x, 26.8, z, 8, 1.6, 7, '#7a8990');
  b.front(x, 22, z - 3.23, 4.1, 4.1, '#eee0b6');
  b.front(x, 22.6, z - 3.28, 0.45, 1.6, '#586373');
  b.front(x + 0.7, 22, z - 3.29, 1.5, 0.45, '#586373');
  for (let i = 0; i < 3; i++) b.box(x, 28 + i, z, 6 - 1.6 * i, 1, 5 - i, '#748387');
}

function temple(b) {
  const z = 141;
  for (let tier = 0; tier < 3; tier++) {
    const y = 13 + tier * 6.3, w = 23 - tier * 6;
    b.box(3, y - 3, z, w * 0.65, 6, 5, '#955755');
    for (let step = 0; step < 4; step++)
      b.box(3, y + step * 0.78, z, w - step * 2.1, 0.85, 6 - step, step ? '#75516a' : '#e39963');
    for (const sign of [-1, 1]) {
      const edge = 3 + sign * w / 2;
      b.box(edge, y + 0.8, z, 1.3, 1.7, 2, '#c48b67');
      b.box(edge + sign * 0.6, y + 1.9, z, 0.8, 1.1, 1, '#e0a26a');
    }
  }
  b.box(3, 30, z, 0.9, 3.4, 1, '#efb777');
}

// A flat diagonal ribbon for bridge stays and crane braces on the far plane.
function beam(b, x1, y1, x2, y2, z, width, color) {
  const scale = width / (2 * Math.hypot(x2 - x1, y2 - y1));
  const dx = (y1 - y2) * scale, dy = (x2 - x1) * scale;
  b.quad([x1-dx,y1-dy,z], [x2-dx,y2-dy,z], [x2+dx,y2+dy,z], [x1+dx,y1+dy,z], color);
}

function riverBridge(b) {
  for (const x of [-5, 48]) {
    for (const side of [-1, 1]) {
      beam(b, x + side * 4, 0, x, 34, 142, 1.9, '#768791');
      for (let i = 1; i <= 4; i++)
        beam(b, x, 32 - i, x + side * (5 + i * 3.8), 13, 141.8, 0.52, '#aebcc0');
    }
  }
  b.box(8, 12.4, 143, 142, 1.5, 4, '#657e8a');
}

function financialDistrict(b, x) {
  b.box(x, 6, 146, 6, 12, 5, '#867981');
  for (let i = 0; i < 7; i++) {
    const w = 5.4 - i * 0.34, y = 12 + i * 2.9;
    b.box(x, y + 1.2, 146, w, 2.6, w, '#677e83');
    b.box(x, y + 2.55, 146, w + 0.5, 0.55, w + 0.5, '#b8aca2');
  }
  b.box(x, 34.6, 146, 0.85, 5, 1, '#73838b');
  b.box(x, 38, 146, 0.32, 2.5, 0.5, '#b6a29a');
}

function interchange(b) {
  for (const [x, y, slope] of [[-22, 10, 0.09], [16, 15, -0.08]]) {
    beam(b, x - 54, y - 54*slope, x + 54, y + 54*slope, 140, 1.9, '#807483');
    for (let offset = -45; offset <= 45; offset += 15) {
      const h = y + offset * slope;
      b.box(x + offset, h / 2, 142, 2, h, 3, '#625c70');
    }
  }
  for (const [x, h, dir] of [[-6, 32, 1], [15, 26, -1]]) {
    const color = '#bc886d';
    b.box(x, h / 2, 148, 1, h, 1.1, color);
    b.box(x + dir * 4.5, h, 148, 18, 0.95, 1, color);
    b.box(x - dir * 3.8, h - 0.7, 148, 2.5, 1.9, 1.6, '#998691');
    beam(b, x, h + 3, x + dir * 12, h, 147.8, 0.45, color);
    beam(b, x - dir * 4, h, x, h + 3, 147.8, 0.5, color);
    b.box(x, h + 3, 148, 0.7, 0.7, 0.7, '#ffc09b');
  }
}

export function makeHorizon(theme) {
  const b = new Batch();
  neighborhood(b, theme, districts[theme] ?? districts.gridlock);
  switch (theme) {
    case 'morning': hills(b); break;
    case 'rush': civicClock(b); break;
    case 'night': temple(b); break;
    case 'rain': riverBridge(b); break;
    case 'gridlock': interchange(b); break;
    default: financialDistrict(b, theme === 'menu' ? 11 : 5);
  }
  return b.geometry();
}
