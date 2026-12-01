// The sign painter's sheet. All of the lettering, lithographs and shop graphics
// are drawn locally, so shopfronts and the player's billboard share one atlas.
import * as THREE from 'three';
import { makePlate } from './film-art.js';

const W = 512;
const H = 256;
const PAPER = '#f9e8bc';
const BLACK = '#172c36';
const VERMILION = '#e86442';
const GOTHIC = '"PingFang TC", "Noto Sans TC", sans-serif';

export function createStreetPrint() {
  const sheet = document.createElement('canvas');
  sheet.width = W * 4;
  sheet.height = H * 8;
  const g = sheet.getContext('2d');
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const slots = new Map();

  function paint(name, fn) {
    if (!slots.has(name)) slots.set(name, slots.size);
    const id = slots.get(name);
    g.save();
    g.translate((id % 4) * W, Math.floor(id / 4) * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    fn(g);
    g.restore();
    map.needsUpdate = true;
  }
  function lettering(str, x, y, size, fill, opt = {}) {
    g.font = `${opt.weight || '800'} ${size}px ${opt.family || GOTHIC}`;
    g.fillStyle = fill;
    g.textAlign = opt.align || 'left';
    g.textBaseline = 'middle';
    g.fillText(str, x, y, opt.max || W - 16);
  }
  function rect(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  function disc(x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  function poly(points, col) {
    g.fillStyle = col;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  }
  function sign(id, title, sub, bg, fg) {
    paint(id, () => {
      rect(0, 0, W, H, bg);
      rect(9, 13, 4, H - 26, fg);
      rect(W - 13, 13, 4, H - 26, fg);
      g.save();
      g.translate(W / 2, 0);
      g.scale(0.67, 1);
      lettering(title, 0, 102, 100, fg, { align: 'center', max: 640 });
      lettering(sub, 0, 195, 25, fg, { family: 'monospace', align: 'center', weight: 'bold', max: 680 });
      g.restore();
      for (const x of [29, 43, 469, 483]) disc(x, 125, 3.25, fg);
    });
  }

  paint('exit', () => {
    rect(0, 0, W, H, '#304e58');
    rect(8, 19, 2, 218, PAPER);
    rect(501, 19, 2, 218, PAPER);
    g.save();
    g.scale(0.44, 1);
    lettering('西門站', 364, 106, 112, PAPER);
    lettering('X I M E N   S T A T I O N', 369, 197, 32, PAPER, { family: 'monospace', max: 700 });
    // A small window-and-track glyph for this fictional station sign.
    g.strokeStyle = PAPER;
    g.lineWidth = 9;
    g.strokeRect(167, 60, 104, 108);
    rect(174, 115, 91, 9, PAPER);
    disc(195, 146, 8, PAPER);
    disc(242, 146, 8, PAPER);
    poly(
      [
        [179, 177],
        [194, 177],
        [169, 202],
        [155, 202],
      ],
      PAPER
    );
    poly(
      [
        [252, 177],
        [268, 177],
        [290, 202],
        [274, 202],
      ],
      PAPER
    );
    g.restore();
  });
  paint('six', () => {
    rect(0, 0, W, H, '#eab945');
    lettering('6', W / 2, 114, 190, BLACK, { align: 'center', family: 'Arial', weight: 900 });
    lettering('出口  EXIT', W / 2, 224, 25, BLACK, { align: 'center' });
  });
  sign('red', '西門紅樓', 'THE RED HOUSE   /   1908', '#762f2e', '#f8d599');
  sign('cinema', '彗星戲院', 'C O M E T   C I N E M A', '#166c6c', PAPER);
  paint('marquee', () => {
    rect(0, 0, W, H, '#2d6c6e');
    for (const y of [23, 226]) rect(8, y, 496, 7, '#dfbd83');
    for (const [i, ch] of [...'彗星戲院'].entries()) {
      g.save();
      g.translate(177 + i * 52, 0);
      g.scale(0.24, 1);
      lettering(ch, 0, 129, 156, PAPER, { align: 'center' });
      g.restore();
    }
    for (const x of [59, 99, 409, 449]) {
      poly(
        [
          [x, 84],
          [x + 3, 120],
          [x + 11, 128],
          [x + 3, 140],
          [x, 174],
          [x - 3, 140],
          [x - 11, 128],
          [x - 3, 120],
        ],
        '#e5bc7d'
      );
    }
  });
  sign('ink', '孔版印刷', 'TWO INKS   /   PRINT STUDIO', '#d35649', PAPER);
  sign('sound', '音響唱片', 'STEREO   /   SOUND RECORDS', '#e5b750', BLACK);
  sign('park', '露天放映', 'OPEN-AIR PICTURE GARDEN', '#394c50', PAPER);
  [
    ['milk', '白日豆乳', 'SOY MILK', '#fbdb8a', '#ad4432'],
    ['radio', '星星電器', 'RADIO DEPT.', '#468b92', '#f3e5ab'],
    ['book', '山海書店', 'BOOKS & FILMS', '#edcc84', '#274555'],
    ['tea', '半島茶室', 'TEA PARLOUR', '#b3524e', '#f6dfb2'],
    ['tailor', '日和洋服', 'TAILOR MADE', '#4f6767', PAPER],
    ['film', '銀光照相', 'PHOTO STUDIO', '#edb559', '#6b352e'],
    ['ice', '冰果室', 'FRUIT & ICE', '#ead4a1', '#336b64'],
    ['noodle', '巷口麵館', 'NOODLE BAR', '#a8473c', '#ffe3b2'],
  ].forEach((row) => sign(...row));

  // An octagonal elevation with English-bond brickwork and three recessed arches.
  paint('redwall', () => {
    rect(0, 0, W, H, '#a44e3c');
    for (let row = 0; row < 27; row++) {
      for (let i = -1; i <= 13; i++) {
        const x = i * 43 + (row % 2) * 21;
        const tint = ['#ad5441', '#bd664c', '#ad5541', '#a24b3a', '#b36046'][(row * 7 + (i + 2) * 3) % 5];
        rect(x, row * 10, 41, 8, tint);
      }
    }
    rect(0, 8, W, 5, '#e7c397');
    rect(0, 24, W, 6, '#7d433a');
    for (let i = 0; i < 3; i++) {
      const cx = 91 + i * 165;
      const arch = (r, y, color) => {
        g.beginPath();
        g.arc(cx, y, r, Math.PI, 2 * Math.PI);
        g.lineTo(cx + r, 231);
        g.lineTo(cx - r, 231);
        g.closePath();
        g.fillStyle = color;
        g.fill();
      };
      arch(55, 127, '#814638');
      arch(48, 124, '#ddac78');
      arch(39, 126, '#203c43');
      rect(cx - 36, 134, 72, 4, '#b99871');
      rect(cx - 2, 88, 4, 142, '#bf9972');
      rect(cx - 36, 179, 72, 4, '#9b886a');
      rect(cx - 58, 228, 116, 7, '#e9c397');
    }
    rect(0, 244, W, 12, '#94513e');
  });

  paint('facade', () => {
    rect(0, 0, W, H, '#273f43');
    for (let x = 0; x < W; x += 32) rect(x, 0, 1, H, '#566765');
    for (let y = 18; y < H; y += 32) rect(0, y, W, 2, '#506061');
    rect(0, 145, W, 10, '#d8b688');
    for (let i = 0; i < 3; i++) {
      const c = ['#bdbb8f', '#d59566', '#70998a'][i];
      rect(i * 169 + 17, 44, 100, 54, c);
      rect(i * 169 + 26, 54, 77, 5, '#32484a');
      rect(i * 169 + 26, 63, 51, 3, '#32484a');
    }
    rect(0, 232, W, 15, '#857f6a');
  });

  function poster(id, number, title, colors) {
    const [a, b] = colors;
    paint(id, () => {
      rect(0, 0, W, H, a);
      // Deliberately offset two-color ink, like a screen-printed cinema handbill.
      if (number === 0) {
        disc(370, 137, 106, BLACK);
        disc(365, 132, 105, b);
        for (let i = 0; i < 5; i++) {
          const x = 162 + i * 79;
          poly(
            [
              [x - 75, 256],
              [x + 26, 144 - i * 8],
              [x + 90, 199],
              [x + 142, 256],
            ],
            i % 2 ? '#36585a' : BLACK
          );
          poly(
            [
              [x + 26, 144 - i * 8],
              [x + 6, 190],
              [x + 27, 180],
              [x + 45, 193],
            ],
            PAPER
          );
        }
        for (let i = 0; i < 9; i++) rect(6 + ((i * 157) % W), 24 + ((i * 53) % 95), 5, 3, PAPER);
      } else if (number === 1) {
        for (let i = 0; i < 10; i++)
          poly(
            [
              [23 + i * 65, 256],
              [88 + i * 65, 256],
              [305, 42],
            ],
            i % 2 ? b : a
          );
        disc(337, 81, 58, BLACK);
        disc(331, 76, 56, b);
        poly(
          [
            [30, 256],
            [160, 117],
            [238, 166],
            [319, 95],
            [406, 158],
            [512, 122],
            [512, 256],
          ],
          BLACK
        );
      } else {
        for (let i = 7; i > 0; i--) disc(373, 142, 16 + i * 15, i % 2 ? b : BLACK);
        poly(
          [
            [0, 203],
            [221, 125],
            [512, 226],
            [512, 256],
            [0, 256],
          ],
          b
        );
      }
      rect(12, 12, 247, 20, BLACK);
      lettering('XIMEN INDEPENDENT PICTURES', 20, 22, 12, PAPER, { family: 'monospace' });
      g.shadowColor = BLACK;
      g.shadowOffsetX = 3;
      g.shadowOffsetY = 3;
      lettering(title, 18, 100, 62, PAPER, { max: 325, weight: '900' });
      g.shadowColor = 'transparent';
      rect(0, 235, W, 21, BLACK);
      lettering('35 MM   •   STEREO     /     A TAIPEI PICTURE', 12, 246, 12, PAPER, { family: 'monospace' });
    });
  }
  poster('poster0', 0, '月台之後', ['#bc5c48', '#f4c46d']);
  poster('poster1', 1, '慢速彗星', ['#4b8d90', '#eaa95e']);
  poster('poster2', 2, '星夜電台', ['#b6a273', '#e36f54']);

  paint('mural', () => {
    rect(0, 0, W, H, '#eed195');
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(-16, 282, 60 + i * 31, -1.6, 0);
      g.strokeStyle = ['#ce5a4b', '#df9562', '#e5bc65', '#5f9989', '#4e7e88', '#8a6d82', '#243e46'][i];
      g.lineWidth = 22;
      g.stroke();
    }
    disc(353, 87, 50, '#d96450');
    poly(
      [
        [235, 212],
        [342, 105],
        [452, 212],
      ],
      '#367778'
    );
    poly(
      [
        [337, 220],
        [422, 150],
        [500, 220],
      ],
      '#284c52'
    );
    lettering('街道是我們的銀幕', 260, 233, 21, BLACK, { max: 247 });
  });

  function updateArt(art) {
    const printed = art.colors?.length === 2;
    if (!art.title && !printed) return;
    const plate = makePlate({ title: art.title || '今晚首映', colors: printed ? art.colors : undefined });
    const mountPlate = () => g.drawImage(plate, 0, 0, W, H);
    if (art.title) paint('poster0', mountPlate);
    if (printed) paint('poster1', mountPlate);
    if (art.title && printed) paint('poster2', mountPlate);
  }
  function uv(name) {
    const id = slots.get(name);
    return [
      ((id % 4) + 0.002) / 4,
      1 - (Math.floor(id / 4) + 0.998) / 8,
      ((id % 4) + 0.998) / 4,
      1 - (Math.floor(id / 4) + 0.002) / 8,
    ];
  }
  return { map, uv, updateArt };
}
