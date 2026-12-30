import * as T from 'three';
import { group, pi, sin, cos, seeded, paint, canvas, texture } from './restaurant-kit.js';

function asphalt() {
  const c = canvas(1024, 512);
  const r = seeded(312);
  c.fillStyle = '#202536';
  c.fillRect(0, 0, 1024, 512);
  for (const [x, y, w, h, color] of [
    [280, 315, 140, 390, '#ea3121'], [450, 314, 155, 382, '#fb6743'], [805, 312, 117, 239, '#ffa242'],
    [677, 318, 121, 440, '#007fad'], [550, 524, 42, 267, '#1980bb'], [125, 487, 90, 330, '#fe2911'],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const a = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    a.addColorStop(0, color + '93');
    a.addColorStop(1, color + '00');
    c.fillStyle = a;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (let i = 0; i < 22000; i++) {
    c.fillStyle = r() < .5 ? '#09091b4f' : '#97afa614';
    c.fillRect(r() * 1024, r() * 512, r() ** 2 * 29 + .3, r() + .35);
  }
  return paint(new T.MeshStandardMaterial({ vertexColors: true, color: 0xe1e3ef, map: texture(c), roughness: .29, metalness: .22 }), 0xffffff);
}

export function streetscape(p, k, art) {
  const { plane, box, bar, pipe, cyl, orb, sign, brass, dark, steel, glass, metal, coat, shine } = k;
  const lamp = shine(0xffe2ac, 3.4);
  const headlamp = shine(0xc2f8ff, 3.2);
  const neon = shine(0xff2311, 3.6);
  const black = 0x171a21;
  const tire = 0x111016;
  const rnd = seeded(1205);
  const smoked = paint(metal, 0x222d3e);
  const shadowCanvas = canvas(128, 128);
  const penumbra = shadowCanvas.createRadialGradient(64,64,0,64,64,64);
  penumbra.addColorStop(0, '#090411ee');
  penumbra.addColorStop(.49, '#090411ab');
  penumbra.addColorStop(1, '#09041100');
  shadowCanvas.fillStyle = penumbra;
  shadowCanvas.fillRect(0, 0, 128, 128);
  const contact = paint(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, map: texture(shadowCanvas) }), 0x280b1a);
  const finishes = [0x8f1622, 0xf5edd4, 0x264779, 0x383547, 0x759f9a, 0xbabcbf, 0x1c1e25];
  function wheel(g, x, y, z, radius, width) {
    cyl(g, x, y, z, radius, width, tire, 14, 1, pi / 2);
    cyl(g, x, y, z, radius * .62, width * 1.047, steel, 10, 1, pi / 2);
    cyl(g, x, y, z, radius * .403, width * 1.12, smoked, 8, 1, pi / 2);
    cyl(g, x, y, z, radius * .15, width * 1.19, steel, 6, 1, pi / 2);
  }
  function scooter(x, z, yaw, color) {
    const g = group(p, x, -.05, z, yaw);
    plane(g, .15, -.044, 0, 2.36, 1.056, contact, 0, -pi / 2);
    plane(g, -.68, .055, 0, 1.19, .951, contact, 0, -pi / 2);
    const body = paint(coat, color);
    g.rotation.x = -.086;
    wheel(g, -.58, .246, 0, .25, .12);
    wheel(g, .61, .246, 0, .25, .118);
    box(g, -.04, .264, 0, 1.07, .096, .396, black);
    bar(g, [.61, .24, 0], [.46, .97, 0], .048, steel);
    orb(g, .48, .63, 0, .143, .327, .239, body, 9, 0, 0, .313);
    orb(g, .61, .454, 0, .228, .075, .118, body, 8);
    orb(g, -.469, .526, 0, .478, .222, .24, body, 10, 0, 0, .165);
    orb(g, -.426, .738, 0, .451, .093, .211, black, 10, 0, 0, -.09);
    box(g, -.883, .499, 0, .047, .116, .202, 0xd8d5cb, 0, 0, .25);
    box(g, -.877, .624, 0, .058, .065, .22, neon);
    bar(g, [-.82, .28, .19], [-.322, .266, .19], .065, steel, 7);
    bar(g, [.37, .979, -.368], [.37, .979, .368], .029, black, 6);
    orb(g, .42, .989, 0, .124, .091, .224, body, 8);
    orb(g, .513, 1.001, 0, .037, .053, .093, 0xffeaaf, 7);
    for (const s of [-1, 1]) {
      bar(g, [.374, .97, .22 * s], [.45, 1.207, .327 * s], .012, steel, 4);
      orb(g, .45, 1.209, .327 * s, .032, .064, .084, black, 7);
    }
    if (rnd() < .49) orb(g, -.322, .912, 0, .144, .136, .139, paint(coat, finishes[Math.floor(rnd() * 5)]), 10);
  }
  function car(x, z, yaw, color, suv = false) {
    const g = group(p, x, -.101, z, yaw);
    plane(g, 0, .008, 0, 5.95, 3.196, contact, 0, -pi / 2);
    const body = paint(coat, color);
    const height = suv ? .65 : .484;
    box(g, 0, .662, 0, 4.19, .698, 1.78, body);
    box(g, 0, .43, 0, 4.36, .203, 1.773, smoked);
    box(g, -.42, .983 + height / 2, 0, 2.31, height, 1.654, smoked);
    box(g, -.41, 1.009 + height, 0, 2.275, .077, 1.651, body);
    for (const s of [-1, 1]) {
      const a = s < 0 ? .685 : -.827;
      const dx = Math.tan(a) * height;
      box(g, -.42 + s * 1.142 - dx * .5, .985 + height * .5, 0, .079, height / cos(a), 1.645, smoked, 0, 0, -a);
      for (const t of [-1, 1]) {
        bar(g, [-.42 + s * 1.142, 1.025 + height, t * .816], [-.42 + s * 1.142 - dx, 1, t * .816], .047, body);
        wheel(g, s * 1.421, .327, .848 * t, .329, .231);
        box(g, s * 2.112, .831, .59 * t, .086, .121, .431, s > 0 ? headlamp : neon);
        box(g, s * .871, .849, .897 * t, .171, .032, .04, steel);
      }
      box(g, -.211, 1.004 + height * .5, .823 * s, .082, height, .041, body);
      box(g, .662, 1.161, .902 * s, .204, .119, .254, body);
      box(g, s * 2.157, .579, 0, .059, .172, .45, 0xe3e2cc);
      box(g, 2.105, .819, 0, .06, .194, .75, black);
    }
  }
  function condenser(g, x, y, z) {
    const unit = group(g, x, y, z);
    box(unit, 0, 0, 0, .985, .726, .452, 0x9a9e99);
    cyl(unit, -.101, 0, .231, .291, .036, 0x252834, 16, 1, pi / 2);
    for (let i = -4; i <= 4; i++) box(unit, -.1 + i * .067, 0, .26, .017, .577, .018, 0x889293);
    box(unit, .317, .117, .232, .138, .062, .019, 0x8c2327);
    pipe(unit, [[.39, -.05, .116], [.66, -.04, .116], [.684, -.32, -.174], [.97, -.426, -.241]], .034, 0x886e63, 7);
  }

  // Arcade and wet traffic lane. Front faces -Z, so shopfront lettering is rotated by pi.
  plane(p, 0, -.106, -22.3, 76, 16.5, asphalt(), 0, -pi / 2);
  box(p, 0, -.095, -12.682, 51, .187, 3.495, 0x757784);
  box(p, 0, -.012, -14.43, 55, .037, .132, 0xaa1d20);
  for (let i = -24; i <= 24; i++) box(p, i, .003, -12.682, .01, .009, 3.495, 0x2d2f37);
  for (let i = -7; i <= 7; i++) box(p, i * 4, -.095, -20.7, 2.59, .017, .145, 0xf2d9a3);
  for (const z of [-18, -18.28]) box(p, 0, -.096, z, 61, .019, .108, 0xe4a820);
  for (let i = -12; i <= 10; i += 2) {
    if (i !== 4 && i !== 6) box(p, i, -.092, -15.431, .061, .02, 1.986, 0xd4cebb);
  }
  // The actual interior is visible through the door, including the lit cashier.
  const front = group(p, 0, 0, -11.02, pi);
  box(front, 0, 4.043, 0, 22.1, 1.474, .294, 0x662212);
  box(front, 3.545, 1.705, 0, 6.36, 3.41, .251, 0x783928);
  box(front, -.91, 1.688, 0, 5.43, 3.38, .272, 0x783928);
  // The dark lacquered street wall has backlit menu panels and raised brass
  // reliefs. The large glass door beside it opens the view to the dining floor.
  for (let j = -36; j <= 36; j++) {
    const x = j * .092;
    box(front, x, 1.683, .155, .039, 3.339, .046, dark);
  }
  for (const s of [-1, 1]) {
    art.mural(front, s * 2.1, 2.27, .193, 0, 1.461, s < 0 ? art.qilin : art.phoenix);
    for (const x of [1.091, 3.093]) box(front, s * x, 1.658, .186, .019, 3.316, .028, brass);
    sign(front, s > 0 ? '生猛海鮮' : '傳統台菜', s * 2.09, 1.086, .227, 1.65, .363, 0, '#3f0b05', '#f3c063', 1.73, false, 53);
  }
  sign(front, '金滿樓', 0, 1.828, .196, .898, 2.631, 0, '#591007', '#ffcd78', 1.85, true, 91);
  for (const [x, w] of [[-6.44, 5.51], [-10.09, 1.65], [8.876, 4.11]]) {
    box(front, x, 1.647, 0, w, 3.25, .035, glass);
    for (const y of [.13, 1.121, 3.193]) box(front, x, y, 0, w, .061, .147, brass);
    for (const xx of [-w / 2, 0, w / 2]) box(front, x + xx, 1.653, 0, .082, 3.327, .124, dark);
  }
  for (const s of [-1, 1]) {
    bar(front, [-6.44 + s * .161, .857, .151], [-6.44 + s * .161, 1.86, .151], .036, brass);
    sign(front, '推', -6.44 + s * .397, 1.51, .047, .163, .163, 0, '#911611', '#ffdd86', 1, true, 40);
  }
  box(front, -6.38, .009, .71, 3.63, .019, 1.316, 0x821815);
  sign(front, '歡迎光臨', -6.451, 3.629, .172, 3.436, .608, 0, '#350f0b', '#ffcc66', 2);
  box(front, 0, 4.235, 1.713, 22.4, .283, 3.743, 0x3b211c);
  for (const x of [-10.782, -3.533, 3.75, 10.72]) {
    box(front, x, 2.068, 3.074, .498, 4.136, .509, 0x6f312a);
    for (const y of [.26, 3.762]) box(front, x, y, 3.074, .554, .29, .58, brass);
    sign(front, x < 0 ? '山珍海味迎新春' : '金玉滿堂福滿門', x, 2.02, 3.341, .394, 2.98, 0, '#aa130b', '#ffda7b', 1.58);
  }
  for (let i = -5; i <= 5; i++) {
    art.lantern(front, i * 1.86, 3.34, 3.21, .98);
    box(front, i * 1.86, 4.078, 1.149, 1.237, .046, .091, lamp);
  }
  box(front, 0, 5.301, 3.37, 22.41, 1.993, .475, 0x50140a);
  for (const y of [4.39, 6.203]) box(front, 0, y, 3.62, 22.43, .052, .051, neon);
  sign(front, '金滿樓海鮮餐廳', 0, 5.295, 3.615, 12.5, 1.723, 0, '#a70701', '#ffbd54', 2.04, true, 142);
  for (const s of [-1, 1]) {
    sign(front, s < 0 ? '三十年老店' : '現撈海鮮', s * 8.479, 5.296, 3.617, 4.051, .94, 0, '#510900', '#ffd79b', 1.7);
    box(front, s * 10.478, 6.399, 3.89, 1.49, 6.89, .47, dark);
    sign(front, '金滿樓海鮮', s * 10.478, 6.399, 4.139, 1.37, 6.74, 0, '#9d1009', '#ffc852', 2.45, true, 89);
  }
  for (let i = -10; i <= 8; i++) {
    if (i >= 4 && i <= 7) continue;
    scooter(i * .937, -14.773 + .124 * rnd(), 1.02 + .283 * rnd(), finishes[Math.floor(rnd() * finishes.length)]);
  }
  car(-8.5, -16.879, 0, 0x263446);
  car(8.19, -16.72, pi, 0xdddcc8, true);
  car(3.21, -24.91, pi, 0xe6ac23);
  car(-8.01, -25.24, pi, 0xa8181e, true);

  // Upper-floor apartment façades, opposite shops and sagging service cables.
  const upperStoreys = [];
  const keys = ['永豐藥局', '松山洗衣', '傳統豆花', '臺北車業', '富源銀樓', '大安眼鏡'];
  const colors = ['#008d78', '#222bbb', '#c84517', '#134779', '#ed2605', '#144393'];
  for (const opposite of [false, true]) {
    const row = group(p, 0, 0, opposite ? -27.65 : -10.87, opposite ? 0 : pi);
    for (let i = -4; i <= 4; i++) {
      const g = group(row, i * 7.511, 0, 0);
      const tint = [0x51494b, 0x454e5a, 0x5c5960, 0x3f444c][Math.floor(rnd() * 4)];
      const first = opposite || Math.abs(i) >= 2 ? 0 : 1;
      if (first) upperStoreys.push(g);
      box(g, 0, 9.32 + first * 2.395, -2.049, 7.484, 18.64 - first * 4.79, 4.03, tint);
      for (let j = first; j < 5; j++) {
        const y = j * 3.47 + (j ? 3.416 : 1.75);
        box(g, 0, y - 1.13, .28, 7.423, .155, .65, tint);
        for (let l = -2; l <= 2; l++) {
          const x = l * 1.3;
          box(g, x, y, .033, 1.193, 1.69, .085, rnd() < .34 ? shine(rnd() < .5 ? 0xffce77 : 0x7ec0f3, .72) : smoked);
          box(g, x, y, .108, .038, 1.7, .035, 0x222531);
          box(g, x, y + .46, .108, 1.2, .038, .037, 0x222531);
        }
        if (j && rnd() < .75) condenser(g, rnd() * 5 - 2.56, y - .536, .442);
      }
      if (!first) {
        const j = (i + 6) % 6;
        sign(g, keys[j], 0, 3.991, .294, 6.677, 1.222, 0, colors[j], '#fff2bb', 2.12, false);
        box(g, 0, 3.312, .647, 7.49, .195, 1.39, tint);
        box(g, 0, 3.183, 1.304, 7.33, .052, .092, headlamp);
        sign(g, keys[j], 2.799, 5.243, 1.215, .76, 3.192, 0, colors[j], '#ffedad', 2.04, false);
      }
    }
    for (const x of [-23, -12, 12, 23]) {
      cyl(row, x, 4.42, 3.728, .141, 8.91, 0x504e4e, 9, 1.22);
      box(row, x, 8.414, 3.727, .127, .137, 2.011, steel);
      for (let i = 0; i < 6; i++) cyl(row, x, .22 + i * .253, 3.728, .179, .128, 0xf6b510, 9);
    }
    for (let i = 0; i < 7; i++) {
      const y = 8.42 + .314 * rnd(), z = 2.82 + i * .31;
      pipe(row, [[-25, y, z], [-17, y - .36, z], [-12, y, z], [0, y - 1.26 * rnd(), z], [12, y, z], [19, y - .496, z], [24, y, z]], .012 + rnd() * .017, black, 26, 4);
    }
  }
  // The cool night side of the arcade is outside the dining hall's tungsten
  // light. Preserve emitted signs and lamp surfaces when baking the tint.
  const night = new T.Color(.32, .49, .91);
  p.traverse(m => {
    if (!m.isMesh || m.material.isMeshBasicMaterial) return;
    m.userData.color = m.userData.color.clone().multiply(night);
  });
  return upperStoreys;
}
