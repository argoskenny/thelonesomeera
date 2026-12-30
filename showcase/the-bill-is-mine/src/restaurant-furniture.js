import * as T from 'three';
import { countertop } from './restaurant-light.js';
import { group, pi, tau, sin, cos, seeded, paint, texture, canvas } from './restaurant-kit.js';
import { diningSpots, seatRadius } from './knockback.js';

function weave() {
  const c = canvas(256, 256);
  c.fillStyle = '#f8f5f1';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    c.fillStyle = '#a0877029';
    c.fillRect(i, 0, .65, 256);
    c.fillRect(0, i, 256, .6);
  }
  c.strokeStyle = '#cbc4be88';
  c.translate(128, 128);
  for (let i = 0; i < 14; i++) {
    c.rotate(tau / 14);
    c.beginPath(); c.ellipse(0, 50, 16, 53, 0, 0, tau); c.stroke();
    c.beginPath(); c.ellipse(0, 60, 12, 38, 0, 0, tau); c.stroke();
    c.beginPath(); c.arc(0, 120, 3, 0, tau); c.stroke();
  }
  return texture(c, 11);
}

function linen(radius, segments) {
  // A circular hem buckles under its own weight, with a second, finer set of
  // folds below the table edge. Shadow is baked into the valleys.
  const profile = [
    [.0001, .78, 0], [.96, .78, 0], [.985, .78, .0003], [1, .775, .002], [1.005, .751, .003],
    [1.008, .721, .008], [1.013, .661, .013], [1.018, .535, .025], [1.026, .413, .043],
    [1.03, .363, .058], [1.032, .345, .062], [1.029, .338, .065],
  ];
  const positions = [], uv = [], color = [], faces = [];
  profile.forEach(([r, height, dr], j) => {
    for (let i = 0; i <= segments; i++) {
      const a = tau * i / segments;
      const fold = .72 * cos(27 * a + 1.6 * cos(8 * a)) + .197 * sin(47 * a) + .55 * sin(9 * a);
      const rho = radius * r + dr * fold;
      const y = height - dr * (.465 * sin(5 * a) - .35 * cos(8 * a));
      positions.push(rho * sin(a), y, rho * cos(a));
      const pr = (r + .782 - height) * .5;
      uv.push(.5 + pr * sin(a), .5 + pr * cos(a));
      const shade = j < 4 ? 1 : Math.max(.31, .805 - dr * 2.2 + fold * .205);
      color.push(shade, shade * (j === 10 ? .71 : .975), shade * (j === 10 ? .317 : .941));
      if (j && i) {
        const v = j * (segments + 1) + i;
        faces.push(v - segments - 2, v, v - 1, v - segments - 2, v - segments - 1, v);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

function cushion(back, n) {
  const geo = new T.SphereGeometry(1, n, n);
  const a = geo.attributes.position;
  const raise = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
  const tint = [];
  for (let i = 0; i < a.count; i++) {
    const x = raise(a.getX(i), .415), z = raise(a.getZ(i), .43), y = raise(a.getY(i), .439);
    a.setXYZ(i, x * (back ? .96 + .06 * y : .953 + .046 * z),
      y - (back ? x * x * .147 : x * x * .047), z + (back ? x * x * .25 - y * .477 : 0));
    const d = .71 + .21 * y + .068 * cos(8 * x);
    tint.push(d, d, d);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  geo.computeVertexNormals();
  return geo;
}

export function seating(root, k, guests, settings) {
  const { batch, box, cyl, orb, pipe, bar, piece, brass, dark, cream, metal, coat, lathe } = k;
  const chairs = [];
  const foil = paint(metal, 0xc98949);
  const cushionColor = paint(k.base, 0x971329);
  const material = paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, map: weave(), side: T.DoubleSide }), 0xfffcf3);
  const cloth = linen(1.42, 232), guestCloth = linen(1.06, 98);
  const seats = [cushion(false, 8), cushion(false, 16)];
  const backs = [cushion(true, 8), cushion(true, 16)];
  function chair(g, main) {
    const hi = main ? 1 : 0;
    const r = main ? 8 : 5;
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        bar(g, [s * .219, .015, t * .219], [s * .19, .436, t * .174], .014, foil, r);
        if (main) cyl(g, s * .218, .016, t * .216, .017, .032, 0x161313, 6);
      }
      bar(g, [s * .215, .149, -.209], [s * .215, .149, .209], .011, foil, r);
      bar(g, [s * .2, .377, -.211], [s * .227, .87, -.253], .016, foil, r);
    }
    piece(g, seats[hi], 0, .415, 0, .249, .051, .233, cushionColor);
    piece(g, backs[hi], 0, .797, -.231, .227, .238, .041, cushionColor);
    pipe(g, [[-.222, .55, -.221], [-.237, .846, -.247], [-.223, .971, -.25], [-.12, 1.02, -.258],
      [0, 1.04, -.26], [.12, 1.02, -.258], [.223, .971, -.25], [.237, .846, -.247], [.222, .55, -.221]],
    .015, brass, main ? 24 : 11, main ? 7 : 4);
    if (!main) return;
    pipe(g, [[-.218, .427, -.19], [-.233, .427, .19], [0, .423, .235], [.233, .427, .19], [.218, .427, -.19], [0, .427, -.22]],
      .004, 0xe59963, 25, 4, true);
    for (const s of [-1, 1]) for (const y of [.745, .851]) {
      orb(g, s * .102, y, -.267 - (y - .8) * .095, .009, .009, .005, foil, 6);
    }
    pipe(g, [[-.091, .962, -.285], [-.068, .998, -.282], [.068, .998, -.282], [.091, .962, -.285]],
      .009, brass, 13);
  }
  function table(g, main) {
    const r = main ? 1.42 : 1.06;
    cyl(g, 0, .416, 0, .27, .641, dark, 16, 1.36);
    cyl(g, 0, .073, 0, .49, .126, dark, 16, 1.24);
    cyl(g, 0, .081, 0, .553, .028, brass, 16);
    cyl(g, 0, .74, 0, r, .057, dark, main ? 80 : 40);
    piece(g, main ? cloth : guestCloth, 0, 0, 0, 1, 1, 1, material);
  }
  const main = group(root, 0, 0, 5);
  table(main, true);
  batch(main, true);
  for (let i = 0; i < 8; i++) {
    const a = i * pi / 4;
    const g = group(root, 1.74 * sin(a), 0, 5 + 1.74 * cos(a), a + pi);
    chair(g, true);
    chairs.push(batch(g, true));
  }
  const rnd = seeded(138);
  const sets = [[-6.55, 6.6], [6.55, 6.6]];
  const colors = [0xd98322, 0x683c19, 0x849739, 0xba4a1c, 0xeaaf59, 0x88562a];
  const options = [];
  for (const [x, z] of sets) {
    const g = group(root, x, 0, z);
    table(g, false);
    cyl(g, 0, .803, 0, .723, .025, paint(coat, 0x91ada2), 32);
    for (let i = 0; i < 8; i++) {
      const a = i * pi / 4;
      const r = 1.394;
      const local = group(g, r * sin(a), 0, r * cos(a), a + pi);
      if (i === 2 || i === 5 || i === 7) {
        options.push({ x: x + r * sin(a), z: z + r * cos(a), yaw: a + pi });
      }
      chair(local, false);
      cyl(local, -.018, .793, .495, .117, .028, cream, 10, .71);
      cyl(local, -.017, .841, .487, .067, .075, cream, 9, .47);
      cyl(local, -.017, .879, .487, .059, .002, 0xc8a483, 9);
      cyl(local, .167, .818, .534, .047, .074, cream, 9, .65);
      cyl(local, .167, .855, .534, .044, .005, 0x95622b, 9);
      for (const t of [-1, 1]) box(local, -.166 + t * .011, .792, .51, .009, .009, .234, dark);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * pi / 3;
      const food = group(g, sin(a) * .474, .814, cos(a) * .474, a);
      cyl(food, 0, .018, 0, .204, .038, cream, 14, .71);
      cyl(food, 0, .038, 0, .16, .01, 0x98512a, 14);
      for (let j = 0; j < 14; j++) {
        const r = rnd() * .128, aa = rnd() * tau;
        orb(food, r * sin(aa), .069 + rnd() * .027, r * cos(aa), .056, .027, .033,
          paint(coat, j % 5 ? colors[i] : 0x458327), 5, aa, .218);
      }
    }
    lathe(g, 0, .808, 0, [[.076, 0], [.169, .042], [.192, .193], [.17, .229], [.214, .26], [.205, .28], [.169, .28], [.136, .19]], paint(coat, 0x352420));
    cyl(g, 0, 1.022, 0, .154, .012, 0xb1652c);
    batch(g, true);
  }
  guests.push(...options);
  // Batch one pristine table for all four corners. Preserve the source
  // objects to make separately pivoted, shared pieces for a single crash.
  const whole = new T.Group();
  function part(name, x = 0, y = 0, z = 0, yaw = 0) {
    const obj = group(whole, x, y, z, yaw);
    obj.name = name;
    return obj;
  }
  const wood = part('table');
  const top = group(wood);
  top.scale.set(.89, 1, .89);
  table(top, false);
  cyl(wood, 0, .801, 0, .673, .027, paint(coat, 0x92afad), 48);
  cyl(wood, 0, .807, 0, .678, .009, brass, 48);
  for (let i = 0; i < 8; i++) {
    const a = i * pi / 4;
    chair(part('chair', seatRadius * sin(a), 0, seatRadius * cos(a), a + pi), true);
    const bowl = part('bowl', .821 * sin(a), .783, .821 * cos(a), a);
    cyl(bowl, 0, .009, 0, .098, .019, cream, 14, .69);
    cyl(bowl, 0, .054, 0, .075, .077, cream, 14, .49);
    cyl(bowl, 0, .092, 0, .067, .005, 0xb26227, 14);
    const cup = part('cup', .807 * sin(a + .218), .781, .807 * cos(a + .218), a);
    cyl(cup, 0, .049, 0, .047, .094, cream, 12, .68);
    cyl(cup, 0, .091, 0, .048, .009, brass, 12);
    cyl(cup, 0, .097, 0, .042, .003, 0x79290e, 12);
    const sticks = part('sticks', .811 * sin(a - .187), .788, .811 * cos(a - .187), a);
    for (const t of [-1, 1]) {
      box(sticks, t * .012, 0, 0, .011, .011, .232, dark);
      box(sticks, t * .012, 0, .083, .012, .012, .034, brass);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = i * pi / 3;
    const x = .457 * sin(a), z = .457 * cos(a);
    const plate = part('plate', x, .82, z, a);
    cyl(plate, 0, .014, 0, .193, .034, cream, 24, .72);
    cyl(plate, 0, .031, 0, .173, .006, brass, 24);
    cyl(plate, 0, .035, 0, .165, .008, cream, 24);
    const meal = part('food', x, .862, z, a);
    for (let j = 0; j < 18; j++) {
      const b = j * 2.4, r = .129 * Math.sqrt(j / 18);
      orb(meal, r * sin(b), .085 - r * .53, r * cos(b), .055, .034, .039,
        paint(coat, j % 4 ? colors[i] : 0x4f942c), 7, b, .22);
    }
  }
  const soup = part('pot', 0, .816, 0);
  lathe(soup, 0, 0, 0, [[.08, 0], [.16, .047], [.2, .187], [.21, .206], [.21, .232], [.174, .232], [.13, .076]], dark, 24);
  cyl(soup, 0, .184, 0, .18, .008, 0xa84015, 24);
  cyl(soup, 0, .231, 0, .213, .009, brass, 24);
  cyl(soup, 0, .259, 0, .055, .058, dark, 12);
  for (const s of [-1, 1]) box(soup, .216 * s, .179, 0, .072, .045, .116, brass);
  const parts = [...whole.children];
  batch(whole, true);
  for (const obj of parts) batch(obj, true);
  for (const { x, z } of diningSpots) {
    const origin = group(root, x, 0, z);
    const intact = whole.clone();
    const loose = group(origin);
    loose.visible = false;
    origin.add(intact);
    for (const obj of parts) loose.add(obj.clone());
    settings.push({ origin, intact, loose });
  }
  return chairs;
}

export function service(p, k, art) {
  const { box, bar, orb, cyl, lathe, sign, brass, metal, coat, steel, dark, gold, cream, glass, shine } = k;
  const red = paint(coat, 0xb12110);
  const porcelain = paint(coat, 0xf6e2be);
  const black = 0x101417;
  const cool = shine(0xbef6fd, 3.4);
  const steelGrey = paint(metal, 0x919da1);
  function bottle(g, x, y, z, type = 0, label = true) {
    const body = [0x276329, 0xd78736, 0x972311, 0x392919, 0x559da8][type % 5];
    const glass = paint(coat, body);
    cyl(g, x, y + .102, z, .043, .195, glass, 8);
    cyl(g, x, y + .221, z, .021, .047, glass, 8, 2.047);
    cyl(g, x, y + .267, z, .02, .051, glass, 7);
    cyl(g, x, y + .298, z, .023, .023, type % 2 ? red : brass, 7);
    if (label) {
      cyl(g, x, y + .109, z, .044, .091, type % 2 ? 0xffeba6 : cream, 12);
      sign(g, ['金牌','柳橙','蘋果','烏龍','芭樂'][type % 5], x, y + .111, z + .045, .064, .048, 0,
        ['#16522a','#cf5811','#962e12','#5c3825','#297572'][type % 5], '#ffeccc', 1.03, true, 32);
      cyl(g, x, y + .139, z, .0445, .005, brass, 10);
      cyl(g, x, y + .08, z, .0445, .005, brass, 10);
    }
  }
  function stack(g, x, y, z, count, r) {
    for (let i = 0; i < count; i++) cyl(g, x, y + .018 + i * .023, z, r, .039, cream, 12, .752);
  }
  function cat(g, x, y, z) {
    const m = group(g, x, y, z);
    box(m, 0, .019, 0, .263, .039, .224, red);
    orb(m, 0, .146, 0, .108, .139, .09, porcelain, 14);
    orb(m, 0, .289, 0, .119, .103, .095, porcelain, 16);
    for (const s of [-1, 1]) {
      cyl(m, s * .074, .368, 0, .004, .109, porcelain, 9, 11, 0, -s * .277);
      cyl(m, s * .075, .373, .022, .002, .067, red, 7, 13, 0, -s * .277);
      orb(m, s * .046, .299, .086, .01, .017, .0065, black, 8);
      orb(m, s * .046 + .002, .304, .092, .003, .004, .002, cream, 5);
      orb(m, s * .066, .072, .074, .047, .041, .035, porcelain, 9);
      for (const i of [-1, 1]) bar(m, [s * .048, .277, .091], [s * .105, .271 + i * .009, .061], .0019, black, 5);
    }
    orb(m, 0, .275, .1, .012, .008, .006, red, 7);
    cyl(m, 0, .22, 0, .091, .023, red, 14);
    orb(m, 0, .201, .097, .023, .025, .017, brass, 10);
    orb(m, .073, .163, .069, .045, .069, .053, porcelain, 10);
    orb(m, -.11, .237, .039, .038, .084, .048, porcelain, 10, 0, 0, .148);
    orb(m, -.119, .318, .054, .043, .037, .039, porcelain, 9);
    orb(m, .054, .12, .116, .047, .079, .021, gold, 14, 0, 0, -.32);
    sign(m, '財', .054, .123, .14, .058, .063, 0, '#dfac3e', '#551502', 1.2, false, 44);
  }
  const desk = group(p, 0, 0, -8.6);
  box(desk, 0, .48, 0, 4.413, .96, 1.071, dark);
  box(desk, 0, .14, .541, 4.454, .132, .056, brass);
  box(desk, 0, .897, .536, 4.398, .04, .06, shine(0xffc771, 2.9));
  for (let i = -26; i <= 26; i++) box(desk, i * .082, .538, .543, .045, .661, .023, dark);
  box(desk, 0, .987, 0, 4.5, .086, 1.15, countertop());
  box(desk, 0, 1.002, .577, 4.51, .026, .015, brass);
  sign(desk, '結帳櫃檯', 0, .539, .571, 1.46, .386, 0, '#420801', '#ffc975', 1.63);
  // Leave the central metre clear for the playable terminal and reaching arms.
  cat(desk, -1.515, 1.032, .281);
  box(desk, -1.90, 1.052, .108, .346, .044, .32, black);
  cyl(desk, -1.90, 1.222, .108, .047, .29, steel);
  box(desk, -1.90, 1.425, .104, .643, .393, .072, black, 0, -.166);
  sign(desk, '歡迎光臨', -1.90, 1.436, .169, .494, .11, 0, '#102a2d', '#b5ffe6', 2.07, false, 46);
  box(desk, -.982, 1.065, -.323, .531, .058, .191, black);
  const calc = group(desk, .781, 1.059, .285, .309);
  box(calc, 0, 0, 0, .184, .055, .245, black);
  box(calc, 0, .03, -.074, .157, .012, .046, 0x6d8772);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) box(calc, -.056 + i * .038, .032, -.026 + j * .03, .031, .018, .022, i === 3 ? red : 0xdad7bd);
  box(desk, 1.235, 1.121, -.077, .252, .181, .292, 0xc8cfc9);
  box(desk, 1.235, 1.215, -.044, .21, .016, .035, black);
  box(desk, 1.235, 1.271, -.081, .17, .125, .003, cream, 0, -.483);
  cyl(desk, 1.361, 1.053, .318, .136, .046, steel, 20, .74);
  cyl(desk, 1.361, 1.078, .318, .11, .008, red, 20);
  for (let i = 0; i < 4; i++) cyl(desk, 1.297 + i * .032, 1.085, .351 - i * .021, .017, .004, i % 2 ? brass : steel, 9);
  const back = group(p, 0, 0, -10.83);
  box(back, 0, 1.693, 0, 6.833, 3.393, .113, dark);
  for (let i = -12; i <= 12; i++) box(back, i * .265, 1.76, .065, .24, 3.326, .025, 0x5e170c);
  box(back, 0, 2.453, .126, 3.732, 1.006, .126, brass);
  sign(back, '金滿樓', 0, 2.453, .202, 3.64, .933, 0, '#510b09', '#ffca67', 1.81, true, 139);
  sign(back, '海鮮餐廳', 0, 1.721, .12, 1.725, .303, 0, '#541910', '#ffce83', 1.35, false, 56);
  for (const s of [-1, 1]) {
    sign(back, s < 0 ? '招財進寶' : '生意興隆', s * 2.376, 2.025, .168, .368, 1.991, 0, '#981809', '#fbe07e', 1.64);
    art.lantern(back, s * 2.728, 3.389, .504, 1.023);
    const pendant = art.lantern(desk, s * 1.794, 2.783, .084, .764);
    cyl(pendant, 0, 1.31, 0, .0144, 2.258, dark, 5);
  }
  // Double-door beverage cooler, sauce station, return crates and service hatch.
  const fridge = group(p, 10.481, 0, 5, -pi / 2);
  box(fridge, 0, 1.185, -.13, 2.067, 2.37, .452, steelGrey);
  box(fridge, 0, 1.176, .113, 1.956, 1.908, .02, shine(0x80bdc2, 1.15));
  for (const x of [-.997, 0, .997]) {
    box(fridge, x, 1.21, .318, .064, 1.956, .431, steel);
    box(fridge, x, 1.21, .438, .074, 1.872, .021, cool);
  }
  box(fridge, 0, 2.256, .222, 2.074, .362, .616, 0x212c32);
  sign(fridge, '冷飲自取', 0, 2.25, .538, 1.809, .309, 0, '#086171', '#fff0b7', 2.1);
  for (let i = 0; i < 5; i++) {
    const y = .237 + i * .361;
    box(fridge, 0, y, .321, 1.983, .026, .431, steel);
    for (let j = -7; j <= 7; j++) if (j && (i * j) % 9 !== 1) bottle(fridge, .121 * j, y + .017, .365, (i + (j < 0 ? 1 : 2)) % 5);
  }
  for (const s of [-1, 1]) {
    box(fridge, .498 * s, 1.186, .542, .941, 1.861, .016, glass);
    box(fridge, .079 * s, 1.128, .579, .028, .721, .05, black);
  }
  const sauce = group(p, 10.52, 0, 1.595, -pi / 2);
  box(sauce, 0, .485, 0, 2.386, .96, .765, dark);
  box(sauce, 0, .991, 0, 2.433, .073, .789, steel);
  sign(sauce, '醬料區', 0, 1.748, -.259, 1.21, .347);
  for (let i = 0; i < 6; i++) {
    bottle(sauce, -.955 + .201 * i, 1.028, -.117, i % 4);
    cyl(sauce, -.955 + .201 * i, 1.078, .148, .089, .1, cream, 10, .7);
    cyl(sauce, -.955 + .201 * i, 1.129, .148, .076, .004, [0x306e2c, 0xba3913, 0xdcbe79][i % 3]);
    bar(sauce, [-.955 + .201 * i, 1.126, .143], [-.916 + .201 * i, 1.227, .217], .008, steel);
  }
  stack(sauce, .462, 1.027, 0, 8, .117);
  stack(sauce, .84, 1.027, .124, 9, .117);
  for (let i = 0; i < 6; i++) sign(sauce, ['蔥花','辣椒','蒜末','香菜','辣油','薑絲'][i],
    -.955 + .201 * i, .963, .414, .164, .084, 0, '#fee8bb', '#530f06', .94, false, 34);
  const pass = group(p, 10.533, 0, -3.01, -pi / 2);
  box(pass, 0, 1.681, -.284, 3.331, 2.073, .093, 0x262b26);
  box(pass, 0, .518, 0, 3.254, 1.025, .791, steelGrey);
  box(pass, 0, 1.057, 0, 3.301, .071, .883, steel);
  box(pass, 0, 2.459, 0, 3.452, .41, .884, steel);
  box(pass, 0, 2.225, .24, 3.231, .054, .056, cool);
  sign(pass, '廚房重地', 0, 2.456, .453, 1.166, .289, 0, '#ac1a0a', '#ffdd9c', 1.421);
  for (let i = 0; i < 6; i++) {
    stack(pass, -1.379 + i * .381, 1.091, .113, i % 2 ? 6 : 9, .16);
    bar(pass, [-1.261 + i * .397, 2.225, -.059], [-1.261 + i * .397, 1.921, -.059], .016, steel);
    cyl(pass, -1.261 + i * .397, 1.847, -.059, .088 + .029 * (i % 2), .043, steel, 10, .79, pi / 2);
  }
  lathe(pass, 1, 1.09, .028, [[.185, 0], [.212, .035], [.212, .285], [.223, .287], [.214, .312], [.169, .331], [.039, .363]], steel);
  cyl(pass, 1, 1.477, .028, .042, .059, black, 10);
  for (let i = 0; i < 3; i++) {
    const crate = group(p, 10.392, .061 + i * .329, 7.209, .021 * i);
    box(crate, 0, .151, 0, .631, .301, .851, 0x13533c);
    for (const y of [.041, .283]) box(crate, 0, y, 0, .67, .041, .884, 0x247757);
    sign(crate, '金滿樓', -.323, .163, 0, .58, .139, -pi / 2, '#124032', '#ffe7a3', 1, false, 43);
    if (i === 2) for (let j = 0; j < 20; j++) bottle(crate, -.216 + j % 4 * .144, .129, -.318 + Math.floor(j / 4) * .16, 0, false);
  }
  function trolley(root) {
    const g = group(root, 7.2, 0, -1.25);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      cyl(g, .258 * s, .518, .46 * t, .017, .818, steel, 7);
      cyl(g, .258 * s, .079, .46 * t, .079, .054, black, 10, 1, 0, pi / 2);
    }
    for (const y of [.219, .537, .865]) {
      box(g, 0, y, 0, .608, .059, 1.026, steelGrey);
      for (const s of [-1, 1]) box(g, s * .289, y + .049, 0, .016, .056, 1.026, steel);
    }
    bar(g, [-.256, .946, .479], [.256, .946, .479], .024, steel);
    stack(g, .115, .249, .091, 6, .131);
    stack(g, -.121, .567, -.121, 4, .128);
    stack(g, .105, .897, .197, 4, .125);
    for (let i = 0; i < 4; i++) bottle(g, -.196 + i * .131, .896, -.253, i);
    return k.batch(g, true);
  }
  return trolley;
}

// Upturned enamel fascia and recessed terminal pad. Both read from the high
// gameplay camera without drawing an overlay over cards or approaching hands.
export function arenaRegister(parent, k) {
  const { box, cyl, bar, sign, brass, shine, coat, cream, dark, gold } = k;
  const checkout = group(parent);
  checkout.name = '結帳處';
  const fascia = group(checkout, 0, 1.006, -10.396);
  fascia.scale.set(.68, .636, 1);
  fascia.rotation.x = -.435;
  const ruby = paint(coat, 0x860d08);
  const warm = shine(0xffcb62, 2.45);
  box(fascia, 0, 0, -.079, 4.024, 1.677, .169, dark);
  box(fascia, 0, 0, .004, 3.932, 1.599, .064, brass);
  box(fascia, 0, 0, .04, 3.845, 1.511, .045, ruby);
  sign(fascia, '結帳處', 0, 0, .066, 3.471, 1.432, 0, '#ab0d08', '#ffe58c', 1.75, true, 108);
  for (const s of [-1, 1]) {
    box(fascia, 0, .801 * s, .041, 3.956, .025, .038, warm);
    for (let j = -3; j <= 3; j++) cyl(fascia, 1.829 * s, j * .19, .073, .028, .026, warm, 9, 1, pi / 2);
    for (const y of [-.473, .544]) box(fascia, s * 1.521, y, -.321, .082, .091, .418, brass);
  }

  const pad = group(checkout, 0, 1.031, -8.28);
  box(pad, 0, 0, 0, 1.162, .003, .493, 0x17171b);
  for (const s of [-1, 1]) {
    box(pad, .566 * s, .002, 0, .019, .002, .493, brass);
    box(pad, 0, .002, .236 * s, 1.16, .002, .019, brass);
    // The illuminated brass chevrons converge on the actual reader at z=-8.19.
    for (const offset of [.23, .374]) for (const t of [-1, 1]) {
      bar(pad, [s * offset, .004, .053], [s * (offset + .101), .004, .053 + t * .124], .016, warm, 6);
    }
  }
  // A curled receipt emerges from the thermal printer. The cash tray and lucky
  // cat stay off axis to preserve the gap for the physical reach animation.
  const paper = group(checkout, 1.235, 1.327, -8.71);
  const radius = .066;
  for (let i = 0; i < 9; i++) {
    const theta = (i + .5) * .237;
    const segment = group(paper, 0, radius * Math.sin(theta), radius * (1 - Math.cos(theta)));
    segment.rotation.x = theta;
    box(segment, 0, 0, 0, .17, .0168, .0016, cream);
    if (i % 2 === 0) box(segment, -.013, 0, -.0011, i === 0 ? .124 : .097, .0032, .001, 0x4e4035);
  }
  const ledger = group(checkout, 1.843, 1.043, -8.57, -.151);
  box(ledger, 0, 0, 0, .362, .025, .509, dark);
  box(ledger, 0, .018, 0, .329, .012, .462, cream);
  box(ledger, 0, .027, -.202, .181, .013, .051, gold);
  for (let j = 0; j < 10; j++) box(ledger, -.023, .026, -.136 + j * .031, .219, .001, .004, 0x8a7564);
  bar(ledger, [.131, .038, -.095], [.085, .038, .176], .01, 0x171b2d);
  k.batch(checkout, true);
  checkout.visible = false;
  return checkout;
}
