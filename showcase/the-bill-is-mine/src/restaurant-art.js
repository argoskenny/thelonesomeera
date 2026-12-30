import * as T from 'three';
import { plaster, polishedFloor, paperScreen } from './restaurant-light.js';
import { group, pi, tau, sin, cos, seeded, paint, texture, canvas } from './restaurant-kit.js';

// Plum blossom terrazzo with brass edging and fretwork down the aisle.
// Cut into the tile atlas, so it stays under the reflections and cast shadows.
function aisle(c, unit) {
  c.save();
  c.translate(11 * unit, 11 * unit);
  c.scale(unit, unit);
  const ink = '#6b27229c', gold = '#f9d48cbb';
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(sign * 2.18, -8.42);
    c.fillStyle = '#5b251fba';
    c.fillRect(-.123, 0, .246, 11.8);
    c.strokeStyle = gold;
    c.lineWidth = .015;
    for (const offset of [-.144, -.1, .1, .144]) {
      c.beginPath();
      c.moveTo(offset, 0);
      c.lineTo(offset, 11.8);
      c.stroke();
    }
    for (let i = 0; i < 50; i++) {
      c.translate(0, .236);
      c.beginPath();
      c.moveTo(.067, -.236); c.lineTo(.067, -.034); c.lineTo(-.061, -.034);
      c.lineTo(-.061, -.156); c.lineTo(.007, -.156); c.lineTo(.007, -.098);
      c.stroke();
    }
    c.restore();
  }
  for (const [z, size] of [[-4.99, 1.17], [-.56, 1.62]]) {
    c.save();
    c.translate(0, z);
    c.scale(size, size);
    function ring(r, width, color) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    ring(.96, .076, '#67201c6e');
    ring(.961, .011, gold);
    ring(1.026, .012, ink);
    ring(.885, .009, ink);
    ring(.485, .014, '#80431b95');
    ring(.461, .009, gold);
    for (let j = 0; j < 16; j++) {
      c.rotate(tau / 16);
      c.beginPath();
      c.moveTo(0, .504);
      c.bezierCurveTo(-.025, .584, -.196, .611, 0, .865);
      c.bezierCurveTo(.196, .611, .025, .584, 0, .504);
      c.fillStyle = j % 2 ? '#8d46243a' : '#922d184a';
      c.fill();
      c.strokeStyle = '#74301873';
      c.lineWidth = .012;
      c.stroke();
      c.beginPath(); c.ellipse(0, .69, .018, .078, 0, 0, tau); c.fillStyle = gold; c.fill();
    }
    for (let j = 0; j < 5; j++) {
      c.rotate(tau / 5);
      c.beginPath(); c.ellipse(0, .231, .139, .18, 0, 0, tau);
      c.fillStyle = '#8d251669';
      c.fill();
      c.strokeStyle = gold;
      c.stroke();
      c.beginPath(); c.moveTo(0, .07); c.lineTo(0, .24); c.stroke();
      c.beginPath(); c.arc(0, .24, .021, 0, tau); c.fillStyle = gold; c.fill();
    }
    ring(.06, .032, ink);
    c.restore();
  }
  c.restore();
}

// A continuous marble atlas with hairline calcite, scuffs, worn grout and a
// baked lighting pass. The edge gradients stay fixed when the camera moves.
export function floor(scene, obstacles) {
  const rnd = seeded(3456);
  const n = 2048;
  const c = canvas(n, n);
  const unit = n / 22;
  const s = n / 28;
  for (let i = 0; i < 28; i++) {
    for (let j = 0; j < 28; j++) {
      const edge = i === 1 || i === 26 || j === 1 || j === 26;
      const g = 149 + Math.floor(rnd() * 24);
      c.fillStyle = edge ? '#58291d' : 'rgb(' + (g + 28) + ',' + (g + 8) + ',' + (g - 14) + ')';
      c.fillRect(i * s, j * s, s + .5, s + .5);
      c.save();
      c.beginPath();
      c.rect(i * s, j * s, s, s);
      c.clip();
      for (let k = 0; k < 8; k++) {
        c.beginPath();
        const x = s * (i + rnd()), y = s * j;
        const d = rnd() - .5;
        c.moveTo(x, y);
        for (let l = 1; l <= 16; l++) c.lineTo(x + s * d * (l / 8) + sin(l * .7 + k) * 4 + rnd() * 4, y + l * s / 16);
        c.lineWidth = .3 + rnd() ** 3 * 5;
        c.strokeStyle = k % 2 ? '#fff1d619' : '#4f160c12';
        c.stroke();
      }
      c.restore();
      c.lineWidth = 1;
      c.strokeStyle = '#fff0d847';
      c.strokeRect(i * s + 1, j * s + 1, s - 2, s - 2);
      c.strokeStyle = '#32211aab';
      c.strokeRect(i * s, j * s, s, s);
    }
  }
  function falloff(x, z, w, d, colors, mode = 'source-over') {
    c.save();
    c.globalCompositeOperation = mode;
    c.translate((x + 11) * unit, (z + 11) * unit);
    c.scale(w * unit, d * unit);
    const a = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [stop, color] of colors) a.addColorStop(stop, color);
    c.fillStyle = a;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  aisle(c, unit);
  c.fillStyle = '#27141471';
  c.fillRect(0, 0, n, n);
  for (const x of [-7, 0, 7]) for (const z of [-6.8, -.4, 5.6]) {
    falloff(x, z, 4.8, 4.6, [[0, '#ffd98c75'], [.57, '#ffbb5534'], [1, '#da704000']], 'screen');
    falloff(x, z, .85, 1.9, [[0, '#ffffc940'], [.4, '#ffdd7e28'], [1, '#da704000']], 'screen');
  }
  for (const x of [-10.95, 10.95]) {
    falloff(x, 0, 1.65, 27, [[0, '#210d0ab2'], [1, '#14030000']]);
    falloff(0, x, 27, 1.65, [[0, '#210d0ab2'], [1, '#14030000']]);
  }
  falloff(-5.7, .4, 3.45, 4.2, [[0, '#04cfefaa'], [.55, '#008fa471'], [1, '#036fa200']], 'screen');
  for (const { x, z, w, d, kind } of obstacles) {
    if (kind === 'dining') continue;
    falloff(x, z, w * .69 + .55, d * .69 + .55, [[0, '#220e0ae5'], [.51, '#230d0aa8'], [1, '#1c080300']]);
    if (w === .17 || d === .18) {
      for (const side of [-1, 1]) falloff(x + side * (w / 2 - .07), z + side * (d / 2 - .07),
        w < d ? .438 : .24, w < d ? .24 : .438, [[0, '#160301cc'], [.42, '#210a0179'], [1, '#12060000']]);
    }
  }
  for (const x of [-6.55, 6.55, 0]) {
    const z = x === 0 ? 5 : 6.6;
    for (let j = 0; j < 8; j++) {
      const r = x === 0 ? 1.74 : 1.4;
      const a = j * pi / 4;
      const cx = x + r * sin(a), cz = z + r * cos(a);
      falloff(cx, cz, .59, .54, [[0, '#250f08c9'], [.51, '#220d0574'], [1, '#11000000']]);
      for (const sx of [-.215, .215]) for (const sz of [-.215, .215]) {
        falloff(cx + sx * cos(a) + sz * sin(a), cz + sz * cos(a) - sx * sin(a), .135, .112,
          [[0, '#160301c4'], [.34, '#1c050167'], [1, '#18000000']]);
      }
    }
  }
  for (let i = 0; i < 21000; i++) {
    c.fillStyle = rnd() < .45 ? '#fff5ec27' : '#24050028';
    c.fillRect(rnd() * n, rnd() * n, .6 + rnd(), .75 + rnd());
  }
  const mat = new T.MeshStandardMaterial({ map: texture(c), roughness: .285, metalness: .09 });
  polishedFloor(mat);
  const obj = new T.Mesh(new T.PlaneGeometry(22.12, 22.12), mat);
  obj.rotation.x = -pi / 2;
  obj.receiveShadow = true;
  scene.add(obj);
}

function landscape(c, w, h) {
  const rnd = seeded(19);
  c.fillStyle = '#e1cca4';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#bf3426';
  c.beginPath();
  c.arc(.7 * w, .26 * h, 23, 0, tau);
  c.fill();
  for (let m = 0; m < 6; m++) {
    const tone = c.createLinearGradient(0, 0, 0, h);
    tone.addColorStop(0, ['#dcc199', '#b49177', '#a88765', '#747660', '#405355', '#322a25'][m]);
    tone.addColorStop(.92, '#e5d2a9');
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= w; i++) {
      const height = h * (.36 + m / 10 - .16 * sin(i * .017 + m * 5.5) - .072 * cos(i * .062 + m * 5));
      c.lineTo(i, height + rnd() * 7 + 42 * sin(.005 * i));
    }
    c.lineTo(w, h);
    c.fill();
  }
  for (let i = 0; i < 90; i++) {
    c.fillStyle = '#51392b48';
    c.fillRect(rnd() * w, h * (.81 + rnd() * .17), rnd() * 100, 1);
  }
  for (let i = 0; i < 59; i++) {
    const x = rnd() ** 1.8 * 160 + (rnd() < .5 ? w - 154 : 0), y = h - 20 - rnd() * 85;
    c.fillStyle = '#192a22ad';
    c.fillRect(x, y - 40, 3, 75);
    for (let m = 0; m < 15; m++) {
      c.beginPath();
      c.ellipse(x + rnd() * 28 - 14, y - rnd() * 59, rnd() * 14, rnd() * 8, rnd() - .5, 0, tau);
      c.fill();
    }
  }
  c.font = 'bold 22px "Kaiti TC",serif';
  c.fillStyle = '#291f1c';
  Array.from('山水有情').forEach((ch, i) => c.fillText(ch, 24, 36 + i * 24));
  c.fillStyle = '#972414';
  c.fillRect(28, 121, 15, 15);
}

function dragon(c, w, h, bird) {
  c.fillStyle = '#761709';
  c.fillRect(0, 0, w, h);
  const gold = c.createLinearGradient(0, 0, 0, h);
  gold.addColorStop(0, '#b35a12');
  gold.addColorStop(.42, '#ffe9a1');
  gold.addColorStop(.9, '#d19142');
  c.strokeStyle = gold;
  c.fillStyle = gold;
  c.lineWidth = 2;
  for (let i = 1; i < 4; i++) c.strokeRect(i * 4, i * 4, w - 8 * i, h - 8 * i);
  c.translate(w * .5, h * .5);
  c.scale(bird ? -1 : 1, 1);
  c.beginPath();
  c.arc(0, 0, 105, 0, tau);
  c.stroke();
  if (!bird) {
    for (let j = 105; j >= 0; j--) {
      const a = j * .074, r = 80 - j * .47;
      c.beginPath();
      c.arc(cos(a) * r, sin(a) * r, 13 - j * .103, 0, tau);
      c.fillStyle = j % 4 === 0 ? '#be6614' : gold;
      c.fill();
    }
    c.fillStyle = gold;
    for (let s = -1; s <= 1; s += 2) {
      c.beginPath();
      c.moveTo(66, -14);
      c.quadraticCurveTo(40, -78, 10, -55 + s * 16);
      c.lineTo(65, -11);
      c.fill();
      c.beginPath();
      c.moveTo(60, -1);
      c.bezierCurveTo(0, s * 60, 80, s * 60, 30, s * 82);
      c.stroke();
    }
  } else {
    for (let j = 0; j < 18; j++) {
      c.beginPath();
      c.moveTo(39, 5);
      c.bezierCurveTo(0, 89 - j * 7, -80, 74 - j * 6, -95 + j * 7, 22 - j * 6);
      c.bezierCurveTo(-70, 64 - j * 7, 5, 85 - j * 8, 39, 5);
      c.fill();
    }
    c.beginPath();
    c.moveTo(0, 26);
    c.bezierCurveTo(65, 55, 30, -40, 78, -8);
    c.lineWidth = 11;
    c.stroke();
  }
  c.beginPath();
  c.ellipse(67, -12, 23, 14, -.23, 0, tau);
  c.fill();
  c.fillStyle = '#100c0c';
  c.beginPath(); c.arc(72, -16, 3.7, 0, tau); c.fill();
}

export function decor(k) {
  const { box, plane, orb, cyl, pipe, lathe, bar, shine, sign, print, poster, gold, brass, dark, coat } = k;
  const render = plaster();
  const silkScreen = paperScreen();
  const red = paint(coat, 0x9b170a);
  const hot = shine(0xffdc8e, 4.3);
  const scroll = print('landscape', 768, 300, landscape);
  const qilin = print('dragon', 256, 256, (c, w, h) => dragon(c, w, h, false));
  const phoenix = print('phoenix', 256, 256, (c, w, h) => dragon(c, w, h, true));
  const blooms = [], screens = [], lanterns = [];
  const paper = canvas(256, 256);
  const tone = paper.createLinearGradient(0, 0, 0, 256);
  ['#591308', '#c81600', '#ff4b12', '#ff6b1f', '#e82b00', '#bd0a01', '#4f0f01'].forEach((v, i) => tone.addColorStop(i / 6, v));
  paper.fillStyle = tone;
  paper.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 16) {
    paper.fillStyle = '#ffe2896e';
    paper.fillRect(i, 0, 1, 256);
    paper.fillStyle = '#491800a0';
    paper.fillRect(i + 1, 0, 1.5, 256);
  }
  const silk = paint(new T.MeshBasicMaterial({ map: texture(paper), vertexColors: true }), new T.Color(1.9, 1.9, 1.9));
  function lantern(p, x, y, z, size = 1) {
    const g = group(p, x, y, z);
    g.scale.setScalar(size);
    lanterns.push(g);
    g.updateWorldMatrix(true, false);
    blooms.push([new T.Vector3().setFromMatrixPosition(g.matrixWorld), 1.08 * size, 0xff8b35, .326 * size]);
    cyl(g, 0, .59, 0, .011, .66, 0x35180d, 5);
    orb(g, 0, 0, 0, .32, .278, .32, silk, 16);
    for (const q of [-1, 1]) {
      cyl(g, 0, q * .275, 0, .144, .085, brass, 12);
      cyl(g, 0, q * .283, 0, .149, .019, hot, 12);
    }
    cyl(g, 0, -.42, 0, .022, .21, gold, 6);
    cyl(g, 0, -.578, 0, .035, .197, red, 8, 1.92);
    cyl(g, 0, -.515, 0, .04, .037, gold, 8);
    return g;
  }
  function chandelier(p, x, z, size = 1) {
    const g = group(p, x, 4.58, z);
    g.scale.setScalar(size);
    g.updateWorldMatrix(true, false);
    blooms.push([new T.Vector3(0,-.65,0).applyMatrix4(g.matrixWorld), 2.01 * size, 0xffd998, .91 * size]);
    cyl(g, 0, -.175, 0, .056, .35, brass, 10);
    cyl(g, 0, -.34, 0, .93, .092, brass, 36);
    cyl(g, 0, -.405, 0, .897, .045, hot, 36);
    for (let ring = 0; ring < 3; ring++) {
      const r = .825 - ring * .245, segments = 24 - ring * 5;
      const y = -.52 - ring * .14;
      cyl(g, 0, y, 0, r - .1, .16, shine(0xffb459, 2.95), 24);
      cyl(g, 0, y - .09, 0, r - .077, .028, brass, 24);
      for (let i = 0; i < segments; i++) {
        const a = (i + ring * .5) * tau / segments, x = sin(a) * r, z = cos(a) * r;
        cyl(g, x, y, z, .044, .25, i % 3 ? hot : gold, 5, .45);
        orb(g, x, y - .14, z, .058, .096, .058, i % 2 ? brass : hot, 5);
      }
    }
    orb(g, 0, -.98, 0, .16, .175, .16, hot, 12);
  }
  function mural(p, x, y, z, yaw, width = 4.6, artwork = scroll) {
    const g = group(p, x, y, z, yaw);
    const h = artwork === scroll ? width * .39 : width;
    box(g, 0, 0, 0, width + .25, h + .25, .075, dark);
    box(g, 0, 0, .039, width + .12, h + .12, .045, brass);
    box(g, 0, 0, .061, width + .07, h + .07, .024, dark);
    poster(g, artwork, 0, 0, .075, width, h, 0, .89);
  }
  function lattice(p, w, h) {
    const count = Math.max(1, Math.round(w / .39));
    const rows = Math.max(1, Math.round(h / .57));
    const dx = w / count, dy = h / rows;
    for (let i = 0; i <= count; i++) box(p, dx * i - w / 2, 0, 0, .026, h, .044, dark);
    for (let j = 0; j <= rows; j++) box(p, 0, dy * j - h / 2, 0, w, .029, .044, dark);
    for (let i = 0; i < count; i++) for (let j = 0; j < rows; j++) {
      const x = dx * (i + .5) - w / 2, y = dy * (j + .5) - h / 2;
      const l = Math.hypot(dx, dy) / 2;
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        box(p, x + s * dx / 4, y + t * dy / 4, 0, .017, l, .042, dark, 0, 0, s * t * Math.atan(dx / dy));
      }
    }
  }
  function screen(p, x, z, w, yaw) {
    const g = group(p, x, 0, z, yaw);
    screens.push(g);
    for (const s of [-1, 1]) {
      const xx = (w / 2 - .07) * s;
      box(g, xx, 1.13, 0, .115, 2.26, .126, dark);
      box(g, xx, .057, 0, .16, .114, .53, dark);
      orb(g, xx, 2.27, 0, .074, .085, .074, brass, 9);
      box(g, xx, .17, 0, .127, .06, .137, brass);
    }
    for (const y of [.23, .88, 2.15]) box(g, 0, y, 0, w, .092, .102, dark);
    box(g, 0, .56, 0, w - .23, .6, .06, paint(k.wood, 0x85341e));
    box(g, 0, 1.5, 0, w - .23, 1.2, .018, silkScreen);
    for (const s of [-1, 1]) {
      const frame = group(g, 0, 1.515, s * .032);
      lattice(frame, w - .19, 1.196);
      box(g, 0, .82, s * .04, w - .21, .014, .022, brass);
      box(g, 0, 2.09, s * .042, w - .21, .014, .022, brass);
      for (const xx of [-w * .31, 0, w * .31]) {
        box(g, xx, .55, s * .042, w * .277, .4, .015, 0x410d06);
        box(g, xx, .55, s * .055, w * .26, .365, .015, dark);
        box(g, xx, .55, s * .07, .145, .145, .02, brass, 0, 0, pi / 4);
      }
    }
  }
  const rnd = seeded(989);
  function plant(p, x, z, size = 1) {
    const g = group(p, x, 0, z);
    g.scale.setScalar(size);
    lathe(g, 0, 0, 0, [[.2, 0], [.24, .06], [.22, .1], [.33, .4], [.33, .49], [.35, .51], [.35, .55], [.29, .55], [.29, .5]], red, 18);
    cyl(g, 0, .515, 0, .314, .016, 0x23180e);
    cyl(g, 0, .472, 0, .335, .022, brass, 18);
    for (let i = 0; i < 17; i++) {
      const a = rnd() * tau, r = rnd() * .36 + .12, y = .82 + rnd() * .9;
      const ex = r * sin(a), ez = r * cos(a);
      bar(g, [0, .46, 0], [ex, y, ez], .012, 0x2d4f19, 4);
      orb(g, ex, y, ez, .097, .257, .026, paint(coat, [0x38703c, 0x234c29, 0x536424][i % 3]), 6, a, .57 + rnd() * .6);
      if (i % 4 === 0) {
        orb(g, ex, y + .052, ez + .04, .083, .102, .034, red, 7, a, .34);
        cyl(g, ex, y + .11, ez + .04, .014, .095, gold, 6);
      }
    }
  }
  function fan(p, x, y, z, yaw) {
    const g = group(p, x, y, z, yaw);
    box(g, 0, 0, 0, 1.22, .4, .272, 0xcec6ae);
    for (let i = 0; i < 4; i++) box(g, 0, -.16 + i * .021, .141, 1.1, .012, .014, 0x2b2924);
    box(g, .47, .02, .138, .1, .038, .014, 0x142a23);
    box(g, .445, .02, .148, .017, .017, .01, shine(0x58ffb2, 2));
    pipe(g, [[.48, .1, -.09], [.75, .12, -.09], [.79, .42, -.09], [.79, .94, -.09]], .036, 0xdcd6bd, 7);
  }
  function wall(p, x, z, yaw) {
    const g = group(p, x, 0, z, yaw);
    box(g, 0, 2.35, -.11, 22.15, 4.7, .22, render);
    box(g, 0, .57, .018, 22, 1.14, .045, dark);
    for (let i = -10; i <= 10; i++) {
      box(g, i, .56, .057, .913, .84, .035, 0x391009);
      box(g, i, .56, .074, .853, .775, .03, dark);
      box(g, i, 3.985, .032, .95, .31, .03, 0x6c1b0e);
    }
    for (const y of [.09, 1.14, 3.79, 4.18, 4.43]) box(g, 0, y, .085, 22, .098, .153, dark);
    for (const y of [.145, 1.2, 3.72, 4.12]) box(g, 0, y, .096, 22, .022, .051, brass);
    for (const i of [-10.65, -7.8, x ? -4.19 : -3.6, 3.6, 7.8, 10.65]) {
      box(g, i, 2.21, .12, .21, 4.42, .23, dark);
      for (const y of [.23, 1.18, 3.68, 4.15]) box(g, i, y, .138, .249, .074, .261, brass);
      lantern(g, i, 3.28, .5, .87);
    }
    return g;
  }
  function canopy(p) {
    box(p, 0, 4.74, 0, 22.5, .1, 22.5, 0xb08a6b);
    for (const a of [0, pi / 2]) {
      const frame = group(p, 0, 0, 0, a);
      for (const x of [-10.7, -3.52, 3.52, 10.7]) {
        box(frame, x, 4.48, 0, .53, .44, 22, 0x69291b);
        box(frame, x, 4.263, 0, .365, .05, 22, dark);
        box(frame, x, 4.227, 0, .28, .023, 22, brass);
        for (const s of [-1, 1]) box(frame, x + s * .29, 4.555, 0, .064, .06, 22, hot);
      }
    }
    for (const x of [-7.06, 0, 7.06]) for (const z of [-7.1, 0, 7.1]) {
      const g = group(p, x, 0, z);
      for (const a of [0, pi / 2, pi, 3 * pi / 2]) {
        const beam = group(g, 0, 0, 0, a);
        box(beam, 0, 4.63, 2.69, 5.48, .146, .094, dark);
        box(beam, 0, 4.563, 2.62, 5.27, .044, .053, brass);
        for (const xx of [-1.75, 1.75]) {
          cyl(beam, xx, 4.65, 2.34, .116, .069, brass);
          cyl(beam, xx, 4.61, 2.34, .081, .017, hot);
        }
      }
      if (x === 0 || z !== 0) chandelier(p, x, z === 7.1 && !x ? 5 : z, x === 0 && z > 0 ? 1.17 : .76);
      else lantern(p, x, 3.69, z, 1.14);
    }
    for (const x of [-3.54, 3.54]) for (const z of [-8.6, -5.3, -1.8, 1.46, 4.65, 7.91]) lantern(p, x, 3.52, z, 1.04);
    const rear = wall(p, 0, 11, pi);
    mural(rear, 0, 2.39, .12, 0, 5.54);
    for (const s of [-1, 1]) {
      mural(rear, s * 5.75, 2.47, .116, 0, 1.93, s < 0 ? qilin : phoenix);
      sign(rear, s < 0 ? '年年有餘' : '闔家平安', s * 3.13, 2.42, .14, .395, 2.1);
      fan(rear, s * 9.25, 3.18, .18, 0);
    }
  }
  function room(p) {
    const left = wall(p, -11, 0, pi / 2);
    const right = wall(p, 11, 0, -pi / 2);
    mural(left, -5.99, 2.45, .119, 0, 2.824);
    mural(right, 6.901, 2.39, .119, 0, 1.292, phoenix);
    fan(right, 0, 3.28, .19, 0);
    fan(left, 1, 3.21, .19, 0);
    for (const [parent, x, label] of [[left, -3, '洗手間'], [left, 5.64, '牡丹廳'], [right, -8.9, '富貴廳']]) {
      const g = group(parent, x, 0, .1);
      box(g, 0, 1.315, 0, 1.87, 2.63, .194, 0x34160e);
      for (const s of [-1, 1]) {
        box(g, s * .408, 1.25, .1, .803, 2.48, .048, dark);
        box(g, s * .409, 1.74, .142, .61, .89, .033, 0xae8054);
        bar(g, [s * .13, .9, .2], [s * .13, 1.43, .2], .029, brass);
      }
      sign(g, label, 0, 2.904, .182, 1.38, .422, 0, '#42110c', '#ffe5a9', 1.9);
    }
    for (const s of [-1, 1]) {
      screen(p, s * 3.7, 4.3, 3.4, pi / 2);
      screen(p, s * 3.75, -3.4, 2.7, 0);
      plant(p, s * 3.68, 2.139, 1.05);
      plant(p, s * 2.86, -8.51, 1.15);
      plant(p, s * 4.97, 10.34, 1.12);
    }
  }
  return { room, canopy, lantern, mural, plant, lattice, qilin, phoenix, screens, blooms, lanterns };
}
