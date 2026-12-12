// Original pixel-painted shopfronts, windows and signs in a single scene atlas.
import * as THREE from 'three';
import { landmarks, roads, stops } from './world.js';
import { buildingKits, buildingSigns } from './building-kit.js';
import { neighborhoodDesigns } from './neighborhood-architecture.js';

let signSheet;
export function getSignSheet() {
  return signSheet;
}
export async function loadSignSheet() {
  const image = new Image();
  image.src = globalThis.__hrtArt?.['art/taiwan-voxel-signs.webp'] ?? new URL('./art/taiwan-voxel-signs.webp', document.baseURI).href;
  await image.decode();
  signSheet = image;
}

export function random(seed) {
  let state = seed >>> 0;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const shopNames = [
  '永順車業',
  '福記麵線',
  '吉祥藥局',
  '山嵐茶行',
  '阿春水餃',
  '台北電器',
  '小島花店',
  '信義洗衣',
  '東光五金',
  '金輪鐘錶',
  '南門雜貨',
  '寶島冰室',
  '北城食堂',
  '白日珈琲',
  '晴天旅社',
  '巷仔口',
  '青田書屋',
  '日光商行',
  '松仁眼鏡',
  '丹青百貨',
  '松高廣場',
  '城市便利店',
];
const tones = [
  ['#efc567', '#472c30'],
  ['#bb4945', '#ffebba'],
  ['#248b81', '#ffebc4'],
  ['#334f69', '#ffe1a4'],
  ['#eacca1', '#713d3a'],
  ['#ed8061', '#462d42'],
  ['#edaf9c', '#4a4159'],
  ['#154c55', '#bee7cb'],
  ['#c5ceb2', '#37464c'],
];
const walls = [
  '#b7a895',
  '#c7b2a7',
  '#d0bb9e',
  '#a2a9a1',
  '#c5b5a6',
  '#b69d8b',
  '#ac9183',
  '#bec1b2',
  '#afaca1',
  '#bba399',
  '#b3bdad',
  '#cab692',
];
const glass = ['#54828a', '#649099', '#658295', '#4c7783', '#556977', '#79979a'];
// Wall families wrap around all four faces so approach angles still read as one building.
const facadeGroups = {
  brick: ['brick', 'post'],
  timber: ['herb', 'house'],
  tile: ['walkup', 'flats'],
  tin: ['works', 'mill', 'market'],
  terrazzo: ['cafe', 'cinema'],
  porcelain: ['clinic', 'laundry'],
  concrete: ['hall', 'gallery'],
  glass: ['office'],
};
for (const [kit, , , facade] of neighborhoodDesigns) facadeGroups[facade].push(kit);
export const kitWall = Object.fromEntries(
  Object.entries(facadeGroups).flatMap(([group, kits]) => kits.map((kit) => [kit, 'facade-' + group])),
);
export function makeAtlas() {
  const canvas = document.createElement('canvas');
  const cw = 256, ch = 128;
  const signNames = [
    ...new Set([
      ...shopNames,
      ...landmarks.map((l) => l.name),
      ...buildingSigns,
      ...stops.map((s) => s.name),
      '台北世界貿易中心',
      '臺北市政府',
      '四四南村',
      '信義廣場',
      '台北 101',
      '臺北捷運',
      '國父紀念館',
      '福安宮',
      '信義學苑',
      '單車租借',
    ]),
  ];
  const roadNames = [...new Set(roads.map((r) => r.name))];
  const restaurants = stops.filter((s) => s.kind === 'restaurant');
  // 18 existing walls, 8 shops, 16 vertical signs, 3 food signs, 4 skyline
  // walls, 2 Taipei 101 tiles, and 8 new decorative materials.
  const fixedTiles = 59;
  const slotCount =
    fixedTiles +
    Object.keys(facadeGroups).length +
    Object.keys(buildingKits).length +
    signNames.length +
    restaurants.length +
    roadNames.length;
  // Keep the enlarged atlas nearly square, within a 4096 px mobile texture.
  const cols = Math.ceil(Math.sqrt(slotCount * ch / cw));
  canvas.width = cols * cw;
  canvas.height = Math.ceil(slotCount / cols) * ch;
  const c = canvas.getContext('2d'),
    slots = new Map();
  let n = 0;
  function tile(id, draw) {
    const x = (n % cols) * cw,
      y = Math.floor(n / cols) * ch;
    if (y + ch > canvas.height) throw new Error('city atlas exhausted');
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, cw, ch);
    c.clip();
    draw(c);
    c.restore();
    slots.set(id, [
      (x + 1) / canvas.width,
      1 - (y + ch - 1) / canvas.height,
      (x + cw - 1) / canvas.width,
      1 - (y + 1) / canvas.height,
    ]);
    n++;
  }
  function rect(color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 18; i++)
    tile('wall' + i, () => {
      const r = random(950 + i),
        office = i >= 12;
      rect(office ? glass[i % 6] : walls[i], 0, 0, 256, 128);
      if (!office) {
        c.globalAlpha = 0.27;
        for (let y = 0; y < 128; y += 4) {
          rect('#795f54', 0, y, 256, 1);
          for (let x = (y % 8) * 2; x < 256; x += 16) rect('#7d6961', x, y, 1, 4);
        }
        c.globalAlpha = 1;
      }
      const floors = office ? 6 : 3,
        bays = office ? 8 : 4;
      const fw = 256 / bays,
        fh = 128 / floors;
      for (let k = 0; k < floors; k++)
        for (let j = 0; j < bays; j++) {
          const px = Math.round(j * fw + (office ? 2 : 9)),
            py = Math.round(k * fh + (office ? 2 : 6));
          const w = fw - (office ? 4 : 18),
            h = fh - (office ? 5 : 14);
          const lit = r() < 0.21;
          rect(office ? '#4e6268' : '#796e68', px - 2, py - 2, w + 4, h + 5);
          const shades = office
            ? ['#65929b', '#557985', '#8ea8aa', '#768d96', '#669098']
            : ['#5b737d', '#68777c', '#879592', '#6c7d87', '#819592'];
          rect(
            lit ? ['#d9c291', '#ecca95', '#edcf9a'][j % 3] : shades[Math.floor(r() * shades.length)],
            px,
            py,
            w,
            h,
          );
          c.globalAlpha = 0.45;
          rect(lit ? '#fff0b4' : '#b9d7d2', px + 3, py + 1, w * (0.15 + r() * 0.32), h - 2);
          if (!office && r() < 0.3) rect('#d7c9b8', px + w * 0.65, py, w * 0.31, h);
          c.globalAlpha = 1;
          rect(office ? '#475d63' : '#545f62', px + w * 0.52, py, office ? 1.5 : 2, h);
          rect(office ? '#71898a' : '#e0d0b7', px - 3, py + h + 1, w + 6, 2);
          if (!office && i % 3 !== 1) {
            for (let s = 0; s < 5; s++) rect('#9b9c91', px + (s * (w - 2)) / 4, py + h * 0.45, 1.4, h * 0.56);
            rect('#b6b5a5', px, py + h * 0.42, w, 2);
          }
          if (!office && r() < 0.35) {
            rect('#6e716d', px + w - 9, py + h - 2, 13, 8);
            rect('#c5c5ae', px + w - 10, py + h - 3, 13, 7);
            for (let s = 0; s < 4; s++) rect('#6c7677', px + w - 8 + s * 2, py + h - 2, 1, 4);
          }
        }
      if (!office) {
        rect('#9e9b87', 2, 0, 3, 128);
        rect('#e1d2b7', 5, 0, 2, 128);
      }
    });
  const facadeTones = {
    brick: ['#aa6d5a', '#cda58c', '#e1c398'],
    timber: ['#936f59', '#705640', '#c99f70'],
    tile: ['#b4baa7', '#9ea997', '#ded3b7'],
    tin: ['#8a9c99', '#687f80', '#b7c2b3'],
    terrazzo: ['#d0bba1', '#ad9c8b', '#e8d6b0'],
    porcelain: ['#8caaa0', '#b2c4ae', '#e6e1c5'],
    concrete: ['#b7a893', '#a09480', '#e1d0a6'],
    glass: ['#678b8c', '#85a3a2', '#a4b3a7'],
  };
  for (const [theme, [base, joint, trim]] of Object.entries(facadeTones)) {
    tile('facade-' + theme, () => {
      rect(base, 0, 0, 256, 128);
      if (theme === 'brick' || theme === 'tile' || theme === 'porcelain') {
        const bw = theme === 'brick' ? 17 : 8,
          bh = theme === 'brick' ? 6 : 8;
        for (let y = 0; y < 128; y += bh) {
          rect(joint, 0, y, 256, 1);
          for (let x = theme === 'brick' && (y / bh) % 2 ? -bw / 2 : 0; x < 256; x += bw)
            rect(joint, x, y, 1, bh);
        }
      } else if (theme === 'timber' || theme === 'tin') {
        for (let x = 0; x < 256; x += theme === 'tin' ? 5 : 12)
          rect(joint, x, 0, theme === 'tin' ? 1 : 2, 128);
      } else if (theme === 'terrazzo') {
        const speckle = random(2256);
        for (let i = 0; i < 510; i++) rect(i % 3 ? joint : trim, speckle() * 256, speckle() * 128, 1.4, 1);
      }
      const bays = theme === 'glass' ? 8 : theme === 'timber' ? 3 : 4,
        floors = theme === 'glass' ? 4 : 2;
      const fw = 256 / bays,
        fh = 128 / floors;
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < bays; i++) {
          const px = fw * (i + 0.13),
            py = fh * (j + 0.16),
            ww = fw * 0.72,
            hh = fh * 0.61;
          if (theme === 'brick') {
            rect(trim, px + ww * 0.18, py - 5, ww * 0.64, 3);
            rect(trim, px + ww * 0.09, py - 3, ww * 0.82, 3);
          }
          rect(trim, px - 2, py - 1, ww + 4, hh + 4);
          rect('#567477', px, py, ww, hh);
          rect(theme === 'timber' ? '#968a72' : '#85a09b', px + 2, py + 2, ww * 0.43, hh - 5);
          rect(theme === 'brick' ? '#6c5a4a' : joint, px + ww / 2, py, 2, hh);
          if (theme === 'tile' || theme === 'timber') {
            for (let k = 1; k < 5; k++)
              rect(theme === 'timber' ? '#785b47' : '#bcc0aa', px + (k * ww) / 5, py + 1, 1.4, hh - 2);
          }
          if (theme === 'concrete' || theme === 'terrazzo') rect(trim, fw * i, py + hh + 3, fw, 3);
          if (theme === 'tin') rect('#64767a', px - 4, py - 3, ww + 8, 4);
        }
      if (theme === 'brick') for (let x = 0; x < 256; x += 10) rect(trim, x, 2, 6, 4);
    });
  }
  for (let k = 0; k < 8; k++)
    tile('store' + k, () => {
      const r = random(k + 1144);
      rect('#3a4748', 0, 0, 256, 128);
      for (let j = 0; j < 6; j++) {
        const x = j * 43;
        rect(['#667977', '#4f6467', '#65777b', '#735f51'][Math.floor(r() * 4)], x + 3, 5, 39, 108);
        if (k === 2 || k === 5) {
          rect(k === 2 ? '#9da19a' : '#8b8076', x + 3, 6, 39, 109);
          for (let y = 8; y < 111; y += 7) rect('#656e6c', x + 2, y, 40, 1);
        } else {
          rect('#8faaa4', x + 5, 8, 5, 70);
          rect('#a6b7a7', x + 3, 80, 39, 3);
          for (let w = 0; w < 3; w++)
            rect(['#d9b37b', '#ad7b6e', '#c7c0a1'][w], x + 7 + w * 8, 52 + r() * 5, 5, 9 + r() * 13);
          rect('#b0a083', x + 4, 65, 38, 3);
          if (j % 3 === 1) rect('#f1d6a0', x + 8, 12, 22, 21);
        }
      }
      rect('#a3a18b', 0, 118, 256, 8);
    });
  function lettering(name, bg, ink, vertical, sub, roadSign = false) {
    if (signSheet && !roadSign) {
      let hash = 0;
      for (const char of name) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
      const style = hash % 16;
      c.drawImage(signSheet, (style % 4) * 256, Math.floor(style / 4) * 128, 256, 128, 0, 0, 256, 128);
      c.fillStyle = '#fff1c5';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (vertical) {
        const chars = [...name].slice(-4);
        c.save();
        c.scale(3, 1);
        c.font = '900 24px "PingFang TC",sans-serif';
        chars.forEach((char, i) => c.fillText(char, 128 / 3, 26 + (i + 0.5) * 92 / chars.length));
        c.restore();
      } else {
        c.font = '900 45px "PingFang TC",sans-serif';
        c.fillText(name, 128, 74, 185);
      }
      return;
    }
    rect(bg, 0, 0, 256, 128);
    rect(ink, 3, 4, 250, 2);
    rect(ink, 3, 122, 250, 2);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink;
    const family = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
    if (vertical) {
      // Compressed horizontally in the atlas, restored on tall hanging panels.
      c.save();
      c.scale(3.1, 0.65);
      c.font = '900 40px ' + family;
      const chars = [...name].slice(-4);
      chars.forEach((g, i) => c.fillText(g, 41, ((i + 0.5) * 192) / chars.length));
      c.restore();
    } else {
      c.font = '900 ' + Math.min(55, Math.floor(235 / name.length)) + 'px ' + family;
      c.fillText(name, 128, 57, 235);
      c.font = 'bold 15px monospace';
      c.fillText(sub, 128, 103, 220);
      rect(ink, 18, 98, 19, 2);
      rect(ink, 219, 98, 19, 2);
    }
  }
  signNames.forEach((s, i) => {
    const [bg, ink] = tones[i % tones.length];
    tile('sign' + s, () =>
      lettering(
        s,
        bg,
        ink,
        false,
        ['XINYI   •   TAIPEI', 'TAIPEI  /  EST. 1988', 'TAIWAN   110', 'LOCAL   •   SHOP'][i % 4],
      ),
    );
    if (i < 16) tile('blade' + i, () => lettering(s, bg, ink, true, ''));
  });
  for (const s of restaurants)
    tile('foodBlade' + s.name, () => lettering(s.name.slice(-3), '#a33228', '#ffdc94', true, ''));
  for (const [kit, [, name]] of Object.entries(buildingKits)) {
    tile('kitBlade' + kit, () => lettering(name, '#355c56', '#f2d9a8', true, ''));
  }
  tile('kit-flower', () => {
    rect('#eee1bc', 0, 0, 256, 128);
    for (let y = 0; y < 128; y += 32)
      for (let x = 0; x < 256; x += 32) {
        rect('#8aab99', x, y, 32, 2);
        rect('#8aab99', x, y, 2, 32);
        for (const [dx, dy] of [
          [9, 4],
          [18, 9],
          [13, 19],
          [4, 14],
        ])
          rect('#558b85', x + dx, y + dy, 8, 8);
        rect('#ca8a62', x + 12, y + 12, 6, 6);
      }
  });
  tile('kit-lattice', () => {
    rect('#475c58', 0, 0, 256, 128);
    for (let x = 0; x < 256; x += 24) {
      rect('#936648', x, 0, 4, 128);
      for (let y = 0; y < 128; y += 28) {
        rect('#bb8c59', x, y + 3, 24, 3);
        rect('#b18b62', x + 11, y + 3, 3, 13);
        rect('#a77650', x + 11, y + 14, 13, 3);
      }
    }
  });
  tile('kit-breeze', () => {
    rect('#d3c9ad', 0, 0, 256, 128);
    for (let j = 0; j < 4; j++)
      for (let i = -1; i < 9; i++) {
        const x = i * 32 + (j % 2) * 16,
          y = j * 32;
        rect('#65756b', x + 4, y + 4, 24, 24);
        rect('#829387', x + 7, y + 8, 17, 17);
        rect('#c9be9e', x + 12, y + 3, 4, 14);
        rect('#c9be9e', x + 14, y + 14, 13, 4);
      }
  });
  tile('kit-shutter', () => {
    rect('#67847e', 0, 0, 256, 128);
    for (let y = 0; y < 128; y += 8) {
      rect('#415f5c', 0, y, 256, 2);
      rect('#9aae99', 0, y + 2, 256, 1);
    }
    rect('#e2cf91', 114, 106, 28, 4);
  });
  tile('kit-ribbon', () => {
    rect('#506c72', 0, 0, 256, 128);
    for (let x = 0; x < 256; x += 32) {
      rect('#829f9e', x + 2, 6, 27, 112);
      rect('#aad0be', x + 4, 9, 5, 57);
      rect('#bed1be', x, 77, 32, 3);
    }
  });
  tile('kit-clock', () => {
    rect('#ac674e', 0, 0, 256, 128);
    c.fillStyle = '#eee1c1';
    c.beginPath();
    c.ellipse(128, 64, 115, 56, 0, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      rect('#57594e', 126 + 97 * Math.sin(a), 61 - 45 * Math.cos(a), 6, 5);
    }
    rect('#514e45', 124, 29, 7, 39);
    rect('#514e45', 128, 62, 43, 5);
  });
  tile('kit-porthole', () => {
    rect('#d8c6a0', 0, 0, 256, 128);
    for (const [r, color] of [
      [54, '#657a76'],
      [47, '#a1b8ae'],
      [38, '#628480'],
    ]) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(128, 64, r * 2, r, 0, 0, Math.PI * 2);
      c.fill();
    }
    rect('#bfd2b9', 80, 49, 9, 37);
  });
  tile('kit-mural', () => {
    rect('#b9ccbb', 0, 0, 256, 128);
    for (let y = 0; y < 128; y += 8)
      for (let x = 0; x < 256; x += 8) {
        let col;
        if (y > 68 + 21 * Math.sin(x / 31)) col = '#56847a';
        if (y > 95 + 12 * Math.sin(x / 25)) col = '#526e75';
        if ((x - 170) ** 2 + (y - 31) ** 2 < 440) col = '#dca362';
        if (col) rect(col, x, y, 8, 8);
        rect('#cdbda5', x, y, 1, 8);
        rect('#cdbda5', x, y, 8, 1);
      }
  });
  tile('menu', () => {
    if (signSheet) c.drawImage(signSheet, 0, 128, 256, 128, 0, 0, 256, 128);
    else rect('#354e48', 0, 0, 256, 128);
    rect('#f9c779', 6, 5, 244, 3);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffe4b4';
    c.font = '900 32px "PingFang TC",sans-serif';
    c.fillText('今日便當', 128, 29);
    c.font = 'bold 20px "PingFang TC",sans-serif';
    c.fillText('招牌排骨   110', 128, 65);
    c.fillText('滷香雞腿   120', 128, 96);
  });
  tile('flag', () => lettering('便當外帶', '#c24031', '#ffe19d', true, ''));
  tile('visit', () => lettering('營業中', '#b34432', '#ffe7be', false, 'OPEN'));
  const english = [
    'Zhongxiao E. Rd.',
    'Songgao Rd.',
    'Songshou Rd.',
    'Xinyi Rd.',
    'Songqin St.',
    'Keelung Rd.',
    'City Hall Rd.',
    'Zhuangjing Rd.',
    'Songzhi Rd.',
    'Songren Rd.',
    'Songde Rd.',
    'Songren Lane',
    'Zhongxiao Lane',
    'Xinyi Lane',
  ];
  roadNames.forEach((s, i) =>
    tile('road' + s, () => lettering(s, '#176956', '#f3eddb', false, english[i] || 'XINYI DIST.', true)),
  );
  for (let i = 0; i < 4; i++)
    tile('basin' + i, () => {
      const r = random(427 + i),
        office = i === 3;
      rect(['#a5a397', '#ada89c', '#a19c90', '#889d9c'][i], 0, 0, 256, 128);
      const rows = office ? 7 : 4,
        cols = office ? 9 : 5;
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < cols; k++) {
          const w = 256 / cols,
            h = 128 / rows,
            x = k * w,
            y = j * h;
          const window = r() < 0.13 ? '#c8b995' : office ? '#849996' : '#939d98';
          rect(window, x + w * 0.12, y + h * 0.16, w * 0.68, h * 0.59);
          rect('#989e94', x + w * 0.45, y + h * 0.18, 2, h * 0.53);
          rect(office ? '#a8af9e' : '#b7b1a2', x + 1, y + h * 0.83, w - 2, 2);
        }
    });
  tile('towerglass', () => {
    const r = random(101);
    rect('#467e7a', 0, 0, 256, 128);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 14; i++) {
        const x = i * 18.3,
          y = j * 64;
        rect(pickColor(), x + 1, y + 3, 16.1, 57);
        rect('#76a396', x + 2, y + 5, 2.1, 49);
        if (r() > 0.81) rect('#b9bf87', x + 7, y + 9, 7, 15);
        rect('#477d76', x + 1, y + 33, 16, 2);
      }
    function pickColor() {
      return ['#4e9088', '#629c94', '#43877e', '#72a895'][Math.floor(r() * 4)];
    }
  });
  tile('101', () => lettering('101', '#257c79', '#dce5c3', false, 'TAIPEI'));
  const m = new THREE.CanvasTexture(canvas);
  m.colorSpace = THREE.SRGBColorSpace;
  m.anisotropy = 4;
  return { texture: m, uv: (id) => slots.get(id) };
}
